// Chuyển đồ giữa túi và máy chủ. Đồ rời túi cùng lúc với việc ghi lệnh vào save, rồi mới gửi lệnh đi;
// lệnh nằm trong save tới khi máy chủ trả lời nên rớt mạng hay tắt game giữa chừng không mất đồ.
import { MON, SO, LINH_THACH, THUONG } from './so.js';

const NHO = 200; // số mã gói đã nhận được nhớ lại, để gói không vào túi hai lần
const nguyen = (n, max) => Number.isSafeInteger(n) && n > 0 && n <= max;

export const doc = (run) => ({ gui: [], daNhan: [], ...run?.modData?.giao_luu });
export const dangBan = (run) => !!(run.tran || run.active);

/** Vật gửi được: có trong bộ dữ liệu gốc của máy kia. Biến thể do mod khác tạo thì chỉ có ở save này. */
const maChung = (id) => /^[^~]+(~(low|top|s\d|[lmt].{4}))?$/.test(id);
export function guiDuoc(tt, ctx, id) { return maChung(id) && tt.core['character/npc_interact'].giftable(ctx, id); }
export const nhanDuoc = (tt, hang) => hang.mon.every(([id]) => tt.content.items.has(id));

export function dangKyLuat(tt, mod) {
  const C = tt.core;
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (ctx, log) => C['kernel/effects'].applyEffects([{ log }], ctx);
  const ranh = (ctx) => { if (dangBan(ctx.run)) throw loi('Đang dở việc khác.'); };
  const them = (ctx, hang) => {
    for (const [id, n] of hang.mon) if (ctx.content.items.has(id)) C['character/bag'].receiveToBag(ctx, id, n, 'other');
    ctx.run.nhanVat.linhThach += hang.lt;
  };

  // Lấy đồ khỏi túi và ghi lệnh chờ gửi: { op, noi: 'máy|phòng', tin, hang? }
  mod.addAction('gui_di', (ctx, { op, noi, tin, hang }, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    if (hang) {
      const B = C['character/bag'];
      if (hang.mon.length > MON) throw loi(`Mỗi lần gửi tối đa ${MON} loại vật.`);
      if (hang.lt && !nguyen(hang.lt, LINH_THACH)) throw loi('Số linh thạch không hợp lệ.');
      if (hang.lt > ctx.run.nhanVat.linhThach) throw loi('Không đủ linh thạch.');
      for (const [id, n] of hang.mon) {
        if (!nguyen(n, SO)) throw loi('Số lượng không hợp lệ.');
        if (!guiDuoc(tt, ctx, id) || B.spareInBag(ctx.run.nhanVat, ctx.content, id) < n) throw loi(`Trong túi không đủ ${ctx.content.items.get(id)?.ten ?? 'món này'}.`);
        B.takeFromBag(ctx, id, n);
      }
      ctx.run.nhanVat.linhThach -= hang.lt;
    }
    h.setData({ ...d, gui: [...d.gui, { op, noi, tin, hang }] });
    return 'khong_tick';
  });

  // Đồ nạn nhân mất: một phần linh thạch, thêm một món bất kỳ nếu bị áp chế từ một đại cảnh giới
  mod.addAction('bi_cuop', (ctx, { op, noi, no }, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    const nv = ctx.run.nhanVat;
    const B = C['character/bag'];
    const vat = no.vat ? Object.keys(nv.tuiDo).filter((id) => guiDuoc(tt, ctx, id) && B.spareInBag(nv, ctx.content, id) > 0) : [];
    const mon = vat.length ? [[vat[Math.floor(h.random() * vat.length)], 1]] : [];
    for (const [id, n] of mon) B.takeFromBag(ctx, id, n);
    const lt = Math.min(LINH_THACH, Math.floor(nv.linhThach * no.phan / 100));
    nv.linhThach -= lt;
    const hang = { lt, mon };
    ghi(ctx, `Kẻ cướp lục túi ngươi, lấy đi ${[...(lt || !mon.length ? [`${lt.toLocaleString('vi-VN')} linh thạch`] : []), ...mon.map(([id]) => ctx.content.items.get(id).ten)].join(' và ')}.`);
    h.setData({ ...d, gui: [...d.gui, { op, noi, tin: { t: 'nop_cuop', ma: no.id, hang }, hang }] });
    return 'khong_tick';
  });

  // Máy chủ đã trả lời: thành công thì quên lệnh, bị từ chối thì đồ về lại túi
  mod.addAction('xong', (ctx, { op, tuChoi }, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    const l = d.gui.find((x) => x.op === op);
    if (!l) return 'khong_tick';
    if (tuChoi && l.hang) { them(ctx, l.hang); ghi(ctx, 'Người đưa tin quay về, trả lại đồ ngươi vừa gửi.'); }
    h.setData({ ...d, gui: d.gui.filter((x) => x !== l) });
    return 'khong_tick';
  });

  mod.addAction('thua_dau', (ctx, { ten, mat, muc }) => {
    ranh(ctx);
    const nang = Math.min(3, Math.max(muc, ctx.run.nhanVat.thuongThe + 1));
    ghi(ctx, `Khiêu chiến ${ten} trên Thiên Bảng không thành. Khí huyết mất ${mat}%, ${THUONG[nang]}.`);
    C['kernel/effects'].applyEffects([{ injury: nang }], ctx);
    return 'khong_tick';
  });

  mod.addAction('nhan', (ctx, { goi }, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    if (d.daNhan.includes(goi.id)) return 'khong_tick';
    if (!nhanDuoc(tt, goi.hang)) throw loi('Gói có vật mà bản game này không có. Cần bật đủ mod như người gửi.');
    them(ctx, goi.hang);
    if (goi.kieu === 'thuong') {
      // Thương thế không bao giờ thành chết: nặng nhất là trọng thương
      const muc = Math.min(3, Math.max(goi.hang.muc, ctx.run.nhanVat.thuongThe + 1));
      ghi(ctx, `${{ gd: `${goi.ten} trở mặt giữa lúc giao dịch, cướp sạch đồ ngươi đặt trên bàn.`, cuop: `${goi.ten} chặn đường cướp ngươi.`, hut: `Ngươi định cướp ${goi.ten} nhưng bị đánh lui.`, thu: `Giao đấu tranh món đấu giá, ngươi thua ${goi.ten}.` }[goi.hang.ly] ?? 'Ngươi bị đánh trọng thương.'} Khí huyết mất ${goi.hang.mat}%, ${THUONG[muc]}.`);
      C['kernel/effects'].applyEffects([{ injury: muc }], ctx);
    } else ghi(ctx, { tang: `${goi.ten} gửi tặng ngươi một gói quà.`, doi: `Đổi đồ với ${goi.ten} xong, hàng đã về túi.`, rut: 'Món treo ở chợ đã rút về túi.', tra: `${goi.ten} gửi trả món quà của ngươi.`, gd: `Giao dịch với ${goi.ten} xong, hàng đã về túi.`, gdtra: `Giao dịch với ${goi.ten} không thành, đồ của ngươi quay về túi.`, cuop: `Ngươi cướp được đồ của ${goi.ten}.`,
      dgtra: `${goi.ten} trả giá cao hơn, linh thạch của ngươi quay về.`, dgduoc: 'Món đấu giá đã về túi.', dgban: `${goi.ten} mua được món ngươi đưa lên đấu giá.`, dghoa: 'Hoa hồng Đấu Giá Hội đã về túi.', dgve: 'Món đấu giá không ai mua, quay về túi.' }[goi.kieu] ?? 'Nhận một gói hàng.');
    h.setData({ ...d, daNhan: [...d.daNhan, goi.id].slice(-NHO) });
    return 'khong_tick';
  });
}
