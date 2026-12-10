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
  Upload,
  FileText,
  Trash2,
} from "lucide-react";
import { SYSTEMS, SystemId } from "@/lib/docTemplates";
import { LegalUpdateItem } from "@/components/LandingSection";

interface EditorWorkspaceProps {
  legalUpdates: LegalUpdateItem[];
  userEmail: string | null;
  onOpenAuth: () => void;
}

interface ExtraDocType {
  id: string;
  name: string;
  code: string;
  note?: string;
  defaultSubject: string;
  defaultBases?: string[];
  defaultBody?: string[];
}

interface PdfAttachment {
  name: string;
  mimeType: string;
  base64: string;
}

const NL = String.fromCharCode(10);
const PARA_SEP = NL + NL;
const MAX_PDF_BYTES = 15 * 1024 * 1024;

const EXTRA_HANH_CHINH_TYPES: ExtraDocType[] = [
  {
    id: "thong-bao-hc",
    name: "THÔNG BÁO",
    code: "TB",
    note: "Thông báo kết luận, lịch họp, chủ trương",
    defaultSubject: "Thông báo kết luận của Lãnh đạo tại cuộc họp giao ban công tác tháng",
    defaultBases: [],
    defaultBody: [
      "Ngày ... tháng ... năm 2026, tại trụ sở cơ quan, đồng chí ... chủ trì cuộc họp giao ban đánh giá tình hình thực hiện nhiệm vụ.",
      "Sau khi nghe báo cáo và ý kiến thảo luận của các đại biểu dự họp, đồng chí chủ trì cuộc họp kết luận như sau:",
      "1. Đánh giá chung: Các đơn vị đã chủ động bám sát chương trình công tác, hoàn thành cơ bản các nhiệm vụ trọng tâm đề ra.",
      "2. Nhiệm vụ trọng tâm thời gian tới: Giao Văn phòng theo dõi, đôn đốc và tổng hợp báo cáo kết quả thực hiện.",
      "Văn phòng thông báo để các cơ quan, đơn vị biết và tổ chức thực hiện./.",
    ],
  },
  {
    id: "bien-ban-hc",
    name: "BIÊN BẢN",
    code: "BB",
    note: "Biên bản họp, bàn giao, kiểm tra",
    defaultSubject: "Biên bản cuộc họp triển khai nhiệm vụ công tác",
    defaultBases: [],
    defaultBody: [
      "Hôm nay, vào lúc ... giờ ... ngày ... tháng ... năm 2026, tại ..., chúng tôi gồm:",
      "1. Chủ trì: Ông/Bà ... - Chức vụ: ...",
      "2. Thư ký: Ông/Bà ... - Chức vụ: ...",
      "3. Thành phần tham dự: Đại diện các phòng, ban, đơn vị liên quan.",
      "Nội dung cuộc họp: Thảo luận, thống nhất phương án triển khai nhiệm vụ theo kế hoạch.",
      "Cuộc họp kết thúc vào lúc ... giờ ... cùng ngày. Biên bản được thông qua trước toàn thể cuộc họp và nhất trí ký tên./.",
    ],
  },
  {
    id: "giay-moi-hc",
    name: "GIẤY MỜI",
    code: "GM",
    note: "Giấy mời họp, hội nghị, làm việc",
    defaultSubject: "Về việc mời dự Hội nghị triển khai công tác",
    defaultBases: [],
    defaultBody: [
      "Trân trọng kính mời đồng chí tới dự Hội nghị triển khai nhiệm vụ công tác trọng tâm.",
      "1. Thời gian: ... giờ ..., ngày ... tháng ... năm 2026.",
      "2. Địa điểm: Phòng họp tầng ..., trụ sở cơ quan.",
      "3. Thành phần: Đại diện lãnh đạo các đơn vị trực thuộc.",
      "Đề nghị các đại biểu sắp xếp thời gian tham dự đầy đủ, đúng thành phần./.",
    ],
  },
  {
    id: "phuong-an-hc",
    name: "PHƯƠNG ÁN",
    code: "PA",
    note: "Phương án tổ chức, bảo đảm an toàn",
    defaultSubject: "Phương án tổ chức thực hiện nhiệm vụ chuyên môn",
    defaultBases: [
      "Căn cứ chức năng, nhiệm vụ và quyền hạn của cơ quan;",
      "Căn cứ tình hình thực tế và yêu cầu nhiệm vụ công tác năm 2026;",
    ],
    defaultBody: [
      "I. MỤC ĐÍCH, YÊU CẦU",
      "Bảo đảm triển khai đồng bộ, an toàn, tiết kiệm và đạt hiệu quả cao nhất theo đúng quy định.",
      "II. NỘI DUNG PHƯƠNG ÁN",
      "1. Phân công lực lượng, phương tiện và trách nhiệm cụ thể cho từng bộ phận.",
      "2. Quy trình phối hợp xử lý các tình huống phát sinh trong quá trình thực hiện.",
      "III. TỔ CHỨC THỰC HIỆN",
      "Các đơn vị liên quan căn cứ phương án này chủ động triển khai thực hiện nghiêm túc./.",
    ],
  },
  {
    id: "de-an-hc",
    name: "ĐỀ ÁN",
    code: "ĐA",
    note: "Đề án đổi mới, chuyển đổi số, tổ chức",
    defaultSubject: "Đề án nâng cao chất lượng cải cách hành chính và chuyển đổi số",
    defaultBases: [
      "Căn cứ các nghị quyết, quyết định của cấp có thẩm quyền về cải cách hành chính nhà nước;",
      "Căn cứ yêu cầu nhiệm vụ phát triển trong giai đoạn mới;",
    ],
    defaultBody: [
      "I. SỰ CẦN THIẾT VÀ CĂN CỨ XÂY DỰNG ĐỀ ÁN",
      "Trình bày thực trạng, những kết quả đạt được, hạn chế tồn tại và yêu cầu đặt ra.",
      "II. MỤC TIÊU, NHIỆM VỤ VÀ GIẢI PHÁP CHỦ YẾU",
      "Xác định mục tiêu tổng quát, mục tiêu cụ thể và các nhóm giải pháp đột phá.",
      "III. KINH PHÍ VÀ TỔ CHỨC THỰC HIỆN",
      "Phân công trách nhiệm chủ trì, phối hợp và lộ trình thực hiện cụ thể./.",
    ],
  },
  {
    id: "quy-che-hc",
    name: "QUY CHẾ",
    code: "QC",
    note: "Quy chế làm việc, phối hợp, chi tiêu",
    defaultSubject: "Quy chế làm việc và phối hợp công tác",
    defaultBases: [
      "Căn cứ quy định của pháp luật hiện hành về tổ chức và hoạt động của cơ quan;",
      "Xét đề nghị của Chánh Văn phòng;",
    ],
    defaultBody: [
      "Chương I. QUY ĐỊNH CHUNG",
      "Điều 1. Phạm vi điều chỉnh và đối tượng áp dụng.",
      "Điều 2. Nguyên tắc làm việc và chế độ trách nhiệm.",
      "Chương II. TRÁCH NHIỆM, PHẠM VI GIẢI QUYẾT CÔNG VIỆC",
      "Điều 3. Trách nhiệm của người đứng đầu và cấp phó.",
      "Chương III. TỔ CHỨC THỰC HIỆN",
      "Điều 4. Các bộ phận, cá nhân liên quan chịu trách nhiệm thi hành Quy chế này./.",
    ],
  },
];

function extractRelevantSentences(rawText: string, maxItems = 8): string[] {
  const normalized = rawText
    .replace(/\r\n/g, NL)
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, " ")
    .trim();
  if (!normalized) return [];

  const chunks = normalized
    .split(new RegExp(`[${NL}.;]+`))
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length >= 25 && !/^endobj$|^stream$|^xref$/i.test(s));

  const scored = chunks.map((line, idx) => {
    let score = 0;
    if (/\d/.test(line)) score += 3;
    if (
      /(kế hoạch|quyết định|chỉ thị|nghị quyết|chương trình|báo cáo|mục tiêu|nhiệm vụ|giải pháp|chỉ tiêu|tỷ lệ|thời gian|địa điểm|phụ lục|đơn vị|phối hợp)/i.test(
        line
      )
    ) {
      score += 3;
    }
    if (idx < 6) score += 1;
    return { line, score, idx };
  });

  return scored
    .sort((a, b) => b.score - a.score || a.idx - b.idx)
    .slice(0, maxItems)
    .sort((a, b) => a.idx - b.idx)
    .map((item) => item.line);
}

function buildDraftFromDocTypeAndContext(params: {
  docTypeName: string;
  docTypeId: string;
  subject: string;
  agencyName: string;
  contextText: string;
  fileNames: string[];
}): { suggestedSubject: string; suggestedBases: string[]; suggestedBody: string[] } {
  const { docTypeName, docTypeId, subject, agencyName, contextText, fileNames } = params;
  const keyPoints = extractRelevantSentences(contextText, 7);
  const sourceLabel =
    fileNames.length > 0
      ? fileNames.join(", ")
      : contextText.trim()
      ? "tài liệu căn cứ đã nhập"
      : "yêu cầu và thông tin ban hành";

  const cleanSubject =
    subject.trim() ||
    (keyPoints[0]
      ? `${docTypeName} về ${keyPoints[0].slice(0, 95).replace(/[,;:.]+$/, "")}`
      : `${docTypeName} về việc triển khai nhiệm vụ công tác`);

  const baseCandidates: string[] = [];
  const docRefs = contextText.match(
    /(?:Kế hoạch|Quyết định|Nghị quyết|Chỉ thị|Chương trình|Thông báo|Báo cáo)\s+số\s+[^\s,.;]+(?:\s+ngày\s+\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})?/gi
  );
  if (docRefs && docRefs.length > 0) {
    Array.from(new Set(docRefs.map((r) => r.trim())))
      .slice(0, 3)
      .forEach((ref) => {
        baseCandidates.push(`Căn cứ ${ref};`);
      });
  }
  if (baseCandidates.length === 0) {
    baseCandidates.push(
      `Căn cứ chức năng, nhiệm vụ của ${agencyName.trim() || "cơ quan, đơn vị"};`,
      `Căn cứ nội dung ${sourceLabel};`
    );
  }

  const bulletLines =
    keyPoints.length > 0
      ? keyPoints.map((pt, idx) => `${idx + 1}. ${pt.endsWith(".") ? pt.slice(0, -1) : pt}.`)
      : [
          `1. Nội dung chính: Triển khai thực hiện đúng mục tiêu, yêu cầu đối với ${docTypeName.toLowerCase()} "${cleanSubject}".`,
          `2. Tổ chức thực hiện: Phân công rõ đầu mối, tiến độ và chế độ báo cáo theo quy định.`,
        ];

  let suggestedBody: string[] = [];
  if (docTypeId.includes("bao-cao")) {
    suggestedBody = [
      `Thực hiện nội dung từ ${sourceLabel}, ${agencyName.trim() || "đơn vị"} báo cáo kết quả và phương hướng triển khai đối với "${cleanSubject}" như sau:`,
      "I. KẾT QUẢ THỰC HIỆN VÀ SỐ LIỆU, NỘI DUNG TRỌNG TÂM",
      ...bulletLines.slice(0, 4),
      "II. TỒN TẠI, HẠN CHẾ VÀ KIẾN NGHỊ, ĐỀ XUẤT",
      ...(bulletLines.length > 4
        ? bulletLines.slice(4)
        : [
            "4. Đề nghị cấp có thẩm quyền xem xét, chỉ đạo để bảo đảm tiến độ và chất lượng triển khai.",
          ]),
      "Trên đây là báo cáo nội dung công việc; kính tổng hợp, theo dõi và chỉ đạo./.",
    ];
  } else if (docTypeId.includes("to-trinh")) {
    suggestedBody = [
      `${agencyName.trim() || "Đơn vị"} kính trình xem xét, phê duyệt nội dung "${cleanSubject}" trên cơ sở đối chiếu ${sourceLabel}:`,
      "1. Sự cần thiết và căn cứ đề xuất:",
      ...bulletLines.slice(0, 3),
      "2. Nội dung xin phê duyệt / quyết định:",
      ...(bulletLines.length > 3
        ? bulletLines.slice(3, 6)
        : [
            "Đề nghị phê duyệt chủ trương, phạm vi và nguồn lực triển khai phù hợp với quy định hiện hành.",
          ]),
      `${agencyName.trim() || "Đơn vị"} kính trình xem xét, quyết định./.`,
    ];
  } else if (docTypeId.includes("ke-hoach") || docTypeId.includes("phuong-an")) {
    suggestedBody = [
      `Nhằm thực hiện hiệu quả nội dung "${cleanSubject}" theo ${sourceLabel}, kế hoạch triển khai được xác định như sau:`,
      "I. MỤC ĐÍCH, YÊU CẦU",
      bulletLines[0] ||
        "1. Quán triệt và thực hiện nghiêm túc các nội dung trọng tâm, bảo đảm tiến độ và chất lượng.",
      "II. NỘI DUNG, NHIỆM VỤ VÀ TIẾN ĐỘ THỰC HIỆN",
      ...bulletLines.slice(1),
      "III. TỔ CHỨC THỰC HIỆN",
      `Giao các bộ phận, cá nhân liên quan căn cứ chức năng, nhiệm vụ được phân công triển khai nghiêm túc và báo cáo kết quả đúng hạn./.`,
    ];
  } else if (docTypeId.includes("thong-bao")) {
    suggestedBody = [
      `Căn cứ ${sourceLabel}, thông báo nội dung về "${cleanSubject}" như sau:`,
      ...bulletLines,
      "Thông báo để các cơ quan, đơn vị, cá nhân liên quan biết và thực hiện./.",
    ];
  } else if (docTypeId.includes("giay-moi")) {
    suggestedBody = [
      `Trân trọng kính mời tham dự nội dung làm việc về "${cleanSubject}" (căn cứ ${sourceLabel}):`,
      "1. Nội dung trọng tâm trao đổi, triển khai:",
      ...bulletLines.slice(0, 4),
      "2. Thời gian, địa điểm và thành phần: Thực hiện theo lịch phân công và thông báo của cơ quan chủ trì.",
      "Rất hân hạnh được đón tiếp./.",
    ];
  } else if (docTypeId.includes("bien-ban")) {
    suggestedBody = [
      `Biên bản ghi nhận nội dung làm việc về "${cleanSubject}" dựa trên ${sourceLabel}:`,
      "1. Các nội dung đã trao đổi, thống nhất:",
      ...bulletLines,
      "2. Kết luận chung: Các bên thống nhất nội dung biên bản và phối hợp triển khai bước tiếp theo./.",
    ];
  } else {
    suggestedBody = [
      `Trên cơ sở ${sourceLabel}, văn bản thể hiện nội dung về "${cleanSubject}" như sau:`,
      ...bulletLines,
      `Đề nghị các cơ quan, đơn vị liên quan căn cứ nội dung trên tổ chức thực hiện nghiêm túc, đúng quy định./.`,
    ];
  }

  return {
    suggestedSubject: cleanSubject,
    suggestedBases: baseCandidates,
    suggestedBody,
  };
}

export default function EditorWorkspace({
  legalUpdates,
  userEmail,
  onOpenAuth,
}: EditorWorkspaceProps) {
  const [systemId, setSystemId] = useState<SystemId>("hanh-chinh");
  const currentSystem = SYSTEMS[systemId];

  const [customTypes, setCustomTypes] = useState<ExtraDocType[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [customPurpose, setCustomPurpose] = useState("");

  const availableDocTypes = useMemo<ExtraDocType[]>(() => {
    const baseList: ExtraDocType[] = currentSystem.docTypes.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      note: d.note || "",
      defaultSubject: d.defaultSubject,
      defaultBases: d.defaultBases || [],
      defaultBody: d.defaultBody || [],
    }));
    const extraList = systemId === "hanh-chinh" ? EXTRA_HANH_CHINH_TYPES : [];
    return [...baseList, ...extraList, ...customTypes];
  }, [currentSystem, systemId, customTypes]);

  const [docTypeId, setDocTypeId] = useState<string>(availableDocTypes[0].id);
  const currentDocType = useMemo<ExtraDocType>(() => {
    return (
      availableDocTypes.find((d) => d.id === docTypeId) || availableDocTypes[0]
    );
  }, [availableDocTypes, docTypeId]);

  // Thông tin cơ quan & thể thức
  const [agencyParent, setAgencyParent] = useState(currentSystem.headerLeftTop);
  const [agencyName, setAgencyName] = useState(currentSystem.headerLeftBottom);
  const [docNumber, setDocNumber] = useState(`125/${currentDocType.code}-VP`);
  const [locationDate, setLocationDate] = useState("Hà Nội, ngày 08 tháng 12 năm 2026");
  const [subject, setSubject] = useState(currentDocType.defaultSubject);
  const [basesText, setBasesText] = useState(
    (currentDocType.defaultBases || []).join(NL)
  );
  const [bodyText, setBodyText] = useState(
    (currentDocType.defaultBody || []).join(PARA_SEP)
  );
  const [signerAuth, setSignerAuth] = useState(`KT. GIÁM ĐỐC${NL}PHÓ GIÁM ĐỐC`);
  const [signerName, setSignerName] = useState("Nguyễn Văn A");
  const [recipients, setRecipients] = useState(
    `- Như trên;${NL}- Lãnh đạo cơ quan (để b/c);${NL}- Lưu: VT, VP.`
  );

  // Mục 3: Tài liệu căn cứ do hệ thống tự động đọc & dựng dự thảo theo loại văn bản (tách biệt Trợ lý AI)
  const [referenceDocs, setReferenceDocs] = useState("");
  const [pdfAttachments, setPdfAttachments] = useState<PdfAttachment[]>([]);
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [docAutoNotice, setDocAutoNotice] = useState<string | null>(null);

  // AI Panel
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);
  const [activeRightTab, setActiveRightTab] = useState<"ai" | "legal" | "check">("ai");

  const applyContextToDraft = (
    nextDocType: ExtraDocType,
    nextSubject: string,
    nextContext: string,
    nextFiles: string[],
    updateBases = false
  ) => {
    const built = buildDraftFromDocTypeAndContext({
      docTypeName: nextDocType.name,
      docTypeId: nextDocType.id,
      subject: nextSubject,
      agencyName,
      contextText: nextContext,
      fileNames: nextFiles,
    });
    setSubject(built.suggestedSubject);
    if (updateBases && built.suggestedBases.length > 0) {
      setBasesText(built.suggestedBases.join(NL));
    }
    setBodyText(built.suggestedBody.join(PARA_SEP));
    setDocAutoNotice(
      `Hệ thống đã tự động tổng hợp cho loại "${nextDocType.name}" từ ${
        nextFiles.length > 0 ? nextFiles.join(", ") : "nội dung căn cứ"
      } (không gọi Trợ lý AI).`
    );
  };

  const handleSwitchSystem = (newSys: SystemId) => {
    setSystemId(newSys);
    const sysCfg = SYSTEMS[newSys];
    const firstDoc = sysCfg.docTypes[0];
    setDocTypeId(firstDoc.id);
    setAgencyParent(sysCfg.headerLeftTop);
    setAgencyName(sysCfg.headerLeftBottom);
    setDocNumber(`125/${firstDoc.code}-VP`);
    setSubject(firstDoc.defaultSubject);
    setBasesText((firstDoc.defaultBases || []).join(NL));
    setBodyText((firstDoc.defaultBody || []).join(PARA_SEP));
    setSignerAuth(newSys === "dang" ? `T/M BAN THƯỜNG VỤ${NL}BÍ THƯ` : "GIÁM ĐỐC");
  };

  const handleSelectDocType = (newDocId: string) => {
    setDocTypeId(newDocId);
    const found = availableDocTypes.find((d) => d.id === newDocId);
    if (found) {
      setDocNumber(`125/${found.code}-VP`);
      if (referenceDocs.trim() || uploadedFileNames.length > 0) {
        applyContextToDraft(found, subject, referenceDocs, uploadedFileNames, false);
      } else {
        setSubject(found.defaultSubject);
        setBasesText((found.defaultBases || []).join(NL));
        setBodyText((found.defaultBody || []).join(PARA_SEP));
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
    const newId = `custom-${Date.now()}`;
    const created: ExtraDocType = {
      id: newId,
      name: cleanName,
      code: cleanCode,
      note: customPurpose.trim() || "Mẫu tự tạo theo mục đích",
      defaultSubject: customPurpose.trim() || `Về việc triển khai ${cleanName.toLowerCase()}`,
      defaultBases: [
        "Căn cứ chức năng, nhiệm vụ và quyền hạn của cơ quan;",
        "Căn cứ yêu cầu thực tế triển khai công việc;",
      ],
      defaultBody: [
        "1. Nội dung triển khai: Trình bày cụ thể mục đích, yêu cầu và phương án thực hiện.",
        "2. Tổ chức thực hiện: Đề nghị các bộ phận, cá nhân liên quan căn cứ chức năng nhiệm vụ phối hợp triển khai nghiêm túc./.",
      ],
    };
    setCustomTypes((prev) => [...prev, created]);
    setDocTypeId(newId);
    setDocNumber(`125/${cleanCode}-VP`);
    if (referenceDocs.trim() || uploadedFileNames.length > 0) {
      applyContextToDraft(
        created,
        created.defaultSubject,
        referenceDocs,
        uploadedFileNames,
        false
      );
    } else {
      setSubject(created.defaultSubject);
      setBasesText((created.defaultBases || []).join(NL));
      setBodyText((created.defaultBody || []).join(PARA_SEP));
    }
    setCustomName("");
    setCustomCode("");
    setCustomPurpose("");
    setShowCustomModal(false);
  };

  const readFileAsBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === "string" ? reader.result : "";
        const commaIndex = result.indexOf(",");
        resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
      };
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });
  };

  const handleUploadReferenceFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const newNames: string[] = [];
    const extractedParts: string[] = [];
    const newPdfs: PdfAttachment[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const isPdf =
        file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

      if (isPdf) {
        if (file.size > MAX_PDF_BYTES) {
          setDocAutoNotice(
            `Tệp "${file.name}" lớn hơn 15MB, nên cắt bớt trang hoặc dán trực tiếp nội dung văn bản vào ô bên dưới.`
          );
          continue;
        }
        try {
          const base64 = await readFileAsBase64(file);
          newPdfs.push({
            name: file.name,
            mimeType: "application/pdf",
            base64,
          });
          newNames.push(`${file.name} (PDF)`);
        } catch {
          setDocAutoNotice(`Không đọc được tệp PDF "${file.name}".`);
        }
        continue;
      }

      newNames.push(file.name);
      try {
        const raw = await file.text();
        const cleaned = raw
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<[^>]+>/g, " ")
          .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u024F\u1E00-\u1EFF]/g, " ")
          .replace(/\s+/g, " ")
          .trim();
        if (cleaned.length > 20) {
          extractedParts.push(`[Tài liệu: ${file.name}]${NL}${cleaned.slice(0, 12000)}`);
        }
      } catch {
        extractedParts.push(`[Tài liệu: ${file.name}]`);
      }
    }

    const mergedNames = [...uploadedFileNames, ...newNames];
    const mergedContext =
      extractedParts.length > 0
        ? [referenceDocs.trim(), ...extractedParts].filter(Boolean).join(PARA_SEP)
        : referenceDocs;

    if (newPdfs.length > 0) {
      setPdfAttachments((prev) => [...prev, ...newPdfs].slice(0, 3));
    }
    setUploadedFileNames(mergedNames);
    if (extractedParts.length > 0) {
      setReferenceDocs(mergedContext);
    }
    applyContextToDraft(currentDocType, subject, mergedContext, mergedNames, false);
    e.target.value = "";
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
          referenceDocs,
          pdfAttachments,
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
      setAiNotice(
        "Không thể kết nối máy chủ AI (có thể dung lượng tệp PDF lớn vượt giới hạn request của Vercel, hãy thử tệp nhẹ hơn hoặc dùng nút Soạn tự động từ tài liệu căn cứ ở mục 3)."
      );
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
        {/* Cột trái: Loại văn bản, Thông tin ban hành & Mục 3 Tài liệu căn cứ */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Loại văn bản ({availableDocTypes.length} mẫu)
              </h3>
              <button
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
                  placeholder="Tên loại (VD: GIẤY XÁC NHẬN, BÁO CÁO NHANH...)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={customCode}
                    onChange={(e) => setCustomCode(e.target.value)}
                    placeholder="Ký hiệu (VD: GXN)"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    value={customPurpose}
                    onChange={(e) => setCustomPurpose(e.target.value)}
                    placeholder="Mục đích sử dụng"
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div className="flex justify-end gap-1.5">
                  <button
                    onClick={() => setShowCustomModal(false)}
                    className="rounded-lg px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-100"
                  >
                    Hủy
                  </button>
                  <button
                    onClick={handleCreateCustomDocType}
                    className="rounded-lg bg-brand-700 px-3 py-1 text-[11px] font-bold text-white hover:bg-brand-800"
                  >
                    Tạo & Áp dụng
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 max-h-[240px] overflow-y-auto pr-0.5">
              {availableDocTypes.map((dt) => (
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

          {/* Mục 2: Thông tin ban hành */}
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

          {/* Mục 3: Tài liệu căn cứ (tách biệt Trợ lý AI, tự dựng theo loại văn bản đang chọn) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-brand-700" />
                <span>3. Tài liệu căn cứ</span>
              </h3>
              <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200 transition">
                <Upload className="h-3 w-3 text-brand-700" />
                <span>Tải tệp</span>
                <input
                  type="file"
                  multiple
                  accept=".pdf,.txt,.md,.html,.csv"
                  onChange={handleUploadReferenceFiles}
                  className="hidden"
                />
              </label>
            </div>

            <p className="text-[11px] text-slate-500 leading-snug">
              Tự động đọc nội dung và dựng khung <strong>{currentDocType.name}</strong> đúng mục đích mà không cần qua Trợ lý AI.
            </p>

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
              placeholder="Dán nội dung kế hoạch, quyết định, báo cáo căn cứ hoặc tải tệp lên để hệ thống tự dựng văn bản..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/60 p-2 text-[11px] focus:border-brand-600 focus:bg-white focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  applyContextToDraft(
                    currentDocType,
                    subject,
                    referenceDocs,
                    uploadedFileNames,
                    true
                  )
                }
                className="flex-1 rounded-xl bg-slate-800 py-2 text-[11px] font-bold text-white hover:bg-slate-900 transition"
              >
                Dựng {currentDocType.name} từ căn cứ
              </button>

              {(referenceDocs.trim() || pdfAttachments.length > 0) && (
                <button
                  type="button"
                  onClick={() => {
                    setReferenceDocs("");
                    setPdfAttachments([]);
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

        {/* Cột giữa: Trang A4 chuẩn thể thức */}
        <div className="xl:col-span-6 flex flex-col items-center overflow-x-auto pb-8">
          <div id="printable-a4" className="a4-sheet border border-slate-200">
            {/* Phần đầu Quốc hiệu / Tiêu ngữ */}
            <div className="grid grid-cols-12 gap-2 text-center mb-5">
              <div className="col-span-5">
                <div className="text-[12pt] uppercase leading-snug">{agencyParent}</div>
                <div className="text-[13pt] font-bold uppercase leading-snug">{agencyName}</div>
                <div className="w-24 border-b border-black mx-auto my-1" />
                <div className="text-[13pt] mt-1">Số: {docNumber}</div>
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
                  <div className="text-[12pt] tracking-widest my-1">* * *</div>
                )}
                <div className="text-[13pt] italic mt-1">{locationDate}</div>
              </div>
            </div>

            {/* Tên loại & Trích yếu */}
            <div className="text-center my-4">
              {currentDocType.id.startsWith("cong-van") ? (
                <div className="text-[13pt] font-bold">{subject}</div>
              ) : (
                <>
                  <div className="text-[14pt] font-bold uppercase">{currentDocType.name}</div>
                  <div className="text-[14pt] font-bold mt-1">{subject}</div>
                  <div className="w-32 border-b border-black mx-auto mt-2" />
                </>
              )}
            </div>

            {/* Căn cứ ban hành (có thể sửa trực tiếp) */}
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

            {/* Nội dung chính văn bản (soạn thảo trực tiếp trên trang A4) */}
            <div className="my-2">
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={16}
                className="w-full resize-y border-0 bg-transparent p-0 text-[14pt] leading-[1.45] text-justify focus:outline-none focus:bg-blue-50/30 rounded"
              />
            </div>

            {/* Nơi nhận & Chữ ký */}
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
        </div>

        {/* Cột phải: Trợ lý AI, Văn bản mới cập nhật, Kiểm tra thể thức */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-bold">
              <button
                onClick={() => setActiveRightTab("ai")}
                className={`py-3 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "ai"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Trợ lý AI</span>
              </button>
              <button
                onClick={() => setActiveRightTab("legal")}
                className={`py-3 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "legal"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Văn bản mới</span>
              </button>
              <button
                onClick={() => setActiveRightTab("check")}
                className={`py-3 flex items-center justify-center gap-1 border-b-2 transition ${
                  activeRightTab === "check"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Thể thức</span>
              </button>
            </div>

            {/* Tab 1: Trợ lý AI biên tập */}
            {activeRightTab === "ai" && (
              <div className="p-4 space-y-3.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Nhập yêu cầu hoặc nội dung tóm tắt, AI sẽ triển khai thành văn bản{" "}
                  <strong>{currentDocType.name}</strong> chuẩn văn phong công vụ.
                </p>

                <textarea
                  rows={4}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Ví dụ: Soạn tờ trình xin phê duyệt kinh phí mua sắm thiết bị chuyển đổi số quý III năm 2026..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:border-brand-600 focus:outline-none"
                />

                <button
                  onClick={() => handleRunAI("generate")}
                  disabled={aiLoading}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-700 py-2.5 text-xs font-bold text-white hover:bg-brand-800 transition disabled:opacity-60"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{aiLoading ? "AI đang soạn thảo..." : "Tạo dự thảo văn bản bằng AI"}</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleRunAI("polish")}
                    disabled={aiLoading}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Wand2 className="h-3.5 w-3.5 text-brand-700" />
                    <span>Chuẩn hóa văn phong</span>
                  </button>

                  <button
                    onClick={() => handleRunAI("bases")}
                    disabled={aiLoading}
                    className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <BookOpenCheck className="h-3.5 w-3.5 text-brand-700" />
                    <span>Gợi ý căn cứ</span>
                  </button>
                </div>

                {aiNotice && (
                  <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-800">
                    {aiNotice}
                  </div>
                )}
              </div>
            )}

            {/* Tab 2: Dữ liệu văn bản mới cập nhật từ web chính thống */}
            {activeRightTab === "legal" && (
              <div className="p-4 space-y-3 max-h-[540px] overflow-y-auto">
                <div className="text-[11px] text-slate-500">
                  Bấm <strong>+ Chèn căn cứ</strong> để đưa thẳng văn bản vào phần căn cứ pháp lý của trang A4:
                </div>

                {legalUpdates.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-3 hover:border-brand-300 transition space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-brand-700">{item.doc_code}</span>
                      <span className="text-[10px] text-slate-400">{item.issued_date}</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-800">{item.title}</div>
                    <p className="text-[11px] text-slate-500 line-clamp-2">{item.summary}</p>
                    <button
                      onClick={() => handleInsertLegalBase(item)}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-red-100 transition"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Chèn căn cứ vào văn bản</span>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 3: Kiểm tra thể thức tự động */}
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
          </div>
        </div>
      </div>
    </div>
  );
}
