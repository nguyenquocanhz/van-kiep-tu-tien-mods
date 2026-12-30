// Trăm Cảnh Giới. Số cân bằng ở lib/so.js, sự kiện ở content/.
import { themCanhGioi } from './lib/canh_gioi.js';
import { themNoiDung, muonTranh } from './lib/noi_dung.js';
import { ganAnh } from './lib/anh.js';
import { themDoMoi, muonTranhDo } from './lib/do_moi.js';
import { dangKyThuongHoi, giaoDienThuongHoi } from './lib/thuong_hoi.js';
import { dangKyDoiCanh, ngheDoiCanh } from './lib/doi_canh.js';
import { themTienTich } from './lib/tien_tich.js';
import { themKhu } from './lib/khu.js';
import { dangKyDuong } from './lib/duong.js';
import { dangKyLuat, ngheThangNghe } from './lib/luat.js';
import { ngheSoDai } from './lib/so_gon.js';
import { dangKyThienKiep, giaoDienThienKiep } from './lib/thien_kiep.js';
import { dangKyDanThan, ngheMeDan } from './lib/dan_than.js';
import { dangKyPhapBao, giaoDienPhapBao } from './lib/phap_bao.js';
import { dangKyLinhThu, giaoDienLinhThu } from './lib/linh_thu.js';
import { dangKyBinhCanh, giaoDienBinhCanh } from './lib/binh_canh.js';
import { dangKyNhanQua, giaoDienNhanQua } from './lib/nhan_qua.js';
import { dangKyNenTang, giaoDienNenTang } from './lib/nen_tang.js';
import { dangKyLinhDia, giaoDienLinhDia } from './lib/linh_dia.js';
import { dangKyLinhVuc, giaoDienLinhVuc } from './lib/linh_vuc.js';
import { dangKyMoTinh, giaoDienMoTinh } from './lib/mo_tinh.js';
import { dangKyThuDo, giaoDienThuDo } from './lib/thu_do.js';
import { dangKyDanhHieu, giaoDienDanhHieu } from './lib/danh_hieu.js';

(window.tuTienMods ??= []).push({
  id: 'tram_canh_gioi',
  contentKeys: 'en',
  boot(tt, mod) {
    themCanhGioi(tt, mod); // trước hết: đan và quái cần cảnh giới đã có
    themNoiDung(tt, mod, themDoMoi(tt, mod));
    ganAnh(tt);
    themKhu(tt, mod);
    themTienTich(tt, mod);
    dangKyDoiCanh(tt, mod);
    dangKyThuongHoi(tt, mod);
    dangKyLuat(tt, mod);
    dangKyDuong(tt, mod);
    dangKyThienKiep(tt, mod);
    dangKyBinhCanh(tt, mod);
    dangKyDanThan(tt, mod);
    dangKyPhapBao(tt, mod);
    dangKyLinhThu(tt, mod);
    dangKyNhanQua(tt, mod);
    dangKyNenTang(tt, mod);
    dangKyLinhDia(tt, mod);
    dangKyLinhVuc(tt, mod);
    dangKyMoTinh(tt, mod);
    dangKyThuDo(tt, mod);
    dangKyDanhHieu(tt, mod);
  },
  ready(tt, mod) {
    ngheDoiCanh(tt, mod);
    muonTranh(tt);
    muonTranhDo(tt);
    ngheThangNghe(tt, mod);
    ngheSoDai();
    giaoDienThienKiep(tt, mod);
    giaoDienBinhCanh(tt, mod);
    ngheMeDan(tt, mod);
    giaoDienThuongHoi(tt, mod);
    giaoDienPhapBao(tt, mod);
    giaoDienLinhThu(tt, mod);
    giaoDienNhanQua(tt, mod);
    giaoDienNenTang(tt, mod);
    giaoDienLinhDia(tt, mod);
    giaoDienLinhVuc(tt, mod);
    giaoDienMoTinh(tt, mod);
    giaoDienThuDo(tt, mod);
    giaoDienDanhHieu(tt, mod);
  },
});
