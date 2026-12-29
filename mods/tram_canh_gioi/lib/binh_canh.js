// Nới bình cảnh: Ngộ Đạo, Hóa Phàm, Hồng Trần Luyện Tâm, Đốn Ngộ Đan. Tiến độ trong modData (ngo, tamDac, hongTran).
import * as S from './so.js';

const EV = `ev.${S.ID}_pha_binh_canh`;
const N = S.NGO;
const AI = ['tai', 'tinh', 'danh', 'sat'];
const TEN = { ngo_dao: 'Ngộ Đạo', hoa_pham: 'Hóa Phàm', hong_tran: 'Hồng Trần Luyện Tâm', don_ngo: 'Đốn Ngộ Đan' };
const doc = (run) => run?.modData?.[S.ID] ?? {};
const phanTram = (x) => `${Math.round(x * 1000) / 10}%`.replace('.', ',');

export const tamDac = (realm, run) => { const t = doc(run).tamDac; return t?.toi === realm ? t.phan : 0; };

/** Đang nới được gì: 'ai' = ải của game, 'dinh' = Đại viên mãn chờ đột phá, undefined = chưa chạm bình cảnh. */
export function choNoi(C, nv) {
  if (nv.canhGioi < 1) return undefined;
  if (C['character/character'].atBottleneck(nv)) return 'ai';
  const day = nv.tieuCanhGioi >= 3 && nv.tuVi >= C['kernel/realms'].tuViCan(nv.canhGioi, nv.tieuCanhGioi);
  return day && nv.canhGioi + 1 < S.TONG ? 'dinh' : undefined;
}

export function dangKyBinhCanh(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (h, them) => h.setData({ ...h.data(), ...them });
  const canCham = (nv) => { if (!choNoi(C, nv)) throw loi('Chưa chạm bình cảnh: tu vi phải đầy tiểu cảnh giới đang đứng.'); };

  const noi = (ctx, h, cach, phan, thongDao) => {
    const nv = ctx.run.nhanVat;
    const loai = choNoi(C, nv);
    if (!loai) return;
    const ai = `${nv.canhGioi}:${nv.tieuCanhGioi}`;
    const cu = h.data()?.ngo;
    const dem = cu?.ai === ai ? cu.dem : {};
    const that = phan * N.lap ** (dem[cach] ?? 0);
    ghi(h, { ngo: { ai, dem: { ...dem, [cach]: (dem[cach] ?? 0) + 1 } } });
    // Hóa Thần đòi "ngộ đạo"; game gốc chỉ cho khi bế quan, ba con đường này cũng mở được
    if (thongDao && nv.canhGioi === 4 && nv.tieuCanhGioi >= 3 && !ctx.run.flags.ngo_dao) {
      ctx.run.flags.ngo_dao = true;
      chay([{ log: 'Một khe sáng hé ra ở phía bên kia bình cảnh. Ngươi đã ngộ đạo, thấy được cửa Hóa Thần.' }], ctx);
    }
    if (loai === 'ai') {
      const vo = C['character/character'].addBottleneckDirect(ctx, that);
      chay([{ log: vo ? `${TEN[cach]}: bình cảnh vỡ tung, chân nguyên tràn qua cửa ải.` : `${TEN[cach]}: bình cảnh lỏng thêm ${phanTram(that)}.` }], ctx);
      return;
    }
    const toi = nv.canhGioi + 1;
    const co = h.data()?.tamDac;
    const truoc = co?.toi === toi ? co.phan : 0;
    const sau = Math.min(N.tamDac, truoc + that * N.tamDac);
    ghi(h, { tamDac: { toi, phan: sau } });
    chay([{ log: `${TEN[cach]}: tâm đắc sâu thêm, tỉ lệ đột phá ${C['kernel/realms'].CANH_GIOI[toi].ten} cộng ${phanTram(sau)}${sau >= N.tamDac ? ' (đã tới trần)' : ''}.` }], ctx);
  };

  mod.addCondition(`${S.ID}_binh_canh`, (v, ctx) => !!choNoi(C, ctx.run.nhanVat) === v, { describe: (v) => (v ? 'cần chạm bình cảnh (tu vi đầy)' : 'chưa chạm bình cảnh') });

  mod.addEffect(`${S.ID}_ngo_dao`, (dat, ctx, _e, h) => {
    canCham(ctx.run.nhanVat);
    chay([{ time: N.nam.ngo_dao }], ctx);
    noi(ctx, h, 'ngo_dao', dat ? N.ngo_dao : N.ngo_dao_hut, dat);
  });
  mod.addEffect(`${S.ID}_hoa_pham`, (_v, ctx, _e, h) => {
    const nv = ctx.run.nhanVat;
    canCham(nv);
    const lanDau = h.data()?.hoaPham !== nv.canhGioi; // đạo tâm chỉ thưởng một lần mỗi cảnh giới
    ghi(h, { hoaPham: nv.canhGioi });
    chay([{ time: N.nam.hoa_pham }, { tam_ma: -3 }, ...(lanDau ? [{ stat: { dao_tam: 1 } }] : [])], ctx);
    noi(ctx, h, 'hoa_pham', N.hoa_pham, true);
  });
  mod.addEffect(`${S.ID}_don_ngo`, (_v, ctx, _e, h) => {
    canCham(ctx.run.nhanVat);
    noi(ctx, h, 'don_ngo', N.don_ngo, true);
  });

  // ---- Hồng Trần Luyện Tâm: ba cửa rút từ bốn ----
  mod.addEffect(`${S.ID}_vao_hong_tran`, (_v, ctx, _e, h) => {
    canCham(ctx.run.nhanVat);
    const ds = [...AI];
    ds.splice(Math.floor(h.random() * ds.length), 1);
    for (let i = ds.length - 1; i > 0; i--) { const j = Math.floor(h.random() * (i + 1)); [ds[i], ds[j]] = [ds[j], ds[i]]; }
    ghi(h, { hongTran: { ds, i: 0, dat: 0 } });
  });
  mod.addCondition(`${S.ID}_hong_tran_toi`, (v, _ctx, h) => { const t = h.data()?.hongTran; return (t ? t.ds[t.i] : 'het') === v; },
    { validate: (v) => (AI.includes(v) || v === 'het' ? undefined : `cần một trong: ${AI.join(', ')}, het`), describe: () => 'chưa tới cửa này' });
  mod.addEffect(`${S.ID}_qua_ai`, (dat, ctx, _e, h) => {
    const t = h.data()?.hongTran;
    if (!t) return;
    const sau = { ...t, i: t.i + 1, dat: t.dat + (dat ? 1 : 0) };
    if (sau.i < sau.ds.length) { ghi(h, { hongTran: sau }); return; }
    ghi(h, { hongTran: undefined });
    const nv = ctx.run.nhanVat;
    const tron = sau.dat === sau.ds.length;
    const chuong = tron && C['character/character'].activeObstacle(nv);
    chay([{ time: N.nam.hong_tran }, { log: `Ba cửa hồng trần, ngươi vượt được ${sau.dat}.` }, ...(sau.dat ? [] : [{ tam_ma: 2 }]), ...(chuong ? [{ break_obstacle: chuong }] : [])], ctx);
    noi(ctx, h, 'hong_tran', N.hong_tran[sau.dat], tron);
  });
}

export function giaoDienBinhCanh(tt, mod) {
  mod.ui.addSlot('encounterHeader', { id: 'binh_canh', mount(el, _tt, { id }) {
    if (id !== EV) return;
    const run = tt.state().run;
    const nv = run.nhanVat;
    const C = tt.core;
    const loai = choNoi(C, nv);
    let ti = 0;
    let chu = 'Chưa chạm bình cảnh, tu luyện cho đầy tu vi rồi quay lại.';
    if (loai === 'ai') {
      ti = Math.min(1, (nv.binhCanh ?? 0) / C['character/character'].binhCanhThreshold(nv));
      chu = `Bình cảnh đã lỏng ${phanTram(ti)}`;
    } else if (loai) {
      const co = tamDac(nv.canhGioi + 1, run);
      ti = co / N.tamDac;
      chu = `Tâm đắc đột phá ${C['kernel/realms'].CANH_GIOI[nv.canhGioi + 1].ten}: +${phanTram(co)} (tối đa ${phanTram(N.tamDac)})`;
    }
    const khung = document.createElement('div');
    khung.style.cssText = 'border:1px solid var(--vien-hud);padding:8px 12px;margin-bottom:8px';
    const dong = document.createElement('div');
    dong.textContent = chu;
    khung.append(dong);
    if (loai) {
      const vach = document.createElement('div');
      vach.style.cssText = 'height:6px;margin-top:6px;background:rgba(0,0,0,.14)';
      const day = document.createElement('div');
      day.style.cssText = `height:100%;width:${ti * 100}%;background:#8c1c1c`;
      vach.append(day);
      khung.append(vach);
    }
    el.append(khung);
  } });
}
