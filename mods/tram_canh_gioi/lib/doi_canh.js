// Bản 2.11 chia lại Nhân Giới: Hợp Thể (bậc 7 cũ) tách thành Phản Hư (7) và Hợp Đạo (8), "Khai Đạo Viên Mãn" (98 cũ) nhập vào bậc cuối.
// Save chỉ nhớ số bậc, nên kiếp đang chơi dở phải dời mọi số từ 7 trở lên thêm một, đúng một lần. modData.thang ghi thang đang dùng.
import * as S from './so.js';

const THANG = 2;
const TU = 7;
const TRAN = S.TONG - 1;
export const dich = (cg) => (Number.isInteger(cg) && cg >= TU ? Math.min(TRAN, cg + 1) : cg);

const SO = new Set(['canhGioi', 'canh_gioi', 'realm', 'playerRealmSeen', 'schoolRealm', 'masterSuppressRealm']);
const DAY = new Set(['obstacleRealms', 'nurturedRealms', 'reforgedRealms', 'realms']);
const KHOA = new Set(['phamChat']);
const MA = new RegExp(`(item\\.${S.ID}_dan_(?:tho|pha)_|enemy\\.${S.ID}_(?:yeu|tu)_)(\\d+)`, 'g');
const chu = (s) => (s.includes(S.ID) ? s.replace(MA, (_m, dau, n) => `${dau}${Math.min(dau.includes('_pha_') ? TRAN - 1 : TRAN, dich(Number(n)))}`) : s);

/** Dời mọi số cảnh giới và id có số cảnh giới trong một cây dữ liệu, sửa tại chỗ. */
export function doiCay(x) {
  if (!x || typeof x !== 'object') return;
  if (Array.isArray(x)) {
    x.forEach((v, i) => { if (typeof v === 'string') { const m = chu(v); if (m !== v) x[i] = m; } else doiCay(v); });
    return;
  }
  for (const [k, v] of Object.entries(x)) {
    if (typeof v === 'number') { if (SO.has(k)) x[k] = dich(v); }
    else if (typeof v === 'string') { const m = chu(v); if (m !== v) x[k] = m; }
    else if (DAY.has(k) && Array.isArray(v)) x[k] = v.map(dich);
    else if (KHOA.has(k) && v) x[k] = Object.fromEntries(Object.entries(v).map(([c, y]) => [dich(Number(c)), y]));
    else {
      if (k === 'drugCapUses' && v) for (const l of Object.values(v)) l.from = dich(l.from);
      doiCay(v);
    }
  }
  // Đổi tên khóa sau cùng và dựng lại một lượt, nếu không đan bậc 7 vừa thành bậc 8 lại bị dời tiếp cùng đan bậc 8 cũ
  const khoa = Object.keys(x);
  if (!khoa.some((k) => chu(k) !== k)) return;
  const cap = khoa.map((k) => [chu(k), x[k]]);
  for (const k of khoa) delete x[k];
  for (const [k, v] of cap) x[k] = typeof v === 'number' && typeof x[k] === 'number' ? x[k] + v : v;
}

/** Những số riêng của mod này trong modData. */
function doiRieng(d) {
  for (const k of ['kiepQua', 'kiepBay', 'phiThang', 'hoaPham']) if (d[k] !== undefined) d[k] = dich(d[k]);
  if (d.kiep) d.kiep.toi = dich(d.kiep.toi);
  if (d.tamDac) d.tamDac.toi = dich(d.tamDac.toi);
  if (d.ngo?.ai) d.ngo.ai = d.ngo.ai.replace(/^\d+/, (n) => dich(Number(n)));
  for (const t of Object.values(d.thuNuoi ?? {})) t.tang = dich(Math.floor(t.tang / 4)) * 4 + (t.tang % 4);
}

export function doiKiep(run) {
  doiCay(run);
  const d = structuredClone(run.modData?.[S.ID] ?? {});
  doiRieng(d);
  return { ...d, thang: THANG };
}

export function dangKyDoiCanh(tt, mod) {
  mod.addAction('doi_canh', (ctx, _a, h) => {
    const { run } = ctx;
    if (h.data()?.thang === THANG) return 'khong_tick';
    const truoc = run.nhanVat.canhGioi;
    h.setData(doiKiep(run));
    if (truoc >= TU) {
      tt.core['kernel/effects'].applyEffects([{ log: `Thiên địa chia lại bậc tu hành, Hợp Thể tách thành Phản Hư và Hợp Đạo. Tu vi của ngươi vẫn y nguyên, nay gọi là ${tt.core['kernel/realms'].CANH_GIOI[run.nhanVat.canhGioi].ten}.` }], ctx);
    }
    return 'khong_tick';
  });
}

/** Kiếp nào vào máy mà chưa mang thang mới thì đổi ngay; đang đánh dở thì chờ xong trận. */
export function ngheDoiCanh(tt, mod) {
  let ban = false;
  const xem = () => {
    const { run } = tt.state();
    if (ban || !run || run.ketThuc || run.tran || run.modData?.[S.ID]?.thang === THANG) return;
    ban = true;
    // chờ hết lượt vẽ hiện tại rồi mới ghi, tránh gọi lồng trong lúc store đang báo
    setTimeout(() => { try { tt.game.modAction(mod.id, 'doi_canh', {}); } finally { ban = false; } });
  };
  tt.subscribe(xem);
  xem();
}
