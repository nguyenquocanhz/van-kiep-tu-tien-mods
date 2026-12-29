// Tăng Phúc: hoàn nguyên thọ nguyên, xóa kháng dược, thống kê đan, x2 / x3 tu vi, x2 / x4 sát thương, x2 hộ thuẫn. Cài đặt nằm ở localStorage.
import { docCaiDat, ghiCaiDat, docMoc, ghiMoc, docDan } from './lib/luu.js';
import { nhanTuVi, nhanTran, dangKyHoanNguyen, dangKyXoaKhang, coKhang, thoConLai } from './lib/luat.js';
import { chotSo, theoDoiDan, dongDan } from './lib/thong_ke.js';

const cd = docCaiDat();
const tuViDangChay = cd.tuVi; // hệ số tu vi chỉ nạp lúc khởi động

(window.tuTienMods ??= []).push({
  id: 'tang_phuc',
  boot(tt, mod) {
    nhanTuVi(tt, mod, cd.tuVi);
    nhanTran(mod, cd);
    dangKyHoanNguyen(tt, mod);
    dangKyXoaKhang(tt, mod);
  },
  ready(tt, mod) {
    theoDoiDan(tt);
    tuLam(tt, () => cd.tuHoi, (run) => run.nhanVat.lifespanLost > 0, () => tt.game.modAction(mod.id, 'hoan_nguyen', {}));
    tuLam(tt, () => cd.tuXoaKhang, (run) => coKhang(run.nhanVat), () => xoaKhang(tt, mod));
    mod.ui.addPanel({ id: 'tang_phuc', title: 'Tăng Phúc', mount: (el) => bang(el, tt, mod) });
  },
});

/** Chốt sổ thống kê trước, rồi mới đưa kháng dược về 0. */
function xoaKhang(tt, mod) {
  if (!chotSo(tt.state().run)) mod.ui.toast('Không ghi được localStorage, thống kê đan có thể thiếu.');
  return tt.game.modAction(mod.id, 'xoa_khang', {});
}

/** Khi công tắc bật và có việc cần làm thì làm ngay sau thao tác của người chơi (chờ hết trận). */
function tuLam(tt, bat, canLam, lam) {
  let hen = 0;
  const can = () => {
    const run = tt.state().run;
    return bat() && run && !run.tran && canLam(run);
  };
  const xet = () => {
    if (hen || !can()) return;
    hen = setTimeout(() => { hen = 0; if (can()) lam(); }, 0);
  };
  xet();
  tt.subscribe(xet);
}

function bang(el, tt, mod) {
  const kit = tt.ui.kit;
  let moDan = true;
  const luu = (khoa, v) => {
    cd[khoa] = v;
    if (!ghiCaiDat(cd)) mod.ui.toast('Không ghi được localStorage, cài đặt sẽ mất khi tải lại.');
    ve();
  };
  const hang = (...con) => {
    const d = document.createElement('div');
    d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0';
    d.append(...con.filter(Boolean));
    return d;
  };
  const chon = (ten, khoa, ds) => hang(kit.text({ text: ten, bold: true }), kit.segmented({
    options: ds.map((n) => ({ value: String(n), label: `x${n}` })), value: String(cd[khoa]), onChange: (v) => luu(khoa, Number(v)),
  }));
  const nam = (x) => `${Math.floor(x).toLocaleString('vi-VN')} năm`;

  const phanTho = (run) => {
    if (!run) return [kit.empty('Vào một kiếp rồi mới hoàn nguyên được.')];
    const nv = run.nhanVat;
    const con = thoConLai(tt, nv);
    const mat = nv.lifespanLost ?? 0;
    const moc = docMoc(run.seed);
    const hoi = (args) => tt.game.modAction(mod.id, 'hoan_nguyen', args);
    return [
      kit.text({ text: `Tuổi ${Math.floor(nv.tuoi)}, còn ${nam(con)}, đã tổn ${nam(mat)}.`, block: true }),
      hang(
        kit.button({ text: 'Hoàn nguyên thọ đã tổn', size: 'sm', disabled: !!run.tran || mat <= 0, onClick: () => hoi({}) }),
        kit.button({ text: 'Lưu mốc', kind: 'flat', size: 'sm', disabled: con <= 0, onClick: () => {
          mod.ui.toast(ghiMoc(run.seed, { con, nam: run.nam }) ? `Đã lưu mốc: còn ${nam(con)}.` : 'Không ghi được localStorage.');
          ve();
        } }),
        kit.button({ text: 'Về mốc đã lưu', kind: 'flat', size: 'sm', disabled: !!run.tran || !moc || con >= moc.con, onClick: () => hoi({ con: moc.con }) }),
      ),
      kit.text({ text: moc ? `Mốc đã lưu ở năm ${Math.floor(moc.nam)}: còn ${nam(moc.con)}.` : 'Kiếp này chưa lưu mốc.', variant: 'muted', block: true }),
    ];
  };

  const phanDan = (run) => {
    if (!run) return [];
    const ds = dongDan(tt, run);
    const tong = ds.reduce((t, d) => t + d.n, 0);
    return [
      hang(kit.button({ text: 'Đưa kháng dược về 0', size: 'sm', disabled: !!run.tran || !coKhang(run.nhanVat), onClick: () => xoaKhang(tt, mod) })),
      kit.toggle({ label: 'Tự xóa kháng dược sau mỗi lần dùng', checked: cd.tuXoaKhang, onChange: (v) => luu('tuXoaKhang', v) }),
      kit.collapse({
        title: 'Đan dược đã dùng', summary: `${tong} viên, ${ds.length} loại`, open: moDan, onToggle: (m) => { moDan = m; },
        mount: (hop) => hop.append(...(ds.length
          ? ds.map((d) => kit.row({ label: d.ten, value: d.khang ? `${d.n} (kháng ${d.khang})` : `${d.n}` }))
          : [kit.empty('Kiếp này chưa dùng viên nào.')])),
      }),
    ];
  };

  function ve() {
    el.replaceChildren(
      kit.text({ text: 'Thọ nguyên', variant: 'heading', block: true }),
      ...phanTho(tt.state().run),
      kit.toggle({ label: 'Tự hoàn nguyên khi bị tổn thọ', checked: cd.tuHoi, onChange: (v) => luu('tuHoi', v) }),
      kit.text({ text: 'Kháng dược', variant: 'heading', block: true }),
      ...phanDan(tt.state().run),
      kit.text({ text: 'Tăng phúc', variant: 'heading', block: true }),
      chon('Tu vi', 'tuVi', [1, 2, 3]),
      ...(cd.tuVi !== tuViDangChay ? [hang(kit.text({ text: `Đang chạy x${tuViDangChay}, tải lại trang để dùng x${cd.tuVi}.`, tone: 'gold' }),
        kit.button({ text: 'Tải lại', kind: 'flat', size: 'sm', onClick: () => location.reload() }))] : []),
      chon('Sát thương', 'satThuong', [1, 2, 4]),
      chon('Hộ thuẫn (giáp)', 'giap', [1, 2]),
    );
  }
  ve();
  // Chỉ vẽ lại khi số liệu đang hiện đổi
  const khoa = ({ run }) => run && [run.seed, run.nam, !!run.tran, run.nhanVat.tuoi, run.nhanVat.lifespanLost, run.nhanVat.thoNguyenThem, run.nhanVat.canhGioi,
    JSON.stringify([run.nhanVat.drugUses, Object.keys(run.nhanVat.calmUses ?? {}), docDan(run.seed)])].join('|');
  let cu = khoa(tt.state());
  return tt.subscribe((s) => { const k = khoa(s); if (k !== cu) { cu = k; ve(); } });
}
