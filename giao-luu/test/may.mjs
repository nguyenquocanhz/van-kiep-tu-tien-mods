// Máy chủ thử trên máy này: cùng phong.js, thay Durable Object bằng node:sqlite. Cần gói `ws` (biến WS trỏ tới thư mục của nó).
import http from 'node:http';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { PhongGiaoLuu, duongPhong } from '../src/phong.js';
import { BangXepHang } from '../src/xep_hang.js';
const { WebSocketServer } = createRequire(import.meta.url)(process.env.WS ?? 'ws');

const TOC = +(process.env.TOC ?? 1); // TOC=20: đồng hồ máy chủ chạy nhanh 20 lần, để thử Đấu Giá Hội
const goc = Date.now();
const gio = () => Math.round(goc + (Date.now() - goc) * TOC);

export function moMay(cong, nguon) {
  const phong = new Map();
  const lay = (ma) => {
    if (phong.has(ma)) return phong.get(ma);
    const db = new DatabaseSync(':memory:');
    const ds = new Set();
    const p = new PhongGiaoLuu({
      hoi: (q, ...a) => db.prepare(q).all(...a),
      giaoDich: (f) => { db.exec('BEGIN'); try { f(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } },
      ketNoi: () => [...ds],
      hen: (luc) => { clearTimeout(p.hen); if (luc) p.hen = setTimeout(() => p.quet(), Math.max(0, luc - gio()) / TOC); },
    }, gio, process.env.XUC ? () => +process.env.XUC : undefined); // XUC: số xúc xắc cố định khi thử cướp bằng tay
    phong.set(ma, { p, ds, db });
    return phong.get(ma);
  };
  const dbHang = new DatabaseSync(':memory:');
  const hang = new BangXepHang({ hoi: (q, ...a) => dbHang.prepare(q).all(...a) }, gio);
  const may = http.createServer(async (q, r) => {
    if (q.url !== '/xep-hang') { r.end('ok'); return; }
    const dau = { 'access-control-allow-origin': q.headers.origin ?? '*', 'access-control-allow-headers': 'content-type', 'content-type': 'application/json' };
    if (q.method === 'OPTIONS') { r.writeHead(204, dau).end(); return; }
    let chu = '';
    for await (const x of q) chu += x;
    const { status, body } = await hang.xuLy(q.method, chu, 'may-thu');
    r.writeHead(status, dau).end(JSON.stringify(body));
  });
  const wss = new WebSocketServer({ noServer: true });
  may.on('close', () => { for (const { p } of phong.values()) clearTimeout(p.hen); });
  may.on('upgrade', (q, s, d) => {
    const ma = duongPhong(new URL(q.url, 'http://x').pathname);
    if (!ma || (nguon && !nguon.includes(q.headers.origin))) { s.destroy(); return; }
    wss.handleUpgrade(q, s, d, (ws) => {
      const { p, ds } = lay(ma);
      let nho = null;
      ws.serializeAttachment = (x) => { nho = structuredClone(x); };
      ws.deserializeAttachment = () => nho;
      ds.add(ws);
      ws.on('message', (m) => p.nhan(ws, String(m)).catch((e) => console.error(e)));
      ws.on('close', () => { ds.delete(ws); p.roi(ws); });
    });
  });
  return new Promise((ok) => may.listen(cong, '127.0.0.1', () => ok({ may, lay, cong: may.address().port })));
}
if (process.argv[2]) { await moMay(+process.argv[2], process.argv[3]?.split(',')); console.log('đang nghe', process.argv[2]); }
