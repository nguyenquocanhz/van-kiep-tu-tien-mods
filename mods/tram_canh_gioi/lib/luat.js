// Luật mới: hiệu ứng dùng trong sự kiện của mod, công pháp +5% mỗi cảnh giới, thưởng thăng bậc nghề.
import * as S from './so.js';
import { CONG_PHAP_ID, DAN_PHUONG, danTho, danPha, idDan, idPhuong } from './noi_dung.js';
import { bacThe, soDaoLu } from './duong.js';
import { loiVan } from './thien_kiep.js';
import { bangBao, tuBao } from './phap_bao.js';
import { bangHieu, tuHieu } from './danh_hieu.js';

const HO_TEN = ['Lục Trường An', 'Tô Vãn Tình', 'Hàn Mặc', 'Diệp Cô Vân', 'Bạch Chỉ Nhu', 'Trầm Phong', 'Cố Thanh Hà', 'Mộ Dung Tuyết', 'Tiêu Dật', 'Liễu Như Yên', 'Sở Hành', 'Ôn Tĩnh'];
const NPC_TRAN = 25; // game cho mỗi mod tối đa 30 người còn sống

const goc = (id) => id.split('~')[0];
export const bacNghe = (nv) => Object.values(nv.nghe ?? {}).reduce((t, n) => t + (n ? n.bac + 1 : 0), 0);
const so = (x) => Math.round(x).toLocaleString('vi-VN');

export function dangKyLuat(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const congTuVi = (ctx, phan) => {
    const nv = ctx.run.nhanVat;
    C['character/character'].addTuVi(ctx, C['kernel/realms'].tuViCan(nv.canhGioi, nv.tieuCanhGioi) * phan);
  };
  const traTien = (ctx, gia) => {
    if (ctx.run.nhanVat.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }], ctx);
  };
  const laSo = { validate: (v) => (typeof v === 'number' && v > 0 ? undefined : 'cần số dương') };

  // Cộng một phần tu vi của tiểu cảnh giới đang đứng: cảnh giới nào cũng đáng giá như nhau
  mod.addEffect(`${S.ID}_tu_vi`, (v, ctx) => congTuVi(ctx, v), laSo);

  mod.addEffect(`${S.ID}_mua_dan`, (loai, ctx) => {
    const cg = ctx.run.nhanVat.canhGioi;
    const [k, phuong] = loai.split(':');
    if (DAN_PHUONG[k]) {
      traTien(ctx, phuong ? DAN_PHUONG[k].phuong : DAN_PHUONG[k].gia);
      chay([{ add_item: phuong ? idPhuong(k) : idDan(k) }], ctx);
      return;
    }
    if (loai === 'pha' && (cg < S.GOC || cg + 1 >= S.TONG)) throw loi('Phá Cảnh Đan chỉ dành cho người từ Hóa Thần trở lên.');
    traTien(ctx, S.giaDan(cg, loai));
    chay([{ add_item: loai === 'pha' ? danPha(cg) : danTho(cg) }], ctx);
  }, { validate: (v) => (v === 'tho' || v === 'pha' || DAN_PHUONG[String(v).replace(/:phuong$/, '')] ? undefined : 'cần tho, pha, don_ngo, nhien_tho (thêm :phuong để mua đan phương)') });

  mod.addEffect(`${S.ID}_mua_kinh`, (gia, ctx) => {
    traTien(ctx, gia);
    chay([{ add_item: CONG_PHAP_ID }], ctx);
  }, laSo);

  // Cộng thọ thẳng, không qua dược kháng (cờ bỏ qua dược kháng của game chỉ dành cho vật bậc 8)
  mod.addEffect(`${S.ID}_them_tho`, (v, ctx) => {
    C['character/character'].addLifespan(ctx.run.nhanVat, v);
    chay([{ log: `Thọ nguyên tăng ${so(v)} năm.` }], ctx);
  }, laSo);

  // Một tu sĩ có thật dọn tới nơi này, sống theo luật NPC của game
  mod.addEffect(`${S.ID}_nguoi_moi`, (_v, ctx, _e, h) => {
    const { run } = ctx;
    if (Object.values(run.npc).filter((n) => n.song && n.byMod === mod.id).length >= NPC_TRAN) {
      chay([{ log: 'Người lạ chào một tiếng rồi đi tiếp, trấn này đã đông người mới tới.' }], ctx);
      return;
    }
    const i = Math.floor(h.random() * HO_TEN.length);
    const cg = Math.max(0, Math.min(S.TONG - 1, run.nhanVat.canhGioi + Math.floor(h.random() * 3) - 1));
    h.createNpc({ realm: cg, gender: i % 2 ? 'nu' : 'nam', place: run.viTri, name: HO_TEN[i] });
    chay([{ log: `Ngươi quen ${HO_TEN[i]}, người vừa dọn tới đây.` }], ctx);
  });

  // Đào mỏ: v = số lần đào liền, dừng ngay khi sập hoặc có quái tới
  mod.addEffect(`${S.ID}_dao_mo`, (v, ctx, _e, h) => {
    const nv = ctx.run.nhanVat;
    if (nv.thuongThe >= 2) throw loi('Thương thế còn nặng, vào mỏ lúc này là tìm chết.');
    const khi = Number(C['world/spirit_qi'].spiritQi(ctx, ctx.run.viTri)) || 0;
    const moiLan = C['kernel/realms'].linhThachBac(nv.canhGioi, S.MO.sanLuong) * S.heTien(nv.canhGioi) * (1 + 0.2 * Math.max(0, khi));
    let tien = 0;
    let lan = 0;
    let ket;
    while (lan < v && !ket) {
      lan++;
      tien += Math.max(1, Math.round(moiLan * (0.6 + 0.8 * h.random())));
      if (h.random() < S.MO.sap) ket = 'sap';
      else if (h.random() < S.tiLeQuai(khi)) ket = 'quai';
    }
    const ds = [{ linh_thach: tien }];
    if (ket === 'sap') ds.push({ injury: 1 }, { log: `Đào ${lan} lần được ${so(tien)} linh thạch thì hầm sập, ngươi bị thương nhẹ mới bò ra được.` });
    else if (ket === 'quai') ds.push({ log: `Đào ${lan} lần được ${so(tien)} linh thạch thì linh khí trong mỏ dụ yêu vật tới, nó chặn ngay cửa hầm.` });
    else ds.push({ log: `Đào ${lan} lần, được ${so(tien)} linh thạch.` });
    ds.push({ time: S.MO.nam * lan });
    h.setData({ ...h.data(), gapQuai: ket === 'quai' }); // sự kiện đọc cờ này để mở cảnh đánh quái
    chay(ds, ctx);
  }, laSo);

  mod.addCondition(`${S.ID}_gap_quai`, (v, _ctx, h) => !!h.data()?.gapQuai === v, { describe: (v) => (v ? 'yêu vật đang chặn cửa hầm' : 'trong mỏ yên ổn') });

  // Đánh không thắng hoặc chạy không thoát thì mới mất tu vi
  mod.addEffect(`${S.ID}_mat_tu_vi`, (_v, ctx, _e, h) => {
    const nv = ctx.run.nhanVat;
    const mat = nv.tuVi * (0.05 + 0.1 * h.random());
    nv.tuVi = Math.max(0, nv.tuVi - mat);
    chay([{ log: `Yêu vật hút mất ${so(mat)} tu vi của ngươi rồi lẩn vào hầm tối.` }], ctx);
  });

  // Tu vi của yêu vật = lượng cần của tiểu cảnh giới ngang người chơi. Phần dư do game tự dồn sang bình cảnh và tiểu cảnh sau
  mod.addEffect(`${S.ID}_ha_quai`, (_v, ctx, _e, h) => {
    const tien = Math.round(S.HA_QUAI.linhThach * (0.9 + 0.2 * h.random()));
    congTuVi(ctx, S.HA_QUAI.tuVi);
    chay([{ linh_thach: tien }, { log: `Yêu vật ăn linh thạch trong mỏ mà lớn, vừa gục xuống tu vi đã trào ra, ngươi hút lại gấp ${S.HA_QUAI.tuVi} lần. Trong bụng nó còn ${so(tien)} linh thạch.` }], ctx);
  });

  // Công pháp trên kinh mạch và đạo lữ còn sống: nhân mọi tu vi nhận từ bế quan và sự kiện
  let dangCong = false;
  C['kernel/effects'].theoDoiTuVi.push((_nguon, n, ctx) => {
    const nv = ctx.run?.nhanVat;
    if (dangCong || !(n > 0) || !nv) return;
    const kinh = nv.kinhMach.manh.some((m) => goc(m.item) === CONG_PHAP_ID) ? S.heCongPhap(nv.canhGioi) : 1;
    const them = kinh * (1 + S.DAO_LU.tuVi * Math.min(S.DAO_LU.toiDa, soDaoLu(ctx.run))) * (1 + tuBao(ctx.run, 'tuVi')) * (1 + tuHieu(ctx.run, ctx.meta, 'tuVi')) - 1;
    if (!(them > 0)) return;
    dangCong = true;
    try { C['character/character'].addTuVi(ctx, n * them); } finally { dangCong = false; }
  });

  // Khí huyết, pháp lực, hộ thể: cộng thưởng nghề, bậc nhục thân và Lôi Văn
  const nhan = (x, he) => (Number.isInteger(x) ? Math.round(x * he) : x * he);
  mod.modify('playerSheet', ({ value }) => {
    // Game tính chỉ số ngay lúc nạp save, khi chưa đọc được state: để nguyên số gốc, vào game sẽ tính lại
    if (tt.phase !== 'ready') return value;
    const { run, meta } = tt.state();
    const b = run ? bacNghe(run.nhanVat) : 0;
    const the = run ? bacThe(run) : 0;
    const van = 1 + (run ? loiVan(run) : 0) * S.KIEP.loiVan;
    const tran = C['balance/combat'].HO_THE_MAX - 0.01;
    if (!b && !the && van === 1) return bangHieu(run, meta, bangBao(run, value, tran));
    const he = b ? 1 + S.thuongNghe(b, run.nhanVat.canhGioi) : 1;
    return bangHieu(run, meta, bangBao(run, {
      ...value, maxHp: Math.round(value.maxHp * he * van * (1 + the * S.HE_THE.mau)), spiritMax: Math.round(value.spiritMax * he), spiritPerTurn: Math.round(value.spiritPerTurn * he),
      spellPower: nhan(value.spellPower, van * (1 + the * S.HE_THE.phap)),
      ...(value.bodyPower === undefined ? {} : { bodyPower: nhan(value.bodyPower, van * (1 + the * S.HE_THE.than)) }),
      guard: Math.max(value.guard, Math.min(tran, value.guard + b * S.NGHE_GIAP + the * S.HE_THE.giap)),
    }, tran));
  });

  // Mỗi bậc nghề chỉ thưởng tu vi và ngộ tính một lần trong kiếp
  mod.addAction('thang_nghe', (ctx, args, h) => {
    const khoa = `${args.profession}:${args.rank}`;
    const cu = { nghe: [], ...h.data() };
    if (cu.nghe.includes(khoa)) return 'khong_tick';
    h.setData({ ...cu, nghe: [...cu.nghe, khoa] });
    congTuVi(ctx, 0.2);
    chay([{ stat: { ngo_tinh: 1 } }, { log: 'Tay nghề lên bậc, đạo tâm cũng sáng thêm: tu vi và ngộ tính tăng, khí huyết, linh lực, hộ thể vững hơn.' }], ctx);
    return 'khong_tick';
  });
}

export function ngheThangNghe(tt, mod) {
  tt.on('professionPromoted', ({ profession, rank }) => tt.game.modAction(mod.id, 'thang_nghe', { profession, rank }));
}
