// Bảy châu mới: nơi chốn, bia đạo, hải đồ và lớp vẽ trên bản đồ. Nơi mới dùng cơ chế "điểm ngoại hải" của game nên mã bản đồ không đổi, save cũ chơi tiếp được.
import * as S from './so.js';
import { TAM } from './net_ve.js';
import { veChau } from './ve_dat.js';

const LOAI = `${S.ID}_bia`;
const nd = (c) => `ev.${S.ID}_${c.id}`;

function noiDung(c) {
  const thang = { if: 'won' };
  const co = (v) => ({ [`${S.ID}_bia`]: `${c.id}:${v}` });
  return [{
    id: nd(c), kind: 'event', weight: 0, name: c.bia[0],
    vars: { thu: { from: 'enemy', by_player: true, realm: [0, 0], by_terrain: false }, duoc: { from: 'item', type: 'herb', by_player: true, realm: [-1, 0] }, lieu: { from: 'item', type: 'material', by_player: true, realm: [-1, 0] } },
    text: `${c.mo} Giữa châu dựng một tấm bia đá không ai nhớ có từ đời nào, chữ trên bia đổi theo mắt người nhìn.`,
    choices: [
      { text: `Đấu ${c.thu}`, requires: co('chua_ha'), hidden: true, effects: [{ combat: '{thu}', name: c.thu, enemy_rank: 'boss' }, { [`${S.ID}_ha_thu`]: c.id, ...thang }, { repeat_choices: true, ...thang }] },
      { text: `Ngồi trước bia tham ngộ ${S.BIA.nam} năm`, requires: co('ngo_duoc'), hidden: true, effects: [{ [`${S.ID}_tham_ngo`]: c.id }] },
      { text: 'Đi một vòng quanh châu, mất nửa năm', requires: co('do_duoc'), effects: [{ [`${S.ID}_do_chau`]: c.id }, { add_item: '{duoc}' }, { add_item: '{lieu}' }] },
      { text: 'Rời đi', effects: [] },
    ],
  }];
}

export function themDat(tt, mod) {
  const diem = S.CHAU.flatMap((c) => [
    { id: S.slotBia(c), name: c.bia[0], type: LOAI, x: c.bia[1], y: c.bia[2], base_level: c.cap, appears_after_years: 0, min_realm: c.can },
    ...c.noi.map(([name, type, x, y], i) => ({ id: S.slotNoi(c, i), name, type, x, y, base_level: Math.min(5, c.cap), appears_after_years: 0, min_realm: c.can })),
  ]);
  mod.addContent({
    [`world/${S.ID}_dat.yaml`]: diem,
    [`world/${S.ID}_noi.yaml`]: [{
      id: `noi.${LOAI}`, name: 'Bia Thiên Đạo', explanation: 'Bia đá khắc một đại đạo, mỗi châu ngoài biển có một tấm. Hạ được kẻ thủ bia thì ngồi tham ngộ được.', type: [LOAI], icon: '碑', event_count: [0, 0],
      description: ['{dia_danh} đứng giữa khoảng đất trống, cỏ quanh chân bia không mọc quá mắt cá. Đứng gần nghe như có người đọc kinh trong đá.', 'Mây trên {dia_danh} thấp hơn chỗ khác. Chữ trên bia lúc hiện lúc chìm, nhìn lâu thì nhức mắt.'],
    }],
    [`encounters/${S.ID}_bia.yaml`]: S.CHAU.flatMap(noiDung),
  });
  mod.addPlaceRow((_ctx, { slot, closed }) => {
    const c = S.CHAU.find((x) => S.slotBia(x) === slot);
    return c && !closed ? [{ key: 'bia', label: c.bia[0], note: `Thủ bia, tham ngộ, dò khắp ${c.ten}`, action: 'mo_bia', icon: '碑' }] : [];
  });
  mod.addAction('mo_bia', (ctx, _a, h) => {
    const c = S.CHAU.find((x) => S.slotBia(x) === ctx.run.viTri);
    if (!c) throw new tt.core['kernel/context'].LoiNguoiChoi('Ở đây không có bia đạo.');
    if (ctx.run.active || ctx.run.tran) throw new tt.core['kernel/context'].LoiNguoiChoi('Đang dở việc khác.');
    h.openEncounter(nd(c));
  });
  mod.modify('mapTooltip', ({ slot, value }) => {
    const c = slot && S.CHAU.find((x) => S.slotChau(x).includes(slot));
    return c ? [...value, `${c.ten}. Cần ${tt.core['kernel/realms'].CANH_GIOI[c.can].ten} để vượt biển.`] : value;
  });
}

const CHU = '"Noto Serif", "Times New Roman", serif';
const VIEN = { color: '#efe6cf', width: 3, join: 'round' };
// Tên biển của bản đồ gốc nằm đúng chỗ châu mới thì dời ra mặt nước gần đó (chỉ dời chữ)
const BIEN = { 'dai_duong:0': [1800, 752], 'dai_duong:3': [105, 872], 'dai_duong:5': [345, 66], 'dai_duong:6': [1070, 84] };

/** Tên châu, tên nơi: cỡ chữ theo màn hình như nhãn của game nên phải chỉnh lại mỗi lần thu phóng. */
function ghiTen(tt, lop) {
  const chu = (text, x, y, style, neo) => { const t = new tt.pixi.Text({ text, style: { fontFamily: CHU, stroke: VIEN, ...style }, resolution: 2 }); t.anchor.set(0.5, neo); t.position.set(x, y); lop.addChild(t); return t; };
  const chau = S.CHAU.map((c) => { const t = chu(c.ten, c.than[0], c.than[1] + c.than[3] * 0.98, { fontSize: 16, fontWeight: '700', fill: '#6e2a1c', letterSpacing: 5 }, 0); t.alpha = 0.85; return t; });
  const noi = S.CHAU.flatMap((c) => [[c.bia[0], c.bia[1], c.bia[2], S.slotBia(c), true], ...c.noi.map((n, i) => [n[0], n[2], n[3], S.slotNoi(c, i)])]).map(([ten, x, y, slot, bia]) => {
    const cham = new tt.pixi.Graphics().circle(0, 0, 2.6).fill('#efe6cf').circle(0, 0, 1.9).fill(bia ? '#7a1f1a' : '#5c5040');
    cham.position.set(x, y);
    lop.addChild(cham);
    return { slot, cham, t: chu(ten, x, y, bia ? { fontSize: 11, fontWeight: '700', fill: '#7a1f1a' } : { fontSize: 9.5, fill: '#5c5040', fontStyle: 'italic' }, -0.35) };
  });
  const { cam } = tt.map;
  const chinh = () => {
    const ti = cam.scale;
    const { run } = tt.state();
    const len = (t, hien) => { t.visible = hien; if (hien) t.scale.set(1 / ti); };
    for (const t of chau) len(t, ti < 5);
    for (const { slot, t, cham } of noi) { const hien = ti >= 1.7 && run?.viTri !== slot && !run?.nodes?.[slot]; len(t, hien); len(cham, hien); } // nơi trong tầm đã có ấn và nhãn của game
  };
  chinh();
  cam.onChange(chinh);
  const thoi = tt.subscribe(() => { chinh(); tt.map.requestRender(); });
  return () => { thoi(); cam.listeners = cam.listeners.filter((f) => f !== chinh); };
}

export function giaoDienDat(tt, mod) {
  mod.ui.addSlot('mapLayer', { id: 'chau', mount(lop) {
    const nhom = new tt.pixi.Container();
    lop.addChildAt(nhom, 0); // dưới mọi lớp vẽ của mod khác
    let con = true;
    let thoi;
    const tam = new Image();
    tam.onload = () => {
      const ti = matchMedia('(max-width: 760px)').matches ? 3 : 4;
      for (const c of S.CHAU) {
        if (!con) return;
        const v = veChau(c, tam, ti, [[c.bia[1], c.bia[2]], ...c.noi.map((n) => [n[2], n[3]])]);
        const t = tt.pixi.Texture.from(v.canvas);
        if (t.source) { t.source.autoGenerateMipmaps = true; t.source.updateMipmaps?.(); }
        const s = new tt.pixi.Sprite(t);
        s.position.set(v.x, v.y);
        s.width = v.rong;
        s.height = v.cao;
        nhom.addChild(s);
      }
      const ten = new tt.pixi.Container();
      nhom.addChild(ten);
      thoi = ghiTen(tt, ten);
      for (const n of tt.map.labels?.items ?? []) { const m = BIEN[n.diaDanh?.id ?? n.diaDanh]; if (m) [n.x, n.y] = m; }
      tt.map.requestRender();
    };
    tam.src = TAM;
    return () => { con = false; thoi?.(); nhom.destroy({ children: true, texture: true, textureSource: true }); };
  } });
}
