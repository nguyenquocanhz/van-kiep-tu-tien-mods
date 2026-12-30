// Mỏ Linh Tinh: 20 mỏ trên bản đồ, bốn phẩm Hạ, Trung, Thượng, Cực. Mỏ có trữ lượng, đào cạn thì mạch hồi dần theo năm.
// Vị trí và phẩm suy ra từ bản đồ nên kiếp nào cũng ở chỗ cũ. modData.moTinh: { slot: { con, nam } } của những mỏ đã đào.
import * as S from './so.js';
import { bam, linhVuc, theGioi, danhDau, theDuong } from './linh_vuc.js';

const M = S.MO_TINH;
const so1 = (x) => x.toLocaleString('vi-VN');
const nho = new WeakMap();

/** [{ slot, x, y, ten, pham }], pham là chỉ số trong S.MO_TINH.pham */
export function moTinh(world) {
  let ds = nho.get(world);
  if (ds) return ds;
  const { ds: vuc, trong } = linhVuc(world);
  const hoang = world.slots.filter((s) => !s.an && String(s.dia_danh ?? '').startsWith('hoang:') && !world.info(s.id).theLuc.includes('yeu_toc') && !vuc.some((v) => v.slot === s.id))
    .map((s) => ({ s, b: bam(`mo:${s.id}`) })).sort((a, b) => trong.has(a.s.id) - trong.has(b.s.id) || a.b - b.b).map(({ s }) => s);
  const tong = M.pham.reduce((n, p) => n + p.mo, 0);
  let chon = [];
  for (let cach = M.cach; ; cach = cach > 1 ? cach * 0.8 : 0) { // rải thưa nhất có thể mà vẫn đủ số mỏ
    chon = [];
    for (const s of hoang) if (chon.length < tong && chon.every((c) => Math.hypot(c.x - s.x, c.y - s.y) >= cach)) chon.push(s);
    if (chon.length >= tong || !cach) break;
  }
  const bac = M.pham.flatMap((p, i) => Array(p.mo).fill(i)).reverse(); // bản đồ nhỏ không đủ chỗ thì vẫn có mỏ quý
  ds = chon.map((s, i) => ({ slot: s.id, x: s.x, y: s.y, ten: world.info(s.id).ten, pham: bac[i] }));
  nho.set(world, ds);
  return ds;
}
const conLai = (run, m) => {
  const { tru } = M.pham[m.pham];
  const d = run.modData?.[S.ID]?.moTinh?.[m.slot];
  return d ? Math.min(tru, d.con + (tru * Math.max(0, run.nam - d.nam)) / M.hoi) : tru;
};

export function dangKyMoTinh(tt, mod) {
  const C = tt.core;
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  mod.modify('mapTooltip', ({ slot, value }) => {
    const w = theGioi(tt);
    const m = slot && w && moTinh(w).find((x) => x.slot === slot);
    return m ? [...value, `Mỏ Linh Tinh ${M.pham[m.pham].ten}.`] : value;
  });
  mod.addAction('danh_dau_mo', (ctx, { slot }) => {
    if (!moTinh(ctx.world).some((m) => m.slot === slot)) throw loi('Nơi này không có mỏ Linh Tinh.');
    danhDau(ctx.run, slot, 'Mỏ Linh Tinh');
    return 'khong_tick';
  });
  mod.addAction('dao_tinh', (ctx, { lan }, h) => {
    const { run } = ctx;
    const nv = run.nhanVat;
    if (run.tran || run.active) throw loi('Đang dở việc khác.');
    const m = moTinh(ctx.world).find((x) => x.slot === run.viTri);
    if (!m) throw loi('Nơi này không có mỏ Linh Tinh.');
    const p = M.pham[m.pham];
    if (nv.canhGioi < p.can) throw loi(`Mỏ ${p.ten} cần ${C['kernel/realms'].CANH_GIOI[p.can].ten} mới vào được.`);
    if (nv.thuongThe >= 2) throw loi('Thương thế còn nặng, vào mỏ lúc này là tìm chết.');
    let con = Math.floor(conLai(run, m));
    if (con < 1) throw loi('Mạch mỏ đã cạn, phải chờ linh khí tụ lại.');
    const le = conLai(run, m) - con;
    let duoc = 0;
    let n = 0;
    let sap = false;
    while (n < (lan === 4 ? 4 : 1) && con > 0 && !sap) {
      n++;
      const x = Math.min(con, p.duoc[0] + Math.floor(h.random() * (p.duoc[1] - p.duoc[0] + 1)));
      duoc += x;
      con -= x;
      sap = h.random() < p.sap;
    }
    const d = h.data() ?? {};
    h.setData({ ...d, moTinh: { ...d.moTinh, [m.slot]: { con: con + le, nam: run.nam } } });
    C['kernel/effects'].applyEffects([{ add_item: { id: S.ID_LINH_TINH, so: duoc } },
      { log: `Đào mỏ Linh Tinh ${p.ten} ở ${m.ten} ${n} lần, được ${duoc} viên.${con < 1 ? ' Mạch mỏ đã cạn.' : ''}` },
      ...(sap ? [{ injury: 1 }, { log: 'Hầm sập, ngươi bị thương nhẹ mới bò ra được.' }] : []), { time: M.nam * n }], ctx);
  });
}

export function giaoDienMoTinh(tt, mod) {
  mod.ui.addSlot('mapLayer', { id: 'mo_tinh', mount(lop) {
    const g = new tt.pixi.Graphics();
    for (const m of moTinh(tt.game.env.world)) {
      const { mau } = M.pham[m.pham];
      const r = 7 + m.pham;
      g.poly([m.x, m.y - r, m.x + r, m.y, m.x, m.y + r, m.x - r, m.y]).fill({ color: mau, alpha: 0.6 }).stroke({ color: mau, width: 1.2 });
    }
    lop.addChild(g);
    tt.map.requestRender();
    return () => g.destroy();
  } });
  mod.ui.addPanel({ id: 'mo_tinh', title: 'Mỏ Linh Tinh', mount(el) {
    let loc = -1;
    const ve = () => {
      const { kit } = tt.ui;
      const { run } = tt.state();
      if (!run) { el.replaceChildren(kit.text('Chưa vào kiếp nào.')); return; }
      const world = tt.game.env.world;
      const nv = run.nhanVat;
      const ban = !!(run.tran || run.active);
      const ds = moTinh(world);
      const day = ds.find((m) => m.slot === run.viTri);
      const { CANH_GIOI } = tt.core['kernel/realms'];
      const chu = (m) => { const p = M.pham[m.pham]; return `Còn ${so1(Math.floor(conLai(run, m)))}/${p.tru} viên, mỗi lần đào ${p.duoc.join(' tới ')} viên. Cần ${CANH_GIOI[p.can].ten}.`; };
      const the = [];
      if (day) {
        const p = M.pham[day.pham];
        const vuong = nv.canhGioi < p.can ? `Cần ${CANH_GIOI[p.can].ten}` : ban ? 'Đang dở việc khác' : nv.thuongThe >= 2 ? 'Thương thế còn nặng' : conLai(run, day) < 1 ? 'Mạch mỏ đã cạn' : '';
        the.push(kit.card({ title: `${day.ten}, ${p.ten}`, stamp: 'Ở đây', variant: 'gold', text: `${chu(day)} Mỗi lần mất ${M.nam * 12} tháng, ${Math.round(p.sap * 100)}% sập hầm.`,
          buttons: vuong ? [{ text: vuong, disabled: true }] : [{ text: 'Đào', kind: 'primary', onClick: () => tt.game.modAction(mod.id, 'dao_tinh', { lan: 1 }) }, { text: 'Đào 4 lần', onClick: () => tt.game.modAction(mod.id, 'dao_tinh', { lan: 4 }) }] }));
      }
      const gan = ds.filter((m) => m !== day && (loc < 0 || m.pham === loc)).map((m) => ({ ...m, xa: world.distance(run.viTri, m.slot) })).sort((a, b) => a.xa - b.xa);
      el.replaceChildren(
        kit.text({ text: `${ds.length} mỏ trên bản đồ, đánh dấu bằng hình thoi. Mỏ cạn thì ${M.hoi} năm sau đầy lại.`, variant: 'muted', block: true }),
        ...the,
        kit.actionBar({ buttons: ['Tất cả', ...M.pham.map((p) => p.ten)].map((ten, i) => ({ text: ten, ...(loc === i - 1 ? { kind: 'primary' } : {}), onClick: () => { loc = i - 1; ve(); } })) }),
        ...gan.map((m) => theDuong(tt, mod, run, m, { ban, nhan: 'Mỏ Linh Tinh', lenh: 'danh_dau_mo', ten: `${m.ten}, ${M.pham[m.pham].ten}`, chu: chu(m) })));
    };
    ve();
    return tt.subscribe(ve);
  } });
}
