// Địa chỉ máy chủ giao lưu (thư mục giao-luu trong repo), ví dụ 'https://giao-luu-van-kiep.<tên>.workers.dev'.
// Để trống thì bảng Giao Lưu hỏi người chơi.
export const MAY_CHU = 'https://giao-luu-van-kiep.nguyenquocanhdz1.workers.dev';
export const PHONG_CHUNG = 'quang-truong';
export const PHONG_DAU_GIA = 'dau-gia-hoi'; // Đấu Giá Hội của cả máy chủ
export const MA_PHONG = /^[a-z0-9-]{4,32}$/;
export const MON = 5; // số loại vật mỗi gói, khớp TOI_DA.mon của máy chủ
export const SO = 9999;
export const LINH_THACH = 1e12;
export const CHU = 200;
// Đạo hiệu theo vị trí trên Thiên Bảng: [từ hạng đầu tới hạng này, đạo hiệu]
const DAO_HIEU = [[1, 'Thiên Hạ Đệ Nhất'], [3, 'Tuyệt Thế Thiên Kiêu'], [10, 'Nhất Phương Bá Chủ'], [50, 'Danh Chấn Bát Hoang'], [Infinity, 'Sơ Nhập Giang Hồ']];
export const daoHieu = (bac) => DAO_HIEU.find(([den]) => bac <= den)[1];
export const THUONG = ['', 'thương nhẹ', 'thương nặng', 'trọng thương'];

// Áp chế: hơn kém bao nhiêu đại cảnh giới (tiểu cảnh giới tính phần mười). Hai bản ở máy chủ và mod phải giống nhau, test/cuop.mjs đối chiếu.
const kep = (x, a, b) => Math.min(b, Math.max(a, Math.round(x)));
export const apChe = (x, y) => (x.c * 10 + x.tc - y.c * 10 - y.tc) / 10;
export const TI_LE = {
  ban: (d) => kep(5 + 5 * d, 5, 30), // giao dịch: bên cao hơn trở mặt
  cuop: (d) => kep(50 + 15 * d, 5, 95), // ra tay cướp, d âm khi kẻ cướp yếu hơn
  mat: (d) => kep(20 + 14 * Math.max(0, d), 20, 90), // khí huyết bên thua mất
  muc: (mat) => (mat < 40 ? 1 : mat < 70 ? 2 : 3), // thương nhẹ, thương nặng, trọng thương
  phan: (d) => kep(5 + 3 * d, 5, 20), // linh thạch bị cướp
};
