"use client";

import React from "react";
import {
  FileText,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  Shield,
  ArrowRight,
  Scale,
  BookOpen,
  ExternalLink,
} from "lucide-react";

export interface LegalUpdateItem {
  id: string;
  doc_code: string;
  title: string;
  doc_type: string;
  issuing_body: string;
  issued_date: string;
  effective_status: string;
  category: string;
  source_url: string;
  summary: string;
}

interface LandingSectionProps {
  onStartWorkspace: () => void;
  onOpenAuth: () => void;
  legalUpdates: LegalUpdateItem[];
  lastSynced: string;
  userEmail: string | null;
}

export default function LandingSection({
  onStartWorkspace,
  onOpenAuth,
  legalUpdates,
  lastSynced,
  userEmail,
}: LandingSectionProps) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-red-50/60 via-white to-slate-50">
      {/* Hero Banner */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-red-100/80 border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-brand-800">
              <Sparkles className="h-3.5 w-3.5 text-brand-700" />
              <span>Nền tảng chuyên biệt hỗ trợ soạn thảo văn bản công vụ</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Soạn thảo văn bản chuẩn thể thức{" "}
              <span className="text-brand-700">trong vài phút</span> với Trợ lý AI
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Tự động căn chuẩn thể thức khổ A4 theo <strong>Nghị định 30/2020/NĐ-CP</strong>,{" "}
              <strong>Quy định 399-QĐ/TW</strong> và <strong>Thông tư 68/2023/TT-BQP</strong>.
              Tích hợp AI biên tập văn phong hành chính và đồng bộ văn bản quy phạm pháp luật mới hằng ngày.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={onStartWorkspace}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-red-700/20 hover:bg-brand-800 transition"
              >
                <span>Vào trình soạn thảo ngay</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              {!userEmail && (
                <button
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
                >
                  <span>Đăng ký / Đăng nhập bằng Gmail</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200/80 max-w-xl">
              <div>
                <div className="text-2xl font-extrabold text-brand-700">3 Hệ thống</div>
                <div className="text-xs text-slate-500">Hành chính • Đảng • Quân đội</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-brand-700">100% A4</div>
                <div className="text-xs text-slate-500">Lề 20-20-30-15mm, Times New Roman</div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-brand-700">Tự động</div>
                <div className="text-xs text-slate-500">Cập nhật văn bản mới từ nguồn chính thống</div>
              </div>
            </div>
          </div>

          {/* Bảng tin văn bản cập nhật tự động ngay trên trang chủ */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white border border-slate-200 shadow-xl overflow-hidden">
              <div className="bg-slate-900 px-5 py-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-4 w-4 text-emerald-400" />
                  <span className="text-sm font-bold">Văn bản & Quy định mới cập nhật</span>
                </div>
                <span className="text-[11px] bg-white/10 px-2 py-0.5 rounded text-slate-300">
                  Đồng bộ tự động
                </span>
              </div>

              <div className="divide-y divide-slate-100 max-h-[390px] overflow-y-auto">
                {legalUpdates.slice(0, 5).map((item) => (
                  <div key={item.id} className="p-4 hover:bg-slate-50 transition">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center rounded-md bg-red-50 px-2 py-0.5 text-xs font-bold text-brand-700 border border-red-100">
                        {item.doc_code}
                      </span>
                      <span className="text-[11px] text-slate-400">{item.issued_date}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-800 line-clamp-2">
                      {item.title}
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{item.summary}</p>
                    <div className="flex items-center justify-between mt-2 text-[11px]">
                      <span className="text-emerald-700 font-medium">● {item.effective_status}</span>
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-brand-700 hover:underline font-medium"
                      >
                        <span>Nguồn chính thống</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-slate-50 px-5 py-2.5 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                <span>Cập nhật gần nhất: {new Date(lastSynced).toLocaleDateString("vi-VN")}</span>
                <button
                  onClick={onStartWorkspace}
                  className="font-semibold text-brand-700 hover:underline"
                >
                  Chèn căn cứ vào văn bản →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Hệ thống thể thức hỗ trợ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-200">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <h2 className="text-2xl font-bold text-slate-900">
            Chuẩn hóa đầy đủ 3 hệ thống thể thức văn bản
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Chọn đúng hệ thống cơ quan ban hành để tự động áp dụng phông chữ, Quốc hiệu/Tiêu ngữ, số ký hiệu và thẩm quyền ký.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-red-50 text-brand-700 flex items-center justify-center mb-4">
              <Scale className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Hành chính Nhà nước</h3>
            <p className="text-xs font-semibold text-brand-700 mt-0.5">Nghị định 30/2020/NĐ-CP</p>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Hỗ trợ Công văn, Tờ trình, Quyết định, Kế hoạch, Báo cáo, Thông báo... Tự động định dạng số/ký hiệu, trích yếu và nơi nhận.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-red-50 text-brand-700 flex items-center justify-center mb-4">
              <BookOpen className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Văn bản của Đảng</h3>
            <p className="text-xs font-semibold text-brand-700 mt-0.5">
              QĐ 399-QĐ/TW & HD 05-HD/VPTW
            </p>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Chuẩn hóa tiêu đề Đảng Cộng sản Việt Nam, ký hiệu văn bản cấp ủy (NQ/ĐU, CV/ĐU, KH/ĐU, BC/ĐU) và thẩm quyền ký T/M Ban Thường vụ.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 border border-slate-200 shadow-sm">
            <div className="h-10 w-10 rounded-xl bg-red-50 text-brand-700 flex items-center justify-center mb-4">
              <Shield className="h-5 w-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900">Văn bản Quân đội</h3>
            <p className="text-xs font-semibold text-brand-700 mt-0.5">Thông tư 68/2023/TT-BQP</p>
            <p className="text-sm text-slate-600 mt-3 leading-relaxed">
              Đáp ứng quy chuẩn trình bày văn bản quân sự (Chỉ thị, Kế hoạch, Công văn, Mệnh lệnh) và nhắc nhở quy định bảo mật công vụ.
            </p>
          </div>
        </div>
      </section>

      {/* Quy trình 3 bước */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-200">
        <div className="rounded-2xl bg-slate-900 text-white p-8 sm:p-10">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="flex gap-4">
              <div className="h-9 w-9 rounded-full bg-brand-600 flex items-center justify-center font-bold shrink-0">
                1
              </div>
              <div>
                <h4 className="font-bold text-base">Đăng nhập bằng Gmail</h4>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Lưu thông tin cơ quan, chức danh người ký mặc định và quản lý kho văn bản nháp cá nhân an toàn.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="h-9 w-9 rounded-full bg-brand-600 flex items-center justify-center font-bold shrink-0">
                2
              </div>
              <div>
                <h4 className="font-bold text-base">Chọn mẫu & Nhập ý chính cho AI</h4>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  AI tự động triển khai nội dung chuẩn văn phong công vụ, gợi ý căn cứ pháp lý mới cập nhật.
                </p>
              </div>
            </div>

            <div className="flex gap-4">
              <div className="h-9 w-9 rounded-full bg-brand-600 flex items-center justify-center font-bold shrink-0">
                3
              </div>
              <div>
                <h4 className="font-bold text-base">Rà soát thể thức & Xuất Word/PDF</h4>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  Chỉnh sửa trực tiếp trên trang A4, xuất file Word (.doc) hoặc in PDF trình ký ngay lập tức.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              <span>Sẵn sàng triển khai trên Vercel + Supabase cho cơ quan, đơn vị</span>
            </div>
            <button
              onClick={onStartWorkspace}
              className="rounded-xl bg-white px-5 py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-100 transition"
            >
              Mở trình soạn thảo ngay
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
