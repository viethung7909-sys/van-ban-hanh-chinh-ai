export type SystemId = "hanh-chinh" | "dang";

export interface DocTemplateItem {
  id: string;
  name: string;
  code: string;
  note?: string;
  defaultSubject: string;
  defaultBases?: string[];
  defaultBody?: string[];
}

export interface SystemConfig {
  id: SystemId;
  name: string;
  regulation: string;
  headerLeftTop: string;
  headerLeftBottom: string;
  headerRightTop: string;
  headerRightBottom: string;
  docTypes: DocTemplateItem[];
}

export const SYSTEMS: Record<SystemId, SystemConfig> = {
  "hanh-chinh": {
    id: "hanh-chinh",
    name: "Văn bản Hành chính",
    regulation: "Nghị định 30/2020/NĐ-CP",
    headerLeftTop: "TỈNH / BỘ CHỦ QUẢN",
    headerLeftBottom: "TÊN CƠ QUAN BAN HÀNH",
    headerRightTop: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    headerRightBottom: "Độc lập - Tự do - Hạnh phúc",
    docTypes: [
      {
        id: "bc-hc",
        name: "BÁO CÁO",
        code: "BC",
        note: "Đánh giá / sơ kết / tổng kết",
        defaultSubject: "Báo cáo kết quả thực hiện nhiệm vụ",
        defaultBases: [
          "Căn cứ chức năng, nhiệm vụ và văn bản chỉ đạo của cấp trên;",
        ],
        defaultBody: [
          "I. CÔNG TÁC TRIỂN KHAI THỰC HIỆN",
          "- [...]",
          "II. KẾT QUẢ THỰC HIỆN",
          "- [...]",
          "III. NHẬN XÉT, ĐÁNH GIÁ",
          "- [...]",
          "IV. KIẾN NGHỊ, ĐỀ XUẤT",
          "- [...]./.",
        ],
      },
      {
        id: "kh-hc",
        name: "KẾ HOẠCH",
        code: "KH",
        note: "Tổ chức triển khai nhiệm vụ",
        defaultSubject: "Kế hoạch triển khai thực hiện nhiệm vụ",
        defaultBases: ["Căn cứ văn bản giao nhiệm vụ của cấp có thẩm quyền;"],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "- [...]",
          "II. NỘI DUNG THỰC HIỆN",
          "- [...]",
          "III. THỜI GIAN THỰC HIỆN",
          "- [...]",
          "IV. TỔ CHỨC THỰC HIỆN",
          "- [...]",
          "V. CHẾ ĐỘ THÔNG TIN, BÁO CÁO",
          "- [...]./.",
        ],
      },
      {
        id: "cv-hc",
        name: "CÔNG VĂN",
        code: "CV",
        note: "Trao đổi / đôn đốc / phối hợp",
        defaultSubject: "V/v phối hợp triển khai thực hiện nhiệm vụ",
        defaultBases: [],
        defaultBody: [
          "Kính gửi: [...]",
          "Căn cứ [...], cơ quan đề nghị [...]./.",
        ],
      },
      {
        id: "ttr-hc",
        name: "TỜ TRÌNH",
        code: "TTr",
        note: "Đề xuất phê duyệt / chủ trương",
        defaultSubject: "Tờ trình về việc phê duyệt chủ trương, phương án",
        defaultBases: ["Căn cứ quy định hiện hành và yêu cầu thực tiễn;"],
        defaultBody: [
          "I. SỰ CẦN THIẾT",
          "- [...]",
          "II. NỘI DUNG ĐỀ XUẤT",
          "- [...]",
          "III. KIẾN NGHỊ",
          "- [...]./.",
        ],
      },
      {
        id: "qd-hc",
        name: "QUYẾT ĐỊNH",
        code: "QĐ",
        note: "Ban hành / phê duyệt / kiện toàn",
        defaultSubject: "Về việc ban hành quy chế / kiện toàn tổ chức",
        defaultBases: ["Căn cứ thẩm quyền và quy định pháp luật hiện hành;"],
        defaultBody: [
          "Điều 1. [...]",
          "Điều 2. [...]",
          "Điều 3. Quyết định này có hiệu lực kể từ ngày ký./.",
        ],
      },
      {
        id: "tb-hc",
        name: "THÔNG BÁO",
        code: "TB",
        note: "Thông báo kết luận / lịch / chủ trương",
        defaultSubject: "Thông báo kết luận / lịch làm việc",
        defaultBases: [],
        defaultBody: ["I. NỘI DUNG THÔNG BÁO", "- [...]./."],
      },
    ],
  },
  dang: {
    id: "dang",
    name: "Văn bản của Đảng",
    regulation: "Quy định 399-QĐ/TW & HD 36-HD/VPTW",
    headerLeftTop: "",
    headerLeftBottom: "TÊN CẤP ỦY / CƠ QUAN ĐẢNG",
    headerRightTop: "ĐẢNG CỘNG SẢN VIỆT NAM",
    headerRightBottom: "",
    docTypes: [
      {
        id: "cong-van-dang",
        name: "CÔNG VĂN",
        code: "CV",
        note: "Công văn của cấp ủy / cơ quan Đảng",
        defaultSubject: "về việc triển khai thực hiện nhiệm vụ",
        defaultBases: [],
        defaultBody: [
          "Kính gửi: [...]",
          "Thực hiện [...], cấp ủy đề nghị [...]./.",
        ],
      },
      {
        id: "bc-dang",
        name: "BÁO CÁO",
        code: "BC",
        note: "Báo cáo công tác Đảng",
        defaultSubject: "Báo cáo kết quả lãnh đạo, chỉ đạo thực hiện nhiệm vụ",
        defaultBases: ["Căn cứ nghị quyết, chỉ thị của cấp ủy cấp trên;"],
        defaultBody: [
          "I. CÔNG TÁC TRIỂN KHAI",
          "- [...]",
          "II. KẾT QUẢ THỰC HIỆN",
          "- [...]",
          "III. NHẬN XÉT, ĐÁNH GIÁ",
          "- [...]",
          "IV. KIẾN NGHỊ, ĐỀ XUẤT",
          "- [...]./.",
        ],
      },
      {
        id: "kh-dang",
        name: "KẾ HOẠCH",
        code: "KH",
        note: "Kế hoạch quán triệt / thực hiện",
        defaultSubject: "Kế hoạch quán triệt và triển khai thực hiện",
        defaultBases: ["Căn cứ chỉ thị, kế hoạch của cấp ủy cấp trên;"],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "- [...]",
          "II. NỘI DUNG THỰC HIỆN",
          "- [...]",
          "III. TỔ CHỨC THỰC HIỆN",
          "- [...]./.",
        ],
      },
    ],
  },
};
