-- Chạy toàn bộ file SQL này trong Supabase -> SQL Editor -> New Query

-- 1. Bảng lưu thông tin cơ quan & cấu hình mặc định của từng cán bộ/người dùng
create table if not exists public.user_profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  full_name text,
  agency_parent text default 'ỦY BAN NHÂN DÂN TỈNH/THÀNH PHỐ',
  agency_name text default 'SỞ / PHÒNG / UBND ĐƠN VỊ',
  agency_code text default 'UBND',
  location_name text default 'Hà Nội',
  default_signer_role text default 'GIÁM ĐỐC',
  default_signer_name text default 'Nguyễn Văn A',
  updated_at timestamptz default now()
);

alter table public.user_profiles enable row level security;

create policy "Users can view own profile" on public.user_profiles
  for select using (auth.uid() = id);

create policy "Users can insert own profile" on public.user_profiles
  for insert with check (auth.uid() = id);

create policy "Users can update own profile" on public.user_profiles
  for update using (auth.uid() = id);

-- 2. Bảng lưu văn bản đã soạn thảo của người dùng
create table if not exists public.user_documents (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  system_type text not null default 'hanh-chinh', -- 'hanh-chinh' | 'dang' | 'quan-doi'
  doc_type text not null,
  doc_number text,
  subject text,
  content_json jsonb not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.user_documents enable row level security;

create policy "Users manage own documents" on public.user_documents
  for all using (auth.uid() = user_id);

-- 3. Bảng dữ liệu văn bản pháp luật / quy định mới (Tự động cập nhật từ nguồn chính thống)
create table if not exists public.legal_updates (
  id uuid default gen_random_uuid() primary key,
  doc_code text unique not null,
  title text not null,
  doc_type text not null,
  issuing_body text not null,
  issued_date date not null,
  effective_status text default 'Còn hiệu lực',
  category text default 'Hành chính',
  source_url text,
  summary text,
  synced_at timestamptz default now()
);

alter table public.legal_updates enable row level security;

-- Ai cũng có thể đọc danh mục văn bản mới (kể cả ngoài trang chủ)
create policy "Public read legal updates" on public.legal_updates
  for select using (true);

-- Dữ liệu mẫu ban đầu để hiển thị ngay khi khởi tạo
insert into public.legal_updates (doc_code, title, doc_type, issuing_body, issued_date, effective_status, category, source_url, summary)
values
  ('30/2020/NĐ-CP', 'Nghị định về công tác văn thư', 'Nghị định', 'Chính phủ', '2020-03-05', 'Còn hiệu lực', 'Hành chính', 'https://vbpl.vn', 'Quy định chuẩn thể thức, kỹ thuật trình bày văn bản hành chính và bản sao văn bản.'),
  ('399-QĐ/TW', 'Quy định về thể loại, thẩm quyền ban hành và thể thức văn bản của Đảng', 'Quy định', 'Ban Chấp hành Trung ương', '2025-04-10', 'Còn hiệu lực', 'Đảng', 'https://tulieuvankien.dangcongsan.vn', 'Quy định hệ thống thể loại, thẩm quyền ban hành và thể thức trình bày văn bản của các cơ quan Đảng.'),
  ('05-HD/VPTW', 'Hướng dẫn một số vấn đề cụ thể về thể thức và kỹ thuật trình bày văn bản của Đảng', 'Hướng dẫn', 'Văn phòng Trung ương Đảng', '2025-05-15', 'Còn hiệu lực', 'Đảng', 'https://tulieuvankien.dangcongsan.vn', 'Chi tiết phông chữ, cỡ chữ, căn lề, số ký hiệu và bố cục văn bản Đảng.'),
  ('68/2023/TT-BQP', 'Thông tư quy định về công tác văn thư trong Quân đội nhân dân Việt Nam', 'Thông tư', 'Bộ Quốc phòng', '2023-09-25', 'Còn hiệu lực', 'Quân đội', 'https://vbpl.vn', 'Chuẩn hóa thể thức văn bản quân sự, thẩm quyền ký và quản lý văn bản trong Bộ Quốc phòng.')
on conflict (doc_code) do nothing;
