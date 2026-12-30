// Các con đường mới: phi thăng qua từng giới, nhục thân, đạo lữ, Linh Tinh. Tiến độ nằm trong modData của kiếp.
import * as S from './so.js';
import { tuLinh } from './linh_dia.js';
import { dotPhaVuc } from './linh_vuc.js';
import { LINH_TINH, TINH_HUYET } from './noi_dung.js';
import { KHU } from './khu.js';
import { chanKiep, dotPhaKiep, loiVan } from './thien_kiep.js';
import { dongDanThan } from './dan_than.js';
import { dongBao } from './phap_bao.js';
import { dongThu } from './linh_thu.js';
import { tamDac } from './binh_canh.js';
import { dongHieu, tuHieu } from './danh_hieu.js';

const NGUOI_DUYEN = {
  nu: ['Lạc Thanh Y', 'Tần Mộng Dao', 'Cơ Tử Nguyệt', 'Vân Khinh Vũ', 'Lãnh Nguyệt Sương', 'Hạ Ngưng Băng'],
  nam: ['Quân Mặc Trần', 'Tạ Vân Hạc', 'Lục Hành Chu', 'Yến Bắc Thần', 'Phong Tịch Dạ', 'Thẩm Trường Ca'],
};
const NPC_TRAN = 28; // game cho mỗi mod tối đa 30 người còn sống

const duLieu = (run) => run?.modData?.[S.ID] ?? {};
export const bacThe = (run) => duLieu(run).the?.bac ?? 0;
export const soDaoLu = (run) => Object.values(run.npc ?? {}).filter((n) => n.song && n.danhPhan === 'dao_lu').length;
const so = (x) => Math.round(x).toLocaleString('vi-VN');

export function dangKyDuong(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (h, them) => h.setData({ ...h.data(), ...them });
  const tenCanh = (cg) => C['kernel/realms'].CANH_GIOI[cg].ten;
  const tuVi = (phan) => ({ [`${S.ID}_tu_vi`]: phan });
  const vat = (id, n) => ({ add_item: { id, so: n } });

  // ---- Phi thăng ----
  const cuaPhiThang = (cg, dl) => { const g = S.gioiKe(cg); return g && (dl.phiThang ?? 0) < g.tu ? g : undefined; };
  mod.addCondition(`${S.ID}_cho_phi_thang`, (v, ctx, h) => !!cuaPhiThang(ctx.run.nhanVat.canhGioi, h.data() ?? {}) === v, { describe: (v) => (v ? 'cần đứng ở cảnh giới cuối của giới này' : 'chưa tới lúc phi thăng') });

  mod.addEffect(`${S.ID}_phi_thang`, (_v, ctx, _e, h) => {
    const { run } = ctx;
    const g = cuaPhiThang(run.nhanVat.canhGioi, h.data() ?? {});
    if (!g) throw loi('Chưa tới lúc phi thăng.');
    ghi(h, { phiThang: g.tu });
    const theo = [];
    for (const n of Object.values(run.npc)) {
      if (!n.song || n.danhPhan !== 'dao_lu') continue;
      if (n.canhGioi < run.nhanVat.canhGioi) Object.assign(n, { canhGioi: run.nhanVat.canhGioi, tieuCanhGioi: 0, tuVi: 0 });
      theo.push(n.ten);
    }
    chay([tuVi(0.5), vat(LINH_TINH, 10), { log: `Cột sáng nuốt lấy thạch đài, cửa ${g.ten} đã mở. Từ nay ngươi có thể xung kích ${tenCanh(g.tu)}.` },
      ...(theo.length ? [{ log: `${theo.join(', ')} nắm tay ngươi đứng trong cột sáng, tu vi cũng được kéo lên theo.` }] : [])], ctx);
  });

  // Người chơi chưa lên Đài Phi Thăng thì không vượt được cửa giới; NPC đi theo luật gốc
  mod.modify('breakthroughBlock', ({ realmFrom, npc, value }) => {
    if (value || npc || tt.phase !== 'ready') return value;
    const { run } = tt.state();
    const g = cuaPhiThang(realmFrom, duLieu(run));
    return g ? `Phải lên Đài Phi Thăng mở cửa ${g.ten} trước` : chanKiep(realmFrom, run) ?? value;
  });

  // ---- Thủ lĩnh các giới: hạ lần lượt, mỗi người một lần trong kiếp ----
  const tach = (v) => { const [khu, i] = v.split(':'); return [khu, Number(i)]; };
  const kiem = { validate: (v) => (typeof v === 'string' && /^[a-z_]+:\d+$/.test(v) ? undefined : 'cần dạng khu:số') };
  mod.addCondition(`${S.ID}_toi_luot`, (v, _ctx, h) => { const [khu, i] = tach(v); return (h.data()?.thu?.[khu] ?? 0) === i; }, { ...kiem, describe: () => 'đang tới lượt người này' });
  mod.addEffect(`${S.ID}_ha_thu_linh`, (v, ctx, _e, h) => {
    const [khu, i] = tach(v);
    const dl = h.data() ?? {};
    if ((dl.thu?.[khu] ?? 0) !== i) return;
    ghi(h, { thu: { ...dl.thu, [khu]: i + 1 } });
    const k = KHU.find((x) => x.id === khu);
    const ds = [tuVi(1), vat(LINH_TINH, 3 + 2 * i)];
    if (khu === 'dia_phu') ds.push({ tho_nguyen: Math.max(5, Math.round(ctx.run.nhanVat.canhGioi ? C['kernel/realms'].CANH_GIOI[ctx.run.nhanVat.canhGioi].thoNguyen * 0.02 : 5)) });
    if (khu === 'thap_van') ds.push(vat(TINH_HUYET, 2));
    ds.push({ log: `${k.thuLinh[i][0]} nhận thua (${i + 1}/${k.thuLinh.length}).` });
    if (i + 1 === k.thuLinh.length) ds.push(tuVi(3), vat(LINH_TINH, 50), { log: k.xong });
    chay(ds, ctx);
  }, kiem);

  // ---- Linh Tinh: số dương là mua, số âm là bán ----
  mod.addEffect(`${S.ID}_doi_tinh`, (v, ctx) => {
    const nv = ctx.run.nhanVat;
    if (v > 0 && nv.linhThach < v * S.LINH_TINH.gia) throw loi(`Cần ${so(v * S.LINH_TINH.gia)} linh thạch.`);
    if (v < 0 && (nv.tuiDo[LINH_TINH] ?? 0) < -v) throw loi(`Trong túi chưa đủ ${-v} Linh Tinh.`);
    chay([{ linh_thach: -v * S.LINH_TINH.gia }, v > 0 ? vat(LINH_TINH, v) : { remove_item: { id: LINH_TINH, so: -v } }], ctx);
  }, { validate: (v) => (Number.isInteger(v) && v !== 0 ? undefined : 'cần số nguyên khác 0') });
  mod.addEffect(`${S.ID}_nhat_tinh`, (v, ctx, _e, h) => {
    const n = 1 + Math.floor(h.random() * v);
    chay([vat(LINH_TINH, n)], ctx);
  });

  // ---- Nhục thân ----
  const the = (h) => ({ bac: 0, hoaHau: 0, ...h.data()?.the });
  const themHoaHau = (ctx, h, n) => {
    const t = the(h);
    if (t.bac >= S.THE.length) throw loi('Nhục thân đã chứng đạo, không còn gì để tôi luyện.');
    const [ten, can] = S.THE[t.bac];
    if (ctx.run.nhanVat.canhGioi < can) throw loi(`Muốn luyện ${ten} phải tới ${tenCanh(can)}.`);
    if (t.hoaHau >= S.HOA_HAU) throw loi(`Hỏa hầu ${ten} đã đủ, chỉ còn chờ độ nhục thân kiếp.`);
    t.hoaHau = Math.min(S.HOA_HAU, t.hoaHau + n);
    ghi(h, { the: t });
    return `${ten}: hỏa hầu ${t.hoaHau}/${S.HOA_HAU}.`;
  };
  mod.addEffect(`${S.ID}_hoa_hau`, (v, ctx, _e, h) => chay([{ log: themHoaHau(ctx, h, v) }], ctx));
  mod.addEffect(`${S.ID}_toi_the`, (_v, ctx, _e, h) => {
    const nv = ctx.run.nhanVat;
    if (nv.thuongThe >= 2) throw loi('Thương thế còn nặng, tôi thể lúc này là tự hủy căn cơ.');
    const gia = Math.round(S.giaDan(nv.canhGioi, 'tho') * S.TOI_THE.gia);
    if (nv.linhThach < gia) throw loi(`Dược dịch tôi thể cần ${so(gia)} linh thạch.`);
    const chu = themHoaHau(ctx, h, S.TOI_THE.hoaHau);
    const thuong = h.random() < S.TOI_THE.thuong;
    chay([{ linh_thach: -gia }, { log: chu }, ...(thuong ? [{ injury: 1 }, { log: 'Dược lực phản chấn, ngươi bị thương nhẹ.' }] : []), { time: 1 }], ctx);
  });
  mod.addCondition(`${S.ID}_du_hoa_hau`, (v, _ctx, h) => { const t = the(h); return (t.bac < S.THE.length && t.hoaHau >= S.HOA_HAU) === v; }, { describe: (v) => (v ? 'cần đủ 10 hỏa hầu' : 'hỏa hầu đã đủ, hãy độ nhục thân kiếp') });
  mod.addEffect(`${S.ID}_len_the`, (_v, ctx, _e, h) => {
    const t = the(h);
    if (t.bac >= S.THE.length || t.hoaHau < S.HOA_HAU) return;
    ghi(h, { the: { bac: t.bac + 1, hoaHau: 0 } });
    const them = S.dotPhaThe(t.bac + 1);
    chay([{ stat: { can_cot: 1 } }, tuVi(0.3), { log: `${S.THE[t.bac][0]} đại thành, bậc nhục thân ${t.bac + 1}/${S.THE.length}. Khí huyết, quyền kình và hộ thể đều tăng.` },
      ...(them ? [{ log: `Lấy lực chứng đạo: tỉ lệ đột phá mọi cảnh giới từ nay thêm ${them * 100}%.` }] : [])], ctx);
  });
  mod.modify('breakthroughChance', ({ realm, value }) => {
    if (tt.phase !== 'ready') return value;
    const { run, meta } = tt.state();
    return Math.min(1, value + S.dotPhaThe(bacThe(run)) + dotPhaKiep(realm, run) + tamDac(realm, run) + tuLinh(run) + dotPhaVuc(tt, run) + tuHieu(run, meta, 'dotPha'));
  });

  // ---- Đạo lữ: chỉ dành cho người đã đủ tuổi theo luật tình duyên của game ----
  const NPC = C['character/npc'];
  const duTuoi = (run) => C['character/family_kin'].isPlayerRomanceAdult(run);
  const nguoiDuyen = (run, h) => { const id = h.data()?.duyen; const n = id && run.npc[id]; return n?.song && n.danhPhan !== 'dao_lu' ? { id, n } : undefined; };
  mod.addCondition(`${S.ID}_co_duyen`, (v, ctx, h) => !!nguoiDuyen(ctx.run, h) === v, { describe: (v) => (v ? 'cần có người Nguyệt Lão đã giới thiệu' : 'đang có người Nguyệt Lão giới thiệu, chưa thành duyên') });
  mod.addEffect(`${S.ID}_gap_duyen`, (gioi, ctx, _e, h) => {
    const { run } = ctx;
    if (!duTuoi(run)) throw loi('Nguyệt Lão lắc đầu: ngươi chưa đủ tuổi, mười tám hãy quay lại.');
    if (Object.values(run.npc).filter((n) => n.song && n.byMod === mod.id).length >= NPC_TRAN) throw loi('Nguyệt Lão đã hết dây tơ hồng.');
    const ds = NGUOI_DUYEN[gioi];
    const id = h.createNpc({ realm: Math.max(1, run.nhanVat.canhGioi), gender: gioi, place: run.viTri, name: ds[Math.floor(h.random() * ds.length)] });
    const n = run.npc[id];
    n.haoCam = Math.max(n.haoCam, 30);
    ghi(h, { duyen: id });
    chay([{ log: `Nguyệt Lão dẫn ngươi tới gặp ${n.ten}. Hai người nói chuyện tới lúc quán đóng cửa.` }], ctx);
  }, { validate: (v) => (v === 'nam' || v === 'nu' ? undefined : 'cần nam hoặc nu') });
  mod.addEffect(`${S.ID}_du_ngoan`, (_v, ctx, _e, h) => {
    const d = nguoiDuyen(ctx.run, h);
    if (!d) throw loi('Người ấy không còn ở đây.');
    C['character/npc_effects'].doiHaoCam(ctx, d.id, S.DAO_LU.duNgoan);
    chay([{ time: 0.5 }, { log: `Ngươi cùng ${d.n.ten} du ngoạn nửa năm, hảo cảm ${Math.round(ctx.run.npc[d.id].haoCam)}/100.` }], ctx);
  });
  mod.addEffect(`${S.ID}_ket_dao_lu`, (_v, ctx, _e, h) => {
    const d = nguoiDuyen(ctx.run, h);
    if (!d) throw loi('Người ấy không còn ở đây.');
    if (!C['character/family_kin'].romanceAgeOk(ctx.run, d.n)) throw loi('Cả hai phải đủ mười tám tuổi.');
    if (d.n.haoCam < S.DAO_LU.haoCam) throw loi(`${d.n.ten} còn ngần ngại: hảo cảm ${Math.round(d.n.haoCam)}, cần ${S.DAO_LU.haoCam}.`);
    const chan = NPC.bondBlock(ctx, d.id, 'dao_lu');
    if (chan) throw loi(chan);
    if (!NPC.datDanhPhan(ctx, d.id, 'dao_lu')) throw loi('Duyên này chưa thành được.');
    ghi(h, { duyen: undefined });
    chay([{ log: `Ngươi và ${d.n.ten} uống chén rượu giao bôi trước miếu Nguyệt Lão, từ nay là đạo lữ.` }], ctx);
  });

  // ---- Bảng nhân vật ----
  mod.modify('characterStats', ({ value }) => {
    const { run, meta } = tt.phase === 'ready' ? tt.state() : {};
    if (!run) return value;
    const t = { bac: 0, hoaHau: 0, ...duLieu(run).the };
    return [...value, ...dongHieu(run, meta),
      { key: `${S.ID}_gioi`, label: 'Giới', value: S.gioiCua(run.nhanVat.canhGioi).ten },
      { key: `${S.ID}_the`, label: 'Nhục thân', value: `${t.bac ? S.THE[t.bac - 1][0] : 'Phàm thể'} (${t.bac}/${S.THE.length}${t.bac < S.THE.length ? `, hỏa hầu ${t.hoaHau}/${S.HOA_HAU}` : ''})` },
      ...(loiVan(run) ? [{ key: `${S.ID}_loi_van`, label: 'Lôi Văn', value: `${loiVan(run)} đạo` }] : []),
      ...dongDanThan(run), ...dongBao(run), ...dongThu(run, tt)];
  });
}
