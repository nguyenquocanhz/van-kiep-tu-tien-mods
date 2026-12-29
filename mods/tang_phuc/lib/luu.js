// Cài đặt và mốc thọ nguyên, lưu ở localStorage dưới khóa mod:tang_phuc:… (không làm nặng save).
const GOC = 'mod:tang_phuc:';
export const MAC_DINH = { tuVi: 2, satThuong: 4, giap: 2, tuHoi: false, tuXoaKhang: false };
const HOP_LE = { tuVi: [1, 2, 3], satThuong: [1, 2, 4], giap: [1, 2], tuHoi: [true, false], tuXoaKhang: [true, false] };

function doc(khoa) {
  try { return JSON.parse(localStorage.getItem(GOC + khoa)); } catch { return null; }
}
/** Trả false khi trình duyệt chặn hoặc đầy bộ nhớ. */
function ghi(khoa, giaTri) {
  try { localStorage.setItem(GOC + khoa, JSON.stringify(giaTri)); return true; } catch { return false; }
}

export function docCaiDat() {
  const luu = doc('cai_dat') ?? {};
  if (!('tuXoaKhang' in luu) && luu.satThuong === 2) luu.satThuong = 4; // bản 1.0 lưu x2, từ 1.1 lên x4
  return Object.fromEntries(Object.entries(MAC_DINH).map(([k, v]) => [k, HOP_LE[k].includes(luu[k]) ? luu[k] : v]));
}
export const ghiCaiDat = (cd) => ghi('cai_dat', cd);

/** Mốc của từng kiếp (theo seed): { con: số năm thọ còn lại, nam: năm lúc lưu }. */
export function docMoc(seed) {
  const m = doc(`moc:${seed}`);
  return Number.isFinite(m?.con) && m.con > 0 ? m : null;
}
export const ghiMoc = (seed, moc) => ghi(`moc:${seed}`, moc);

/** Số viên đã dùng của từng kiếp: { id vật: số lần }. */
export const docDan = (seed) => doc(`dan:${seed}`) ?? {};
export const ghiDan = (seed, dem) => ghi(`dan:${seed}`, dem);
