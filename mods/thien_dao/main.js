// Thiên Đạo Đại Thế Giới. Số cân bằng và danh sách vùng ở lib/so.js.
import { themDat, giaoDienDat } from './lib/dat_moi.js';
import { dangKyThienDao } from './lib/thien_dao.js';
import { giaoDien } from './lib/giao_dien.js';

(window.tuTienMods ??= []).push({
  id: 'thien_dao',
  contentKeys: 'en',
  boot(tt, mod) { themDat(tt, mod); dangKyThienDao(tt, mod); },
  ready(tt, mod) { giaoDienDat(tt, mod); giaoDien(tt, mod); },
});
