import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const NL = String.fromCharCode(10);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      action = "generate",
      systemName = "Hệ thống văn bản hành chính nhà nước",
      docType = "Công văn",
      subject = "",
      prompt = "",
      currentContent = "",
    } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      const fallbackParagraphs = [
        `Thực hiện nhiệm vụ thuộc ${systemName}, cơ quan triển khai soạn thảo ${docType} với nội dung trọng tâm: ${subject || prompt || "triển khai nhiệm vụ công tác"}.`,
        `Căn cứ quy định hiện hành và tình hình thực tế tại đơn vị, đề nghị các bộ phận liên quan chủ động phối hợp, tổ chức thực hiện đúng tiến độ, bảo đảm chất lượng và hiệu quả.`,
        `Trong quá trình thực hiện, nếu có khó khăn, vướng mắc phát sinh, kịp thời báo cáo lãnh đạo để xem xét, chỉ đạo giải quyết theo thẩm quyền./.`,
      ];
      return NextResponse.json({
        paragraphs: fallbackParagraphs,
        notice: "Đang hiển thị bản dự thảo mẫu cục bộ do chưa cấu hình GEMINI_API_KEY trên máy chủ.",
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    let instruction = "";
    if (action === "bases") {
      instruction = `Hãy liệt kê các căn cứ pháp lý và căn cứ thực tiễn phù hợp để ban hành ${docType} thuộc ${systemName}, tiêu đề/trích yếu: "${subject}". Yêu cầu thêm: "${prompt}". Chỉ xuất các dòng căn cứ bắt đầu bằng "Căn cứ ...", mỗi căn cứ một dòng, không đánh số đầu dòng, không giải thích thêm.`;
    } else if (action === "polish") {
      instruction = `Hãy chuẩn hóa văn phong hành chính công vụ chuẩn mực, trang trọng, rõ nghĩa cho nội dung dự thảo ${docType} (${systemName}) dưới đây. Giữ nguyên ý chính, kết thúc bằng "./.". Nội dung gốc:${NL}${currentContent}`;
    } else {
      instruction = `Hãy soạn thảo nội dung chính của ${docType} thuộc ${systemName}. Trích yếu: "${subject}". Yêu cầu chi tiết: "${prompt}". Trình bày theo từng đoạn văn hành chính mạch lạc, khách quan, chuẩn mực, đoạn cuối kết thúc bằng "./.". Không thêm lời dẫn đầu hoặc cuối.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: instruction,
    });

    const rawText = response.text || "";
    const paragraphs = rawText
      .split(NL)
      .map((line) => line.replace(/^\s*[-*•]+\s*/, "").trim())
      .filter((line) => line.length > 0);

    return NextResponse.json({
      paragraphs: paragraphs.length > 0 ? paragraphs : [rawText.trim()],
    });
  } catch (err) {
    console.error("AI draft error:", err);
    return NextResponse.json(
      {
        error: "Không thể tạo nội dung bằng AI lúc này.",
        paragraphs: [
          "Đề nghị các đơn vị căn cứ chức năng, nhiệm vụ được giao tổ chức triển khai thực hiện nghiêm túc, đúng quy định.",
          "Báo cáo kết quả thực hiện về cơ quan thường trực để tổng hợp, theo dõi theo quy định./.",
        ],
        notice: "Đã chuyển sang dự thảo dự phòng do kết nối AI gặp sự cố tạm thời.",
      },
      { status: 200 }
    );
  }
}
