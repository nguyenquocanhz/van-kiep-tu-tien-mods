// Đo sức chứa Đấu Giá Hội: node test/tai.mjs <số người> [số món]. XA=wss://địa-chỉ để đo máy chủ thật, trong phòng có tên ngẫu nhiên.
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
const XA = process.env.XA;
const NGUON = process.env.NGUON ?? 'https://van-kiep-tu-tien.vuhaiquan2k1.workers.dev';
const [N, LO] = [+(process.argv[2] ?? 100), +(process.argv[3] ?? 100)];
let goc = XA;
if (!XA) { // máy chủ thử chạy ở tiến trình khác để không giành CPU với người giả
  const { spawn } = await import('node:child_process');
  const cong = 20000 + Math.floor(Math.random() * 20000);
  const con = spawn(process.execPath, ['test/may.mjs', String(cong)], { stdio: ['ignore', 'pipe', 'inherit'] });
  process.on('exit', () => con.kill());
  await new Promise((r) => con.stdout.once('data', r));
  goc = `ws://127.0.0.1:${cong}`;
}
const phong = `${goc}/phong/tai-${randomBytes(6).toString('hex')}`;
const cho = (ms) => new Promise((r) => setTimeout(r, ms));
const den = async (f, ms = 20000) => { const h = Date.now() + ms; while (!f()) { if (Date.now() > h) return false; await cho(10); } return true; };
const pt = (a, p) => { const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(s.length * p))] ?? NaN); };
const thongKe = (a) => `giữa ${pt(a, 0.5)} ms, 95% dưới ${pt(a, 0.95)} ms, chậm nhất ${pt(a, 1)} ms`;
let byte = 0;

function nguoi(i) {
  const o = { i, xong: new Map(), goi: [], ts: [] };
  const ws = new WebSocket(phong, { headers: { origin: NGUON } });
  o.ws = ws;
  ws.onmessage = (e) => {
    byte += e.data.length;
    const m = JSON.parse(e.data);
    if (m.t === 'chao') Object.assign(o, { id: m.id, dau: m.dau, vao: performance.now() - o.luc });
    else if (m.t === 'xong') { const x = o.xong.get(m.op); if (x) x({ loi: m.loi, ms: performance.now() - x.luc }); } else if (m.t === 'dau') o.dau = m.dau; else if (m.t === 'goi') o.goi = m.goi; else if (m.t === 'cham') o.cham = true;
  };
  o.luc = performance.now();
  ws.onopen = () => { o.mo = true; ws.send(JSON.stringify({ t: 'vao', khoa: randomBytes(32).toString('hex'), ten: `Người ${i}`, canh: 'Hóa Thần', c: 5, tc: 0, hp: 1000, st: 100 })); };
  ws.onerror = () => { o.hong = true; };
  ws.onclose = () => { o.dong = true; };
  o.lam = (x) => new Promise((r) => { const op = randomUUID(); r.luc = performance.now(); o.xong.set(op, r); ws.send(JSON.stringify({ op, ...x })); setTimeout(() => r({ loi: 'không trả lời', ms: 30000 }), 30000).unref(); });
  return o;
}
const tat = Array.from({ length: N }, (_, i) => nguoi(i));
await den(() => tat.every((o) => o.id || o.hong || o.dong), 30000);
const ds = tat.filter((o) => o.id && !o.dong);
console.log(`${N} người cùng vào: ${ds.length} vào được, ${N - ds.length} bị từ chối; ${thongKe(ds.map((o) => o.vao))}`);

const chu = ds[0];
assert.equal((await chu.lam({ t: 'dg_mo', phut: 10 })).loi, undefined);
const dua = async (o, n) => { const r = await o.lam({ t: 'dg_dua', san: 1000, hang: { lt: 0, mon: [['item.thu', n]] } }); assert.equal(r.loi, undefined, r.loi); };
await dua(chu, 1);
await den(() => ds.every((o) => o.dau.lo.length === 1));

/** Mọi người trừ chủ cùng ra giá một món trong cùng khoảnh khắc. */
async function tranh(ten) {
  const lo = chu.dau.lo[0];
  const san = Math.max(1000, lo.gia);
  const b0 = byte; const t0 = performance.now();
  const kq = await Promise.all(ds.slice(1).map((o, k) => { const lt = san + 1 + ((k * 7919) % (N * 13)) + k; return o.lam({ t: 'dg_ra', lo: lo.id, hang: { lt, mon: [] } }).then((r) => { if (!r.loi) (o.tra ??= []).push(lt); return { ...r, lt }; }); }));
  const duoc = kq.filter((r) => !r.loi);
  const cao = Math.max(...duoc.map((r) => r.lt));
  const deu = await den(() => ds.every((o) => o.dau.lo.find((l) => l.id === lo.id)?.gia === cao), 30000);
  assert.ok(deu, 'có người không thấy giá cuối');
  assert.equal(cao, Math.max(...kq.map((r) => r.lt)), 'giá cao nhất phải thắng');
  console.log(`${ten}: ${kq.length} người ra giá cùng lúc, ${duoc.length} lần vượt giá; trả lời ${thongKe(kq.map((r) => r.ms))}; ai cũng thấy giá cuối sau ${Math.round(performance.now() - t0)} ms; máy chủ gửi ra ${((byte - b0) / 1e6).toFixed(1)} MB`);
}
await tranh('Hội 1 món');
const moi = ds.slice(1, 1 + Math.ceil((LO - 1) / 5));
for (let k = 0; k < 5; k++) await Promise.all(moi.map((o, j) => (j * 5 + k < LO - 1 ? dua(o, k + 1) : undefined)));
await den(() => ds.every((o) => o.dau.lo.length === Math.min(LO, 1 + moi.length * 5)));
console.log(`Đã đưa lên ${chu.dau.lo.length} món`);
await tranh(`Hội ${chu.dau.lo.length} món`);

// linh thạch không sinh ra, không mất đi: đã trả = quay về + đang giữ ở món
await cho(XA ? 1500 : 400);
const tong = (a) => a.reduce((x, y) => x + y, 0);
const tra = tong(ds.flatMap((o) => o.tra ?? []));
const ve = tong(ds.flatMap((o) => o.goi.filter((g) => g.kieu === 'dgtra').map((g) => g.hang.lt)));
assert.equal(tra, ve + chu.dau.lo[0].gia, 'sai lệch linh thạch');
console.log(`Linh thạch khớp: đã trả ${tra}, quay về ${ve}, đang giữ ${chu.dau.lo[0].gia}. Rớt mạng giữa chừng: ${ds.filter((o) => o.dong).length}`);
for (const o of tat) o.ws.close();
setTimeout(() => process.exit(0), 300);
