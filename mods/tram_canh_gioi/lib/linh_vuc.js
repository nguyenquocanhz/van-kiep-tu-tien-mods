// Linh vực: những vùng linh khí đặc nhất, tô xanh đậm trên bản đồ. Đứng trong vùng mà xung kích thì được thêm S.LINH_VUC.dotPha.
// Vùng suy ra từ chính bản đồ nên kiếp nào cũng ở chỗ cũ, không lưu gì vào save.
import * as S from './so.js';

const V = S.LINH_VUC;
const LOP = [[1, 0.2], [0.82, 0.22], [0.6, 0.26], [0.36, 0.3]]; // [phần bán kính, độ đậm]
const MAU = 0x0a2a8c;
const bam = (chu) => { let h = 2166136261; for (const c of chu) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h; };
const nho = new WeakMap();

/** { ds: [{ slot, x, y, ten }], trong: Map slot → vùng } */
export function linhVuc(world) {
  let kq = nho.get(world);
  if (kq) return kq;
  const hien = world.slots.filter((s) => !s.an);
  const hoang = hien.filter((s) => String(s.dia_danh ?? '').startsWith('hoang:') && !world.info(s.id).theLuc.includes('yeu_toc')); // tránh lãnh địa yêu tộc
  const [rong, cao] = world.data.meta.kich_thuoc;
  const o = new Map(); // mỗi ô lưới một vùng, chọn theo băm để rải cả nơi hiền lẫn nơi dữ
  for (const s of hoang) {
    const k = `${Math.floor((s.x / rong) * V.luoi[0])}:${Math.floor((s.y / cao) * V.luoi[1])}`;
    const b = bam(s.id);
    if (!o.has(k) || b < o.get(k).b) o.set(k, { b, s });
  }
  const ds = [...o.values()].map(({ s }) => ({ slot: s.id, x: s.x, y: s.y, ten: world.info(s.id).ten }));
  const trong = new Map();
  for (const s of hien) { const v = ds.find((d) => trongVung(d, s.x, s.y)); if (v) trong.set(s.id, v); }
  nho.set(world, kq = { ds, trong });
  return kq;
}
/** Game hỏi linh khí từ lúc còn đang nạp, khi đó chưa có bản đồ. */
const theGioi = (tt) => (tt.phase === 'ready' ? tt.game.env?.world : undefined);
const trongVung = (v, x, y) => Math.hypot(x - v.x, y - v.y) <= V.banKinh;

export function dangKyLinhVuc(tt, mod) {
  const C = tt.core;
  mod.modify('spiritQi', ({ x, y, value }) => {
    const w = theGioi(tt);
    return w && linhVuc(w).ds.some((v) => trongVung(v, x, y)) ? Math.max(value, S.TU_LINH.khiMax) : value;
  });
  mod.modify('mapTooltip', ({ slot, value }) => {
    const w = theGioi(tt);
    return slot && w && linhVuc(w).trong.has(slot) ? [...value, `Linh vực: linh khí đậm đặc, đột phá tại đây +${Math.round(V.dotPha * 100)}%.`] : value;
  });
  mod.addAction('danh_dau_vuc', (ctx, { slot }) => {
    const { run, world } = ctx;
    const v = linhVuc(world).ds.find((d) => d.slot === slot);
    if (!v) throw new C['kernel/context'].LoiNguoiChoi('Nơi này không có linh vực.');
    run.lookupMarks = [...(run.lookupMarks ?? []).filter((m) => m.label !== 'Linh vực' && m.untilYear > run.nam), { slot, label: 'Linh vực', untilYear: run.nam + 30 }].slice(-10);
    return 'khong_tick';
  });
}

/** Phần tỉ lệ đột phá của linh vực tại chỗ đang đứng. */
export const dotPhaVuc = (tt, run) => { const w = theGioi(tt); return w && linhVuc(w).trong.has(run.viTri) ? V.dotPha : 0; };

export function giaoDienLinhVuc(tt, mod) {
  mod.ui.addSlot('mapLayer', { id: 'linh_vuc', mount(lop) {
    const g = new tt.pixi.Graphics();
    for (const v of linhVuc(tt.game.env.world).ds) {
      for (const [phan, dam] of LOP) g.circle(v.x, v.y, V.banKinh * phan).fill({ color: MAU, alpha: dam });
      g.circle(v.x, v.y, V.banKinh).stroke({ color: MAU, alpha: 0.75, width: 1.2 });
    }
    lop.addChild(g);
    tt.map.requestRender();
    return () => g.destroy();
  } });
}

/** Phần "Linh vực gần đây" trong bảng Tụ Linh Trận. */
export function veLinhVuc(tt, mod, el, ban) {
  const { kit } = tt.ui;
  const { run } = tt.state();
  const world = tt.game.env.world;
  const { ds, trong } = linhVuc(world);
  const ctx = { run, world, content: tt.content };
  const C = tt.core;
  const phan = `+${Math.round(V.dotPha * 100)}%`;
  const day = trong.get(run.viTri);
  el.append(kit.section({ title: 'Linh vực' }));
  el.append(kit.text({ text: `Vùng tô xanh đậm trên bản đồ. Xung kích ở bất cứ nơi nào trong vùng được ${phan} tỉ lệ đột phá, cộng cả với Tụ Linh Trận.`, variant: 'muted', block: true }));
  if (day) el.append(kit.card({ title: 'Đang trong linh vực', variant: 'gold', text: `Đột phá tại đây ${phan}.` }));
  const tam = C['character/bag'].travelRange(run.nhanVat, tt.content);
  const gan = ds.filter((v) => v !== day).map((v) => ({ ...v, xa: world.distance(run.viTri, v.slot) })).sort((a, b) => a.xa - b.xa).slice(0, V.hien);
  for (const v of gan) {
    const vuong = v.xa > tam ? 'Ngoài tầm đi lại' : !C['world/fog'].isSlotRevealed(ctx, v.slot) ? 'Còn bị mây phủ' : C['world/sea'].seaCrossingBlock(ctx, run, run.viTri, v.slot) ? 'Cách biển' : '';
    const dau = (run.lookupMarks ?? []).some((m) => m.slot === v.slot && m.label === 'Linh vực' && m.untilYear > run.nam);
    el.append(kit.card({
      title: v.ten, text: vuong ? `${vuong}. Đánh dấu rồi đi dần tới.` : 'Đi tới được ngay.',
      buttons: vuong ? [{ text: dau ? 'Đã đánh dấu' : 'Đánh dấu', disabled: dau, onClick: () => tt.game.modAction(mod.id, 'danh_dau_vuc', { slot: v.slot }) }] : [{ text: ban ? 'Đang dở việc khác' : 'Đi tới', disabled: ban, onClick: () => tt.game.travelTo(v.slot) }],
    }));
  }
}
