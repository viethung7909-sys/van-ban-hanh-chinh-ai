import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      action = "generate",
      systemName = "Hành chính Nhà nước (NĐ 30/2020/NĐ-CP)",
      docType = "CÔNG VĂN",
      subject = "",
      prompt = "",
      currentContent = "",
    } = body;

    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback thông minh nếu chưa cấu hình GEMINI_API_KEY trên Vercel
    if (!apiKey) {
      const simulatedParagraphs = [
        `Thực hiện nhiệm vụ công tác năm 2026 và yêu cầu nâng cao chất lượng tham mưu, giải quyết công việc chuyên môn; Cơ quan triển khai nội dung "${subject || prompt || "công tác trọng tâm"}" với các yêu cầu cụ thể như sau:`,
        "1. Các bộ phận chuyên môn chủ động rà soát quy trình nghiệp vụ, bảo đảm tiến độ, chất lượng và tuân thủ đúng quy định pháp luật hiện hành.",
        "2. Tăng cường phối hợp trao đổi thông tin, kịp thời báo cáo Lãnh đạo cơ quan những khó khăn, vướng mắc phát sinh để xem xét, chỉ đạo giải quyết.",
        "3. Văn phòng cơ quan theo dõi, đôn đốc việc thực hiện và tổng hợp báo cáo kết quả định kỳ theo quy định./.",
      ];
      return NextResponse.json({
        paragraphs: simulatedParagraphs,
        mode: "demo-fallback",
        notice: "Đang chạy chế độ mẫu (thêm GEMINI_API_KEY trong biến môi trường Vercel để kích hoạt AI thật).",
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    let instruction = "";
    if (action === "polish") {
      instruction = `Bạn là chuyên viên văn phòng cấp cao am hiểu thể thức văn bản Việt Nam (${systemName}). Hãy biên tập lại nội dung sau cho chuẩn văn phong hành chính công vụ: trang trọng, súc tích, rõ ràng, không dùng từ ngữ cảm thán hay văn nói. Giữ nguyên ý chính và cấu trúc mục.

Loại văn bản: ${docType}
Trích yếu: ${subject}
Nội dung hiện tại:
${currentContent}`;
    } else if (action === "bases") {
      instruction = `Bạn là chuyên gia pháp chế hành chính Việt Nam. Hãy liệt kê 3 đến 5 dòng "Căn cứ..." chuẩn xác, phù hợp nhất cho loại văn bản "${docType}" thuộc hệ thống "${systemName}" với trích yếu: "${subject || prompt}". Mỗi căn cứ trên một dòng, bắt đầu bằng chữ "Căn cứ ..." và kết thúc bằng dấu chấm phẩy (;), dòng cuối kết thúc bằng dấu chấm (.). Không viết thêm lời dẫn.`;
    } else {
      instruction = `Bạn là trợ lý chuyên soạn thảo văn bản công vụ Việt Nam theo chuẩn ${systemName}. Hãy soạn phần nội dung chính cho văn bản loại "${docType}" với trích yếu/yêu cầu: "${subject || prompt}".
Yêu cầu bắt buộc:
- Văn phong hành chính chuẩn mực, trang trọng, rõ bố cục (I, II, III hoặc 1, 2, 3 hoặc Điều 1, Điều 2 tùy loại văn bản).
- Không lặp lại Quốc hiệu, Tiêu ngữ, Số ký hiệu hay Chữ ký (hệ thống đã tự tạo khung).
- Kết thúc đoạn cuối cùng bằng dấu "./." đúng chuẩn thể thức.
- Trả về từng đoạn văn cách nhau bởi một dòng trống.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: instruction,
    });

    const rawText = response.text || "";
    const paragraphs = rawText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    return NextResponse.json({
      paragraphs,
      mode: "live-ai",
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Lỗi xử lý AI";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
