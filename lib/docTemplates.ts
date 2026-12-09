export type SystemId = "hanh-chinh" | "dang" | "quan-doi";

export interface DocTypeItem {
  id: string;
  name: string;
  code: string;
  group: "dieu-hanh" | "ke-hoach-bao-cao" | "giao-dich";
  note?: string;
  defaultSubject: string;
  defaultBases: string[];
  defaultBody: string[];
}

export interface SystemConfig {
  id: SystemId;
  name: string;
  regulation: string;
  badge: string;
  headerLeftTop: string;
  headerLeftBottom: string;
  headerRightTop: string;
  headerRightBottom: string;
  docTypes: DocTypeItem[];
}

export const SYSTEMS: Record<SystemId, SystemConfig> = {
  "hanh-chinh": {
    id: "hanh-chinh",
    name: "Hành chính Nhà nước",
    regulation: "Nghị định 30/2020/NĐ-CP",
    badge: "29 mẫu chuẩn",
    headerLeftTop: "UBND TỈNH / BỘ CHỦ QUẢN",
    headerLeftBottom: "TÊN CƠ QUAN BAN HÀNH",
    headerRightTop: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    headerRightBottom: "Độc lập - Tự do - Hạnh phúc",
    docTypes: [
      {
        id: "cong-van",
        name: "CÔNG VĂN",
        code: "CV",
        group: "giao-dich",
        note: "Văn bản giao dịch chính thức",
        defaultSubject: "V/v triển khai nhiệm vụ trọng tâm công tác chuyên môn năm 2026",
        defaultBases: [],
        defaultBody: [
          "Thực hiện Kế hoạch công tác năm 2026 và chỉ đạo của lãnh đạo cấp trên về nâng cao hiệu quả cải cách hành chính, chuyển đổi số trong hoạt động công vụ; Cơ quan đề nghị các phòng, ban, đơn vị trực thuộc triển khai thực hiện một số nội dung trọng tâm sau:",
          "1. Rà soát toàn bộ quy trình giải quyết thủ tục hành chính thuộc phạm vi quản lý, bảo đảm công khai, minh bạch, đúng thời hạn quy định.",
          "2. Tăng cường ứng dụng công nghệ thông tin và chuẩn hóa thể thức văn bản điện tử theo đúng quy định tại Nghị định số 30/2020/NĐ-CP ngày 05/3/2020 của Chính phủ.",
          "3. Báo cáo kết quả thực hiện về Văn phòng cơ quan trước ngày 25 hằng tháng để tổng hợp, báo cáo lãnh đạo.",
          "Đề nghị các đơn vị nghiêm túc triển khai thực hiện./.",
        ],
      },
      {
        id: "to-trinh",
        name: "TỜ TRÌNH",
        code: "TTr",
        group: "giao-dich",
        note: "Đề xuất phê duyệt chủ trương, dự án",
        defaultSubject: "Về việc phê duyệt Kế hoạch ứng dụng công nghệ thông tin và số hóa hồ sơ năm 2026",
        defaultBases: [
          "Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư;",
          "Căn cứ chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của cơ quan;",
        ],
        defaultBody: [
          "Kính gửi: Lãnh đạo Cơ quan / Ủy ban nhân dân...",
          "Thực hiện chương trình công tác năm 2026, Bộ phận chuyên môn kính trình Lãnh đạo xem xét, phê duyệt Kế hoạch ứng dụng công nghệ thông tin và số hóa hồ sơ với các nội dung chủ yếu sau:",
          "I. SỰ CẦN THIẾT VÀ CĂN CỨ XÂY DỰNG KẾ HOẠCH",
          "Nhằm nâng cao chất lượng tham mưu, rút ngắn thời gian xử lý văn bản và bảo đảm tính thống nhất, đồng bộ dữ liệu giữa các bộ phận chuyên môn.",
          "II. NỘI DUNG CHÍNH ĐỀ XUẤT PHÊ DUYỆT",
          "1. Chuẩn hóa 100% biểu mẫu văn bản hành chính điện tử.",
          "2. Tổ chức tập huấn kỹ năng soạn thảo và quản lý hồ sơ điện tử cho toàn thể cán bộ, công chức, viên chức.",
          "Kính trình Lãnh đạo xem xét, quyết định./.",
        ],
      },
      {
        id: "quyet-dinh",
        name: "QUYẾT ĐỊNH",
        code: "QĐ",
        group: "dieu-hanh",
        note: "Cá biệt / Quy định trực tiếp",
        defaultSubject: "Về việc ban hành Quy chế làm việc và quy trình xử lý văn bản điện tử",
        defaultBases: [
          "Căn cứ Luật Tổ chức chính quyền địa phương ngày 19 tháng 6 năm 2015; Luật sửa đổi, bổ sung một số điều của Luật Tổ chức Chính phủ và Luật Tổ chức chính quyền địa phương ngày 22 tháng 11 năm 2019;",
          "Căn cứ Nghị định số 30/2020/NĐ-CP ngày 05 tháng 3 năm 2020 của Chính phủ về công tác văn thư;",
          "Theo đề nghị của Chánh Văn phòng cơ quan.",
        ],
        defaultBody: [
          "QUYẾT ĐỊNH:",
          "Điều 1. Ban hành kèm theo Quyết định này Quy chế làm việc và quy trình tiếp nhận, soạn thảo, phát hành văn bản điện tử của cơ quan.",
          "Điều 2. Quyết định này có hiệu lực thi hành kể từ ngày ký.",
          "Điều 3. Chánh Văn phòng, Trưởng các phòng, ban chuyên môn và toàn thể cán bộ, công chức, viên chức thuộc cơ quan chịu trách nhiệm thi hành Quyết định này./.",
        ],
      },
      {
        id: "ke-hoach",
        name: "KẾ HOẠCH",
        code: "KH",
        group: "ke-hoach-bao-cao",
        note: "Triển khai nhiệm vụ theo giai đoạn",
        defaultSubject: "Triển khai công tác cải cách hành chính và chuyển đổi số năm 2026",
        defaultBases: [
          "Căn cứ Chương trình công tác năm 2026 của cơ quan;",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "1. Nâng cao kỷ luật, kỷ cương hành chính và chất lượng tham mưu tổng hợp của đội ngũ cán bộ, công chức, viên chức.",
          "2. Bảo đảm 100% văn bản đi, đến được xử lý đúng quy trình, đúng thể thức quy định.",
          "II. NHIỆM VỤ VÀ GIẢI PHÁP TRỌNG TÂM",
          "1. Rà soát, cập nhật hệ thống văn bản quy phạm pháp luật có liên quan đến lĩnh vực phụ trách.",
          "2. Tăng cường kiểm tra việc chấp hành quy định về công tác văn thư, lưu trữ tại các đơn vị trực thuộc.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Văn phòng cơ quan chủ trì, phối hợp với các phòng chuyên môn theo dõi, đôn đốc và tổng hợp báo cáo kết quả thực hiện./.",
        ],
      },
      {
        id: "bao-cao",
        name: "BÁO CÁO",
        code: "BC",
        group: "ke-hoach-bao-cao",
        note: "Sơ kết, tổng kết, báo cáo chuyên đề",
        defaultSubject: "Kết quả thực hiện nhiệm vụ công tác Quý IV và phương hướng nhiệm vụ trọng tâm năm 2027",
        defaultBases: [],
        defaultBody: [
          "Thực hiện chế độ thông tin, báo cáo định kỳ, Cơ quan báo cáo kết quả thực hiện nhiệm vụ công tác với các nội dung chủ yếu sau:",
          "I. KẾT QUẢ ĐẠT ĐƯỢC",
          "1. Công tác tham mưu, chỉ đạo điều hành: Đã ban hành kịp thời các văn bản triển khai nghị quyết, chỉ thị của cấp trên; tỷ lệ văn bản ban hành đúng hạn đạt 98,5%.",
          "2. Công tác cải cách hành chính và ứng dụng công nghệ thông tin: Duy trì vận hành hiệu quả hệ thống quản lý văn bản và điều hành điện tử.",
          "II. TỒN TẠI, HẠN CHẾ VÀ NGUYÊN NHÂN",
          "Một số báo cáo chuyên đề còn chậm tiến độ do khối lượng công việc phát sinh lớn.",
          "III. PHƯƠNG HƯỚNG, NHIỆM VỤ TRỌNG TÂM THỜI GIAN TỚI",
          "Tiếp tục siết chặt kỷ cương hành chính, nâng cao chất lượng thẩm định thể thức và nội dung văn bản trước khi trình ký./.",
        ],
      },
      {
        id: "thong-bao",
        name: "THÔNG BÁO",
        code: "TB",
        group: "dieu-hanh",
        note: "Thông báo kết luận cuộc họp, chủ trương",
        defaultSubject: "Kết luận của Lãnh đạo cơ quan tại cuộc họp giao ban công tác tháng",
        defaultBases: [],
        defaultBody: [
          "Ngày ... tháng ... năm 2026, Lãnh đạo cơ quan đã chủ trì cuộc họp giao ban đánh giá tình hình thực hiện nhiệm vụ. Tham dự cuộc họp có đại diện lãnh đạo các phòng, ban, đơn vị trực thuộc.",
          "Sau khi nghe báo cáo và ý kiến thảo luận của các đại biểu dự họp, Lãnh đạo cơ quan kết luận như sau:",
          "1. Biểu dương tinh thần chủ động của các bộ phận trong việc hoàn thành đúng tiến độ các nhiệm vụ được giao.",
          "2. Giao Văn phòng tổng hợp danh mục nhiệm vụ trọng tâm, theo dõi tiến độ và báo cáo tại kỳ họp giao ban tiếp theo.",
          "Văn phòng thông báo để các đơn vị biết, tổ chức thực hiện./.",
        ],
      },
    ],
  },
  dang: {
    id: "dang",
    name: "Văn bản của Đảng",
    regulation: "QĐ 399-QĐ/TW & HD 05-HD/VPTW",
    badge: "17 mẫu chuẩn",
    headerLeftTop: "ĐẢNG BỘ CẤP TRÊN TRỰC TIẾP",
    headerLeftBottom: "ĐẢNG ỦY / CHI BỘ CƠ QUAN",
    headerRightTop: "ĐẢNG CỘNG SẢN VIỆT NAM",
    headerRightBottom: "",
    docTypes: [
      {
        id: "nghi-quyet-dang",
        name: "NGHỊ QUYẾT",
        code: "NQ/ĐU",
        group: "dieu-hanh",
        note: "Nghị quyết của cấp ủy, tổ chức đảng",
        defaultSubject: "Về tăng cường sự lãnh đạo của Đảng đối với công tác cải cách hành chính và chuyển đổi số",
        defaultBases: [
          "Căn cứ Điều lệ Đảng Cộng sản Việt Nam;",
          "Căn cứ Quy chế làm việc của Ban Chấp hành Đảng bộ nhiệm kỳ 2025 - 2030;",
        ],
        defaultBody: [
          "I. TÌNH HÌNH VÀ NGUYÊN NHÂN",
          "Trong thời gian qua, công tác lãnh đạo, chỉ đạo thực hiện nhiệm vụ chính trị và cải cách hành chính đạt nhiều chuyển biến tích cực, góp phần nâng cao hiệu lực, hiệu quả quản lý.",
          "II. MỤC TIÊU, NHIỆM VỤ VÀ GIẢI PHÁP CHỦ YẾU",
          "1. Phát huy vai trò nêu gương của cán bộ, đảng viên, nhất là người đứng đầu cấp ủy, cơ quan, đơn vị.",
          "2. Đẩy mạnh ứng dụng công nghệ thông tin trong công tác văn phòng cấp ủy, bảo đảm chuẩn hóa thể thức văn bản của Đảng theo Quy định số 399-QĐ/TW.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Các chi bộ trực thuộc tổ chức quán triệt, xây dựng kế hoạch triển khai thực hiện nghiêm túc Nghị quyết này./.",
        ],
      },
      {
        id: "cong-van-dang",
        name: "CÔNG VĂN",
        code: "CV/ĐU",
        group: "giao-dich",
        note: "Văn bản trao đổi, đôn đốc của cấp ủy",
        defaultSubject: "Về việc báo cáo tình hình thực hiện nhiệm vụ công tác xây dựng Đảng quý năm 2026",
        defaultBases: [],
        defaultBody: [
          "Kính gửi: Các chi bộ trực thuộc,",
          "Thực hiện chương trình công tác năm 2026, Ban Thường vụ Đảng ủy đề nghị các chi bộ trực thuộc báo cáo kết quả lãnh đạo thực hiện nhiệm vụ chính trị và công tác xây dựng Đảng với các nội dung sau:",
          "1. Đánh giá kết quả sinh hoạt chi bộ định kỳ, sinh hoạt chuyên đề và công tác phát triển đảng viên.",
          "2. Tình hình tư tưởng cán bộ, đảng viên và việc thực hiện quy định nêu gương.",
          "Báo cáo gửi về Văn phòng Đảng ủy trước ngày 20 hằng tháng để tổng hợp./.",
        ],
      },
      {
        id: "ke-hoach-dang",
        name: "KẾ HOẠCH",
        code: "KH/ĐU",
        group: "ke-hoach-bao-cao",
        note: "Kế hoạch triển khai nghị quyết, chỉ thị",
        defaultSubject: "Tổ chức học tập, quán triệt và triển khai thực hiện các nghị quyết, quy định mới của Trung ương",
        defaultBases: [
          "Thực hiện Kế hoạch của cấp ủy cấp trên về tuyên truyền, quán triệt nghị quyết;",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Tạo sự thống nhất cao về nhận thức và hành động trong toàn Đảng bộ, đưa nghị quyết của Đảng sớm đi vào cuộc sống.",
          "II. NỘI DUNG, THỜI GIAN VÀ HÌNH THỨC TỔ CHỨC",
          "1. Nội dung: Quán triệt những điểm mới, cốt lõi của các quy định, hướng dẫn mới ban hành.",
          "2. Hình thức: Tổ chức hội nghị trực tiếp kết hợp trực tuyến đến các chi bộ trực thuộc.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Văn phòng Đảng ủy chủ trì tham mưu tài liệu, theo dõi quân số tham gia và báo cáo kết quả về Ban Thường vụ Đảng ủy./.",
        ],
      },
      {
        id: "bao-cao-dang",
        name: "BÁO CÁO",
        code: "BC/ĐU",
        group: "ke-hoach-bao-cao",
        note: "Báo cáo sơ kết, tổng kết công tác Đảng",
        defaultSubject: "Sơ kết công tác xây dựng Đảng 6 tháng đầu năm và nhiệm vụ trọng tâm 6 tháng cuối năm 2026",
        defaultBases: [],
        defaultBody: [
          "I. KẾT QUẢ LÃNH ĐẠO THỰC HIỆN NHIỆM VỤ CHÍNH TRỊ VÀ CÔNG TÁC XÂY DỰNG ĐẢNG",
          "1. Công tác chính trị, tư tưởng: Tổ chức kịp thời việc học tập, quán triệt các chỉ thị, nghị quyết của Đảng; tình hình tư tưởng cán bộ, đảng viên ổn định, đoàn kết.",
          "2. Công tác tổ chức xây dựng Đảng: Duy trì nền nếp sinh hoạt cấp ủy, sinh hoạt chi bộ; thực hiện đúng quy trình công tác cán bộ và quản lý hồ sơ đảng viên.",
          "II. NHIỆM VỤ TRỌNG TÂM 6 THÁNG CUỐI NĂM",
          "Tiếp tục nâng cao chất lượng sinh hoạt chi bộ, tăng cường công tác kiểm tra, giám sát và chuẩn hóa nghiệp vụ văn phòng cấp ủy./.",
        ],
      },
    ],
  },
  "quan-doi": {
    id: "quan-doi",
    name: "Văn bản Quân đội",
    regulation: "Thông tư 68/2023/TT-BQP",
    badge: "19 mẫu chuẩn",
    headerLeftTop: "BỘ QUỐC PHÒNG / QUÂN KHU",
    headerLeftBottom: "BỘ CHỈ HUY / ĐƠN VỊ",
    headerRightTop: "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM",
    headerRightBottom: "Độc lập - Tự do - Hạnh phúc",
    docTypes: [
      {
        id: "chi-thi-qd",
        name: "CHỈ THỊ",
        code: "CT",
        group: "dieu-hanh",
        note: "Chỉ đạo công tác huấn luyện, sẵn sàng chiến đấu",
        defaultSubject: "Về việc tăng cường công tác bảo đảm an toàn, kỷ luật và sẵn sàng chiến đấu",
        defaultBases: [
          "Căn cứ Thông tư số 68/2023/TT-BQP ngày 25 tháng 9 năm 2023 của Bộ trưởng Bộ Quốc phòng quy định về công tác văn thư trong Quân đội nhân dân Việt Nam;",
          "Căn cứ mệnh lệnh huấn luyện chiến đấu năm 2026 của Chỉ huy trưởng;",
        ],
        defaultBody: [
          "Để hoàn thành thắng lợi nhiệm vụ huấn luyện, sẵn sàng chiến đấu và xây dựng đơn vị vững mạnh toàn diện "Mẫu mực, tiêu biểu", Chỉ huy yêu cầu các cơ quan, đơn vị thực hiện nghiêm các nội dung sau:",
          "1. Duy trì nghiêm chế độ trực chỉ huy, trực ban, trực chiến theo đúng quy định; nắm chắc tình hình địa bàn, xử lý kịp thời, hiệu quả mọi tình huống.",
          "2. Quản lý chặt chẽ quân số, vũ khí trang bị, phương tiện kỹ thuật; bảo đảm an toàn tuyệt đối trong huấn luyện, công tác và tham gia giao thông.",
          "3. Thực hiện nghiêm quy định về bảo mật, công tác văn thư, lưu trữ theo Thông tư số 68/2023/TT-BQP.",
          "Nhận được Chỉ thị này, chỉ huy các cơ quan, đơn vị tổ chức quán triệt và triển khai thực hiện nghiêm túc./.",
        ],
      },
      {
        id: "ke-hoach-qd",
        name: "KẾ HOẠCH",
        code: "KH",
        group: "ke-hoach-bao-cao",
        note: "Kế hoạch công tác quân sự, quốc phòng",
        defaultSubject: "Tổ chức huấn luyện, bồi dưỡng nghiệp vụ công tác văn thư, bảo mật năm 2026",
        defaultBases: [
          "Căn cứ Kế hoạch công tác tham mưu - hành chính năm 2026;",
        ],
        defaultBody: [
          "I. MỤC ĐÍCH, YÊU CẦU",
          "Thống nhất quy trình soạn thảo, đăng ký, quản lý văn bản đi, đến và sử dụng chữ ký số chuyên dùng trong toàn đơn vị theo Thông tư số 68/2023/TT-BQP.",
          "II. NỘI DUNG, THÀNH PHẦN, THỜI GIAN",
          "1. Nội dung: Hướng dẫn kỹ thuật trình bày văn bản quân sự; kiểm tra thể thức và công tác bảo vệ bí mật nhà nước.",
          "2. Thành phần: Cán bộ, nhân viên văn thư, bảo mật các cơ quan, đơn vị trực thuộc.",
          "III. TỔ CHỨC THỰC HIỆN",
          "Ban Hành chính chủ trì chuẩn bị tài liệu, theo dõi quân số và tổng hợp báo cáo Chỉ huy đơn vị./.",
        ],
      },
      {
        id: "cong-van-qd",
        name: "CÔNG VĂN",
        code: "CV",
        group: "giao-dich",
        note: "Công văn hiệp đồng, trao đổi công tác",
        defaultSubject: "V/v rà soát, chuẩn hóa mẫu văn bản hành chính quân sự tại các đơn vị trực thuộc",
        defaultBases: [],
        defaultBody: [
          "Thực hiện hướng dẫn của cơ quan nghiệp vụ cấp trên về công tác văn thư, lưu trữ trong Quân đội; Chỉ huy đơn vị yêu cầu các cơ quan, đơn vị trực thuộc:",
          "1. Tự kiểm tra việc áp dụng thể thức, kỹ thuật trình bày văn bản theo Thông tư số 68/2023/TT-BQP.",
          "2. Tuyệt đối không đưa thông tin, tài liệu thuộc danh mục bí mật nhà nước lên mạng Internet công cộng.",
          "3. Tổng hợp báo cáo kết quả về Ban Hành chính trước ngày 25 hằng tháng./.",
        ],
      },
    ],
  },
};
