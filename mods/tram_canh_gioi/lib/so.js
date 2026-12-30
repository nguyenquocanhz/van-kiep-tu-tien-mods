// Mọi con số cân bằng của mod nằm ở đây. k = số cảnh giới tính từ Hóa Thần (Hóa Thần k = 0, cảnh giới thứ 100 k = 94).
export const ID = 'tram_canh_gioi';
export const GOC = 5; // Hóa Thần
export const TONG = 100;

/** Tỉ lệ bậc so với Hóa Thần; mọi đường cong lũy thừa đều dựa vào đây. */
export const bac = (cg) => (cg + 1) / (GOC + 1);
const luy = (cg, mu) => (cg <= GOC ? 1 : bac(cg) ** mu);

export const TU_VI_TANG = 1.06; // tu vi cần: nhân chừng này mỗi cảnh giới
export const CONG_PHAP = 1.05; // công pháp của mod: +5% tu vi mỗi cảnh giới, cộng dồn lũy thừa
export const heThoNguyen = (cg) => luy(cg, 1.8);
export const heTien = (cg) => luy(cg, 1.5); // linh thạch rơi, giá đan, sản lượng mỏ
export const heLinhLuc = (cg) => luy(cg, 0.5);
export const heDiDuong = (cg) => luy(cg, 0.7);
export const heTuVi = (cg) => (cg <= GOC ? 1 : TU_VI_TANG ** (cg - GOC));
export const heCongPhap = (cg) => CONG_PHAP ** cg;
/** Tỉ lệ đột phá gốc: 45% ở cảnh giới đầu, giảm dần còn 25%. */
export const tiLeDotPha = (cg) => 0.25 + 0.2 * (1 - (cg - GOC - 1) / (TONG - GOC - 2));
export const DOT_PHA_DAN = 0.15;

const tron = (x) => { const m = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.round(x / m) * m; };
export const namDanTho = (thoGoc) => Math.max(3, tron(thoGoc * 0.05));
export const giaDan = (cg, loai) => tron((cg <= GOC ? [20, 60, 250, 1000, 4000, 12000][cg] : 12000 * heTien(cg)) * (loai === 'pha' ? 1.5 : 1));

// Thưởng nghề: mỗi bậc nghề đã đạt (cộng cả bốn nghề)
export const NGHE_HE = 0.04; // khí huyết và linh lực
export const NGHE_GIAP = 0.01; // hộ thể
export const thuongNghe = (bacNghe, cg) => bacNghe * NGHE_HE * 1.01 ** cg;

// Mỏ linh thạch, tính cho mỗi lần đào
export const MO = { nam: 0.1, sap: 0.06, sanLuong: 0.5 };
// Hạ được yêu vật trong mỏ: hút lại tu vi của nó nhân chừng này, kèm linh thạch (dao động ±10%)
export const HA_QUAI = { tuVi: 10, linhThach: 100000 };
export const tiLeQuai = (linhKhi) => Math.min(0.35, 0.03 + 0.03 * Math.max(0, linhKhi));

// Thang cảnh giới. Năm cảnh giới đầu còn ở Nhân Giới, mỗi giới sau mở bằng Đài Phi Thăng.
const nhan = (ds, duoi) => ds.flatMap((t) => duoi.map((d) => `${t} ${d}`));
const VI = ['Hạ Vị', 'Trung Vị', 'Thượng Vị'];
const TRONG = ['Nhất Trọng', 'Nhị Trọng', 'Tam Trọng'];
const PHAM = ['Nhất', 'Nhị', 'Tam', 'Tứ', 'Ngũ', 'Lục', 'Thất', 'Bát', 'Cửu'];
const THANG = [
  { id: 'nhan', ten: 'Nhân Giới', canh: ['Luyện Hư', 'Phản Hư', 'Hợp Đạo', 'Đại Thừa', 'Độ Kiếp'] },
  { id: 'tien', ten: 'Tiên Giới', hieu: 'Tiên Linh', canh: nhan(['Chân Tiên', 'Thiên Tiên', 'Huyền Tiên', 'Kim Tiên', 'Thái Ất Kim Tiên', 'Đại La Kim Tiên'], VI) },
  { id: 'than', ten: 'Thần Giới', hieu: 'Thần Huyết', canh: nhan(['Chân Thần', 'Thiên Thần', 'Thần Tướng', 'Thần Vương', 'Thần Hoàng', 'Thần Đế', 'Thần Tôn', 'Chuẩn Chí Tôn'], VI) },
  { id: 'chi_ton', ten: 'Chí Tôn Giới', hieu: 'Chí Tôn', canh: [...PHAM.map((x) => `Chí Tôn ${x} Phẩm`), 'Chí Tôn Viên Mãn'] },
  {
    id: 'hon_don', ten: 'Hỗn Độn Giới', hieu: 'Hỗn Độn',
    canh: [...nhan(['Ngộ Đạo', 'Minh Đạo', 'Lập Đạo', 'Hợp Đạo', 'Dung Đạo', 'Hóa Đạo', 'Chứng Đạo', 'Đạo Quân', 'Đạo Chủ', 'Đạo Tổ', 'Vĩnh Hằng', 'Siêu Thoát'], TRONG).map((x) => `Khai Đạo · ${x}`), 'Hỗn Độn Chúa Tể'],
  },
];
/** Tên 94 cảnh giới mới, theo thứ tự. */
export const TEN = THANG.flatMap((g) => g.canh);
/** Các giới kèm cảnh giới đầu (tu) và cuối (den). */
export const GIOI = THANG.reduce((ds, g) => {
  const tu = ds.length ? ds.at(-1).den + 1 : 0;
  return [...ds, { id: g.id, ten: g.ten, hieu: g.hieu, tu, den: ds.length ? tu + g.canh.length - 1 : GOC + g.canh.length }];
}, []);
export const gioiCua = (cg) => GIOI.find((g) => cg <= g.den) ?? GIOI.at(-1);
/** Giới sẽ mở khi đứng ở cảnh giới cuối của giới này; không phải cửa thì undefined. */
export const gioiKe = (cg) => { const i = GIOI.findIndex((g) => g.den === cg); return i < 0 ? undefined : GIOI[i + 1]; };

// Linh Tinh: một viên đổi ngang chừng này linh thạch, luyện hóa được phần tu vi này của tiểu cảnh giới
export const LINH_TINH = { gia: 10000, tuVi: 0.02, tiLeRoi: 0.25 };

// Đạo lữ
export const DAO_LU = { haoCam: 60, duNgoan: 15, tuVi: 0.05, toiDa: 3 };

// Con đường nhục thân: bậc và cảnh giới tối thiểu để luyện bậc đó
export const THE = [
  ['Luyện Bì', 0], ['Luyện Cân', 1], ['Luyện Cốt', 2], ['Hoán Huyết', 3], ['Luyện Tạng', 4], ['Kim Cang Thân', 5], ['Bất Diệt Thể', 8],
  ['Tiên Thể', 11], ['Kim Tiên Thể', 20], ['Đại La Thể', 26], ['Thần Thể', 29], ['Thần Vương Thể', 38], ['Chí Tôn Thể', 53],
  ['Nhục Thân Thành Thánh', 63], ['Nhục Thân Chứng Đạo', 81],
];
export const HOA_HAU = 10; // hỏa hầu cần cho một bậc
export const TOI_THE = { hoaHau: 2, thuong: 0.08, gia: 0.5 }; // mỗi năm tôi thể: hỏa hầu, tỉ lệ bị thương nhẹ, phần giá Diên Thọ Đan
export const HE_THE = { mau: 0.06, than: 0.05, phap: 0.02, giap: 0.008 }; // mỗi bậc
export const dotPhaThe = (bac) => (bac >= THE.length ? 0.2 : bac >= THE.length - 1 ? 0.1 : 0);

// Thiên kiếp: độ xong mới xung kích được cảnh giới có kiếp. Hộ thân về 0 là thất bại.
export const KIEP = {
  tu: 4, // từ cửa Nguyên Anh
  dot: [3, 5, 6, 7, 9], // số đợt theo giới
  ten: ['Tam Cửu Thiên Kiếp', 'Ngũ Hành Tiên Kiếp', 'Lục Đạo Thần Kiếp', 'Thất Sát Chí Tôn Kiếp', 'Cửu Cửu Hỗn Độn Kiếp'],
  tongLuc: 200, // tổng sức kiếp chia đều các đợt; đợt cuối nặng gấp rưỡi
  dung: 0.45, sai: 1.15, lap: 1.35, // chống đúng cách, sai cách, lặp lại cách vừa dùng
  tinh: 0.35, nuot: 1.7, // tế Linh Tinh, há miệng nuốt kiếp lực
  tran: 25, daoLu: 8, theGiam: 0.015, // hộ trận, mỗi đạo lữ hộ pháp, mỗi bậc nhục thân bớt sát thương
  hoanMy: 60, vung: 25, // hộ thân còn lại
  dotPha: [0, 0, 0.1, 0.2], loiVan: 0.01, hoi: 2, matTuVi: 0.15,
};
/** Cảnh giới `cg` có kiếp chặn cửa không: cửa giới đã có Đài Phi Thăng; trong mỗi giới cứ ba bậc một lần. */
export const coKiep = (cg) => {
  if (cg < KIEP.tu || cg >= TONG) return false;
  const g = gioiCua(cg);
  if (g === GIOI[0]) return true;
  return cg !== g.tu && ((cg - g.tu) % 3 === 0 || cg === TONG - 1);
};

// Nới bình cảnh: phần ngưỡng được nới mỗi lần; lặp lại cùng một cách ở cùng một ải thì chỉ còn `lap` của lần trước.
export const NGO = {
  ngo_dao: 0.4, ngo_dao_hut: 0.1, hoa_pham: 0.6, don_ngo: 0.5,
  hong_tran: [0.05, 0.2, 0.45, 0.75], // theo số cửa vượt được
  lap: 0.5, nam: { ngo_dao: 2, hoa_pham: 10, hong_tran: 3 },
  tamDac: 0.15, // ở Đại viên mãn không còn ải để nới: đổi thành tỉ lệ đột phá, trần chừng này
};
export const NHIEN_THO = 1000; // năm thọ của một viên Nhiên Thọ Đan

// Đan Thần: bậc luyện đan của mod, đứng trên Đan thánh (game khóa cứng năm bậc nên không nối thẳng được)
export const DAN_THAN = {
  bacGoc: 4, canh: 5, me: 30, tinh: 20, // đứng ở Đan thánh, cảnh giới, số mẻ thành, Linh Tinh dẫn kiếp
  hut: 10, // trượt đan kiếp thì mất chừng này mẻ
  hong: 0.5, thuong: 0.3, // tỉ lệ hỏng nhân; phần thành được đẩy lên Thượng phẩm
  chiSo: { than_thuc: 5, ngo_tinh: 5 }, tuVi: 0.5,
};

export const ID_LINH_TINH = 'item.tram_canh_gioi_linh_tinh';

// Pháp bảo nuôi cấp: mỗi cảnh giới mở thêm `moiCanh` cấp; hệ số tăng theo căn bậc hai của cấp nên cấp cao không vọt.
export const PHAP_BAO = { toiDa: 2, moiCanh: 3, he: 0.04, thuc: [10, 50, 150], thucHe: 0.1, gia: 0.3, mua: 2 };
export const capBaoTran = (cg) => PHAP_BAO.moiCanh * (cg + 1);
export const bacThuc = (cap) => PHAP_BAO.thuc.filter((x) => cap >= x).length; // số lần khí linh thức tỉnh
export const heBao = (cap) => PHAP_BAO.he * Math.sqrt(cap) * (1 + PHAP_BAO.thucHe * bacThuc(cap));
/** Giá lên từ cấp `cap`: linh thạch theo cảnh giới ứng với cấp, cấp tròn chục cần thêm Linh Tinh. */
export const giaBao = (cap) => ({ tien: Math.round(PHAP_BAO.gia * giaDan(Math.min(TONG - 1, Math.floor(cap / PHAP_BAO.moiCanh)), 'tho')), tinh: (cap + 1) % 10 ? 0 : (cap + 1) / 10 });

// Linh thú: tầng = cảnh giới × 4 + tiểu cảnh giới, không vượt chủ. Sức so với một đồng minh cùng cảnh giới.
export const LINH_THU = {
  can: 10, thang: 3, thangManh: 6, thangYeu: 1, duoi: 8, duoiHe: 3, // linh lực cần mỗi tầng; được mỗi trận thắng; kém chủ từ `duoi` tầng thì lớn nhanh gấp `duoiHe`
  an: 5, giaAn: 0.1, mua: 3, suc: 0.55, mach: 0.1, machMax: 5,
};
export const giaMach = (mach) => 5 * (mach + 1) ** 2; // Linh Tinh để khai một bậc huyết mạch

// Truy tra kẻ thù: giá theo cảnh giới kẻ bị tìm, tin dùng được `nam` năm
export const TRUY_TRA = { gia: 0.5, nam: 5 };
export const giaTruyTra = (cg) => Math.round(TRUY_TRA.gia * giaDan(cg, 'tho'));
// Trường Hà Thời Gian: gọi đệ tử đã chết về. Mỗi lần gọi lại cùng một người thì thọ nguyên phải trả gấp đôi.
export const TRUONG_HA = { canh: GOC, tho: 0.05, tien: 3, giu: 30, tuoi: 0.5 };
export const giaTruongHa = (cg, canhDe, thoNguyen, lan) => ({ tho: Math.max(1, Math.round(TRUONG_HA.tho * thoNguyen * 2 ** lan)), tien: Math.round(TRUONG_HA.tien * giaDan(Math.min(cg, canhDe), 'tho')) });

// Đạo Cơ Thạch: bồi dưỡng phẩm nền của cảnh giới đang ở, hoặc mang vào lúc đột phá để dễ ra phẩm cao.
// gia: giá gốc; ban: giá bán ở trấn so với một viên Diên Thọ Đan cùng cảnh giới; len: thêm chừng này cơ hội lên một bậc; bac: cộng thẳng bậc phẩm
export const NEN = {
  da: {
    ha: { ten: 'Hạ phẩm Đạo Cơ Thạch', bacVat: 4, gia: 300, ban: 0.5, len: 0.15 },
    trung: { ten: 'Trung phẩm Đạo Cơ Thạch', bacVat: 5, gia: 1500, ban: 3, len: 0.3 },
    thuong: { ten: 'Thượng phẩm Đạo Cơ Thạch', bacVat: 7, gia: 8000, bac: 1 },
  },
  canh: 2, hop: 5, toiDa: 10, nam: 0.01, namMax: 40,
  roi: { thuong: 0.04, tinh_anh: 0.12, boss: 0.3 }, loai: [['thuong', 0.05], ['trung', 0.3], ['ha', 1]], kem: 2, // kẻ địch kém quá `kem` cảnh giới thì không rơi
};
export const idDa = (k) => `item.${ID}_da_${k}`;
export const soDa = (cg) => Math.max(1, Math.min(NEN.toiDa, cg - 1)); // số viên cho một lần bồi dưỡng
export const namBoi = (thoNguyen) => Math.max(1, Math.min(NEN.namMax, Math.round(thoNguyen * NEN.nam)));
export const giaDa = (cg, k) => Math.max(NEN.da[k].gia, Math.round(NEN.da[k].ban * giaDan(cg, 'tho')));

// Truy chân linh người thân: ở lại Trường Hà (kéo về bằng thọ nguyên) hoặc bị một điện Địa Phủ giữ (đòi người hay ký khế ước)
export const CHAN_LINH = { canh: 1, gia: 0.3, song: 0.5, canhTo: 2, dien: 3, haoCam: 80 }; // canhTo: cảnh giới của người mất trước đầu kiếp (game chỉ nhớ tên); dien: rút trong mấy điện cao nhất ngươi đánh nổi
export const giaTruyLinh = (cg) => Math.round(CHAN_LINH.gia * giaDan(Math.max(1, cg), 'tho'));
export const KHE_UOC = { tinh: 10, moiCanh: 5, nam: 30, phanTho: 0.05 };
export const giaKhe = (canhNguoi, thoNguyen) => ({ tinh: KHE_UOC.tinh + KHE_UOC.moiCanh * canhNguoi, nam: Math.max(KHE_UOC.nam, Math.round(thoNguyen * KHE_UOC.phanTho)) });

// Linh địa và Tụ Linh Trận: mỗi bậc trận thêm `moiBac` tỉ lệ đột phá ở nơi linh khí đặc nhất (thang linh khí của game 0 tới 5), nơi loãng hơn thì giảm theo.
export const TU_LINH = { moiBac: 0.04, toiDa: 5, khiMax: 5, giaDo: 0.1, hien: 6, tinhTu: 2 }; // tinhTu: từ bậc này lên bậc kế mới cần Linh Tinh
export const themTuLinh = (bac, khi) => TU_LINH.moiBac * bac * Math.max(0, Math.min(1, khi / TU_LINH.khiMax));
export const giaTuLinh = (cg, bac) => ({ tien: giaDan(cg, 'tho') * (bac + 1), tinh: Math.max(0, bac + 1 - TU_LINH.tinhTu) });
export const tenKhi = (khi) => (khi >= 4.5 ? 'Đậm đặc' : khi >= 3 ? 'Dồi dào' : khi >= 1.5 ? 'Trung bình' : 'Loãng');

// Linh vực: vùng xanh đậm trên bản đồ. luoi: chia bản đồ thành chừng này ô, mỗi ô một vùng; banKinh theo đơn vị bản đồ
export const LINH_VUC = { dotPha: 0.7, banKinh: 20, luoi: [8, 5], hien: 5 };

// Thu đồ. ti: mốc cộng dồn tư chất của mỗi thiếu niên; gia: lễ nhận đồ đệ so với giá Diên Thọ Đan; congHien theo số ải đã qua
export const THU_DO = {
  chuKy: 12, keoDai: 5, soTong: 5, nguoi: 3, hien: 8, canh: 2, canhChanTruyen: 3, haoCam: 45, congHien: [0, 10, 30, 80],
  ti: [['thien_kieu', 0.05], ['thien_tai', 0.3], ['kha', 0.7], ['pham', 1]], tiDaiDien: [['thien_kieu', 0.15], ['thien_tai', 0.55], ['kha', 1]],
  gia: { pham: 0.05, kha: 0.2, thien_tai: 1, thien_kieu: 3 },
};
export const giaThuDo = (cg, pham) => Math.round(THU_DO.gia[pham] * giaDan(Math.max(1, cg), 'tho'));

// Danh hiệu và điểm luân hồi. `cong`: mỗi danh hiệu tăng chừng này điểm của kiếp vừa hết; `tien`: linh thạch mang sang kiếp mới cho mỗi danh hiệu và mỗi cảnh giới kiếp trước
export const DANH_HIEU = { cong: 0.02, congMax: 0.6, tien: 20, diemThe: 5, diemVan: 10, diemThu: 5, capBao: 10, canhGiu: 9 };
/** Game nhân đôi điểm mỗi cảnh giới; tới cảnh giới 100 thành số 31 chữ số nên từ Chân Tiên trở lên tăng theo bình phương. */
export const diemCanh = (cg, tieu, goc) => {
  if (cg <= DANH_HIEU.canhGiu) return goc(cg, tieu);
  const o = (c) => goc(DANH_HIEU.canhGiu, 0) * ((c + 1) / (DANH_HIEU.canhGiu + 1)) ** 2;
  return Math.round(o(cg) + (tieu * (o(cg + 1) - o(cg))) / 5);
};

// Mỏ Linh Tinh. mo: số mỏ; can: cảnh giới cần; duoc: số viên mỗi lần đào; tru: trữ lượng; hoi: số năm mỏ cạn đầy lại; cach: khoảng cách mong muốn giữa hai mỏ
export const MO_TINH = { nam: 0.25, hoi: 20, cach: 60, pham: [
  { ten: 'Hạ phẩm', mo: 8, can: 1, duoc: [1, 2], tru: 10, sap: 0.04, mau: 0x6f8f3a },
  { ten: 'Trung phẩm', mo: 6, can: 2, duoc: [2, 4], tru: 25, sap: 0.06, mau: 0x1f8a94 },
  { ten: 'Thượng phẩm', mo: 4, can: 3, duoc: [5, 8], tru: 60, sap: 0.09, mau: 0x7a3fb0 },
  { ten: 'Cực phẩm', mo: 2, can: 4, duoc: [12, 20], tru: 150, sap: 0.12, mau: 0xc8860a },
] };

// Đồ từ Luyện Hư trở lên: mỗi giới một phẩm (Thần phẩm của game hệ số 7,5). Trong cùng phẩm, đồ của bậc cao nhất mạnh hơn bậc đầu `tang`.
export const DO_MOI = {
  tang: 0.14,
  theoKip: 5, // chiêu của món đồ còn mạnh theo pháp lực chủ tới bậc này kể từ cảnh giới của nó
  pham: [
    { id: 'hu', ten: 'Hư phẩm', mau: '#4d7f9e', heSo: 8.5, hoi: 0.72, nam: 30 },
    { id: 'chan_tien', ten: 'Chân Tiên phẩm', mau: '#2f8f7a', heSo: 10, hoi: 0.74, nam: 40 },
    { id: 'chan_than', ten: 'Chân Thần phẩm', mau: '#b5651d', heSo: 12.5, hoi: 0.76, nam: 50 },
    { id: 'chi_ton', ten: 'Chí Tôn phẩm', mau: '#8a3ab9', heSo: 15, hoi: 0.78, nam: 60 },
    { id: 'hon_don', ten: 'Hỗn Độn phẩm', mau: '#a8324a', heSo: 18, hoi: 0.8, nam: 70 },
  ],
  gia: { binh: 27000, giap: 20000, tam: 25000, thuat: 26000 }, // nhân heTien của cảnh giới
  roi: { thuong: 0.04, tinh_anh: 0.12, boss: 0.35 }, // tỉ lệ rơi khi hạ địch từ Luyện Hư trở lên, theo hạng
  kem: 2, // địch thấp hơn mình quá chừng này bậc thì không rơi
};
