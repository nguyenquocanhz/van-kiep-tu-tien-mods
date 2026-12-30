// Linh địa: dò nơi linh khí đậm đặc, bày Tụ Linh Trận ở đó để tăng tỉ lệ đột phá khi xung kích tại chỗ.
// modData: linhDia [{ slot, noi, khi }], tuLinh { slot, noi, khi, bac } (mỗi lúc một trận).
import * as S from './so.js';
import { veLinhVuc } from './linh_vuc.js';

const so = (x) => Math.round(x).toLocaleString('vi-VN');
const pt = (x) => `${(Math.round(x * 1000) / 10).toLocaleString('vi-VN')}%`;
const chuKhi = (khi) => `${S.tenKhi(khi)} (${(Math.round(khi * 10) / 10).toLocaleString('vi-VN')}/${S.TU_LINH.khiMax})`;
const doc = (run) => run?.modData?.[S.ID] ?? {};

/** Phần tỉ lệ đột phá trận đang cho; chỉ có khi đứng đúng nơi bày. */
export const tuLinh = (run) => { const t = doc(run).tuLinh; return t && run.viTri === t.slot ? S.themTuLinh(t.bac, t.khi) : 0; };

export function dangKyLinhDia(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ranh = (ctx) => { if (ctx.run.tran || ctx.run.active) throw loi('Đang dở việc khác.'); };
  const Q = C['world/spirit_qi'];
  const ten = (ctx, slot) => C['world/place_name'].tenNoi(ctx, ctx.run, slot);

  mod.addAction('do_linh', (ctx, _a, h) => {
    ranh(ctx);
    const { run, world } = ctx;
    const nv = run.nhanVat;
    const tam = Q.qiSenseRadius(nv, ctx.content);
    if (!(tam > 0)) throw loi('Phàm nhân chưa cảm được linh khí, phải dẫn khí nhập thể trước.');
    const gia = Math.round(S.TU_LINH.giaDo * S.giaDan(nv.canhGioi, 'tho'));
    if (nv.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch mua Tầm Linh Phù.`);
    const ds = world.slotsNear(run.viTri, tam)
      .filter((s) => s.id !== run.viTri && !s.an && !String(s.dia_danh ?? '').startsWith('yeu:')) // sào huyệt yêu tộc thì không ngồi yên được
      .map((s, i) => ({ slot: s.id, khi: Q.spiritQi(ctx, s.id), i })) // i: thứ tự gần trước xa sau
      .sort((a, b) => b.khi - a.khi || a.i - b.i)
      .slice(0, S.TU_LINH.hien)
      .map(({ slot, khi }) => ({ slot, khi, noi: ten(ctx, slot) }));
    if (!ds.length) throw loi('Trong tầm cảm ứng không có nơi nào.');
    h.setData({ ...h.data(), linhDia: ds });
    const nhan = 'Linh địa';
    run.lookupMarks = [...(run.lookupMarks ?? []).filter((m) => m.label !== nhan && m.untilYear > run.nam), { slot: ds[0].slot, label: nhan, untilYear: run.nam + 5 }].slice(-10);
    chay([{ linh_thach: -gia }, { log: `Tầm Linh Phù cháy hết, tàn tro bay về phía ${ds[0].noi}: linh khí ${S.tenKhi(ds[0].khi).toLowerCase()}.` }], ctx);
    return 'khong_tick';
  });

  mod.addAction('bay_tran', (ctx, _a, h) => {
    ranh(ctx);
    const { run } = ctx;
    const nv = run.nhanVat;
    if (nv.canhGioi < 1) throw loi('Phải từ Luyện Khí mới bày được trận.');
    const cu = h.data()?.tuLinh;
    const bac = cu?.slot === run.viTri ? cu.bac : 0;
    if (bac >= S.TU_LINH.toiDa) throw loi('Tụ Linh Trận ở đây đã tới bậc cao nhất.');
    const gia = S.giaTuLinh(nv.canhGioi, bac);
    if (nv.linhThach < gia.tien) throw loi(`Cần ${so(gia.tien)} linh thạch.`);
    if ((nv.tuiDo[S.ID_LINH_TINH] ?? 0) < gia.tinh) throw loi(`Cần ${gia.tinh} Linh Tinh.`);
    const khi = Q.spiritQi(ctx, run.viTri);
    const t = { slot: run.viTri, noi: ten(ctx, run.viTri), khi, bac: bac + 1 };
    h.setData({ ...h.data(), tuLinh: t });
    chay([{ linh_thach: -gia.tien }, ...(gia.tinh ? [{ remove_item: { id: S.ID_LINH_TINH, so: gia.tinh } }] : []),
      { log: `Tụ Linh Trận bậc ${t.bac} sáng lên ở ${t.noi}. Xung kích tại đây được thêm ${pt(S.themTuLinh(t.bac, khi))} tỉ lệ đột phá.` }], ctx);
    return 'khong_tick';
  });

  // Đột phá thành công thì trận hút cạn mà tan; thất bại thì trận còn nguyên
  C['progress/breakthrough_hooks'].afterPlayerBreakthrough.push((ctx) => {
    const { tuLinh: t, ...con } = doc(ctx.run);
    if (!t || t.slot !== ctx.run.viTri) return;
    (ctx.run.modData ??= {})[S.ID] = con;
    chay([{ log: `Linh khí dồn hết vào người ngươi, Tụ Linh Trận ở ${t.noi} cháy sáng một lần cuối rồi tan.` }], ctx);
  });
}

export function giaoDienLinhDia(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  const { CANH_GIOI } = tt.core['kernel/realms'];
  mod.ui.addPanel({ id: 'linh_dia', title: 'Tụ Linh Trận', mount(el) {
    const ve = () => {
      el.replaceChildren();
      const { kit } = tt.ui;
      const { run } = tt.state();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const nv = run.nhanVat;
      const d = doc(run);
      const ban = !!(run.tran || run.active);
      const t = d.tuLinh;
      const day = t?.slot === run.viTri;
      const toi = CANH_GIOI[nv.canhGioi + 1]?.ten;
      el.append(kit.text({ text: `Bày trận ở nơi linh khí đặc rồi xung kích ngay tại đó${toi ? ` để lên ${toi}` : ''}. Mỗi lúc chỉ giữ được một trận. Đột phá thành thì trận tan, hỏng thì trận còn.`, variant: 'muted', block: true }));

      const bac = day ? t.bac : 0;
      const gia = S.giaTuLinh(nv.canhGioi, bac);
      const tinh = nv.tuiDo[S.ID_LINH_TINH] ?? 0;
      const het = bac >= S.TU_LINH.toiDa;
      const thieu = nv.linhThach < gia.tien || tinh < gia.tinh;
      el.append(kit.card({
        title: day ? `Trận bậc ${bac}/${S.TU_LINH.toiDa}` : 'Nơi ngươi đang đứng', variant: day ? 'gold' : 'plain',
        text: day ? `${t.noi}, linh khí ${chuKhi(t.khi).toLowerCase()}. Đột phá tại đây +${pt(S.themTuLinh(bac, t.khi))}.` : `Chưa có trận.${t ? ` Trận bậc ${t.bac} của ngươi ở ${t.noi} sẽ tan nếu bày trận mới ở đây.` : ''}`,
        mount: (o) => { if (!het) o.append(kit.row({ label: `Lên bậc ${bac + 1}`, value: `${so(gia.tien)} linh thạch${gia.tinh ? `, ${gia.tinh} Linh Tinh` : ''}` })); },
        buttons: het ? [] : [{ text: nv.canhGioi < 1 ? 'Cần Luyện Khí' : ban ? 'Đang dở việc khác' : thieu ? 'Không đủ vật liệu' : day ? 'Nâng trận' : 'Bày trận', kind: 'primary', disabled: ban || thieu || nv.canhGioi < 1, onClick: () => lam('bay_tran') }],
      }));
      if (t && !day) el.append(kit.actionBar({ buttons: [{ text: `Về trận ở ${t.noi}`, disabled: ban, onClick: () => tt.game.travelTo(t.slot) }] }));

      el.append(kit.section({ title: 'Linh địa quanh đây' }));
      const giaDo = Math.round(S.TU_LINH.giaDo * S.giaDan(nv.canhGioi, 'tho'));
      el.append(kit.actionBar({ buttons: [{ text: nv.canhGioi < 1 ? 'Cần Luyện Khí' : ban ? 'Đang dở việc khác' : nv.linhThach < giaDo ? 'Không đủ linh thạch' : `Dò linh khí (${so(giaDo)})`, disabled: ban || nv.linhThach < giaDo || nv.canhGioi < 1, onClick: () => lam('do_linh') }] }));
      if (!d.linhDia?.length) el.append(kit.empty('Chưa dò lần nào.'));
      for (const x of d.linhDia ?? []) {
        const o = x.slot === run.viTri;
        el.append(kit.card({
          title: x.noi, ...(o ? { stamp: 'Ở đây' } : {}), text: `Linh khí ${chuKhi(x.khi).toLowerCase()}. Trận bậc ${S.TU_LINH.toiDa} ở đây cho +${pt(S.themTuLinh(S.TU_LINH.toiDa, x.khi))}.`,
          buttons: o ? [] : [{ text: 'Đi tới', disabled: ban, onClick: () => tt.game.travelTo(x.slot) }],
        }));
      }
      veLinhVuc(tt, mod, el, ban);
    };
    ve();
    return tt.subscribe(ve);
  } });
}
