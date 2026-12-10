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
      referenceDocs = "",
    } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          error: "Chưa cấu hình GEMINI_API_KEY trên Vercel.",
          paragraphs: [
            "Đề nghị các đơn vị căn cứ chức năng, nhiệm vụ được giao tổ chức triển khai thực hiện nghiêm túc, đúng quy định.",
            "Báo cáo kết quả thực hiện về cơ quan thường trực để tổng hợp, theo dõi theo quy định./.",
          ],
          notice:
            "Chưa tìm thấy GEMINI_API_KEY trong Environment Variables trên Vercel. Vui lòng thêm biến này và Redeploy.",
        },
        { status: 200 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const refBlock =
      referenceDocs && referenceDocs.trim()
        ? `${NL}--- TÀI LIỆU CĂN CỨ / DỮ LIỆU NGƯỜI DÙNG CUNG CẤP ---${NL}${referenceDocs.slice(0, 18000)}${NL}--- HẾT TÀI LIỆU CĂN CỨ ---${NL}`
        : "";

    let instruction = "";
    if (action === "bases") {
      instruction =
        `Bạn là chuyên gia soạn thảo văn bản công vụ Việt Nam. Hãy đề xuất 3 đến 5 dòng 'Căn cứ ...;' chuẩn xác, phù hợp nhất cho loại văn bản "${docType}" thuộc "${systemName}", trích yếu: "${subject}".` +
        (refBlock
          ? ` BẮT BUỘC trích dẫn chính xác số hiệu, ngày ban hành, cơ quan ban hành và nội dung liên quan từ TÀI LIỆU CĂN CỨ người dùng cung cấp dưới đây.${refBlock}`
          : "") +
        ` Yêu cầu: Mỗi căn cứ nằm trên một dòng riêng, bắt đầu bằng chữ "Căn cứ " và kết thúc bằng dấu chấm phẩy ";". Chỉ trả về các dòng căn cứ, không thêm tiêu đề hay giải thích.`;
    } else if (action === "polish") {
      instruction =
        `Bạn là chuyên gia hiệu đính văn bản hành chính công vụ Việt Nam. Hãy chuẩn hóa lại văn phong, câu từ và bố cục nội dung sau cho trang trọng, chặt chẽ, đúng thể thức của "${docType}" thuộc "${systemName}" (trích yếu: "${subject}").` +
        refBlock +
        `${NL}Nội dung cần chuẩn hóa:${NL}${currentContent}${NL}` +
        `Yêu cầu: Chỉ trả về phần nội dung chính của văn bản (không lặp lại Quốc hiệu, số hiệu, nơi nhận hay chữ ký). Đoạn cuối cùng kết thúc bằng ký hiệu "./.". Mỗi đoạn văn cách nhau bằng một dòng trống.`;
    } else {
      instruction =
        `Bạn là chuyên gia soạn thảo văn bản công vụ Việt Nam. Hãy soạn thảo phần nội dung chính hoàn chỉnh, chặt chẽ, đúng văn phong hành chính cho loại văn bản "${docType}" thuộc "${systemName}".` +
        `${NL}Trích yếu: "${subject}"` +
        `${NL}Yêu cầu cụ thể của người soạn: "${prompt}"` +
        (refBlock
          ? `${NL}HƯỚNG DẪN ĐỌC TÀI LIỆU: Hãy phân tích kỹ TÀI LIỆU CĂN CỨ dưới đây, bám sát số liệu, căn cứ pháp lý, thẩm quyền, mốc thời gian và nội dung trọng tâm trong tài liệu để đưa vào dự thảo cho sát thực tế.${refBlock}`
          : "") +
        `${NL}Yêu cầu trình bày: Chỉ viết phần nội dung chính văn bản (không viết lại Quốc hiệu, tiêu đề, căn cứ ở đầu hay phần Nơi nhận, chữ ký ở cuối). Chia bố cục rõ ràng (mở đầu, nội dung triển khai, tổ chức thực hiện). Đoạn cuối cùng kết thúc bằng ký hiệu "./.".`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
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
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : "Lỗi kết nối Gemini API";
    console.error("AI draft error:", err);
    return NextResponse.json(
      {
        error: errMsg,
        paragraphs: [
          "Đề nghị các đơn vị căn cứ chức năng, nhiệm vụ được giao tổ chức triển khai thực hiện nghiêm túc, đúng quy định.",
          "Báo cáo kết quả thực hiện về cơ quan thường trực để tổng hợp, theo dõi theo quy định./.",
        ],
        notice: `AI tạm thời chưa phản hồi (${errMsg}). Đã nạp khung dự thảo dự phòng.`,
      },
      { status: 200 }
    );
  }
}
