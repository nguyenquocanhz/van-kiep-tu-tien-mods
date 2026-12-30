// Số cân bằng và danh sách vùng đất mới. Thêm một vùng thì thêm một mục vào CHAU.
export const ID = 'thien_dao';

/**
 * Bảy châu giữa biển, tọa độ trên bản đồ 1920 × 1080 của game.
 * than: [x, y, bán kính ngang, bán kính dọc]; ve: nét phủ đất; bia: tấm bia Thiên Đạo của châu, noi: các nơi còn lại.
 * ngan: đạo ngân nhận được khi tham ngộ xong bia.
 */
export const CHAU = [
  {
    id: 'phu_tang', ten: 'Phù Tang Châu', than: [1768, 158, 96, 66], can: 2, cap: 2.4, ve: { sum: 5, tung: 2, co: 2 }, nui: 2,
    mo: 'Cây dâu cổ thụ mọc kín sườn đồi phía đông, sáng nào cũng thấy mặt trời trước cả hai bờ đại lục.',
    bia: ['Mộc Đạo Bia', 1752, 146], noi: [['Phù Tang Lâm', 'rung', 1802, 132], ['Dương Cốc', 'coc', 1790, 188], ['Đông Cực Phường Thị', 'phuong_thi', 1712, 172]],
    ngan: ['Sinh Cơ', { maxHp: 0.06 }], thu: 'Mộc Linh Thủ Bia',
  },
  {
    id: 'vu_an', ten: 'Vụ Ẩn Châu', than: [150, 142, 94, 64], can: 3, cap: 3, ve: { tung: 6, sum: 1, co: 1 }, nui: 3,
    mo: 'Sương phủ quanh năm, đứng cách mười bước đã không thấy mặt nhau.',
    bia: ['Thủy Đạo Bia', 138, 130], noi: [['Mê Vụ Đầm', 'dam', 98, 160], ['Ẩn Tiên Cốc', 'coc', 188, 118], ['Vụ Hải Phường Thị', 'phuong_thi', 196, 166]],
    ngan: ['Thủy Nguyên', { spiritMax: 0.08 }], thu: 'Thủy Linh Thủ Bia',
  },
  {
    id: 'man_hoang', ten: 'Man Hoang Châu', than: [160, 968, 104, 62], can: 3, cap: 3.2, ve: { sum: 4, keo: 2, doi: 2, co: 2 }, nui: 2,
    mo: 'Dấu chân thú to bằng cái giếng, trong rừng không có lấy một con đường.',
    bia: ['Thổ Đạo Bia', 150, 952], noi: [['Vạn Thú Lâm', 'rung', 96, 978], ['Bất Chu Tàn Đỉnh', 'nui', 204, 946], ['Man Vương Tế Đài', 'di_tich', 190, 1000]],
    ngan: ['Hậu Thổ', { guard: 0.03 }], thu: 'Thổ Linh Thủ Bia',
  },
  {
    id: 'phan_thien', ten: 'Phần Thiên Châu', than: [775, 1006, 88, 42], can: 3, cap: 3.4, ve: { doi: 6, keo: 1, co: 1 }, nui: 4,
    mo: 'Cát nóng chảy thành thủy tinh, ban đêm mặt đất vẫn đỏ như than.',
    bia: ['Hỏa Đạo Bia', 768, 994], noi: [['Xích Diễm Sơn', 'nui', 726, 1006], ['Lưu Ly Sa Nguyên', 'di_tich', 822, 1014]],
    ngan: ['Ly Hỏa', { spellPower: 0.06 }], thu: 'Hỏa Linh Thủ Bia',
  },
  {
    id: 'quy_khu', ten: 'Quy Khư Châu', than: [1796, 862, 80, 72], can: 4, cap: 4, ve: { tung: 2, doi: 2, co: 4 }, nui: 3,
    mo: 'Nước bốn biển đổ về đây rồi mất hút. Xác thuyền nghìn năm nằm ngửa trên bãi cạn.',
    bia: ['Kim Đạo Bia', 1786, 850], noi: [['Trầm Chu Bãi', 'di_tich', 1758, 898], ['Vạn Lưu Hồ', 'ho', 1832, 836], ['Quy Khư Phường Thị', 'phuong_thi', 1820, 896]],
    ngan: ['Canh Kim', { bodyPower: 0.08 }], thu: 'Kim Linh Thủ Bia',
  },
  {
    id: 'huyen_bang', ten: 'Huyền Băng Châu', than: [886, 176, 112, 72], can: 4, cap: 4.3, ve: { thong: 7, co: 1 }, nui: 6,
    mo: 'Tuyết rơi không ngớt giữa hai đại lục, dưới lớp băng dày có bóng người đứng.',
    bia: ['Lôi Đạo Bia', 878, 162], noi: [['Vạn Niên Băng Nguyên', 'di_tich', 828, 192], ['Hàn Ngọc Phong', 'dinh', 936, 150], ['Tuyết Hồn Đàm', 'ho', 930, 206]],
    ngan: ['Thiên Lôi', { dotPha: 0.04 }], thu: 'Lôi Linh Thủ Bia',
  },
  {
    id: 'thien_dao', ten: 'Thiên Đạo Châu', than: [884, 396, 64, 48], can: 5, cap: 5, ve: { sum: 2, thong: 2, co: 4 }, nui: 5,
    mo: 'Hòn đảo ở chính giữa trời đất. Mây trên đầu xoay chậm quanh một điểm không bao giờ dời.',
    bia: ['Thiên Đạo Bia', 882, 388], noi: [['Vấn Thiên Đài', 'dinh', 916, 410], ['Luân Hồi Cốc', 'coc', 852, 412]],
    ngan: ['Thiên Tâm', { tuVi: 0.15 }], thu: 'Thiên Đạo Hóa Thân',
  },
];
export const slotBia = (c) => `slot.${ID}_${c.id}_bia`;
export const slotNoi = (c, i) => `slot.${ID}_${c.id}_${i + 1}`;
export const slotChau = (c) => [slotBia(c), ...c.noi.map((_, i) => slotNoi(c, i))];
export const HOP_DAO = { dotPha: 0.08, tuVi: 0.15 }; // thêm khi đủ bảy đạo ngân
export const BIA = { nam: 3, tuVi: 0.5, cong: 10 };
export const HAI_DO = { gia: 0.2, vuot: 40 }; // phần giá theo cảnh giới; bán kính mở mây thêm quanh châu

/** Thiên vận luân phiên của cả thế giới. tuVi, dotPha: cộng thêm; khi: linh khí; roi, gia, uy: hệ số nhân; cong: hệ số công đức. */
export const VAN = [
  { id: 'phuc_to', ten: 'Linh Khí Phục Tô', mo: 'Linh mạch khắp nơi cùng thức giấc.', he: { tuVi: 0.2, khi: 1 }, w: 3 },
  { id: 'thuy_quyen', ten: 'Thiên Đạo Thùy Quyến', mo: 'Trời cao mở lối, bình cảnh mỏng đi.', he: { dotPha: 0.08 }, w: 2 },
  { id: 'thai_binh', ten: 'Thái Bình Thịnh Thế', mo: 'Bốn biển yên ổn, chợ búa đông vui.', he: { gia: 0.85, cong: 1.5 }, w: 3 },
  { id: 'van_bao', ten: 'Vạn Bảo Xuất Thế', mo: 'Bảo quang phóng lên trời, đêm nào cũng có.', he: { roi: 1.6 }, w: 2 },
  { id: 'hien_hoa', ten: 'Đại Đạo Hiển Hóa', mo: 'Đạo văn hiện giữa mây, ai ngẩng đầu cũng thấy.', he: { tuVi: 0.1, ngo: 0.5 }, w: 2 },
  { id: 'huyet_nguyet', ten: 'Sát Kiếp Giáng Lâm', mo: 'Trăng đỏ treo suốt mùa, ai cũng khó giữ tay.', he: { uy: 1.15, roi: 1.25, cong: 2 }, w: 2 },
  { id: 'hon_loan', ten: 'Thiên Cơ Hỗn Loạn', mo: 'Quẻ nào gieo ra cũng tự đổi. Tu sĩ không dám xung kích.', he: { dotPha: -0.06, gia: 1.1, ngo: 1.5 }, w: 1 },
  { id: 'mat_phap', ten: 'Mạt Pháp Chi Kiếp', mo: 'Linh khí rút như nước triều, việc thiện lúc này đáng quý gấp bội.', he: { tuVi: -0.15, khi: -1, cong: 2.5 }, w: 1 },
];
export const VAN_NAM = [30, 60];

/** Thiên mệnh = công đức trừ nghiệp lực. Bậc là mục cuối cùng có `tu` không vượt quá thiên mệnh. */
export const MENH = [
  { tu: -Infinity, ten: 'Thiên Khí Chi Nhân', he: { tuVi: -0.1, dotPha: -0.08 }, phat: 2 },
  { tu: -100, ten: 'Nghịch Mệnh', he: { tuVi: -0.05, dotPha: -0.04 }, phat: 1 },
  { tu: -30, ten: 'Phàm Mệnh', he: {} },
  { tu: 40, ten: 'Thiên Quyến', he: { tuVi: 0.05, dotPha: 0.02 }, ban: 1 },
  { tu: 150, ten: 'Khí Vận Chi Tử', he: { tuVi: 0.1, dotPha: 0.05 }, ban: 2 },
  { tu: 400, ten: 'Thiên Đạo Đồng Hành', he: { tuVi: 0.2, dotPha: 0.08 }, ban: 3 },
];
export const menhCua = (x) => MENH.findLast((m) => x >= m.tu);
export const TRAN = { yeu: 1, ma: 2, nguoi: 1, trum: 3 }; // hạ yêu thú, ma tu được công đức; hạ tu sĩ chính đạo mang nghiệp
export const PHAT = { cach: 15, tuVi: 0.05, bot: 15 };
export const BAN = { cach: 20 };
export const BO_THI = { gia: 0.5, cong: 5 };
export const HOA_NGHIEP = { cong: 1, nghiep: 2, moi: 10 }; // tiêu 10 công đức xóa 20 nghiệp
export const VAN_THIEN = { cong: 5 };
export const CAI_VAN = { cong: 60, nghiep: 30 };

/** Linh thạch một lần chi theo cảnh giới; quá Hóa Thần thì tăng lũy thừa như Trăm Cảnh Giới. */
export const giaCanh = (cg) => (cg <= 5 ? [20, 60, 250, 1000, 4000, 12000][cg] : Math.round(12000 * ((cg + 1) / 6) ** 1.5));
