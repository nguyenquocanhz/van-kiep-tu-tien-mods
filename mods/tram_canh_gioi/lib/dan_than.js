// Đan Thần: tích đủ mẻ thành ở bậc Đan thánh rồi độ đan kiếp. Tiến độ trong modData (danThan: { me, xong }).
import * as S from './so.js';
import { LINH_TINH } from './noi_dung.js';

const D = S.DAN_THAN;
const NGHE = 'luyen_dan';
const THANH = ['ha', 'trung', 'thuong', 'cuc'];
const doc = (run) => ({ me: 0, xong: false, ...run?.modData?.[S.ID]?.danThan });
const laThanh = (run) => (run?.nhanVat.nghe?.[NGHE]?.bac ?? -1) >= D.bacGoc;
export const laDanThan = (run) => doc(run).xong && laThanh(run);

/** Dòng trong bảng nhân vật; chưa tới Đan thánh thì chưa hiện. */
export const dongDanThan = (run) => {
  if (!laThanh(run)) return [];
  const d = doc(run);
  return [{ key: `${S.ID}_dan_than`, label: 'Đan đạo', value: d.xong ? 'Đan Thần' : `Đan thánh, đan ý ${d.me}/${D.me}` }];
};

export function dangKyDanThan(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const lay = (h) => ({ me: 0, xong: false, ...h.data()?.danThan });
  const ghi = (h, d) => h.setData({ ...h.data(), danThan: d });
  const thieu = (ctx, d) => {
    const nv = ctx.run.nhanVat;
    if (d.xong) return 'đã là Đan Thần';
    if (!laThanh(ctx.run)) return 'phải là Đan thánh trước';
    if (nv.canhGioi < D.canh) return 'phải từ Hóa Thần trở lên';
    if (d.me < D.me) return `đan ý mới ${d.me}/${D.me}`;
    if ((nv.tuiDo[LINH_TINH] ?? 0) < D.tinh) return `cần ${D.tinh} Linh Tinh`;
    return undefined;
  };
  mod.addCondition(`${S.ID}_du_dan_kiep`, (v, ctx, h) => !thieu(ctx, lay(h)) === v,
    { describe: () => `cần là Đan thánh cảnh giới Hóa Thần, luyện thành ${D.me} mẻ đan sau khi lên Đan thánh, có ${D.tinh} Linh Tinh; chưa là Đan Thần` });

  mod.addEffect(`${S.ID}_dan_kiep`, (dat, ctx, _e, h) => {
    const d = lay(h);
    const chan = thieu(ctx, d);
    if (chan) throw loi(`Chưa dẫn được đan kiếp: ${chan}.`);
    chay([{ remove_item: { id: LINH_TINH, so: D.tinh } }], ctx);
    if (!dat) {
      ghi(h, { ...d, me: d.me - D.hut });
      chay([{ injury: 1 }, { log: `Lò nổ giữa đan kiếp, ngươi bị thương nhẹ, đan ý còn ${d.me - D.hut}/${D.me}.` }], ctx);
      return;
    }
    ghi(h, { ...d, xong: true });
    chay([{ stat: D.chiSo }, { [`${S.ID}_tu_vi`]: D.tuVi },
      { log: 'Đan kiếp tan, đan hương bay khắp trăm dặm. Ngươi đã là Đan Thần: tỉ lệ hỏng còn một nửa, dễ ra Thượng phẩm hơn, mỗi mẻ thành được thêm một viên.' }], ctx);
  });

  // Mỗi mẻ thành: chưa là Đan Thần thì góp đan ý, là Đan Thần thì thêm một viên
  mod.addAction('me_dan', (ctx, { recipe }, h) => {
    if (!laThanh(ctx.run)) return 'khong_tick';
    const d = lay(h);
    if (!d.xong) {
      if (d.me >= D.me) return 'khong_tick';
      ghi(h, { ...d, me: d.me + 1 });
      if (d.me + 1 === D.me) chay([{ log: 'Đan ý đã tròn. Tới Đan Thần Đỉnh, ngươi có thể dẫn đan kiếp.' }], ctx);
      return 'khong_tick';
    }
    const ra = ctx.content.donPhuong.get(recipe)?.ra;
    if (ra) chay([{ add_item: { id: ra, so: 1 } }], ctx);
    return 'khong_tick';
  });

  mod.modify('craftDistribution', ({ profession, value }) => {
    if (tt.phase !== 'ready' || profession !== NGHE || !laDanThan(tt.state().run)) return value;
    const v = { ...value };
    const bot = (v.hong + v.hong_nang) * (1 - D.hong);
    v.hong *= D.hong;
    v.hong_nang *= D.hong;
    v.trung += bot;
    for (const k of ['ha', 'trung']) { v.thuong += v[k] * D.thuong; v[k] *= 1 - D.thuong; }
    return v;
  });
}

export function ngheMeDan(tt, mod) {
  tt.on('craft', ({ recipe, result, profession, kind }) => {
    if (kind === 'batch' && profession === NGHE && THANH.includes(result)) tt.game.modAction(mod.id, 'me_dan', { recipe });
  });
}
