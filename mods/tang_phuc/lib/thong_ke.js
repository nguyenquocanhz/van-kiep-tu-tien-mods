// Thống kê đan dược, linh dược đã dùng trong kiếp. Đếm riêng ở localStorage nên xóa kháng dược không làm mất số.
import { docDan, ghiDan } from './luu.js';

const LOAI = ['dan_duoc', 'linh_duoc'];
const goc = (id) => id.split('~')[0];
const vat = (tt, id) => tt.content.items.get(id) ?? tt.content.items.get(goc(id));

/** Số viên theo id. Lấy số lớn hơn giữa sổ của mod và bộ đếm của game, nên viên dùng trước khi cài mod cũng có mặt. */
export function soDan(run) {
  const dem = docDan(run.seed);
  for (const [id, n] of Object.entries(run.nhanVat.drugUses ?? {})) dem[id] = Math.max(dem[id] ?? 0, n);
  return dem;
}
/** Chốt sổ trước khi bộ đếm của game về 0. Trả false khi không ghi được. */
export const chotSo = (run) => ghiDan(run.seed, soDan(run));

/** Ghi thêm mỗi lần người chơi dùng đan từ túi. */
export function theoDoiDan(tt) {
  // Vào kiếp là chốt số viên đã dùng từ trước; từ đó chỉ cộng theo sự kiện, vì lúc sự kiện tới thì bộ đếm của game đã tăng rồi
  let seed;
  const moSo = () => {
    const { run } = tt.state();
    if (!run || run.seed === seed) return;
    seed = run.seed;
    chotSo(run);
  };
  moSo();
  tt.subscribe(moSo);
  tt.on('itemUsed', ({ id, count }) => {
    const { run } = tt.state();
    if (!run || !LOAI.includes(vat(tt, id)?.loai)) return;
    const dem = docDan(run.seed);
    dem[id] = (dem[id] ?? 0) + count;
    ghiDan(run.seed, dem);
  });
}

/** Các dòng để hiện, nhiều nhất trước. */
export function dongDan(tt, run) {
  return Object.entries(soDan(run)).filter(([, n]) => n > 0)
    .map(([id, n]) => ({ id, n, ten: vat(tt, id)?.ten ?? id, khang: run.nhanVat.drugUses?.[id] ?? 0 }))
    .sort((a, b) => b.n - a.n || a.ten.localeCompare(b.ten, 'vi'));
}
