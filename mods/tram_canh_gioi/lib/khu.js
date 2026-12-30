// Các giới vào được: mỗi giới là một bí cảnh có bản đồ, cửa vào, dược địa và đài thủ lĩnh. Thêm giới thì thêm một mục vào KHU.
import * as S from './so.js';

const NUI = ['wilderness', 'mountains_and_waters'];
const DAI = ['mountains_and_waters', 'abode', 'city', 'capital'];
export const idThuLinh = (khu, i) => `enemy.${S.ID}_tl_${khu}_${i}`;
const tu = (id) => S.GIOI.find((g) => g.id === id).tu;

/** thuLinh: [tên, cảnh giới cố định, quái gốc cho mượn bộ chiêu và tranh, mô tả] */
export const KHU = [
  {
    id: 'thap_van', ten: 'Thập Vạn Đại Sơn', tu: 1, noi: NUI, dat: { landmass: { shape: 'valley' }, biome_table: 'thu_coc', art_style: 'bc_van_thu_coc', has_lakes: true, rivers: 2 }, khu: { herb_field: 2, lair: 5 },
    loi: 'Núi nối núi tới tận chân trời, đếm mười vạn ngọn vẫn chưa hết. Tiếng gầm từ trong sương vọng ra, chim rừng im bặt.', cua: 'Tiến vào núi sâu',
    duoc: ['Suối máu thú', 'Khe suối đỏ như son, thú già trong núi thường tới đây ngâm vết thương. Bờ suối mọc đầy linh thảo, trong hốc đá có bình {dan} ai đó bỏ lại.', 'Xuống suối tôi luyện gân cốt'],
    dai: ['Vạn Yêu Đài', 'Trên đỉnh núi cao nhất có mười chiếc ngai đá. Yêu vương ngồi trên ngai nhìn xuống, chỉ kẻ thắng mới được bước lên bậc tiếp theo.'],
    xong: 'Mười yêu vương cúi đầu, Thập Vạn Đại Sơn nhận ngươi làm chủ.', huyet: true,
    thuLinh: [
      ['Thanh Lang Vương', 1, 'thuong_nguyet_lang', 'Sói đầu đàn canh chân núi, lông xanh như rêu.'],
      ['Hắc Phong Hùng Vương', 2, 'thai_nhac_hung', 'Gấu đen mỗi lần thở ra là một trận gió đen cuốn khỏi hang.'],
      ['Kim Dực Bằng Vương', 3, 'han_thien_bang', 'Đại bằng cánh vàng, sải cánh che kín một thung lũng.'],
      ['Bích Nhãn Xà Vương', 4, 'huyen_lan_xa_quan', 'Rắn mắt biếc quấn quanh đỉnh núi, người ta tưởng là một con đường.'],
      ['Liệt Địa Hổ Vương', 5, 'tung_phong_ho_ton', 'Hổ già bước đi để lại vết nứt trên đá.'],
      ['Thiên Hồ Yêu Cơ', 8, 'van_tuong_ho_vuong', 'Hồ ly chín đuôi, mỗi đuôi giấu một bộ mặt.'],
      ['Hỗn Thế Viên Vương', 10, 'thinh_phap_vien_vuong', 'Vượn già nhổ cả cây tùng nghìn năm làm gậy.'],
      ['Phúc Hải Giao Vương', 14, 'long_huyet_giao_vuong', 'Giao long nằm dưới hồ sâu, trở mình thì nước tràn qua ba dãy núi.'],
      ['Cửu Anh Yêu Đế', 19, 'cuu_anh', 'Chín đầu phun nước nhả lửa, còn một đầu thì chưa chết.'],
      ['Thái Cổ Cùng Kỳ', 25, 'cung_ky', 'Hung thú ngủ dưới lòng núi từ trước khi có tên gọi mười vạn núi này.'],
    ],
  },
  {
    id: 'dia_phu', ten: 'Địa Phủ', tu: 3, noi: ['ruins', 'old_ruins', ...DAI], dat: { landmass: { shape: 'river_split' }, biome_table: 'am_thanh', art_style: 'bc_am_thanh', rivers: 2 }, khu: { herb_field: 2, lair: 3, hall: 3 },
    loi: 'Sương xám đùn lên từ kẽ đất, trong sương hiện ra một cánh cổng treo hai ngọn đèn xanh. Trên cổng khắc ba chữ Quỷ Môn Quan.', cua: 'Bước qua Quỷ Môn Quan',
    duoc: ['Bờ Vong Xuyên', 'Hoa bỉ ngạn đỏ rực hai bên bờ sông, không một chiếc lá. Bà lão bên cầu gõ muôi vào thành nồi, trên sạp có bình {dan} không biết của vong hồn nào gán lại.', 'Ngồi bên sông nghe tiếng vong hồn'],
    dai: ['Thập Điện Diêm La', 'Mười tòa điện nối nhau trong bóng tối, điện nào cũng sáng một ngọn đèn. Phán quan lật sổ, hỏi ngươi muốn vào điện thứ mấy; điện trước chưa qua thì cửa sau không mở.'],
    xong: 'Cả mười điện đều nâng bút gạch tên ngươi khỏi Sinh Tử Bộ. Sáu nẻo luân hồi không còn giữ được ngươi.',
    thuLinh: [
      ['Nhất Điện Tần Quảng Vương', 4, 'quy_vuong', 'Cai quản sổ thọ yểu, soi Nghiệt Kính Đài xét công tội lúc sinh thời.'],
      ['Nhị Điện Sở Giang Vương', 5, 'bach_quy_ho_phap', 'Cai quản ngục Hàn Băng, hơi thở của ngài làm đèn đóng băng.'],
      ['Tam Điện Tống Đế Vương', 6, 'van_hon_ma_quan', 'Cai quản ngục Hắc Thằng, dây đen trong tay trói được cả hồn phách.'],
      ['Tứ Điện Ngũ Quan Vương', 8, 'huyet_ha_chan_quan', 'Cai quản Huyết Trì, cân nghiệp treo ngay bên ghế.'],
      ['Ngũ Điện Diêm La Vương', 9, 'phu_son_lao_nhan', 'Mặt đen như sắt, án nào qua tay ngài cũng không có lần xét thứ hai.'],
      ['Lục Điện Biện Thành Vương', 10, 'vinh_da_chan_quan', 'Cai quản Uổng Tử Thành, quanh ngai vẳng tiếng kêu oan.'],
      ['Thất Điện Thái Sơn Vương', 13, 'tran_nhac_chan_quan', 'Cai quản ngục Đối Ma, ngồi yên mà nặng như núi.'],
      ['Bát Điện Đô Thị Vương', 17, 'ly_hoa_chan_quan', 'Cai quản ngục Nhiệt Não, áo bào cháy lửa xanh.'],
      ['Cửu Điện Bình Đẳng Vương', 22, 'thai_am_chan_quan', 'Cai quản A Tỳ, vua hay ăn mày tới đây đều quỳ như nhau.'],
      ['Thập Điện Chuyển Luân Vương', 28, 'quan_ky_chan_quan', 'Đẩy bánh xe luân hồi, quyết kiếp sau của muôn loài.'],
    ],
  },
  {
    id: 'tien_gioi', ten: 'Tiên Giới', tu: tu('tien'), noi: DAI, dat: { landmass: { shape: 'floating_islands' }, biome_table: 'duoc_vien', art_style: 'bc_van_duoc_vien', has_lakes: true }, khu: { herb_field: 4, lair: 3, hall: 2 },
    loi: 'Tiên môn hé mở trên tầng mây. Bên kia đảo trôi lững lờ, hạc trắng bay giữa thác nước đổ xuống hư không.', cua: 'Bước vào Tiên Giới',
    duoc: ['Bàn Đào Viên', 'Cây đào ba nghìn năm mới chín một lần, hôm nay vừa lúc có quả rụng. Tiên đồng giữ vườn ngủ gật bên gốc, cạnh tay là bình {dan}.', 'Ngồi dưới gốc đào hấp thu tiên khí'],
    dai: ['Tiên Phủ', 'Phủ đệ giữa mây không có tường, ai cũng thấy được chủ nhân đang luyện công trong sân.'],
  },
  {
    id: 'thien_dinh', ten: 'Thiên Đình', tu: tu('tien'), noi: DAI, dat: { landmass: { shape: 'floating_islands' }, biome_table: 'thien_co', art_style: 'bc_thien_co_cac' }, khu: { herb_field: 1, lair: 3, hall: 4 },
    loi: 'Bậc thang ngọc dẫn thẳng lên Nam Thiên Môn. Thiên binh giáp bạc đứng hai hàng, mắt không chớp.', cua: 'Xông vào Nam Thiên Môn',
    duoc: ['Đâu Suất Cung', 'Lò bát quái còn đỏ lửa, lão quân đi vắng. Trên giá xếp mấy chục hồ lô, một chiếc mở nắp để lộ bình {dan}.', 'Ngồi bên lò mượn đan hỏa luyện công'],
    dai: ['Lăng Tiêu Bảo Điện', 'Chuông vàng gióng ba hồi. Chúng thần chia hai ban, kẻ muốn gặp Ngọc Đế phải đánh qua từng người một.'],
    xong: 'Ngọc Đế rời ngai chắp tay đáp lễ. Từ nay ngươi lên Lăng Tiêu Điện không cần ai xướng tên.',
    thuLinh: [
      ['Cự Linh Thần', 11, 'tran_mon_thach_tuong', 'Thần tướng giữ Nam Thiên Môn, vung rìu là xẻ được núi.'],
      ['Trì Quốc Thiên Vương', 13, 'thien_lai_chan_quan', 'Ôm tì bà ngọc, gảy một tiếng gió nổi, gảy hai tiếng người ngã.'],
      ['Na Tra Tam Thái Tử', 16, 'xich_ha_chan_quan', 'Chân đạp Phong Hỏa Luân, thân kết từ hoa sen, thương chưa tới lửa đã tới.'],
      ['Nhị Lang Chân Quân', 19, 'kiem_tam_chan_quan', 'Con mắt giữa trán nhìn thấu mọi phép biến hóa.'],
      ['Thác Tháp Thiên Vương', 22, 'chinh_khi_chan_quan', 'Tháp vàng trong tay thu được yêu, cũng thu được tiên.'],
      ['Câu Trần Đại Đế', 25, 'canh_kim_chan_quan', 'Cầm binh cách của cả ba cõi, ít nói, ra tay thì không ngừng.'],
      ['Ngọc Hoàng Đại Đế', 28, 'phu_son_lao_nhan', 'Trải qua muôn kiếp mới ngồi lên ngai này, chưa từng đánh hết sức.'],
    ],
  },
  {
    id: 'than_gioi', ten: 'Thần Giới', tu: tu('than'), noi: DAI, dat: { landmass: { shape: 'full_land' }, biome_table: 'hong_hoang', art_style: 'bc_hong_hoang_coc', has_lakes: true }, khu: { herb_field: 2, lair: 4, hall: 2 },
    loi: 'Bầu trời bên kia cửa có mười hai mặt trời đã tắt. Đất đỏ thẫm, xương thần nhô lên thành dãy núi.', cua: 'Bước vào Thần Giới',
    duoc: ['Thần Huyết Trì', 'Máu của vị thần nào đó đọng thành hồ, nghìn vạn năm chưa khô. Cỏ quanh hồ đều hóa vàng, dưới cỏ vùi một bình {dan}.', 'Ngâm mình trong thần huyết'],
    dai: ['Tổ Vu Tế Đàn', 'Tám pho tượng quây quanh tế đàn. Ngươi vừa đặt chân lên, pho gần nhất mở mắt.'],
    xong: 'Tám pho tượng cùng quỳ xuống. Máu trong người ngươi sôi lên, nhận ra mình cũng là thần.',
    thuLinh: [
      ['Cú Mang', 29, 'at_moc_chan_quan', 'Thần của mùa xuân và cây cỏ, đi tới đâu rừng mọc tới đó.'],
      ['Chúc Dung', 32, 'ly_hoa_chan_quan', 'Thần lửa cưỡi hai con rồng, giận thì trời đỏ ba năm.'],
      ['Nhục Thu', 35, 'canh_kim_chan_quan', 'Thần của mùa thu và binh khí, tay trái quấn rắn.'],
      ['Cộng Công', 38, 'van_du_chan_quan', 'Thần nước từng húc đổ cột chống trời.'],
      ['Hậu Thổ', 42, 'hau_tho_chan_quan', 'Đại địa là thân, muôn loài đứng trên lưng ngài.'],
      ['Chúc Cửu Âm', 45, 'thai_am_chan_quan', 'Mở mắt là ngày, nhắm mắt là đêm.'],
      ['Đế Giang', 48, 'ton_phong_chan_quan', 'Không mặt không mắt, một bước vượt qua cả hư không.'],
      ['Bàn Cổ Tàn Niệm', 52, 'kim_than_la_han', 'Ý chí còn sót của người khai thiên, trong tay vẫn nắm bóng của chiếc rìu.'],
    ],
  },
  {
    id: 'chi_ton_gioi', ten: 'Chí Tôn Giới', tu: tu('chi_ton'), noi: DAI, dat: { landmass: { shape: 'tower_floor' }, biome_table: 'thu_luyen', art_style: 'bc_thu_luyen_thap' }, khu: { herb_field: 1, lair: 4, hall: 3 },
    loi: 'Một tòa tháp không thấy đỉnh đứng giữa tinh không. Mười tầng ánh sáng chồng lên nhau, tầng nào cũng có người ngồi.', cua: 'Bước vào Chí Tôn Giới',
    duoc: ['Chí Tôn Linh Dịch', 'Linh khí ở đây đặc tới mức nhỏ giọt. Dưới vách có chậu đá hứng đầy linh dịch, bên cạnh là bình {dan}.', 'Uống linh dịch rồi vận công'],
    dai: ['Thập Trọng Chí Tôn Đài', 'Mỗi đài một vị chí tôn, từ nhất phẩm tới viên mãn. Người thủ đài chỉ hỏi một câu: dám lên không?'],
    xong: 'Mười đài đều trống. Ngươi ngồi xuống đài cao nhất, chư thiên vạn giới nằm dưới chân.',
    thuLinh: ['kinh_loi', 'at_moc', 'xich_ha', 'thai_am', 'hau_tho', 'ton_phong', 'canh_kim', 'vinh_da', 'chinh_khi', 'quan_ky'].map((g, i) => [
      `${['Lôi Trì', 'Thanh Đế', 'Xích Viêm', 'Quảng Hàn', 'Trấn Thế', 'Vô Ảnh', 'Vạn Kiếm', 'Vĩnh Dạ', 'Thánh Đức', 'Vô Thủy'][i]} Chí Tôn`, tu('chi_ton') + i, `${g}_chan_quan`,
      `Vị chí tôn giữ đài thứ ${i + 1}, ngồi đây từ lúc ngôi sao gần nhất chưa sáng.`,
    ]),
  },
  {
    id: 'hon_don_gioi', ten: 'Hỗn Độn Giới', tu: tu('hon_don'), noi: DAI, dat: { landmass: { shape: 'floating_islands' }, biome_table: 'thien_loi', art_style: 'bc_thien_loi_tri_c' }, khu: { herb_field: 1, lair: 5, hall: 1 },
    loi: 'Không trên không dưới, không trước không sau. Khí xám cuộn trong im lặng, chờ người tới mở ra một con đường.', cua: 'Bước vào Hỗn Độn',
    duoc: ['Hỗn Độn Thanh Liên', 'Một đóa sen xanh nở giữa khí xám, trong lá sen đọng bình {dan} như giọt sương.', 'Ngồi trên đài sen ngộ đạo'],
    dai: ['Khai Đạo Đài', 'Ba nghìn ma thần từng sinh ra ở đây, giờ chỉ còn tám. Mỗi vị giữ một đại đạo, muốn khai đạo của mình thì phải bước qua đạo của họ.'],
    xong: 'Tám đại đạo cùng nhường lối. Khí xám tách làm đôi, một thế giới mới mở ra theo ý ngươi.',
    thuLinh: [
      ['Thời Gian Ma Thần', 63, 'van_du_chan_quan', 'Đánh ngươi hôm nay, vết thương hiện từ hôm qua.'],
      ['Không Gian Ma Thần', 68, 'ton_phong_chan_quan', 'Đứng trước mặt ngươi mà cách ngươi vạn dặm.'],
      ['Nhân Quả Ma Thần', 73, 'vinh_da_chan_quan', 'Kết quả tới trước, nguyên nhân tới sau.'],
      ['Vận Mệnh Ma Thần', 78, 'quan_ky_chan_quan', 'Đã nhìn thấy kết cục trận này, nhưng không nói.'],
      ['Hủy Diệt Ma Thần', 83, 'ly_hoa_chan_quan', 'Đi tới đâu, hỗn độn chỗ ấy cũng không còn.'],
      ['Tạo Hóa Ma Thần', 88, 'at_moc_chan_quan', 'Thổi một hơi, đất đá đứng dậy thành người.'],
      ['Lực Chi Ma Thần', 94, 'kim_than_la_han', 'Không có phép thuật, chỉ có một nắm đấm.'],
      ['Đại Đạo Hóa Thân', 99, 'phu_son_lao_nhan', 'Không phải người, không phải thần, là chính con đường ngươi đang đi.'],
    ],
  },
];

function noiDungKhu(k, cacCanh) {
  const ma = `${S.ID}_${k.id}`;
  const tuVi = `${S.ID}_tu_vi`;
  const tinh = `${S.ID}_nhat_tinh`;
  const thang = { if: 'won' };
  const lui = { text: 'Lui ra', effects: [{ realm_days: { days: 0, done: false } }] };
  const thuLinh = (k.thuLinh ?? []).map(([ten, cg], i) => ({
    text: `Đấu ${ten} (${cacCanh[cg].ten}), ải ${i + 1}/${k.thuLinh.length}`,
    requires: { [`${S.ID}_toi_luot`]: `${k.id}:${i}` },
    hidden: true, // chỉ hiện người đang tới lượt
    effects: [{ combat: idThuLinh(k.id, i), enemy_rank: 'boss' }, { [`${S.ID}_ha_thu_linh`]: `${k.id}:${i}`, ...thang }, { goto_scene: 'start', ...thang }],
  }));
  return [
    { id: `ban_do.${ma}`, name: k.ten, ...k.dat },
    {
      id: `bc.khuon.${ma}`, name: k.ten, type: `ev.${ma}`, map: `ban_do.${ma}`, zone_count: [9, 12], day_limit: 30, time_ratio: 1,
      zone_kinds: k.khu, exit: 'exit_gate', core: `ev.${ma}_dai`,
    },
    {
      id: `ev.${ma}`, kind: 'secret_realm', utility: true, location: true, group_key: 'exploration', name: k.ten,
      tags: { place: k.noi, realm: [k.tu, S.TONG - 1] }, limits: { cooldown_years: 3 }, text: k.loi,
      choices: [{ text: k.cua, effects: [{ enter_secret_realm: { template: `bc.khuon.${ma}` } }] }, { text: 'Để sau', effects: [] }],
    },
    {
      id: `ev.${ma}_duoc`, kind: 'event', weight: 0, name: k.duoc[0], tags: { place: ['secret_realm'], realm_zones: ['herb_field'], secret_realm: [ma] },
      vars: { dan: { from: 'item', type: 'pill', by_player: true, realm: [-1, 0] } }, text: k.duoc[1],
      choices: [{ text: 'Lấy bình {dan}', effects: [{ add_item: '{dan}' }] }, { text: k.duoc[2], effects: [{ [tuVi]: 0.1 }, { [tinh]: 2 }] }],
    },
    {
      id: `ev.${ma}_dai`, kind: 'event', weight: 0, name: k.dai[0], tags: { place: ['secret_realm'] },
      vars: { thu: { from: 'enemy', by_player: true, realm: [0, 0], by_terrain: false } }, text: k.dai[1],
      choices: [
        ...thuLinh,
        {
          text: 'Đánh {thu} đang canh dưới đài',
          effects: [{ combat: '{thu}', enemy_rank: 'boss' }, { [tuVi]: 0.5, ...thang }, { [tinh]: 5, ...thang }, ...(k.huyet ? [{ add_item: `item.${S.ID}_yeu_vuong_tinh_huyet`, ...thang }] : [])],
        },
        lui,
      ],
    },
  ];
}

export function themKhu(tt, mod) {
  const cacCanh = tt.core['kernel/realms'].CANH_GIOI;
  mod.addContent({ [`bi_canh/${S.ID}_cac_gioi.yaml`]: KHU.flatMap((k) => noiDungKhu(k, cacCanh)) });
}
