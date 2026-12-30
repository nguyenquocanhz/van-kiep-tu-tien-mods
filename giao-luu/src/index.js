// Vỏ Cloudflare của máy chủ giao lưu; toàn bộ luật nằm ở phong.js, dau_gia.js và xep_hang.js.
import { DurableObject } from 'cloudflare:workers';
import { PhongGiaoLuu, TOI_DA, duongPhong } from './phong.js';
import { BangXepHang } from './xep_hang.js';

export class Phong extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.phong = new PhongGiaoLuu({
      hoi: (sql, ...a) => ctx.storage.sql.exec(sql, ...a).toArray(),
      giaoDich: (f) => ctx.storage.transactionSync(f),
      ketNoi: () => ctx.getWebSockets(),
      hen: (luc) => {
        if (luc === this.hen) return;
        this.hen = luc;
        if (luc) ctx.storage.setAlarm(luc); else ctx.storage.deleteAlarm();
      },
    });
    // trả lời ping mà không đánh thức phòng
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  fetch() {
    if (this.ctx.getWebSockets().length >= TOI_DA.ketNoi) return new Response('Phòng đã đầy', { status: 503 });
    const [khach, chu] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(chu);
    return new Response(null, { status: 101, webSocket: khach });
  }

  alarm() { this.hen = undefined; this.phong.quet(); }
  webSocketMessage(ws, tin) { return this.phong.nhan(ws, tin); }
  webSocketClose(ws) { this.phong.roi(ws); }
  webSocketError(ws) { this.phong.roi(ws); }
}

export class XepHang extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.bang = new BangXepHang({ hoi: (sql, ...a) => ctx.storage.sql.exec(sql, ...a).toArray() });
  }

  xuLy(...a) { return this.bang.xuLy(...a); }
}

async function xepHang(req, env) {
  const nguon = req.headers.get('Origin');
  if (!env.NGUON.split(',').includes(nguon)) return new Response('Trang này không được nối vào', { status: 403 });
  const dau = { 'Access-Control-Allow-Origin': nguon, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Max-Age': '86400', Vary: 'Origin', 'Cache-Control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: dau });
  if (Number(req.headers.get('Content-Length')) > 4096) return new Response('Tin quá dài', { status: 413, headers: dau });
  const { status, body } = await env.XEP_HANG.get(env.XEP_HANG.idFromName('chung')).xuLy(req.method, await req.text(), req.headers.get('CF-Connecting-IP') ?? '');
  return Response.json(body, { status, headers: dau });
}

export default {
  fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/xep-hang') return xepHang(req, env);
    const ma = duongPhong(pathname);
    if (!ma) return new Response('Máy chủ giao lưu Vạn Kiếp Tu Tiên đang chạy.');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cần WebSocket', { status: 426 });
    if (!env.NGUON.split(',').includes(req.headers.get('Origin'))) return new Response('Trang này không được nối vào', { status: 403 });
    return env.PHONG.get(env.PHONG.idFromName(ma)).fetch(req);
  },
};
