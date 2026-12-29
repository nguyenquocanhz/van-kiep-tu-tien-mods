// Trăm Cảnh Giới. Số cân bằng ở lib/so.js, sự kiện ở content/.
import { themCanhGioi } from './lib/canh_gioi.js';
import { themNoiDung, muonTranh } from './lib/noi_dung.js';
import { themKhu } from './lib/khu.js';
import { dangKyDuong } from './lib/duong.js';
import { dangKyLuat, ngheThangNghe } from './lib/luat.js';
import { ngheSoDai } from './lib/so_gon.js';

(window.tuTienMods ??= []).push({
  id: 'tram_canh_gioi',
  contentKeys: 'en',
  boot(tt, mod) {
    themCanhGioi(tt, mod); // trước hết: đan và quái cần cảnh giới đã có
    themNoiDung(tt, mod);
    themKhu(tt, mod);
    dangKyLuat(tt, mod);
    dangKyDuong(tt, mod);
  },
  ready(tt, mod) {
    muonTranh(tt);
    ngheThangNghe(tt, mod);
    ngheSoDai();
  },
});
