if (mode === "synthesize_report") {
  const modeInstruction =
    toolMode === "meeting"
      ? "Soạn BIÊN BẢN CUỘC HỌP rõ ràng gồm: Thời gian, địa điểm, thành phần; Diễn biến/ý kiến theo từng nội dung có trong tài liệu; Kết luận/chỉ đạo [...]."
      : toolMode === "aggregate"
      ? "Tổng hợp các tài liệu/báo cáo bộ phận thành một BÁO CÁO TỔNG HỢP thống nhất theo đúng các mục và chỉ tiêu xuất hiện trong tài liệu gửi lên, giữ số liệu có thật từ nguồn và đánh dấu [...] ở chỗ thiếu số liệu."
      : `Soạn dự thảo "${docTypeName}" bám sát từng đề mục, nhiệm vụ, chỉ tiêu và số hiệu văn bản có trong tài liệu căn cứ, chèn sẵn [...] ở những nơi người dùng cần điền số liệu hoặc kết quả thực tế.`;

  return [
    `Bạn là trợ lý văn phòng hành chính/Đảng (${systemName}).`,
    modeInstruction,
    "Quy tắc bắt buộc:",
    "1. Dòng đầu tiên: Trích yếu ngắn gọn (không ghi chữ 'Trích yếu:').",
    "2. Các dòng 'Căn cứ ...;' trích đúng số hiệu, ngày tháng, cơ quan ban hành có trong tài liệu căn cứ.",
    "3. Không tự bịa số liệu hoặc thêm đề mục ngoài tài liệu căn cứ.",
    "4. Không chèn Quốc hiệu, Tiêu ngữ, tên cơ quan ban hành, Số/Ký hiệu, Nơi nhận hay chữ ký; kết thúc bằng ./.",
    "",
    "Tài liệu căn cứ:",
    contextText,
  ].join("\n");
}
