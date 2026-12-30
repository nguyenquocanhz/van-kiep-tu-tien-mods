// Kết nối tới phòng: tự nối lại khi rớt, gửi lại lệnh còn nằm trong save, báo cho bảng vẽ lại.
import { MAY_CHU, MA_PHONG, PHONG_CHUNG } from './so.js';
import { doc, dangBan, nhanDuoc } from './luat.js';
import { nho, layKhoa } from './chung.js';

const TU_NHAN = ['gd', 'gdtra', 'cuop', 'thuong', 'dgtra', 'dgduoc', 'dgban', 'dghoa', 'dgve']; // tự nhận: hàng hai bên đã xác nhận, đồ cướp được, vết thương, hàng đấu giá
export const daChot = (b) => b.ta.khoa && b.ho.khoa;

/** Chuẩn hóa địa chỉ người chơi gõ; trả undefined khi không dùng được. */
export function diaChi(s) {
  try {
    const u = new URL(/^\w+:\/\//.test(s) ? s : `https://${s}`);
    const tren = ['localhost', '127.0.0.1'].includes(u.hostname);
    return u.protocol === 'https:' || (tren && u.protocol === 'http:') ? u.origin : undefined;
  } catch { return undefined; }
}

/** `rieng`: phòng cố định, nối riêng với phòng Giao Lưu (Đấu Giá Hội). */
export function taoMang(tt, mod, rieng) {
  const TU_VAO = rieng ? `tuVao:${rieng}` : 'tuVao';
  const nghe = new Set();
  const m = {
    may: MAY_CHU || nho.doc('may', ''), phong: rieng ?? nho.doc('phong', PHONG_CHUNG), an: new Set(nho.doc('an', [])),
    trangThai: 'ngoai', // ngoai | noi | trong
    loi: undefined, id: undefined, nguoi: [], chu: [], cho: [], goi: [], ban: [], no: [], dau: { lo: [] }, chuaDoc: 0,
    nghe(f) { nghe.add(f); return () => nghe.delete(f); },
  };
  const bao = (loai) => { for (const f of nghe) f(loai); };
  let ws;
  let hen;
  let cho = 1000;
  let nhip;
  let ten;
  let canh; // cảnh giới đã báo cho phòng
  const sucNay = ({ nhanVat: n }) => ({ canh: tt.core['kernel/realms'].nameOfRealm(n.canhGioi, n.tieuCanhGioi), c: n.canhGioi, tc: n.tieuCanhGioi });
  const ketQua = new Map(); // op → lời từ chối hoặc '' : chờ lúc rảnh tay mới ghi vào save
  const run = () => tt.state().run;
  /** Đấu Giá Hội cho đặt đạo hiệu riêng; phòng Giao Lưu dùng tên nhân vật. */
  const tenNay = (r) => (rieng && nho.doc('hieuHoi', '')) || r.nhanVat.ten;
  const noi = () => `${m.may}|${m.phong}`;
  const gui = (x) => { if (m.trangThai === 'trong' && ws.readyState === 1) ws.send(JSON.stringify(x)); };

  const guiLai = () => { for (const l of doc(run()).gui) if (l.noi === noi() && !ketQua.has(l.op)) gui({ ...l.tin, op: l.op }); };

  // máy chủ gửi số mili giây còn lại, đổi ra giờ máy này để khỏi lệch đồng hồ
  const doiGio = (d) => {
    const nay = Date.now();
    const lo = (d?.lo ?? []).map((l) => ({ ...l, het: nay + (l.con ?? 0), han: nay + (l.han ?? 0) }));
    return { lo, ...(d?.hoi ? { hoi: { ...d.hoi, het: nay + d.hoi.con } } : {}) };
  };

  const daNop = new Set();
  let datCho; // đồ vừa đặt lên bàn, gộp các lần bấm liền nhau rồi mới gửi
  let henDat;
  let dangChot = false;
  const chot = () => {
    if (dangChot || !run() || dangBan(run())) return;
    dangChot = true;
    for (const [op, tuChoi] of [...ketQua]) {
      tt.game.modAction(mod.id, 'xong', { op, tuChoi: !!tuChoi });
      if (!doc(run()).gui.some((l) => l.op === op)) ketQua.delete(op);
    }
    if (m.trangThai === 'trong') {
      // hai bên đã khóa: tự nộp đồ của mình; không nộp được thì đóng bàn để đồ bên kia quay về
      for (const b of m.ban) {
        if (!daChot(b) || b.ta.nop || daNop.has(b.id) || !(b.ta.hang.lt || b.ta.hang.mon.length) || doc(run()).gui.some((l) => l.tin.ban === b.id)) continue;
        daNop.add(b.id);
        if (!m.lenh({ t: 'gd_nop', ban: b.id, hang: b.ta.hang }, b.ta.hang)) gui({ t: 'gd_bo', ban: b.id });
      }
      for (const no of m.no) {
        if (daNop.has(no.id) || doc(run()).gui.some((l) => l.tin.ma === no.id)) continue;
        const op = crypto.randomUUID();
        tt.game.modAction(mod.id, 'bi_cuop', { op, noi: noi(), no });
        const l = doc(run()).gui.find((x) => x.op === op);
        if (!l) break;
        daNop.add(no.id);
        gui({ ...l.tin, op });
      }
      for (const g of m.goi.filter((x) => TU_NHAN.includes(x.kieu) && nhanDuoc(tt, x.hang))) if (!m.nhanGoi(g)) break;
    }
    dangChot = false;
  };

  /** Khí huyết và đòn mạnh nhất lúc vào trận, theo bảng chỉ số của game. */
  const chienLuc = ({ nhanVat: n }) => {
    try {
      const s = tt.core['combat/sheet'].playerSheet(n, tt.content);
      const tron = (x) => Math.min(1e15, Math.max(1, Math.round(x)));
      return { hp: tron(s.hpOnEntry / Math.max(0.05, 1 - s.guard)), st: tron(Math.max(s.spellPower, ...s.skills.filter((k) => k.dang === 'cong').map((k) => k.uyLuc ?? 0))) };
    } catch { return {}; }
  };

  const nhan = {
    chao(t) {
      const goiCu = new Set(m.goi.map((g) => g.id));
      Object.assign(m, { trangThai: 'trong', loi: undefined, id: t.id, nguoi: t.nguoi, chu: t.chu, cho: t.cho, no: t.no ?? [], dau: doiGio(t.dau) });
      cho = 1000;
      datBan(t.ban);
      datGoi(t.goi, goiCu);
      guiLai();
      chot();
    },
    nguoi(t) { m.nguoi = t.nguoi; },
    cho(t) { m.cho = t.cho; },
    goi(t) { datGoi(t.goi, new Set(m.goi.map((g) => g.id))); chot(); },
    ban(t) { datBan(t.ban); chot(); },
    gdxong(t) {
      const b = m.ban.find((x) => x.id === t.ban);
      m.ban = m.ban.filter((x) => x !== b);
      tt.ui.toast(!t.ke ? 'Giao dịch xong.' : t.ke === m.id ? `Ngươi trở mặt, cướp đồ của ${b?.voi.ten ?? 'đối phương'}.` : `${b?.voi.ten ?? 'Đối phương'} trở mặt, cướp đồ của ngươi!`);
    },
    dau(t) {
      const cu = new Map(m.dau.lo.map((l) => [l.id, l]));
      m.dau = doiGio(t.dau);
      for (const l of m.dau.lo) if (l.trang === 'ban' && l.mua !== m.id && cu.get(l.id)?.mua === m.id) tt.ui.toast(`${l.tenMua} trả giá cao hơn ngươi.`);
    },
    no(t) { m.no = t.no; chot(); },
    bao(t) { tt.ui.toast(t.chu); },
    chu(t) {
      m.chu = [...m.chu, t.chu].slice(-100);
      if (t.chu.ai !== m.id && !m.an.has(t.chu.ai)) m.chuaDoc++;
    },
    xong(t) {
      if (t.loi) tt.ui.toast(t.loi);
      ketQua.set(t.op, t.loi ?? '');
      chot();
    },
    cham(t) { if (t.op) setTimeout(guiLai, 3000); else if (t.viec === 'gd_dat') henDat = setTimeout(guiDat, 1000); else if (t.viec !== 'noi') tt.ui.toast('Bấm chậm lại một chút.'); else tt.ui.toast('Nói chậm lại một chút.'); },
  };
  const guiDat = () => { clearTimeout(henDat); if (datCho) gui({ t: 'gd_dat', ...datCho }); };
  function datBan(ds) {
    const cu = new Map(m.ban.map((b) => [b.id, b]));
    m.ban = ds;
    for (const b of ds) {
      const c = cu.get(b.id);
      cu.delete(b.id);
      if (b.trang === 'moi') { if (!c && !b.taMoi) tt.ui.toast(`${b.voi.ten} mời ngươi giao dịch.`); }
      else if (c?.trang === 'moi') { if (dangBan(run())) tt.ui.toast(`${b.voi.ten} đã ngồi vào bàn giao dịch.`); else mod.ui.openPanel('giao_dich'); }
      else if (c && JSON.stringify(c.ho.hang) !== JSON.stringify(b.ho.hang)) m.vuaDoi = b.id;
      if (c && c.so === b.so && b.ta.khoa) m.vuaDoi = undefined;
    }
    for (const b of cu.values()) tt.ui.toast(b.trang === 'moi' ? (b.taMoi ? `${b.voi.ten} chưa nhận lời giao dịch.` : `${b.voi.ten} đã rút lời mời giao dịch.`) : 'Bàn giao dịch đã đóng.');
  }
  function datGoi(ds, cu) {
    const da = new Set(doc(run()).daNhan);
    for (const g of ds) if (da.has(g.id)) gui({ t: 'nhan', goi: g.id }); // đã vào túi từ trước, lần báo cũ bị rớt
    m.goi = ds.filter((g) => !da.has(g.id));
    const moi = m.goi.filter((g) => !cu.has(g.id) && !(TU_NHAN.includes(g.kieu) && nhanDuoc(tt, g.hang)));
    if (moi.length) tt.ui.toast(moi.length === 1 && moi[0].kieu === 'tang' ? `${moi[0].ten} gửi tặng ngươi một gói quà.` : `Có ${moi.length} gói hàng đang chờ nhận.`);
  }

  function mo() {
    clearTimeout(hen);
    const r = run();
    if (!r) return;
    m.trangThai = 'noi';
    ten = tenNay(r);
    let w;
    try { w = new WebSocket(`${m.may.replace(/^http/, 'ws')}/phong/${m.phong}`); } catch { m.trangThai = 'ngoai'; m.loi = 'Địa chỉ máy chủ không dùng được.'; return; }
    ws = w;
    w.onopen = () => {
      canh = sucNay(r);
      w.send(JSON.stringify({ t: 'vao', khoa: layKhoa(), ten, ...canh, ...chienLuc(r) }));
      clearInterval(nhip);
      nhip = setInterval(() => { if (w.readyState === 1) w.send('ping'); }, 30000);
    };
    w.onmessage = (e) => {
      if (w !== ws || e.data === 'pong') return;
      const t = JSON.parse(e.data);
      if (!Object.hasOwn(nhan, t.t)) return;
      nhan[t.t](t);
      bao(t.t);
    };
    w.onclose = () => {
      if (w !== ws) return;
      clearInterval(nhip);
      m.trangThai = 'noi';
      m.loi = 'Chưa nối được với phòng, đang thử lại.';
      hen = setTimeout(mo, cho);
      cho = Math.min(cho * 2, 60000);
      bao('noi');
    };
  }
  function dong() { clearTimeout(hen); clearInterval(nhip); const w = ws; ws = undefined; w?.close(); }

  Object.assign(m, {
    vao(may, phong) {
      const d = diaChi(may);
      if (!d) { tt.ui.toast('Địa chỉ máy chủ phải bắt đầu bằng https://'); return; }
      if (!MA_PHONG.test(phong)) { tt.ui.toast('Mã phòng gồm 4 đến 32 chữ thường, số hoặc gạch nối.'); return; }
      dong();
      Object.assign(m, { may: d, phong, loi: undefined, nguoi: [], chu: [], cho: [], goi: [], ban: [], no: [], chuaDoc: 0 });
      nho.ghi('may', d);
      if (!rieng) nho.ghi('phong', phong);
      nho.ghi(TU_VAO, true);
      cho = 1000;
      mo();
      bao('noi');
    },
    /** Đổi đạo hiệu trong hội; để trống hoặc trùng tên nhân vật thì dùng tên nhân vật. */
    datHieu(s) {
      const r = run();
      const hieu = s.replace(/\s+/g, ' ').trim().slice(0, 24);
      nho.ghi('hieuHoi', hieu === r?.nhanVat.ten ? '' : hieu);
      if (r && m.trangThai === 'trong' && tenNay(r) !== ten) { dong(); mo(); bao('noi'); }
    },
    hieu: () => (run() ? tenNay(run()) : ''),
    ra() { dong(); m.trangThai = 'ngoai'; m.loi = undefined; nho.ghi(TU_VAO, false); bao('noi'); },
    noi(chu) { gui({ t: 'noi', chu }); },
    /** Việc trên bàn giao dịch: gd_moi, gd_vao, gd_khoa, gd_mo, gd_bo. */
    viec(t, x) {
      if (m.trangThai !== 'trong') { tt.ui.toast('Chưa nối được với phòng.'); return; }
      if (t === 'gd_bo') m.ban = m.ban.filter((b) => b.id !== x.ban); // tự đóng thì khỏi báo lại
      gui({ t, ...x });
      bao('ban');
    },
    datDo(ban, hang) { datCho = { ban, hang }; clearTimeout(henDat); henDat = setTimeout(guiDat, 250); },
    /** Gửi lệnh có thể kèm đồ. Trả true khi đồ đã rời túi và lệnh đã ghi vào save. */
    lenh(tin, hang) {
      if (m.trangThai !== 'trong') { tt.ui.toast('Chưa nối được với phòng.'); return false; }
      const op = crypto.randomUUID();
      tt.game.modAction(mod.id, 'gui_di', { op, noi: noi(), tin, hang });
      if (!doc(run()).gui.some((l) => l.op === op)) return false; // game đã báo lý do
      gui({ ...tin, op });
      return true;
    },
    nhanGoi(g) {
      tt.game.modAction(mod.id, 'nhan', { goi: g });
      if (!doc(run()).daNhan.includes(g.id)) return false;
      m.goi = m.goi.filter((x) => x !== g);
      gui({ t: 'nhan', goi: g.id });
      bao('goi');
      return true;
    },
    anNguoi(id) { if (!m.an.delete(id)) m.an.add(id); nho.ghi('an', [...m.an]); bao('nguoi'); },
    dangGui: () => doc(run()).gui,
    noiNay: noi,
    sucNay: () => ({ ...sucNay(run()), ...chienLuc(run()) }),
    daDoc() { if (m.chuaDoc) { m.chuaDoc = 0; bao('doc'); } },
  });

  tt.subscribe(() => {
    chot();
    const r = run();
    // sang nhân vật khác thì vào lại bằng tên mới
    if (r && m.trangThai === 'trong' && tenNay(r) !== ten) { dong(); mo(); bao('noi'); }
    else if (r && m.trangThai === 'trong' && sucNay(r).canh !== canh.canh) { canh = sucNay(r); gui({ t: 'canh', ...canh, ...chienLuc(r) }); }
    else if (r && m.trangThai === 'ngoai' && !ws && m.may && nho.doc(TU_VAO, false)) { mo(); bao('noi'); }
  });
  if (m.may && nho.doc(TU_VAO, false)) mo();
  return m;
}
