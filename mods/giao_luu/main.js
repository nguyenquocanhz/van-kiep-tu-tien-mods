// Giao Lưu Đạo Hữu. Địa chỉ máy chủ ở lib/so.js, chuyển đồ ở lib/luat.js, kết nối ở lib/mang.js, màn hình ở lib/giao_dien.js.
import { dangKyLuat } from './lib/luat.js';
import { taoMang } from './lib/mang.js';
import { giaoDien } from './lib/giao_dien.js';

(window.tuTienMods ??= []).push({
  id: 'giao_luu',
  boot(tt, mod) { dangKyLuat(tt, mod); },
  ready(tt, mod) { giaoDien(tt, mod, taoMang(tt, mod)); },
});
