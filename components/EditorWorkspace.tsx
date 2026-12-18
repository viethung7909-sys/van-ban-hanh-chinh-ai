"use client";

import React, { useState, useMemo } from "react";
import {
  Sparkles,
  Download,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Plus,
  FileCheck2,
  Wand2,
  Building2,
  Upload,
  FileText,
  Trash2,
  SearchCheck,
  ArrowRightCircle,
  BookOpen,
  UserCheck,
  LogIn,
  ShieldCheck,
  Columns2,
  Eye,
  Highlighter,
  Layers,
  Mic,
  FileSpreadsheet,
  LayoutGrid,
  ClipboardList,
} from "lucide-react";
import { SYSTEMS, SystemId } from "@/lib/docTemplates";

export interface LegalUpdateItem {
  id?: string;
  title?: string;
  code?: string;
  summary?: string;
  effective_date?: string;
  system_type?: string;
}

export interface EditorWorkspaceProps {
  legalUpdates?: LegalUpdateItem[];
  userEmail?: string | null;
  onOpenAuth?: () => void;
}

interface DocTypeOption {
  id: string;
  name: string;
  code: string;
  note?: string;
  defaultSubject: string;
  defaultBases?: string[];
  defaultBody?: string[];
}

interface DetectedIssue {
  id: string;
  category: "Thể thức" | "Chính tả" | "Gợi ý";
  original: string;
  suggestion: string;
  reason: string;
}

type ToolMode = "draft" | "aggregate" | "meeting" | "ocr";

const NL = String.fromCharCode(10);
const PARA_SEP = NL + NL;
const ACCEPTED_FILE_TYPES =
  ".docx,.doc,.pdf,.png,.jpg,.jpeg,.webp,.bmp,.txt,.md,.html,.csv,.mp3,.wav,.m4a";

// Các câu mẫu chuẩn định hướng chiều tham mưu để người dùng chọn & chỉnh sửa nhanh
const ROLE_PROMPT_TEMPLATES: Array<{ label: string; text: string }> = [
  {
    label: "Báo cáo kết quả (cấp dưới)",
    text: "Vai trò của tôi: [Đơn vị cấp dưới / Phòng tham mưu] — Mục đích: Báo cáo kết quả thực hiện gửi cấp trên — Kỳ báo cáo: [6 tháng đầu năm / năm 2026].",
  },
  {
    label: "Kế hoạch triển khai cụ thể",
    text: "Vai trò của tôi: [Cơ quan chủ trì thực hiện] — Mục đích: Xây dựng Kế hoạch triển khai chi tiết bám sát văn bản giao việc — Thời hạn hoàn thành: [quý/năm 2026].",
  },
  {
    label: "Tờ trình xin chủ trương",
    text: "Vai trò của tôi: [Đơn vị tham mưu] — Mục đích: Tờ trình đề xuất lãnh đạo phê duyệt chủ trương/kinh phí/phương án — Trọng tâm cần xin ý kiến: [...].",
  },
  {
    label: "Công văn đôn đốc / phối hợp",
    text: "Vai trò của tôi: [Cơ quan đầu mối] — Mục đích: Đôn đốc các đơn vị trực thuộc/phối hợp báo cáo kết quả — Hạn gửi về: [ngày/tháng/2026].",
  },
  {
    label: "Báo cáo tổng hợp nhiều đơn vị",
    text: "Vai trò của tôi: [Bộ phận tổng hợp] — Mục đích: Tổng hợp số liệu, khó khăn và kiến nghị từ nhiều báo cáo bộ phận — Kỳ tổng hợp: [...].",
  },
];

function formatDocNumberBySystem(sysId: SystemId, code: string): string {
  return sysId === "dang" ? `798-${code}/TU` : `125/${code}-VP`;
}

function stripMarkdownArtifacts(raw: string): string {
  return raw
    .replace(/\*\*+/g, "")
    .replace(/__+/g, "")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^>\s*/gm, "")
    .replace(/\r\n/g, NL)
    .trim();
}

function isBoilerplateOrBannerLine(line: string): boolean {
  const t = line.trim();
  if (!t || t.length < 2) return true;
  if (/^\[Tài liệu:.*\]$/i.test(t) || /^\[Trang \d+/i.test(t)) return true;
  if (/^\$[\^\w]+\$$/.test(t) || /^[\*\-_~=•·+]+$/.test(t)) return true;

  const normalized = t
    .toUpperCase()
    .replace(/\s+/g, " ")
    .replace(/[.…:;,]+$/g, "")
    .trim();

  const boilerplateExact = new Set([
    "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    "CONG HOA XA HOI CHU NGHIA VIET NAM",
    "ĐỘC LẬP - TỰ DO - HẠNH PHÚC",
    "ĐỘC LẬP – TỰ DO – HẠNH PHÚC",
    "ĐỘC LẬP, TỰ DO, HẠNH PHÚC",
    "DOC LAP - TU DO - HANH PHUC",
    "ĐẢNG CỘNG SẢN VIỆT NAM",
    "NƠI NHẬN",
    "NHƯ TRÊN",
    "LÃNH ĐẠO CƠ QUAN (ĐỂ B/C)",
    "LƯU: VT, VP",
    "LƯU VT, VP",
    "KT. GIÁM ĐỐC",
    "PHÓ GIÁM ĐỐC",
    "GIÁM ĐỐC",
  ]);

  if (boilerplateExact.has(normalized)) return true;
  if (/^[^\s,]+,\s*ngày\s+\d{1,2}\s+tháng\s+\d{1,2}\s+năm\s+\d{4}/i.test(t)) {
    return true;
  }

  return false;
}

function cleanExtractedLines(raw: string): string {
  return stripMarkdownArtifacts(raw)
    .split(/\n/)
    .map((line) =>
      line
        .replace(/\$[\^_]?\d+\$?/g, " ")
        .replace(/[ \t]+/g, " ")
        .trim()
    )
    .filter((line) => !isBoilerplateOrBannerLine(line))
    .join(NL)
    .replace(/\n{3,}/g, PARA_SEP)
    .trim();
}

function parseApiResponseSafely(rawText: string): {
  data: Record<string, unknown> | null;
  plainError: string | null;
} {
  const trimmed = (rawText || "").trim();
  if (!trimmed) {
    return { data: null, plainError: "Máy chủ trả về phản hồi rỗng." };
  }
  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed === "object") {
      return { data: parsed as Record<string, unknown>, plainError: null };
    }
  } catch {
    // Không phải JSON hợp lệ
  }

  const compact = trimmed.replace(/\s+/g, " ").slice(0, 180);
  if (/^an error occurred/i.test(compact)) {
    return {
      data: null,
      plainError:
        "Máy chủ gặp sự cố xử lý tệp (có thể do tệp lớn hoặc quá thời gian chờ).",
    };
  }
  if (/request entity too large|413/i.test(compact)) {
    return {
      data: null,
      plainError:
        "Dung lượng tệp tải lên vượt giới hạn của máy chủ. Hãy nén PDF hoặc chia nhỏ nội dung.",
    };
  }
  return {
    data: null,
    plainError: `Phản hồi từ máy chủ không đúng định dạng JSON (${compact}).`,
  };
}

function buildAdvisoryChecklist(rawContext: string, bodyDraft: string): string {
  const cleanCtx = cleanExtractedLines(rawContext);
  const lines = cleanCtx
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Văn bản gốc đang giao việc gì
  const refMatches = extractDocumentCitations(cleanCtx);
  const taskLine =
    lines.find((l) =>
      /(kế hoạch|quyết định|công văn|đề án|tổ chức thực hiện|chỉ đạo|nhiệm vụ|yêu cầu)/i.test(
        l
      )
    ) ||
    lines[0] ||
    "Chưa rõ nội dung giao việc cụ thể.";

  // 2. Đếm & gợi ý các ô [...] cần xin số liệu
  const bracketMatches = bodyDraft.match(/\[[^\]]{1,80}\]/g) || [];
  const sampleBrackets = Array.from(new Set(bracketMatches)).slice(0, 5);

  // 3. Mốc thời hạn / đầu mối phối hợp
  const deadlineMatches =
    cleanCtx.match(
      /(?:trước ngày|ngày|quý|tháng|năm)\s+\d{1,2}(?:\/\d{1,2})?(?:\/\d{4})?|(?:trước ngày|hạn chót)[^.;\n]{0,40}/gi
    ) || [];
  const uniqueDeadlines = Array.from(
    new Set(deadlineMatches.map((m) => m.trim()))
  ).slice(0, 4);

  return [
    "PHÂN TÍCH YÊU CẦU THAM MƯU (3 Ý CẦN KIỂM TRA TRƯỚC KHI TRÌNH KÝ):",
    `1. Văn bản gốc đang giao việc gì: ${taskLine.slice(0, 140)}${
      refMatches.length > 0 ? ` (${refMatches.slice(0, 2).join(" ")})` : ""
    }`,
    `2. Các ô [...] bắt buộc phải xin số liệu (${bracketMatches.length} chỗ): ${
      sampleBrackets.length > 0
        ? sampleBrackets.join("; ")
        : "Không còn ô [...] nào chưa điền."
    }`,
    `3. Mốc thời hạn / đầu mối cần đối chiếu: ${
      uniqueDeadlines.length > 0
        ? uniqueDeadlines.join("; ")
        : "Chưa phát hiện mốc ngày/hạn cụ thể trong phần chữ trích xuất — cần rà lại văn bản gốc."
    }`,
  ].join(NL);
}

async function extractPdfTextLocally(
  buffer: ArrayBuffer,
  onProgress?: (msg: string) => void
): Promise<string> {
  try {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

    const loadingTask = pdfjs.getDocument({ data: buffer });
    const pdf = await loadingTask.promise;
    const pageTexts: string[] = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      onProgress?.(`Đang đọc PDF tại máy: trang ${pageNum}/${pdf.numPages}...`);
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const line = textContent.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ");
      if (line.trim()) {
        pageTexts.push(line);
      }
    }

    return cleanExtractedLines(pageTexts.join(PARA_SEP));
  } catch {
    return "";
  }
}

async function extractViaGeminiApi(
  file: File | null,
  onProgress?: (msg: string) => void,
  options?: {
    mode?: "extract" | "synthesize_report";
    docTypeName?: string;
    systemName?: string;
    contextText?: string;
    toolMode?: ToolMode;
  }
): Promise<string> {
  const mode = options?.mode || "extract";
  if (mode === "synthesize_report") {
    onProgress?.(
      `AI đang đọc tài liệu căn cứ và dựng đề cương/dự thảo "${options?.docTypeName || "văn bản"}" bám sát nội dung gốc...`
    );
  } else if (file) {
    onProgress?.(`Đang bóc tách nội dung từ "${file.name}"...`);
  }

  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  formData.append("mode", mode);
  if (options?.docTypeName) formData.append("docTypeName", options.docTypeName);
  if (options?.systemName) formData.append("systemName", options.systemName);
  if (options?.toolMode) formData.append("toolMode", options.toolMode);
  if (options?.contextText) formData.append("contextText", options.contextText);

  const response = await fetch("/api/extract-document", {
    method: "POST",
    body: formData,
  });

  const rawBody = await response.text();
  const { data: payload, plainError } = parseApiResponseSafely(rawBody);

  if (response.ok && payload) {
    const rawResult = typeof payload.text === "string" ? payload.text : "";
    const cleaned =
      mode === "synthesize_report"
        ? stripMarkdownArtifacts(rawResult)
        : cleanExtractedLines(rawResult);
    if (cleaned) {
      return cleaned;
    }
  }

  const payloadError =
    payload && typeof payload.error === "string" ? payload.error : null;
  const quotaExceeded = Boolean(payload && payload.quotaExceeded);
  const highDemand = Boolean(payload && payload.highDemand);

  const errMsg = payloadError || plainError || "Không gọi được AI API.";

  const isImage =
    file &&
    ((file.type || "").startsWith("image/") ||
      /\.(png|jpe?g|webp|bmp|gif|tif?f)$/i.test(file.name));

  if (
    file &&
    isImage &&
    mode === "extract" &&
    (quotaExceeded || /quota|limit:\s*0|429/i.test(errMsg))
  ) {
    onProgress?.(
      "Đang dùng OCR tiếng Việt trực tiếp trên máy cho ảnh chụp..."
    );
    const Tesseract = await import("tesseract.js");
    const { data } = await Tesseract.recognize(file, "vie+eng");
    const ocrCleaned = cleanExtractedLines(data.text || "");
    if (ocrCleaned) {
      return ocrCleaned;
    }
  }

  if (highDemand || /high demand|503|overloaded/i.test(errMsg)) {
    throw new Error(
      "Máy chủ AI đang bận — tự động dựng đề cương bám sát tài liệu tại máy."
    );
  }

  if (quotaExceeded || /quota|limit:\s*0|429/i.test(errMsg)) {
    throw new Error(
      "API tạm giới hạn — tự động dựng đề cương bám sát tài liệu tại máy."
    );
  }

  throw new Error(errMsg);
}

async function extractTextFromUploadedFile(
  file: File,
  onProgress?: (msg: string) => void
): Promise<string> {
  const lower = file.name.toLowerCase();
  const mime = (file.type || "").toLowerCase();
  const buffer = await file.arrayBuffer();
  const firstBytes = new Uint8Array(buffer.slice(0, 4));

  const isZipDocx =
    lower.endsWith(".docx") ||
    (firstBytes[0] === 0x50 && firstBytes[1] === 0x4b);

  if (isZipDocx) {
    onProgress?.(`Đang đọc tệp Word "${file.name}"...`);
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const docxText = cleanExtractedLines(result.value || "");
    if (docxText) return docxText;
  }

  const isPdf =
    lower.endsWith(".pdf") ||
    mime === "application/pdf" ||
    (firstBytes[0] === 0x25 &&
      firstBytes[1] === 0x50 &&
      firstBytes[2] === 0x44 &&
      firstBytes[3] === 0x46);

  const isImage =
    mime.startsWith("image/") ||
    /\.(png|jpe?g|webp|bmp|gif|tif?f)$/.test(lower);

  if (isPdf) {
    const localPdfText = await extractPdfTextLocally(buffer, onProgress);
    if (localPdfText.length >= 80) {
      return localPdfText;
    }
    onProgress?.(
      `PDF "${file.name}" là bản scan/ảnh, đang chuyển sang AI OCR...`
    );
    return extractViaGeminiApi(file, onProgress, { mode: "extract" });
  }

  if (isImage) {
    return extractViaGeminiApi(file, onProgress, { mode: "extract" });
  }

  onProgress?.(`Đang đọc tệp văn bản "${file.name}"...`);
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const rawText = decoder.decode(buffer);
  const cleaned = cleanExtractedLines(
    rawText
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, NL)
  );

  if (cleaned) {
    return cleaned;
  }

  return extractViaGeminiApi(file, onProgress, { mode: "extract" });
}

function analyzeAndNormalizeText(
  rawText: string,
  isParty: boolean
): {
  issues: DetectedIssue[];
  normalized: string;
} {
  const issues: DetectedIssue[] = [];
  let fixed = rawText.replace(/\r\n/g, NL);

  const spaceBeforePunct = fixed.match(/[^\s]+\s+[,.;:!?]/g);
  if (spaceBeforePunct && spaceBeforePunct.length > 0) {
    issues.push({
      id: "sp-punct",
      category: "Thể thức",
      original: spaceBeforePunct.slice(0, 3).join(", "),
      suggestion: "Xóa dấu cách trước dấu câu (, . ; : ! ?)",
      reason: "Dấu câu phải viết sát từ đứng trước.",
    });
  }

  const multiSpaces = fixed.match(/[^\n][ \t]{2,}[^\n]/g);
  if (multiSpaces && multiSpaces.length > 0) {
    issues.push({
      id: "multi-space",
      category: "Chính tả",
      original: "Nhiều dấu cách liên tiếp",
      suggestion: "Giữ 1 dấu cách đơn giữa các từ",
      reason: "Tránh dư khoảng trắng trong dòng.",
    });
  }

  const commonTypos: Array<[RegExp, string, string]> = [
    [/\bthưc hiện\b/gi, "thực hiện", "Lỗi chính tả dấu thanh"],
    [/\bđề xuất\b/gi, "đề xuất", "Chuẩn từ ngữ công vụ"],
    [/\bchỉ đạo\b/gi, "chỉ đạo", "Chuẩn từ ngữ công vụ"],
    [/\btrách nhiệm\b/gi, "trách nhiệm", "Kiểm tra chính tả"],
    [/\bhoàn thiện\b/gi, "hoàn thiện", "Kiểm tra chính tả"],
  ];

  commonTypos.forEach(([re, sug, rsn], idx) => {
    const m = fixed.match(re);
    if (m && m[0] !== sug) {
      issues.push({
        id: `typo-${idx}`,
        category: "Chính tả",
        original: m[0],
        suggestion: sug,
        reason: rsn,
      });
    }
  });

  if (isParty) {
    if (/\bTM\.\s*/g.test(fixed)) {
      issues.push({
        id: "party-tm",
        category: "Thể thức",
        original: "TM.",
        suggestion: "T/M",
        reason: "Văn bản của Đảng dùng ký hiệu T/M thay cho TM.",
      });
    }
    if (/Lưu:\s*/g.test(fixed)) {
      issues.push({
        id: "party-luu",
        category: "Thể thức",
        original: "Lưu:",
        suggestion: "Lưu",
        reason: "Nơi nhận văn bản Đảng không dùng dấu hai chấm sau chữ Lưu.",
      });
    }
  } else if (/\bT\/M\b/g.test(fixed)) {
    issues.push({
      id: "hc-tm",
      category: "Gợi ý",
      original: "T/M",
      suggestion: "TM.",
      reason: "Đối chiếu cách viết thẩm quyền theo thể thức hành chính.",
    });
  }

  if (!/\.\/\.$/m.test(fixed.trim()) && fixed.trim().length > 20) {
    issues.push({
      id: "ending-mark",
      category: "Gợi ý",
      original: "Kết thúc đoạn cuối chưa có ./.",
      suggestion: "Bổ sung ./ ở cuối phần nội dung nếu cần",
      reason: "Gợi ý trình bày chuẩn cuối văn bản.",
    });
  }

  fixed = fixed
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/([,.;:!?])([^\s\n”’\)\]])/g, "$1 $2")
    .replace(/\n{3,}/g, PARA_SEP)
    .trim();

  if (isParty) {
    fixed = fixed.replace(/\bTM\.\s*/g, "T/M ").replace(/\bLưu:\s*/g, "Lưu ");
  }

  return { issues, normalized: fixed };
}

function extractDocumentCitations(rawContext: string): string[] {
  const citations: string[] = [];
  const docRefRegex =
    /\b(Công văn|Kế hoạch|Quyết định|Nghị quyết|Thông báo|Chỉ thị|Đề án|Hướng dẫn|Kết luận)\s+(?:số\s+)?([0-9A-Za-zÀ-ỹ\-./]+)(?:\s+ngày\s+(\d{1,2}\/\d{1,2}\/\d{4}))?(?:\s+của\s+([^,.;\n]{4,90}))?/gi;

  let match: RegExpExecArray | null;
  while ((match = docRefRegex.exec(rawContext)) !== null) {
    const kind = match[1];
    const num = match[2];
    const datePart = match[3] ? ` ngày ${match[3]}` : "";
    const orgPart = match[4] ? ` của ${match[4].trim()}` : "";
    const line = `Căn cứ ${kind} số ${num}${datePart}${orgPart};`;
    if (
      !citations.some(
        (c) =>
          c
            .toLowerCase()
            .includes(`${kind.toLowerCase()} số ${num.toLowerCase()}`)
      )
    ) {
      citations.push(line);
    }
    if (citations.length >= 6) break;
  }

  if (citations.length === 0) {
    const standaloneNumMatch = rawContext.match(
      /Số\s*:?\s*([0-9]+\/[0-9A-Za-zÀ-ỹ\-]+)/i
    );
    if (standaloneNumMatch) {
      const topicMatch = rawContext.match(/V\/v\s+([^\n]{6,120})/i);
      citations.push(
        `Căn cứ Văn bản số ${standaloneNumMatch[1]}${
          topicMatch ? ` về việc ${topicMatch[1].trim()}` : ""
        };`
      );
    }
  }

  return citations;
}

function buildGroundedOutlineDraft(
  targetDoc: DocTypeOption,
  rawContext: string,
  targetSysId: SystemId,
  toolMode: ToolMode
): {
  subjectLine: string;
  basesLines: string[];
  bodyDraft: string;
  summaryNote: string;
} {
  const lines = cleanExtractedLines(rawContext)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 4 && !isBoilerplateOrBannerLine(l));

  const citations = extractDocumentCitations(rawContext);
  const basesLines =
    citations.length > 0
      ? [
          ...citations,
          "Căn cứ tình hình thực tế triển khai nhiệm vụ tại cơ quan, đơn vị;",
        ]
      : ["Căn cứ tài liệu căn cứ đã tiếp nhận và tình hình thực tế tại đơn vị;"];

  const vvLine = lines.find((l) => /^V\/v\s+/i.test(l));
  const headingTopic = lines.find(
    (l) =>
      l.length >= 12 &&
      l.length <= 150 &&
      !/^(Số|Kính gửi|Nơi nhận|PHỤ LỤC|STT|Chỉ tiêu|Vai trò của tôi)/i.test(l)
  );
  const rawTopic = vvLine
    ? vvLine.replace(/^V\/v\s+/i, "").trim()
    : headingTopic || "thực hiện các nhiệm vụ theo tài liệu căn cứ";
  const cleanTopic =
    rawTopic.length > 125 ? `${rawTopic.slice(0, 122).trim()}...` : rawTopic;

  if (toolMode === "meeting") {
    const subjectLine = `Biên bản cuộc họp: ${cleanTopic}`;
    const meetingItems = lines.slice(0, 8).map((l, idx) => {
      const clean = l.replace(/^[-+*•\d.)]+\s*/, "").trim();
      return `${idx + 1}. ${clean} — Ý kiến phát biểu / Kết luận: [...].`;
    });
    return {
      subjectLine,
      basesLines,
      bodyDraft: [
        "I. THỜI GIAN, ĐỊA ĐIỂM VÀ THÀNH PHẦN",
        "- Thời gian: [...]; Địa điểm: [...].",
        "- Chủ trì: [...]; Thư ký: [...]; Thành phần tham dự: [...].",
        "II. NỘI DUNG LÀM VIỆC VÀ KẾT LUẬN",
        ...(meetingItems.length > 0
          ? meetingItems
          : ["1. Nội dung cuộc họp: [...]; Kết luận: [...]."]),
        "Cuộc họp kết thúc vào lúc [...] cùng ngày./.",
      ].join(PARA_SEP),
      summaryNote:
        "Đã dựng khung Biên bản cuộc họp bám sát nội dung tài liệu/ghi chú và chừa ô [...] điền thông tin phiên họp.",
    };
  }

  const docUpper = targetDoc.name.toUpperCase();
  const isReport =
    toolMode === "aggregate" ||
    targetDoc.code === "BC" ||
    docUpper.includes("BÁO CÁO");
  const isPlan = targetDoc.code === "KH" || docUpper.includes("KẾ HOẠCH");
  const isSubmission = targetDoc.code === "TTr" || docUpper.includes("TỜ TRÌNH");

  let subjectLine = cleanTopic;
  if (targetSysId === "dang" && targetDoc.code === "CV") {
    subjectLine = cleanTopic.toLowerCase().startsWith("về việc")
      ? cleanTopic
      : `về việc ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (isReport) {
    subjectLine = /^báo cáo\b/i.test(cleanTopic)
      ? cleanTopic
      : `Báo cáo kết quả thực hiện ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (isPlan) {
    subjectLine = /^kế hoạch\b/i.test(cleanTopic)
      ? cleanTopic
      : `Kế hoạch triển khai ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (isSubmission) {
    subjectLine = /^tờ trình\b/i.test(cleanTopic)
      ? cleanTopic
      : `Tờ trình về việc ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (targetDoc.code === "CV") {
    subjectLine = /^v\/v\b|^về việc\b/i.test(cleanTopic)
      ? cleanTopic
      : `V/v ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  }

  interface OutlineGroup {
    title: string;
    entries: string[];
  }

  const groups: OutlineGroup[] = [];
  let activeGroup: OutlineGroup | null = null;

  for (const line of lines) {
    if (
      /^(Kính gửi|Nơi nhận|STT|Văn bản giao|Kết quả thực hiện|Điểm nổi bật|Nguyên nhân|Giải pháp|Vai trò của tôi)/i.test(
        line
      )
    ) {
      continue;
    }

    const isMajor =
      /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/.test(line) ||
      /^Phần\s+(I|II|III|IV|V|\d+)/i.test(line);

    if (isMajor) {
      activeGroup = {
        title: line.replace(/^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/, "").trim(),
        entries: [],
      };
      groups.push(activeGroup);
      continue;
    }

    const cleaned = line
      .replace(/^[-+*•]+\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .trim();
    if (cleaned.length < 8) continue;

    if (!activeGroup) {
      activeGroup = {
        title: "CÁC NỘI DUNG, NHIỆM VỤ VÀ CHỈ TIÊU THEO TÀI LIỆU CĂN CỨ",
        entries: [],
      };
      groups.push(activeGroup);
    }

    const sig = cleaned.toLowerCase().slice(0, 44);
    if (
      !activeGroup.entries.some((e) => e.toLowerCase().slice(0, 44) === sig) &&
      activeGroup.entries.length < 15
    ) {
      activeGroup.entries.push(cleaned);
    }
  }

  const validGroups = groups.filter((g) => g.entries.length > 0).slice(0, 6);
  const countEntries = validGroups.reduce((s, g) => s + g.entries.length, 0);
  const romans = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  const blocks: string[] = [];

  if (isReport) {
    blocks.push(
      "Căn cứ tài liệu giao nhiệm vụ và tình hình thực tiễn, đơn vị báo cáo kết quả thực hiện theo đúng các nội dung, chỉ tiêu được giao (bổ sung số liệu thực tế vào các ô [...]):"
    );
    validGroups.forEach((grp, idx) => {
      blocks.push(`${romans[idx]}. ${grp.title.toUpperCase()}`);
      grp.entries.forEach((entry, eIdx) => {
        blocks.push(
          `${eIdx + 1}. ${entry.replace(/[.。]+$/, "")}: Kết quả đạt [...]; tỷ lệ/tiến độ [...].`
        );
      });
    });
    const tailIdx = validGroups.length;
    blocks.push(
      `${romans[tailIdx] || "IV"}. ĐIỂM NỔI BẬT, TỒN TẠI, NGUYÊN NHÂN VÀ GIẢI PHÁP`
    );
    blocks.push("- Kết quả nổi bật, mô hình/cách làm hiệu quả: [...].");
    blocks.push(
      "- Chỉ tiêu/nhiệm vụ chưa đạt hoặc chưa hoàn thành và nguyên nhân: [...]."
    );
    blocks.push(
      "- Giải pháp trọng tâm, lộ trình hoàn thành và kiến nghị, đề xuất: [...]./."
    );
  } else if (isPlan) {
    blocks.push("I. MỤC ĐÍCH, YÊU CẦU");
    blocks.push(
      `1. Mục đích: Tổ chức triển khai thực hiện nghiêm túc, đồng bộ các nội dung về ${cleanTopic.toLowerCase()} với chỉ tiêu/yêu cầu [...].`
    );
    blocks.push(
      "2. Yêu cầu: Bám sát nội dung chỉ đạo, phân công rõ đầu mối chủ trì, phối hợp, thời hạn và báo cáo kết quả."
    );
    blocks.push("II. NỘI DUNG, NHIỆM VỤ VÀ LỘ TRÌNH THỰC HIỆN");
    let stt = 1;
    validGroups.forEach((grp) => {
      blocks.push(`* Nhóm nội dung: ${grp.title}`);
      grp.entries.forEach((entry) => {
        blocks.push(
          `${stt++}. ${entry.replace(/[.。]+$/, "")} — Đơn vị chủ trì: [...]; Thời gian/chỉ tiêu: [...].`
        );
      });
    });
    blocks.push("III. TỔ CHỨC THỰC HIỆN");
    blocks.push(
      "Các cơ quan, đơn vị, bộ phận liên quan tổ chức thực hiện và tổng hợp báo cáo kết quả về [...] trước ngày [...]./."
    );
  } else {
    blocks.push(
      `Căn cứ nội dung tài liệu về ${cleanTopic.toLowerCase()}, đơn vị triển khai/đề nghị thực hiện các nội dung trọng tâm sau (điền thông tin, số liệu cụ thể tại [...]):`
    );
    validGroups.forEach((grp, idx) => {
      blocks.push(`${romans[idx]}. ${grp.title.toUpperCase()}`);
      grp.entries.forEach((entry, eIdx) => {
        blocks.push(
          `${eIdx + 1}. ${entry.replace(/[.。]+$/, "")} (Nội dung/số liệu/thời hạn: [...]).`
        );
      });
    });
    blocks.push(
      "Đề nghị các cơ quan, đơn vị, bộ phận liên quan phối hợp thực hiện đúng quy định./."
    );
  }

  return {
    subjectLine,
    basesLines,
    bodyDraft: blocks.join(PARA_SEP),
    summaryNote: `Đã dựng đề cương & dự thảo ${targetDoc.name} bám sát ${validGroups.length} nhóm mục (${countEntries} nội dung/chỉ tiêu) từ tài liệu căn cứ, chừa ô [...] điền số liệu.`,
  };
}

export default function EditorWorkspace({
  legalUpdates = [],
  userEmail = null,
  onOpenAuth,
}: EditorWorkspaceProps) {
  const [toolMode, setToolMode] = useState<ToolMode>("draft");
  const [systemId, setSystemId] = useState<SystemId>("hanh-chinh");
  const currentSystem = SYSTEMS[systemId];
  const isPartySystem = systemId === "dang";

  const [customTypes, setCustomTypes] = useState<DocTypeOption[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [customPurpose, setCustomPurpose] = useState("");

  const availableDocTypes = useMemo<DocTypeOption[]>(() => {
    const baseList: DocTypeOption[] = currentSystem.docTypes.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      note: d.note || "",
      defaultSubject: d.defaultSubject,
      defaultBases: d.defaultBases || [],
      defaultBody: d.defaultBody || [],
    }));
    return [...baseList, ...customTypes];
  }, [currentSystem, customTypes]);

  const [docTypeId, setDocTypeId] = useState<string>(availableDocTypes[0].id);
  const currentDocType = useMemo<DocTypeOption>(() => {
    return (
      availableDocTypes.find((d) => d.id === docTypeId) || availableDocTypes[0]
    );
  }, [availableDocTypes, docTypeId]);

  const isPartyOfficialLetter =
    isPartySystem &&
    (currentDocType.id === "cong-van-dang" ||
      currentDocType.name.toUpperCase() === "CÔNG VĂN");

  const [agencyParent, setAgencyParent] = useState(currentSystem.headerLeftTop);
  const [agencyName, setAgencyName] = useState(currentSystem.headerLeftBottom);
  const [docNumber, setDocNumber] = useState(
    formatDocNumberBySystem("hanh-chinh", currentDocType.code)
  );
  const [locationDate, setLocationDate] = useState(
    "Hà Nội, ngày 08 tháng 12 năm 2026"
  );
  const [subject, setSubject] = useState(currentDocType.defaultSubject);
  const [basesText, setBasesText] = useState(
    (currentDocType.defaultBases || []).join(NL)
  );
  const [bodyText, setBodyText] = useState(
    (currentDocType.defaultBody || []).join(PARA_SEP)
  );
  const [originalSnapshot, setOriginalSnapshot] = useState<string>(
    (currentDocType.defaultBody || []).join(PARA_SEP)
  );
  const [signerAuth, setSignerAuth] = useState(`KT. GIÁM ĐỐC${NL}PHÓ GIÁM ĐỐC`);
  const [signerName, setSignerName] = useState("Nguyễn Văn A");
  const [recipients, setRecipients] = useState(
    `- Như trên;${NL}- Lãnh đạo cơ quan (để b/c);${NL}- Lưu: VT, VP.`
  );

  const [canvasViewMode, setCanvasViewMode] = useState<
    "highlight" | "clean" | "compare"
  >("clean");
  const [localOnlyMode, setLocalOnlyMode] = useState(false);

  const [referenceDocs, setReferenceDocs] = useState("");
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [docAutoNotice, setDocAutoNotice] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState(false);

  const [activeRightTab, setActiveRightTab] = useState<
    "audit" | "polish" | "check" | "legal"
  >("audit");
  const [polishNote, setPolishNote] = useState("");

  const [auditSourceText, setAuditSourceText] = useState("");
  const [auditFileName, setAuditFileName] = useState<string | null>(null);
  const [auditReport, setAuditReport] = useState<string | null>(null);
  const [auditFixedText, setAuditFixedText] = useState<string | null>(null);

  const analysisResult = useMemo(
    () => analyzeAndNormalizeText(bodyText, isPartySystem),
    [bodyText, isPartySystem]
  );

  const handleInsertRoleTemplate = (templateText: string) => {
    setReferenceDocs((prev) => {
      const cleaned = prev.replace(/^Vai trò của tôi:[^\n]*\n*/i, "").trim();
      return cleaned ? `${templateText}${PARA_SEP}${cleaned}` : templateText;
    });
    setDocAutoNotice(
      "Đã chèn câu mẫu định hướng vai trò tham mưu ở đầu ô tài liệu căn cứ. Bạn hãy chỉnh lại nội dung trong dấu [...] cho sát thực tế."
    );
  };

  const handleAnalyzeAdvisoryRequirements = () => {
    if (!referenceDocs.trim() && !bodyText.trim()) {
      setDocAutoNotice(
        "Chưa có tài liệu căn cứ hoặc dự thảo để phân tích. Hãy tải tệp hoặc dán nội dung căn cứ trước."
      );
      return;
    }
    const checklist = buildAdvisoryChecklist(referenceDocs, bodyText);
    setDocAutoNotice(checklist);
  };

  const buildFromReferenceText = async (
    targetDoc: DocTypeOption,
    contextText: string,
    targetSysId: SystemId,
    activeMode: ToolMode = toolMode
  ) => {
    const cleanContext = cleanExtractedLines(contextText);
    if (!cleanContext) {
      setDocAutoNotice(
        `Chưa có nội dung văn bản căn cứ. Hãy tải tệp/ảnh hoặc dán nội dung căn cứ trước khi bấm "Tạo ${targetDoc.name} từ căn cứ".`
      );
      return;
    }

    const grounded = buildGroundedOutlineDraft(
      targetDoc,
      cleanContext,
      targetSysId,
      activeMode
    );

    if (localOnlyMode) {
      setSubject(grounded.subjectLine);
      setBasesText(grounded.basesLines.join(NL));
      setOriginalSnapshot(grounded.bodyDraft);
      setBodyText(grounded.bodyDraft);
      setDocAutoNotice(grounded.summaryNote);
      return;
    }

    setIsReadingFile(true);
    try {
      const aiDraft = await extractViaGeminiApi(null, setDocAutoNotice, {
        mode: "synthesize_report",
        docTypeName:
          activeMode === "meeting"
            ? "BIÊN BẢN CUỘC HỌP"
            : activeMode === "aggregate"
            ? "BÁO CÁO TỔNG HỢP"
            : targetDoc.name,
        systemName: SYSTEMS[targetSysId].name,
        toolMode: activeMode,
        contextText: cleanContext.slice(0, 18000),
      });

      // 1. Làm sạch ký tự Markdown (**, ###) trước khi tách khối
      const normalizedDraft = stripMarkdownArtifacts(aiDraft);

      // 2. Bóc dòng "GỢI Ý THÔNG TIN:" để hiển thị tham khảo ở docAutoNotice, không đổ vào A4
      const hintMatch = normalizedDraft.match(/GỢI Ý THÔNG TIN:\s*([^\n]+)/i);
      const hintLine = hintMatch ? hintMatch[1].trim() : null;
      const draftWithoutHint = normalizedDraft
        .replace(/GỢI Ý THÔNG TIN:\s*[^\n]+/gi, "")
        .trim();

      const blocks = draftWithoutHint
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter(Boolean);

      if (blocks.length >= 2) {
        const firstLine = blocks[0].split(/\n/)[0].trim();
        const extractedBases: string[] = [];
        const remainingBlocks: string[] = [];

        blocks.slice(1).forEach((blk) => {
          const linesInBlk = blk.split(/\n/).map((l) => l.trim());
          const nonBaseLines: string[] = [];
          linesInBlk.forEach((l) => {
            if (/^Căn cứ\s+/i.test(l)) {
              extractedBases.push(l.endsWith(";") ? l : `${l};`);
            } else if (l) {
              nonBaseLines.push(l);
            }
          });
          if (nonBaseLines.length > 0) {
            remainingBlocks.push(nonBaseLines.join(NL));
          }
        });

        if (firstLine && firstLine.length <= 180) {
          setSubject(
            targetSysId === "dang" && targetDoc.code === "CV"
              ? firstLine.toLowerCase().startsWith("về việc")
                ? firstLine
                : `về việc ${firstLine.charAt(0).toLowerCase()}${firstLine.slice(1)}`
              : firstLine
          );
        }

        setBasesText(
          extractedBases.length > 0
            ? extractedBases.join(NL)
            : grounded.basesLines.join(NL)
        );

        const finalBody =
          remainingBlocks.length > 0
            ? remainingBlocks.join(PARA_SEP)
            : blocks.slice(1).join(PARA_SEP);

        setOriginalSnapshot(finalBody);
        setBodyText(finalBody);
        setDocAutoNotice(
          [
            "AI đã dựng đề cương & dự thảo bám sát tài liệu căn cứ (kèm ô [...] để bổ sung số liệu).",
            hintLine ? `Gợi ý thông tin ban hành từ tài liệu gốc: ${hintLine}` : "",
          ]
            .filter(Boolean)
            .join(NL)
        );
      } else {
        setSubject(grounded.subjectLine);
        setBasesText(grounded.basesLines.join(NL));
        setOriginalSnapshot(grounded.bodyDraft);
        setBodyText(grounded.bodyDraft);
        setDocAutoNotice(
          [
            grounded.summaryNote,
            hintLine ? `Gợi ý thông tin ban hành từ tài liệu gốc: ${hintLine}` : "",
          ]
            .filter(Boolean)
            .join(NL)
        );
      }
    } catch (err) {
      setSubject(grounded.subjectLine);
      setBasesText(grounded.basesLines.join(NL));
      setOriginalSnapshot(grounded.bodyDraft);
      setBodyText(grounded.bodyDraft);
      setDocAutoNotice(
        `${grounded.summaryNote}${
          err instanceof Error ? ` (${err.message})` : ""
        }`
      );
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleSelectToolMode = (nextMode: ToolMode) => {
    setToolMode(nextMode);
    if (nextMode === "aggregate") {
      const bcDoc = availableDocTypes.find((d) => d.code === "BC");
      if (bcDoc) setDocTypeId(bcDoc.id);
      setDocAutoNotice(
        "Chế độ Báo cáo tổng hợp: Tải nhiều tệp của các bộ phận để gom thành báo cáo thống nhất."
      );
      if (cleanExtractedLines(referenceDocs).length > 0) {
        void buildFromReferenceText(
          bcDoc || currentDocType,
          referenceDocs,
          systemId,
          nextMode
        );
      }
    } else if (nextMode === "meeting") {
      setDocAutoNotice(
        "Chế độ Thư ký cuộc họp: Tải file ghi âm/ghi chú hoặc dán nội dung buổi họp để dựng biên bản."
      );
      if (cleanExtractedLines(referenceDocs).length > 0) {
        void buildFromReferenceText(
          currentDocType,
          referenceDocs,
          systemId,
          nextMode
        );
      }
    } else if (nextMode === "ocr") {
      setActiveRightTab("audit");
      setDocAutoNotice(
        "Chế độ Scan / PDF / Ảnh sang văn bản: Tải tệp scan, PDF hoặc ảnh chụp để bóc tách và sửa lỗi."
      );
    } else {
      setDocAutoNotice(
        "Chế độ Soạn thảo bám sát căn cứ: Chọn loại văn bản và tải tài liệu căn cứ để dựng đề cương/dự thảo."
      );
    }
  };

  const handleSwitchSystem = (newSys: SystemId) => {
    setSystemId(newSys);
    const sysCfg = SYSTEMS[newSys];
    const firstDoc = sysCfg.docTypes[0];
    setDocTypeId(firstDoc.id);
    setAgencyParent(newSys === "dang" ? "" : sysCfg.headerLeftTop);
    setAgencyName(sysCfg.headerLeftBottom);
    setDocNumber(formatDocNumberBySystem(newSys, firstDoc.code));
    setSubject(firstDoc.defaultSubject);
    setBasesText((firstDoc.defaultBases || []).join(NL));

    if (cleanExtractedLines(referenceDocs).length > 0) {
      void buildFromReferenceText(firstDoc, referenceDocs, newSys, toolMode);
    } else {
      const defaultBody = (firstDoc.defaultBody || []).join(PARA_SEP);
      setOriginalSnapshot(defaultBody);
      setBodyText(defaultBody);
    }

    if (newSys === "dang") {
      setLocationDate("Đồng Tháp, ngày 19 tháng 11 năm 2026");
      setSignerAuth(`T/M BAN THƯỜNG VỤ${NL}PHÓ BÍ THƯ`);
      setRecipients(`- Như trên;${NL}- Lưu Văn phòng Tỉnh ủy + (PTH).`);
    } else {
      setLocationDate("Hà Nội, ngày 08 tháng 12 năm 2026");
      setSignerAuth(`KT. GIÁM ĐỐC${NL}PHÓ GIÁM ĐỐC`);
      setRecipients(
        `- Như trên;${NL}- Lãnh đạo cơ quan (để b/c);${NL}- Lưu: VT, VP.`
      );
    }
  };

  const handleSelectDocType = (newDocId: string) => {
    setDocTypeId(newDocId);
    const found = availableDocTypes.find((d) => d.id === newDocId);
    if (found) {
      setDocNumber(formatDocNumberBySystem(systemId, found.code));
      setSubject(found.defaultSubject);
      setBasesText((found.defaultBases || []).join(NL));
      if (cleanExtractedLines(referenceDocs).length > 0) {
        void buildFromReferenceText(found, referenceDocs, systemId, toolMode);
      } else {
        const nextBody = (found.defaultBody || []).join(PARA_SEP);
        setOriginalSnapshot(nextBody);
        setBodyText(nextBody);
      }
    }
  };

  const handleCreateCustomDocType = () => {
    const cleanName = customName.trim().toUpperCase();
    if (!cleanName) return;
    const cleanCode =
      customCode.trim().toUpperCase() ||
      cleanName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 4);
    const created: DocTypeOption = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      code: cleanCode,
      note: customPurpose.trim() || "Mẫu tự tạo",
      defaultSubject:
        customPurpose.trim() || `Về việc triển khai ${cleanName.toLowerCase()}`,
      defaultBases: [
        "Căn cứ chức năng, nhiệm vụ và quyền hạn của cơ quan, đơn vị;",
      ],
      defaultBody: [
        "1. Nội dung triển khai: Trình bày rõ mục đích, yêu cầu và phương án thực hiện.",
        "2. Tổ chức thực hiện: Các bộ phận, cá nhân liên quan tổ chức thực hiện nghiêm túc./.",
      ],
    };
    setCustomTypes((prev) => [...prev, created]);
    setDocTypeId(created.id);
    setDocNumber(formatDocNumberBySystem(systemId, cleanCode));
    setSubject(created.defaultSubject);
    setBasesText((created.defaultBases || []).join(NL));
    const createdBody = (created.defaultBody || []).join(PARA_SEP);
    setOriginalSnapshot(createdBody);
    setBodyText(createdBody);
    setCustomName("");
    setCustomCode("");
    setCustomPurpose("");
    setShowCustomModal(false);
  };

  const handleUploadReferenceFiles = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsReadingFile(true);
    const names: string[] = [];
    const chunks: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      names.push(f.name);
      try {
        const text = await extractTextFromUploadedFile(f, (msg) =>
          setDocAutoNotice(msg)
        );
        if (text) {
          chunks.push(`[Tài liệu: ${f.name}]${NL}${text}`);
        } else {
          setDocAutoNotice(`Không trích xuất được chữ từ "${f.name}".`);
        }
      } catch (err) {
        setDocAutoNotice(
          err instanceof Error ? err.message : `Lỗi khi đọc tệp "${f.name}".`
        );
      }
    }

    const mergedNames = [...uploadedFileNames, ...names];
    const mergedContext = [referenceDocs.trim(), ...chunks]
      .filter(Boolean)
      .join(PARA_SEP);

    setUploadedFileNames(mergedNames);
    setReferenceDocs(mergedContext);
    setIsReadingFile(false);

    if (cleanExtractedLines(mergedContext).length > 0) {
      await buildFromReferenceText(
        currentDocType,
        mergedContext,
        systemId,
        toolMode
      );
    }
    e.target.value = "";
  };

  const handleUploadAuditFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAuditFileName(file.name);
    setAuditReport(null);
    setAuditFixedText(null);
    setIsReadingFile(true);

    try {
      const extracted = await extractTextFromUploadedFile(file, (msg) =>
        setDocAutoNotice(msg)
      );
      setAuditSourceText(extracted);
      setDocAutoNotice(`Đã đọc xong tệp "${file.name}" để kiểm tra lỗi.`);
    } catch (err) {
      setAuditReport(
        err instanceof Error
          ? err.message
          : "Không đọc được tệp này. Hãy kiểm tra lại kết nối hoặc khóa GEMINI_API_KEY."
      );
    }
    setIsReadingFile(false);
    e.target.value = "";
  };

  const handleRunAudit = (useCurrentCanvas = false) => {
    const rawContent = useCurrentCanvas
      ? `${basesText}${PARA_SEP}${bodyText}`
      : auditSourceText;

    if (!rawContent.trim()) {
      setAuditReport(
        "Vui lòng tải tệp .doc / .docx / .pdf / ảnh chụp / .txt lên hoặc dán nội dung văn bản cần kiểm tra lỗi."
      );
      setAuditFixedText(null);
      return;
    }

    const res = analyzeAndNormalizeText(rawContent, isPartySystem);
    const findings = res.issues.map(
      (it) =>
        `- [${it.category}] ${it.reason} (${it.original} → ${it.suggestion})`
    );
    if (findings.length === 0) {
      findings.push("- Không phát hiện lỗi lớn; đã chuẩn hóa trình bày.");
    }

    setAuditReport(
      `[KẾT QUẢ KIỂM TRA LỖI]${NL}${findings.join(NL)}${PARA_SEP}[BẢN ĐÃ CHUẨN HÓA]${NL}${res.normalized}`
    );
    setAuditFixedText(res.normalized);
  };

  const handleOneClickNormalizeAndFix = () => {
    const base = bodyText.trim();
    if (!base) return;
    if (!originalSnapshot.trim()) {
      setOriginalSnapshot(base);
    }
    const res = analyzeAndNormalizeText(base, isPartySystem);
    let nextText = res.normalized;
    if (polishNote.trim()) {
      nextText = `${nextText}${PARA_SEP}Ghi chú áp dụng: ${polishNote.trim()}`;
    }
    if (isPartySystem) {
      setRecipients((prev) => prev.replace(/Lưu:\s*/g, "Lưu "));
    }
    setBodyText(nextText);
    setCanvasViewMode("clean");
    setDocAutoNotice(
      `Đã chuẩn hóa thể thức & sửa lỗi theo ${currentSystem.regulation} (vẫn giữ bản gốc để so sánh).`
    );
  };

  const handleInsertLegalUpdate = (item: LegalUpdateItem) => {
    const label = [item.code, item.title].filter(Boolean).join(" - ");
    if (!label) return;
    const line = `Căn cứ ${label}${item.summary ? ` (${item.summary})` : ""};`;
    setBasesText((prev) => (prev.trim() ? `${prev.trim()}${NL}${line}` : line));
    setDocAutoNotice(`Đã thêm căn cứ pháp lý: ${label}`);
  };

  const complianceChecks = useMemo(() => {
    return [
      {
        ok: Boolean(agencyName.trim()),
        text: "Tên cơ quan / cấp ủy ban hành đã được nhập.",
      },
      {
        ok: isPartySystem
          ? docNumber.includes("-") && docNumber.includes("/")
          : docNumber.includes("/"),
        text: isPartySystem
          ? "Số và ký hiệu văn bản Đảng đúng cấu trúc Số X-Ký hiệu/Cơ quan."
          : "Số và ký hiệu văn bản có dấu gạch chéo (/).",
      },
      {
        ok: isPartySystem
          ? !recipients.includes("Lưu:")
          : recipients.includes("Lưu:"),
        text: isPartySystem
          ? "Mục Nơi nhận văn bản Đảng không dùng dấu hai chấm sau 'Lưu'."
          : "Mục Nơi nhận có thành phần lưu văn thư (Lưu: VT...).",
      },
      {
        ok: subject.trim().length >= 8,
        text: "Trích yếu nội dung rõ ràng, đầy đủ.",
      },
    ];
  }, [agencyName, docNumber, isPartySystem, recipients, subject]);

  const handleExportWord = () => {
    const cleanDocNum = docNumber.replace(/^Số\s*:?\s*/i, "");
    const basesHtml = basesText
      .split(NL)
      .filter((l) => l.trim())
      .map(
        (l) =>
          `<p style="margin:3pt 0;font-style:italic;text-indent:1cm;">${l}</p>`
      )
      .join("");

    const bodyHtml = bodyText
      .split(NL)
      .filter((l) => l.trim())
      .map(
        (l) =>
          `<p style="margin:6pt 0;text-align:justify;text-indent:1cm;">${l}</p>`
      )
      .join("");

    const headerTableHtml = isPartySystem
      ? `
        <table>
          <tr>
            <td style="width:44%;text-align:center;">
              ${
                agencyParent.trim()
                  ? `<div style="font-size:12pt;text-transform:uppercase;">${agencyParent}</div>`
                  : ""
              }
              <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;">${agencyName}</div>
              <div style="font-size:13pt;font-weight:bold;margin-top:2pt;">*</div>
              <div style="font-size:13pt;margin-top:2pt;">Số ${cleanDocNum}</div>
              ${
                isPartyOfficialLetter
                  ? `<div style="font-size:12pt;font-style:italic;margin-top:4pt;">${subject}</div>`
                  : ""
              }
            </td>
            <td style="width:56%;text-align:center;">
              <div style="font-size:13pt;font-weight:bold;">ĐẢNG CỘNG SẢN VIỆT NAM</div>
              <div style="width:110pt;border-bottom:1px solid #000;margin:3pt auto 4pt auto;"></div>
              <div style="font-size:13pt;font-style:italic;margin-top:4pt;">${locationDate}</div>
            </td>
          </tr>
        </table>
      `
      : `
        <table>
          <tr>
            <td style="width:42%;text-align:center;">
              <div style="font-size:12pt;text-transform:uppercase;">${agencyParent}</div>
              <div style="font-size:13pt;font-weight:bold;text-transform:uppercase;">${agencyName}</div>
              <div style="font-size:12pt;">________</div>
              <div style="font-size:13pt;margin-top:6pt;">Số: ${cleanDocNum}</div>
            </td>
            <td style="width:58%;text-align:center;">
              <div style="font-size:12pt;font-weight:bold;">${currentSystem.headerRightTop}</div>
              ${
                currentSystem.headerRightBottom
                  ? `<div style="font-size:13pt;font-weight:bold;">${currentSystem.headerRightBottom}</div>
                     <div style="font-size:12pt;">_______________</div>`
                  : `<div style="font-size:12pt;">* * *</div>`
              }
              <div style="font-size:13pt;font-style:italic;margin-top:6pt;">${locationDate}</div>
            </td>
          </tr>
        </table>
      `;

    const titleSectionHtml = isPartyOfficialLetter
      ? ""
      : currentDocType.code === "CV"
      ? `<div style="text-align:center;margin-top:14pt;margin-bottom:10pt;font-size:13pt;font-weight:bold;">${subject}</div>`
      : `<div style="text-align:center;margin-top:16pt;margin-bottom:12pt;">
           <div style="font-size:14pt;font-weight:bold;text-transform:uppercase;">${currentDocType.name}</div>
           <div style="font-size:14pt;font-weight:bold;margin-top:4pt;">${subject}</div>
         </div>`;

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${currentDocType.name}</title>
      <style>
        @page WordSection1 {
          size: 21.0cm 29.7cm;
          margin: 2.0cm 2.0cm 2.0cm 3.0cm;
        }
        div.WordSection1 { page: WordSection1; }
        body { font-family: "Times New Roman", serif; font-size: 14pt; line-height: 1.4; color: #000; }
        table { width: 100%; border-collapse: collapse; }
        td { vertical-align: top; }
      </style>
      </head>
      <body>
        <div class="WordSection1">
          ${headerTableHtml}
          ${titleSectionHtml}
          ${basesHtml}
          <div style="margin-top:8pt;">${bodyHtml}</div>
          <table style="margin-top:18pt;">
            <tr>
              <td style="width:52%;font-size:12pt;">
                <div style="font-weight:bold;font-style:italic;">Nơi nhận:</div>
                <div style="white-space:pre-line;">${recipients}</div>
              </td>
              <td style="width:48%;text-align:center;">
                <div style="font-weight:bold;white-space:pre-line;">${signerAuth}</div>
                <div style="height:65pt;"></div>
                <div style="font-weight:bold;">${signerName}</div>
              </td>
            </tr>
          </table>
        </div>
      </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", htmlContent], {
      type: "application/msword",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentDocType.code}-${cleanDocNum.replace(/[^a-zA-Z0-9-_]/g, "_")}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-3.5 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <LayoutGrid className="h-4 w-4 text-brand-700" />
            <span className="text-xs font-bold text-slate-800">
              Bạn cần xử lý công việc hành chính nào hôm nay?
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLocalOnlyMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                localOnlyMode
                  ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                  : "bg-blue-50 border-blue-200 text-blue-800"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                {localOnlyMode ? "Xử lý tại máy" : "AI bám sát tài liệu gốc"}
              </span>
            </button>

            {userEmail ? (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                <UserCheck className="h-3.5 w-3.5" />
                <span>{userEmail}</span>
              </span>
            ) : (
              onOpenAuth && (
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Đăng nhập</span>
                </button>
              )
            )}

            <button
              type="button"
              onClick={handleExportWord}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Tải Word A4 (.doc)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-slate-900 transition"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>In / PDF A4</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {[
            {
              id: "draft" as ToolMode,
              title: "Soạn thảo bám căn cứ",
              desc: "Dựng đề cương & dự thảo sát tài liệu gửi lên",
              icon: FileText,
            },
            {
              id: "aggregate" as ToolMode,
              title: "Báo cáo tổng hợp",
              desc: "Gom nhiều báo cáo bộ phận thành bản chung",
              icon: Layers,
            },
            {
              id: "meeting" as ToolMode,
              title: "Thư ký biên bản họp",
              desc: "Dựng biên bản từ ghi chú / ghi âm / tài liệu",
              icon: Mic,
            },
            {
              id: "ocr" as ToolMode,
              title: "Scan / PDF sang văn bản",
              desc: "Bóc chữ từ PDF, ảnh scan & rà soát lỗi",
              icon: FileSpreadsheet,
            },
          ].map((card) => {
            const Icon = card.icon;
            const active = toolMode === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleSelectToolMode(card.id)}
                className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition ${
                  active
                    ? "border-brand-600 bg-red-50/70 text-brand-900 shadow-2xs"
                    : "border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 text-slate-700"
                }`}
              >
                <div
                  className={`p-2 rounded-lg shrink-0 ${
                    active
                      ? "bg-brand-700 text-white"
                      : "bg-white text-slate-600 border border-slate-200"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{card.title}</div>
                  <div className="text-[10.5px] text-slate-500 line-clamp-1 mt-0.5">
                    {card.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm mb-3">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(SYSTEMS) as SystemId[]).map((sysKey) => {
            const sys = SYSTEMS[sysKey];
            const active = sysKey === systemId;
            return (
              <button
                key={sysKey}
                type="button"
                onClick={() => handleSwitchSystem(sysKey)}
                className={`px-3.5 py-1.5 rounded-xl text-left transition border ${
                  active
                    ? "bg-brand-700 text-white border-brand-700 shadow-sm"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold">{sys.name}</div>
                <div
                  className={`text-[10px] ${
                    active ? "text-red-100" : "text-slate-500"
                  }`}
                >
                  {sys.regulation}
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleOneClickNormalizeAndFix}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-600 transition shadow-sm"
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>Chuẩn hóa thể thức &amp; Sửa lỗi chính tả</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-bold text-slate-700 mr-1">Đối chiếu:</span>
          <button
            type="button"
            onClick={() => setCanvasViewMode("highlight")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              canvasViewMode === "highlight"
                ? "bg-amber-400 text-slate-950"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            <span>Tô lỗi ({analysisResult.issues.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setCanvasViewMode("clean")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              canvasViewMode === "clean"
                ? "bg-brand-700 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Sau chuẩn hóa</span>
          </button>
          <button
            type="button"
            onClick={() => setCanvasViewMode("compare")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              canvasViewMode === "compare"
                ? "bg-slate-800 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>So sánh</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Loại văn bản ({availableDocTypes.length} mẫu)
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-bold text-brand-700 hover:bg-red-100 transition"
              >
                <Plus className="h-3 w-3" />
                <span>Tự tạo loại</span>
              </button>
            </div>

            {showCustomModal && (
              <div className="mb-3 rounded-xl border border-brand-200 bg-red-50/40 p-3 space-y-2">
                <div className="text-[11px] font-bold text-brand-800">
                  Thêm loại văn bản theo mục đích riêng
                </div>
                <input
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Tên loại (VD: GIẤY MỜI, BIÊN BẢN...)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                    placeholder="Ký hiệu (VD: GM)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={customPurpose}
                    onChange={(e) => setCustomPurpose(e.target.value)}
                    placeholder="Trích yếu mặc định"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowCustomModal(false)}
                    className="rounded-lg px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateCustomDocType}
                    className="rounded-lg bg-brand-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-brand-800"
                  >
                    Tạo &amp; Áp dụng
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 max-h-[210px] overflow-y-auto pr-0.5">
              {availableDocTypes.map((dt) => (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => handleSelectDocType(dt.id)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    dt.id === currentDocType.id
                      ? "border-brand-600 bg-red-50/70 text-brand-800"
                      : "border-slate-200 hover:bg-slate-50 text-slate-700"
                  }`}
                >
                  <div className="text-xs font-bold">{dt.name}</div>
                  <div className="text-[10px] text-slate-500 truncate mt-0.5">
                    {dt.note}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-brand-700" />
                <span>2. Tài liệu căn cứ &amp; Đề cương</span>
              </h3>
              <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 transition">
                <Upload className="h-3 w-3 text-brand-700" />
                <span>{isReadingFile ? "Đang xử lý..." : "Tải tệp / Ảnh"}</span>
                <input
                  type="file"
                  multiple
                  disabled={isReadingFile}
                  accept={ACCEPTED_FILE_TYPES}
                  onChange={handleUploadReferenceFiles}
                  className="hidden"
                />
              </label>
            </div>

            {uploadedFileNames.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {uploadedFileNames.map((fn, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded bg-red-50 px-2 py-0.5 text-[10px] font-medium text-brand-800"
                  >
                    {fn}
                  </span>
                ))}
              </div>
            )}

            {/* Chọn câu mẫu định hướng chiều tham mưu */}
            <div className="space-y-1">
              <div className="text-[10.5px] font-semibold text-slate-600">
                Chọn nhanh vai trò &amp; mục đích tham mưu:
              </div>
              <div className="flex flex-wrap gap-1">
                {ROLE_PROMPT_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => handleInsertRoleTemplate(tpl.text)}
                    className="rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 px-2 py-0.5 text-[10px] font-medium text-slate-700 transition"
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={5}
              value={referenceDocs}
              onChange={(e) => setReferenceDocs(e.target.value)}
              placeholder="Dán nội dung văn bản căn cứ / đề cương / ghi chú họp hoặc tải tệp .docx, .pdf, .txt, ảnh chụp rõ chữ..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/60 p-2 text-[11px] focus:border-brand-600 focus:bg-white focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isReadingFile}
                onClick={() =>
                  void buildFromReferenceText(
                    currentDocType,
                    referenceDocs,
                    systemId,
                    toolMode
                  )
                }
                className="flex-1 rounded-xl bg-slate-800 py-2 text-[11px] font-bold text-white hover:bg-slate-900 disabled:opacity-60 transition"
              >
                Tạo {currentDocType.name} từ căn cứ
              </button>

              {(referenceDocs.trim() || uploadedFileNames.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setReferenceDocs("");
                    setUploadedFileNames([]);
                    setDocAutoNotice(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] text-slate-600 hover:text-red-600 hover:bg-red-50 transition"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Xóa</span>
                </button>
              )}
            </div>

            {/* Nút nhanh Phân tích yêu cầu tham mưu */}
            <button
              type="button"
              onClick={handleAnalyzeAdvisoryRequirements}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/80 py-1.5 text-[11px] font-bold text-blue-800 hover:bg-blue-100 transition"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              <span>Phân tích yêu cầu tham mưu</span>
            </button>

            {docAutoNotice && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900 whitespace-pre-line leading-relaxed">
                {docAutoNotice}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-brand-700" />
              <span>3. Thông tin ban hành</span>
            </h3>

            {!isPartySystem && (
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
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                {isPartySystem
                  ? "Tên cấp ủy / cơ quan Đảng ban hành"
                  : "Tên cơ quan / tổ chức ban hành"}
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
                  Số &amp; Ký hiệu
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
                Trích yếu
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
                  Người ký / Họ tên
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

        <div className="xl:col-span-6 flex flex-col items-center overflow-x-auto pb-8">
          <div className="text-[11px] text-slate-500 mb-2">
            Khổ giấy chuẩn A4 (210 × 297 mm) • Lề chuẩn: Trên 2cm – Dưới 2cm – Trái 3cm – Phải 2cm
          </div>

          {canvasViewMode === "compare" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
              <div className="bg-white rounded-xl border border-amber-300 p-4 text-xs">
                <div className="font-bold text-amber-800 mb-2">
                  Bản gốc / Trước chuẩn hóa
                </div>
                <div className="whitespace-pre-line leading-relaxed text-slate-700">
                  {originalSnapshot || bodyText}
                </div>
              </div>
              <div className="bg-white rounded-xl border border-emerald-300 p-4 text-xs">
                <div className="font-bold text-emerald-800 mb-2">
                  Sau chuẩn hóa ({currentSystem.regulation})
                </div>
                <div className="whitespace-pre-line leading-relaxed text-slate-900">
                  {bodyText}
                </div>
              </div>
            </div>
          ) : (
            <div id="printable-a4" className="a4-sheet border border-slate-200">
              {isPartySystem ? (
                <div className="grid grid-cols-12 gap-2 text-center mb-5">
                  <div className="col-span-5">
                    {agencyParent.trim() && (
                      <div className="text-[12pt] uppercase leading-snug">
                        {agencyParent}
                      </div>
                    )}
                    <div className="text-[13pt] font-bold uppercase leading-snug">
                      {agencyName}
                    </div>
                    <div className="text-[13pt] font-bold leading-none mt-1">
                      *
                    </div>
                    <div className="text-[13pt] mt-1">
                      Số {docNumber.replace(/^Số\s*:?\s*/i, "")}
                    </div>
                    {isPartyOfficialLetter && (
                      <div className="text-[12pt] italic leading-snug mt-1 px-1">
                        {subject}
                      </div>
                    )}
                  </div>

                  <div className="col-span-7">
                    <div className="text-[13pt] font-bold uppercase leading-snug">
                      ĐẢNG CỘNG SẢN VIỆT NAM
                    </div>
                    <div className="w-36 border-b border-black mx-auto my-1" />
                    <div className="text-[13pt] italic mt-1">{locationDate}</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-12 gap-2 text-center mb-5">
                  <div className="col-span-5">
                    <div className="text-[12pt] uppercase leading-snug">
                      {agencyParent}
                    </div>
                    <div className="text-[13pt] font-bold uppercase leading-snug">
                      {agencyName}
                    </div>
                    <div className="w-24 border-b border-black mx-auto my-1" />
                    <div className="text-[13pt] mt-1">
                      Số: {docNumber.replace(/^Số\s*:?\s*/i, "")}
                    </div>
                  </div>

                  <div className="col-span-7">
                    <div className="text-[12pt] font-bold uppercase leading-snug">
                      {currentSystem.headerRightTop}
                    </div>
                    {currentSystem.headerRightBottom ? (
                      <>
                        <div className="text-[13pt] font-bold leading-snug">
                          {currentSystem.headerRightBottom}
                        </div>
                        <div className="w-40 border-b border-black mx-auto my-1" />
                      </>
                    ) : (
                      <div className="text-[12pt] tracking-widest my-1">
                        * * *
                      </div>
                    )}
                    <div className="text-[13pt] italic mt-1">{locationDate}</div>
                  </div>
                </div>
              )}

              {!isPartyOfficialLetter && (
                <div className="text-center my-4">
                  {currentDocType.code === "CV" ? (
                    <div className="text-[13pt] font-bold">{subject}</div>
                  ) : (
                    <>
                      <div className="text-[14pt] font-bold uppercase">
                        {currentDocType.name}
                      </div>
                      <div className="text-[14pt] font-bold mt-1">{subject}</div>
                      {!isPartySystem && (
                        <div className="w-32 border-b border-black mx-auto mt-2" />
                      )}
                    </>
                  )}
                </div>
              )}

              {basesText.trim() && (
                <div className="mb-3">
                  <textarea
                    value={basesText}
                    onChange={(e) => setBasesText(e.target.value)}
                    rows={Math.max(2, basesText.split(NL).length)}
                    className="w-full resize-none border-0 bg-transparent p-0 italic text-[14pt] leading-[1.45] focus:outline-none focus:bg-amber-50/40 rounded"
                  />
                </div>
              )}

              <div className="my-2">
                {canvasViewMode === "highlight" ? (
                  <div className="space-y-2 text-[14pt] leading-[1.45] text-justify">
                    {bodyText.split(NL).map((line, idx) => {
                      const hasFlag =
                        /\s+[,.;:!?]/.test(line) ||
                        /[ \t]{2,}/.test(line) ||
                        (isPartySystem &&
                          (/\bTM\./.test(line) || /Lưu:/.test(line)));
                      return (
                        <p
                          key={idx}
                          className={
                            hasFlag
                              ? "bg-amber-200/80 px-1.5 py-0.5 rounded border-b-2 border-amber-500"
                              : ""
                          }
                        >
                          {line}
                        </p>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    value={bodyText}
                    onChange={(e) => setBodyText(e.target.value)}
                    rows={18}
                    className="w-full resize-y border-0 bg-transparent p-0 text-[14pt] leading-[1.45] text-justify focus:outline-none focus:bg-blue-50/30 rounded"
                  />
                )}
              </div>

              <div className="grid grid-cols-12 gap-4 mt-6 pt-2">
                <div className="col-span-6 text-[12pt]">
                  <div className="font-bold italic">Nơi nhận:</div>
                  <textarea
                    value={recipients}
                    onChange={(e) => setRecipients(e.target.value)}
                    rows={4}
                    className="w-full resize-none border-0 bg-transparent p-0 text-[11.5pt] leading-snug focus:outline-none focus:bg-slate-50 rounded"
                  />
                </div>

                <div className="col-span-6 text-center">
                  <div className="text-[13pt] font-bold uppercase whitespace-pre-line leading-snug">
                    {signerAuth}
                  </div>
                  <div className="h-20" />
                  <div className="text-[14pt] font-bold">{signerName}</div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-4 border-b border-slate-200 bg-slate-50 text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => setActiveRightTab("audit")}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "audit"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <SearchCheck className="h-3.5 w-3.5" />
                <span>Sửa lỗi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRightTab("polish")}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "polish"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Chuẩn hóa</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRightTab("check")}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "check"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Thể thức</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveRightTab("legal")}
                className={`py-2.5 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "legal"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>VB ({legalUpdates.length})</span>
              </button>
            </div>

            {activeRightTab === "audit" && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Rà soát &amp; Sửa lỗi văn bản
                  </span>
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-red-50 border border-brand-200 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-red-100 transition">
                    <Upload className="h-3 w-3" />
                    <span>{isReadingFile ? "Đang đọc..." : "Up tệp / Ảnh"}</span>
                    <input
                      type="file"
                      disabled={isReadingFile}
                      accept={ACCEPTED_FILE_TYPES}
                      onChange={handleUploadAuditFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {auditFileName && (
                  <div className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                    Tệp đang kiểm tra: {auditFileName}
                  </div>
                )}

                <textarea
                  rows={5}
                  value={auditSourceText}
                  onChange={(e) => setAuditSourceText(e.target.value)}
                  placeholder="Nội dung tệp .doc, .docx, .pdf, ảnh chụp sau khi đọc hoặc dán văn bản cần kiểm tra lỗi..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:border-brand-600 focus:outline-none"
                />

                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    disabled={isReadingFile}
                    onClick={() => handleRunAudit(false)}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 py-2 text-xs font-bold text-white hover:bg-brand-800 disabled:opacity-60 transition"
                  >
                    <SearchCheck className="h-3.5 w-3.5" />
                    <span>Kiểm tra &amp; Sửa lỗi văn bản tải lên</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleRunAudit(true)}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span>Rà soát trực tiếp nội dung trên trang A4</span>
                  </button>
                </div>

                {auditReport && (
                  <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3 text-[11px] text-slate-800 whitespace-pre-line max-h-[220px] overflow-y-auto leading-relaxed">
                    {auditReport}
                  </div>
                )}

                {auditFixedText && (
                  <button
                    type="button"
                    onClick={() => {
                      setOriginalSnapshot(bodyText);
                      setBodyText(auditFixedText);
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    <span>Áp dụng bản đã sửa lỗi lên trang A4</span>
                  </button>
                )}
              </div>
            )}

            {activeRightTab === "polish" && (
              <div className="p-4 space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Chuẩn hóa khoảng cách dấu câu, ngắt đoạn và ký hiệu thể thức
                  theo <strong>{currentSystem.regulation}</strong>.
                </p>
                <textarea
                  rows={3}
                  value={polishNote}
                  onChange={(e) => setPolishNote(e.target.value)}
                  placeholder="Ghi chú bổ sung khi chuẩn hóa (không bắt buộc)..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:border-brand-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleOneClickNormalizeAndFix}
                  className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white hover:bg-brand-800 transition"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Chuẩn hóa thể thức &amp; Sửa lỗi chính tả</span>
                </button>
              </div>
            )}

            {activeRightTab === "check" && (
              <div className="p-4 space-y-2.5">
                <div className="text-xs font-bold text-slate-800 mb-1">
                  Đối soát thể thức ({currentSystem.regulation})
                </div>
                {complianceChecks.map((chk, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 rounded-xl p-2.5 text-xs border ${
                      chk.ok
                        ? "bg-emerald-50/70 border-emerald-200 text-emerald-900"
                        : "bg-amber-50 border-amber-200 text-amber-900"
                    }`}
                  >
                    {chk.ok ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <span>{chk.text}</span>
                  </div>
                ))}
              </div>
            )}

            {activeRightTab === "legal" && (
              <div className="p-4 space-y-2.5 max-h-[360px] overflow-y-auto">
                <div className="text-xs font-bold text-slate-800">
                  Văn bản cập nhật ({legalUpdates.length})
                </div>
                {legalUpdates.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    Chưa có mục văn bản pháp luật cập nhật nào được truyền vào.
                  </p>
                ) : (
                  legalUpdates.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="rounded-xl border border-slate-200 p-2.5 space-y-1.5 text-xs"
                    >
                      <div className="font-bold text-slate-800">
                        {[item.code, item.title].filter(Boolean).join(" - ") ||
                          "Văn bản cập nhật"}
                      </div>
                      {item.summary && (
                        <div className="text-[11px] text-slate-600">
                          {item.summary}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => handleInsertLegalUpdate(item)}
                        className="rounded-lg bg-slate-100 hover:bg-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition"
                      >
                        + Chèn làm căn cứ
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
