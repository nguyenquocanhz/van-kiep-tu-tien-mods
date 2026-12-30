// Nội dung sinh bằng code: quái, đan theo từng cảnh giới và công pháp. Quái và vật chép từ mục gốc rồi đổi số, nên luôn đúng dạng của game.
import * as S from './so.js';
import { KHU, idThuLinh } from './khu.js';
import { THU, idThu } from './linh_thu.js';
import { vatDa } from './nen_tang.js';

export const CONG_PHAP_ID = `item.${S.ID}_van_canh_kinh`;
export const danTho = (cg) => `item.${S.ID}_dan_tho_${cg}`;
export const danPha = (cg) => `item.${S.ID}_dan_pha_${cg}`;

const YEU = ['enemy.thuong_nguyet_lang', 'enemy.thai_nhac_hung', 'enemy.van_doc_hat', 'enemy.han_thien_bang', 'enemy.huyen_lan_xa_quan', 'enemy.tung_phong_ho_ton'];
const TU = ['enemy.ly_hoa_chan_quan', 'enemy.kinh_loi_chan_quan', 'enemy.canh_kim_chan_quan', 'enemy.at_moc_chan_quan', 'enemy.ton_phong_chan_quan', 'enemy.hau_tho_chan_quan'];
export const LINH_TINH = S.ID_LINH_TINH;
export const TINH_HUYET = `item.${S.ID}_yeu_vuong_tinh_huyet`;
/** Đan có đan phương, bán ở chỗ Đan sư vân du. Khóa dùng cho hiệu ứng `_mua_dan`; `phuong` là giá đan phương. */
export const DAN_PHUONG = {
  don_ngo: {
    ten: 'Đốn Ngộ Đan', nghe: 'Đại đan sư', pham: 5, canh: 3, gia: 3000, phuong: 5000, lua: 60, chu: ['item.tu_van_linh_chi', 'item.co_moc_tam'],
    dung: [{ [`${S.ID}_don_ngo`]: true }],
    moTa: 'Uống vào thấy sáng một thoáng, đủ để nhìn ra cửa ải mỏng ở chỗ nào. Chỉ có tác dụng khi đã chạm bình cảnh: nới 50%, viên sau ở cùng cửa ải chỉ còn nửa viên trước.',
    cach: 'Linh chi tím giữ thần, lõi cây cổ giữ khí. Tắt lửa đúng lúc nghe tiếng chuông trong lò, sớm hay muộn một hơi đều hỏng.',
  },
  nhien_tho: {
    ten: 'Nhiên Thọ Đan', nghe: 'Đan tông', pham: 6, canh: 4, gia: 20000, phuong: 15000, lua: 250, chu: ['item.thai_tue', 'item.that_khieu_linh_ngau'],
    dung: [{ [`${S.ID}_them_tho`]: S.NHIEN_THO }],
    moTa: `Viên đan cháy âm ỉ như tim đèn, đốt thay phần thọ của người uống. Mỗi viên thêm ${S.NHIEN_THO.toLocaleString('vi-VN')} năm thọ nguyên, uống bao nhiêu viên dược lực cũng không nhạt.`,
    cach: 'Thái tuế tự liền thịt, ngó sen bảy lỗ dẫn khí. Lửa văn giữ một trăm ngày, đan thành thì tự cháy mà không tàn.',
  },
};
export const idDan = (k) => `item.${S.ID}_${k}_dan`;
export const idPhuong = (k) => `item.${S.ID}_dp_${k}`;
export const CONG_PHAP_GOC = 'item.dan_khi_quyet';
/** id quái mới → id quái gốc, để mượn tranh. */
export const TRANH = new Map();


export function themNoiDung(tt, mod, phamGioi) {
  const pham = (cg) => (cg > S.GOC ? phamGioi[S.GIOI.indexOf(S.gioiCua(cg))] : cg + 2);
  const lay = (id) => { const x = mod.original(id); if (!x) throw new Error(`Game không còn mục ${id}`); return x; };
  const cacCanh = tt.core['kernel/realms'].CANH_GIOI;
  const quai = [];
  const vat = [];

  for (let cg = S.GOC + 1; cg < S.TONG; cg++) {
    const ten = cacCanh[cg].ten;
    const { hieu } = S.gioiCua(cg);
    for (const [loai, ds] of [['yeu', YEU], ['tu', TU]]) {
      for (let j = 0; j < 2; j++) {
        const gocId = ds[(cg * 2 + j) % ds.length];
        const g = lay(gocId);
        const id = `enemy.${S.ID}_${loai}_${cg}_${j}`;
        TRANH.set(id, gocId);
        quai.push({
          ...g, id, name: hieu ? `${hieu} ${g.name}` : `${ten} · ${g.name}`, realm: cg,
          drops: [
            ...g.drops.map((r) => (typeof r.spirit_stones === 'number' ? { ...r, spirit_stones: Math.round(r.spirit_stones * S.heTien(cg)) } : r)),
            { add_item: danTho(cg), if: { random: 0.08 } },
            ...(hieu ? [{ add_item: LINH_TINH, if: { random: S.LINH_TINH.tiLeRoi } }] : []),
            ...(cg + 1 < S.TONG ? [{ add_item: danPha(cg), if: { random: 0.15 } }] : []),
          ],
        });
      }
    }
  }

  for (let cg = 0; cg < S.TONG; cg++) {
    const ten = cacCanh[cg].ten;
    const nam = S.namDanTho(cacCanh[cg].thoNguyen);
    vat.push({
      id: danTho(cg), name: `${ten} Diên Thọ Đan`, type: 'pill', grade_level: pham(cg), realm: cg, price: S.giaDan(cg, 'tho'),
      description: `Đan luyện theo hỏa hầu ${ten}, một viên kéo thêm ${nam.toLocaleString('vi-VN')} năm thọ nguyên. Uống nhiều thì nhạt dần.`,
      use: [{ lifespan: nam }],
    });
    if (cg >= S.GOC && cg + 1 < S.TONG) vat.push({
      id: danPha(cg), name: `${cacCanh[cg + 1].ten} Phá Cảnh Đan`, type: 'pill', grade_level: pham(cg), realm: cg, price: S.giaDan(cg, 'pha'),
      description: `Dùng lúc xung kích ${cacCanh[cg + 1].ten}, đan khí nâng đỡ chân nguyên qua cửa ải.`,
      breakthrough: { realm: cg + 1, rate: S.DOT_PHA_DAN },
    });
  }

  vat.push({
    ...lay(CONG_PHAP_GOC), tag: [], id: CONG_PHAP_ID, name: 'Vạn Cảnh Quy Nguyên Kinh', price: 100,
    description: 'Kinh văn không có trang cuối. Đặt trên kinh mạch, tu vi nhận được tăng 5% cho mỗi cảnh giới đã qua, cộng dồn tới tận cảnh giới thứ một trăm.',
  });

  vat.push({
    id: LINH_TINH, name: 'Linh Tinh', type: 'material', grade_level: 7, realm: S.GOC, price: S.LINH_TINH.gia, tag: ['treasure_digging_only', 'realm_only'],
    description: 'Linh khí ép tới kết tinh, một viên bằng cả rương linh thạch. Luyện hóa thì tu vi tăng, mang tới Linh Tinh Các thì đổi được linh thạch.',
    use: [{ [`${S.ID}_tu_vi`]: S.LINH_TINH.tuVi }],
  }, {
    id: TINH_HUYET, name: 'Yêu Vương Tinh Huyết', type: 'material', grade_level: 6, realm: 1, price: 800, tag: ['treasure_digging_only', 'realm_only'],
    description: 'Máu tim của yêu vương trong Thập Vạn Đại Sơn, đựng trong bình ngọc vẫn sôi. Người luyện nhục thân bôi lên mình, một bình bằng mấy năm khổ luyện.',
    use: [{ [`${S.ID}_hoa_hau`]: 5 }],
  });

  vat.push(...vatDa());

  // Đan luyện được: thẻ giữ chúng khỏi các lượt rút ngẫu nhiên, chỉ mua hoặc tự luyện
  const cam = ['treasure_digging_only', 'realm_only'];
  const phuong = [];
  for (const [k, d] of Object.entries(DAN_PHUONG)) {
    const dp = `dp.${S.ID}_${k}`;
    vat.push({ id: idDan(k), name: d.ten, type: 'pill', grade_level: d.pham, realm: d.canh, price: d.gia, tag: cam, description: d.moTa, use: d.dung },
      { id: idPhuong(k), name: `${d.ten} phương`, type: 'recipe', grade_level: d.pham, realm: d.canh, price: d.phuong, tag: cam, teach: dp, description: `Ngọc giản chép cách luyện ${d.ten}, nét chữ của Đan sư vân du. Muốn học phải có tay nghề luyện đan từ bậc ${d.nghe} trở lên.` });
    const { id: _i, name: _n, produces: _p, main_materials: _m, side_materials: _s, rare_output: _r, ...goc } = lay('dp.duyen_tho_dan');
    phuong.push({ ...goc, source: ['ancient'], id: dp, name: `${d.ten} phương`, produces: idDan(k), main_materials: d.chu.map((id) => ({ id, number: 1 })), spirit_stones: d.lua, description: d.cach });
  }

  // Thủ lĩnh có tên: cảnh giới cố định, thẻ treasure_digging_only giữ họ khỏi các lượt rút quái ngẫu nhiên
  for (const khu of KHU) {
    khu.thuLinh?.forEach(([ten, cg, gocId, moTa], i) => {
      const { overlord: _o, pack: _p, minor_stage: _m, ...g } = lay(`enemy.${gocId}`);
      const id = idThuLinh(khu.id, i);
      TRANH.set(id, `enemy.${gocId}`);
      quai.push({
        ...g, id, name: ten, realm: cg, description: moTa, enemy_rank: 'boss', tag: [...new Set([].concat(g.tag ?? [], 'treasure_digging_only'))],
        drops: [{ spirit_stones: Math.round(4500 * S.heTien(cg) * Math.min(1, (cg + 1) / 6) ** 2) }, { add_item: danTho(cg) }],
      });
    });
  }

  // Khuôn của linh thú: chỉ để đứng về phe người chơi, cảnh giới thật do lib/linh_thu.js đặt lúc vào trận
  for (const [k, x] of Object.entries(THU)) {
    const { overlord: _o, pack: _p, minor_stage: _m, tribe: _t, familiar: _f, ...g } = lay(`enemy.${x.goc}`);
    TRANH.set(idThu(k), `enemy.${x.goc}`);
    quai.push({ ...g, id: idThu(k), name: x.ten, description: x.mo, element: x.he, skills: x.chieu, drops: [], tag: ['treasure_digging_only'] });
  }

  mod.addContent({ [`enemies/${S.ID}.yaml`]: quai, [`items/${S.ID}.yaml`]: vat, [`recipes/${S.ID}.yaml`]: phuong });
}

/** Mượn tranh quái gốc cho quái chép ra. */
export function muonTranh(tt) {
  for (const [id, goc] of TRANH) {
    const url = tt.assets?.get('enemy', goc);
    if (url) tt.assets.set('enemy', id, url);
  }
}
