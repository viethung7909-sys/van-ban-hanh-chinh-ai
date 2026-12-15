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

const NL = String.fromCharCode(10);
const PARA_SEP = NL + NL;
const ACCEPTED_FILE_TYPES =
  ".docx,.doc,.pdf,.png,.jpg,.jpeg,.webp,.bmp,.txt,.md,.html,.csv";

function formatDocNumberBySystem(sysId: SystemId, code: string): string {
  return sysId === "dang" ? `798-${code}/TU` : `125/${code}-VP`;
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
  return raw
    .replace(/\r\n/g, NL)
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
    // Phản hồi không phải JSON hợp lệ
  }

  const compact = trimmed.replace(/\s+/g, " ").slice(0, 180);
  if (/^an error occurred/i.test(compact)) {
    return {
      data: null,
      plainError:
        "Máy chủ gặp sự cố xử lý tệp (có thể do tệp PDF lớn hoặc quá thời gian chờ).",
    };
  }
  if (/request entity too large|413/i.test(compact)) {
    return {
      data: null,
      plainError:
        "Dung lượng tệp tải lên vượt giới hạn của máy chủ. Hãy nén PDF hoặc chụp ảnh các trang chính.",
    };
  }
  return {
    data: null,
    plainError: `Phản hồi từ máy chủ không đúng định dạng JSON (${compact}).`,
  };
}

async function extractViaGeminiApi(
  file: File | null,
  onProgress?: (msg: string) => void,
  options?: {
    mode?: "extract" | "synthesize_report";
    docTypeName?: string;
    systemName?: string;
    contextText?: string;
  }
): Promise<string> {
  const mode = options?.mode || "extract";
  if (mode === "synthesize_report") {
    onProgress?.(
      `AI đang phân tích tài liệu căn cứ và soạn dự thảo ${options?.docTypeName || "văn bản"} phù hợp...`
    );
  } else if (file) {
    onProgress?.(`Đang dùng AI đọc & nhận diện nội dung từ "${file.name}"...`);
  }

  const formData = new FormData();
  if (file) {
    formData.append("file", file);
  }
  formData.append("mode", mode);
  if (options?.docTypeName) formData.append("docTypeName", options.docTypeName);
  if (options?.systemName) formData.append("systemName", options.systemName);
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
        ? rawResult.replace(/\r\n/g, NL).trim()
        : cleanExtractedLines(rawResult);
    if (cleaned) {
      return cleaned;
    }
  }

  const payloadError =
    payload && typeof payload.error === "string" ? payload.error : null;
  const quotaExceeded = Boolean(payload && payload.quotaExceeded);
  const highDemand = Boolean(payload && payload.highDemand);

  const errMsg =
    payloadError || plainError || "Không đọc được tài liệu qua AI.";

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
      "API tạm hết hạn mức — đang chuyển sang OCR tiếng Việt trực tiếp trên máy..."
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
      "Máy chủ AI hiện quá tải tạm thời — hệ thống tự phân tích cấu trúc tài liệu tại máy để dựng dự thảo."
    );
  }

  if (quotaExceeded || /quota|limit:\s*0|429/i.test(errMsg)) {
    throw new Error(
      "API hiện báo hết hạn mức — hệ thống tự phân tích cấu trúc tài liệu tại máy để dựng dự thảo."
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

  if (isPdf || isImage) {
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
    [/\bkhẩn trương\b/gi, "khẩn trương", "Kiểm tra từ ngữ hành chính"],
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
        (c) => c.toLowerCase().includes(`${kind.toLowerCase()} số ${num.toLowerCase()}`)
      )
    ) {
      citations.push(line);
    }
    if (citations.length >= 5) break;
  }

  const standaloneNumMatch = rawContext.match(
    /Số\s*:?\s*([0-9]+\/[0-9A-Za-zÀ-ỹ\-]+)/i
  );
  if (citations.length === 0 && standaloneNumMatch) {
    const topicMatch = rawContext.match(/V\/v\s+([^\n]{6,120})/i);
    citations.push(
      `Căn cứ Văn bản số ${standaloneNumMatch[1]}${
        topicMatch ? ` về việc ${topicMatch[1].trim()}` : ""
      };`
    );
  }

  return citations;
}

function buildDynamicDraftFromDocument(
  targetDoc: DocTypeOption,
  rawContext: string,
  targetSysId: SystemId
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

  const extractedCitations = extractDocumentCitations(rawContext);
  const basesLines =
    extractedCitations.length > 0
      ? [
          ...extractedCitations,
          "Căn cứ tình hình thực tế triển khai thực hiện nhiệm vụ tại cơ quan, đơn vị;",
        ]
      : ["Căn cứ nội dung văn bản chỉ đạo và tình hình thực tế tại cơ quan, đơn vị;"];

  const vvLine = lines.find((l) => /^V\/v\s+/i.test(l));
  const headingTopic = lines.find(
    (l) =>
      l.length >= 12 &&
      l.length <= 150 &&
      !/^(Số|Kính gửi|Nơi nhận|PHỤ LỤC|STT|Chỉ tiêu)/i.test(l)
  );
  const rawTopic = vvLine
    ? vvLine.replace(/^V\/v\s+/i, "").trim()
    : headingTopic || "triển khai thực hiện các nhiệm vụ theo tài liệu căn cứ";

  const cleanTopic =
    rawTopic.length > 125 ? `${rawTopic.slice(0, 122).trim()}...` : rawTopic;

  const docUpper = targetDoc.name.toUpperCase();
  const isReport = targetDoc.code === "BC" || docUpper.includes("BÁO CÁO");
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
      : `Kế hoạch triển khai thực hiện ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (isSubmission) {
    subjectLine = /^tờ trình\b/i.test(cleanTopic)
      ? cleanTopic
      : `Tờ trình về việc ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  } else if (targetDoc.code === "CV") {
    subjectLine = /^v\/v\b|^về việc\b/i.test(cleanTopic)
      ? cleanTopic
      : `V/v ${cleanTopic.charAt(0).toLowerCase()}${cleanTopic.slice(1)}`;
  }

  interface DocSection {
    title: string;
    items: string[];
  }

  const sections: DocSection[] = [];
  let currentSec: DocSection | null = null;

  for (const line of lines) {
    if (
      /^(Kính gửi|Nơi nhận|STT|Văn bản giao|Kết quả thực hiện|Điểm nổi bật|Nguyên nhân|Giải pháp)/i.test(
        line
      )
    ) {
      continue;
    }

    const isMajorHeading =
      /^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/.test(line) ||
      /^Phần\s+(I|II|III|IV|V|\d+)/i.test(line);

    if (isMajorHeading) {
      currentSec = {
        title: line.replace(/^(I|II|III|IV|V|VI|VII|VIII|IX|X)\.\s+/, "").trim(),
        items: [],
      };
      sections.push(currentSec);
      continue;
    }

    const cleanedItem = line
      .replace(/^[-+*•]+\s*/, "")
      .replace(/^\d+[.)]\s*/, "")
      .trim();

    if (cleanedItem.length < 10) continue;

    if (!currentSec) {
      currentSec = {
        title: "CÁC NỘI DUNG, NHIỆM VỤ TRỌNG TÂM THEO TÀI LIỆU",
        items: [],
      };
      sections.push(currentSec);
    }

    const dupKey = cleanedItem.toLowerCase().slice(0, 42);
    if (
      !currentSec.items.some((x) => x.toLowerCase().slice(0, 42) === dupKey) &&
      currentSec.items.length < 12
    ) {
      currentSec.items.push(cleanedItem);
    }
  }

  const validSections = sections.filter((s) => s.items.length > 0).slice(0, 6);
  const totalExtractedItems = validSections.reduce(
    (acc, s) => acc + s.items.length,
    0
  );

  const romanNumerals = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  const bodyBlocks: string[] = [];

  if (isReport) {
    bodyBlocks.push(
      "Thực hiện các văn bản chỉ đạo nêu trên, cơ quan, đơn vị báo cáo kết quả triển khai thực hiện với các nội dung cụ thể sau (bổ sung số liệu thực tế vào các mục [...]):"
    );
    validSections.forEach((sec, idx) => {
      bodyBlocks.push(`${romanNumerals[idx]}. ${sec.title.toUpperCase()}`);
      sec.items.forEach((item, itemIdx) => {
        const cleanItem = item.replace(/[.。]+$/, "");
        bodyBlocks.push(
          `${itemIdx + 1}. ${cleanItem}: Kết quả thực hiện đạt [...]; tiến độ/mức độ hoàn thành [...].`
        );
      });
    });
    const nextIdx = validSections.length;
    bodyBlocks.push(
      `${romanNumerals[nextIdx] || "IV"}. ĐÁNH GIÁ CHUNG, TỒN TẠI VÀ GIẢI PHÁP`
    );
    bodyBlocks.push(
      "- Kết quả nổi bật, cách làm hiệu quả tại đơn vị: [...]."
    );
    bodyBlocks.push(
      "- Nhiệm vụ/chỉ tiêu chưa hoàn thành và nguyên nhân (khách quan, chủ quan): [...]."
    );
    bodyBlocks.push(
      "- Giải pháp trọng tâm, lộ trình khắc phục và kiến nghị, đề xuất trong thời gian tới: [...]./."
    );
  } else if (isPlan) {
    bodyBlocks.push("I. MỤC ĐÍCH, YÊU CẦU");
    bodyBlocks.push(
      `1. Mục đích: Tổ chức triển khai thực hiện nghiêm túc, hiệu quả các nội dung liên quan đến ${cleanTopic.toLowerCase()} với mục tiêu cụ thể [...].`
    );
    bodyBlocks.push(
      "2. Yêu cầu: Bảo đảm tiến độ, chất lượng, phân công rõ trách nhiệm từng bộ phận, cá nhân chủ trì và phối hợp."
    );
    bodyBlocks.push("II. NỘI DUNG VÀ NHIỆM VỤ TRIỂN KHAI");
    let seq = 1;
    validSections.forEach((sec) => {
      bodyBlocks.push(`* Nhóm nội dung: ${sec.title}`);
      sec.items.forEach((item) => {
        bodyBlocks.push(
          `${seq++}. ${item.replace(/[.。]+$/, "")} — Đơn vị chủ trì: [...]; Thời gian hoàn thành: [...].`
        );
      });
    });
    bodyBlocks.push("III. TỔ CHỨC THỰC HIỆN");
    bodyBlocks.push(
      "Các bộ phận chuyên môn căn cứ Kế hoạch này xây dựng tiến độ chi tiết, định kỳ báo cáo kết quả về [...] trước ngày [...]./."
    );
  } else {
    bodyBlocks.push(
      `Căn cứ nội dung tài liệu liên quan đến ${cleanTopic.toLowerCase()}, cơ quan, đơn vị triển khai/đề nghị thực hiện các nội dung trọng tâm sau (bổ sung thông tin, số liệu cụ thể tại [...]):`
    );
    validSections.forEach((sec, idx) => {
      bodyBlocks.push(`${romanNumerals[idx]}. ${sec.title.toUpperCase()}`);
      sec.items.forEach((item, itemIdx) => {
        bodyBlocks.push(
          `${itemIdx + 1}. ${item.replace(/[.。]+$/, "")} (Chi tiết/số liệu/thời hạn: [...]).`
        );
      });
    });
    bodyBlocks.push(
      "Đề nghị các cơ quan, đơn vị, bộ phận liên quan quan tâm phối hợp, tổ chức thực hiện bảo đảm tiến độ và chất lượng quy định./."
    );
  }

  return {
    subjectLine,
    basesLines,
    bodyDraft: bodyBlocks.join(PARA_SEP),
    summaryNote: `Đã phân tích tài liệu (${validSections.length} nhóm mục, ${totalExtractedItems} nội dung/chỉ tiêu) và dựng dự thảo ${targetDoc.name} phù hợp kèm chỗ điền số liệu [...].`,
  };
}

export default function EditorWorkspace({
  legalUpdates = [],
  userEmail = null,
  onOpenAuth,
}: EditorWorkspaceProps) {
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

  const buildFromReferenceText = async (
    targetDoc: DocTypeOption,
    contextText: string,
    targetSysId: SystemId
  ) => {
    const cleanContext = cleanExtractedLines(contextText);
    if (!cleanContext) {
      setDocAutoNotice(
        `Chưa có nội dung văn bản căn cứ để phân tích. Hãy dán nội dung hoặc tải tệp/ảnh rõ chữ trước khi bấm "Tạo ${targetDoc.name} từ căn cứ".`
      );
      return;
    }

    const dynamicLocal = buildDynamicDraftFromDocument(
      targetDoc,
      cleanContext,
      targetSysId
    );

    if (localOnlyMode) {
      setSubject(dynamicLocal.subjectLine);
      setBasesText(dynamicLocal.basesLines.join(NL));
      setOriginalSnapshot(dynamicLocal.bodyDraft);
      setBodyText(dynamicLocal.bodyDraft);
      setDocAutoNotice(dynamicLocal.summaryNote);
      return;
    }

    setIsReadingFile(true);
    try {
      const aiDraft = await extractViaGeminiApi(null, setDocAutoNotice, {
        mode: "synthesize_report",
        docTypeName: targetDoc.name,
        systemName: SYSTEMS[targetSysId].name,
        contextText: cleanContext.slice(0, 18000),
      });

      const blocks = aiDraft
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

        if (extractedBases.length > 0) {
          setBasesText(extractedBases.join(NL));
        } else {
          setBasesText(dynamicLocal.basesLines.join(NL));
        }

        const finalBody =
          remainingBlocks.length > 0
            ? remainingBlocks.join(PARA_SEP)
            : blocks.slice(1).join(PARA_SEP);

        setOriginalSnapshot(finalBody);
        setBodyText(finalBody);
        setDocAutoNotice(
          `AI đã phân tích toàn bộ tài liệu căn cứ và soạn dự thảo ${targetDoc.name} tương ứng (kèm chỗ trống [...] để bổ sung số liệu).`
        );
      } else {
        setSubject(dynamicLocal.subjectLine);
        setBasesText(dynamicLocal.basesLines.join(NL));
        setOriginalSnapshot(dynamicLocal.bodyDraft);
        setBodyText(dynamicLocal.bodyDraft);
        setDocAutoNotice(dynamicLocal.summaryNote);
      }
    } catch (err) {
      setSubject(dynamicLocal.subjectLine);
      setBasesText(dynamicLocal.basesLines.join(NL));
      setOriginalSnapshot(dynamicLocal.bodyDraft);
      setBodyText(dynamicLocal.bodyDraft);
      setDocAutoNotice(
        `${dynamicLocal.summaryNote}${
          err instanceof Error ? ` (${err.message})` : ""
        }`
      );
    } finally {
      setIsReadingFile(false);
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
      void buildFromReferenceText(firstDoc, referenceDocs, newSys);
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
        void buildFromReferenceText(found, referenceDocs, systemId);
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
          setDocAutoNotice(`Không tìm thấy nội dung chữ trong tệp "${f.name}".`);
        }
      } catch (err) {
        setDocAutoNotice(
          err instanceof Error ? err.message : `Không đọc được tệp "${f.name}".`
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
      await buildFromReferenceText(currentDocType, mergedContext, systemId);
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
    <div className="max-w-[1600px] mx-auto px-3 sm:px-6 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200 shadow-sm mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(SYSTEMS) as SystemId[]).map((sysKey) => {
            const sys = SYSTEMS[sysKey];
            const active = sysKey === systemId;
            return (
              <button
                key={sysKey}
                type="button"
                onClick={() => handleSwitchSystem(sysKey)}
                className={`px-4 py-2 rounded-xl text-left transition border ${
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

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLocalOnlyMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              localOnlyMode
                ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                : "bg-blue-50 border-blue-200 text-blue-800"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {localOnlyMode ? "Xử lý tại máy" : "AI phân tích & soạn động"}
            </span>
          </button>

          {userEmail ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">
              <UserCheck className="h-3.5 w-3.5" />
              <span>{userEmail}</span>
            </span>
          ) : (
            onOpenAuth && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Đăng nhập</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 transition"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Tải file Word A4 (.doc)</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-900 transition"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In / Lưu PDF A4</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-100/90 px-3.5 py-2 rounded-xl border border-slate-200 mb-5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-700 mr-1">Chế độ đối chiếu:</span>
          <button
            type="button"
            onClick={() => setCanvasViewMode("highlight")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              canvasViewMode === "highlight"
                ? "bg-amber-400 text-slate-950 shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Highlighter className="h-3.5 w-3.5" />
            <span>Bản gốc - tô lỗi ({analysisResult.issues.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setCanvasViewMode("clean")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold transition ${
              canvasViewMode === "clean"
                ? "bg-brand-700 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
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
                ? "bg-slate-800 text-white shadow-xs"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            <Columns2 className="h-3.5 w-3.5" />
            <span>Đặt cạnh nhau</span>
          </button>
        </div>

        <div className="text-[11px] text-slate-600">
          Tự động phân tích từng tài liệu tải lên &amp; loại văn bản đang chọn để dựng dự thảo phù hợp.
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

            <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-0.5">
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

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-brand-700" />
              <span>2. Thông tin ban hành</span>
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
                Trích yếu (không bắt buộc)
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

          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-brand-700" />
                <span>3. Đề cương &amp; Căn cứ</span>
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

            <textarea
              rows={5}
              value={referenceDocs}
              onChange={(e) => setReferenceDocs(e.target.value)}
              placeholder="Dán nội dung văn bản căn cứ / yêu cầu báo cáo hoặc tải tệp .docx, .pdf, .txt, ảnh chụp rõ chữ..."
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
                    systemId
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

            {docAutoNotice && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 p-2 text-[11px] text-amber-900 leading-relaxed">
                {docAutoNotice}
              </div>
            )}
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
