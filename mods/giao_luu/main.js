// Giao Lưu Đạo Hữu. Địa chỉ máy chủ ở lib/so.js, chuyển đồ ở lib/luat.js, kết nối ở lib/mang.js, màn hình ở lib/giao_dien.js, bảng xếp hạng ở lib/xep_hang.js, Đấu Giá Hội ở lib/dau_gia.js, chọn nhân vật ở lib/nhan_vat.js.
import { dangKyLuat } from './lib/luat.js';
import { taoMang } from './lib/mang.js';
import { giaoDien } from './lib/giao_dien.js';
import { xepHang } from './lib/xep_hang.js';
import { dauGia, dongDauGia } from './lib/dau_gia.js';
import { doiSave, bangNhanVat } from './lib/nhan_vat.js';
import { PHONG_DAU_GIA } from './lib/so.js';

(window.tuTienMods ??= []).push({
  id: 'giao_luu',
  boot(tt, mod) { doiSave(mod); dangKyLuat(tt, mod); dongDauGia(tt, mod); },
  ready(tt, mod) { bangNhanVat(tt, mod); const m = taoMang(tt, mod); const g = giaoDien(tt, mod, m); dauGia(tt, mod, taoMang(tt, mod, PHONG_DAU_GIA), g); xepHang(tt, mod, m); },
});
