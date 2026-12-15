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

const STANDARD_BASES = [
  "Căn cứ Kế hoạch số .../KH-... ngày .../.../2026 của ... về việc ...;",
  "Căn cứ tình hình thực tế triển khai thực hiện nhiệm vụ của cơ quan, đơn vị,",
];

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
        defaultBases: STANDARD_BASES,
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
        note: "Kế hoạch triển khai nhiệm vụ",
        defaultSubject: "Kế hoạch triển khai thực hiện nhiệm vụ công tác năm 2026",
        defaultBases: STANDARD_BASES,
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
        note: "Trao đổi, hướng dẫn, đôn đốc",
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
      {
        id: "to-trinh",
        name: "TỜ TRÌNH",
        code: "TTr",
        note: "Trình phê duyệt chủ trương, phương án",
        defaultSubject: "Về việc đề nghị phê duyệt ...",
        defaultBases: STANDARD_BASES,
        defaultBody: [
          "Cơ quan/đơn vị kính trình ... xem xét, quyết định phê duyệt ... với các nội dung chủ yếu sau:",
          "I. SỰ CẦN THIẾT VÀ CƠ SỞ ĐỀ XUẤT",
          "Nêu rõ lý do, yêu cầu thực tiễn và căn cứ pháp lý để trình duyệt.",
          "II. NỘI DUNG ĐỀ NGHỊ PHÊ DUYỆT",
          "Trình bày cụ thể phạm vi, nội dung, kinh phí, lộ trình thực hiện và phân công trách nhiệm.",
          "Kính trình ... xem xét, quyết định./.",
        ],
      },
      {
        id: "quyet-dinh",
        name: "QUYẾT ĐỊNH",
        code: "QĐ",
        note: "Quyết định hành chính cá biệt",
        defaultSubject: "Về việc ...",
        defaultBases: [
          "Căn cứ chức năng, nhiệm vụ và quyền hạn của cơ quan, đơn vị;",
          "Xét đề nghị của ... tại Tờ trình số .../TTr-... ngày .../.../2026,",
        ],
        defaultBody: [
          "QUYẾT ĐỊNH:",
          "Điều 1. ...",
          "Điều 2. Quyết định này có hiệu lực thi hành kể từ ngày ký.",
          "Điều 3. Chánh Văn phòng/Trưởng các bộ phận liên quan và cá nhân có tên tại Điều 1 chịu trách nhiệm thi hành Quyết định này./.",
        ],
      },
      {
        id: "thong-bao",
        name: "THÔNG BÁO",
        code: "TB",
        note: "Thông báo kết luận, lịch công tác",
        defaultSubject: "Thông báo kết luận của ... tại cuộc họp ...",
        defaultBases: STANDARD_BASES,
        defaultBody: [
          "Ngày .../.../2026, tại ..., đồng chí ... đã chủ trì cuộc họp về ... Tham dự cuộc họp có đại diện các đơn vị liên quan.",
          "Sau khi nghe báo cáo và ý kiến phát biểu của các đại biểu, kết luận như sau:",
          "1. Đánh giá chung: ...",
          "2. Kết luận và phân công nhiệm vụ: ...",
          "Văn phòng/Bộ phận ... thông báo để các cơ quan, đơn vị biết và thực hiện./.",
        ],
      },
      {
        id: "bien-ban",
        name: "BIÊN BẢN",
        code: "BB",
        note: "Biên bản họp, bàn giao, nghiệm thu",
        defaultSubject: "Biên bản làm việc / họp / bàn giao ...",
        defaultBases: [],
        defaultBody: [
          "I. THỜI GIAN, ĐỊA ĐIỂM",
          "- Thời gian: ... giờ ... phút, ngày ... tháng ... năm 2026.",
          "- Địa điểm: ...",
          "II. THÀNH PHẦN THAM DỰ",
          "- Chủ trì / Đại diện bên giao: ...",
          "- Thư ký / Đại diện bên nhận: ...",
          "III. NỘI DUNG LÀM VIỆC",
          "Ghi nhận đầy đủ diễn biến, ý kiến thảo luận và thống nhất kết luận.",
          "Buổi làm việc kết thúc lúc ... giờ ... phút cùng ngày./.",
        ],
      },
      {
        id: "giay-moi",
        name: "GIẤY MỜI",
        code: "GM",
        note: "Giấy mời họp, hội nghị, làm việc",
        defaultSubject: "Giấy mời dự họp / hội nghị ...",
        defaultBases: [],
        defaultBody: [
          "Trân trọng kính mời: ...",
          "1. Nội dung: Dự họp / hội nghị về ...",
          "2. Thời gian: ... giờ ... phút, ngày ... tháng ... năm 2026.",
          "3. Địa điểm: ...",
          "Rất hân hạnh được đón tiếp./.",
        ],
      },
      {
        id: "huong-dan",
        name: "HƯỚNG DẪN",
        code: "HD",
        note: "Hướng dẫn nghiệp vụ, quy trình thực hiện",
        defaultSubject: "Hướng dẫn thực hiện ...",
        defaultBases: STANDARD_BASES,
        defaultBody: [
          "I. QUY ĐỊNH CHUNG",
          "Nêu phạm vi điều chỉnh, đối tượng áp dụng và nguyên tắc thực hiện.",
          "II. TRÌNH TỰ, NỘI DUNG HƯỚNG DẪN",
          "1. Bước 1 / Nội dung 1: ...",
          "2. Bước 2 / Nội dung 2: ...",
          "III. TỔ CHỨC THỰC HIỆN",
          "Các đơn vị căn cứ hướng dẫn tổ chức thực hiện; quá trình thực hiện nếu có vướng mắc phản ánh về cơ quan để kịp thời hướng dẫn./.",
        ],
      },
      {
        id: "cong-dien",
        name: "CÔNG ĐIỆN",
        code: "CĐ",
        note: "Chỉ đạo khẩn, cấp bách",
        defaultSubject: "Về việc khẩn trương triển khai ...",
        defaultBases: [],
        defaultBody: [
          "ĐIỆN: Thủ trưởng các cơ quan, đơn vị / Chủ tịch UBND các cấp.",
          "Thực hiện chỉ đạo khẩn về ..., yêu cầu tập trung triển khai ngay các nội dung sau:",
          "1. ... 2. ... 3. ... Báo cáo kết quả về cơ quan trước ... giờ ngày .../.../2026./.",
        ],
      },
      {
        id: "chuong-trinh",
        name: "CHƯƠNG TRÌNH",
        code: "CTr",
        note: "Chương trình công tác, sự kiện",
        defaultSubject: "Chương trình công tác năm 2026",
        defaultBases: STANDARD_BASES,
        defaultBody: [
          "I. QUAN ĐIỂM, MỤC TIÊU CHUNG",
          "Xác định mục tiêu tổng quát và các nhóm chỉ tiêu trọng tâm.",
          "II. CÁC CHƯƠNG TRÌNH, ĐỀ ÁN, NHIỆM VỤ TRỌNG TÂM",
          "Liệt kê các nội dung trọng tâm theo từng quý hoặc lĩnh vực công tác.",
          "III. GIẢI PHÁP VÀ TỔ CHỨC THỰC HIỆN",
          "Phân công rõ trách nhiệm chủ trì, phối hợp và theo dõi, đánh giá./.",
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
        note: "Báo cáo sơ kết, tổng kết của cấp ủy",
        defaultSubject:
          "kết quả lãnh đạo, chỉ đạo thực hiện nhiệm vụ công tác năm 2026",
        defaultBases: [
          "Thực hiện Kế hoạch số .../KH-TU ngày .../.../2026 của Ban Thường vụ Tỉnh ủy về việc ...,",
        ],
        defaultBody: [
          "Ban Thường vụ ... báo cáo kết quả thực hiện nhiệm vụ như sau:",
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
        note: "Kế hoạch triển khai nghị quyết, chỉ thị",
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
      {
        id: "nghi-quyet-dang",
        name: "NGHỊ QUYẾT",
        code: "NQ",
        note: "Nghị quyết của cấp ủy, ban thường vụ",
        defaultSubject:
          "về lãnh đạo thực hiện nhiệm vụ trọng tâm năm 2026",
        defaultBases: [
          "Căn cứ Điều lệ Đảng và quy chế làm việc của cấp ủy;",
          "Xét tình hình thực tế và yêu cầu nhiệm vụ,",
        ],
        defaultBody: [
          "QUYẾT NGHỊ:",
          "1. Thống nhất đánh giá kết quả đạt được và các nhiệm vụ trọng tâm cần tập trung lãnh đạo, chỉ đạo.",
          "2. Giao Ban Thường vụ / các cấp ủy, tổ chức đảng trực thuộc tổ chức quán triệt, triển khai thực hiện nghiêm túc, báo cáo kết quả định kỳ.",
        ],
      },
      {
        id: "chi-thi-dang",
        name: "CHỈ THỊ",
        code: "CT",
        note: "Chỉ đạo tổ chức thực hiện chủ trương của Đảng",
        defaultSubject:
          "về tăng cường lãnh đạo, chỉ đạo thực hiện ...",
        defaultBases: [
          "Thực hiện nghị quyết, chỉ thị của cấp ủy cấp trên;",
        ],
        defaultBody: [
          "Để tạo chuyển biến rõ nét trong tổ chức thực hiện, cấp ủy yêu cầu các cấp ủy, tổ chức đảng, cơ quan, đơn vị thực hiện tốt các nội dung sau:",
          "1. Đẩy mạnh công tác tuyên truyền, quán triệt và nâng cao trách nhiệm người đứng đầu.",
          "2. Tăng cường kiểm tra, giám sát, sơ kết, tổng kết, kịp thời biểu dương, nhân rộng cách làm hiệu quả.",
        ],
      },
      {
        id: "thong-bao-dang",
        name: "THÔNG BÁO",
        code: "TB",
        note: "Thông báo kết luận hội nghị của cấp ủy",
        defaultSubject:
          "kết luận của Ban Thường vụ ... tại cuộc họp ...",
        defaultBases: [],
        defaultBody: [
          "Ngày .../.../2026, Ban Thường vụ ... họp nghe báo cáo và cho ý kiến về ... Đồng chí ... chủ trì cuộc họp.",
          "Ban Thường vụ kết luận như sau:",
          "1. ... 2. ... 3. ...",
          "Văn phòng cấp ủy thông báo để các cơ quan, đơn vị liên quan biết, thực hiện.",
        ],
      },
      {
        id: "chuong-trinh-dang",
        name: "CHƯƠNG TRÌNH",
        code: "CTr",
        note: "Chương trình kiểm tra, giám sát, công tác",
        defaultSubject:
          "kiểm tra, giám sát của cấp ủy năm 2026",
        defaultBases: [],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Bảo đảm kiểm tra, giám sát có trọng tâm, trọng điểm, đúng nguyên tắc, quy trình.",
          "II. NỘI DUNG, ĐỐI TƯỢNG VÀ THỜI GIAN",
          "Xác định rõ nội dung kiểm tra, giám sát, đơn vị được kiểm tra, giám sát và thời gian thực hiện.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Phân công đoàn kiểm tra, giám sát và chế độ báo cáo kết quả.",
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
      {
        id: "ke-hoach-qd",
        name: "KẾ HOẠCH",
        code: "KH",
        note: "Kế hoạch huấn luyện, sẵn sàng chiến đấu, công tác",
        defaultSubject: "Kế hoạch tổ chức thực hiện nhiệm vụ công tác năm 2026",
        defaultBases: [
          "Căn cứ mệnh lệnh, chỉ thị, hướng dẫn của cấp trên;",
          "Căn cứ nhiệm vụ được giao của đơn vị,",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Bảo đảm hoàn thành tốt nhiệm vụ, giữ vững kỷ luật, an toàn tuyệt đối.",
          "II. NỘI DUNG, THỜI GIAN VÀ BIỆN PHÁP THỰC HIỆN",
          "Quy định cụ thể nội dung công tác, thời gian, lực lượng, phương tiện và biện pháp bảo đảm.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Phân công chỉ huy, cơ quan, đơn vị thực hiện và báo cáo kết quả theo quy định./.",
        ],
      },
      {
        id: "cong-van-qd",
        name: "CÔNG VĂN",
        code: "CV",
        note: "Công văn trao đổi, hướng dẫn, đôn đốc trong đơn vị",
        defaultSubject: "Về việc phối hợp triển khai thực hiện nhiệm vụ công tác",
        defaultBases: [
          "Căn cứ chỉ thị, kế hoạch công tác của cấp trên;",
        ],
        defaultBody: [
          "Thực hiện chỉ đạo của cấp trên, đơn vị đề nghị phối hợp triển khai một số nội dung sau:",
          "1. Nội dung phối hợp, triển khai: ...",
          "2. Thời gian, chế độ báo cáo: ...",
          "Đề nghị các cơ quan, đơn vị phối hợp thực hiện nghiêm túc./.",
        ],
      },
      {
        id: "huong-dan-qd",
        name: "HƯỚNG DẪN",
        code: "HD",
        note: "Hướng dẫn thực hiện các mặt công tác",
        defaultSubject: "Hướng dẫn thực hiện ...",
        defaultBases: [
          "Căn cứ quy định, hướng dẫn của cấp trên;",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, NGUYÊN TẮC THỰC HIỆN",
          "Nêu rõ mục đích, phạm vi và nguyên tắc tổ chức thực hiện.",
          "II. NỘI DUNG HƯỚNG DẪN",
          "Hướng dẫn chi tiết các bước, biểu mẫu, quy trình thực hiện.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Các đơn vị quán triệt, triển khai thực hiện thống nhất./.",
        ],
      },
      {
        id: "thong-bao-qd",
        name: "THÔNG BÁO",
        code: "TB",
        note: "Thông báo kết luận hội nghị, lịch công tác",
        defaultSubject: "Thông báo kết luận hội nghị ...",
        defaultBases: [],
        defaultBody: [
          "Ngày .../.../2026, đồng chí ... chủ trì hội nghị về ...",
          "Sau khi nghe báo cáo và ý kiến phát biểu, kết luận như sau:",
          "1. ... 2. ...",
          "Thông báo để các cơ quan, đơn vị biết, triển khai thực hiện./.",
        ],
      },
    ],
  },
};
