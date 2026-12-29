// Mọi con số cân bằng. Lời lãi tính theo phần thọ nguyên trôi qua, nên cảnh giới nào cũng đáng giá như nhau.
export const ID = 'gia_toc';

/** Giá một viên đan kéo thọ ở cảnh giới cg: thước đo giàu nghèo, cùng đường giá với mod Trăm Cảnh Giới. */
export const thuoc = (cg) => (cg <= 5 ? [20, 60, 250, 1000, 4000, 12000][cg] : 12000 * ((cg + 1) / 6) ** 1.5);
/** Cỡ làm ăn của sản nghiệp cấp `cap`: hai cấp ứng một đại cảnh giới. */
export function co(cap) {
  const x = (cap - 1) / 2;
  const d = Math.floor(x);
  return thuoc(d) ** (1 - (x - d)) * thuoc(d + 1) ** (x - d);
}

export const ME = 0.01; // một mẻ = 1% thọ nguyên của cảnh giới đang đứng
export const LOI = 5; // lời mỗi đời thọ, tính bằng `co(cap)`
export const GIA_NANG = 2;
export const VANG_QUAN_SU = 0.6; // không ai trông thì chỉ được chừng này
export const SAO = 0.12; // mỗi sao đúng nghề của quản sự
export const TRE = { he: 0.4, me: 5 }; // sự cố bỏ mặc: còn 40% trong 5 mẻ
export const SU_CO = 0.05; // khả năng mỗi mẻ có chuyện
export const GIAI = { goc: 0.35, sao: 0.12, tien: 0.3 }; // quản sự tự lo được; chi tiền thì mất chừng này × co(cap)
export const GUI = { gia: 0.8, moiMe: 0.15 }; // hàng ký gửi: được 80% giá, mỗi mẻ bán tối đa chừng này × co(cap)
export const BAN_KHO = 0.6;
export const DUOC_VIEN_THEM = 0.3; // Dược Viên cấp ngang Đan Dược Phô thì cửa hàng lời thêm 30%
export const DON_LON = { can: 3, gia: 2.5 };

export const giaKhaiToc = (cg) => tron(2 * thuoc(cg));
export const giaMo = tron2(1);
export const giaNang = (cap) => tron(GIA_NANG * co(cap + 1));
export const giaPhu = (phu) => tron(3 * co(5 * phu));
export const giaThue = (cg) => tron(0.4 * thuoc(cg));
export const tranCap = (phu, cg) => Math.min(5 * phu, 2 * (cg + 1));
export const soGhe = (phu) => Math.min(6, phu + 1);
function tron2(x) { return tron(x * GIA_NANG * co(1)); }
export function tron(x) { const m = 10 ** Math.max(0, Math.floor(Math.log10(x)) - 1); return Math.max(1, Math.round(x / m) * m); }

/** hang: phần giá trị ra thành hàng nhập kho, còn lại ra linh thạch. loai: nguồn hàng. nghe: nghề quản sự hợp. */
export const NHA = {
  linh_thach: { ten: 'Mỏ Linh Thạch', nhom: 'mo', nghe: 'khoang', loi: 1, hang: 0, mo: 'Mạch sâu dưới núi, đào xuống ba trượng mới nghe tiếng đá ngân.' },
  huyen_thiet: { ten: 'Mỏ Huyền Thiết', nhom: 'mo', nghe: 'khoang', loi: 1.3, hang: 0.8, mo: 'Quặng nặng gấp ba sắt thường. Thợ mỏ ở đây không ai cao.' },
  linh_ngoc: { ten: 'Mỏ Linh Ngọc', nhom: 'mo', nghe: 'khoang', loi: 1.3, hang: 0.8, mo: 'Ngọc non còn ấm. Phải đào bằng tay, chạm cuốc vào là nứt.' },
  duoc_vien: { ten: 'Dược Viên', nhom: 'tiem', nghe: 'dan', loi: 1.2, hang: 0.8, mo: 'Bảy luống linh thảo, trẻ con trong tộc thay nhau thức canh sâu.' },
  dan_pho: { ten: 'Đan Dược Phô', nhom: 'tiem', nghe: 'dan', loi: 1.3, hang: 0.4, mo: 'Quầy gỗ thơm mùi đan, sổ nợ dày hơn sổ thu.' },
  thuong_doi: { ten: 'Thương Đội', nhom: 'tiem', nghe: 'buon', loi: 1.2, hang: 0, mo: 'Mười hai cỗ xe, đi nửa năm mới về, lần nào cũng thiếu một con ngựa.' },
};
export const NGHE = { khoang: 'Khai khoáng', dan: 'Đan dược', buon: 'Buôn bán' };
/** Quặng của game cho hai mỏ; món nào bản game sau bỏ thì tự bỏ qua. */
export const QUANG = {
  huyen_thiet: ['thiet_khoang', 'han_thiet', 'u_minh_thiet', 'tu_kim', 'thien_ngoai_van_thiet', 'canh_kim_tinh'],
  linh_ngoc: ['chu_sa', 'kim_tinh_phien', 'phoi_thanh_ngoc', 'phong_van_thach', 'huyen_suong_thach', 'phoi_han_ngoc', 'dan_loi_thach', 'ngu_sac_than_thach'],
};
export const PHAM_TOC = [[1, 'Tiểu tộc'], [2, 'Vọng tộc'], [4, 'Thế gia'], [8, 'Cổ tộc'], [16, 'Tiên tộc'], [30, 'Vạn cổ thế gia']];
export const phamToc = (phu) => PHAM_TOC.filter(([p]) => phu >= p).at(-1)[1];

export const SU = {
  sap: { nha: ['linh_thach', 'huyen_thiet', 'linh_ngoc'], ten: 'Hầm mỏ sập', chu: 'Vách hầm đổ lúc giữa ca. Bên trong còn tiếng gõ.', tien: 'Bỏ tiền đào cứu', xong: 'Người trong hầm ra được hết, mỏ đào tiếp.' },
  thu: { nha: ['linh_thach', 'huyen_thiet', 'linh_ngoc'], ten: 'Yêu thú chiếm mỏ', chu: 'Một con yêu thú nằm ngủ chắn ngang cửa mỏ. Chưa ai dám hỏi nó ngủ đến bao giờ.', tien: 'Thuê người đuổi đi', xong: 'Yêu thú bỏ đi, cửa mỏ lại mở.' },
  sau: { nha: ['duoc_vien'], ten: 'Sâu ăn linh thảo', chu: 'Sáng ra ba luống chỉ còn cuống. Sâu ăn no nằm phơi nắng trên lá.', tien: 'Mua thuốc trừ sâu', xong: 'Sâu chết sạch, luống mới đã nảy mầm.' },
  pha_gia: { nha: ['dan_pho'], ten: 'Đối thủ phá giá', chu: 'Tiệm đối diện bán rẻ một nửa, còn tặng thêm chén trà.', tien: 'Hạ giá theo họ', xong: 'Tiệm đối diện hết tiền trước, khách quay về.' },
  cuop: { nha: ['thuong_doi'], ten: 'Cướp chặn thương đội', chu: 'Bọn cướp giữ xe ở đèo, gửi về một lá thư đầy lỗi chính tả.', tien: 'Nộp tiền chuộc', xong: 'Xe về đủ mười hai cỗ, ngựa vẫn thiếu một con.' },
  don: { nha: ['dan_pho'], don: true, ten: 'Đơn đan lớn', chu: 'Quản gia nhà quyền quý tới hỏi mua đan gấp, trả giá cao, không nói cho ai uống.' },
};
