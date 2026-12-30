// Đấu Giá Hội: một người mở hội, ai trong phòng cũng đưa đồ lên và ra giá. Tiền ra giá nằm ở đây, có người trả cao hơn thì quay về.
// Tan hội, món đã bán còn trên đường về TRUY: người khác gửi thư khiêu chiến để đoạt, hết giờ mới giao cho người đang giữ.
import { kiemDo, tuChoi, TI_LE } from './phong.js';

const PHUT = 60e3;
export const DG = { phut: [10, 30, 60], hoaHong: 0.1, keo: PHUT, truy: 10 * PHUT, thu: 2 * PHUT, moiNguoi: 5, lo: 100, gia: 1e12 };

export const BANG_DAU_GIA = [
  'CREATE TABLE IF NOT EXISTS hoi (id TEXT PRIMARY KEY, chu TEXT, het INTEGER)',
  'CREATE TABLE IF NOT EXISTS lo (id TEXT PRIMARY KEY, ai TEXT, hang TEXT, san INTEGER, gia INTEGER, mua TEXT, trang TEXT, het INTEGER, thu TEXT, han INTEGER, da TEXT, luc INTEGER)',
];
const hoiNay = (p) => p.kho.hoi('SELECT * FROM hoi')[0];

export function dsDau(p) {
  const nay = p.gio();
  const h = hoiNay(p);
  const ten = (id) => (id ? p.ten(id) ?? 'Vô Danh' : undefined);
  return {
    ...(h ? { hoi: { chu: h.chu, ten: ten(h.chu), con: h.het - nay } } : {}),
    lo: p.kho.hoi('SELECT * FROM lo ORDER BY luc, id').map((l) => ({
      id: l.id, ai: l.ai, ten: ten(l.ai), hang: JSON.parse(l.hang), san: l.san, gia: l.gia, mua: l.mua, tenMua: ten(l.mua), trang: l.trang,
      ...(l.trang === 'truy' ? { con: l.het - nay, da: JSON.parse(l.da), ...(l.thu ? { thu: l.thu, tenThu: ten(l.thu), han: l.han - nay } : {}) } : {}),
    })),
  };
}
const baoDau = (p) => { const dau = dsDau(p); p.moi((ws) => p.gui(ws, { t: 'dau', dau })); };

/** Hai bên đánh nhau theo khí huyết và sát thương thật của mỗi người. Bên thua mất khí huyết càng nhiều khi bên thắng càng còn khỏe. */
export function giaoDau(a, b, xuc) {
  let [x, y] = [a.hp, b.hp];
  for (let i = 0; i < 60 && x > 0 && y > 0; i++) { y -= a.st * (0.7 + 0.6 * xuc()); x -= b.st * (0.7 + 0.6 * xuc()); }
  const [ca, cb] = [x / a.hp, y / b.hp]; // cùng gục thì ai gục ít hơn là thắng, bằng nhau thì người giữ món thắng
  const thang = ca > cb;
  return { thang, mat: Math.round(20 + 70 * Math.max(0, ca, cb)) };
}
function danh(p, l, bao) {
  const [ke, giu] = [p.suc(l.thu), p.suc(l.mua)];
  const co = (s) => s?.hp > 0 && s.st > 0;
  const { thang, mat } = !co(ke) ? { thang: false, mat: 20 } : !co(giu) ? { thang: true, mat: 20 } : giaoDau(ke, giu, p.xuc);
  const [duoc, thua] = thang ? [l.thu, l.mua] : [l.mua, l.thu];
  p.kho.hoi('UPDATE lo SET mua = ?, thu = NULL, han = NULL WHERE id = ?', duoc, l.id);
  p.bo(`${l.id}:thuong:${JSON.parse(l.da).length}`, thua, duoc, 'thuong', JSON.stringify({ lt: 0, mon: [], mat, muc: TI_LE.muc(mat), ly: 'thu' }));
  bao.push([duoc, thang ? `Khiêu chiến thắng ${p.ten(thua)}, món đấu giá về tay ngươi.` : `Ngươi đánh lui ${p.ten(thua)}, giữ được món đấu giá.`], [thua, `Ngươi thua ${p.ten(duoc)}${thang ? ', mất món đấu giá' : ''}.`]);
}

/** Làm những việc đã tới giờ: tan hội, đánh các thư quá hạn, giao món hết thời gian truy đuổi. */
export function quet(p) {
  const nay = p.gio();
  const h = hoiNay(p);
  const thu = p.kho.hoi('SELECT * FROM lo WHERE thu IS NOT NULL AND han <= ?', nay);
  const xong = p.kho.hoi("SELECT * FROM lo WHERE trang = 'truy' AND het <= ?", nay);
  if (!(h && h.het <= nay) && !thu.length && !xong.some((l) => !l.thu)) return;
  const bao = [];
  const ai = new Set();
  p.kho.giaoDich(() => {
    if (h && h.het <= nay) {
      p.kho.hoi('DELETE FROM hoi');
      for (const l of p.kho.hoi("SELECT * FROM lo WHERE trang = 'ban'")) {
        ai.add(l.ai);
        if (!l.mua) { p.kho.hoi('DELETE FROM lo WHERE id = ?', l.id); p.bo(`${l.id}:ve`, l.ai, l.ai, 'dgve', l.hang); continue; }
        const hoa = Math.floor(l.gia * DG.hoaHong);
        p.bo(`${l.id}:ban`, l.ai, l.mua, 'dgban', JSON.stringify({ lt: l.gia - hoa, mon: [] }));
        if (hoa) { p.bo(`${l.id}:hoa`, h.chu, l.ai, 'dghoa', JSON.stringify({ lt: hoa, mon: [] })); ai.add(h.chu); }
        p.kho.hoi("UPDATE lo SET trang = 'truy', het = ? WHERE id = ?", nay + DG.truy, l.id);
        bao.push([l.mua, 'Ngươi thắng đấu giá. Giữ được món tới hết giờ truy đuổi thì món về túi.']);
      }
    }
    for (const l of thu) { danh(p, l, bao); ai.add(l.mua).add(l.thu); }
    for (const l of p.kho.hoi("SELECT * FROM lo WHERE trang = 'truy' AND het <= ? AND thu IS NULL", nay)) {
      p.kho.hoi('DELETE FROM lo WHERE id = ?', l.id);
      p.bo(`${l.id}:duoc`, l.mua, l.ai, 'dgduoc', l.hang);
      ai.add(l.mua);
    }
  });
  for (const [id, chu] of bao) p.baoRieng(id, { t: 'bao', chu });
  baoDau(p);
  p.baoGoi(...ai);
}
/** Lần kế phải gọi quet. */
export function gioToi(p) {
  return p.kho.hoi("SELECT MIN(x) x FROM (SELECT het x FROM hoi UNION ALL SELECT CASE WHEN thu IS NULL THEN het ELSE han END FROM lo WHERE trang = 'truy')")[0].x ?? undefined;
}

const layLo = (p, lo, trang) => {
  const l = p.kho.hoi('SELECT * FROM lo WHERE id = ? AND trang = ?', String(lo), trang)[0];
  if (!l) tuChoi(trang === 'ban' ? 'Món này đã đấu giá xong.' : 'Món này đã về tới nơi an toàn.');
  return l;
};

export const LENH_DAU_GIA = {
  dg_mo(p, id, { phut }, ma) {
    if (hoiNay(p)) tuChoi('Đang có Đấu Giá Hội rồi, vào cùng dự thôi.');
    if (!DG.phut.includes(phut)) tuChoi('Thời gian mở hội không hợp lệ.');
    p.kho.hoi('INSERT INTO hoi VALUES (?, ?, ?)', ma, id, p.gio() + phut * PHUT);
    return () => baoDau(p);
  },
  dg_dua(p, id, { hang, san }, ma) {
    if (!hoiNay(p)) tuChoi('Chưa ai mở Đấu Giá Hội.');
    const h = kiemDo(hang);
    if (hang.lt || hang.mon.length !== 1) tuChoi('Mỗi lần đưa lên một loại vật.');
    if (!Number.isSafeInteger(san) || san < 1 || san > DG.gia) tuChoi('Giá khởi điểm không hợp lệ.');
    const ds = p.kho.hoi("SELECT ai FROM lo WHERE trang = 'ban'");
    if (ds.length >= DG.lo) tuChoi('Hội này đã kín chỗ.');
    if (ds.filter((l) => l.ai === id).length >= DG.moiNguoi) tuChoi(`Mỗi người đưa lên tối đa ${DG.moiNguoi} món.`);
    p.kho.hoi("INSERT INTO lo VALUES (?, ?, ?, ?, 0, NULL, 'ban', NULL, NULL, NULL, '[]', ?)", ma, id, h, san, p.gio());
    return () => baoDau(p);
  },
  dg_ra(p, id, { lo, hang }, ma) {
    const l = layLo(p, lo, 'ban');
    kiemDo(hang);
    if (hang.mon?.length) tuChoi('Chỉ ra giá bằng linh thạch.');
    if (l.ai === id) tuChoi('Đây là món của ngươi.');
    if (hang.lt < l.san) tuChoi('Giá đưa ra thấp hơn giá trị món.');
    if (hang.lt <= l.gia) tuChoi('Đã có người trả bằng hoặc cao hơn.');
    if (l.mua) p.bo(`${ma}:tra`, l.mua, id, 'dgtra', JSON.stringify({ lt: l.gia, mon: [] }));
    p.kho.hoi('UPDATE lo SET gia = ?, mua = ? WHERE id = ?', hang.lt, id, l.id);
    // trả giá sát giờ thì hội kéo dài, để người khác kịp trả lại
    p.kho.hoi('UPDATE hoi SET het = MAX(het, ?)', p.gio() + DG.keo);
    return () => { baoDau(p); if (l.mua) p.baoGoi(l.mua); };
  },
  dg_thu(p, id, tin) {
    const l = layLo(p, tin.lo, 'truy');
    const da = JSON.parse(l.da);
    p.datSuc(id, tin);
    if (!(p.suc(id)?.hp > 0)) tuChoi('Chưa đọc được sức chiến đấu của ngươi.');
    if (l.mua === id) tuChoi('Món này đang ở tay ngươi.');
    if (l.thu) tuChoi('Đang có người khác khiêu chiến món này.');
    if (da.includes(id)) tuChoi('Mỗi món chỉ được khiêu chiến một lần.');
    p.kho.hoi('UPDATE lo SET thu = ?, han = ?, da = ? WHERE id = ?', id, p.gio() + DG.thu, JSON.stringify([...da, id]), l.id);
    return () => { p.baoRieng(l.mua, { t: 'bao', chu: `${p.ten(id)} gửi thư khiêu chiến, đòi món đấu giá của ngươi.` }); baoDau(p); };
  },
  dg_dap(p, id, tin) {
    const l = layLo(p, tin.lo, 'truy');
    if (l.mua !== id || !l.thu) tuChoi('Không còn thư khiêu chiến nào.');
    const bao = [];
    if (tin.danh === true) { p.datSuc(id, tin); danh(p, l, bao); } else {
      p.kho.hoi('UPDATE lo SET mua = ?, thu = NULL, han = NULL WHERE id = ?', l.thu, l.id);
      bao.push([l.thu, `${p.ten(id)} không dám ứng chiến, nhường món đấu giá cho ngươi.`]);
    }
    return () => { for (const [ai, chu] of bao) p.baoRieng(ai, { t: 'bao', chu }); baoDau(p); p.baoGoi(l.mua, l.thu); };
  },
};
