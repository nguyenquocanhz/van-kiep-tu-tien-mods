// Vỏ Cloudflare của máy chủ giao lưu; toàn bộ luật nằm ở phong.js.
import { DurableObject } from 'cloudflare:workers';
import { PhongGiaoLuu, TOI_DA, duongPhong } from './phong.js';

export class Phong extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.phong = new PhongGiaoLuu({
      hoi: (sql, ...a) => ctx.storage.sql.exec(sql, ...a).toArray(),
      giaoDich: (f) => ctx.storage.transactionSync(f),
      ketNoi: () => ctx.getWebSockets(),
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

  webSocketMessage(ws, tin) { return this.phong.nhan(ws, tin); }
  webSocketClose(ws) { this.phong.roi(ws); }
  webSocketError(ws) { this.phong.roi(ws); }
}

export default {
  fetch(req, env) {
    const ma = duongPhong(new URL(req.url).pathname);
    if (!ma) return new Response('Máy chủ giao lưu Vạn Kiếp Tu Tiên đang chạy.');
    if (req.headers.get('Upgrade') !== 'websocket') return new Response('Cần WebSocket', { status: 426 });
    if (!env.NGUON.split(',').includes(req.headers.get('Origin'))) return new Response('Trang này không được nối vào', { status: 403 });
    return env.PHONG.get(env.PHONG.idFromName(ma)).fetch(req);
  },
};
