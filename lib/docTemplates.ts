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
          "Thực hiện ý kiến chỉ đạo của cấp trên và yêu cầu nhiệm vụ công tác, cơ quan/đơn vị đề nghị các cơ quan, đơn vị phối hợp triển khai một số nội dung sau:",
          "1. Nội dung phối hợp / triển khai: Nêu rõ yêu cầu cụ thể về cung cấp thông tin, số liệu, rà soát hồ sơ hoặc tổ chức thực hiện nhiệm vụ chuyên môn.",
          "2. Thời hạn và hình thức gửi kết quả: Đề nghị các đơn vị gửi văn bản báo cáo kết quả thực hiện về cơ quan (qua Văn phòng) trước ngày ... tháng ... năm 2026 để tổng hợp.",
          "3. Đầu mối liên hệ: Đồng chí ..., số điện thoại: ... để phối hợp trong quá trình thực hiện.",
          "Đề nghị các cơ quan, đơn vị quan tâm phối hợp, tổ chức thực hiện bảo đảm tiến độ, chất lượng./.",
        ],
      },
      {
        id: "to-trinh",
        name: "TỜ TRÌNH",
        code: "TTr",
        note: "Trình phê duyệt chủ trương, kế hoạch, kinh phí",
        defaultSubject: "Tờ trình về việc phê duyệt chủ trương, phương án thực hiện nhiệm vụ",
        defaultBases: [
          "Căn cứ quy định hiện hành và chức năng, nhiệm vụ của cơ quan, đơn vị;",
          "Căn cứ yêu cầu thực tế triển khai nhiệm vụ,",
        ],
        defaultBody: [
          "I. SỰ CẦN THIẾT BAN HÀNH",
          "Nêu rõ sự cần thiết, cơ sở pháp lý và cơ sở thực tiễn của nội dung trình phê duyệt.",
          "II. NỘI DUNG ĐỀ XUẤT PHÊ DUYỆT",
          "Trình bày cụ thể nội dung, phạm vi, thời gian, kinh phí và phương án tổ chức thực hiện.",
          "III. KIẾN NGHỊ PHÊ DUYỆT",
          "Kính trình cấp có thẩm quyền xem xét, phê duyệt để cơ quan, đơn vị tổ chức triển khai thực hiện./.",
        ],
      },
      {
        id: "quyet-dinh",
        name: "QUYẾT ĐỊNH",
        code: "QĐ",
        note: "Quyết định hành chính cá biệt",
        defaultSubject: "Quyết định về việc thành lập / ban hành ...",
        defaultBases: [
          "Căn cứ chức năng, nhiệm vụ và quyền hạn của cơ quan, đơn vị;",
          "Xét đề nghị của Chánh Văn phòng / Trưởng bộ phận chuyên môn,",
        ],
        defaultBody: [
          "QUYẾT ĐỊNH:",
          "Điều 1. Quy định rõ nội dung quyết định chính, phạm vi áp dụng và các thành phần liên quan.",
          "Điều 2. Phân công trách nhiệm tổ chức thực hiện cho các phòng, ban, đơn vị và cá nhân có tên tại Điều 1.",
          "Điều 3. Quyết định này có hiệu lực thi hành kể từ ngày ký. Thủ trưởng các đơn vị và cá nhân liên quan chịu trách nhiệm thi hành Quyết định này./.",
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
          "Thực hiện chỉ đạo của Ban Thường vụ Tỉnh ủy tại Công văn số .../CV-TU, ngày .../.../2026 về việc ..., đến nay công tác triển khai thực hiện đã đạt được những kết quả bước đầu tích cực. Tuy nhiên, một số địa phương, đơn vị tiến độ còn chậm so với yêu cầu đề ra.",
          "Trên cơ sở tình hình thực hiện, Ban Thường vụ Tỉnh ủy yêu cầu các cấp ủy, cơ quan, đơn vị tập trung lãnh đạo, chỉ đạo thực hiện tốt một số nội dung sau:",
          "1. Các đồng chí thủ trưởng cơ quan, đơn vị, bí thư đảng ủy trực thuộc tập trung rà soát toàn bộ nhiệm vụ được giao, thực hiện nghiêm nguyên tắc “6 rõ” (rõ người, rõ việc, rõ trách nhiệm, rõ tiến độ, rõ kết quả, rõ thẩm quyền); khẩn trương tháo gỡ khó khăn, vướng mắc, bảo đảm hoàn thành đúng tiến độ đề ra.",
          "2. Ban Tổ chức Tỉnh ủy chủ trì, phối hợp với Văn phòng Tỉnh ủy theo dõi, tổng hợp kết quả thực hiện của các địa phương, đơn vị; tham mưu Ban Thường vụ Tỉnh ủy xem xét, đánh giá trách nhiệm người đứng đầu đối với các đơn vị chậm tiến độ kéo dài.",
          "3. Ủy ban Kiểm tra Tỉnh ủy tăng cường kiểm tra, giám sát việc thực hiện trách nhiệm của cấp ủy, tổ chức đảng và người đứng đầu trong lãnh đạo, chỉ đạo tổ chức thực hiện.",
          "Ban Thường vụ Tỉnh ủy yêu cầu các cấp ủy, cơ quan, đơn vị thực hiện nghiêm nội dung Công văn này.",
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
          "Ban Thường vụ Tỉnh ủy ban hành Kế hoạch triển khai thực hiện với các nội dung cụ thể như sau:",
          "I. MỤC ĐÍCH, YÊU CẦU",
          "1. Mục đích: Quán triệt sâu sắc và tổ chức thực hiện hiệu quả các mục tiêu, nhiệm vụ đề ra.",
          "2. Yêu cầu: Triển khai đồng bộ, thiết thực, sát với tình hình thực tế; phân công rõ trách nhiệm từng cấp ủy, cơ quan, đơn vị.",
          "II. NỘI DUNG VÀ GIẢI PHÁP THỰC HIỆN",
          "1. Tổ chức học tập, quán triệt, tuyên truyền sâu rộng đến cán bộ, đảng viên và Nhân dân.",
          "2. Cụ thể hóa các chỉ tiêu, nhiệm vụ trọng tâm gắn với chương trình công tác năm 2026.",
          "III. TỔ CHỨC THỰC HIỆN",
          "1. Các đảng ủy trực thuộc xây dựng kế hoạch cụ thể để tổ chức thực hiện nghiêm túc.",
          "2. Văn phòng Tỉnh ủy chủ trì theo dõi, đôn đốc và định kỳ tổng hợp báo cáo Ban Thường vụ Tỉnh ủy.",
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
          "1. Công tác kiện toàn tổ chức bộ máy và ban hành văn bản chỉ đạo: Nêu rõ số, ký hiệu, ngày ban hành các quyết định, kế hoạch, quy chế làm việc.",
          "2. Vai trò, trách nhiệm của người đứng đầu và công tác kiểm tra, đôn đốc: Nêu rõ số cuộc họp, kiểm tra và kết quả chỉ đạo tháo gỡ khó khăn.",
          "II. KẾT QUẢ TRIỂN KHAI THỰC HIỆN CÁC NHIỆM VỤ",
          "1. Kết quả thực hiện các chỉ tiêu, nhiệm vụ trọng tâm: Nêu rõ số liệu minh chứng, tỷ lệ hoàn thành so với chỉ tiêu giao.",
          "2. Đánh giá hiệu quả các mô hình, cách làm hay tại địa phương, đơn vị.",
          "III. TỒN TẠI, HẠN CHẾ, KHÓ KHĂN, VƯỚNG MẮC VÀ NGUYÊN NHÂN",
          "1. Tồn tại, hạn chế và điểm nghẽn: Phân tích rõ vướng mắc về thể chế, kinh phí, hạ tầng kỹ thuật và nguồn nhân lực.",
          "2. Nguyên nhân khách quan, chủ quan và trách nhiệm liên quan.",
          "IV. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM NĂM 2027",
          "Xác định rõ mục tiêu, chỉ tiêu chủ yếu và các nhóm nhiệm vụ, giải pháp đột phá trong năm 2027.",
          "V. ĐỀ XUẤT, KIẾN NGHỊ",
          "Nêu cụ thể từng kiến nghị gắn với cơ quan có thẩm quyền giải quyết.",
        ],
      },
      {
        id: "thong-bao-dang",
        name: "THÔNG BÁO",
        code: "TB",
        note: "Thông báo kết luận hội nghị Ban Thường vụ, Thường trực",
        defaultSubject:
          "kết luận của Thường trực Tỉnh ủy tại cuộc họp giao ban",
        defaultBases: [],
        defaultBody: [
          "Ngày ... tháng ... năm 2026, Thường trực Tỉnh ủy tổ chức cuộc họp nghe báo cáo tình hình thực hiện nhiệm vụ.",
          "Sau khi nghe báo cáo và ý kiến thảo luận của các đồng chí dự họp, Thường trực Tỉnh ủy thống nhất kết luận như sau:",
          "1. Cơ bản thống nhất với nội dung báo cáo và đề xuất của cơ quan tham mưu.",
          "2. Giao các cơ quan, đơn vị liên quan khẩn trương triển khai thực hiện bảo đảm tiến độ, chất lượng.",
          "Văn phòng Tỉnh ủy thông báo để các cấp ủy, cơ quan, đơn vị biết và thực hiện.",
        ],
      },
      {
        id: "nghi-quyet-dang",
        name: "NGHỊ QUYẾT",
        code: "NQ",
        note: "Nghị quyết của cấp ủy, ban thường vụ",
        defaultSubject:
          "về tăng cường sự lãnh đạo của Đảng đối với công tác chuyển đổi số",
        defaultBases: [
          "Căn cứ Điều lệ Đảng Cộng sản Việt Nam;",
          "Căn cứ Quy chế làm việc của Ban Chấp hành Đảng bộ nhiệm kỳ 2025 - 2030;",
          "Xét đề nghị của Ban Thường vụ,",
        ],
        defaultBody: [
          "I. TÌNH HÌNH VÀ NGUYÊN NHÂN",
          "Đánh giá khái quát những kết quả đạt được, hạn chế, yếu kém và nguyên nhân.",
          "II. QUAN ĐIỂM, MỤC TIÊU",
          "1. Quan điểm chỉ đạo.",
          "2. Mục tiêu tổng quát và các chỉ tiêu cụ thể đến năm 2030.",
          "III. NHIỆM VỤ VÀ GIẢI PHÁP CHỦ YẾU",
          "Xác định các nhóm nhiệm vụ, giải pháp trọng tâm và phân công trách nhiệm thực hiện.",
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
        note: "Kế hoạch công tác, huấn luyện, sẵn sàng chiến đấu",
        defaultSubject: "Kế hoạch tổ chức thực hiện nhiệm vụ công tác",
        defaultBases: [
          "Căn cứ mệnh lệnh, chỉ thị, kế hoạch của thủ trưởng cấp trên;",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Xác định rõ mục đích, yêu cầu bảo đảm chặt chẽ, đúng quy định.",
          "II. NỘI DUNG, THỜI GIAN VÀ TỔ CHỨC THỰC HIỆN",
          "Phân công rõ từng nội dung, mốc thời gian, lực lượng và trách nhiệm thực hiện./.",
        ],
      },
    ],
  },
};
