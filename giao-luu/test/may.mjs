// Máy chủ thử trên máy này: cùng phong.js, thay Durable Object bằng node:sqlite. Cần gói `ws` (biến WS trỏ tới thư mục của nó).
import http from 'node:http';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { PhongGiaoLuu, duongPhong } from '../src/phong.js';
const { WebSocketServer } = createRequire(import.meta.url)(process.env.WS ?? 'ws');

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
    });
    phong.set(ma, { p, ds, db });
    return phong.get(ma);
  };
  const may = http.createServer((q, r) => r.end('ok'));
  const wss = new WebSocketServer({ noServer: true });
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
