import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

function getCandidateModels(): string[] {
  const envModel = (process.env.GEMINI_MODEL || "").trim();
  const defaults = [
    "gemini-2.5-flash",
    "gemini-2.0-flash",
    "gemini-1.5-flash",
  ];
  return envModel ? [envModel, ...defaults.filter((m) => m !== envModel)] : defaults;
}

function buildSynthesizePrompt(params: {
  docTypeName: string;
  systemName: string;
  toolMode: string;
  contextText: string;
}): string {
  const { docTypeName, systemName, toolMode, contextText } = params;

  const formGuide =
    toolMode === "meeting" || /biên bản/i.test(docTypeName)
      ? "Form BIÊN BẢN: I. Thời gian, địa điểm, thành phần; II. Nội dung làm việc; III. Kết luận, chỉ đạo."
      : /kế hoạch/i.test(docTypeName)
      ? "Form KẾ HOẠCH: I. Mục đích, yêu cầu; II. Nội dung thực hiện; III. Thời gian thực hiện; IV. Tổ chức thực hiện; V. Chế độ thông tin, báo cáo."
      : /công văn/i.test(docTypeName)
      ? "Form CÔNG VĂN: Kính gửi; Căn cứ; Nội dung (yêu cầu, đầu mối, thời hạn)."
      : /tờ trình/i.test(docTypeName)
      ? "Form TỜ TRÌNH: Kính gửi; I. Sự cần thiết; II. Nội dung đề xuất; III. Nguồn lực; IV. Kiến nghị phê duyệt."
      : /quyết định/i.test(docTypeName)
      ? "Form QUYẾT ĐỊNH: Căn cứ; Điều 1 (Nội dung); Điều 2 (Tổ chức thực hiện); Điều 3 (Hiệu lực)."
      : "Form BÁO CÁO: I. Công tác triển khai thực hiện; II. Kết quả thực hiện; III. Nhận xét, đánh giá; IV. Kiến nghị, đề xuất.";

  return [
    `Bạn là chuyên viên tham mưu văn bản (${systemName}).`,
    `Nhiệm vụ: Đọc tài liệu căn cứ, phân tích nhiệm vụ/đầu mối/chỉ tiêu/thời hạn (không bê nguyên Nơi nhận/TM./QR) và dựng dự thảo "${docTypeName}".`,
    formGuide,
    "Quy tắc: Dòng 1 là trích yếu ngắn gọn; tiếp theo là các dòng 'Căn cứ ...;' đúng số/ngày nếu có; dùng [...] cho số liệu/thời hạn còn thiếu; không dùng Markdown ** hoặc ###; cuối cùng có thể thêm 1 dòng 'GỢI Ý THÔNG TIN: ...'.",
    "",
    "Tài liệu căn cứ:",
    contextText.slice(0, 18000),
  ].join("\n");
}

export async function POST(req: NextRequest) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Thiếu GEMINI_API_KEY trên máy chủ." },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không phải FormData hợp lệ." },
      { status: 400 }
    );
  }

  const mode = String(formData.get("mode") || "extract");
  const docTypeName = String(formData.get("docTypeName") || "BÁO CÁO");
  const systemName = String(formData.get("systemName") || "Văn bản Hành chính");
  const toolMode = String(formData.get("toolMode") || "draft");
  const contextText = String(formData.get("contextText") || "");
  const file = formData.get("file");

  const parts: Array<Record<string, unknown>> = [];

  if (mode === "synthesize_report") {
    if (!contextText.trim()) {
      return NextResponse.json(
        { error: "Thiếu nội dung tài liệu căn cứ." },
        { status: 400 }
      );
    }
    parts.push({
      text: buildSynthesizePrompt({
        docTypeName,
        systemName,
        toolMode,
        contextText,
      }),
    });
  } else {
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Thiếu tệp cần OCR." },
        { status: 400 }
      );
    }
    const buf = Buffer.from(await file.arrayBuffer());
    const mimeType = file.type || "application/octet-stream";
    parts.push({
      text: "Bóc tách toàn bộ chữ tiếng Việt có dấu từ tài liệu/ảnh này, giữ đúng thứ tự dòng, không dùng Markdown ** hoặc ###.",
    });
    parts.push({
      inline_data: {
        mime_type: mimeType,
        data: buf.toString("base64"),
      },
    });
  }

  const models = getCandidateModels();
  let lastError = "Không gọi được Gemini API.";
  let quotaExceeded = false;
  let highDemand = false;

  for (const model of models) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts }] }),
          signal: controller.signal,
        }
      );
      clearTimeout(timer);

      const raw = await res.text();
      if (!res.ok) {
        lastError = `${model} - ${res.status}: ${raw.slice(0, 160)}`;
        if (res.status === 429 || /quota/i.test(raw)) quotaExceeded = true;
        if (res.status === 503 || /overloaded|high demand/i.test(raw)) {
          highDemand = true;
        }
        continue;
      }

      const parsed = JSON.parse(raw) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text =
        parsed.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";

      if (text) {
        return NextResponse.json({ text, model });
      }
      lastError = `${model} trả về nội dung rỗng.`;
    } catch (err) {
      clearTimeout(timer);
      lastError =
        err instanceof Error ? `${model}: ${err.message}` : `${model}: lỗi mạng`;
    }
  }

  return NextResponse.json(
    { error: lastError, quotaExceeded, highDemand },
    { status: quotaExceeded ? 429 : highDemand ? 503 : 502 }
  );
}
