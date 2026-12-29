// Pháp bảo nuôi cấp. Tiến độ trong modData: bao { id: cấp }, deo [id].
import * as S from './so.js';
import { ID_LINH_TINH as LINH_TINH } from './so.js';

const P = S.PHAP_BAO;
const phan = (x) => `${(Math.round(x * 1000) / 10).toLocaleString('vi-VN')}%`;
const so = (x) => Math.round(x).toLocaleString('vi-VN');
// `he` nhân với hệ số cấp; hoThe cộng thẳng vào hộ thể, tuVi và linhThu do luat.js và linh_thu.js đọc
export const BAO = {
  chung: { ten: 'Trấn Nhạc Chung', mo: 'Chuông đồng không quai. Gõ một tiếng, đất dưới chân nặng thêm một phần.', he: { maxHp: 1, hoThe: 0.1 } },
  ky: { ten: 'Ly Hỏa Kỳ', mo: 'Lá cờ cháy mãi không hết, tro bay lên lại dệt thành cờ.', he: { spellPower: 0.7 } },
  an: { ten: 'Phá Quân Ấn', mo: 'Ấn đá mẻ một góc. Góc ấy nằm lại trong ngực một vị tướng.', he: { bodyPower: 1, maxHp: 0.3 } },
  ho: { ten: 'Tụ Nguyên Hồ', mo: 'Bầu rượu cũ, rót linh khí vào bao nhiêu cũng chưa thấy đầy.', he: { spiritMax: 0.6, spiritPerTurn: 0.6, tuVi: 0.25 } },
  kinh: { ten: 'Minh Tâm Kính', mo: 'Soi vào không thấy mặt mình, chỉ thấy điều mình sắp làm.', he: { speed: 0.3, sense: 0.4, linhThu: 0.5 } },
};
const TEN_HE = { maxHp: 'khí huyết', spellPower: 'pháp lực', bodyPower: 'quyền kình', spiritMax: 'linh lực', spiritPerTurn: 'hồi linh lực', speed: 'thân pháp', sense: 'thần thức', hoThe: 'hộ thể', tuVi: 'tu vi nhận được', linhThu: 'sức linh thú' };

const doc = (run) => run?.modData?.[S.ID] ?? {};
export const tacDung = (id, cap) => Object.entries(BAO[id].he).map(([k, x]) => `${TEN_HE[k]} +${phan(S.heBao(cap) * x)}`).join(', ');
/** Tổng phần cộng của một chỉ số từ các pháp bảo đang mang. */
export function tuBao(run, k) {
  const { bao, deo } = doc(run);
  return (deo ?? []).reduce((t, id) => t + (bao?.[id] && BAO[id] ? S.heBao(bao[id]) * (BAO[id].he[k] ?? 0) : 0), 0);
}
/** Áp lên bảng chỉ số chiến đấu, sau mọi phần khác của mod. */
export function bangBao(run, sheet, giapMax) {
  if (!doc(run).deo?.length) return sheet;
  const ra = { ...sheet };
  for (const k of ['maxHp', 'spellPower', 'bodyPower', 'spiritMax', 'spiritPerTurn', 'speed', 'sense']) {
    const b = tuBao(run, k);
    if (b && ra[k] !== undefined) ra[k] = Number.isInteger(ra[k]) ? Math.round(ra[k] * (1 + b)) : ra[k] * (1 + b);
  }
  const giap = tuBao(run, 'hoThe');
  if (giap) ra.guard = Math.max(ra.guard, Math.min(giapMax, ra.guard + giap));
  return ra;
}
export const giaMuaBao = (cg) => S.giaDan(cg, 'tho') * P.mua;

export function dangKyPhapBao(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const lay = (h) => ({ ...h.data(), bao: { ...h.data()?.bao }, deo: [...(h.data()?.deo ?? [])] });
  const nhan = (ctx, h, id) => {
    const d = lay(h);
    d.bao[id] = 1;
    if (d.deo.length < P.toiDa) d.deo.push(id);
    h.setData(d);
    chay([{ log: `Ngươi có được ${BAO[id].ten}: ${tacDung(id, 1)}. Nuôi cấp trong nút Mod → Pháp Bảo.` }], ctx);
  };
  const la = { validate: (v) => (BAO[v] ? undefined : `cần một trong: ${Object.keys(BAO).join(', ')}`) };
  mod.addCondition(`${S.ID}_chua_co_bao`, (v, _ctx, h) => !h.data()?.bao?.[v], { ...la, describe: () => 'đã có rồi' });
  mod.addEffect(`${S.ID}_mua_bao`, (id, ctx, _e, h) => {
    if (h.data()?.bao?.[id]) throw loi(`Đã có ${BAO[id].ten}.`);
    const gia = giaMuaBao(ctx.run.nhanVat.canhGioi);
    if (ctx.run.nhanVat.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }], ctx);
    nhan(ctx, h, id);
  }, la);
  mod.addEffect(`${S.ID}_nhat_bao`, (_v, ctx, _e, h) => {
    const con = Object.keys(BAO).filter((id) => !h.data()?.bao?.[id]);
    if (con.length) nhan(ctx, h, con[Math.floor(h.random() * con.length)]);
    else chay([{ add_item: { id: LINH_TINH, so: 5 } }, { log: 'Ánh sáng tắt đi, trong hốc đá chỉ còn năm viên Linh Tinh.' }], ctx);
  });

  // het: nâng liền tới khi chạm trần hoặc cạn linh thạch
  mod.addAction('bao_nang', (ctx, { id, het }, h) => {
    const nv = ctx.run.nhanVat;
    const d = lay(h);
    const dau = d.bao[id];
    if (!dau) throw loi('Chưa có pháp bảo này.');
    const tran = S.capBaoTran(nv.canhGioi);
    let cap = dau;
    let tien = 0;
    let tinh = 0;
    let vuong = cap >= tran ? `Pháp bảo đã tới cấp ${tran}, phải lên đại cảnh giới mới nuôi tiếp được.` : undefined;
    while (!vuong) {
      const g = S.giaBao(cap);
      if (nv.linhThach < tien + g.tien) vuong = `Cần ${so(g.tien)} linh thạch.`;
      else if ((nv.tuiDo[LINH_TINH] ?? 0) < tinh + g.tinh) vuong = `Lên cấp ${cap + 1} cần ${g.tinh} Linh Tinh.`;
      else { tien += g.tien; tinh += g.tinh; cap++; if (!het || cap >= tran) break; }
    }
    if (cap === dau) throw loi(vuong);
    d.bao[id] = cap;
    h.setData(d);
    const thuc = S.bacThuc(cap) > S.bacThuc(dau);
    chay([{ linh_thach: -tien }, ...(tinh ? [{ remove_item: { id: LINH_TINH, so: tinh } }] : []),
      { log: `${BAO[id].ten} lên cấp ${cap}: ${tacDung(id, cap)}.${thuc ? ' Trong pháp bảo có tiếng thở khẽ, khí linh đã thức tỉnh.' : ''}` }], ctx);
    return 'khong_tick';
  });
  // Bảng khí huyết của game chỉ tính lại khi dữ liệu nhân vật đổi, nên đổi một số đếm không ai dùng
  const veLai = ({ run }) => { run.nhanVat.tcgVe = ((run.nhanVat.tcgVe ?? 0) + 1) % 1000; };
  mod.addAction('ve_lai', (ctx) => { veLai(ctx); return 'khong_tick'; });
  mod.addAction('bao_deo', (ctx, { id }, h) => {
    const d = lay(h);
    if (!d.bao[id]) throw loi('Chưa có pháp bảo này.');
    if (d.deo.includes(id)) d.deo = d.deo.filter((x) => x !== id);
    else if (d.deo.length >= P.toiDa) throw loi(`Chỉ mang được ${P.toiDa} pháp bảo, hãy cất bớt một món.`);
    else d.deo.push(id);
    h.setData(d);
    veLai(ctx);
    return 'khong_tick';
  });
}

export const dongBao = (run) => {
  const { bao, deo } = doc(run);
  return deo?.length ? [{ key: `${S.ID}_bao`, label: 'Pháp bảo', value: deo.map((id) => `${BAO[id].ten} cấp ${bao[id]}`).join(', ') }] : [];
};

export function giaoDienPhapBao(tt, mod) {
  const lam = (ten, args) => tt.game.modAction(mod.id, ten, args);
  if (tt.state()?.run) lam('ve_lai', {}); // save vừa nạp còn hiện chỉ số gốc, chưa có phần của mod
  mod.ui.addPanel({ id: 'phap_bao', title: 'Pháp Bảo', mount(el) {
    const { kit } = tt.ui;
    const ve = () => {
      el.replaceChildren();
      const run = tt.state().run;
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const { bao = {}, deo = [] } = doc(run);
      const tran = S.capBaoTran(run.nhanVat.canhGioi);
      el.append(kit.text({ text: `Mang được ${P.toiDa} món. Trần cấp hiện tại ${tran}, mỗi đại cảnh giới thêm ${P.moiCanh}. Khí linh thức tỉnh ở cấp ${P.thuc.join(', ')}.`, variant: 'muted', block: true }));
      for (const [id, b] of Object.entries(BAO)) {
        const cap = bao[id];
        if (!cap) { el.append(kit.card({ title: b.ten, subtitle: 'chưa có', variant: 'muted', text: `${b.mo} Mua ở Vạn Bảo Lâu trong thành trấn, hoặc nhặt được ngoài hoang dã.` })); continue; }
        const mang = deo.includes(id);
        const g = S.giaBao(cap);
        const day = cap >= tran;
        el.append(kit.card({
          title: b.ten, subtitle: `cấp ${cap}/${tran}`, variant: mang ? 'gold' : 'plain', ...(mang ? { stamp: 'Đang mang' } : {}),
          text: `${tacDung(id, cap)}.${day ? '' : ` Cấp sau: ${so(g.tien)} linh thạch${g.tinh ? `, ${g.tinh} Linh Tinh` : ''}.`}`,
          buttons: [
            { text: 'Nâng cấp', disabled: day || !!run.tran, onClick: () => lam('bao_nang', { id }) },
            { text: 'Nâng hết', disabled: day || !!run.tran, onClick: () => lam('bao_nang', { id, het: true }) },
            { text: mang ? 'Cất đi' : 'Mang theo', disabled: !!run.tran, onClick: () => lam('bao_deo', { id }) },
          ],
        }));
      }
    };
    ve();
    return tt.subscribe(ve);
  } });
  mod.ui.addSlot('encounterHeader', { id: 'gia_bao', mount(el, _tt, { id }) {
    const run = tt.state().run;
    if (run && id === `ev.${S.ID}_van_bao_lau`) el.append(tt.ui.kit.row({ label: 'Giá mỗi món, theo cảnh giới', value: `${so(giaMuaBao(run.nhanVat.canhGioi))} linh thạch` }));
  } });
}
