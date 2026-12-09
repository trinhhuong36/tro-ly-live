// Đọc bình luận TikTok LIVE (CHỈ ĐỌC, không đăng nhập, không gửi gì lên TikTok)
// rồi đẩy vào phòng của Trợ lý live VIAURA.
// Kênh cần đọc lấy từ ô "Kênh TikTok đang live" trong app (thẻ Bình luận); đổi kênh trong app là chương trình tự chuyển.
// Máy chạy chương trình KHÔNG cần là máy đang live: đọc được kênh của bất kỳ ai đang live (anh, KOC, KOL).
// Cách chạy: node doc.js  (lần đầu hỏi mã phòng và khoá; lưu vào cau-hinh.json)
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

const FILE = path.join(__dirname, 'cau-hinh.json');
const APP = process.env.APP_URL || 'https://tro-ly-live.pages.dev';
const hoi = (q) => new Promise(r => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, a => { rl.close(); r(a.trim()); }); });
const gio = () => new Date().toLocaleTimeString('vi-VN');
const tenKenh = (s) => { s = String(s ?? '').trim(); const m = s.match(/tiktok\.com\/@([\w.]+)/i); return (m ? m[1] : s.replace(/^@/, '')).replace(/[^\w.]/g, '').slice(0, 40); };

async function layCauHinh() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  const doi = process.argv.includes('--doi');
  if (doi || !c.ma) c.ma = (await hoi(`Mã phòng 6 số${c.ma ? ' [' + c.ma + ']' : ''}: `)) || c.ma;
  if (doi || !c.khoa) c.khoa = (await hoi('Khoá bàn điều khiển của phòng: ')) || c.khoa;
  if (!/^\d{6}$/.test(c.ma || '') || !c.khoa) { console.log('Thiếu mã phòng hoặc khoá.'); process.exit(1); }
  fs.writeFileSync(FILE, JSON.stringify({ ma: c.ma, khoa: c.khoa }, null, 2));
  return c;
}

(async () => {
  const c = await layCauHinh();
  console.log(`\n[${gio()}] Nối với phòng ${c.ma}. Kênh cần đọc lấy từ app (thẻ Bình luận, ô "Kênh TikTok đang live"). Bấm Ctrl+C để dừng.`);
  console.log('Chỉ đọc. Không đăng nhập TikTok, không gửi tin, không bấm gì trên TikTok.\n');

  let hang = [], dangGui = false, tong = 0;
  async function gui() {
    if (dangGui || !hang.length) return;
    dangGui = true;
    const ds = hang.splice(0, 50);
    try {
      const r = await fetch(`${APP}/api/phong/${c.ma}/bl`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-khoa': c.khoa }, body: JSON.stringify({ ds }) });
      if (r.status === 403 || r.status === 404) { console.log(`[${gio()}] App từ chối (sai mã phòng hoặc khoá). Bấm DOI-PHONG.bat để nhập lại.`); process.exit(1); }
      if (!r.ok) throw new Error('mã ' + r.status);
      tong += ds.length;
    } catch (e) { hang = ds.concat(hang).slice(0, 300); console.log(`[${gio()}] Gửi vào app lỗi (${e.message}), thử lại...`); }
    dangGui = false;
  }
  setInterval(gui, 1500);

  let kenh = '', conn = null, lan = 0, hen = null, lanThu = 0;
  const daVao = new Set();
  function ngat() { clearTimeout(hen); if (conn) { const x = conn; conn = null; try { x.removeAllListeners(); x.disconnect(); } catch {} } }

  async function noi(soLan) {
    if (soLan !== lan || !kenh) return;
    const cn = new TikTokLiveConnection(kenh, { enableExtendedGiftInfo: false });
    conn = cn;
    cn.on(WebcastEvent.CHAT, d => {
      const ten = d?.user?.nickname || d?.user?.uniqueId || d?.user?.displayId || 'Khách';
      const noi = String(d?.comment || d?.content || '').trim();
      if (!noi) return;
      hang.push({ ten, noi });
      console.log(`  ${ten}: ${noi}`);
    });
    // Người mới vào phòng: chỉ lấy tên để app chào (chế độ AI nói). Mỗi người một lần.
    cn.on(WebcastEvent.MEMBER, d => {
      const ten = d?.user?.nickname || d?.user?.uniqueId || '';
      if (!ten || daVao.has(ten)) return;
      daVao.add(ten);
      hang.push({ ten, noi: '__vao__' });
    });
    cn.on('error', e => console.log(`[${gio()}] Lỗi nhỏ: ${String(e?.message || e?.info || e).slice(0, 120)}`));
    cn.on('disconnected', () => { if (conn !== cn) return; console.log(`[${gio()}] Mất kết nối @${kenh}, 20 giây nữa nối lại...`); hen = setTimeout(() => noi(soLan), 20000); });
    try {
      const st = await cn.connect();
      if (soLan !== lan) { try { cn.disconnect(); } catch {} return; }
      lanThu = 0;
      console.log(`[${gio()}] Đã nối vào buổi live của @${kenh} (phòng TikTok ${st.roomId}). Đã gửi ${tong} bình luận vào app.`);
    } catch (e) {
      if (soLan !== lan) return;
      lanThu++;
      const cho = Math.min(120, 20 * lanThu);
      const ly = /offline|not live|UserOffline/i.test(String(e?.message || e?.constructor?.name || e)) ? 'kênh chưa live' : String(e?.message || e).slice(0, 160);
      console.log(`[${gio()}] Chưa nối được @${kenh} (${ly}). ${cho} giây nữa thử lại...`);
      hen = setTimeout(() => noi(soLan), cho * 1000);
    }
  }

  // Hỏi app kênh cần đọc, mỗi 15 giây. Đổi kênh trong app là chuyển ngay.
  let baoTrong = false;
  async function xemKenh() {
    try {
      const r = await fetch(`${APP}/api/phong/${c.ma}`, { headers: { 'x-khoa': c.khoa } });
      if (r.status === 404) { console.log(`[${gio()}] Không có phòng ${c.ma}. Bấm DOI-PHONG.bat để nhập lại.`); process.exit(1); }
      const d = await r.json();
      const k = tenKenh(d?.state?.kenh);
      if (!k) { if (!baoTrong) { console.log(`[${gio()}] App chưa có kênh. Mở app, thẻ Bình luận, gõ kênh TikTok đang live rồi bấm Lưu kênh.`); baoTrong = true; } }
      else baoTrong = false;
      if (k !== kenh) {
        ngat(); kenh = k; lan++; lanThu = 0; daVao.clear();
        if (k) { console.log(`[${gio()}] Chuyển sang đọc kênh @${k}...`); noi(lan); }
      }
    } catch (e) { console.log(`[${gio()}] Chưa hỏi được app (${String(e?.message || e).slice(0, 80)}), thử lại...`); }
  }
  await xemKenh();
  setInterval(xemKenh, 15000);
})();
