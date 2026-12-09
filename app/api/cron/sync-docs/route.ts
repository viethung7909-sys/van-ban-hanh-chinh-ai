import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * Endpoint chạy tự động hằng ngày bởi Vercel Cron (cấu hình trong vercel.json)
 * Nhiệm vụ: Quét nguồn dữ liệu văn bản chính thống (RSS/Cổng thông tin) -> Lọc trùng -> Cập nhật vào bảng legal_updates
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  // Bảo vệ endpoint khỏi truy cập trái phép nếu đã đặt CRON_SECRET
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({
      ok: false,
      message: "Chưa cấu hình NEXT_PUBLIC_SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY",
    });
  }

  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    // 1. Lấy nguồn RSS chính thống từ Cổng Thông tin điện tử Chính phủ (baochinhphu.vn / chinhphu.vn)
    const rssSources = [
      {
        url: "https://baochinhphu.vn/rss/tin-chi-dao-dieu-hanh.rss",
        category: "Hành chính",
        issuingBody: "Chính phủ / Thủ tướng Chính phủ",
      },
    ];

    const collectedItems: Array<{
      doc_code: string;
      title: string;
      doc_type: string;
      issuing_body: string;
      issued_date: string;
      effective_status: string;
      category: string;
      source_url: string;
      summary: string;
      synced_at: string;
    }> = [];

    for (const src of rssSources) {
      try {
        const res = await fetch(src.url, { next: { revalidate: 0 } });
        if (!res.ok) continue;
        const xml = await res.text();

        // Phân tích thẻ <item> đơn giản từ RSS chính thống
        const itemMatches = xml.match(/<item>([\s\S]*?)<\/item>/g) || [];
        for (const rawItem of itemMatches.slice(0, 10)) {
          const titleMatch = rawItem.match(/<title><!\[CDATA\[([\s\S]*?)\]\]><\/title>|<title>([\s\S]*?)<\/title>/);
          const linkMatch = rawItem.match(/<link>([\s\S]*?)<\/link>/);
          const descMatch = rawItem.match(/<description><!\[CDATA\[([\s\S]*?)\]\]><\/description>|<description>([\s\S]*?)<\/description>/);

          const cleanTitle = (titleMatch?.[1] || titleMatch?.[2] || "").trim();
          const cleanLink = (linkMatch?.[1] || "").trim();
          const cleanDesc = (descMatch?.[1] || descMatch?.[2] || "")
            .replace(/<[^>]+>/g, "")
            .trim()
            .slice(0, 260);

          if (!cleanTitle || !cleanLink) continue;

          // Trích xuất số ký hiệu nếu có trong tiêu đề (vd: 123/QĐ-TTg, 45/2026/NĐ-CP)
          const codeRegex = /(\d+\/(?:\d+\/)?[A-ZĐƯƠĂÂÊÔa-zđươăâêô\-]+)/;
          const foundCode = cleanTitle.match(codeRegex)?.[1];
          const docCode = foundCode || `CĐĐH-${Buffer.from(cleanLink).toString("base64").slice(0, 12)}`;

          collectedItems.push({
            doc_code: docCode,
            title: cleanTitle,
            doc_type: foundCode ? "Văn bản chỉ đạo" : "Thông tin điều hành",
            issuing_body: src.issuingBody,
            issued_date: new Date().toISOString().slice(0, 10),
            effective_status: "Mới ban hành",
            category: src.category,
            source_url: cleanLink,
            summary: cleanDesc || cleanTitle,
            synced_at: new Date().toISOString(),
          });
        }
      } catch {
        // Tiếp tục nguồn tiếp theo nếu một nguồn tạm gián đoạn
      }
    }

    if (collectedItems.length > 0) {
      const { error } = await supabase
        .from("legal_updates")
        .upsert(collectedItems, { onConflict: "doc_code" });

      if (error) {
        return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({
      ok: true,
      syncedCount: collectedItems.length,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Sync error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
