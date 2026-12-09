import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

const FALLBACK_UPDATES = [
  {
    id: "1",
    doc_code: "30/2020/NĐ-CP",
    title: "Nghị định về công tác văn thư",
    doc_type: "Nghị định",
    issuing_body: "Chính phủ",
    issued_date: "2020-03-05",
    effective_status: "Còn hiệu lực",
    category: "Hành chính",
    source_url: "https://vbpl.vn",
    summary: "Quy định chuẩn thể thức, kỹ thuật trình bày văn bản hành chính và quản lý văn bản điện tử.",
  },
  {
    id: "2",
    doc_code: "399-QĐ/TW",
    title: "Quy định về thể loại, thẩm quyền ban hành và thể thức văn bản của Đảng",
    doc_type: "Quy định",
    issuing_body: "Ban Chấp hành Trung ương",
    issued_date: "2025-04-10",
    effective_status: "Còn hiệu lực",
    category: "Đảng",
    source_url: "https://tulieuvankien.dangcongsan.vn",
    summary: "Chuẩn hóa hệ thống văn bản của các cơ quan, tổ chức Đảng từ Trung ương đến cơ sở.",
  },
  {
    id: "3",
    doc_code: "05-HD/VPTW",
    title: "Hướng dẫn một số vấn đề cụ thể về thể thức và kỹ thuật trình bày văn bản của Đảng",
    doc_type: "Hướng dẫn",
    issuing_body: "Văn phòng Trung ương Đảng",
    issued_date: "2025-05-15",
    effective_status: "Còn hiệu lực",
    category: "Đảng",
    source_url: "https://tulieuvankien.dangcongsan.vn",
    summary: "Hướng dẫn chi tiết kỹ thuật trình bày, phông chữ, căn lề và ký hiệu văn bản Đảng.",
  },
  {
    id: "4",
    doc_code: "68/2023/TT-BQP",
    title: "Thông tư quy định về công tác văn thư trong Quân đội nhân dân Việt Nam",
    doc_type: "Thông tư",
    issuing_body: "Bộ Quốc phòng",
    issued_date: "2023-09-25",
    effective_status: "Còn hiệu lực",
    category: "Quân đội",
    source_url: "https://vbpl.vn",
    summary: "Quy định thể thức văn bản quân sự, thẩm quyền ký và quản lý tài liệu trong Bộ Quốc phòng.",
  },
];

export async function GET() {
  try {
    const supabase = createServerSupabase();
    if (!supabase) {
      return NextResponse.json({
        items: FALLBACK_UPDATES,
        lastSynced: new Date().toISOString(),
        source: "builtin-seed",
      });
    }

    const { data, error } = await supabase
      .from("legal_updates")
      .select("*")
      .order("issued_date", { ascending: false })
      .limit(20);

    if (error || !data || data.length === 0) {
      return NextResponse.json({
        items: FALLBACK_UPDATES,
        lastSynced: new Date().toISOString(),
        source: "builtin-seed",
      });
    }

    return NextResponse.json({
      items: data,
      lastSynced: data[0]?.synced_at || new Date().toISOString(),
      source: "supabase-live",
    });
  } catch {
    return NextResponse.json({
      items: FALLBACK_UPDATES,
      lastSynced: new Date().toISOString(),
      source: "builtin-seed",
    });
  }
}
