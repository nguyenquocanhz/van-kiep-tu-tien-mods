// Pháp khí và công pháp của từng cảnh giới từ Luyện Hư trở lên. Hình ô, chiêu và nội tại chép từ đồ Thần phẩm của game rồi đổi số,
// sức mạnh do phẩm riêng của mỗi giới quyết định (S.PHAM_GIOI).
import * as S from './so.js';

export const LOAI = { binh: 'Binh khí', giap: 'Hộ giáp', tam: 'Tâm pháp', thuat: 'Thuật' };
export const HE_TEN = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };
export const HE_DS = Object.keys(HE_TEN);

/** [tên, đồ gốc, mô tả, tên chiêu] */
const KHUON = {
  binh: {
    kim: ['Canh Kim Đao', 'cung_ky_dao', 'Lưỡi đao mỏng tới mức nhìn nghiêng thì không thấy. Người rèn bảo phải mài nó bằng gió.', 'Canh Kim Đoạn Nhạc'],
    moc: ['Thanh Mộc Thương', 'thanh_moc_than_thuong', 'Cán thương vẫn còn sống, mùa xuân thì trổ lá. Máu người trúng thương nuôi nó xanh hơn.', 'Thanh Mộc Xuyên Tâm'],
    thuy: ['Huyền Thủy Thương', 'long_huyet_thuong', 'Mũi thương lúc nào cũng rịn nước, lau khô rồi lại ướt. Đâm ra nghe như thác đổ.', 'Huyền Thủy Phiên Giang'],
    hoa: ['Ly Hỏa Trượng', 'hoa_lan_truong', 'Đầu trượng giữ một đốm lửa không tắt. Lửa nhỏ, nhưng cái gì nó bén vào cũng cháy hết.', 'Ly Hỏa Phần Thiên'],
    tho: ['Hậu Thổ Côn', 'ham_dia_con', 'Côn đá không khắc chữ nào. Dựng xuống đất thì cắm rễ, nhổ lên phải mất ba hơi.', 'Hậu Thổ Băng Sơn'],
  },
  giap: {
    kim: ['Canh Kim Giáp', 'kim_thue_bao_y', 'Vảy giáp xếp khít như vảy cá, gõ vào kêu tiếng chuông nhỏ. Mũi tên chạm phải thì tự gãy.'],
    moc: ['Thanh Mộc Y', 'hoa_loan_vu_y', 'Áo dệt từ sợi lõi cây còn tươi. Rách chỗ nào thì qua một đêm chỗ ấy lại liền.'],
    thuy: ['Huyền Thủy Bào', 'kim_thue_bao_y', 'Mặt áo gợn như mặt hồ, đòn đánh vào chỉ làm nổi mấy vòng sóng.'],
    hoa: ['Ly Hỏa Y', 'hoa_loan_vu_y', 'Áo đỏ sẫm, mặc giữa trời tuyết vẫn ấm. Bị chém thì vết rách tự cháy rồi khép lại.'],
    tho: ['Hậu Thổ Kính', 'hung_tam_kinh', 'Tấm gương đất nung đeo trước ngực, soi vào chỉ thấy một dãy núi.'],
  },
  tam: {
    kim: ['Canh Kim Tâm Kinh', 'canh_kim_chan_kinh', 'Kinh dạy người ta mài mình như mài kiếm: bỏ đi từng chút, còn lại cái gì thì cái đó sắc.'],
    moc: ['Thanh Mộc Tâm Kinh', 'kien_moc_thien_kinh', 'Đọc một trang thì trong người như có mầm cây nhú lên. Đọc xong quyển, mầm đã thành cây.'],
    thuy: ['Huyền Thủy Tâm Kinh', 'thai_am_han_kinh', 'Chữ trong kinh lúc hiện lúc mất như đáy sông. Phải thở thật chậm mới đọc kịp.'],
    hoa: ['Ly Hỏa Tâm Kinh', 'chuc_dung_hoa_dien', 'Bìa kinh nóng tay. Luyện tới nơi thì chân nguyên chạy trong kinh mạch như lửa gặp gió.'],
    tho: ['Hậu Thổ Tâm Kinh', 'khon_nguyen_than_kinh', 'Cả quyển chỉ dạy cách ngồi yên. Ngồi được thì trời đất xoay quanh mình.'],
  },
  thuat: {
    kim: ['Canh Kim Kiếm Quyết', 'thai_huyen_kiem_kinh', 'Gom kim khí trong mười dặm thành một đường kiếm. Không có kiếm trong tay cũng dùng được.', 'Vạn Kim Nhất Kiếm'],
    moc: ['Thanh Mộc Chú', 'lac_diep_phi_hoa_quyet', 'Đọc chú thì cây cối quanh đó trút lá. Lá bay về phía kẻ địch, không bay ngược lại.', 'Vạn Mộc Tiêu Sát'],
    thuy: ['Huyền Thủy Chưởng', 'vo_tung_phong_chuong', 'Một chưởng nhẹ mà dai như nước thấm. Người trúng chưởng thấy tay chân nặng dần.', 'Trùng Lãng Vô Thanh'],
    hoa: ['Ly Hỏa Ấn', 'dai_nhat_phat_an', 'Ấn quyết bắt xong thì giữa lòng bàn tay có một mặt trời nhỏ.', 'Ly Hỏa Liệu Nguyên'],
    tho: ['Hậu Thổ Quyền', 'ham_dia_con', 'Quyền ra chậm, ai cũng thấy, nhưng cả mặt đất cùng đánh tới thì không ai tránh kịp.', 'Đại Địa Quy Quyền'],
  },
};

export const idDo = (loai, he, cg) => `item.${S.ID}_${loai}_${he}_${cg}`;
/** Nhân Giới có đủ năm hệ ở mỗi bậc; từ Tiên Giới trở lên mỗi bậc một hệ, năm bậc liền nhau thì đủ vòng. */
export const heCua = (cg) => (S.gioiCua(cg) === S.GIOI[0] ? HE_DS : [HE_DS[cg % HE_DS.length]]);
export const coDo = (cg) => cg > S.GOC && cg < S.TONG;
/** Mọi món của một cảnh giới. */
export const doCua = (cg) => (coDo(cg) ? heCua(cg).flatMap((he) => Object.keys(LOAI).map((loai) => ({ loai, he, id: idDo(loai, he, cg) }))) : []);
export const giaDo = (cg, loai) => Math.round((S.DO_MOI.gia[loai] * S.heTien(cg)) / 1000) * 1000;

const TRANH = new Map();

/** Game chặn uy lực chiêu theo phẩm: phẩm gắn với cảnh giới nào thì chiêu chỉ theo kịp pháp lực tới bậc kế. Ở đây một phẩm dùng cho cả giới,
 *  nên trần phải tính theo cảnh giới của từng món; món nào cũng theo kịp chủ thêm `theoKip` bậc. */
function noiTran(tt, mod) {
  const F = 'core/character/grades';
  const { spellPower: luc } = tt.core['balance/combat'];
  const den = (n) => (typeof n?.id === 'string' && n.id.startsWith(`item.${S.ID}_`) && n.canh_gioi > S.GOC ? n.canh_gioi + S.DO_MOI.theoKip : undefined);
  mod.patch(F, 'skillCap', (goc) => (n) => { const d = den(n); return d === undefined ? goc(n) : d >= S.TONG ? Infinity : luc(d, 0); });
  mod.patch(F, 'staleEffectFactor', (goc) => (n, cg) => (cg <= (den(n) ?? -1) ? 1 : goc(n, cg)));
  mod.patch(F, 'breakthroughArtFactor', (goc) => (n, cg) => (cg <= (den(n) ?? -1) ? 1 : goc(n, cg)));
}

/** Khai năm phẩm, mỗi giới một phẩm. Gọi sau khi đã nối cảnh giới. */
export function themPham(mod) {
  return S.GIOI.map((g, i) => {
    const p = S.DO_MOI.pham[i];
    const dau = Math.max(S.GOC + 1, g.tu);
    return mod.addItemGrade({
      id: `${S.ID}_${p.id}`, ten: p.ten, mau: p.mau, canhGioi: dau, heSo: p.heSo, hoiPhanTram: p.hoi,
      gia: [Math.round(8000 * S.heTien(dau)), Math.round(45000 * S.heTien(g.den))], namLinhNgo: p.nam, batchYears: 3, rarity: 2,
    });
  });
}

/** Trả số phẩm của từng giới, theo thứ tự S.GIOI. */
export function themDoMoi(tt, mod) {
  const pham = themPham(mod);
  noiTran(tt, mod);
  const cacCanh = tt.core['kernel/realms'].CANH_GIOI;
  const lay = (id) => { const x = mod.original(`item.${id}`); if (!x) throw new Error(`Game không còn mục item.${id}`); return x; };
  const tron = (x, n) => Math.round(x * 10 ** n) / 10 ** n;
  // tên loại và tên hệ lấy từ đồ gốc, khỏi phụ thuộc cách game dịch khóa
  const LOAI_GOC = { binh: lay('cung_ky_dao').type, thuat: lay('canh_kim_chan_kinh').type };
  const HE = { kim: 'cung_ky_dao', moc: 'thanh_moc_than_thuong', thuy: 'long_huyet_thuong', hoa: 'hoa_lan_truong', tho: 'ham_dia_con' };
  const vat = [];
  for (let cg = S.GOC + 1; cg < S.TONG; cg++) {
    const g = S.gioiCua(cg);
    const i = S.GIOI.indexOf(g);
    const dau = Math.max(S.GOC + 1, g.tu);
    const { heSo } = S.DO_MOI.pham[i];
    const q = 1 + S.DO_MOI.tang * ((cg - dau) / Math.max(1, g.den - dau)); // cùng phẩm, bậc cao hơn thì mạnh hơn
    const thu = heSo / 7.5;
    for (const { loai, he, id } of doCua(cg)) {
      const [ten, goc, moTa, chieu] = KHUON[loai][he];
      const x = structuredClone(lay(goc));
      TRANH.set(id, `item.${goc}`);
      const mon = {
        id, name: `${ten} · ${cacCanh[cg].ten.replace('Khai Đạo · ', '')}`, type: loai === 'binh' || loai === 'giap' ? LOAI_GOC.binh : LOAI_GOC.thuat,
        grade_level: pham[i], realm: cg, element: lay(HE[he]).element, shape: x.shape, price: giaDo(cg, loai), description: moTa,
      };
      const nen = x.passives;
      if (loai === 'giap') mon.passives = { max_hp: tron(nen.max_hp * thu ** 1.25 * q, 3), body_guard: tron(Math.min(0.24, nen.body_guard * thu ** 0.4 * q), 3) };
      if (loai === 'tam') {
        mon.spiritual_power = tron(heSo * q, 1);
        mon.passives = { ...nen, cultivation_speed: tron(0.12 * heSo * q, 2) };
      }
      if (chieu) {
        if (loai === 'binh' && x.weapon_kind) mon.weapon_kind = x.weapon_kind;
        mon.skills = { ...x.skills, name: chieu, fee: Math.round(x.skills.fee * S.heLinhLuc(dau)) };
      }
      vat.push(mon);
    }
  }
  mod.addContent({ [`items/${S.ID}_do_moi.yaml`]: vat });
  return pham;
}

/** Mượn tranh đồ gốc. */
export function muonTranhDo(tt) {
  for (const [id, goc] of TRANH) {
    const url = tt.assets?.get('item', goc);
    if (url) tt.assets.set('item', id, url);
  }
}
