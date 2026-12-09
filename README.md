# Trợ lý live VIAURA

Hai chế độ (nút trên thanh đầu trang):
- **1 · Người nói**: người live tự nói; AI soạn kịch bản, gợi ý trả lời bình luận, đẩy lên máy nhắc chữ điện thoại, danh sách khách chốt.
- **2 · AI nói**: người live ngồi trước camera, AI chào người mới vào, trả lời bình luận và đọc kịch bản lúc vắng bằng giọng (ElevenLabs qua máy chủ, hoặc giọng có sẵn của máy). Thẻ "AI nói" mở trên máy tính đang phát live; phần mềm live (OBS / TikTok LIVE Studio) thu tiếng máy tính. Câu dính luật VIAURA bị bỏ, không đọc.

- `site/index.html`: trang web (máy tính điều khiển + điện thoại nhắc chữ).
- `functions/api/[[duong]].js`: máy chủ. Khoá AI chỉ nằm ở đây, trình duyệt không thấy.

## Đưa lên Cloudflare Pages
1. Workers & Pages → Create → Pages → Connect to Git → chọn kho `tro-ly-live`. Build command để trống, build output directory `site`.
2. Storage & Databases → D1 → Create database tên `tro-ly-live`. Vào dự án Pages → Settings → Bindings → Add → D1 database, tên biến `DB`, chọn `tro-ly-live`. Bảng tự tạo khi chạy lần đầu.
3. Settings → Variables and Secrets → thêm (chọn Encrypt/Secret):
   - `ANTHROPIC_API_KEY`: khoá tạo ở console.anthropic.com → API Keys.
   - `MAT_KHAU`: mật khẩu chủ để tạo phòng live.
   - Tuỳ chọn: `MODEL` (mặc định `claude-opus-5-5`; `claude-haiku-5-5` rẻ và nhanh hơn), `MODEL_NHANH` (chế độ AI nói, mặc định `claude-haiku-5-5`), `GIOI_HAN_AI` (lượt AI/phòng/ngày, mặc định 1500).
   - Chế độ 2 với giọng ElevenLabs: `ELEVENLABS_API_KEY` (bí mật), tuỳ chọn `ELEVEN_VOICE` (Voice ID dự phòng; giọng KOL thêm ngay trong thẻ AI nói), tuỳ chọn `ELEVEN_MODEL` (mặc định `eleven_v4_turbo`; `eleven_flash_v2_5` cũng đọc tiếng Việt), `GIOI_HAN_GIONG` (ký tự/phòng/ngày, mặc định 80000 ≈ 80 phút nói). Không gắn thì chế độ 2 dùng giọng có sẵn của trình duyệt.
4. Deployments → Retry deployment để nhận biến mới.

## Dùng
- Máy tính: mở trang → Bàn điều khiển → gõ mật khẩu chủ → Tạo phòng mới. Ghi lại mã phòng 6 số và khoá điều khiển.
- Điện thoại người live: mở trang, gõ mã phòng → Mở nhắc chữ (hoặc mở thẳng `https://<tên>.pages.dev/?p=<mã phòng>`).
- Người có mã phòng chỉ đọc được kịch bản và câu nhắc; danh sách khách, lưu và gọi AI cần khoá điều khiển.

## Tự đọc bình luận TikTok (tuỳ chọn)
Thư mục `doc-binh-luan/`: chương trình Node chạy trên máy tính, CHỈ ĐỌC bình luận buổi live (thư viện không chính thức tiktok-live-connector, qua dịch vụ ký Euler Stream) rồi gửi vào `POST /api/phong/:ma/bl` (cần khoá). App hiện ở khung "Bình luận tự đến" (GET `/api/phong/:ma/bl?sau=id`, giữ 500 câu gần nhất mỗi phòng). Xem `doc-binh-luan/HUONG-DAN.txt`.

## Chế độ 2 · AI nói: cài trên máy tính phát live
1. Mở app bằng Edge hoặc Chrome trên máy tính đang phát live, bấm "2 · AI nói", vào thẻ "AI nói".
2. Phần mềm live: TikTok LIVE Studio hoặc OBS. Thêm nguồn camera và **âm thanh máy tính** (Desktop Audio, hoặc "Application Audio Capture" chọn cửa sổ trình duyệt). Tắt micro hoặc đeo tai nghe để micro không thu lại tiếng loa.
3. Bật chương trình đọc bình luận (`doc-binh-luan`): có thêm sự kiện người mới vào phòng để AI chào.
4. Bấm "Bắt đầu cho AI nói". "Nói ngay" chen câu lên đầu; "Bỏ qua" cắt câu đang nói; "Dừng" tắt hẳn.
