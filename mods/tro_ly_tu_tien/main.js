// Trợ Lý Tu Tiên: các công cụ trong một bảng. Tính toán ở các tệp khác trong lib/, giao diện ở lib/giao_dien.js.
import * as KM from './lib/kinh_mach.js';
import * as GD from './lib/giao_dien.js';
import { theoDoiNha } from './lib/gia_toc.js';

(window.tuTienMods ??= []).push({
  id: 'tro_ly_tu_tien',
  boot(tt, mod) {
    KM.dangKyXep(tt, mod);
  },
  ready(tt, mod) {
    const tuXep = taoTuXep(tt, mod);
    const the = [
      ['mach', 'Kinh mạch', (el) => GD.theKinhMach(el, tt, mod, tuXep)],
      ['bo', 'Bộ đồ', (el) => GD.theBoDo(el, tt, mod, tuXep)],
      ['thong', 'Đả thông', (el) => GD.theDaThong(el, tt, mod)],
      ['canh', 'Bình cảnh', (el) => GD.theBinhCanh(el, tt, mod)],
      ['duyen', 'Cơ duyên', (el) => GD.theCoDuyen(el, tt, mod)],
      ['toc', 'Gia tộc', (el) => GD.theGiaToc(el, tt, mod)],
      ['pha', 'Gia phả', (el) => GD.theGiaPha(el, tt)],
      ['tile', 'Tỉ lệ', (el) => GD.theTiLe(el, tt)],
      ['tho', 'Thọ nguyên', (el) => GD.theThoNguyen(el, tt, mod)],
    ];
    mod.ui.addPanel({ id: 'tro_ly', title: 'Trợ Lý Tu Tiên', mount(el) {
      el.append(tt.ui.kit.tabs({ variant: 'underline', overflow: 'menu', tabs: the.map(([id, title, mount]) => ({ id, title, mount })) }));
    } });
    if (mod.options.ti_le_lua_chon) mod.ui.addSlot('encounterChoice', { id: 'ti_le', mount: (el, _tt, c) => GD.dongTiLe(el, tt, c) });
    if (mod.options.tu_xep) tuXep.bat();
    if (mod.options.nhac_chuong) nhacChuong(tt, mod);
    if (mod.options.theo_doi_nha) theoDoiNha(tt, mod);
  },
});

/** Nhắc một lần khi tâm chướng vừa hiện, trước khi người chơi dùng đan phá chướng và mất phần ngộ. */
function nhacChuong(tt, mod) {
  const doc = (s) => (s.run ? s.run.nhanVat.obstacle?.id : undefined);
  let kiep = tt.state().run?.seed;
  let truoc = doc(tt.state());
  tt.subscribe((s) => {
    const nay = doc(s);
    if (s.run?.seed !== kiep) { kiep = s.run?.seed; truoc = nay; return; } // vừa đổi hoặc nạp kiếp khác
    if (nay === truoc) return;
    truoc = nay;
    if (!nay) return;
    const ten = tt.core['progress/obstacle'].obstacleDef(tt.content, nay)?.ten ?? 'tâm chướng';
    mod.ui.toast(`Ngươi vừa mang ${ten}. Khoan dùng đan phá chướng, xem thẻ Bình cảnh để lấy ngộ.`);
  });
}

/** Tự xếp lại khi lưới vừa đổi mà có phản phệ. Mỗi lưới chỉ xét một lần, không chạy lúc đang đánh hay đang mở bảng Nhân vật. */
function taoTuXep(tt, mod) {
  let khoa = '';
  let hen = 0;
  let cu; // { goc, sau }: lưới trước và sau lần xếp gần nhất, để hoàn tác
  const khoaLuoi = (nv) => JSON.stringify([nv.canhGioi, nv.kinhMach.manh.map((m) => [m.item, m.x, m.y, m.xoay]), nv.kinhMach.trangThai, nv.kinhMach.mau]);
  const dsKhoa = (l) => l.map((m) => m.item).sort().join('|');

  const thieu = (a, b) => a.map((m) => m.item).filter((id) => !b.some((m) => m.item === id)); // món có ở a, không có ở b

  async function xet() {
    hen = 0;
    const run = tt.state().run;
    if (!run) return;
    const nv = run.nhanVat;
    const k = khoaLuoi(nv);
    if (k === khoa) return;
    if (run.tran || run.active || mod.ui.gamePanel('character')) { hen = setTimeout(xet, 1500); return; }
    khoa = k;
    const goc = nv.kinhMach.manh;
    const d0 = KM.danhGia(tt, nv, tt.content, goc);
    if (!d0.nghich) return;
    const doi = () => !tt.state().run || khoaLuoi(tt.state().run.nhanVat) !== k;
    const moi = await KM.toiUu(tt, nv, tt.content, goc, 1500, doi);
    // Chỉ tự áp khi thật sự bớt phản phệ mà không yếu đi nhiều
    if (doi() || moi.d.nghich >= d0.nghich || moi.d.thong < d0.thong || moi.d.suc < d0.suc * 0.85) return;
    const nay = tt.state().run;
    if (nay.tran || nay.active) { khoa = ''; hen = setTimeout(xet, 1500); return; }
    khoa = khoaLuoi({ ...nv, kinhMach: { ...nv.kinhMach, manh: moi.manh } });
    tt.game.modAction(mod.id, 'xep', { manh: moi.manh });
    cu = { goc, sau: moi.manh };
    mod.ui.toast(`Đã xếp lại kinh mạch: phản phệ ${d0.nghich} → ${moi.d.nghich}`);
  }

  return {
    bat() {
      let truoc;
      const nhin = (s) => {
        const luoi = s.run?.nhanVat.kinhMach;
        if (!luoi || luoi === truoc) return;
        truoc = luoi;
        if (!hen) hen = setTimeout(xet, 400);
      };
      nhin(tt.state());
      tt.subscribe(nhin);
    },
    nho(goc) { cu = { goc, sau: tt.state().run.nhanVat.kinhMach.manh }; khoa = khoaLuoi(tt.state().run.nhanVat); },
    coHoanTac: () => !!cu && !!tt.state().run && dsKhoa(cu.sau) === dsKhoa(tt.state().run.nhanVat.kinhMach.manh),
    hoanTac() {
      const nv = tt.state().run.nhanVat;
      khoa = khoaLuoi({ ...nv, kinhMach: { ...nv.kinhMach, manh: cu.goc } }); // đừng tự xếp lại ngay lưới vừa hoàn tác
      tt.game.modAction(mod.id, 'xep', { manh: cu.goc, bo: thieu(cu.sau, cu.goc), them: thieu(cu.goc, cu.sau) });
      cu = undefined;
    },
  };
}
