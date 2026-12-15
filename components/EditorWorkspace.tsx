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

function isLikelyBinaryGarbageLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;
  if (
    /^(%PDF-|%%EOF|\d+\s+\d+\s+obj|endobj|stream|endstream|xref|trailer)/i.test(
      trimmed
    )
  ) {
    return true;
  }
  if (
    /^\/(Type|Font|Page|Pages|Catalog|Resources|ProcSet|MediaBox|Contents|Filter|FlateDecode|StructTreeRoot|MarkInfo)\b/.test(
      trimmed
    )
  ) {
    return true;
  }

  const allowedChars =
    trimmed.match(
      /[A-Za-zÀÁÂÃÈÉÊÌÍÒÓÔÕÙÚĂĐĨŨƠàáâãèéêìíòóôõùúăđĩũơƯĂẠẢẤẦẨẪẬẮẰẲẴẶẸẺẼỀỀỂưăạảấầẩẫậắằẳẵặẹẻẽềềểỄỆỈỊỌỎỐỒỔỖỘỚỜỞỠỢỤỦỨỪễệỉịọỏốồổỗộớờởỡợụủứừỬỮỰỲỴÝỶỸửữựỳỵýỷỹ0-9\s.,;:!?()\/\-–—"'“”‘’+%=&@#]/g
    ) || [];
  const ratio = allowedChars.length / trimmed.length;
  if (ratio < 0.85) {
    return true;
  }

  const weirdSymbols =
    trimmed.match(/[¥§©®±×÷¿ØÞßæðøþÿˆˇ˜˘˙˚˛˝]/g) || [];
  if (weirdSymbols.length >= 2) {
    return true;
  }

  const words = trimmed.split(/\s+/);
  const longWeirdWords = words.filter(
    (w) =>
      w.length >= 6 &&
      /[A-ZĐ]/.test(w) &&
      /[a-zàáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/.test(
        w
      ) &&
      !/^[A-ZĐ][a-zà-ỹ]+$/.test(w)
  );
  if (words.length >= 3 && longWeirdWords.length / words.length > 0.45) {
    return true;
  }

  return false;
}

function cleanExtractedLines(raw: string): string {
  return raw
    .replace(/\r\n/g, NL)
    .split(/\n/)
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => !isLikelyBinaryGarbageLine(line))
    .join(NL)
    .replace(/\n{3,}/g, PARA_SEP)
    .trim();
}

async function runOcrOnImageSource(
  source: File | Blob | HTMLCanvasElement | string,
  onProgress?: (msg: string) => void
): Promise<string> {
  onProgress?.("Đang nhận diện chữ (OCR) tiếng Việt...");
  const Tesseract = await import("tesseract.js");
  const { data } = await Tesseract.recognize(source, "vie+eng", {
    logger: (m) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(
          `Đang nhận diện chữ (OCR): ${Math.round(m.progress * 100)}%...`
        );
      }
    },
  });
  return cleanExtractedLines(data.text || "");
}

async function extractTextFromPdfFile(
  file: File,
  buffer: ArrayBuffer,
  onProgress?: (msg: string) => void
): Promise<string> {
  onProgress?.(`Đang đọc tệp PDF "${file.name}"...`);
  try {
    const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = "";
    }

    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
    });
    const pdfDoc = await loadingTask.promise;
    const pageTexts: string[] = [];
    const maxPages = Math.min(pdfDoc.numPages, 25);

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      onProgress?.(`Đang trích xuất nội dung trang PDF ${pageNum}/${maxPages}...`);
      const page = await pdfDoc.getPage(pageNum);
      const textContent = await page.getTextContent();
      const items = textContent.items as Array<{ str?: string; hasEOL?: boolean }>;
      let pageLine = "";
      for (const item of items) {
        if (typeof item.str === "string") {
          pageLine += item.str;
          if (item.hasEOL) {
            pageLine += NL;
          } else if (!pageLine.endsWith(" ")) {
            pageLine += " ";
          }
        }
      }
      const cleanedPage = cleanExtractedLines(pageLine);
      if (cleanedPage) {
        pageTexts.push(cleanedPage);
      }
    }

    const combinedText = pageTexts.join(PARA_SEP).trim();
    if (combinedText.length >= 25) {
      return combinedText;
    }

    if (typeof document !== "undefined" && pdfDoc.numPages >= 1) {
      const ocrPages = Math.min(pdfDoc.numPages, 5);
      const ocrChunks: string[] = [];
      for (let p = 1; p <= ocrPages; p++) {
        onProgress?.(`PDF dạng ảnh scan — đang OCR trang ${p}/${ocrPages}...`);
        const pg = await pdfDoc.getPage(p);
        const viewport = pg.getViewport({ scale: 2.2 });
        const canvas = document.createElement("canvas");
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext("2d");
        if (ctx) {
          await pg.render({ canvasContext: ctx, viewport }).promise;
          const ocrText = await runOcrOnImageSource(canvas, onProgress);
          if (ocrText) {
            ocrChunks.push(ocrText);
          }
        }
      }
      const mergedOcr = ocrChunks.join(PARA_SEP).trim();
      if (mergedOcr) {
        return mergedOcr;
      }
    }
  } catch {
    // Thử OCR trực tiếp nếu pdfjs không mở được tệp
  }

  try {
    const ocrFallback = await runOcrOnImageSource(file, onProgress);
    if (ocrFallback) {
      return ocrFallback;
    }
  } catch {
    // Bỏ qua nếu trình duyệt không hỗ trợ OCR trực tiếp cho PDF
  }

  throw new Error(
    `Không trích xuất được chữ rõ ràng từ PDF "${file.name}". Bạn vẫn có thể bấm "Tạo BÁO CÁO từ căn cứ" để dựng khung báo cáo theo tên tệp/đề cương.`
  );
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
    return cleanExtractedLines(result.value || "");
  }

  const isPdf =
    lower.endsWith(".pdf") ||
    mime === "application/pdf" ||
    (firstBytes[0] === 0x25 &&
      firstBytes[1] === 0x50 &&
      firstBytes[2] === 0x44 &&
      firstBytes[3] === 0x46);

  if (isPdf) {
    return extractTextFromPdfFile(file, buffer, onProgress);
  }

  const isImage =
    mime.startsWith("image/") ||
    /\.(png|jpe?g|webp|bmp|gif|tif?f)$/.test(lower);

  if (isImage) {
    return runOcrOnImageSource(file, onProgress);
  }

  onProgress?.(`Đang đọc tệp "${file.name}"...`);
  const decoder = new TextDecoder("utf-8", { fatal: false });
  const rawText = decoder.decode(buffer);
  const cleaned = cleanExtractedLines(
    rawText
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<[^>]+>/g, NL)
  );

  if (!cleaned && (lower.endsWith(".doc") || mime.includes("msword"))) {
    return runOcrOnImageSource(file, onProgress);
  }

  return cleaned;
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
  const [localOnlyMode, setLocalOnlyMode] = useState(true);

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

  const buildFromReferenceText = (
    targetDoc: DocTypeOption,
    contextText: string,
    targetSysId: SystemId,
    fileNames: string[] = uploadedFileNames
  ) => {
    const cleanContext = cleanExtractedLines(contextText);
    const lines = cleanContext
      ? cleanContext
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("[Tài liệu:"))
      : [];

    const inferredFromFile = fileNames
      .map((fn) =>
        fn
          .replace(/\.[a-z0-9]+$/i, "")
          .replace(/^CV\s*\d+\s*[-–—]\s*/i, "")
          .replace(/[_-]+/g, " ")
          .trim()
      )
      .filter(Boolean)
      .join("; ");

    const rawTopic =
      lines[0] || inferredFromFile || targetDoc.defaultSubject;

    const normalizedTopic =
      targetSysId === "dang" && targetDoc.code === "CV"
        ? rawTopic.toLowerCase().startsWith("về việc")
          ? rawTopic
          : `về việc ${rawTopic.charAt(0).toLowerCase()}${rawTopic.slice(1)}`
        : /^báo cáo\b/i.test(rawTopic)
        ? rawTopic
        : targetDoc.code === "BC"
        ? `Báo cáo về ${rawTopic.charAt(0).toLowerCase()}${rawTopic.slice(1)}`
        : rawTopic;

    setSubject(normalizedTopic);

    const refSummary =
      fileNames.length > 0
        ? `tài liệu căn cứ (${fileNames.join(", ")})`
        : "đề cương và tài liệu căn cứ đã cung cấp";

    const detailBullets =
      lines.length > 0
        ? lines.slice(0, 8).map((l, idx) => `   + Nội dung ${idx + 1}: ${l}`)
        : [
            `   + Triển khai các nhiệm vụ trọng tâm theo ${refSummary}, bảo đảm bám sát chủ trương, quy định và tiến độ đề ra.`,
            "   + Rà soát số liệu, đánh giá mức độ hoàn thành từng chỉ tiêu, nhiệm vụ được giao trên địa bàn/đơn vị.",
          ];

    const isReportLike =
      targetDoc.code === "BC" || targetDoc.name.toUpperCase().includes("BÁO CÁO");

    const drafted = isReportLike
      ? [
          `Thực hiện ${refSummary} về "${rawTopic}", cơ quan/đơn vị báo cáo kết quả triển khai và đánh giá tình hình như sau:`,
          "I. TÌNH HÌNH TRIỂN KHAI VÀ BỐI CẢNH THỰC HIỆN",
          "1. Công tác quán triệt, chỉ đạo và tổ chức thực hiện: Cơ quan/đơn vị đã kịp thời phổ biến, phân công nhiệm vụ cụ thể cho từng bộ phận/địa bàn, gắn trách nhiệm người đứng đầu với tiến độ và chất lượng thực hiện.",
          ...detailBullets.slice(0, 4),
          "II. KẾT QUẢ THỰC HIỆN NHIỆM VỤ TRỌNG TÂM",
          "1. Kết quả đạt được: Các nhiệm vụ trọng tâm cơ bản được triển khai đúng kế hoạch; tỷ lệ giải quyết hồ sơ/công việc đạt yêu cầu; công tác phối hợp giữa các bộ phận, đơn vị có chuyển biến tích cực.",
          ...detailBullets.slice(4),
          "2. Đánh giá chung: Những kết quả đạt được góp phần quan trọng thúc đẩy hoàn thành nhiệm vụ chính trị, phát triển kinh tế - xã hội và giữ vững kỷ cương, nền nếp công vụ.",
          "III. TỒN TẠI, HẠN CHẾ, KHÓ KHĂN VÀ NGUYÊN NHÂN",
          "1. Tồn tại, hạn chế và khó khăn, vướng mắc: Một số nội dung triển khai còn chậm hoặc chưa đồng bộ; công tác tổng hợp số liệu, phối hợp ở một số khâu còn lúng túng; nguồn lực/điều kiện cơ sở vật chất chưa đáp ứng đầy đủ yêu cầu.",
          "2. Nguyên nhân: Nguyên nhân khách quan do quy định/hướng dẫn hoặc biến động thực tế; nguyên nhân chủ quan do việc đôn đốc, kiểm tra ở một số đầu mối chưa thường xuyên.",
          "IV. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM VÀ KIẾN NGHỊ, ĐỀ XUẤT",
          "1. Phương hướng, nhiệm vụ thời gian tới: Tập trung khắc phục dứt điểm các tồn tại, hạn chế; đẩy nhanh tiến độ các nhiệm vụ còn lại; tăng cường kiểm tra, giám sát và nâng cao chất lượng tham mưu, thực thi.",
          "2. Kiến nghị, đề xuất: Đề nghị cấp trên/cơ quan có thẩm quyền xem xét, hướng dẫn tháo gỡ vướng mắc về cơ chế, kinh phí, hạ tầng và nguồn lực để tổ chức thực hiện hiệu quả./.",
        ]
      : [
          `Thực hiện nội dung ${refSummary} về "${rawTopic}", cơ quan/đơn vị dự thảo ${targetDoc.name} với các nội dung trọng tâm sau:`,
          "I. TÌNH HÌNH VÀ KẾT QUẢ TRIỂN KHAI",
          ...detailBullets,
          "II. TỒN TẠI, HẠN CHẾ VÀ GIẢI PHÁP THỜI GIAN TỚI",
          "1. Tiếp tục rà soát, đôn đốc triển khai đồng bộ, bảo đảm tiến độ và đúng quy định.",
          "2. Đề nghị các đơn vị, bộ phận liên quan phối hợp thực hiện nghiêm túc./.",
        ];

    const joined = drafted.join(PARA_SEP);
    setOriginalSnapshot(joined);
    setBodyText(joined);
    setDocAutoNotice(
      `Đã dựng ${targetDoc.name} hoàn chỉnh (${lines.length > 0 ? `${lines.length} dòng căn cứ` : `theo tên tệp: ${inferredFromFile || targetDoc.name}`}).`
    );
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

    if (referenceDocs.trim() || uploadedFileNames.length > 0) {
      buildFromReferenceText(firstDoc, referenceDocs, newSys, uploadedFileNames);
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
      if (referenceDocs.trim() || uploadedFileNames.length > 0) {
        buildFromReferenceText(found, referenceDocs, systemId, uploadedFileNames);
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
          setDocAutoNotice(
            `Tệp "${f.name}" không trích xuất được chữ rõ ràng; bấm "Tạo ${currentDocType.name} từ căn cứ" để dựng khung theo tên tệp/đề cương.`
          );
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
    buildFromReferenceText(currentDocType, mergedContext, systemId, mergedNames);
    setIsReadingFile(false);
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
      if (!extracted) {
        setAuditReport(
          "Không nhận diện được chữ từ tệp này. Hãy thử ảnh chụp rõ nét hơn hoặc dán nội dung vào ô bên dưới."
        );
      } else {
        setDocAutoNotice(`Đã đọc xong tệp "${file.name}" để kiểm tra lỗi.`);
      }
    } catch (err) {
      setAuditReport(
        err instanceof Error
          ? err.message
          : "Không đọc được tệp này. Hãy mở tệp và sao chép nội dung dán trực tiếp vào ô kiểm tra."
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
                : "bg-slate-50 border-slate-200 text-slate-600"
            }`}
            title="Xử lý trực tiếp trên trình duyệt máy của bạn, không gửi tài liệu nhạy cảm ra ngoài"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>
              {localOnlyMode ? "Xử lý tại máy (Bảo mật)" : "Chế độ chuẩn"}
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
          {localOnlyMode
            ? "Tài liệu mật / giấy chụp được xử lý trực tiếp tại máy, không gửi ra ngoài."
            : "Đang bật chế độ soạn thảo chuẩn."}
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
                <span>{isReadingFile ? "Đang đọc..." : "Tải tệp / Ảnh"}</span>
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
              rows={4}
              value={referenceDocs}
              onChange={(e) => setReferenceDocs(e.target.value)}
              placeholder="Tải tệp .doc, .docx, .pdf, hình chụp (.jpg/.png) hoặc dán đề cương căn cứ..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/60 p-2 text-[11px] focus:border-brand-600 focus:bg-white focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={isReadingFile}
                onClick={() =>
                  buildFromReferenceText(
                    currentDocType,
                    referenceDocs,
                    systemId,
                    uploadedFileNames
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
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-[11px] text-emerald-800">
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
