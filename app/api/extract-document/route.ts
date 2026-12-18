import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

type ToolMode = "draft" | "aggregate" | "meeting" | "ocr";

const GEMINI_MODELS = Array.from(
  new Set(
    [
      process.env.GEMINI_MODEL?.trim(),
      "gemini-3.8-flash",
      "gemini-2.5-flash",
    ].filter((m): m is string => Boolean(m))
  )
);

const MAX_INLINE_FILE_BYTES = 4 * 1024 * 1024; // 4 MB (an toàn dưới giới hạn body Vercel)

function buildPromptForMode(
  mode: string,
  docTypeName: string,
  systemName: string,
  contextText: string,
  toolMode: ToolMode
): string {
  if (mode === "synthesize_report") {
    const modeInstruction =
      toolMode === "meeting"
        ? "Soạn BIÊN BẢN CUỘC HỌP rõ ràng gồm: Thời gian, địa điểm, thành phần; Diễn biến/ý kiến theo từng nội dung có trong tài liệu; Kết luận/chỉ đạo [...]."
        : toolMode === "aggregate"
        ? "Tổng hợp các tài liệu/báo cáo bộ phận thành một BÁO CÁO TỔNG HỢP thống nhất theo đúng các mục và chỉ tiêu xuất hiện trong tài liệu gửi lên, giữ số liệu có thật từ nguồn và đánh dấu [...] ở chỗ thiếu số liệu."
        : `Soạn dự thảo "${docTypeName}" bám sát từng đề mục, nhiệm vụ, chỉ tiêu và số hiệu văn bản có trong tài liệu căn cứ, chèn sẵn [...] ở những nơi người dùng cần điền số liệu hoặc kết quả thực tế.`;

    return [
      `Bạn là trợ lý văn phòng hành chính/Đảng (${systemName}).`,
      modeInstruction,
      "Quy tắc bắt buộc:",
      "1. Dòng đầu tiên: Trích yếu ngắn gọn (không ghi chữ 'Trích yếu:').",
      "2. Các dòng 'Căn cứ ...;' trích đúng số hiệu, ngày tháng, cơ quan ban hành có trong tài liệu căn cứ.",
      "3. Không tự bịa số liệu hoặc thêm đề mục ngoài tài liệu căn cứ.",
      "4. Không chèn Quốc hiệu, Tiêu ngữ, tên cơ quan ban hành, Số/Ký hiệu, Nơi nhận hay chữ ký; kết thúc bằng ./.",
      "",
      "Tài liệu căn cứ:",
      contextText,
    ].join("\n");
  }

  return [
    "Hãy trích xuất toàn bộ nội dung chính văn của tài liệu này thành văn bản tiếng Việt rõ ràng, chính xác, giữ nguyên cấu trúc các mục, bảng chỉ tiêu, số văn bản, ngày ban hành và nội dung nhiệm vụ.",
    "Bỏ qua phần tiêu đề biểu ngữ lặp lại đầu trang như: CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM, Độc lập - Tự do - Hạnh phúc, ĐẢNG CỘNG SẢN VIỆT NAM.",
    "Nếu có bảng biểu hoặc phụ lục chỉ tiêu, hãy trình bày từng dòng rõ ràng: tên chỉ tiêu | mức giao/yêu cầu | văn bản giao.",
  ].join("\n");
}

function parseToolMode(raw: unknown): ToolMode {
  if (raw === "aggregate" || raw === "meeting" || raw === "ocr") {
    return raw;
  }
  return "draft";
}

export async function POST(req: NextRequest) {
  try {
    const apiKey =
      process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hệ thống sẽ tự dựng dự thảo tại máy.",
          quotaExceeded: true,
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const mode = String(formData.get("mode") || "extract");
    const docTypeName = String(formData.get("docTypeName") || "BÁO CÁO");
    const systemName = String(
      formData.get("systemName") || "Văn bản Hành chính (NĐ 30/2020/NĐ-CP)"
    );
    const contextText = String(formData.get("contextText") || "");
    const toolMode = parseToolMode(formData.get("toolMode"));

    if (file && file.size > MAX_INLINE_FILE_BYTES) {
      return NextResponse.json(
        {
          error: `Tệp "${file.name}" (${(file.size / 1024 / 1024).toFixed(
            1
          )} MB) vượt quá giới hạn 4 MB của máy chủ. Hãy tách trang PDF hoặc dán phần nội dung chính.`,
        },
        { status: 413 }
      );
    }

    const prompt = buildPromptForMode(
      mode,
      docTypeName,
      systemName,
      contextText,
      toolMode
    );

    const parts: Array<Record<string, unknown>> = [{ text: prompt }];

    if (file) {
      const arrayBuffer = await file.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString("base64");
      const mimeType =
        file.type ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "image/jpeg");

      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: base64Data,
        },
      });
    }

    let lastError = "Không thể xử lý tài liệu qua Gemini API.";
    let lastStatus = 500;
    let quotaFlag = false;
    let highDemandFlag = false;

    for (const model of GEMINI_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);

      try {
        const geminiRes = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: {
              temperature: 0.2,
              maxOutputTokens: 4096,
            },
          }),
        });

        clearTimeout(timeoutId);

        const resText = await geminiRes.text();
        let resJson: Record<string, unknown> | null = null;
        try {
          resJson = JSON.parse(resText);
        } catch {
          resJson = null;
        }

        if (geminiRes.ok && resJson) {
          const candidates = resJson.candidates as
            | Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>
            | undefined;
          const outputText =
            candidates?.[0]?.content?.parts
              ?.map((p) => p.text || "")
              .join("\n")
              .trim() || "";

          if (outputText) {
            return NextResponse.json({ text: outputText, model });
          }
        }

        lastStatus = geminiRes.status;
        const apiErrMsg =
          (
            resJson?.error as
              | { message?: string; status?: string }
              | undefined
          )?.message || resText.slice(0, 200);

        lastError = `[${model} - ${geminiRes.status}] ${apiErrMsg}`;

        if (geminiRes.status === 429 || /quota|limit:\s*0/i.test(apiErrMsg)) {
          quotaFlag = true;
        }
        if (
          geminiRes.status === 503 ||
          /high demand|overloaded|unavailable/i.test(apiErrMsg)
        ) {
          highDemandFlag = true;
        }
      } catch (fetchErr) {
        clearTimeout(timeoutId);
        if (fetchErr instanceof Error && fetchErr.name === "AbortError") {
          lastError = `Model ${model} phản hồi quá 45 giây (timeout). Hãy tách nhỏ số trang PDF hoặc thử lại.`;
          lastStatus = 504;
        } else {
          lastError =
            fetchErr instanceof Error
              ? fetchErr.message
              : "Lỗi kết nối tới Gemini API.";
        }
      }
    }

    return NextResponse.json(
      {
        error: lastError,
        quotaExceeded: quotaFlag,
        highDemand: highDemandFlag,
      },
      { status: quotaFlag ? 429 : highDemandFlag ? 503 : lastStatus }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi máy chủ khi trích xuất tài liệu.",
      },
      { status: 500 }
    );
  }
}
