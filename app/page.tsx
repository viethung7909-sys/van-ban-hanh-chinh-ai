"use client";

import React, { useEffect, useState } from "react";
import { FileText, LogIn, LogOut, UserCheck, LayoutGrid, Home } from "lucide-react";
import LandingSection, { LegalUpdateItem } from "@/components/LandingSection";
import EditorWorkspace from "@/components/EditorWorkspace";
import AuthModal from "@/components/AuthModal";
import { createClient } from "@/lib/supabase/client";

export default function HomePage() {
  const [view, setView] = useState<"landing" | "workspace">("landing");
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userName, setUserName] = useState<string | null>(null);

  const [legalUpdates, setLegalUpdates] = useState<LegalUpdateItem[]>([]);
  const [lastSynced, setLastSynced] = useState<string>(new Date().toISOString());

  useEffect(() => {
    // 1. Nạp danh sách văn bản pháp luật tự động cập nhật
    fetch("/api/legal-updates")
      .then((res) => res.json())
      .then((data) => {
        if (data.items) setLegalUpdates(data.items);
        if (data.lastSynced) setLastSynced(data.lastSynced);
      })
      .catch(() => {});

    // 2. Kiểm tra phiên đăng nhập Supabase (Google OAuth / Email)
    const supabase = createClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        setUserEmail(data.user.email || null);
        setUserName(
          data.user.user_metadata?.full_name || data.user.email?.split("@")[0] || "Cán bộ"
        );
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUserEmail(session.user.email || null);
        setUserName(
          session.user.user_metadata?.full_name ||
            session.user.email?.split("@")[0] ||
            "Cán bộ"
        );
      } else {
        setUserEmail(null);
        setUserName(null);
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUserEmail(null);
    setUserName(null);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Thanh điều hướng trên cùng */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setView("landing")}
              className="flex items-center gap-2.5 text-left"
            >
              <div className="h-9 w-9 rounded-xl bg-brand-700 text-white flex items-center justify-center shadow-sm">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-none">
                  Văn Bản Chuẩn <span className="text-brand-700">AI</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Soạn thảo chuẩn thể thức công vụ
                </div>
              </div>
            </button>

            <nav className="hidden md:flex items-center gap-1 ml-6">
              <button
                onClick={() => setView("landing")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  view === "landing"
                    ? "bg-red-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Trang chủ & Văn bản mới</span>
              </button>
              <button
                onClick={() => setView("workspace")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                  view === "workspace"
                    ? "bg-red-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Không gian soạn thảo A4</span>
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {view === "landing" && (
              <button
                onClick={() => setView("workspace")}
                className="hidden sm:inline-flex items-center rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-brand-800 transition"
              >
                Soạn văn bản ngay
              </button>
            )}

            {userEmail ? (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{userName || userEmail}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Đăng xuất"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50 transition"
              >
                <LogIn className="h-3.5 w-3.5 text-brand-700" />
                <span>Đăng nhập / Gmail</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Nội dung chính */}
      <main className="flex-1">
        {view === "landing" ? (
          <LandingSection
            onStartWorkspace={() => setView("workspace")}
            onOpenAuth={() => setAuthModalOpen(true)}
            legalUpdates={legalUpdates}
            lastSynced={lastSynced}
            userEmail={userEmail}
          />
        ) : (
          <EditorWorkspace
            legalUpdates={legalUpdates}
            userEmail={userEmail}
            onOpenAuth={() => setAuthModalOpen(true)}
          />
        )}
      </main>

      {/* Hộp thoại Đăng nhập / Đăng ký bằng Gmail */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onDemoLogin={(email, name) => {
          setUserEmail(email);
          setUserName(name);
          setView("workspace");
        }}
      />
    </div>
  );
}
