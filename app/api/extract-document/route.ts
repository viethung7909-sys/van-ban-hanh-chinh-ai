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
    const purposeByDoc =
      toolMode === "meeting"
        ? "Lập BIÊN BẢN CUỘC HỌP: ghi nhận đầy đủ thời gian, địa điểm, chủ trì, thư ký, thành phần; bóc tách từng nội dung thảo luận theo đúng tài liệu; tách rõ Ý kiến phát biểu, Kết luận/Chỉ đạo và Đầu mối thực hiện [...]."
        : toolMode === "aggregate"
        ? "Lập BÁO CÁO TỔNG HỢP: đối chiếu các đầu mục/chỉ tiêu giữa các tài liệu thành phần, chỉ giữ số liệu có thật từ nguồn, tổng hợp điểm chung - điểm khác biệt - vướng mắc liên ngành và chừa [...] ở chỗ thiếu số liệu."
        : /kế hoạch/i.test(docTypeName)
        ? "Lập KẾ HOẠCH TRIỂN KHAI (tham mưu tổ chức thực hiện): bám sát mục tiêu, nhiệm vụ, chỉ tiêu, đối tượng, phân công đơn vị chủ trì/phối hợp, lộ trình - thời hạn, nguồn lực và chế độ thông tin báo cáo có trong văn bản căn cứ."
        : /tờ trình/i.test(docTypeName)
        ? "Lập TỜ TRÌNH (tham mưu xin phê duyệt/chủ trương): nêu rõ sự cần thiết, căn cứ pháp lý/chỉ đạo, nội dung đề xuất cụ thể, phương án/nguồn lực, tác động - rủi ro và câu hỏi xin ý kiến/phê duyệt rõ ràng."
        : /công văn/i.test(docTypeName)
        ? "Lập CÔNG VĂN (trao đổi/đôn đốc/phối hợp/hướng dẫn): đi thẳng vào yêu cầu trọng tâm, trích đúng số - ngày văn bản căn cứ, liệt kê từng đầu việc cần phối hợp/báo cáo kèm mốc thời gian và đầu mối liên hệ."
        : "Lập BÁO CÁO (đánh giá/sơ kết/tổng kết/chuyên đề): bám sát từng nhóm nhiệm vụ, chỉ tiêu, đề án/quyết định có trong văn bản căn cứ; mỗi mục phải có: (a) Nội dung/yêu cầu được giao, (b) Kết quả thực hiện/số liệu [...], (c) Tồn tại - nguyên nhân cụ thể, (d) Giải pháp/kiến nghị sát với lĩnh vực đó.";

    return [
      `Bạn là chuyên viên tham mưu cao cấp về văn bản hành chính/Đảng (${systemName}).`,
      `Mục tiêu: Đọc sâu toàn bộ tài liệu căn cứ, hiểu đúng bản chất công việc và soạn dự thảo "${docTypeName}" chi tiết, có tính tham mưu cao.`,
      `Định hướng theo loại văn bản: ${purposeByDoc}`,
      "",
      "Quy tắc bắt buộc:",
      "1. Dòng 1: Trích yếu ngắn gọn, đúng trọng tâm (không ghi chữ 'Trích yếu:').",
      "2. Tiếp theo là các dòng 'Căn cứ ...;' trích chính xác số, ký hiệu, ngày tháng, cơ quan ban hành có trong tài liệu (ví dụ: Quyết định, Kế hoạch, Công văn, Nghị quyết...).",
      "3. Phần nội dung chia mục I, II, III... và tiểu mục 1, 2, 3... bám sát TỪNG nhiệm vụ, chỉ tiêu, lĩnh vực có thật trong tài liệu — TUYỆT ĐỐI không lặp lại khuôn mẫu rỗng '- Tình hình triển khai: [...]' giống nhau ở mọi mục.",
      "4. Tại mỗi mục, chèn gợi ý tham mưu ngắn gọn trong ngoặc vuông [...] đúng ngữ cảnh (VD: [số văn bản đã ban hành; tỷ lệ hoàn thành %; vướng mắc hạ tầng/nhân sự...]).",
      "5. Nếu tài liệu có đề cập thông tin ban hành (cơ quan chủ quản, cơ quan ban hành, số/ký hiệu, địa danh-ngày tháng của văn bản gốc), hãy thêm 1 dòng tham khảo ở cuối dạng 'GỢI Ý THÔNG TIN: ...' (không chèn Quốc hiệu, Tiêu ngữ, Nơi nhận hay chữ ký vào thân dự thảo).",
      "6. Kết thúc đoạn cuối bằng ./.",
      "",
      "Nội dung tài liệu căn cứ:",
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
