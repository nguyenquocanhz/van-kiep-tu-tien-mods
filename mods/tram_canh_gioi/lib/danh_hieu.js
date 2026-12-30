// Danh hiệu xuyên kiếp và điểm thưởng lúc hết kiếp.
// modData của kiếp: hieuMoi [id] (đạt trong kiếp này). modData của meta: hieu [id] (đã lãnh điểm), deo id, qua { kiep, tien }.
import * as S from './so.js';

const D = S.DANH_HIEU;
const doc = (x) => x?.modData?.[S.ID] ?? {};
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const phan = (x) => `${(Math.round(x * 1000) / 10).toLocaleString('vi-VN')}%`;

const canh = (cg) => (r) => r.nhanVat.canhGioi >= cg;
const the = (bac) => (r) => (doc(r).the?.bac ?? 0) >= bac;
const van = (n) => (r) => (doc(r).loiVan ?? 0) >= n;
const bao = (cap) => (r) => Math.max(0, ...Object.values(doc(r).bao ?? {})) >= cap;
const tuoi = (n) => (r) => r.nhanVat.tuoi >= n;
const chet = (ly, n) => (_r, m) => (m?.tienLo?.cachChet?.[ly] ?? 0) >= n;
// `he`: tác dụng khi đeo, chỉ danh hiệu đang đeo có tác dụng
export const HIEU = {
  kim_dan: { nhom: 'Cảnh giới', ten: 'Kim Đan Chân Nhân', can: 'Kết Kim Đan', dat: canh(3), diem: 20, he: { spiritMax: 0.05 } },
  hoa_than: { nhom: 'Cảnh giới', ten: 'Hóa Thần Đạo Quân', can: 'Tới Hóa Thần', dat: canh(5), diem: 50, he: { spellPower: 0.05, bodyPower: 0.05 } },
  do_kiep: { nhom: 'Cảnh giới', ten: 'Nhân Gian Tuyệt Đỉnh', can: 'Tới Độ Kiếp', dat: canh(10), diem: 100, he: { maxHp: 0.08, spellPower: 0.05, bodyPower: 0.05 } },
  chan_tien: { nhom: 'Cảnh giới', ten: 'Phi Thăng Chân Tiên', can: 'Tới Chân Tiên', dat: canh(11), diem: 200, he: { maxHp: 0.1, spiritMax: 0.1 } },
  dai_la: { nhom: 'Cảnh giới', ten: 'Đại La Bất Diệt', can: 'Tới Đại La Kim Tiên', dat: canh(26), diem: 500, he: { maxHp: 0.12, spellPower: 0.08, bodyPower: 0.08 } },
  chan_than: { nhom: 'Cảnh giới', ten: 'Thần Huyết Giác Tỉnh', can: 'Tới Chân Thần', dat: canh(29), diem: 600, he: { maxHp: 0.12, spellPower: 0.1, bodyPower: 0.1 } },
  chi_ton: { nhom: 'Cảnh giới', ten: 'Vô Địch Chí Tôn', can: 'Tới Chí Tôn Nhất Phẩm', dat: canh(53), diem: 1500, he: { maxHp: 0.15, spellPower: 0.12, bodyPower: 0.12 } },
  khai_dao: { nhom: 'Cảnh giới', ten: 'Khai Đạo Giả', can: 'Vào Khai Đạo Cảnh', dat: canh(63), diem: 2000, he: { tuVi: 0.2, maxHp: 0.15 } },
  dao_to: { nhom: 'Cảnh giới', ten: 'Vạn Đạo Chi Tổ', can: 'Tới Đạo Tổ', dat: canh(90), diem: 4000, he: { tuVi: 0.2, spellPower: 0.15, bodyPower: 0.15 } },
  chua_te: { nhom: 'Cảnh giới', ten: 'Hỗn Độn Chúa Tể', can: 'Tới cảnh giới thứ 100', dat: canh(S.TONG - 1), diem: 6000, he: { maxHp: 0.2, spellPower: 0.2, bodyPower: 0.2, tuVi: 0.2 } },

  kim_cang: { nhom: 'Đạo riêng', ten: 'Kim Cang Bất Hoại', can: 'Luyện thành Kim Cang Thân', dat: the(6), diem: 60, he: { maxHp: 0.1 } },
  than_the: { nhom: 'Đạo riêng', ten: 'Vạn Pháp Bất Xâm', can: 'Luyện thành Thần Thể', dat: the(11), diem: 300, he: { maxHp: 0.12, bodyPower: 0.08 } },
  thanh_thanh: { nhom: 'Đạo riêng', ten: 'Nhục Thân Thành Thánh', can: 'Nhục thân bậc 14', dat: the(14), diem: 1000, he: { maxHp: 0.15, bodyPower: 0.15 } },
  chung_dao: { nhom: 'Đạo riêng', ten: 'Dĩ Lực Chứng Đạo', can: 'Nhục thân bậc 15', dat: the(15), diem: 2000, he: { bodyPower: 0.25, dotPha: 0.02 } },
  loi_du: { nhom: 'Đạo riêng', ten: 'Lôi Hạ Dư Sinh', can: 'Khắc được 1 Lôi Văn', dat: van(1), diem: 60, he: { dotPha: 0.02 } },
  chuong_loi: { nhom: 'Đạo riêng', ten: 'Chưởng Lôi Chân Quân', can: 'Khắc được 5 Lôi Văn', dat: van(5), diem: 300, he: { dotPha: 0.04, spellPower: 0.08 } },
  dan_than: { nhom: 'Đạo riêng', ten: 'Đan Đạo Thông Thần', can: 'Lên bậc Đan Thần', dat: (r) => !!doc(r).danThan?.xong, diem: 200, he: { tuVi: 0.12 } },
  khi_linh: { nhom: 'Đạo riêng', ten: 'Khí Linh Chi Chủ', can: 'Nuôi một pháp bảo tới cấp 50', dat: bao(50), diem: 100, he: { spellPower: 0.08 } },
  van_bao: { nhom: 'Đạo riêng', ten: 'Vạn Bảo Triều Tông', can: 'Nuôi một pháp bảo tới cấp 150', dat: bao(150), diem: 600, he: { spellPower: 0.15 } },
  ngu_thu: { nhom: 'Đạo riêng', ten: 'Ngự Thú Tôn Giả', can: 'Khế ước 3 linh thú', dat: (r) => Object.keys(doc(r).thuNuoi ?? {}).length >= 3, diem: 60, he: { maxHp: 0.06 } },
  diem_la: { nhom: 'Đạo riêng', ten: 'Diêm La Kiến Sầu', can: 'Hạ đủ Thập Điện Diêm La', dat: (r) => (doc(r).thu?.dia_phu ?? 0) >= 10, diem: 250, he: { maxHp: 0.1, tuVi: 0.08 } },
  phu_giap: { nhom: 'Đạo riêng', ten: 'Phú Giáp Thiên Hạ', can: 'Có 1.000.000 linh thạch trong túi', dat: (r) => r.nhanVat.linhThach >= 1e6, diem: 40, he: { tuVi: 0.05 } },
  thien_nien: { nhom: 'Đạo riêng', ten: 'Thiên Niên Lão Quái', can: 'Sống tới 1.000 tuổi', dat: tuoi(1000), diem: 40, he: { maxHp: 0.05 } },
  van_co: { nhom: 'Đạo riêng', ten: 'Vạn Cổ Trường Thanh', can: 'Sống tới 10.000 tuổi', dat: tuoi(10000), diem: 300, he: { maxHp: 0.12, spiritMax: 0.1 } },

  tam_sinh: { nhom: 'Luân hồi', ten: 'Tam Sinh Khách', can: 'Sống tới kiếp thứ 3', dat: (r) => r.kiep >= 3, diem: 20, he: { tuVi: 0.05 } },
  thap_the: { nhom: 'Luân hồi', ten: 'Thập Thế Luân Hồi', can: 'Sống tới kiếp thứ 10', dat: (r) => r.kiep >= 10, diem: 80, he: { tuVi: 0.1 } },
  tu_tran: { nhom: 'Luân hồi', ten: 'Bách Chiến Tử Sĩ', can: 'Tử trận 3 kiếp', dat: chet('tu_tran', 3), diem: 30, he: { spellPower: 0.05, bodyPower: 0.05 } },
  dao_tieu: { nhom: 'Luân hồi', ten: 'Nghịch Thiên Bất Hối', can: 'Chết khi đột phá 3 kiếp', dat: chet('dot_pha', 3), diem: 30, he: { dotPha: 0.02 } },
  quy_khu: { nhom: 'Luân hồi', ten: 'Thọ Tận Quy Khư', can: 'Thọ tận 3 kiếp', dat: chet('het_tho', 3), diem: 30, he: { spiritMax: 0.06 } },
};
const TEN_HE = { maxHp: 'khí huyết', spellPower: 'pháp lực', bodyPower: 'quyền kình', spiritMax: 'linh lực', tuVi: 'tu vi nhận được', dotPha: 'tỉ lệ đột phá' };
export const chuHe = (id) => Object.entries(HIEU[id].he).map(([k, x]) => `${TEN_HE[k]} +${phan(x)}`).join(', ');

const conCo = (ds) => (ds ?? []).filter((id) => HIEU[id]);
/** Danh hiệu đang có: của các kiếp trước cộng với kiếp này. */
export const hieuCo = (run, meta) => [...new Set([...conCo(doc(meta).hieu), ...conCo(doc(run).hieuMoi)])];
export const hieuDat = (run, meta) => Object.keys(HIEU).filter((id) => HIEU[id].dat(run, meta));
export const hieuDeo = (run, meta) => { const id = doc(meta).deo; return id && hieuCo(run, meta).includes(id) ? id : undefined; };
export const tuHieu = (run, meta, k) => HIEU[hieuDeo(run, meta)]?.he[k] ?? 0;
export const dongHieu = (run, meta) => { const id = hieuDeo(run, meta); return id ? [{ key: `${S.ID}_hieu`, label: 'Danh hiệu', value: HIEU[id].ten }] : []; };
export function bangHieu(run, meta, sheet) {
  if (!hieuDeo(run, meta)) return sheet;
  const ra = { ...sheet };
  for (const k of ['maxHp', 'spellPower', 'bodyPower', 'spiritMax']) {
    const x = tuHieu(run, meta, k);
    if (x && ra[k] !== undefined) ra[k] = Number.isInteger(ra[k]) ? Math.round(ra[k] * (1 + x)) : ra[k] * (1 + x);
  }
  return ra;
}

/** Điểm mỗi kiếp cho các đạo riêng của mod, chưa kể danh hiệu. */
export function dongDao(run) {
  const d = doc(run);
  const capBao = Object.values(d.bao ?? {}).reduce((a, b) => a + b, 0);
  return [
    ['Nhục thân', (d.the?.bac ?? 0) * D.diemThe],
    ['Lôi Văn', (d.loiVan ?? 0) * D.diemVan],
    ['Pháp bảo nuôi cấp', Math.floor(capBao / D.capBao)],
    ['Linh thú khế ước', Object.keys(d.thuNuoi ?? {}).length * D.diemThu],
  ].filter(([, diem]) => diem > 0).map(([ten, diem]) => ({ ten, diem }));
}
export const heDiem = (n) => Math.min(D.congMax, n * D.cong);

/** Kiếp vừa hết: thêm dòng điểm vào kết quả game vừa tính và ghi danh hiệu vào meta. */
export function tongKet(meta, run, ket, tuBoSom, motMang) {
  const cu = doc(meta);
  const daCo = conCo(cu.hieu);
  const moi = [...new Set([...conCo(doc(run).hieuMoi), ...hieuDat(run, meta)])].filter((id) => !daCo.includes(id));
  const hieu = [...daCo, ...moi];
  (meta.modData ??= {})[S.ID] = { ...cu, hieu, ...(motMang ? {} : { qua: { kiep: run.kiep, tien: D.tien * (hieu.length + run.nhanVat.canhGioi) } }) };
  const dong = moi.map((id) => ({ ten: `Danh hiệu: ${HIEU[id].ten}`, diem: motMang ? 0 : HIEU[id].diem }));
  if (!motMang && !tuBoSom) {
    dong.push(...dongDao(run));
    const them = Math.round(ket.tong * heDiem(hieu.length));
    if (them) dong.push({ ten: `${hieu.length} danh hiệu gia trì (+${phan(heDiem(hieu.length))})`, diem: them });
  }
  const tong = dong.reduce((a, x) => a + x.diem, 0);
  ket.dong.push(...dong); // cùng mảng với meta.ketQuaKiep
  ket.tong += tong;
  meta.diemLuanHoi += tong;
  if (tong) meta.diemTong = (meta.diemTong ?? 0) + tong;
}

export function dangKyDanhHieu(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  // Game chưa có móc chính thức cho điểm hết kiếp nên phải bọc hàm. Bản game sau đổi tên hàm thì chỉ mất phần điểm này
  const boc = (tep, ten, lam) => { try { mod.patch(tep, ten, lam); } catch (e) { console.warn(`[${S.ID}] không bọc được ${ten}`, e); } };
  boc('core/kernel/realms', 'realmScore', (goc) => (cg, tieu) => S.diemCanh(cg, tieu, goc));
  boc('core/progress/reincarnation', 'computeLifeScore', (goc) => (run, meta, content) => {
    // Điểm phẩm chất cũng nhân đôi mỗi cảnh giới: chỉ tính tới Độ Kiếp
    const nv = run.nhanVat;
    const phamChat = Object.fromEntries(Object.entries(nv.phamChat ?? {}).filter(([cg]) => cg <= D.canhGiu));
    return goc({ ...run, nhanVat: { ...nv, phamChat } }, meta, content);
  });
  boc('core/progress/reincarnation', 'recordReincarnation', (goc) => (meta, run, content) => {
    const ket = goc(meta, run, content);
    const som = run.ketThuc?.lyDo === 'tu_bo' && run.nhanVat.canhGioi < C['balance/rebirth'].GIVE_UP_MIN_REALM;
    tongKet(meta, run, ket, som, run.difficulty === 'oneLife');
    return ket;
  });

  const xet = (ctx, h) => {
    const co = hieuCo(ctx.run, ctx.meta);
    const moi = hieuDat(ctx.run, ctx.meta).filter((id) => !co.includes(id));
    if (!moi.length) return;
    h.setData({ ...h.data(), hieuMoi: [...conCo(h.data()?.hieuMoi), ...moi] });
    chay(moi.map((id) => ({ log: `Được xưng tụng danh hiệu ${HIEU[id].ten}.` })), ctx);
  };
  mod.addTickHook((ctx, _nam, h) => xet(ctx, h));
  mod.addAction('xet_hieu', (ctx, _a, h) => { xet(ctx, h); return 'khong_tick'; });

  mod.addAction('deo_hieu', (ctx, { id }, h) => {
    if (id && !hieuCo(ctx.run, ctx.meta).includes(id)) throw new C['kernel/context'].LoiNguoiChoi('Chưa có danh hiệu này.');
    h.setMetaData({ ...h.metaData(), deo: id || undefined });
    return 'khong_tick';
  });

  // Hành trang kiếp trước để lại, mỗi lần chuyển sinh nhận một lần
  mod.addAction('nhan_qua_kiep', (ctx, _a, h) => {
    const { qua, ...con } = h.metaData() ?? {};
    if (!qua || ctx.run.kiep <= qua.kiep) return 'khong_tick';
    h.setMetaData(con);
    if (qua.tien) chay([{ linh_thach: qua.tien }, { log: `Dưới gối có túi vải cũ, bên trong là ${so(qua.tien)} linh thạch kiếp trước để lại.` }], ctx);
    return 'khong_tick';
  });
}

export function giaoDienDanhHieu(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  const nhanQua = () => {
    const { run, meta } = tt.state();
    const qua = doc(meta).qua;
    if (run && !run.ketThuc && qua && run.kiep > qua.kiep) lam('nhan_qua_kiep');
  };
  tt.on('runStart', nhanQua);
  tt.on('timePass', nhanQua); // phòng khi lúc vào kiếp chưa nhận được

  let nhom = 'Cảnh giới';
  mod.ui.addPanel({ id: 'danh_hieu', title: 'Danh Hiệu', mount(el) {
    const ve = () => {
      el.replaceChildren();
      const { kit } = tt.ui;
      const { run, meta } = tt.state();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const co = hieuCo(run, meta);
      const deo = hieuDeo(run, meta);
      const daLanh = conCo(doc(meta).hieu);
      const cho = co.filter((id) => !daLanh.includes(id)).reduce((a, id) => a + HIEU[id].diem, 0);
      const dao = dongDao(run).reduce((a, x) => a + x.diem, 0);
      const mot = run.difficulty === 'oneLife';
      el.append(
        kit.text({ text: 'Danh hiệu giữ qua mọi kiếp. Đeo một cái để nhận tác dụng; điểm thưởng lãnh một lần, lúc hết kiếp.', variant: 'muted', block: true }),
        kit.row({ label: 'Đang đeo', value: deo ? HIEU[deo].ten : 'Chưa đeo' }),
        kit.row({ label: 'Đã có', value: `${co.length}/${Object.keys(HIEU).length}` }),
        kit.row({ label: 'Điểm luân hồi đang có', value: so(meta.diemLuanHoi) }),
        kit.section({ title: 'Nếu hết kiếp bây giờ' }),
      );
      if (mot) el.append(kit.text('Đạo lộ một mạng không có điểm luân hồi, danh hiệu vẫn được ghi.'));
      else {
        el.append(
          kit.row({ label: 'Danh hiệu mới', value: `+${so(cho)} điểm` }),
          kit.row({ label: 'Đạo riêng trong kiếp', value: `+${so(dao)} điểm` }),
          kit.row({ label: 'Danh hiệu gia trì', value: `+${phan(heDiem(co.length))} điểm của kiếp` }),
          kit.row({ label: 'Linh thạch cho kiếp sau', value: so(D.tien * (co.length + run.nhanVat.canhGioi)) }),
        );
      }
      el.append(kit.segmented({ options: [...new Set(Object.values(HIEU).map((x) => x.nhom))].map((x) => ({ value: x, label: x })), value: nhom, onChange: (v) => { nhom = v; ve(); } }));
      for (const [id, x] of Object.entries(HIEU)) {
        if (x.nhom !== nhom) continue;
        const duoc = co.includes(id);
        el.append(kit.card({
          title: x.ten, variant: id === deo ? 'gold' : 'plain', text: `${x.can}. Đeo: ${chuHe(id)}.`,
          mount: (o) => o.append(kit.row({ label: 'Điểm thưởng', value: `${so(x.diem)}${daLanh.includes(id) ? ' (đã lãnh)' : duoc ? '' : ' (chưa đạt)'}` })),
          buttons: !duoc ? [] : [{ text: id === deo ? 'Tháo' : 'Đeo', ...(id !== deo ? { kind: 'primary' } : {}), onClick: () => lam('deo_hieu', { id: id === deo ? '' : id }) }],
        }));
      }
    };
    const { run, meta } = tt.state();
    const co = run ? hieuCo(run, meta) : [];
    if (run && !run.ketThuc && hieuDat(run, meta).some((id) => !co.includes(id))) lam('xet_hieu');
    ve();
    return tt.subscribe(ve);
  } });
}
