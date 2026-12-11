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
    return `Khung chuẩn của BÁO CÁO bắt buộc gồm đầy đủ các phần theo thứ tự:
- Phần căn cứ / mở đầu: Nêu rõ căn cứ văn bản chỉ đạo, kế hoạch, đề cương hoặc nhiệm vụ được giao;
- I. CÔNG TÁC LÃNH ĐẠO, CHỈ ĐẠO, TRIỂN KHAI THỰC HIỆN (kiện toàn tổ chức, ban hành văn bản chỉ đạo, phân công nhiệm vụ, đôn đốc kiểm tra);
- II. KẾT QUẢ THỰC HIỆN (trình bày chi tiết từng nhóm nhiệm vụ, số liệu minh chứng cụ thể, so sánh với chỉ tiêu giao, đánh giá hiệu quả thực tế các mô hình/sản phẩm);
- III. KHÓ KHĂN, VƯỚNG MẮC, TỒN TẠI, HẠN CHẾ VÀ NGUYÊN NHÂN (phân tích rõ nguyên nhân khách quan, chủ quan, các điểm nghẽn về thể chế, kinh phí, hạ tầng, nhân lực);
- IV. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM THỜI GIAN TỚI (mục tiêu, chỉ tiêu, giải pháp cụ thể);
- V. KIẾN NGHỊ, ĐỀ XUẤT (nêu rõ từng nội dung kiến nghị gắn với cơ quan có thẩm quyền giải quyết, kết thúc bằng "./.").`;
  }

  if (docType.includes("KẾ HOẠCH")) {
    return `Khung chuẩn của KẾ HOẠCH bắt buộc gồm đầy đủ các phần theo thứ tự:
- Phần căn cứ: Nêu đầy đủ căn cứ văn bản cấp trên và tình hình thực tế;
- I. MỤC ĐÍCH, YÊU CẦU (1. Mục đích; 2. Yêu cầu);
- II. NỘI DUNG THỰC HIỆN (chia rõ từng nhóm nhiệm vụ, chỉ tiêu, giải pháp trọng tâm);
- III. THỜI GIAN, ĐỊA ĐIỂM VÀ KINH PHÍ THỰC HIỆN;
- IV. TỔ CHỨC THỰC HIỆN (phân công trách nhiệm cụ thể cho từng cơ quan, đơn vị chủ trì và phối hợp);
- V. CHẾ ĐỘ THÔNG TIN, BÁO CÁO (quy định mốc thời gian, đầu mối tổng hợp báo cáo, kết thúc bằng "./.").`;
  }

  if (docType.includes("CÔNG VĂN")) {
    return `Khung chuẩn của CÔNG VĂN bắt buộc gồm đầy đủ các phần theo thứ tự:
- Phần căn cứ / lý do ban hành: Nêu rõ văn bản căn cứ của cấp trên hoặc tình hình thực tế phát sinh;
- Nội dung trọng tâm trao đổi / đề nghị / hướng dẫn: Trình bày rõ ràng, mạch lạc từng nội dung yêu cầu, đối tượng áp dụng, thời hạn hoàn thành và đầu mối phối hợp;
- Đoạn kết thúc: Nêu rõ đề nghị cơ quan/đơn vị quan tâm phối hợp, tổ chức thực hiện và kết thúc bằng ký hiệu "./.".`;
  }

  if (docType.includes("TỜ TRÌNH")) {
    return `Khung chuẩn của TỜ TRÌNH bắt buộc gồm đầy đủ các phần:
- Phần căn cứ pháp lý và căn cứ thực tiễn trình;
- I. SỰ CẦN THIẾT BAN HÀNH / ĐỀ XUẤT;
- II. NỘI DUNG CƠ BẢN CỦA DỰ THẢO / PHƯƠNG ÁN ĐỀ XUẤT;
- III. NHỮNG VẤN ĐỀ XIN Ý KIẾN / KIẾN NGHỊ PHÊ DUYỆT (kết thúc bằng "./.").`;
  }

  if (docType.includes("QUYẾT ĐỊNH")) {
    return `Khung chuẩn của QUYẾT ĐỊNH bắt buộc gồm:
- Các dòng căn cứ pháp lý và "Xét đề nghị của...";
- QUYẾT ĐỊNH:
- Điều 1. Nội dung quyết định chính;
- Điều 2. Trách nhiệm tổ chức thực hiện;
- Điều 3. Hiệu lực thi hành và đối tượng chịu trách nhiệm thi hành (kết thúc bằng "./.").`;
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
Hãy trích xuất và gợi ý các dòng "Căn cứ..." chuẩn thể thức Nghị định 30/2020/NĐ-CP cho loại văn bản "${docType}" với trích yếu "${subject}".
Chỉ trả về các dòng bắt đầu bằng "Căn cứ ..." hoặc "Xét đề nghị ...", mỗi căn cứ trên 1 dòng, kết thúc bằng dấu chấm phẩy (;), dòng cuối cùng kết thúc bằng dấu phẩy (,). Không viết lời dẫn, không dùng markdown.`;
    } else if (action === "polish") {
      instruction = `Bạn là chuyên viên biên tập văn bản hành chính Việt Nam thuộc hệ thống ${systemName}.
Hãy chuẩn hóa văn phong phần nội dung dưới đây sang ngôn ngữ công vụ trang trọng, chính xác, rõ ý cho loại văn bản "${docType}" (trích yếu: "${subject}").
Giữ nguyên các mục lớn, số liệu, thông tin cốt lõi; đoạn cuối cùng phải kết thúc bằng ký hiệu "./.". Không dùng dấu sao markdown (**), trả về từng đoạn văn cách nhau bởi một dòng trống.`;
    } else if (action === "audit") {
      instruction = `Bạn là chuyên gia kiểm tra thể thức và hiệu đính văn bản hành chính Việt Nam theo Nghị định 30/2020/NĐ-CP (hệ thống ${systemName}).
Hãy rà soát toàn bộ văn bản người dùng đưa vào theo đúng 3 nhóm tiêu chí:
1. BỐ CỤC: Có đầy đủ các phần bắt buộc của loại văn bản "${docType}" hay thiếu/thừa/sắp xếp sai trình tự mục không?
2. THỂ THỨC: Lỗi viết hoa tên loại văn bản, cách trình bày căn cứ (dấu chấm phẩy và dấu phẩy cuối cùng), cách đánh số phần/mục/điều/khoản/điểm, ký hiệu kết thúc "./.", cách trình bày nơi nhận.
3. VĂN PHONG & CHÍNH TẢ: Câu dài dòng, lặp từ, dùng từ khẩu ngữ thiếu tính hành chính, lỗi chính tả hoặc diễn đạt tối nghĩa.

Trả về kết quả theo đúng định dạng 2 phần ngăn cách bởi dòng "--- BẢN ĐÃ CHỈNH SỬA ---" (tuyệt đối không dùng ký tự ** hoặc ##):
[NHẬN XÉT CHI TIẾT]
1. Lỗi bố cục: ...
2. Lỗi thể thức: ...
3. Lỗi văn phong & chính tả: ...
--- BẢN ĐÃ CHỈNH SỬA ---
(Viết lại toàn bộ phần nội dung văn bản đã được khắc phục triệt để mọi lỗi bố cục, thể thức và văn phong, kết thúc bằng "./.")`;
    } else {
      instruction = `Bạn là chuyên viên cao cấp soạn thảo văn bản công vụ Việt Nam thuộc hệ thống ${systemName}.
Nhiệm vụ: Đọc kỹ tài liệu căn cứ / đề cương (bao gồm cả file PDF đính kèm nếu có) và yêu cầu của người dùng để soạn thảo hoàn chỉnh nội dung văn bản loại "${docType}" (trích yếu: "${subject}").

${blueprint}

Yêu cầu bắt buộc:
1. Bám sát cấu trúc chuẩn của loại văn bản "${docType}" nêu trên; nếu tài liệu căn cứ có đề cương chi tiết (các mục I, II, III, IV, V, VI...) thì phải triển khai đầy đủ từng mục theo đúng đề cương đó.
2. Không viết chung chung hay lặp lại nguyên văn câu hỏi yêu cầu; với các chỉ tiêu/số liệu cần địa phương điền thực tế mà chưa có trong file, hãy trình bày rõ câu dẫn kèm chỗ điền số liệu cụ thể (ví dụ: "... hồ sơ, đạt tỷ lệ ...%") để cán bộ điền ngay.
3. Không dùng ký tự markdown (** hoặc ##), không viết lời chào/lời dẫn ngoài nội dung văn bản, đoạn cuối kết thúc bằng "./.". Trả về các đoạn văn cách nhau bởi 1 dòng trống.`;
    }

    const parts: Array<Record<string, unknown>> = [
      {
        text: `${instruction}

--- THÔNG TIN ĐẦU VÀO ---
Loại văn bản: ${docType}
Trích yếu: ${subject}
Yêu cầu cụ thể: ${prompt || "Soạn thảo đầy đủ các phần đúng thể thức và đề cương"}
Nội dung văn bản hiện tại / văn bản cần rà soát:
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

    const cleanedText = rawOutput
      .replace(/\*\*/g, "")
      .replace(/^#+\s*/gm, "")
      .trim();

    if (!cleanedText) {
      return NextResponse.json(
        {
          paragraphs: null,
          notice: "AI không trích xuất được nội dung. Hãy thử lại hoặc kiểm tra tệp đầu vào.",
        },
        { status: 200 }
      );
    }

    if (action === "audit") {
      const marker = "--- BẢN ĐÃ CHỈNH SỬA ---";
      const splitIdx = cleanedText.indexOf(marker);
      const auditReport =
        splitIdx >= 0 ? cleanedText.slice(0, splitIdx).trim() : cleanedText;
      const fixedBodyRaw =
        splitIdx >= 0 ? cleanedText.slice(splitIdx + marker.length).trim() : "";
      const fixedParagraphs = fixedBodyRaw
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);

      return NextResponse.json({
        auditReport,
        paragraphs: fixedParagraphs.length > 0 ? fixedParagraphs : null,
        notice: `Đã kiểm tra bố cục, thể thức, văn phong bằng ${usedModel}.`,
      });
    }

    const cleanedLines = cleanedText
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    return NextResponse.json({
      paragraphs: cleanedLines,
      notice: `Đã dựng nội dung ${docType} đúng khung đề cương bằng ${usedModel}.`,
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
