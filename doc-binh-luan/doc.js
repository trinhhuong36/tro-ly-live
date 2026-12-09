// Đọc bình luận TikTok LIVE (CHỈ ĐỌC, không đăng nhập, không gửi gì lên TikTok)
// rồi đẩy vào phòng của Trợ lý live VIAURA.
// Cách chạy: node doc.js  (lần đầu hỏi tên kênh, mã phòng, khoá; lưu vào cau-hinh.json)
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { TikTokLiveConnection, WebcastEvent } = require('tiktok-live-connector');

const FILE = path.join(__dirname, 'cau-hinh.json');
const APP = process.env.APP_URL || 'https://tro-ly-live.pages.dev';
const hoi = (q) => new Promise(r => { const rl = readline.createInterface({ input: process.stdin, output: process.stdout }); rl.question(q, a => { rl.close(); r(a.trim()); }); });
const gio = () => new Date().toLocaleTimeString('vi-VN');

async function layCauHinh() {
  let c = {};
  try { c = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch {}
  const doi = process.argv.includes('--doi');
  if (doi || !c.kenh) c.kenh = (await hoi(`Tên kênh TikTok đang live (không có @)${c.kenh ? ' [' + c.kenh + ']' : ''}: `)) || c.kenh;
  if (doi || !c.ma) c.ma = (await hoi(`Mã phòng 6 số${c.ma ? ' [' + c.ma + ']' : ''}: `)) || c.ma;
  if (doi || !c.khoa) c.khoa = (await hoi('Khoá bàn điều khiển của phòng: ')) || c.khoa;
  c.kenh = String(c.kenh || '').replace(/^@/, '');
  if (!c.kenh || !/^\d{6}$/.test(c.ma || '') || !c.khoa) { console.log('Thiếu tên kênh, mã phòng hoặc khoá.'); process.exit(1); }
  fs.writeFileSync(FILE, JSON.stringify(c, null, 2));
  return c;
}

(async () => {
  const c = await layCauHinh();
  console.log(`\n[${gio()}] Đọc bình luận kênh @${c.kenh} -> phòng ${c.ma}. Bấm Ctrl+C để dừng.`);
  console.log('Chỉ đọc. Không đăng nhập TikTok, không gửi tin, không bấm gì trên TikTok.\n');

  let hang = [], dangGui = false, tong = 0;
  async function gui() {
    if (dangGui || !hang.length) return;
    dangGui = true;
    const ds = hang.splice(0, 50);
    try {
      const r = await fetch(`${APP}/api/phong/${c.ma}/bl`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-khoa': c.khoa }, body: JSON.stringify({ ds }) });
      if (r.status === 403 || r.status === 404) { console.log(`[${gio()}] App từ chối (sai mã phòng hoặc khoá). Chạy lại với: node doc.js --doi`); process.exit(1); }
      if (!r.ok) throw new Error('mã ' + r.status);
      tong += ds.length;
    } catch (e) { hang = ds.concat(hang).slice(0, 300); console.log(`[${gio()}] Gửi vào app lỗi (${e.message}), thử lại...`); }
    dangGui = false;
  }
  setInterval(gui, 1500);

  let lanThu = 0; const daVao = new Set();
  async function noi() {
    const conn = new TikTokLiveConnection(c.kenh, { enableExtendedGiftInfo: false });
    conn.on(WebcastEvent.CHAT, d => {
      const ten = d?.user?.nickname || d?.user?.uniqueId || d?.user?.displayId || 'Khách';
      const noi = String(d?.comment || d?.content || '').trim();
      if (!noi) return;
      hang.push({ ten, noi });
      console.log(`  ${ten}: ${noi}`);
    });
    // Người mới vào phòng: chỉ lấy tên để app chào (chế độ AI nói). Gộp, mỗi người chỉ một lần.
    conn.on(WebcastEvent.MEMBER, d => {
      const ten = d?.user?.nickname || d?.user?.uniqueId || '';
      if (!ten || daVao.has(ten)) return;
      daVao.add(ten);
      hang.push({ ten, noi: '__vao__' });
    });
    conn.on('error', e => console.log(`[${gio()}] Lỗi nhỏ: ${String(e?.message || e?.info || e).slice(0, 120)}`));
    conn.on('disconnected', () => { console.log(`[${gio()}] Mất kết nối, 20 giây nữa nối lại...`); setTimeout(noi, 20000); });
    try {
      const st = await conn.connect();
      lanThu = 0;
      console.log(`[${gio()}] Đã nối vào buổi live (phòng TikTok ${st.roomId}). Đã gửi ${tong} bình luận vào app.`);
    } catch (e) {
      lanThu++;
      const cho = Math.min(120, 20 * lanThu);
      const ly = /offline|not live|UserOffline/i.test(String(e?.message || e?.constructor?.name || e)) ? 'kênh chưa live' : String(e?.message || e).slice(0, 160);
      console.log(`[${gio()}] Chưa nối được (${ly}). ${cho} giây nữa thử lại...`);
      setTimeout(noi, cho * 1000);
    }
  }
  noi();
})();
