// Vẽ một châu lên canvas theo lối của bản đồ gốc: nền giấy, đất ngả nâu, bờ nét mực, sông xám, cây đồi núi bằng nét của game.
import { O } from './net_ve.js';

const SO = (hat) => { let t = hat >>> 0; return () => { t = (t + 0x6d2b79f5) >>> 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const bam = (chu) => { let h = 2166136261; for (const c of chu) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
const g0 = (t) => t * 6.28319;
const LE = 14; // lề quanh châu, đơn vị bản đồ

/** Bờ biển: vòng tròn méo dần theo nhiều tầng sóng, tầng nhỏ cho khúc khuỷu. */
function bo(rand, cx, cy, rx, ry, n = 640, me = 1) {
  const song = [2, 3, 4, 5, 7, 9, 13, 19, 29, 41].map((k) => [k, (0.42 / k ** 0.92) * (0.5 + rand()) * me, rand() * 6.283]);
  const tho = song[0][2]; // bờ gốc khúc khuỷu tới từng nét nhỏ: thêm nhiễu mịn, chỗ gắt chỗ êm
  const nhieu = [8, 21, 55, 120].map((k) => { const v = Array.from({ length: k }, () => rand() - 0.5); return (t) => { const x = t * k; const i = Math.floor(x); const u = x - i; const e = u * u * (3 - 2 * u); return v[i % k] * (1 - e) + v[(i + 1) % k] * e; }; });
  return Array.from({ length: n }, (_, i) => {
    const t = i / n;
    const g = (i / n) * 6.28319;
    const r = 0.86 + song.reduce((t, [k, a, p]) => t + a * Math.sin(k * g + p), 0) * 0.62 + me * (0.2 * nhieu[0](t) + (0.65 + 0.35 * Math.sin(3 * g0(t) + tho)) * (0.26 * nhieu[1](t) + 0.17 * nhieu[2](t) + 0.075 * nhieu[3](t)));
    return [cx + Math.cos(g) * rx * Math.max(0.45, Math.min(1.14, r)), cy + Math.sin(g) * ry * Math.max(0.45, Math.min(1.14, r))];
  });
}
const duong = (ds, kin = true) => { const p = new Path2D(); ds.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (kin) p.closePath(); return p; };
function trong(ds, x, y) { let t = false; for (let i = 0, j = ds.length - 1; i < ds.length; j = i++) { const [a, b] = ds[i]; const [c, d] = ds[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) t = !t; } return t; }
const xaBo = (ds, x, y) => { let m = Infinity; for (let i = 0; i < ds.length; i += 2) { const a = ds[i][0] - x; const b = ds[i][1] - y; const d = a * a + b * b; if (d < m) m = d; } return Math.sqrt(m); };

/** { canvas, x, y, rong, cao } theo tọa độ bản đồ. `net`: ảnh TAM đã nạp; `ti`: điểm ảnh trên một đơn vị. */
export function veChau(c, net, ti, noi) {
  const [cx, cy, rx, ry] = c.than;
  const rand = SO(bam(c.id));
  const rong = 2 * (rx * 1.14 + LE);
  const cao = 2 * (ry * 1.14 + LE);
  const x0 = cx - rong / 2;
  const y0 = cy - cao / 2;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(rong * ti);
  canvas.height = Math.round(cao * ti);
  const g = canvas.getContext('2d');
  g.setTransform(ti, 0, 0, ti, -x0 * ti, -y0 * ti);
  g.lineJoin = g.lineCap = 'round';

  const dat = bo(rand, cx, cy, rx, ry);
  const dao = []; // vài hòn đảo con quanh bờ
  for (let i = 0; i < 60 && dao.length < 4; i++) {
    const goc = rand() * 6.283;
    const r = 3 + rand() * 4;
    const x = cx + Math.cos(goc) * (rx * 1.05);
    const y = cy + Math.sin(goc) * (ry * 1.06);
    if (!trong(dat, x, y) && xaBo(dat, x, y) > r + 3 && dao.every((d) => Math.hypot(d.x - x, d.y - y) > 16)) dao.push({ x, y, ds: bo(rand, x, y, r, r * 0.8, 60, 0.6) });
  }
  const p = new Path2D();
  for (const ds of [dat, ...dao.map((d) => d.ds)]) p.addPath(duong(ds));

  g.save();
  g.clip(p);
  g.fillStyle = '#c4b899';
  g.fillRect(x0, y0, rong, cao);
  const loang = (x, y, r, mau) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, mau); l.addColorStop(1, mau.replace(/[\d.]+\)$/, '0)')); g.fillStyle = l; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  for (let i = 0; i < 7; i++) loang(cx + (rand() - 0.5) * rx * 1.5, cy + (rand() - 0.5) * ry * 1.4, 18 + rand() * rx * 0.45, i % 3 ? 'rgba(125,113,98,0.2)' : 'rgba(224,211,176,0.32)');
  g.fillStyle = 'rgba(110,98,78,0.10)';
  for (let i = (rong * cao) / 3; i > 0; i--) g.fillRect(x0 + rand() * rong, y0 + rand() * cao, 0.5, 0.35); // thớ giấy
  g.strokeStyle = 'rgba(82,70,54,0.022)';
  for (let w = 18; w > 1; w -= 1.2) { g.lineWidth = w; g.stroke(p); } // sát bờ sậm dần
  for (let i = 0; i < 2 + rx / 45; i++) { // sông: từ trong chảy ra bờ
    const [bx, by] = dat[Math.floor(rand() * dat.length)];
    let x = cx + (rand() - 0.5) * rx * 0.5;
    let y = cy + (rand() - 0.5) * ry * 0.5;
    const ds = [[x, y]];
    let le = 0;
    for (let b = 1; b <= 26; b++) { le = le * 0.7 + (rand() - 0.5) * 3.4; const t = b / 26; const d = Math.hypot(bx - ds[0][0], by - ds[0][1]) || 1; x = ds[0][0] + (bx - ds[0][0]) * t - ((by - ds[0][1]) / d) * le * 2; y = ds[0][1] + (by - ds[0][1]) * t + ((bx - ds[0][0]) / d) * le * 2; ds.push([x, y]); }
    g.strokeStyle = 'rgba(140,137,124,0.55)'; g.lineWidth = 1.3; g.stroke(duong(ds, false));
    g.strokeStyle = 'rgba(182,184,172,0.55)'; g.lineWidth = 0.55; g.stroke(duong(ds, false));
  }
  g.restore();

  // Bờ: viền sáng phía ngoài rồi nét mực
  g.strokeStyle = 'rgba(243,234,206,0.65)'; g.lineWidth = 2; g.stroke(p);
  g.strokeStyle = 'rgba(62,56,49,0.4)'; g.lineWidth = 1.15; g.stroke(p);
  g.strokeStyle = 'rgba(58,52,46,0.9)'; g.lineWidth = 0.62; g.stroke(p);

  // Cây đồi: mỗi mảng đất nghiêng về một loại, vẽ từ trên xuống để hàng dưới đè hàng trên như bản gốc
  const loai = Object.entries(c.ve);
  const mam = loai.flatMap(([k, w]) => Array.from({ length: w }, () => ({ k, x: cx + (rand() - 0.5) * rx * 1.9, y: cy + (rand() - 0.5) * ry * 1.9 })));
  const net1 = [];
  const day = (x, y) => trong(dat, x, y) && xaBo(dat, x, y) > 3.2;
  const vuong = (x, y, r) => noi.some((n) => Math.hypot(n[0] - x, (n[1] - y) * 1.2) < r);
  const nui = [];
  for (let i = 0; i < 400 && nui.length < c.nui; i++) {
    const x = cx + (rand() - 0.5) * rx * 1.5;
    const y = cy + (rand() - 0.5) * ry * 1.4;
    const lon = !nui.length && c.nui > 3;
    const w = lon ? 38 : 19;
    if (![[-w / 2, 0], [w / 2, 0], [0, -w * 0.55], [0, 2]].every(([a, b]) => day(x + a, y + b)) || vuong(x, y - 5, lon ? 17 : 11) || nui.some((n) => Math.hypot(n.x - x, n.y - y) < (n.w + w) * 0.42)) continue;
    nui.push({ x, y, w });
    net1.push({ x, y, o: lon ? O.day[0] : O.nui[Math.floor(rand() * O.nui.length)] });
  }
  for (let y = cy - ry * 1.12; y < cy + ry * 1.12; y += 3.4) {
    for (let x = cx - rx * 1.12; x < cx + rx * 1.12; x += 5.2) {
      const a = x + (rand() - 0.5) * 4.6;
      const b = y + (rand() - 0.5) * 2.4;
      const r = rand();
      const v = rand();
      if (!day(a, b) || !day(a, b - 4) || vuong(a, b - 2, 7) || nui.some((n) => Math.abs(n.x - a) < n.w * 0.55 && b > n.y - n.w * 0.6 && b < n.y + 2)) continue;
      const m = mam.reduce((t, k) => { const d = Math.hypot(k.x - a, k.y - b); return d < t.d ? { d, k: k.k } : t; }, { d: Infinity }).k;
      if (r > { co: 0.5, doi: 0.42, keo: 0.2 }[m] || r > 0.6) continue;
      if ((m === 'thong' || m === 'tung' || m === 'sum') && xaBo(dat, a, b) < 5) continue;
      const bo1 = O[m];
      net1.push({ x: a, y: b, o: bo1[Math.floor(v * bo1.length)] });
    }
  }
  net1.sort((a, b) => a.y - b.y);
  for (const { x, y, o: [ox, oy, w, h] } of net1) g.drawImage(net, ox, oy, w, h, x - w / 8, y - h / 4, w / 4, h / 4);
  return { canvas, x: x0, y: y0, rong, cao };
}
