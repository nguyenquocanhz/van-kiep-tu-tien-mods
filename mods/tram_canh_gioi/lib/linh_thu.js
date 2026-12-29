// Linh thú khế ước: vào mọi trận như một đồng minh. Tiến độ trong modData: thuNuoi { id: { tang, luc, mach } }, thuTheo id.
import * as S from './so.js';
import { ID_LINH_TINH as LINH_TINH } from './so.js';
import { tuBao } from './phap_bao.js';

const L = S.LINH_THU;
const so = (x) => Math.round(x).toLocaleString('vi-VN');
export const idThu = (k) => `enemy.${S.ID}_thu_${k}`;
/** goc: quái gốc để mượn khuôn và tranh. */
export const THU = {
  quy: { ten: 'Đà Sơn Linh Quy', vai: 'đỡ đòn', he: ['tho', 'thuy'], goc: 'phu_nhac_quy', chieu: ['chieu.quy_giap_thu', 'chieu.boi_son_tran_hai', 'chieu.vo'], mo: 'Trên mai có một ngọn núi con, mùa xuân còn nở hoa.' },
  ho: { ten: 'Xích Tiêu Hổ', vai: 'công mạnh', he: ['hoa'], goc: 'phan_son_ho', chieu: ['chieu.ho_phac_sat', 'chieu.hoa_toan_phun', 'chieu.ho_uy_ap'], mo: 'Ngủ thì hiền như mèo, chỉ có chiếu là cháy.' },
  loan: { ten: 'Thúy Vũ Loan', vai: 'hồi phục', he: ['moc'], goc: 'thanh_loan', chieu: ['chieu.thanh_loan_vu_tien', 'chieu.thanh_loan_hoi_xuan', 'chieu.thanh_loan_minh'], mo: 'Hót một tiếng, cành khô nhú lộc.' },
  bao: { ten: 'Tử Tiêu Báo', vai: 'đánh nhanh', he: ['loi'], goc: 'tu_dien_bao_vuong', chieu: ['chieu.loi_van_trao', 'chieu.phong_anh_tap', 'chieu.loi_bao_pha'], mo: 'Chạy trước tiếng sấm nửa nhịp.' },
  bang: { ten: 'Kim Vũ Bằng', vai: 'đánh cả đám', he: ['kim', 'phong'], goc: 'liet_khong_ung', chieu: ['chieu.ung_bo_nhao', 'chieu.bang_phong_nhan', 'chieu.phong_anh_tap'], mo: 'Lông rụng xuống cắm ngập đá.' },
  tuyet: { ten: 'Tuyết Ảnh Hồ', vai: 'quấy rối', he: ['bang'], goc: 'thien_huyen_ho', chieu: ['chieu.huyen_hoa', 'chieu.ho_huyen_canh', 'chieu.bang_phach_han_quang'], mo: 'Dấu chân nó luôn đi ngược hướng nó tới.' },
};

const doc = (run) => run?.modData?.[S.ID] ?? {};
const tangChu = (nv) => nv.canhGioi * 4 + Math.min(3, nv.tieuCanhGioi);
export const giaAn = (tang) => Math.max(2, Math.round(S.giaDan(Math.floor(tang / 4), 'tho') * L.giaAn));
export const giaMuaThu = (cg) => S.giaDan(cg, 'tho') * L.mua;
export const sucThu = (run, t) => (L.suc + L.mach * t.mach) * (1 + tuBao(run, 'linhThu'));

/** Cộng linh lực, tự lên tầng, dừng ở tầng của chủ. Trả bản mới. */
export function lon(t, n, tran) {
  const ra = { ...t, luc: t.luc + n };
  while (ra.luc >= L.can && ra.tang < tran) { ra.luc -= L.can; ra.tang++; }
  if (ra.tang >= tran) ra.luc = Math.min(ra.luc, L.can - 1);
  return ra;
}

export function dangKyLinhThu(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const tenTang = (t) => `${C['kernel/realms'].CANH_GIOI[Math.floor(t / 4)].ten} tầng ${t % 4 + 1}`;
  const ghi = (h, k, t, them) => h.setData({ ...h.data(), thuNuoi: { ...h.data()?.thuNuoi, [k]: t }, ...them });
  const nhan = (ctx, h, k) => {
    const nv = ctx.run.nhanVat;
    const t = { tang: Math.max(0, tangChu(nv) - 4), luc: 0, mach: 0 };
    ghi(h, k, t, h.data()?.thuTheo ? {} : { thuTheo: k });
    chay([{ log: `${THU[k].ten} nhỏ một giọt máu lên tay ngươi, khế ước đã thành (${tenTang(t.tang)}). Nuôi lớn trong nút Mod → Linh Thú.` }], ctx);
  };
  const la = { validate: (v) => (THU[v] ? undefined : `cần một trong: ${Object.keys(THU).join(', ')}`) };
  mod.addCondition(`${S.ID}_chua_co_thu`, (v, _ctx, h) => !h.data()?.thuNuoi?.[v], { ...la, describe: () => 'đã theo ngươi rồi' });
  mod.addEffect(`${S.ID}_mua_thu`, (k, ctx, _e, h) => {
    if (h.data()?.thuNuoi?.[k]) throw loi(`${THU[k].ten} đã theo ngươi rồi.`);
    const gia = giaMuaThu(ctx.run.nhanVat.canhGioi);
    if (ctx.run.nhanVat.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }], ctx);
    nhan(ctx, h, k);
  }, la);
  mod.addEffect(`${S.ID}_nhat_thu`, (_v, ctx, _e, h) => {
    const con = Object.keys(THU).filter((k) => !h.data()?.thuNuoi?.[k]);
    if (con.length) nhan(ctx, h, con[Math.floor(h.random() * con.length)]);
    else chay([{ add_item: { id: LINH_TINH, so: 5 } }, { log: 'Trứng đã nở từ lâu, trong tổ còn năm viên Linh Tinh.' }], ctx);
  });

  mod.setBalance({ 'combat.ALLY_LOOT_SHARE': 0 }); // linh thú không đòi chia chiến lợi phẩm
  // ---- Vào trận: thêm vào yêu cầu trận, chạy cả lúc game chỉ xem trước nên không ghi gì ở đây ----
  C['combat/combat'].combatRequestHooks.push((ctx, req) => {
    const d = doc(ctx.run);
    const t = d.thuNuoi?.[d.thuTheo];
    const k = d.thuTheo;
    if (!t || !THU[k] || req.coLuat || req.xem || req.enemyId === 'tam_ma') return; // tỉ thí có luật và tâm ma thì tự đánh
    if (req.dongMinh?.some((x) => x.id === idThu(k))) return;
    const tang = Math.min(t.tang, tangChu(ctx.run.nhanVat));
    (req.dongMinh ??= []).push({ id: idThu(k), ten: THU[k].ten, canhGioi: Math.floor(tang / 4), tieuCanhGioi: tang % 4, he: THU[k].he[0], loai: 'yeu_thu', chieu: THU[k].chieu, power: sucThu(ctx.run, t) });
  });
  // Thắng trận thì lớn; đã chạm tầng của chủ thì thôi
  C['combat/combat'].sauThangTran.push((ctx, enemy, muc) => {
    const d = doc(ctx.run);
    const t = d.thuNuoi?.[d.thuTheo];
    if (!t) return;
    const tran = tangChu(ctx.run.nhanVat);
    if (t.tang >= tran) return;
    const goc = (enemy?.canh_gioi ?? 0) < Math.floor(t.tang / 4) ? L.thangYeu : muc === 'boss' || muc === 'tinh_anh' ? L.thangManh : L.thang;
    const moi = lon(t, goc * (tran - t.tang >= L.duoi ? L.duoiHe : 1), tran);
    ctx.run.modData[S.ID] = { ...d, thuNuoi: { ...d.thuNuoi, [d.thuTheo]: moi } };
    if (moi.tang > t.tang) chay([{ log: `${THU[d.thuTheo].ten} nuốt tàn khí sau trận, lên ${tenTang(moi.tang)}.` }], ctx);
  });

  const dang = (h) => { const d = h.data() ?? {}; const t = d.thuNuoi?.[d.thuTheo]; if (!t) throw loi('Chưa có linh thú đi theo.'); return [d.thuTheo, t]; };
  mod.addAction('thu_an', (ctx, { het }, h) => {
    const nv = ctx.run.nhanVat;
    const [k, dau] = dang(h);
    const tran = tangChu(nv);
    if (dau.tang >= tran) throw loi(`${THU[k].ten} đã lớn ngang ngươi, phải chờ ngươi tiến thêm.`);
    let t = dau;
    let tien = 0;
    do {
      const gia = giaAn(t.tang);
      if (nv.linhThach < tien + gia) break;
      tien += gia;
      t = lon(t, L.an, tran);
    } while (het && t.tang < tran);
    if (!tien) throw loi(`Cần ${so(giaAn(dau.tang))} linh thạch mua linh quả.`);
    ghi(h, k, t);
    chay([{ linh_thach: -tien }, { log: `${THU[k].ten} ăn hết ${so(tien)} linh thạch linh quả${t.tang > dau.tang ? `, lên ${tenTang(t.tang)}` : ''}.` }], ctx);
    return 'khong_tick';
  });
  mod.addAction('thu_mach', (ctx, _a, h) => {
    const [k, t] = dang(h);
    if (t.mach >= L.machMax) throw loi('Huyết mạch đã khai tới tận cùng.');
    const gia = S.giaMach(t.mach);
    if ((ctx.run.nhanVat.tuiDo[LINH_TINH] ?? 0) < gia) throw loi(`Cần ${gia} Linh Tinh.`);
    ghi(h, k, { ...t, mach: t.mach + 1 });
    chay([{ remove_item: { id: LINH_TINH, so: gia } }, { log: `Huyết mạch ${THU[k].ten} khai tới bậc ${t.mach + 1}/${L.machMax}, sức đánh và khí huyết đều tăng.` }], ctx);
    return 'khong_tick';
  });
  mod.addAction('thu_chon', (_ctx, { k }, h) => {
    if (k && !h.data()?.thuNuoi?.[k]) throw loi('Chưa có linh thú này.');
    h.setData({ ...h.data(), thuTheo: k || undefined });
    return 'khong_tick';
  });
}

export const dongThu = (run, tt) => {
  const d = doc(run);
  const t = d.thuNuoi?.[d.thuTheo];
  return t ? [{ key: `${S.ID}_thu`, label: 'Linh thú', value: `${THU[d.thuTheo].ten}, ${tt.core['kernel/realms'].CANH_GIOI[Math.floor(t.tang / 4)].ten} tầng ${t.tang % 4 + 1}` }] : [];
};

export function giaoDienLinhThu(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  mod.ui.addPanel({ id: 'linh_thu', title: 'Linh Thú', mount(el) {
    const { kit } = tt.ui;
    const ve = () => {
      el.replaceChildren();
      const run = tt.state().run;
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const { thuNuoi = {}, thuTheo } = doc(run);
      const tran = tangChu(run.nhanVat);
      const ten = (t) => `${tt.core['kernel/realms'].CANH_GIOI[Math.floor(t / 4)].ten} tầng ${t % 4 + 1}`;
      el.append(kit.text({ text: 'Mỗi lúc một con đi theo, tự vào mọi trận trừ tỉ thí có luật và tâm ma. Thắng trận thì lớn thêm; không lớn quá cảnh giới của ngươi.', variant: 'muted', block: true }));
      for (const [k, x] of Object.entries(THU)) {
        const t = thuNuoi[k];
        if (!t) { el.append(kit.card({ title: x.ten, subtitle: x.vai, variant: 'muted', text: `${x.mo} Mua ở Linh Thú Viên trong thành trấn, hoặc gặp trứng ngoài hoang dã.` })); continue; }
        const theo = k === thuTheo;
        const day = t.tang >= tran;
        el.append(kit.card({
          title: x.ten, subtitle: `${x.vai}, ${ten(t.tang)}`, variant: theo ? 'gold' : 'plain', ...(theo ? { stamp: 'Đi theo' } : {}),
          text: `Huyết mạch ${t.mach}/${L.machMax}, sức bằng ${Math.round(sucThu(run, t) * 100)}% một đồng minh cùng cảnh giới.`,
          mount: (o) => {
            const url = tt.assets?.get('enemy', idThu(k));
            if (url) { const anh = document.createElement('img'); anh.src = url; anh.alt = ''; anh.style.cssText = 'float:right;width:72px;height:72px;object-fit:cover;margin:0 0 4px 8px'; o.append(anh); }
            o.append(kit.progress({ value: t.luc, max: L.can, label: day ? 'Đã lớn ngang chủ' : 'Linh lực', showValue: !day, tone: 'gold' }));
          },
          buttons: theo ? [
            { text: `Cho ăn (${so(giaAn(t.tang))})`, disabled: day || !!run.tran, onClick: () => lam('thu_an') },
            { text: 'Cho ăn hết', disabled: day || !!run.tran, onClick: () => lam('thu_an', { het: true }) },
            { text: t.mach >= L.machMax ? 'Huyết mạch tột bậc' : `Khai mạch (${S.giaMach(t.mach)} Linh Tinh)`, disabled: t.mach >= L.machMax || !!run.tran, onClick: () => lam('thu_mach') },
            { text: 'Cho nghỉ', disabled: !!run.tran, onClick: () => lam('thu_chon') },
          ] : [{ text: 'Cho đi theo', disabled: !!run.tran, onClick: () => lam('thu_chon', { k }) }],
        }));
      }
    };
    ve();
    return tt.subscribe(ve);
  } });
  mod.ui.addSlot('encounterHeader', { id: 'gia_thu', mount(el, _tt, { id }) {
    const run = tt.state().run;
    if (run && id === `ev.${S.ID}_linh_thu_vien`) el.append(tt.ui.kit.row({ label: 'Giá mỗi con, theo cảnh giới', value: `${so(giaMuaThu(run.nhanVat.canhGioi))} linh thạch` }));
  } });
}
