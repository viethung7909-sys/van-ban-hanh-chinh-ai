import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Văn Bản Chuẩn AI — Trợ lý soạn thảo văn bản hành chính, Đảng, Quân đội",
  description:
    "Hệ thống soạn thảo văn bản chuẩn thể thức Nghị định 30/2020/NĐ-CP, Quy định 399-QĐ/TW, Thông tư 68/2023/TT-BQP tích hợp AI biên tập và tự động cập nhật dữ liệu pháp luật mới.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi">
      <body className="bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
