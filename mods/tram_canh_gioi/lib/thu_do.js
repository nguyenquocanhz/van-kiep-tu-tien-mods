// Thu đồ: các tông môn mở kỳ tuyển đồ. Dùng thế cục "Tông môn tuyển đồ" của game làm lịch, thêm Đại Điển nhiều tông mở cùng lúc,
// thi ba ải để vào tông với cấp bậc cao hơn, và nhận thiếu niên dự tuyển làm đồ đệ.
// modData: daiDien { tu, den, slot: [] }, daNhan { slot: năm mở kỳ đã nhận người }, thi: số ải đã qua.
import * as S from './so.js';

const T = S.THU_DO;
const EV = `ev.${S.ID}_thu_do`;
const THE = 'world.tong_mon_tuyen_do';
const TEN = { pham: 'Tư chất thường', kha: 'Tư chất khá', thien_tai: 'Thiên tài', thien_kieu: 'Thiên kiêu' };
const MO = [
  'Áo vá hai vai, đứng cuối hàng, tay giữ khư khư cái bọc cơm nguội.', 'Đi bộ ba tháng từ quê lên, đế giày mòn thủng.', 'Con nhà thợ rèn, hai bàn tay chai sần, ít nói.',
  'Bị xếp nhầm hàng hai lần vẫn quay lại đứng từ đầu.', 'Cứ nhìn thanh kiếm của ngươi, bị bắt gặp thì quay đi.', 'Vừa chờ vừa nhẩm lại khẩu quyết nghe lỏm được.',
  'Nhường chỗ râm cho đứa nhỏ hơn rồi ra nắng đứng.', 'Trượt kỳ trước, kỳ này lại tới, còn nhớ mặt chủ khảo.', 'Trèo cây xem lôi đài, đoán trúng người thắng cả ba trận.',
];
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const doc = (run) => run?.modData?.[S.ID] ?? {};
const bam = (chu) => { let h = 2166136261; for (const c of chu) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

/** Các kỳ đang mở mà người chơi đã nghe tin. */
export const kyMo = (run) => run.theGioi.dangDien.filter((k) => k.id === THE && k.daBiet && k.denNam > run.nam);
const kyTai = (run) => run.theGioi.dangDien.find((k) => k.id === THE && k.slot === run.viTri && k.denNam > run.nam);
export const laDaiDien = (run, ky) => { const d = doc(run).daiDien; return !!d && d.den > run.nam && d.slot.includes(ky.slot); };

/** Thiếu niên của một kỳ: suy từ hạt giống của kiếp nên mở lại bảng vẫn là những người ấy. */
export function ungVien(run, ky) {
  const goc = `${run.seed}|${ky.slot}|${Math.floor(ky.tuNam * 100)}`;
  const ti = laDaiDien(run, ky) ? T.tiDaiDien : T.ti;
  const dau = Math.floor(bam(`${goc}|mo`) * MO.length);
  return Array.from({ length: T.nguoi }, (_, i) => {
    const r = bam(`${goc}|${i}`);
    const pham = ti.find(([, moc]) => r < moc)[0];
    return { pham, mo: MO[(dau + i) % MO.length], gia: S.giaThuDo(run.nhanVat.canhGioi, pham) };
  });
}

export function dangKyThuDo(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (h, them) => h.setData({ ...h.data(), ...them });
  C['encounter/gate_screen']?.SECT_JOIN_ACTIVITIES?.add(EV); // tông đóng cổng với khách vẫn cho người dự tuyển vào

  mod.addEffect(`${S.ID}_thi`, (v, ctx, _e, h) => {
    if (v === 'vao') { ghi(h, { thi: 0 }); return; }
    if (v === 'dat') { ghi(h, { thi: (h.data()?.thi ?? 0) + 1 }); return; }
    const qua = h.data()?.thi ?? 0;
    ghi(h, { thi: undefined });
    if (!qua) { chay([{ log: 'Ba ải trượt cả ba. Chấp sự trả lại tấm thẻ gỗ, dặn kỳ sau hãy tới.' }], ctx); return; }
    const bac = qua === 3 && ctx.run.nhanVat.canhGioi >= T.canhChanTruyen ? 3 : qua - 1;
    chay([
      { log: `Qua ${qua} trên ba ải.` }, { gia_nhap_mon_phai: { cap_bac: bac } }, { cong_hien: T.congHien[qua] },
      ...(qua === 3 ? [{ add_item: { id: S.idDa('trung'), so: 1 } }, { log: 'Tông chủ sai người mang tới một viên Trung phẩm Đạo Cơ Thạch làm quà nhập môn.' }] : []),
    ], ctx);
  }, { validate: (v) => (['vao', 'dat', 'ket'].includes(v) ? undefined : 'cần vao, dat hoặc ket') });

  mod.addAction('nhan_do', (ctx, { i }, h) => {
    const { run } = ctx;
    if (run.tran || (run.active && run.active.id !== EV)) throw loi('Đang dở việc khác.');
    const ky = kyTai(run);
    if (!ky) throw loi('Nơi này không mở kỳ tuyển đồ.');
    if (h.data()?.daNhan?.[ky.slot] === ky.tuNam) throw loi('Kỳ này ngươi đã nhận một người rồi.');
    if (run.nhanVat.canhGioi < T.canh) throw loi('Từ Trúc Cơ trở lên mới nhận được đồ đệ.');
    const u = ungVien(run, ky)[i];
    if (!u) throw loi('Không có người này.');
    if (run.nhanVat.linhThach < u.gia) throw loi(`Cần ${so(u.gia)} linh thạch.`);
    const D = C['character/disciple'];
    const id = D.makeGenius(ctx);
    if (!id) throw loi('Kiếp này chưa mở việc nhận đồ đệ.');
    const n = run.npc[id];
    n.phamChat = u.pham;
    n.haoCam = Math.max(n.haoCam, T.haoCam);
    const vuong = D.takeDisciple(ctx, id, true); // true: khỏi xét danh tiếng, người ta tới đây để tìm thầy
    if (vuong) throw loi(vuong);
    const mo = new Set(run.theGioi.dangDien.filter((k) => k.id === THE).map((k) => k.slot));
    ghi(h, { daNhan: { ...Object.fromEntries(Object.entries(h.data()?.daNhan ?? {}).filter(([s]) => mo.has(s))), [ky.slot]: ky.tuNam } });
    chay([{ linh_thach: -u.gia }, { log: `Ngươi nộp lễ cho tông môn rồi dắt ${n.ten} rời quảng trường. ${TEN[u.pham]}.` }], ctx);
    return 'khong_tick';
  });

  // Đại Điển: cách nhau ít nhất T.chuKy năm, mấy tông gần nhất mở sơn môn cùng lúc.
  // Không mở giữa lúc bế quan, kẻo ngồi vài chục năm ra thì đã đóng; đợi xuất quan (móc kết thúc sự kiện) mới mở
  const moDaiDien = (ctx, h) => {
    const { run } = ctx;
    if (run.ketThuc || run.nam - (h.data()?.daiDien?.tu ?? -Infinity) < T.chuKy) return;
    const W = C['world/world_sim'];
    const the = ctx.content.theCuc.get(THE);
    if (!the) return;
    const mo = W.candidates(ctx, the)
      .filter((s) => W.inScope(ctx, the, s) && !W.ongoingAt(ctx, THE, s))
      .sort((a, b) => ctx.world.distance(run.viTri, a) - ctx.world.distance(run.viTri, b)).slice(0, T.soTong);
    const den = run.nam + T.keoDai;
    ghi(h, { daiDien: { tu: run.nam, den, slot: mo } });
    for (const s of mo) W.startWorldAffair(ctx, the, s, run.nam, true, den);
    if (mo.length) chay([{ log: `Thu Đồ Đại Điển: ${mo.map((s) => C['world/place_name'].tenNoi(ctx, run, s)).join(', ')} cùng mở sơn môn trong ${T.keoDai} năm. Thiên tài các nơi đều kéo về.` }], ctx);
  };
  mod.addTickHook((ctx, _nam, h) => { if (!ctx.run.active) moDaiDien(ctx, h); });
  mod.addFinishHook((ctx, h) => moDaiDien(ctx, h));
}

export function giaoDienThuDo(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  const veNguoi = (el, run) => {
    const { kit } = tt.ui;
    const ky = kyTai(run);
    if (!ky) return;
    const nv = run.nhanVat;
    if (doc(run).daNhan?.[ky.slot] === ky.tuNam) { el.append(kit.text({ text: 'Kỳ này ngươi đã nhận một người ở đây.', variant: 'muted', block: true })); return; }
    ungVien(run, ky).forEach((u, i) => el.append(kit.card({
      title: TEN[u.pham], subtitle: `Lễ ${so(u.gia)} linh thạch`, variant: u.pham.startsWith('thien') ? 'gold' : 'plain', text: u.mo,
      buttons: [{ text: nv.canhGioi < T.canh ? 'Cần Trúc Cơ' : nv.linhThach < u.gia ? 'Không đủ linh thạch' : 'Nhận làm đồ đệ', disabled: nv.canhGioi < T.canh || nv.linhThach < u.gia, onClick: () => lam('nhan_do', { i }) }],
    })));
  };

  mod.ui.addSlot('encounterHeader', { id: 'thu_do', mount(el, _tt, { id, scene }) {
    if (id !== EV || scene !== 'chon') return;
    const ve = () => { el.replaceChildren(); const { run } = tt.state(); if (run) veNguoi(el, run); };
    ve();
    return tt.subscribe(ve);
  } });

  mod.ui.addPanel({ id: 'thu_do', title: 'Thu Đồ', mount(el) {
    const ve = () => {
      el.replaceChildren();
      const { kit } = tt.ui;
      const { run } = tt.state();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const world = tt.game.env.world;
      const ctx = { run, world, content: tt.content };
      const C = tt.core;
      const ban = !!(run.tran || run.active);
      const con = (nam) => (nam < 1 ? `còn ${Math.max(1, Math.round(nam * 12))} tháng` : `còn ${(Math.round(nam * 10) / 10).toLocaleString('vi-VN')} năm`);
      el.append(kit.text({ text: `Tông môn mở kỳ tuyển đồ thì tới thi ba ải để vào tông, hoặc từ Trúc Cơ chọn một thiếu niên dự tuyển làm đồ đệ. Chừng ${T.chuKy} năm có một lần Thu Đồ Đại Điển, nhiều tông gần ngươi mở cùng lúc và dễ gặp thiên tài hơn.`, variant: 'muted', block: true }));
      const day = kyTai(run);
      if (day) { el.append(kit.section({ title: 'Thiếu niên dự tuyển ở đây' })); veNguoi(el, run); }
      el.append(kit.section({ title: 'Tông môn đang thu đồ' }));
      const tam = C['character/bag'].travelRange(run.nhanVat, tt.content);
      const ds = kyMo(run).filter((k) => k !== day).map((k) => ({ k, xa: world.distance(run.viTri, k.slot) })).sort((a, b) => a.xa - b.xa).slice(0, T.hien);
      if (!ds.length) el.append(kit.empty(day ? 'Không còn nơi nào khác.' : 'Chưa nghe tin tông nào thu đồ.'));
      for (const { k, xa } of ds) {
        const duong = C['world/travel'].travelYears(ctx, k.slot);
        const vuong = xa > tam ? 'Ngoài tầm đi lại' : !C['world/fog'].isSlotRevealed(ctx, k.slot) ? 'Còn bị mây phủ' : C['world/sea'].seaCrossingBlock(ctx, run, run.viTri, k.slot) ? 'Cách biển' : duong > k.denNam - run.nam ? 'Tới nơi thì đã đóng' : '';
        el.append(kit.card({
          title: C['world/place_name'].tenNoi(ctx, run, k.slot), ...(laDaiDien(run, k) ? { stamp: 'Đại Điển' } : {}), text: `Kỳ tuyển đồ ${con(k.denNam - run.nam)}.`,
          buttons: [{ text: vuong || (ban ? 'Đang dở việc khác' : 'Đi tới'), disabled: ban || !!vuong, onClick: () => tt.game.travelTo(k.slot) }],
        }));
      }
    };
    ve();
    return tt.subscribe(ve);
  } });
}
