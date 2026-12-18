"use client";

import React, { useEffect, useState } from "react";
import { FileSignature, LogIn, LogOut, UserCheck } from "lucide-react";
import EditorWorkspace, { LegalUpdateItem } from "@/components/EditorWorkspace";
import AuthModal from "@/components/AuthModal";

const DEFAULT_LEGAL_UPDATES: LegalUpdateItem[] = [
  {
    id: "nd-30-2020",
    code: "Nghị định 30/2020/NĐ-CP",
    title: "Công tác văn thư và thể thức văn bản hành chính",
    summary: "Quy định chuẩn trình bày, thẩm quyền ký, số ký hiệu và nơi nhận.",
    system_type: "hanh-chinh",
  },
  {
    id: "qd-dang-66",
    code: "Quy định của Đảng",
    title: "Thể thức và kỹ thuật trình bày văn bản của Đảng",
    summary: "Áp dụng ký hiệu T/M, cách trình bày nơi nhận và lưu văn bản Đảng.",
    system_type: "dang",
  },
];

export default function DocumentStudioPage() {
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [legalUpdates, setLegalUpdates] = useState<LegalUpdateItem[]>(
    DEFAULT_LEGAL_UPDATES
  );

  useEffect(() => {
    let mounted = true;

    async function initSupabaseData() {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!url || !anonKey) return;

      try {
        const { createBrowserClient } = await import("@supabase/ssr");
        const supabase = createBrowserClient(url, anonKey);

        const { data: userData } = await supabase.auth.getUser();
        if (mounted && userData.user?.email) {
          setUserEmail(userData.user.email);
        }

        const { data: updatesData, error } = await supabase
          .from("legal_updates")
          .select("id,title,code,summary,effective_date,system_type")
          .limit(20);

        if (mounted && !error && Array.isArray(updatesData) && updatesData.length > 0) {
          setLegalUpdates(updatesData);
        }
      } catch {
        // Bỏ qua nếu chưa cấu hình Supabase để trang vẫn dùng được
      }
    }

    void initSupabaseData();

    return () => {
      mounted = false;
    };
  }, []);

  const handleSignOut = async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (url && anonKey) {
      try {
        const { createBrowserClient } = await import("@supabase/ssr");
        const supabase = createBrowserClient(url, anonKey);
        await supabase.auth.signOut();
      } catch {
        // Bỏ qua lỗi mạng khi đăng xuất
      }
    }
    setUserEmail(null);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-brand-700 text-white flex items-center justify-center shrink-0 shadow-sm">
              <FileSignature className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Trợ lý Soạn thảo Văn bản Hành chính &amp; Đảng
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                Đọc PDF/Word tại máy • Dựng đề cương bám sát căn cứ • Xuất A4 chuẩn thể thức
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {userEmail ? (
              <>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-[11px] font-semibold text-emerald-800">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span className="max-w-[180px] truncate">{userEmail}</span>
                </span>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Thoát</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-800 transition"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập / Đăng ký</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <EditorWorkspace
          legalUpdates={legalUpdates}
          userEmail={userEmail}
          onOpenAuth={() => setShowAuthModal(true)}
        />
      </main>

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={(email) => {
            setUserEmail(email);
            setShowAuthModal(false);
          }}
        />
      )}
    </div>
  );
}
