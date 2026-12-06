# Trợ lý live VIAURA

Trợ lý AI cho người live thật (không phải live AI tự động): kịch bản, máy nhắc chữ trên điện thoại, gợi ý trả lời bình luận, danh sách khách chốt.

- `site/index.html`: trang web (máy tính điều khiển + điện thoại nhắc chữ).
- `functions/api/[[duong]].js`: máy chủ. Khoá AI chỉ nằm ở đây, trình duyệt không thấy.

## Đưa lên Cloudflare Pages
1. Workers & Pages → Create → Pages → Connect to Git → chọn kho `tro-ly-live`. Build command để trống, build output directory `site`.
2. Storage & Databases → D1 → Create database tên `tro-ly-live`. Vào dự án Pages → Settings → Bindings → Add → D1 database, tên biến `DB`, chọn `tro-ly-live`. Bảng tự tạo khi chạy lần đầu.
3. Settings → Variables and Secrets → thêm (chọn Encrypt/Secret):
   - `ANTHROPIC_API_KEY`: khoá tạo ở console.anthropic.com → API Keys.
   - `MAT_KHAU`: mật khẩu chủ để tạo phòng live.
   - Tuỳ chọn: `MODEL` (mặc định `claude-opus-5-5`; `claude-haiku-5-5` rẻ và nhanh hơn), `GIOI_HAN_AI` (lượt AI/phòng/ngày, mặc định 400).
4. Deployments → Retry deployment để nhận biến mới.

## Dùng
- Máy tính: mở trang → Bàn điều khiển → gõ mật khẩu chủ → Tạo phòng mới. Ghi lại mã phòng 6 số và khoá điều khiển.
- Điện thoại người live: mở trang, gõ mã phòng → Mở nhắc chữ (hoặc mở thẳng `https://<tên>.pages.dev/?p=<mã phòng>`).
- Người có mã phòng chỉ đọc được kịch bản và câu nhắc; danh sách khách, lưu và gọi AI cần khoá điều khiển.

## Tự đọc bình luận TikTok (tuỳ chọn)
Thư mục `doc-binh-luan/`: chương trình Node chạy trên máy tính, CHỈ ĐỌC bình luận buổi live (thư viện không chính thức tiktok-live-connector, qua dịch vụ ký Euler Stream) rồi gửi vào `POST /api/phong/:ma/bl` (cần khoá). App hiện ở khung "Bình luận tự đến" (GET `/api/phong/:ma/bl?sau=id`, giữ 500 câu gần nhất mỗi phòng). Xem `doc-binh-luan/HUONG-DAN.txt`.
