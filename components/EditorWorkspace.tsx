"use client";

import React, { useState, useMemo, useEffect } from "react";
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
  ShieldCheck,
  Users,
  SearchCheck,
  ArrowRightCircle,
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

interface UserLogRecord {
  email: string;
  firstSeen: string;
  lastLogin: string;
  loginCount: number;
  docsCreated: number;
  lastAction: string;
}

const NL = String.fromCharCode(10);
const PARA_SEP = NL + NL;
const MAX_PDF_BYTES = 4 * 1024 * 1024;
const STORAGE_LOG_KEY = "vbhc_user_activity_logs_v1";

const ENV_ADMIN_EMAILS = (process.env.NEXT_PUBLIC_ADMIN_EMAILS || "")
  .split(",")
  .map((s) => s.trim().toLowerCase())
  .filter(Boolean);

const STRUCTURED_TEMPLATES_BY_ID: Record<
  string,
  { defaultBases: string[]; defaultBody: string[] }
> = {
  "bao-cao": {
    defaultBases: [
      "Căn cứ Kế hoạch số .../KH-... ngày .../.../2026 của ... về việc ...;",
      "Căn cứ tình hình thực tế triển khai thực hiện nhiệm vụ của cơ quan, đơn vị,",
    ],
    defaultBody: [
      "Thực hiện chỉ đạo của cấp trên về ..., cơ quan/đơn vị báo cáo kết quả thực hiện và phương hướng, nhiệm vụ trọng tâm thời gian tới như sau:",
      "I. CÔNG TÁC LÃNH ĐẠO, CHỈ ĐẠO, TRIỂN KHAI THỰC HIỆN",
      "1. Công tác quán triệt, ban hành văn bản chỉ đạo: Đã ban hành Kế hoạch số .../KH-... ngày .../.../2026 để tổ chức triển khai thực hiện; phân công rõ trách nhiệm từng bộ phận, cá nhân.",
      "2. Công tác kiểm tra, đôn đốc: Tổ chức ... cuộc họp giao ban, kiểm tra tiến độ thực hiện tại các đơn vị trực thuộc.",
      "II. KẾT QUẢ THỰC HIỆN",
      "1. Kết quả các nhiệm vụ trọng tâm: Tổng số nhiệm vụ được giao là ... nhiệm vụ; đã hoàn thành ... nhiệm vụ (đạt ...%), đang triển khai ... nhiệm vụ.",
      "2. Số liệu minh chứng và hiệu quả thực tế: Nêu cụ thể các chỉ tiêu đạt được, mô hình hiệu quả, tỷ lệ giải quyết hồ sơ/công việc (kèm Phụ lục số liệu chi tiết).",
      "III. KHÓ KHĂN, VƯỚNG MẮC, TỒN TẠI, HẠN CHẾ VÀ NGUYÊN NHÂN",
      "1. Khó khăn, vướng mắc: Nêu rõ vướng mắc về cơ chế, kinh phí, hạ tầng kỹ thuật hoặc nguồn nhân lực.",
      "2. Nguyên nhân: Phân tích nguyên nhân khách quan và nguyên nhân chủ quan.",
      "IV. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM THỜI GIAN TỚI",
      "1. Tiếp tục bám sát chỉ tiêu, kế hoạch được giao, khắc phục triệt để các tồn tại, hạn chế.",
      "2. Đẩy mạnh phối hợp giữa các bộ phận chuyên môn, bảo đảm tiến độ và chất lượng công việc.",
      "V. KIẾN NGHỊ, ĐỀ XUẤT",
      "1. Đối với cơ quan cấp trên: Đề nghị quan tâm hướng dẫn chuyên môn, hỗ trợ nguồn lực và tháo gỡ các khó khăn vượt thẩm quyền.",
      "Trên đây là Báo cáo kết quả thực hiện nhiệm vụ; kính trình cấp có thẩm quyền xem xét, chỉ đạo./.",
    ],
  },
  "ke-hoach": {
    defaultBases: [
      "Căn cứ Nghị quyết/Quyết định số ... ngày .../.../2026 của ... về việc ...;",
      "Căn cứ chức năng, nhiệm vụ và tình hình thực tế của cơ quan, đơn vị,",
    ],
    defaultBody: [
      "Cơ quan/đơn vị ban hành Kế hoạch triển khai thực hiện nhiệm vụ công tác năm 2026 với các nội dung cụ thể như sau:",
      "I. MỤC ĐÍCH, YÊU CẦU",
      "1. Mục đích: Cụ thể hóa và tổ chức thực hiện hiệu quả các mục tiêu, chỉ tiêu, nhiệm vụ được giao.",
      "2. Yêu cầu: Triển khai đồng bộ, thiết thực, tiết kiệm; xác định rõ nội dung công việc, thời gian hoàn thành và trách nhiệm của từng đơn vị.",
      "II. NỘI DUNG THỰC HIỆN",
      "1. Nhiệm vụ 1: Công tác tuyên truyền, phổ biến và quán triệt văn bản chỉ đạo.",
      "2. Nhiệm vụ 2: Tổ chức thực hiện các chỉ tiêu chuyên môn trọng tâm (nêu rõ chỉ tiêu định lượng).",
      "3. Nhiệm vụ 3: Kiểm tra, sơ kết, tổng kết đánh giá kết quả thực hiện.",
      "III. THỜI GIAN, ĐỊA ĐIỂM VÀ KINH PHÍ THỰC HIỆN",
      "1. Thời gian thực hiện: Từ tháng .../2026 đến tháng .../2026.",
      "2. Địa điểm thực hiện: Tại trụ sở cơ quan và các đơn vị trực thuộc.",
      "3. Kinh phí thực hiện: Sử dụng từ nguồn ngân sách nhà nước được giao năm 2026 và các nguồn hợp pháp khác theo quy định.",
      "IV. TỔ CHỨC THỰC HIỆN",
      "1. Văn phòng / Bộ phận thường trực: Chủ trì theo dõi, đôn đốc, hướng dẫn và tổng hợp tình hình thực hiện Kế hoạch.",
      "2. Các phòng, ban, đơn vị chuyên môn: Căn cứ chức năng, nhiệm vụ được giao chủ động xây dựng phương án triển khai cụ thể.",
      "V. CHẾ ĐỘ THÔNG TIN, BÁO CÁO",
      "Các đơn vị báo cáo kết quả thực hiện định kỳ trước ngày 20 hằng tháng (hoặc báo cáo đột xuất khi có yêu cầu) về Văn phòng để tổng hợp, báo cáo Lãnh đạo cơ quan./.",
    ],
  },
  "cong-van": {
    defaultBases: [
      "Thực hiện Công văn/Kế hoạch số ... ngày .../.../2026 của ... về việc ...;",
    ],
    defaultBody: [
      "Thực hiện ý kiến chỉ đạo của cấp trên và yêu cầu nhiệm vụ công tác, cơ quan/đơn vị đề nghị các cơ quan, đơn vị phối hợp triển khai một số nội dung sau:",
      "1. Nội dung phối hợp / triển khai: Nêu rõ yêu cầu cụ thể về cung cấp thông tin, số liệu, rà soát hồ sơ hoặc tổ chức thực hiện nhiệm vụ chuyên môn.",
      "2. Thời hạn và hình thức gửi kết quả: Đề nghị các đơn vị gửi văn bản báo cáo kết quả thực hiện về cơ quan (qua Văn phòng) trước ngày ... tháng ... năm 2026 để tổng hợp.",
      "3. Đầu mối liên hệ: Đồng chí ..., số điện thoại: ... để phối hợp trong quá trình thực hiện.",
      "Đề nghị các cơ quan, đơn vị quan tâm phối hợp, tổ chức thực hiện bảo đảm tiến độ, chất lượng./.",
    ],
  },
};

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
      "Căn cứ tình hình thực tế và yêu cầu nhiệm vụ công tác năm 2026,",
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
      "Căn cứ yêu cầu nhiệm vụ phát triển trong giai đoạn mới,",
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
      "Xét đề nghị của Chánh Văn phòng,",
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

function formatDocNumberBySystem(sysId: SystemId, code: string): string {
  if (sysId === "dang") {
    return `798-${code}/TU`;
  }
  return `125/${code}-VP`;
}

export default function EditorWorkspace({
  legalUpdates,
  userEmail,
  onOpenAuth,
}: EditorWorkspaceProps) {
  const [systemId, setSystemId] = useState<SystemId>("hanh-chinh");
  const currentSystem = SYSTEMS[systemId];
  const isPartySystem = systemId === "dang";

  const [customTypes, setCustomTypes] = useState<ExtraDocType[]>([]);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [customPurpose, setCustomPurpose] = useState("");

  const availableDocTypes = useMemo<ExtraDocType[]>(() => {
    const baseList: ExtraDocType[] = currentSystem.docTypes.map((d) => {
      const structured = STRUCTURED_TEMPLATES_BY_ID[d.id];
      return {
        id: d.id,
        name: d.name,
        code: d.code,
        note: d.note || "",
        defaultSubject: d.defaultSubject,
        defaultBases: structured ? structured.defaultBases : d.defaultBases || [],
        defaultBody: structured ? structured.defaultBody : d.defaultBody || [],
      };
    });
    const extraList = systemId === "hanh-chinh" ? EXTRA_HANH_CHINH_TYPES : [];
    return [...baseList, ...extraList, ...customTypes];
  }, [currentSystem, systemId, customTypes]);

  const [docTypeId, setDocTypeId] = useState<string>(availableDocTypes[0].id);
  const currentDocType = useMemo<ExtraDocType>(() => {
    return (
      availableDocTypes.find((d) => d.id === docTypeId) || availableDocTypes[0]
    );
  }, [availableDocTypes, docTypeId]);

  const isPartyOfficialLetter =
    isPartySystem &&
    (currentDocType.id === "cong-van-dang" ||
      currentDocType.name.toUpperCase() === "CÔNG VĂN");

  // Thông tin cơ quan & thể thức
  const [agencyParent, setAgencyParent] = useState(currentSystem.headerLeftTop);
  const [agencyName, setAgencyName] = useState(currentSystem.headerLeftBottom);
  const [docNumber, setDocNumber] = useState(
    formatDocNumberBySystem("hanh-chinh", currentDocType.code)
  );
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

  // Mục 3: Tài liệu căn cứ / Đề cương
  const [referenceDocs, setReferenceDocs] = useState("");
  const [pdfAttachments, setPdfAttachments] = useState<PdfAttachment[]>([]);
  const [uploadedFileNames, setUploadedFileNames] = useState<string[]>([]);
  const [docAutoLoading, setDocAutoLoading] = useState(false);
  const [docAutoNotice, setDocAutoNotice] = useState<string | null>(null);

  // Cột phải: 5 Tabs nghiệp vụ
  const [activeRightTab, setActiveRightTab] = useState<
    "ai" | "audit" | "legal" | "check" | "admin"
  >("ai");

  // AI Panel
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  // Tab Rà soát & Sửa lỗi văn bản đã soạn thảo
  const [auditSourceText, setAuditSourceText] = useState("");
  const [auditPdfAttachments, setAuditPdfAttachments] = useState<PdfAttachment[]>([]);
  const [auditFileName, setAuditFileName] = useState<string | null>(null);
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditReport, setAuditReport] = useState<string | null>(null);
  const [auditFixedParagraphs, setAuditFixedParagraphs] = useState<string[] | null>(null);

  // Khu vực Quản trị & Theo dõi tài khoản (Admin)
  const [userLogs, setUserLogs] = useState<UserLogRecord[]>([]);
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState("");

  const isAdminUser = useMemo(() => {
    if (adminUnlocked) return true;
    if (!userEmail) return false;
    return ENV_ADMIN_EMAILS.includes(userEmail.trim().toLowerCase());
  }, [adminUnlocked, userEmail]);

  const recordUserActivity = (emailToRecord: string | null, actionLabel: string) => {
    if (typeof window === "undefined") return;
    const keyEmail = (emailToRecord || "Khách (chưa đăng nhập)").trim();
    const nowStr = new Date().toLocaleString("vi-VN");
    try {
      const raw = window.localStorage.getItem(STORAGE_LOG_KEY);
      const list: UserLogRecord[] = raw ? JSON.parse(raw) : [];
      const existingIdx = list.findIndex(
        (item) => item.email.toLowerCase() === keyEmail.toLowerCase()
      );
      if (existingIdx >= 0) {
        const cur = list[existingIdx];
        list[existingIdx] = {
          ...cur,
          lastLogin: actionLabel === "Đăng nhập hệ thống" ? nowStr : cur.lastLogin,
          loginCount:
            actionLabel === "Đăng nhập hệ thống" ? cur.loginCount + 1 : cur.loginCount,
          docsCreated:
            actionLabel !== "Đăng nhập hệ thống" ? cur.docsCreated + 1 : cur.docsCreated,
          lastAction: `${actionLabel} (${nowStr})`,
        };
      } else {
        list.unshift({
          email: keyEmail,
          firstSeen: nowStr,
          lastLogin: nowStr,
          loginCount: 1,
          docsCreated: actionLabel !== "Đăng nhập hệ thống" ? 1 : 0,
          lastAction: `${actionLabel} (${nowStr})`,
        });
      }
      window.localStorage.setItem(STORAGE_LOG_KEY, JSON.stringify(list));
      setUserLogs(list);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_LOG_KEY);
      if (raw) {
        setUserLogs(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (userEmail) {
      recordUserActivity(userEmail, "Đăng nhập hệ thống");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userEmail]);

  const generateFromSources = async (
    targetDocType: ExtraDocType,
    nextContext: string,
    nextPdfs: PdfAttachment[],
    nextFileNames: string[]
  ) => {
    if (!nextContext.trim() && nextPdfs.length === 0) {
      setDocAutoNotice(
        "Vui lòng tải tệp hoặc dán nội dung đề cương/tài liệu căn cứ trước khi dựng văn bản."
      );
      return;
    }

    setDocAutoLoading(true);
    setDocAutoNotice(
      nextPdfs.length > 0
        ? `Đang đọc đề cương/tài liệu từ ${nextFileNames.join(", ")} và dựng ${targetDocType.name} đúng bố cục...`
        : `Đang phân tích đề cương/căn cứ để dựng ${targetDocType.name} đúng cấu trúc...`
    );

    try {
      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          systemName: `${currentSystem.name} (${currentSystem.regulation})`,
          docType: targetDocType.name,
          subject,
          prompt:
            aiPrompt.trim() ||
            `Hãy dựng hoàn chỉnh ${targetDocType.name} đúng khung cấu trúc chuẩn của loại văn bản này và bám sát từng mục lớn, mục nhỏ trong đề cương/tài liệu căn cứ cung cấp.`,
          currentContent: "",
          referenceDocs: nextContext,
          pdfAttachments: nextPdfs,
        }),
      });

      const data = await res.json();
      if (data.paragraphs && Array.isArray(data.paragraphs) && data.paragraphs.length > 0) {
        setBodyText(data.paragraphs.join(PARA_SEP));
        recordUserActivity(userEmail, `Dựng ${targetDocType.name} từ căn cứ`);
        setDocAutoNotice(
          data.notice ||
            `Đã dựng ${targetDocType.name} theo đúng cấu trúc đề cương và thể thức.`
        );
      } else {
        setDocAutoNotice(
          data.notice ||
            "Không trích xuất được nội dung từ tệp. Hãy kiểm tra GEMINI_API_KEY trên Vercel hoặc thử tệp PDF dưới 4MB."
        );
      }
    } catch {
      setDocAutoNotice(
        "Lỗi kết nối khi đọc tài liệu (tệp PDF vượt quá 4MB giới hạn của Vercel). Hãy nén nhỏ file PDF hoặc dán text trực tiếp."
      );
    } finally {
      setDocAutoLoading(false);
    }
  };

  const handleSwitchSystem = (newSys: SystemId) => {
    setSystemId(newSys);
    const sysCfg = SYSTEMS[newSys];
    const firstDoc = sysCfg.docTypes[0];
    const structured = STRUCTURED_TEMPLATES_BY_ID[firstDoc.id];
    setDocTypeId(firstDoc.id);
    setAgencyParent(newSys === "dang" ? "" : sysCfg.headerLeftTop);
    setAgencyName(sysCfg.headerLeftBottom);
    setDocNumber(formatDocNumberBySystem(newSys, firstDoc.code));
    setSubject(firstDoc.defaultSubject);
    setBasesText(
      (structured ? structured.defaultBases : firstDoc.defaultBases || []).join(NL)
    );
    setBodyText(
      (structured ? structured.defaultBody : firstDoc.defaultBody || []).join(PARA_SEP)
    );
    if (newSys === "dang") {
      setLocationDate("Đồng Tháp, ngày 19 tháng 11 năm 2026");
      setSignerAuth(`T/M BAN THƯỜNG VỤ${NL}PHÓ BÍ THƯ`);
      setRecipients(`- Như trên;${NL}- Lưu Văn phòng Tỉnh ủy + (PTH).`);
    } else {
      setLocationDate("Hà Nội, ngày 08 tháng 12 năm 2026");
      setSignerAuth(`KT. GIÁM ĐỐC${NL}PHÓ GIÁM ĐỐC`);
      setRecipients(`- Như trên;${NL}- Lãnh đạo cơ quan (để b/c);${NL}- Lưu: VT, VP.`);
    }
  };

  const handleSelectDocType = (newDocId: string) => {
    setDocTypeId(newDocId);
    const found = availableDocTypes.find((d) => d.id === newDocId);
    if (found) {
      setDocNumber(formatDocNumberBySystem(systemId, found.code));
      setSubject(found.defaultSubject);
      setBasesText((found.defaultBases || []).join(NL));
      if (referenceDocs.trim() || pdfAttachments.length > 0) {
        generateFromSources(found, referenceDocs, pdfAttachments, uploadedFileNames);
      } else {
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
        "Căn cứ yêu cầu thực tế triển khai công việc,",
      ],
      defaultBody: [
        "1. Nội dung triển khai: Trình bày cụ thể mục đích, yêu cầu và phương án thực hiện.",
        "2. Tổ chức thực hiện: Đề nghị các bộ phận, cá nhân liên quan căn cứ chức năng nhiệm vụ phối hợp triển khai nghiêm túc./.",
      ],
    };
    setCustomTypes((prev) => [...prev, created]);
    setDocTypeId(newId);
    setDocNumber(formatDocNumberBySystem(systemId, cleanCode));
    setSubject(created.defaultSubject);
    setBasesText((created.defaultBases || []).join(NL));
    if (referenceDocs.trim() || pdfAttachments.length > 0) {
      generateFromSources(created, referenceDocs, pdfAttachments, uploadedFileNames);
    } else {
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
            `Tệp "${file.name}" (${(file.size / 1024 / 1024).toFixed(
              1
            )}MB) vượt quá 4MB giới hạn của Vercel. Hãy tách bớt trang PDF xuống dưới 4MB rồi tải lại.`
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
          .replace(/\s+/g, " ")
          .trim();
        if (cleaned.length > 20) {
          extractedParts.push(`[Tài liệu: ${file.name}]${NL}${cleaned.slice(0, 15000)}`);
        }
      } catch {
        extractedParts.push(`[Tài liệu: ${file.name}]`);
      }
    }

    const mergedNames = [...uploadedFileNames, ...newNames];
    const mergedPdfs = [...pdfAttachments, ...newPdfs].slice(0, 3);
    const mergedContext =
      extractedParts.length > 0
        ? [referenceDocs.trim(), ...extractedParts].filter(Boolean).join(PARA_SEP)
        : referenceDocs;

    setPdfAttachments(mergedPdfs);
    setUploadedFileNames(mergedNames);
    if (extractedParts.length > 0) {
      setReferenceDocs(mergedContext);
    }

    e.target.value = "";

    if (mergedPdfs.length > 0 || mergedContext.trim()) {
      await generateFromSources(currentDocType, mergedContext, mergedPdfs, mergedNames);
    }
  };

  const handleUploadAuditFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuditFileName(file.name);
    setAuditReport(null);
    setAuditFixedParagraphs(null);

    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

    if (isPdf) {
      if (file.size > MAX_PDF_BYTES) {
        setAuditReport(
          `Tệp "${file.name}" vượt quá 4MB. Hãy nén nhỏ file PDF dưới 4MB hoặc copy dán nội dung vào ô bên dưới để kiểm tra.`
        );
        e.target.value = "";
        return;
      }
      const base64 = await readFileAsBase64(file);
      setAuditPdfAttachments([
        { name: file.name, mimeType: "application/pdf", base64 },
      ]);
      setAuditSourceText("");
    } else {
      setAuditPdfAttachments([]);
      try {
        const raw = await file.text();
        const cleaned = raw
          .replace(/<style[\s\S]*?<\/style>/gi, " ")
          .replace(/<script[\s\S]*?<\/script>/gi, " ")
          .replace(/<[^>]+>/g, NL)
          .replace(/\n{3,}/g, PARA_SEP)
          .trim();
        setAuditSourceText(cleaned);
      } catch {
        setAuditReport(
          "Không đọc được định dạng tệp này. Hãy lưu sang .txt/.pdf hoặc dán trực tiếp văn bản."
        );
      }
    }
    e.target.value = "";
  };

  const handleRunAudit = async (useCurrentCanvas = false) => {
    const contentToInspect = useCurrentCanvas
      ? `Căn cứ:\n${basesText}\n\nNội dung:\n${bodyText}`
      : auditSourceText;

    if (!contentToInspect.trim() && auditPdfAttachments.length === 0) {
      setAuditReport("Vui lòng tải tệp văn bản lên hoặc dán nội dung cần kiểm tra lỗi.");
      return;
    }

    setAuditLoading(true);
    setAuditReport(null);
    setAuditFixedParagraphs(null);

    try {
      const res = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "audit",
          systemName: `${currentSystem.name} (${currentSystem.regulation})`,
          docType: currentDocType.name,
          subject,
          currentContent: contentToInspect,
          pdfAttachments: useCurrentCanvas ? [] : auditPdfAttachments,
        }),
      });
      const data = await res.json();
      if (data.auditReport) {
        setAuditReport(data.auditReport);
      } else if (data.notice) {
        setAuditReport(data.notice);
      }
      if (data.paragraphs && Array.isArray(data.paragraphs)) {
        setAuditFixedParagraphs(data.paragraphs);
      }
      recordUserActivity(userEmail, `Rà soát lỗi ${currentDocType.name}`);
    } catch {
      setAuditReport("Không thể kết nối máy chủ rà soát văn bản. Vui lòng thử lại.");
    } finally {
      setAuditLoading(false);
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
        recordUserActivity(userEmail, `AI biên tập ${currentDocType.name}`);
      }
      if (data.notice) {
        setAiNotice(data.notice);
      }
    } catch {
      setAiNotice(
        "Không thể kết nối máy chủ AI (tệp PDF có thể vượt quá 4MB). Hãy thử file nhẹ hơn hoặc dán nội dung text."
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleInsertLegalBase = (item: LegalUpdateItem) => {
    const newLine = `Căn cứ ${item.doc_type} số ${item.doc_code} ngày ${item.issued_date} của ${item.issuing_body} ${item.title.toLowerCase()};`;
    setBasesText((prev) => (prev.trim() ? `${prev.trim()}${NL}${newLine}` : newLine));
  };

  // Kiểm tra thể thức tự động phân biệt Văn bản Đảng và Văn bản Hành chính
  const complianceChecks = useMemo(() => {
    const issues: Array<{ ok: boolean; text: string }> = [];
    issues.push({
      ok: Boolean(agencyName.trim()),
      text: "Tên cơ quan/cấp ủy ban hành đã được khai báo đầy đủ.",
    });

    if (isPartySystem) {
      issues.push({
        ok: Boolean(docNumber.trim() && docNumber.includes("-") && docNumber.includes("/")),
        text: `Số và ký hiệu văn bản Đảng (${docNumber || "trống"}) đúng cấu trúc Số X-Ký hiệu/Cơ quan (không dấu hai chấm).`,
      });
      issues.push({
        ok: !recipients.includes("Lưu:"),
        text: "Mục Nơi nhận văn bản Đảng ghi 'Lưu ...' không dùng dấu hai chấm (:).",
      });
      issues.push({
        ok: !signerAuth.includes("TM."),
        text: "Thẩm quyền ký văn bản Đảng dùng 'T/M' (dấu gạch chéo) thay vì 'TM.'.",
      });
    } else {
      issues.push({
        ok: Boolean(docNumber.trim() && docNumber.includes("/")),
        text: `Số và ký hiệu văn bản (${docNumber || "trống"}) đúng định dạng có dấu gạch chéo (/).`,
      });
      issues.push({
        ok: recipients.includes("Lưu:"),
        text: "Mục Nơi nhận có thành phần lưu văn thư/đơn vị soạn thảo (Lưu: VT...).",
      });
    }

    issues.push({
      ok: Boolean(subject.trim().length >= 10),
      text: "Trích yếu nội dung văn bản rõ ràng, đầy đủ ý.",
    });
    return issues;
  }, [agencyName, docNumber, subject, recipients, signerAuth, isPartySystem]);

  // Xuất file Word (.doc) chuẩn khổ A4 (21cm x 29.7cm), lề 2 - 2 - 3 - 2 cm, phân biệt chuẩn Văn bản Đảng & Hành chính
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

    const headerTableHtml = isPartySystem
      ? `
        <table>
          <tr>
            <td style="width: 44%; text-align: center;">
              ${
                agencyParent.trim()
                  ? `<div style="font-size: 12pt; text-transform: uppercase;">${agencyParent.toUpperCase()}</div>`
                  : ""
              }
              <div style="font-size: 13pt; font-weight: bold;">${agencyName.toUpperCase()}</div>
              <div style="font-size: 13pt; font-weight: bold; margin-top: 2pt;">*</div>
              <div style="font-size: 13pt; margin-top: 2pt;">Số ${docNumber.replace(/^Số\s*:?\s*/i, "")}</div>
              ${
                isPartyOfficialLetter
                  ? `<div style="font-size: 12pt; font-style: italic; margin-top: 4pt; text-align: center;">${subject}</div>`
                  : ""
              }
            </td>
            <td style="width: 56%; text-align: center;">
              <div style="font-size: 13pt; font-weight: bold;">ĐẢNG CỘNG SẢN VIỆT NAM</div>
              <div style="font-size: 13pt; font-style: italic; margin-top: 6pt;">${locationDate}</div>
            </td>
          </tr>
        </table>
      `
      : `
        <table>
          <tr>
            <td style="width: 42%; text-align: center;">
              <div style="font-size: 12pt;">${agencyParent.toUpperCase()}</div>
              <div style="font-size: 13pt; font-weight: bold;">${agencyName.toUpperCase()}</div>
              <div style="font-size: 12pt;">________</div>
              <div style="font-size: 13pt; margin-top: 6pt;">Số: ${docNumber.replace(/^Số\s*:?\s*/i, "")}</div>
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
      `;

    const titleSectionHtml = isPartyOfficialLetter
      ? ""
      : currentDocType.id.startsWith("cong-van")
      ? `<div style="text-align: center; margin-top: 14pt; margin-bottom: 10pt;">
           <div style="font-size: 13pt; font-weight: bold;">${subject}</div>
         </div>`
      : `<div style="text-align: center; margin-top: 16pt; margin-bottom: 12pt;">
           <div style="font-size: 14pt; font-weight: bold;">${currentDocType.name}</div>
           <div style="font-size: 14pt; font-weight: bold; margin-top: 4pt;">${subject}</div>
         </div>`;

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${currentDocType.name}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page WordSection1 {
          size: 21.0cm 29.7cm;
          mso-page-orientation: portrait;
          margin: 2.0cm 2.0cm 2.0cm 3.0cm;
          mso-header-margin: 1.0cm;
          mso-footer-margin: 1.0cm;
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
        </div>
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
    recordUserActivity(userEmail, `Tải file Word (${currentDocType.name})`);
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
            <span>Tải file Word A4 (.doc)</span>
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

      {/* Bố cục 3 cột */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Cột trái */}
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
                  Đăng nhập lưu
                </button>
              )}
            </div>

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
                  {isPartySystem ? "Số & Ký hiệu (VD: 798-CV/TU)" : "Số & Ký hiệu"}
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
                {isPartyOfficialLetter
                  ? "Trích yếu công văn (chữ thường dưới Số)"
                  : "Trích yếu nội dung"}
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

          {/* Mục 3: Tài liệu căn cứ / Đề cương */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-brand-700" />
                <span>3. Đề cương & Căn cứ</span>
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
              Tải tệp PDF (tối đa 4MB) hoặc dán đề cương/kế hoạch căn cứ để hệ thống dựng đúng khung{" "}
              <strong>{currentDocType.name}</strong>.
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
              placeholder="Dán đề cương báo cáo, kế hoạch căn cứ hoặc tải tệp PDF lên..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50/60 p-2 text-[11px] focus:border-brand-600 focus:bg-white focus:outline-none"
            />

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                disabled={docAutoLoading}
                onClick={() =>
                  generateFromSources(
                    currentDocType,
                    referenceDocs,
                    pdfAttachments,
                    uploadedFileNames
                  )
                }
                className="flex-1 rounded-xl bg-slate-800 py-2 text-[11px] font-bold text-white hover:bg-slate-900 transition disabled:opacity-60"
              >
                {docAutoLoading
                  ? "Đang dựng theo đề cương..."
                  : `Dựng ${currentDocType.name} từ căn cứ`}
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

        {/* Cột giữa: Trang A4 chuẩn thể thức (Phân biệt chuẩn Văn bản Đảng & Hành chính) */}
        <div className="xl:col-span-6 flex flex-col items-center overflow-x-auto pb-8">
          <div className="text-[11px] text-slate-500 mb-2">
            Khổ giấy chuẩn A4 (210 × 297 mm) • Lề chuẩn: Trên 2cm – Dưới 2cm – Trái 3cm – Phải 2cm
          </div>
          <div id="printable-a4" className="a4-sheet border border-slate-200">
            {isPartySystem ? (
              /* Quốc hiệu & tiêu đề chuẩn Văn bản Đảng (Hướng dẫn 36-HD/VPTW) */
              <div className="grid grid-cols-12 gap-2 text-center mb-5">
                <div className="col-span-5">
                  {agencyParent.trim() && (
                    <div className="text-[12pt] uppercase leading-snug">{agencyParent}</div>
                  )}
                  <div className="text-[13pt] font-bold uppercase leading-snug">
                    {agencyName}
                  </div>
                  <div className="text-[13pt] font-bold leading-none mt-1">*</div>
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
                  <div className="text-[13pt] italic mt-2">{locationDate}</div>
                </div>
              </div>
            ) : (
              /* Quốc hiệu & tiêu đề chuẩn Văn bản Hành chính (Nghị định 30/2020/NĐ-CP) */
              <div className="grid grid-cols-12 gap-2 text-center mb-5">
                <div className="col-span-5">
                  <div className="text-[12pt] uppercase leading-snug">{agencyParent}</div>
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
                    <div className="text-[12pt] tracking-widest my-1">* * *</div>
                  )}
                  <div className="text-[13pt] italic mt-1">{locationDate}</div>
                </div>
              </div>
            )}

            {/* Tên loại & trích yếu (Công văn Đảng đã hiển thị trích yếu ở cột trái) */}
            {!isPartyOfficialLetter && (
              <div className="text-center my-4">
                {currentDocType.id.startsWith("cong-van") ? (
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
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={18}
                className="w-full resize-y border-0 bg-transparent p-0 text-[14pt] leading-[1.45] text-justify focus:outline-none focus:bg-blue-50/30 rounded"
              />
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
        </div>

        {/* Cột phải: 5 Tabs nghiệp vụ */}
        <div className="xl:col-span-3 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-5 border-b border-slate-200 bg-slate-50 text-[11px] font-bold">
              <button
                onClick={() => setActiveRightTab("ai")}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 border-b-2 transition ${
                  activeRightTab === "ai"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Soạn AI</span>
              </button>
              <button
                onClick={() => setActiveRightTab("audit")}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 border-b-2 transition ${
                  activeRightTab === "audit"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <SearchCheck className="h-3.5 w-3.5" />
                <span>Sửa lỗi</span>
              </button>
              <button
                onClick={() => setActiveRightTab("legal")}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 border-b-2 transition ${
                  activeRightTab === "legal"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>VB mới</span>
              </button>
              <button
                onClick={() => setActiveRightTab("check")}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 border-b-2 transition ${
                  activeRightTab === "check"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <FileCheck2 className="h-3.5 w-3.5" />
                <span>Thể thức</span>
              </button>
              <button
                onClick={() => setActiveRightTab("admin")}
                className={`py-2.5 flex flex-col items-center justify-center gap-0.5 border-b-2 transition ${
                  activeRightTab === "admin"
                    ? "border-brand-700 text-brand-700 bg-white"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Quản trị</span>
              </button>
            </div>

            {activeRightTab === "ai" && (
              <div className="p-4 space-y-3.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tự động áp dụng khung chuẩn của <strong>{currentDocType.name}</strong> ({currentSystem.name}) kết hợp tài liệu ở Mục 3.
                </p>

                <textarea
                  rows={4}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="Nhập yêu cầu cụ thể (VD: Đôn đốc tiến độ giải ngân vốn đầu tư công và kinh phí chuyển đổi số theo nguyên tắc 6 rõ)..."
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

            {activeRightTab === "audit" && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    Rà soát & Sửa lỗi văn bản
                  </span>
                  <label className="cursor-pointer inline-flex items-center gap-1 rounded-lg bg-red-50 border border-brand-200 px-2.5 py-1 text-[11px] font-bold text-brand-700 hover:bg-red-100 transition">
                    <Upload className="h-3 w-3" />
                    <span>Up tệp đã soạn</span>
                    <input
                      type="file"
                      accept=".pdf,.txt,.md,.html,.doc"
                      onChange={handleUploadAuditFile}
                      className="hidden"
                    />
                  </label>
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tải tệp văn bản đã soạn thảo lên (hoặc dán vào ô dưới) để hệ thống tự phát hiện lỗi{" "}
                  <strong>bố cục, thể thức, văn phong</strong> và chỉnh sửa lại hoàn chỉnh.
                </p>

                {auditFileName && (
                  <div className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700">
                    Tệp đang kiểm tra: {auditFileName}
                  </div>
                )}

                <textarea
                  rows={4}
                  value={auditSourceText}
                  onChange={(e) => setAuditSourceText(e.target.value)}
                  placeholder="Dán nội dung văn bản đã soạn thảo cần kiểm tra lỗi bố cục, thể thức và văn phong..."
                  className="w-full rounded-xl border border-slate-300 p-2.5 text-xs focus:border-brand-600 focus:outline-none"
                />

                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => handleRunAudit(false)}
                    disabled={auditLoading}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-brand-700 py-2 text-xs font-bold text-white hover:bg-brand-800 transition disabled:opacity-60"
                  >
                    <SearchCheck className="h-3.5 w-3.5" />
                    <span>
                      {auditLoading
                        ? "Đang rà soát lỗi..."
                        : "Kiểm tra & Sửa lỗi văn bản tải lên"}
                    </span>
                  </button>

                  <button
                    onClick={() => handleRunAudit(true)}
                    disabled={auditLoading}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <span>Rà soát trực tiếp văn bản đang mở trên trang A4</span>
                  </button>
                </div>

                {auditReport && (
                  <div className="rounded-xl bg-amber-50/90 border border-amber-200 p-3 text-[11px] text-slate-800 whitespace-pre-line max-h-[220px] overflow-y-auto leading-relaxed">
                    {auditReport}
                  </div>
                )}

                {auditFixedParagraphs && auditFixedParagraphs.length > 0 && (
                  <button
                    onClick={() => {
                      setBodyText(auditFixedParagraphs.join(PARA_SEP));
                    }}
                    className="w-full flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    <ArrowRightCircle className="h-4 w-4" />
                    <span>Áp dụng bản đã sửa lỗi lên trang A4</span>
                  </button>
                )}
              </div>
            )}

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

            {activeRightTab === "admin" && (
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-brand-700" />
                    <span>Quản trị & Theo dõi tài khoản</span>
                  </span>
                </div>

                {!isAdminUser ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      Khu vực dành riêng cho Quản trị viên trang web (đăng nhập bằng email cấu hình trong{" "}
                      <code>NEXT_PUBLIC_ADMIN_EMAILS</code> hoặc nhập mã PIN quản trị riêng).
                    </p>
                    <input
                      type="password"
                      value={adminPinInput}
                      onChange={(e) => setAdminPinInput(e.target.value)}
                      placeholder="Nhập mã PIN quản trị"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      onClick={() => {
                        if (adminPinInput.trim() === "572026") {
                          setAdminUnlocked(true);
                        } else {
                          alert("Mã PIN quản trị chưa chính xác.");
                        }
                      }}
                      className="w-full rounded-xl bg-slate-800 py-2 text-xs font-bold text-white hover:bg-slate-900 transition"
                    >
                      Mở bảng điều khiển Admin
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="rounded-xl bg-red-50 border border-brand-200 p-2.5">
                        <div className="text-[10px] text-slate-500">Tổng tài khoản / phiên</div>
                        <div className="text-base font-bold text-brand-800">
                          {userLogs.length}
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5">
                        <div className="text-[10px] text-slate-500">Tổng lượt tạo VB</div>
                        <div className="text-base font-bold text-emerald-800">
                          {userLogs.reduce((sum, u) => sum + u.docsCreated, 0)}
                        </div>
                      </div>
                    </div>

                    <div className="text-[11px] font-semibold text-slate-700">
                      Danh sách tài khoản hoạt động:
                    </div>

                    <div className="space-y-2 max-h-[300px] overflow-y-auto">
                      {userLogs.length === 0 ? (
                        <div className="text-[11px] text-slate-400 italic">
                          Chưa có dữ liệu đăng nhập được ghi nhận.
                        </div>
                      ) : (
                        userLogs.map((u, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-slate-200 p-2.5 text-[11px] space-y-1"
                          >
                            <div className="font-bold text-slate-800 truncate">{u.email}</div>
                            <div className="text-slate-500">
                              Đăng nhập: <strong>{u.loginCount}</strong> lần • Tạo VB:{" "}
                              <strong>{u.docsCreated}</strong>
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Gần nhất: {u.lastAction}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
