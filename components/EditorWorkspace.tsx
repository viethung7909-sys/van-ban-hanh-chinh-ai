"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  FileCheck2,
  BookOpenCheck,
  Wand2,
  Building2,
} from "lucide-react";
import { SYSTEMS, SystemId } from "@/lib/docTemplates";
import { LegalUpdateItem } from "@/components/LandingSection";

interface EditorWorkspaceProps {
  legalUpdates: LegalUpdateItem[];
  userEmail: string | null;
  onOpenAuth: () => void;
}

const NL = String.fromCharCode(10);
const PARA_SEP = NL + NL;

export default function EditorWorkspace({
  legalUpdates,
  userEmail,
  onOpenAuth,
}: EditorWorkspaceProps) {
  const [systemId, setSystemId] = useState<SystemId>("hanh-chinh");
  const currentSystem = SYSTEMS[systemId];

  const [docTypeId, setDocTypeId] = useState<string>(currentSystem.docTypes[0].id);
  const currentDocType = useMemo(() => {
    return (
      currentSystem.docTypes.find((d) => d.id === docTypeId) || currentSystem.docTypes[0]
    );
  }, [currentSystem, docTypeId]);

  // Thông tin cơ quan & thể thức
  const [agencyParent, setAgencyParent] = useState(currentSystem.headerLeftTop);
  const [agencyName, setAgencyName] = useState(currentSystem.headerLeftBottom);
  const [docNumber, setDocNumber] = useState(`125/${currentDocType.code}-VP`);
  const [locationDate, setLocationDate] = useState("Hà Nội, ngày 08 tháng 12 năm 2026");
  const [subject, setSubject] = useState(currentDocType.defaultSubject);
  const [basesText, setBasesText] = useState(currentDocType.defaultBases.join(NL));
  const [bodyText, setBodyText] = useState(currentDocType.defaultBody.join(PARA_SEP));
  const [signerAuth, setSignerAuth] = useState(`KT. GIÁM ĐỐC${NL}PHÓ GIÁM ĐỐC`);
  const [signerName, setSignerName] = useState("Nguyễn Văn A");
  const [recipients, setRecipients] = useState(
    `- Như trên;${NL}- Lãnh đạo cơ quan (để b/c);${NL}- Lưu: VT, VP.`
  );

  // AI Panel
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [activeRightTab, setActiveRightTab] = useState<"ai" | "legal" | "check">("ai");

  const handleSwitchSystem = (newSys: SystemId) => {
    setSystemId(newSys);
    const sysCfg = SYSTEMS[newSys];
    const firstDoc = sysCfg.docTypes[0];
    setDocTypeId(firstDoc.id);
    setAgencyParent(sysCfg.headerLeftTop);
    setAgencyName(sysCfg.headerLeftBottom);
    setDocNumber(`125/${firstDoc.code}-VP`);
    setSubject(firstDoc.defaultSubject);
    setBasesText(firstDoc.defaultBases.join(NL));
    setBodyText(firstDoc.defaultBody.join(PARA_SEP));
    setSignerAuth(newSys === "dang" ? `T/M BAN THƯỜNG VỤ${NL}BÍ THƯ` : "GIÁM ĐỐC");
  };

  const handleSelectDocType = (newDocId: string) => {
    setDocTypeId(newDocId);
    const found = currentSystem.docTypes.find((d) => d.id === newDocId);
    if (found) {
      setDocNumber(`125/${found.code}-VP`);
      setSubject(found.defaultSubject);
      setBasesText(found.defaultBases.join(NL));
      setBodyText(found.defaultBody.join(PARA_SEP));
    }
  };

  const handleRunAI = async (action: "generate" | "polish" | "bases") => {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          systemName: `${currentSystem.name} (${currentSystem.regulation})`,
          docType: currentDocType.name,
          subject,
          prompt: aiPrompt || subject,
          currentContent: bodyText,
        }),
      });
      const data = await res.json();
      if (data.paragraphs && Array.isArray(data.paragraphs)) {
        if (action === "bases") {
          setBasesText(data.paragraphs.join(NL));
        } else {
          setBodyText(data.paragraphs.join(PARA_SEP));
        }
      }
      if (data.notice) {
        setAiNotice(data.notice);
      }
    } catch {
      setAiNotice("Không thể kết nối máy chủ AI. Vui lòng thử lại.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleInsertLegalBase = (item: LegalUpdateItem) => {
    const newLine = `Căn cứ ${item.doc_type} số ${item.doc_code} ngày ${item.issued_date} của ${item.issuing_body} ${item.title.toLowerCase()};`;
    setBasesText((prev) => (prev.trim() ? `${prev.trim()}${NL}${newLine}` : newLine));
  };

  // Kiểm tra thể thức tự động
  const complianceChecks = useMemo(() => {
    const issues: Array<{ ok: boolean; text: string }> = [];
    issues.push({
      ok: Boolean(agencyName.trim()),
      text: "Tên cơ quan/tổ chức ban hành đã được khai báo đầy đủ.",
    });
    issues.push({
      ok: Boolean(docNumber.trim() && docNumber.includes("/")),
      text: `Số và ký hiệu văn bản (${docNumber || "trống"}) đúng định dạng có dấu gạch chéo (/).`,
    });
    issues.push({
      ok: Boolean(subject.trim().length >= 10),
      text: "Trích yếu nội dung văn bản rõ ràng, đầy đủ ý.",
    });
    issues.push({
      ok: bodyText.trim().endsWith("./."),
      text: "Đoạn kết thúc văn bản có ký hiệu kết thúc chuẩn (./.).",
    });
    issues.push({
      ok: recipients.includes("Lưu:"),
      text: "Mục Nơi nhận có thành phần lưu văn thư/đơn vị soạn thảo (Lưu: VT...).",
    });
    return issues;
  }, [agencyName, docNumber, subject, bodyText, recipients]);

  // Xuất file Word (.doc) giữ nguyên bảng Quốc hiệu chuẩn A4
  const handleExportWord = () => {
    const basesHtml = basesText
      .split(NL)
      .filter((l) => l.trim())
      .map((l) => `<p style="margin: 3pt 0; font-style: italic; text-indent: 1cm;">${l}</p>`)
      .join("");

    const bodyHtml = bodyText
      .split(NL)
      .filter((l) => l.trim())
      .map((l) => `<p style="margin: 6pt 0; text-align: justify; text-indent: 1cm;">${l}</p>`)
      .join("");

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${currentDocType.name}</title>
      <style>
        @page { size: 21cm 29.7cm; margin: 2cm 1.5cm 2cm 3cm; }
        body { font-family: "Times New Roman", serif; font-size: 14pt; line-height: 1.4; color: #000; }
        table { width: 100%; border-collapse: collapse; }
        td { vertical-align: top; }
      </style>
      </head>
      <body>
        <table>
          <tr>
            <td style="width: 42%; text-align: center;">
              <div style="font-size: 12pt;">${agencyParent.toUpperCase()}</div>
              <div style="font-size: 13pt; font-weight: bold;">${agencyName.toUpperCase()}</div>
              <div style="font-size: 12pt;">________</div>
              <div style="font-size: 13pt; margin-top: 6pt;">Số: ${docNumber}</div>
            </td>
            <td style="width: 58%; text-align: center;">
              <div style="font-size: 12pt; font-weight: bold;">${currentSystem.headerRightTop}</div>
              ${
                currentSystem.headerRightBottom
                  ? `<div style="font-size: 13pt; font-weight: bold;">${currentSystem.headerRightBottom}</div>
                     <div style="font-size: 12pt;">_______________</div>`
                  : `<div style="font-size: 12pt;">* * *</div>`
              }
              <div style="font-size: 13pt; font-style: italic; margin-top: 6pt;">${locationDate}</div>
            </td>
          </tr>
        </table>

        <div style="text-align: center; margin-top: 16pt; margin-bottom: 12pt;">
          ${
            currentDocType.id === "cong-van" ||
            currentDocType.id === "cong-van-dang" ||
            currentDocType.id === "cong-van-qd"
              ? `<div style="font-size: 13pt; font-weight: bold;">${subject}</div>`
              : `<div style="font-size: 14pt; font-weight: bold;">${currentDocType.name}</div>
                 <div style="font-size: 14pt; font-weight: bold; margin-top: 4pt;">${subject}</div>`
          }
        </div>

        ${basesHtml}
        <div style="margin-top: 8pt;">${bodyHtml}</div>

        <table style="margin-top: 18pt;">
          <tr>
            <td style="width: 52%; font-size: 12pt;">
              <div style="font-weight: bold; font-style: italic;">Nơi nhận:</div>
              <div style="white-space: pre-line;">${recipients}</div>
            </td>
            <td style="width: 48%; text-align: center;">
              <div style="font-weight: bold; white-space: pre-line;">${signerAuth}</div>
              <div style="height: 65pt;"></div>
              <div style="font-weight: bold;">${signerName}</div>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", htmlContent], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentDocType.code}-${docNumber.replace(/[^a-zA-Z0-9-_]/g, "_")}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-5">
      {/* Thanh chọn 3 hệ thống thể thức */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm mb-5">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(SYSTEMS) as SystemId[]).map((sysKey) => {
            const sys = SYSTEMS[sysKey];
            const active = sysKey === systemId;
            return (
              <button
                key={sysKey}
                onClick={() => handleSwitchSystem(sysKey)}
                className={`px-4 py-2 rounded-xl text-left transition border ${
                  active
                    ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold">{sys.name}</div>
                <div className={`text-[10px] ${active ? "text-red-100" : "text-slate-500"}`}>
                  {sys.regulation}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tải file Word (.doc)</span>
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In / Lưu PDF A4</span>
          </button>
        </div>
      </div>

      {/* Bố cục 3 cột: Cấu hình & Mẫu | Khổ giấy A4 | Trợ lý AI & Văn bản mới */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Cột trái: Loại văn bản & Thông tin hành chính */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
              1. Chọn loại văn bản ({currentSystem.badge})
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {currentSystem.docTypes.map((dt) => (
                <button
                  key={dt.id}
                  onClick={() => handleSelectDocType(dt.id)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    dt.id === currentDocType.id
                      ? "border-brand-600 bg-red-50/70 text-brand-800"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="text-xs font-bold">{dt.name}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">{dt.note}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-brand-700" />
                <span>2. Thông tin ban hành</span>
              </h3>
              {!userEmail && (
                <button
                  onClick={onOpenAuth}
                  className="text-[11px] font-semibold text-brand-700 hover:underline"
                >
                  Lưu mặc định
                </button>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Cơ quan chủ quản
              </label>
              <input
                value={agencyParent}
                onChange={(e) => setAgencyParent(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Tên cơ quan / tổ chức ban hành
              </label>
              <input
                value={agencyName}
                onChange={(e) => setAgencyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Số & Ký hiệu
                </label>
                <input
                  value={docNumber}
                  onChange={(e) => setDocNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Địa danh, ngày tháng
                </label>
                <input
                  value={locationDate}
                  onChange={(e) => setLocationDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Trích yếu nội dung
              </label>
              <textarea
                rows={2}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Thẩm quyền ký
                </label>
                <textarea
                  rows={2}
                  value={signerAuth}
                  onChange={(e) => setSignerAuth(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Họ tên người ký
                </label>
                <input
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Cột giữa: Trang A4 chuẩn thể thức */}
        <div className="xl:col-
