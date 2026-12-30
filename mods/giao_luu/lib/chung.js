// Dùng chung cho mọi phần của mod: nhớ trên máy này, khóa nhận dạng, cách viết số.
export const CHUNG = 'mod:giao_luu:';
const kho = (dau) => ({
  doc(k, m) { try { return JSON.parse(localStorage.getItem(dau + k)) ?? m; } catch { return m; } },
  ghi(k, v) { try { localStorage.setItem(dau + k, JSON.stringify(v)); } catch { /* đầy bộ nhớ */ } },
});
/** Chung cho mọi nhân vật trên máy. */
export const chung = kho(CHUNG);

export const KHOA_TAB = 'giao_luu:nv:';
/** Giữ nhân vật cho tab này tới khi tab đóng; false khi tab khác đang giữ. */
const giu = (id) => new Promise((xong) => {
  if (!navigator.locks) { xong(true); return; }
  navigator.locks.request(KHOA_TAB + id, { ifAvailable: true }, (k) => { xong(!!k); return k && new Promise(() => {}); }).catch(() => xong(true));
});
/**
 * Mã nhân vật của tab này, '' là nhân vật gốc; lib/nhan_vat.js cho đổi. Tab mới mở người dùng gần nhất.
 * Người đó đang mở ở tab khác thì lấy người còn rảnh, hết người thì tạo người mới: nạp trùng là game khóa save của tab kia.
 * ne: tên người phải né.
 */
export const { NV, ne } = await (async () => {
  try {
    const ds = chung.doc('nhanVat', {});
    const nho = `${CHUNG}nv`;
    const chon = sessionStorage.getItem(nho) ?? chung.doc('nvCuoi', '');
    const muon = Object.hasOwn(ds, chon) ? chon : '';
    // tải lại trang thì khóa của chính tab này có thể chưa kịp nhả
    for (let lan = 0; lan < 5; lan++) {
      if (await giu(muon)) { sessionStorage.setItem(nho, muon); return { NV: muon }; }
      await new Promise((r) => setTimeout(r, 200));
    }
    let id;
    for (const k of Object.keys({ '': 1, ...ds })) if (k !== muon && await giu(k)) { id = k; break; }
    if (id === undefined) {
      await giu(id = crypto.randomUUID().slice(0, 8));
      chung.ghi('nhanVat', { ...chung.doc('nhanVat', {}), [id]: {} });
    }
    sessionStorage.setItem(nho, id);
    return { NV: id, ne: ds[muon]?.ten ?? 'Nhân vật kia' };
  } catch { return { NV: '' }; }
})();
/** Riêng cho nhân vật của tab này: khóa danh tính, phòng, ghi danh. */
export const nho = NV ? kho(`${CHUNG}@${NV}:`) : chung;

/** Khóa bí mật của nhân vật, tạo một lần. Máy chủ chỉ giữ và cho người khác thấy băm của nó. */
export function layKhoa() {
  let khoa = nho.doc('khoa');
  if (!/^[0-9a-f]{64}$/.test(khoa)) nho.ghi('khoa', khoa = [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, '0')).join(''));
  return khoa;
}
export const so = (n) => n.toLocaleString('vi-VN');
