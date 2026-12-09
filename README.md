# Văn Bản Chuẩn AI — Nền tảng soạn thảo văn bản hành chính, Đảng, Quân đội

Bộ mã nguồn Next.js (App Router) + Tailwind CSS + Supabase (Đăng nhập Gmail & Database) + Gemini AI + Vercel Cron (Tự động cập nhật văn bản mới từ nguồn chính thống).

## 1. Cấu trúc thư mục dự án
- `app/page.tsx`: Trang chủ giới thiệu ngay từ đầu + điều hướng sang trình soạn thảo.
- `components/LandingSection.tsx`: Giao diện trang chủ, bảng tin văn bản pháp luật mới cập nhật tự động.
- `components/AuthModal.tsx`: Cổng đăng nhập / đăng ký bằng tài khoản Google (Gmail) và Email.
- `components/EditorWorkspace.tsx`: Trình soạn thảo khổ A4 chuẩn thể thức (Nghị định 30/2020/NĐ-CP, QĐ 399-QĐ/TW, TT 68/2023/TT-BQP), xuất file `.doc` và in PDF.
- `app/api/ai/draft/route.ts`: API gọi Gemini AI soạn thảo, chuẩn hóa văn phong, gợi ý căn cứ pháp lý.
- `app/api/cron/sync-docs/route.ts`: Tác vụ tự động chạy hằng ngày quét tin/văn bản mới từ nguồn chính thống và lưu vào Supabase.
- `supabase/schema.sql`: Toàn bộ câu lệnh tạo bảng và phân quyền bảo mật RLS trên Supabase.

## 2. Hướng dẫn đưa lên GitHub & Vercel trong 5 bước

### Bước 1: Tạo Database & Đăng nhập Gmail trên Supabase
1. Tạo tài khoản miễn phí tại [supabase.com](https://supabase.com) -> bấm **New Project**.
2. Vào **SQL Editor** -> dán toàn bộ nội dung tệp `supabase/schema.sql` và bấm **Run**.
3. Vào **Authentication -> Providers -> Google**: bật **Enable Sign in with Google**, điền `Client ID` và `Client Secret` lấy từ Google Cloud Console (Authorized redirect URI: `https://<project-ref>.supabase.co/auth/v1/callback`).
4. Vào **Project Settings -> API** để lấy `Project URL`, `anon public key` và `service_role secret key`.

### Bước 2: Lấy Gemini API Key
1. Truy cập [aistudio.google.com/apikey](https://aistudio.google.com/apikey) -> bấm **Create API Key**.

### Bước 3: Đẩy mã nguồn lên GitHub
1. Giải nén thư mục dự án này trên máy tính.
2. Tạo một Repository mới trên GitHub và đẩy toàn bộ mã nguồn lên (hoặc tải trực tiếp các tệp lên GitHub).

### Bước 4: Triển khai lên Vercel
1. Đăng nhập [vercel.com](https://vercel.com) -> bấm **Add New Project** -> chọn Repository GitHub vừa tạo.
2. Trong mục **Environment Variables**, thêm 5 biến sau (xem mẫu ở `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY`
   - `CRON_SECRET`
3. Bấm **Deploy**. Vercel sẽ tự động kích hoạt cả web lẫn lịch Cron Job (`/api/cron/sync-docs`) cập nhật văn bản mới mỗi ngày.
