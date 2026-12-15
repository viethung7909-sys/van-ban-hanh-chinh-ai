import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function POST(req: NextRequest) {
  try {
    const apiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
      process.env.NEXT_PUBLIC_GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "Chưa cấu hình biến môi trường GEMINI_API_KEY trên Vercel. Vui lòng thêm GEMINI_API_KEY trong Settings > Environment Variables rồi Redeploy.",
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Không nhận được tệp tải lên." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const lowerName = file.name.toLowerCase();
    const mimeType =
      file.type && file.type !== "application/octet-stream"
        ? file.type
        : lowerName.endsWith(".pdf")
        ? "application/pdf"
        : lowerName.endsWith(".png")
        ? "image/png"
        : lowerName.endsWith(".webp")
        ? "image/webp"
        : "image/jpeg";

    const prompt =
      "Hãy trích xuất toàn bộ nội dung văn bản tiếng Việt có trong tệp này một cách chính xác, đầy đủ từng trang, từng mục, số hiệu, căn cứ pháp lý, ngày tháng, nội dung và bảng biểu (trình bày từng dòng rõ ràng). Chỉ trả về phần nội dung văn bản đã trích xuất, không thêm lời chào hay nhận xét.";

    const modelsToTry = [
      "gemini-3.5-flash-lite",
      "gemini-4-hydrogen",
      "gemini-3.8-flash",
    ];

    let lastError = "Mô hình AI đang quá tải tạm thời. Vui lòng thử lại sau ít giây.";
    let isQuotaExceeded = false;
    let isHighDemand = false;

    for (const modelName of modelsToTry) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${encodeURIComponent(
            apiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: mimeType,
                        data: base64Data,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
              },
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          const msg =
            data?.error?.message || `Lỗi Gemini API (${response.status})`;
          lastError = msg;

          if (
            response.status === 429 ||
            /quota|exceeded|limit:\s*0/i.test(msg)
          ) {
            isQuotaExceeded = true;
          }

          if (
            response.status === 503 ||
            /high demand|overloaded|unavailable/i.test(msg)
          ) {
            isHighDemand = true;
            if (attempt < 2) {
              await sleep(1200 * attempt);
              continue;
            }
          }

          break;
        }

        const extractedText =
          data?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text || "")
            .join("\n")
            .trim() || "";

        if (extractedText) {
          return NextResponse.json({
            text: extractedText,
            model: modelName,
          });
        }
        break;
      }
    }

    return NextResponse.json(
      {
        error: lastError,
        quotaExceeded: isQuotaExceeded,
        highDemand: isHighDemand,
      },
      { status: isQuotaExceeded ? 429 : isHighDemand ? 503 : 502 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi xử lý tệp trên máy chủ.",
      },
      { status: 500 }
    );
  }
}
