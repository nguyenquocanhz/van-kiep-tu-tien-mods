// Thiên kiếp: mỗi đợt một loại kiếp, người chơi chọn cách chống. Tiến độ nằm trong modData (kiep, kiepQua, loiVan…).
import * as S from './so.js';
import { LINH_TINH } from './noi_dung.js';

const EV = `ev.${S.ID}_thien_kiep`;
const K = S.KIEP;
const LOAI = {
  loi: { ten: 'Lôi Kiếp', mau: '#6b4fa3', dau: 'Mây tím cuộn thấp, tiếng sấm lăn ngay trên đỉnh đầu.' },
  hoa: { ten: 'Hỏa Kiếp', mau: '#b5381f', dau: 'Trời đỏ như lò rèn, lửa rơi xuống không tiếng động.' },
  phong: { ten: 'Phong Kiếp', mau: '#2f7d6b', dau: 'Gió xoáy thành cột, cắt đá như cắt giấy.' },
  tam: { ten: 'Tâm Ma Kiếp', mau: '#3c3c46', dau: 'Bốn phía bỗng im bặt, có người gọi tên ngươi.' },
};
// Thứ tự trùng thứ tự lựa chọn của cảnh `kiep` trong thien_kiep.yaml
const CACH = [
  { id: 'than', khac: 'loi', so: 'can_cot', chu: 'Ngươi lấy thân mình đỡ lấy' },
  { id: 'phap', khac: 'hoa', so: 'than_thuc', chu: 'Ngươi dựng pháp lực thành màn chắn' },
  { id: 'ne', khac: 'phong', so: 'than_phap', chu: 'Ngươi mượn thân pháp lách qua' },
  { id: 'tam', khac: 'tam', so: 'dao_tam', chu: 'Ngươi nhắm mắt giữ chặt đạo tâm' },
  { id: 'tinh', chu: 'Linh Tinh vỡ thành bụi sáng, đỡ thay ngươi' },
  { id: 'nuot', chu: 'Ngươi há miệng nuốt thẳng kiếp lực' },
];

const doc = (run) => run?.modData?.[S.ID] ?? {};
const iGioi = (cg) => S.GIOI.indexOf(S.gioiCua(cg));
export const giaTinh = (cg) => 1 + iGioi(cg);
export const giaTran = (cg) => 5 * (1 + iGioi(cg));
export const loiVan = (run) => doc(run).loiVan ?? 0;
/** Cảnh giới sắp tới còn nợ kiếp thì trả cảnh giới đó. */
export const kiepCho = (realmFrom, dl) => (S.coKiep(realmFrom + 1) && (dl.kiepQua ?? 0) < realmFrom + 1 ? realmFrom + 1 : undefined);
export const tenKiep = (toi) => K.ten[iGioi(toi)];
export const chanKiep = (realmFrom, run) => {
  const toi = kiepCho(realmFrom, doc(run));
  return toi && `Phải độ ${tenKiep(toi)} trước (nút Mod → Thiên Kiếp)`;
};
/** Độ kiếp càng đẹp thì lần xung kích ngay sau đó càng dễ. */
export const dotPhaKiep = (realm, run) => { const d = doc(run); return d.kiepQua === realm ? K.dotPha[d.kiepBac ?? 0] : 0; };

/** Hộ thân mất đi nếu chống đợt đang tới bằng cách `id`, chưa tính dao động ±15%. */
export function uocSat(run, id) {
  const { kiep: k, the } = doc(run);
  const c = CACH.find((x) => x.id === id);
  let sat = K.tongLuc / (k.tong + 0.5) * (k.dao === k.tong ? 1.5 : 1);
  if (id === 'tinh') sat *= K.tinh;
  else if (id === 'nuot') sat *= K.nuot;
  else {
    const cs = Math.max(0, run.nhanVat.chiSo?.[c.so] ?? 0);
    const chuan = c.so === 'dao_tam' ? 5 : 15 + 2 * Math.max(0, k.toi - S.GOC); // đạo tâm trong game là thang nhỏ
    sat *= (c.khac === k.loai ? K.dung : K.sai) * (1 - 0.5 * cs / (cs + chuan));
  }
  if (id === k.truoc) sat *= K.lap;
  return sat * (1 - K.theGiam * (the?.bac ?? 0));
}

export function dangKyThienKiep(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (h, them) => h.setData({ ...h.data(), ...them });
  const tenCanh = (cg) => C['kernel/realms'].CANH_GIOI[cg].ten;
  const cho = (run, dl) => (run.nhanVat.tieuCanhGioi >= 3 ? kiepCho(run.nhanVat.canhGioi, dl) : undefined);
  const LA = {
    cho: ['cần tu vi tới Đại viên mãn và cảnh giới kế tiếp có thiên kiếp', (run, d) => !d.kiep && !!cho(run, d)],
    bay: ['hộ trận đã bày, hoặc chưa tới lúc độ kiếp', (run, d) => !d.kiep && !!cho(run, d) && d.kiepBay !== cho(run, d)],
    dang: ['đang độ kiếp dở', (_r, d) => !!d.kiep],
    xong: ['vừa độ kiếp thành công', (_r, d) => !d.kiep && d.kiepKet === 'xong'],
    bai: ['vừa độ kiếp thất bại', (_r, d) => !d.kiep && d.kiepKet === 'bai'],
  };
  mod.addCondition(`${S.ID}_kiep`, (v, ctx, h) => LA[v][1](ctx.run, h.data() ?? {}), { validate: (v) => (LA[v] ? undefined : `cần một trong: ${Object.keys(LA).join(', ')}`), describe: (v) => LA[v][0] });

  mod.addEffect(`${S.ID}_bay_tran`, (_v, ctx, _e, h) => {
    const toi = cho(ctx.run, h.data() ?? {});
    if (!toi) throw loi('Chưa tới lúc độ kiếp.');
    const gia = giaTran(toi);
    if ((ctx.run.nhanVat.tuiDo[LINH_TINH] ?? 0) < gia) throw loi(`Bày hộ trận cần ${gia} Linh Tinh.`);
    ghi(h, { kiepBay: toi });
    chay([{ remove_item: { id: LINH_TINH, so: gia } }, { log: `${gia} viên Linh Tinh chôn xuống tám hướng, hộ trận sáng lên (+${K.tran} hộ thân).` }], ctx);
  });

  const loaiMoi = (h) => Object.keys(LOAI)[Math.floor(h.random() * 4)];
  mod.addEffect(`${S.ID}_vao_kiep`, (_v, ctx, _e, h) => {
    const { run } = ctx;
    const dl = h.data() ?? {};
    if (dl.kiep) return;
    const toi = cho(run, dl);
    if (!toi) throw loi('Chưa tới lúc độ kiếp.');
    if (run.nhanVat.thuongThe > 0) throw loi('Trên người còn thương thế, dẫn kiếp lúc này là tìm chết. Dưỡng thương đã.');
    if (run.nam < (dl.kiepHoi ?? 0)) throw loi(`Kiếp vân chưa tụ lại, chờ thêm ${Math.ceil(dl.kiepHoi - run.nam)} năm.`);
    const ban = Object.values(run.npc ?? {}).filter((n) => n.song && n.danhPhan === 'dao_lu').slice(0, S.DAO_LU.toiDa);
    const ho = 100 + (dl.kiepBay === toi ? K.tran : 0) + K.daoLu * ban.length;
    ghi(h, { kiepKet: undefined, kiep: { toi, ho, dao: 1, tong: K.dot[iGioi(toi)], loai: loaiMoi(h) } });
    chay([{ log: `${tenKiep(toi)} giáng xuống, muốn chặn ngươi ngoài cửa ${tenCanh(toi)}.${ban.length ? ` ${ban.map((n) => n.ten).join(', ')} đứng ngoài hộ pháp.` : ''}` }], ctx);
  });

  const thatBai = (ctx, h, k, chu) => {
    const nv = ctx.run.nhanVat;
    nv.tuVi *= 1 - K.matTuVi;
    ghi(h, { kiep: undefined, kiepBay: undefined, kiepKet: 'bai', kiepHoi: ctx.run.nam + K.hoi });
    chay([{ injury: iGioi(k.toi) ? 2 : 1 }, { log: `${chu} Mất ${K.matTuVi * 100}% tu vi, ${K.hoi} năm sau mới dẫn kiếp lại được.` }], ctx);
  };
  const thanhCong = (ctx, h, k) => {
    const bac = k.ho >= K.hoanMy ? 3 : k.ho >= K.vung ? 2 : 1;
    const dl = h.data() ?? {};
    const the = { bac: 0, hoaHau: 0, ...dl.the };
    const lua = Math.min([0, 0, 1, 3][bac], S.HOA_HAU - the.hoaHau);
    const luyen = lua > 0 && the.bac < S.THE.length && ctx.run.nhanVat.canhGioi >= S.THE[the.bac][1];
    if (luyen) the.hoaHau += lua;
    ghi(h, { kiep: undefined, kiepBay: undefined, kiepKet: 'xong', kiepQua: k.toi, kiepBac: bac, the, loiVan: (dl.loiVan ?? 0) + (bac === 3 ? 1 : 0) });
    const tinh = [0, 0, 2, 5][bac] * (1 + iGioi(k.toi));
    chay([
      { log: `Mây kiếp tan, ${['', 'ngươi miễn cưỡng còn đứng được', 'ngươi đứng vững giữa hố sâu', 'trên người ngươi không một vết xước: hoàn mỹ độ kiếp'][bac]}. Đã có thể xung kích ${tenCanh(k.toi)}${K.dotPha[bac] ? `, tỉ lệ thêm ${K.dotPha[bac] * 100}%` : ''}.` },
      ...(tinh ? [{ add_item: { id: LINH_TINH, so: tinh } }] : []),
      ...(luyen ? [{ log: `Kiếp lực ngấm vào xương, hỏa hầu nhục thân thêm ${lua}.` }] : []),
      ...(bac === 3 ? [{ log: `Một đạo Lôi Văn khắc vào nguyên thần (${(dl.loiVan ?? 0) + 1} đạo): khí huyết và sức đánh tăng thêm ${K.loiVan * 100}%.` }] : []),
    ], ctx);
  };

  mod.addEffect(`${S.ID}_chong`, (id, ctx, _e, h) => {
    const { run } = ctx;
    const k = { ...h.data()?.kiep };
    if (!k.toi) throw loi('Kiếp vân đã tan.');
    const c = CACH.find((x) => x.id === id);
    const gia = giaTinh(k.toi);
    if (id === 'tinh') {
      if ((run.nhanVat.tuiDo[LINH_TINH] ?? 0) < gia) throw loi(`Cần ${gia} Linh Tinh.`);
      chay([{ remove_item: { id: LINH_TINH, so: gia } }], ctx);
    }
    // uocSat đọc run.modData, ở đây chính là dữ liệu đang giữ
    const sat = Math.max(1, Math.round(uocSat(run, id) * (0.85 + 0.3 * h.random())));
    const loai = LOAI[k.loai].ten;
    k.ho -= sat;
    if (k.ho <= 0) { thatBai(ctx, h, k, `Đợt ${k.dao}/${k.tong}, ${loai}: hộ thân vỡ nát, ngươi rơi khỏi kiếp vân.`); return; }
    chay([{ log: `Đợt ${k.dao}/${k.tong}, ${loai}. ${c.chu}: hộ thân −${sat}, còn ${k.ho}.` }, ...(id === 'nuot' ? [{ [`${S.ID}_tu_vi`]: 0.25 }] : [])], ctx);
    if (k.dao >= k.tong) { thanhCong(ctx, h, k); return; }
    ghi(h, { kiep: { ...k, dao: k.dao + 1, loai: loaiMoi(h), truoc: id } });
  }, { validate: (v) => (CACH.some((c) => c.id === v) ? undefined : `cần một trong: ${CACH.map((c) => c.id).join(', ')}`) });

  mod.addEffect(`${S.ID}_bo_kiep`, (_v, ctx, _e, h) => {
    const k = h.data()?.kiep;
    if (k) thatBai(ctx, h, k, 'Ngươi bỏ chạy khỏi kiếp vân, bị dư chấn quật ngã.');
  });
  mod.addAction('mo_kiep', (_ctx, _a, h) => { h.openEncounter(EV); });
}

// ---- Giao diện ----
const the = (ten, css, chu) => { const e = document.createElement(ten); e.style.cssText = css; if (chu !== undefined) e.textContent = chu; return e; };

function veDau(el, tt) {
  const run = tt.state().run;
  const dl = doc(run);
  const k = dl.kiep;
  const toi = k?.toi ?? (run && kiepCho(run.nhanVat.canhGioi, dl));
  if (!toi && !dl.kiepKet) return;
  const khung = the('div', 'position:relative;overflow:hidden;border:1px solid var(--vien-hud);margin-bottom:8px;padding:10px 12px;color:#fff;background:#23202b center/cover');
  // Lớp tối đè lên tranh để chữ luôn đọc được
  khung.style.backgroundImage = `linear-gradient(rgba(20,16,28,.66),rgba(20,16,28,.72)),url(/img/man/thien-kiep/${1 + Math.max(0, S.GIOI.indexOf(S.gioiCua(toi ?? run.nhanVat.canhGioi)))}.webp)`;
  const tieuDe = (a, b) => { const d = the('div', 'display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;font-weight:700'); d.append(the('span', '', a), the('span', '', b)); return d; };
  if (k) {
    const l = LOAI[k.loai];
    const toiDa = Math.max(100, k.ho);
    khung.append(tieuDe(tenKiep(k.toi), `Đợt ${k.dao}/${k.tong}${k.dao === k.tong ? ' · đợt cuối' : ''}`));
    const nhan = the('div', 'margin:8px 0 4px;display:flex;gap:8px;align-items:center;flex-wrap:wrap');
    nhan.append(the('b', `background:${l.mau};border:1px solid rgba(255,255,255,.5);padding:1px 8px`, l.ten), the('span', '', l.dau));
    const vach = the('div', 'height:8px;margin-top:8px;background:rgba(255,255,255,.22)');
    vach.append(the('div', `height:100%;width:${Math.min(100, k.ho / toiDa * 100)}%;background:${k.ho >= K.hoanMy ? '#7fc29b' : k.ho >= K.vung ? '#e0b04c' : '#e0654c'}`));
    khung.append(nhan, vach, the('div', 'margin-top:4px;font-size:.9em', `Hộ thân ${k.ho} · từ ${K.hoanMy} là hoàn mỹ, từ ${K.vung} là vững`));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const loe = the('div', 'position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none');
      khung.append(loe);
      loe.animate([{ opacity: 0.45 }, { opacity: 0 }], { duration: 380, easing: 'ease-out' });
    }
  } else if (toi) {
    const bay = dl.kiepBay === toi;
    khung.append(tieuDe(tenKiep(toi), `${K.dot[iGioi(toi)]} đợt`), the('div', 'margin-top:6px', `Chặn cửa ${tt.core['kernel/realms'].CANH_GIOI[toi].ten}. Hộ trận: ${bay ? 'đã bày' : `chưa bày (${giaTran(toi)} Linh Tinh)`}. Lôi Văn: ${dl.loiVan ?? 0} đạo.`));
  } else khung.append(tieuDe('Kiếp vân đã tan', `Lôi Văn: ${dl.loiVan ?? 0} đạo`));
  el.append(khung);
}

export function giaoDienThienKiep(tt, mod) {
  mod.ui.addSlot('encounterHeader', { id: 'kiep', mount(el, _tt, { id }) { if (id === EV) veDau(el, tt); } });
  mod.ui.addSlot('encounterChoice', { id: 'kiep', mount(el, _tt, { id, scene, index }) {
    const run = tt.state().run;
    const k = doc(run).kiep;
    if (id !== EV || scene !== 'kiep' || !k || !CACH[index]) return;
    const { id: cach } = CACH[index];
    const them = [cach === k.truoc && 'lặp lại cách vừa dùng', cach === 'tinh' && `tốn ${giaTinh(k.toi)} Linh Tinh`, cach === 'nuot' && 'được thêm tu vi'].filter(Boolean);
    el.append(the('span', 'font-size:.9em', `hộ thân khoảng −${Math.round(uocSat(run, cach))}${them.length ? ` · ${them.join(' · ')}` : ''}`));
  } });
  mod.ui.addPanel({ id: 'thien_kiep', title: 'Thiên Kiếp', mount(el) {
    const { kit } = tt.ui;
    const ve = () => {
      el.replaceChildren();
      const run = tt.state().run;
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const dl = doc(run);
      const nv = run.nhanVat;
      const toi = dl.kiep?.toi ?? kiepCho(nv.canhGioi, dl);
      let sau = nv.canhGioi + 1;
      while (sau < S.TONG && !(S.coKiep(sau) && (dl.kiepQua ?? 0) < sau)) sau++;
      const ten = (cg) => tt.core['kernel/realms'].CANH_GIOI[cg].ten;
      el.append(kit.row({ label: 'Kiếp kế tiếp', value: sau < S.TONG ? `${tenKiep(sau)} (cửa ${ten(sau)})` : 'không còn' }),
        kit.row({ label: 'Lôi Văn', value: `${dl.loiVan ?? 0} đạo (+${dl.loiVan ?? 0}% khí huyết, sức đánh)` }));
      const san = !!dl.kiep || (!!toi && nv.tieuCanhGioi >= 3);
      el.append(kit.text({ text: san ? 'Kiếp vân đã tụ. Dưỡng lành thương thế rồi hãy dẫn kiếp.' : toi ? 'Tu luyện tới Đại viên mãn thì dẫn được kiếp.' : 'Cảnh giới kế tiếp không có thiên kiếp.', variant: 'muted', block: true }),
        kit.actionBar({ buttons: [{ text: dl.kiep ? 'Độ tiếp' : 'Độ kiếp', kind: 'primary', disabled: !san || !!run.active || !!run.tran, onClick: () => tt.game.modAction(mod.id, 'mo_kiep', {}) }] }));
    };
    ve();
    return tt.subscribe(ve);
  } });
}
