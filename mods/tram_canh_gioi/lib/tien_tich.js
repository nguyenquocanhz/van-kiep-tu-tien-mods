// Di Tích Tiên Nhân: động phủ của người đã phi thăng. Từ Luyện Hư mới vào được; trong đó lấy được pháp khí, công pháp đúng cảnh giới mình.
import * as S from './so.js';

const MA = `${S.ID}_tien_tich`;
const thang = { if: 'won' };
const lay = (loai) => [{ [`${S.ID}_do_tien`]: loai }];

export function themTienTich(_tt, mod) {
  const trong = (them) => ({ kind: 'event', weight: 0, ...them });
  mod.addContent({ [`bi_canh/${MA}.yaml`]: [
    { id: `ban_do.${MA}`, name: 'Di Tích Tiên Nhân', landmass: { shape: 'floating_islands' }, biome_table: 'thien_co', art_style: 'bc_thien_co_cac', has_lakes: true },
    {
      id: `bc.khuon.${MA}`, name: 'Di Tích Tiên Nhân', type: `ev.${MA}`, map: `ban_do.${MA}`, zone_count: [8, 11], day_limit: 30, time_ratio: 1,
      zone_kinds: { herb_field: 1, lair: 2, hall: 6 }, exit: 'exit_gate', core: `ev.${MA}_chu`,
    },
    {
      id: `ev.${MA}`, kind: 'secret_realm', utility: true, location: true, group_key: 'exploration', name: 'Di Tích Tiên Nhân',
      tags: { place: ['wilderness', 'mountains_and_waters', 'ruins', 'old_ruins'], realm: [S.GOC + 1, S.TONG - 1] }, limits: { cooldown_years: 10 },
      text: 'Trên vách núi có một cánh cửa đá không bản lề, giữa cửa lõm hình bàn tay. Người chủ đã phi thăng từ lâu, chỉ để lại câu khắc trên vách: ai mở được thì lấy.',
      choices: [{ text: 'Đặt tay lên cửa', effects: [{ enter_secret_realm: { template: `bc.khuon.${MA}` } }] }, { text: 'Để sau', effects: [] }],
    },
    {
      id: `ev.${MA}_cac`, ...trong({ name: 'Tàng Bảo Các' }), tags: { place: ['secret_realm'], realm_zones: ['hall'], secret_realm: [MA] },
      text: 'Bốn chiếc giá xếp quanh phòng, mỗi giá còn đúng một món nằm trong lồng sáng. Ngươi vừa chạm vào lồng này thì ba lồng kia mờ đi.',
      choices: [
        { text: 'Lấy món trên giá binh khí', effects: lay('binh') },
        { text: 'Lấy bộ hộ thân', effects: lay('giap') },
        { text: 'Lấy quyển tâm pháp', effects: lay('tam') },
        { text: 'Lấy ngọc giản thần thông', effects: lay('thuat') },
      ],
    },
    {
      id: `ev.${MA}_vuon`, ...trong({ name: 'Vườn thuốc của tiên nhân' }), tags: { place: ['secret_realm'], realm_zones: ['herb_field'], secret_realm: [MA] },
      vars: { dan: { from: 'item', type: 'pill', by_player: true, realm: [-1, 0] } },
      text: 'Khu vườn không ai tưới mà đất vẫn ẩm. Cuối vườn có cái bàn đá, trên bàn là bình {dan} và một chén trà còn bốc khói.',
      choices: [{ text: 'Lấy bình {dan}', effects: [{ add_item: '{dan}' }] }, { text: 'Uống chén trà', effects: [{ [`${S.ID}_tu_vi`]: 0.15 }] }],
    },
    {
      id: `ev.${MA}_chu`, ...trong({ name: 'Tiên Nhân Tọa Hóa Đài' }), tags: { place: ['secret_realm'] },
      vars: { thu: { from: 'enemy', by_player: true, realm: [0, 0], by_terrain: false } },
      text: 'Trên đài chỉ còn một bồ đoàn và vệt lõm của người từng ngồi. {thu} canh bên cạnh, nghe tiếng bước chân thì đứng dậy.',
      choices: [
        {
          text: 'Đánh {thu} giành truyền thừa',
          effects: [
            { combat: '{thu}', enemy_rank: 'elite' }, { [`${S.ID}_do_tien`]: 'ngau', ...thang }, { [`${S.ID}_tu_vi`]: 0.6, ...thang },
            { bottleneck_opportunity: 1, ...thang }, { [`${S.ID}_nhat_tinh`]: 8, ...thang },
          ],
        },
        { text: 'Lui ra', effects: [{ realm_days: { days: 0, done: false } }] },
      ],
    },
  ] });
}
