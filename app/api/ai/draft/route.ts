import { NextRequest, NextResponse } from "next/server";

interface PdfAttachmentInput {
  name: string;
  mimeType: string;
  base64: string;
}

const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      action = "generate",
      systemName = "Văn bản hành chính (Nghị định 30/2020/NĐ-CP)",
      docType = "BÁO CÁO",
      subject = "",
      prompt = "",
      currentContent = "",
      referenceDocs = "",
      pdfAttachments = [],
    }: {
      action?: "generate" | "polish" | "bases";
      systemName?: string;
      docType?: string;
      subject?: string;
      prompt?: string;
      currentContent?: string;
      referenceDocs?: string;
      pdfAttachments?: PdfAttachmentInput[];
    } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          paragraphs: null,
          notice:
            "Chưa cấu hình biến môi trường GEMINI_API_KEY trên Vercel (Settings -> Environment Variables).",
        },
        { status: 200 }
      );
    }

    let instruction = "";
    if (action === "bases") {
      instruction = `Bạn là chuyên viên soạn thảo văn bản công vụ Việt Nam thuộc hệ thống ${systemName}.
Hãy trích xuất và gợi ý các dòng "Căn cứ..." chuẩn thể thức cho loại văn bản "${docType}" với trích yếu "${subject}".
Dựa vào tài liệu đính kèm và nội dung căn cứ cung cấp, chỉ trả về các dòng bắt đầu bằng "Căn cứ ..." hoặc "Xét đề nghị ...", mỗi căn cứ trên 1 dòng, kết thúc bằng dấu chấm phẩy (;), dòng cuối cùng kết thúc bằng dấu phẩy (,). Không viết lời dẫn, không dùng markdown.`;
    } else if (action === "polish") {
      instruction = `Bạn là chuyên viên biên tập văn bản hành chính Việt Nam thuộc hệ thống ${systemName}.
Hãy chuẩn hóa văn phong đoạn nội dung dưới đây sang ngôn ngữ công vụ trang trọng, chính xác, rõ ý cho loại văn bản "${docType}" (trích yếu: "${subject}").
Đoạn cuối cùng phải kết thúc bằng ký hiệu "./.". Không dùng dấu sao markdown (**), trả về từng đoạn văn cách nhau bởi một dòng trống.`;
    } else {
      instruction = `Bạn là chuyên viên soạn thảo văn bản công vụ Việt Nam thuộc hệ thống ${systemName}.
Nhiệm vụ: Đọc kỹ toàn bộ nội dung tài liệu căn cứ (bao gồm cả file PDF đính kèm nếu có) và yêu cầu của người dùng để soạn thảo hoàn chỉnh phần nội dung chính cho văn bản loại "${docType}" (trích yếu: "${subject}").

Yêu cầu bắt buộc:
1. Trích xuất đầy đủ các nhiệm vụ, mục tiêu, chỉ tiêu, số liệu, thời gian, cơ quan chủ trì/phối hợp từ tài liệu đính kèm; tuyệt đối không viết chung chung hay lặp lại nguyên văn câu lệnh yêu cầu.
2. Bố cục rõ ràng theo đúng thể thức loại "${docType}" (ví dụ Báo cáo gồm I. Kết quả thực hiện và số liệu minh chứng; II. Tồn tại, hạn chế; III. Phương hướng, nhiệm vụ và kiến nghị, đề xuất; Phụ lục minh chứng kèm theo nếu người dùng yêu cầu).
3. Văn phong hành chính chuẩn mực, súc tích, rõ ràng. Đoạn kết thúc phải có ký hiệu "./.".
4. Không viết lời mở đầu như "Dưới đây là...", không dùng ký tự markdown (** hoặc ##). Trả về các đoạn văn cách nhau bởi 1 dòng trống.`;
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `${instruction}

--- THÔNG TIN ĐẦU VÀO ---
Loại văn bản: ${docType}
Trích yếu: ${subject}
Yêu cầu cụ thể: ${prompt || "Soạn thảo chi tiết dựa trên tài liệu căn cứ"}
Nội dung văn bản hiện tại trên trang:
${currentContent || "(Trống)"}

Nội dung text tài liệu căn cứ:
${referenceDocs || "(Không có text dán trực tiếp, hãy đọc file PDF đính kèm bên dưới nếu có)"}`,
      },
    ];

    if (Array.isArray(pdfAttachments) && pdfAttachments.length > 0) {
      for (const pdf of pdfAttachments.slice(0, 3)) {
        if (pdf?.base64) {
          parts.push({
            inlineData: {
              mimeType: pdf.mimeType || "application/pdf",
              data: pdf.base64,
            },
          });
        }
      }
    }

    let lastErrorText = "";
    let usedModel = "";
    let result: {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    } | null = null;

    for (const modelName of MODEL_CANDIDATES) {
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.3,
              maxOutputTokens: 4096,
            },
          }),
        }
      );

      if (geminiRes.ok) {
        result = await geminiRes.json();
        usedModel = modelName;
        break;
      }

      lastErrorText = `(${geminiRes.status} - ${modelName}): ${await geminiRes.text()}`;
      if (geminiRes.status !== 404) {
        break;
      }
    }

    if (!result) {
      return NextResponse.json(
        {
          paragraphs: null,
          notice: `Lỗi từ Gemini API ${lastErrorText.slice(0, 220)}`,
        },
        { status: 200 }
      );
    }

    const rawOutput: string =
      result?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("\n") || "";

    const cleanedLines = rawOutput
      .replace(/\*\*/g, "")
      .replace(/^#+\s*/gm, "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (cleanedLines.length === 0) {
      return NextResponse.json(
        {
          paragraphs: null,
          notice:
            "AI không trích xuất được nội dung từ tài liệu. Hãy thử giảm số trang PDF hoặc kiểm tra lại file.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      paragraphs: cleanedLines,
      notice:
        pdfAttachments.length > 0
          ? `Đã đọc trực tiếp ${pdfAttachments.length} tệp PDF bằng ${usedModel} và dựng nội dung ${docType}.`
          : `Đã dựng nội dung ${docType} thành công bằng ${usedModel}.`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        paragraphs: null,
        notice: `Lỗi xử lý tại máy chủ: ${
          error instanceof Error ? error.message : "Không xác định"
        }`,
      },
      { status: 200 }
    );
  }
}
