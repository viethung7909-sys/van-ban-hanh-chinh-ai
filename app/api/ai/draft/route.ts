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

function getStructureBlueprint(docTypeRaw: string): string {
  const docType = docTypeRaw.toUpperCase();

  if (docType.includes("BÁO CÁO")) {
    return `Khung chuẩn của BÁO CÁO bắt buộc gồm đầy đủ các phần:
- Căn cứ / Bối cảnh ban hành báo cáo (nêu căn cứ văn bản chỉ đạo, kế hoạch, nhiệm vụ được giao);
- I. Công tác lãnh đạo, chỉ đạo, triển khai thực hiện (phân công, tổ chức thực hiện, phối hợp);
- II. Kết quả thực hiện (nêu rõ kết quả từng nội dung, số liệu minh chứng cụ thể, so sánh với chỉ tiêu/kế hoạch);
- III. Khó khăn, vướng mắc, tồn tại, hạn chế (nêu rõ nguyên nhân khách quan, chủ quan, điểm nghẽn);
- IV. Phương hướng, nhiệm vụ trọng tâm thời gian tới;
- V. Kiến nghị, đề xuất (cụ thể, rõ cơ quan có thẩm quyền giải quyết, kết thúc bằng "./.").`;
  }

  if (docType.includes("KẾ HOẠCH")) {
    return `Khung chuẩn của KẾ HOẠCH bắt buộc gồm đầy đủ các phần:
- Căn cứ xây dựng kế hoạch;
- I. Mục đích, yêu cầu;
- II. Nội dung thực hiện (nhiệm vụ, chỉ tiêu, giải pháp cụ thể);
- III. Thời gian, địa điểm thực hiện;
- IV. Tổ chức thực hiện (phân công trách nhiệm từng bộ phận, đơn vị);
- V. Chế độ thông tin, báo cáo (thời hạn, đầu mối tổng hợp, kết thúc bằng "./.").`;
  }

  if (docType.includes("CÔNG VĂN")) {
    return `Khung chuẩn của CÔNG VĂN bắt buộc gồm đầy đủ các phần:
- Căn cứ pháp lý / căn cứ văn bản liên quan và lý do ban hành công văn;
- Nội dung trọng tâm cần trao đổi, đề nghị, hướng dẫn hoặc phối hợp thực hiện (nêu rõ yêu cầu, thời hạn, đầu mối liên hệ);
- Đoạn kết thúc đề nghị phối hợp/thực hiện và ký hiệu kết thúc "./.".`;
  }

  return `Dựng nội dung văn bản "${docTypeRaw}" rõ ràng, mạch lạc, đúng thể thức văn bản công vụ Việt Nam, có căn cứ/mục đích, nội dung chính chia mục rõ ràng, tổ chức thực hiện và kết thúc bằng "./.".`;
}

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
      action?: "generate" | "polish" | "bases" | "audit";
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

    const blueprint = getStructureBlueprint(docType);
    let instruction = "";

    if (action === "bases") {
      instruction = `Bạn là chuyên viên soạn thảo văn bản công vụ Việt Nam thuộc hệ thống ${systemName}.
Hãy trích xuất và gợi ý các dòng "Căn cứ..." chuẩn thể thức cho loại văn bản "${docType}" với trích yếu "${subject}".
Chỉ trả về các dòng bắt đầu bằng "Căn cứ ..." hoặc "Xét đề nghị ...", mỗi căn cứ trên 1 dòng, kết thúc bằng dấu chấm phẩy (;), dòng cuối cùng kết thúc bằng dấu phẩy (,). Không viết lời dẫn, không dùng markdown.`;
    } else if (action === "polish") {
      instruction = `Bạn là chuyên viên biên tập văn bản hành chính Việt Nam thuộc hệ thống ${systemName}.
Hãy chuẩn hóa văn phong phần nội dung dưới đây sang ngôn ngữ công vụ trang trọng, chính xác, rõ ý cho loại văn bản "${docType}" (trích yếu: "${subject}").
Giữ đúng các mục lớn, số liệu, thông tin cốt lõi; đoạn cuối cùng phải kết thúc bằng ký hiệu "./.". Không dùng dấu sao markdown (**), trả về từng đoạn văn cách nhau bởi một dòng trống.`;
    } else if (action === "audit") {
      instruction = `Bạn là chuyên gia kiểm tra và hiệu đính văn bản hành chính Việt Nam thuộc hệ thống ${systemName}.
Hãy kiểm tra văn bản người dùng đưa vào theo 3 phương diện:
1. Bố cục: thiếu hoặc thừa mục nào so với chuẩn loại "${docType}"?
2. Thể thức: lỗi đánh số mục, dấu câu cuối đoạn, cách dùng từ hành chính, ký hiệu kết thúc "./.".
3. Văn phong: câu rườm rà, thiếu chủ ngữ/vị ngữ, chưa trang trọng.

Hãy trả về theo đúng định dạng sau (không dùng ký tự ** hoặc ##):
NHẬN XÉT LỖI BỐ CỤC, THỂ THỨC VÀ VĂN PHONG:
- Bố cục: ...
- Thể thức: ...
- Văn phong: ...

--- BẢN VĂN BẢN ĐÃ CHỈNH SỬA HOÀN CHỈNH ---
(Viết lại toàn bộ nội dung văn bản đã sửa lỗi mạch lạc, chuẩn thể thức, kết thúc bằng "./.")`;
    } else {
      instruction = `Bạn là chuyên viên soạn thảo văn bản công vụ Việt Nam thuộc hệ thống ${systemName}.
Nhiệm vụ: Đọc kỹ tài liệu căn cứ (bao gồm cả file PDF đính kèm nếu có) và yêu cầu của người dùng để soạn thảo hoàn chỉnh nội dung văn bản loại "${docType}" (trích yếu: "${subject}").

${blueprint}

Yêu cầu bắt buộc:
1. Bám sát cấu trúc của loại văn bản "${docType}" và các đề cương/tài liệu căn cứ được cung cấp; không viết chung chung hay lặp lại nguyên văn câu hỏi.
2. Khi có số liệu hoặc minh chứng chưa có trong tài liệu, trình bày rõ khung/chỉ tiêu kèm vị trí điền số liệu cụ thể thay vì bỏ trống hoặc viết chung chung.
3. Không dùng ký tự markdown (** hoặc ##), không viết lời mở đầu ngoài nội dung văn bản, đoạn cuối kết thúc bằng "./.". Trả về các đoạn văn cách nhau bởi 1 dòng trống.`;
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `${instruction}

--- THÔNG TIN ĐẦU VÀO ---
Loại văn bản: ${docType}
Trích yếu: ${subject}
Yêu cầu cụ thể: ${prompt || "Soạn thảo đầy đủ các phần đúng thể thức"}
Nội dung văn bản hiện tại / văn bản cần kiểm tra:
${currentContent || "(Trống)"}

Nội dung tài liệu căn cứ / đề cương:
${referenceDocs || "(Không có nội dung dán trực tiếp, hãy đọc file PDF đính kèm nếu có)"}`,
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
              temperature: 0.25,
              maxOutputTokens: 8192,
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
          notice: "Không trích xuất được nội dung từ tài liệu. Hãy thử lại hoặc kiểm tra tệp đầu vào.",
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      paragraphs: cleanedLines,
      rawText: rawOutput.replace(/\*\*/g, "").replace(/^#+\s*/gm, "").trim(),
      notice: `Hoàn tất xử lý bằng ${usedModel}.`,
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
