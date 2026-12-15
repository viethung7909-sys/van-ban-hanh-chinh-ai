import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const GEMINI_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-1.5-flash",
];

function buildPromptForMode(
  mode: string,
  docTypeName: string,
  systemName: string,
  contextText: string
): string {
  if (mode === "synthesize_report") {
    return [
      `Bạn là chuyên viên soạn thảo văn bản hành chính/Đảng chuyên nghiệp (${systemName}).`,
      `Nhiệm vụ: Đọc kỹ toàn bộ nội dung tài liệu căn cứ bên dưới và soạn thảo một dự thảo "${docTypeName}" HOÀN CHỈNH, BÁM SÁT TỪNG NỘI DUNG, ĐỀ MỤC VÀ CHỈ TIÊU CỦA CHÍNH TÀI LIỆU ĐÓ (không dùng văn mẫu chung chung, không bịa nội dung ngoài tài liệu).`,
      "",
      "Yêu cầu bắt buộc:",
      "1. Dòng đầu tiên (1 dòng duy nhất): Trích yếu ngắn gọn, súc tích đúng chủ đề của tài liệu và loại văn bản cần soạn (không kèm chữ 'Trích yếu:').",
      "2. Tiếp theo là các dòng 'Căn cứ ...;' được trích xuất chính xác từ số, ký hiệu, ngày tháng năm và cơ quan ban hành của tài liệu gửi lên (nếu có nhiều văn bản được viện dẫn trong tài liệu thì liệt kê đầy đủ theo thứ tự hiệu lực).",
      `3. Phần nội dung chính của ${docTypeName}:`,
      "   - Chia thành các mục La Mã (I, II, III...) và tiểu mục (1, 2, 3...) phản ánh ĐẦY ĐỦ toàn bộ các nhóm nhiệm vụ, lĩnh vực, chỉ tiêu, đối tượng, thời hạn có trong tài liệu tải lên.",
      "   - Với mỗi chỉ tiêu hoặc nhiệm vụ được giao trong tài liệu: giữ nguyên tên chỉ tiêu/nhiệm vụ và định mức được giao (nếu có), đồng thời chèn sẵn ký hiệu [...] ở những chỗ cần người dùng điền số liệu thực hiện, tỷ lệ đạt được, kinh phí giải ngân, mô hình nổi bật, nguyên nhân tồn tại và lộ trình khắc phục.",
      "   - Nếu văn bản đích là KẾ HOẠCH: trình bày đủ Mục đích - Yêu cầu, Nội dung thực hiện theo từng nhóm việc trong tài liệu (kèm mốc thời gian [...]), Tổ chức thực hiện.",
      "   - Nếu văn bản đích là CÔNG VĂN / TỜ TRÌNH / THÔNG BÁO: trình bày rõ lý do/căn cứ, từng nội dung đề nghị/triển khai/thông báo bám sát tài liệu và phần đề nghị phối hợp/tổ chức thực hiện.",
      "4. Tuyệt đối KHÔNG chèn Quốc hiệu, Tiêu ngữ, tên Đảng, tên cơ quan ban hành, Số/Ký hiệu, ngày tháng góc trên, Nơi nhận hay chữ ký (hệ thống đã tự bố cục trên trang A4).",
      "5. Kết thúc đoạn cuối cùng bằng dấu ./.",
      "",
      "Nội dung tài liệu căn cứ cần phân tích:",
      contextText,
    ].join("\n");
  }

  return [
    "Hãy trích xuất toàn bộ nội dung chính văn của tài liệu này thành văn bản tiếng Việt rõ ràng, chính xác, giữ nguyên cấu trúc các mục, bảng chỉ tiêu, số văn bản, ngày ban hành và nội dung nhiệm vụ.",
    "Bỏ qua phần tiêu đề biểu ngữ lặp lại đầu trang như: CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM, Độc lập - Tự do - Hạnh phúc, ĐẢNG CỘNG SẢN VIỆT NAM.",
    "Nếu có bảng biểu hoặc phụ lục chỉ tiêu, hãy trình bày từng dòng rõ ràng: tên chỉ tiêu | mức giao/yêu cầu | văn bản giao.",
  ].join("\n");
}

export async function POST(req: NextRequest) {
  try {
    const apiKey =
      process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Chưa cấu hình GEMINI_API_KEY trên máy chủ. Hệ thống sẽ dùng bộ phân tích cấu trúc tài liệu tại máy.",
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

    const prompt = buildPromptForMode(
      mode,
      docTypeName,
      systemName,
      contextText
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
    let quotaFlag = false;
    let highDemandFlag = false;

    for (const model of GEMINI_MODELS) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const geminiRes = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
          },
        }),
      });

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

      const apiErrMsg =
        (
          resJson?.error as
            | { message?: string; status?: string }
            | undefined
        )?.message || resText.slice(0, 200);

      lastError = apiErrMsg;
      if (geminiRes.status === 429 || /quota|limit:\s*0/i.test(apiErrMsg)) {
        quotaFlag = true;
      }
      if (
        geminiRes.status === 503 ||
        /high demand|overloaded|unavailable/i.test(apiErrMsg)
      ) {
        highDemandFlag = true;
      }
    }

    return NextResponse.json(
      {
        error: lastError,
        quotaExceeded: quotaFlag,
        highDemand: highDemandFlag,
      },
      { status: quotaFlag ? 429 : highDemandFlag ? 503 : 500 }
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
