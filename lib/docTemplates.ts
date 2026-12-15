export type SystemId = "hanh-chinh" | "dang" | "quan-doi";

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
        id: "bao-cao",
        name: "BÁO CÁO",
        code: "BC",
        note: "Báo cáo sơ kết, tổng kết, chuyên đề",
        defaultSubject: "Báo cáo về việc triển khai nhiệm vụ công tác",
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
          "2. Số liệu minh chứng và hiệu quả thực tế: Nêu cụ thể các chỉ tiêu đạt được, mô hình hiệu quả, tỷ lệ giải quyết hồ sơ/công việc.",
          "III. KHÓ KHĂN, VƯỚNG MẮC, TỒN TẠI, HẠN CHẾ VÀ NGUYÊN NHÂN",
          "1. Khó khăn, vướng mắc: Nêu rõ vướng mắc về cơ chế, kinh phí, hạ tầng kỹ thuật hoặc nguồn nhân lực.",
          "2. Nguyên nhân: Phân tích nguyên nhân khách quan và nguyên nhân chủ quan.",
          "IV. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM VÀ KIẾN NGHỊ, ĐỀ XUẤT",
          "1. Tiếp tục bám sát chỉ tiêu, kế hoạch được giao, khắc phục triệt để các tồn tại, hạn chế.",
          "2. Đề nghị cơ quan cấp trên quan tâm hướng dẫn chuyên môn, hỗ trợ nguồn lực và tháo gỡ các khó khăn vượt thẩm quyền./.",
        ],
      },
      {
        id: "ke-hoach",
        name: "KẾ HOẠCH",
        code: "KH",
        note: "Kế hoạch triển khai nhiệm vụ, chương trình",
        defaultSubject: "Kế hoạch triển khai thực hiện nhiệm vụ công tác năm 2026",
        defaultBases: [
          "Căn cứ Nghị quyết/Quyết định số ... ngày .../.../2026 của ... về việc ...;",
          "Căn cứ chức năng, nhiệm vụ và tình hình thực tế của cơ quan, đơn vị,",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "1. Mục đích: Cụ thể hóa và tổ chức thực hiện hiệu quả các mục tiêu, chỉ tiêu, nhiệm vụ được giao.",
          "2. Yêu cầu: Triển khai đồng bộ, thiết thực, tiết kiệm; xác định rõ nội dung công việc, thời gian hoàn thành và trách nhiệm của từng đơn vị.",
          "II. NỘI DUNG, THỜI GIAN VÀ KINH PHÍ THỰC HIỆN",
          "1. Nội dung thực hiện: Tổ chức tuyên truyền, quán triệt; triển khai các chỉ tiêu chuyên môn; kiểm tra, sơ kết, tổng kết.",
          "2. Thời gian và kinh phí: Thực hiện theo lộ trình năm 2026 từ nguồn kinh phí được giao theo quy định.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Phân công đơn vị chủ trì, đơn vị phối hợp và chế độ thông tin, báo cáo định kỳ./.",
        ],
      },
      {
        id: "cong-van",
        name: "CÔNG VĂN",
        code: "CV",
        note: "Trao đổi, hướng dẫn, đôn đốc, đề nghị",
        defaultSubject: "Về việc phối hợp triển khai thực hiện nhiệm vụ công tác",
        defaultBases: [
          "Thực hiện Công văn/Kế hoạch số ... ngày .../.../2026 của ... về việc ...;",
        ],
        defaultBody: [
          "Thực hiện chỉ đạo của cấp trên và yêu cầu nhiệm vụ công tác, cơ quan/đơn vị đề nghị các cơ quan, đơn vị phối hợp triển khai một số nội dung sau:",
          "1. Nội dung phối hợp / triển khai: Nêu rõ yêu cầu về cung cấp thông tin, số liệu hoặc tổ chức thực hiện nhiệm vụ.",
          "2. Thời hạn gửi kết quả: Đề nghị gửi báo cáo kết quả thực hiện về cơ quan trước ngày ... tháng ... năm 2026.",
          "Đề nghị các cơ quan, đơn vị quan tâm phối hợp, tổ chức thực hiện bảo đảm tiến độ, chất lượng./.",
        ],
      },
    ],
  },
  dang: {
    id: "dang",
    name: "Văn bản của Đảng",
    regulation: "Quy định 399-QĐ/TW & HD 36-HD/VPTW",
    headerLeftTop: "",
    headerLeftBottom: "TỈNH ỦY ĐỒNG THÁP",
    headerRightTop: "ĐẢNG CỘNG SẢN VIỆT NAM",
    headerRightBottom: "",
    docTypes: [
      {
        id: "cong-van-dang",
        name: "CÔNG VĂN",
        code: "CV",
        note: "Trao đổi, đôn đốc, chỉ đạo thực hiện nhiệm vụ",
        defaultSubject:
          "về việc đẩy nhanh tiến độ triển khai thực hiện nhiệm vụ trọng tâm",
        defaultBases: [],
        defaultBody: [
          "Kính gửi: - Các cơ quan chuyên trách tham mưu, giúp việc Tỉnh ủy;\n- Đảng ủy Ủy ban nhân dân tỉnh;\n- Các đảng ủy trực thuộc Tỉnh ủy.",
          "Thực hiện chỉ đạo của Ban Thường vụ Tỉnh ủy tại Công văn số .../CV-TU, ngày .../.../2026 về việc ..., đến nay công tác triển khai thực hiện đã đạt được những kết quả bước đầu tích cực; tuy nhiên, một số địa phương, đơn vị tiến độ còn chậm so với yêu cầu đề ra.",
          "Ban Thường vụ Tỉnh ủy yêu cầu các cấp ủy, cơ quan, đơn vị tập trung lãnh đạo, chỉ đạo thực hiện tốt một số nội dung sau:",
          "1. Các đồng chí thủ trưởng cơ quan, đơn vị, bí thư đảng ủy trực thuộc tập trung rà soát toàn bộ nhiệm vụ được giao, thực hiện nghiêm nguyên tắc “6 rõ” (rõ người, rõ việc, rõ trách nhiệm, rõ tiến độ, rõ kết quả, rõ thẩm quyền); khẩn trương tháo gỡ khó khăn, vướng mắc, bảo đảm hoàn thành đúng tiến độ đề ra.",
          "2. Ban Tổ chức Tỉnh ủy chủ trì, phối hợp với Văn phòng Tỉnh ủy theo dõi, tổng hợp kết quả thực hiện; tham mưu Ban Thường vụ Tỉnh ủy xem xét, đánh giá trách nhiệm người đứng đầu đối với các đơn vị chậm tiến độ kéo dài.",
          "Ban Thường vụ Tỉnh ủy yêu cầu các cấp ủy, cơ quan, đơn vị thực hiện nghiêm nội dung Công văn này.",
        ],
      },
      {
        id: "bao-cao-dang",
        name: "BÁO CÁO",
        code: "BC",
        note: "Báo cáo sơ kết, tổng kết, tình hình thực hiện nghị quyết",
        defaultSubject:
          "kết quả lãnh đạo, chỉ đạo thực hiện nhiệm vụ công tác năm 2026 và phương hướng, nhiệm vụ năm 2027",
        defaultBases: [
          "Thực hiện Kế hoạch số .../KH-TU ngày .../.../2026 của Ban Thường vụ Tỉnh ủy về việc ...,",
        ],
        defaultBody: [
          "Ban Thường vụ ... báo cáo kết quả thực hiện nhiệm vụ năm 2026 và phương hướng, nhiệm vụ trọng tâm năm 2027 như sau:",
          "I. CÔNG TÁC LÃNH ĐẠO, CHỈ ĐẠO, TRIỂN KHAI THỰC HIỆN",
          "Nêu rõ việc quán triệt nghị quyết, ban hành văn bản chỉ đạo, kiểm tra, giám sát.",
          "II. KẾT QUẢ TRIỂN KHAI THỰC HIỆN CÁC NHIỆM VỤ",
          "Nêu cụ thể các chỉ tiêu đạt được, số liệu minh chứng và các mô hình, cách làm hay.",
          "III. TỒN TẠI, HẠN CHẾ, NGUYÊN NHÂN VÀ PHƯƠNG HƯỚNG, KIẾN NGHỊ",
          "Chỉ rõ hạn chế, nguyên nhân khách quan, chủ quan; xác định nhiệm vụ trọng tâm và đề xuất, kiến nghị cụ thể.",
        ],
      },
      {
        id: "ke-hoach-dang",
        name: "KẾ HOẠCH",
        code: "KH",
        note: "Kế hoạch triển khai nghị quyết, chỉ thị của Đảng",
        defaultSubject:
          "triển khai thực hiện Nghị quyết số ...-NQ/TW năm 2026",
        defaultBases: [
          "Căn cứ Nghị quyết số ...-NQ/TW ngày .../.../2026 của Ban Chấp hành Trung ương;",
          "Căn cứ tình hình thực tế của địa phương, đơn vị,",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Quán triệt sâu sắc và tổ chức thực hiện hiệu quả các mục tiêu, nhiệm vụ đề ra.",
          "II. NỘI DUNG VÀ GIẢI PHÁP THỰC HIỆN",
          "Cụ thể hóa các chỉ tiêu, nhiệm vụ trọng tâm gắn với trách nhiệm từng cấp ủy, cơ quan, đơn vị.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Phân công trách nhiệm theo dõi, đôn đốc và chế độ thông tin, báo cáo định kỳ.",
        ],
      },
    ],
  },
  "quan-doi": {
    id: "quan-doi",
    name: "Văn bản Quân đội",
    regulation: "Thông tư 68/2023/TT-BQP",
    headerLeftTop: "BỘ TƯ LỆNH / ĐƠN VỊ CHỦ QUẢN",
    headerLeftBottom: "TÊN ĐƠN VỊ BAN HÀNH",
    headerRightTop: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    headerRightBottom: "Độc lập - Tự do - Hạnh phúc",
    docTypes: [
      {
        id: "bao-cao-qd",
        name: "BÁO CÁO",
        code: "BC",
        note: "Báo cáo công tác tham mưu, chính trị, hậu cần - kỹ thuật",
        defaultSubject: "Báo cáo kết quả thực hiện nhiệm vụ công tác",
        defaultBases: [
          "Căn cứ chỉ thị, kế hoạch công tác của cấp trên;",
          "Căn cứ tình hình thực tế của đơn vị,",
        ],
        defaultBody: [
          "I. TÌNH HÌNH VÀ KẾT QUẢ THỰC HIỆN NHIỆM VỤ",
          "Trình bày cụ thể kết quả triển khai các mặt công tác, số liệu và chỉ tiêu đạt được.",
          "II. ƯU ĐIỂM, KHUYẾT ĐIỂM VÀ NGUYÊN NHÂN",
          "Đánh giá khách quan ưu điểm, khuyết điểm, hạn chế và nguyên nhân.",
          "III. PHƯƠNG HƯỚNG, NHIỆM VỤ VÀ ĐỀ NGHỊ",
          "Xác định nhiệm vụ trọng tâm thời gian tới và kiến nghị, đề xuất với cấp trên./.",
        ],
      },
    ],
  },
};
