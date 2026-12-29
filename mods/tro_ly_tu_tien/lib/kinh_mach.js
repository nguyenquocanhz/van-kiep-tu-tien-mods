// Xếp kinh mạch: tìm cách đặt ít điểm phản phệ (điểm nghịch) nhất, rồi mới tới mạnh nhất.
const nghi = () => new Promise((r) => setTimeout(r, 0));

export const voiManh = (nv, manh) => ({ ...nv, kinhMach: { ...nv.kinhMach, manh } });

/** Sát thương mỗi lượt ước tính (theo chiêu, hồi chiêu và linh lực) và độ trâu, đọc từ bảng chỉ số trận của game. */
export function sucChien(tt, nv, content) {
  const s = tt.core['combat/sheet'].playerSheet(nv, content);
  let luot = 1;
  let ll = s.spiritPerTurn;
  let dame = 0;
  for (const c of s.skills.filter((x) => x.dang === 'cong').sort((a, b) => b.uy - a.uy)) {
    const q = Math.min(luot, 1 / ((c.hoi ?? 0) + 1), c.phi > 0 ? ll / c.phi : 1);
    if (q <= 0) continue;
    dame += q * c.uy; luot -= q; ll -= q * c.phi;
  }
  dame += luot * s.spellPower * 0.5; // lượt còn lại đánh quyền cước
  for (const g of s.surges ?? []) if (g.skill.dang === 'cong') dame += g.skill.uy / (g.need + 1); // chiêu hợp kích của bộ đủ món
  return { dame, mau: s.maxHp, hoThe: s.guard, trau: s.maxHp / Math.max(0.05, 1 - s.guard) };
}

export function danhGia(tt, nv, content, manh) {
  const v = voiManh(nv, manh);
  const kq = tt.core['character/kinh_mach'].tinhKinhMach(v, content);
  const chien = sucChien(tt, v, content);
  return {
    nghich: kq.diemNghich,
    thong: kq.manh.filter((m) => m?.thong).length,
    tong: manh.length,
    // Sát thương và độ trâu ngang nhau, tốc độ tu luyện chỉ góp phần nhỏ
    suc: Math.sqrt(Math.max(1, chien.dame) * chien.trau) * Math.exp(0.06 * kq.biDong.toc_do),
    ...chien,
    linhLuc: kq.linhLuc,
    tocDo: kq.biDong.toc_do,
    kq,
  };
}

// Thứ tự ưu tiên: mọi món thông mạch > ít điểm nghịch > sức mạnh (phần sức luôn < 10 nên không lấn điểm nghịch)
const diem = (d, sucGoc) => {
  const r = Math.max(0, d.suc) / Math.max(1, sucGoc);
  return -50 * (d.tong - d.thong) - 10 * d.nghich + (10 * r) / (1 + r);
};

/**
 * Luyện thép mô phỏng, chia nhỏ thời gian để không giật hình. Trả { manh, d } tốt nhất, luôn hợp lệ.
 * Chạy một vòng `ms`; còn phản phệ thì làm lại từ cách tốt nhất, tối đa 4 vòng.
 */
export async function toiUu(tt, nv, content, goc, ms = 2000, dung = () => false) {
  const km = tt.core['character/kinh_mach'];
  const sucGoc = danhGia(tt, nv, content, goc).suc;
  const cham = (manh) => {
    const d = danhGia(tt, nv, content, manh);
    return { manh, d, s: diem(d, sucGoc) };
  };
  let nay = cham(goc.map((m) => ({ ...m })));
  let tot = nay;
  if (goc.length === 0) return tot;
  let nhip = performance.now();
  let ket = 0;
  const bat = performance.now();
  let vong = 0;
  while (!dung()) {
    const qua = (performance.now() - bat) / ms;
    if (qua >= 4 || (qua >= 1 && tot.d.nghich === 0)) break;
    if (Math.floor(qua) > vong) { vong = Math.floor(qua); nay = tot; ket = 0; }
    const t = Math.max(0.02, 6 * (1 - (qua % 1)));
    const manh = nay.manh.map((m) => ({ ...m }));
    // Gỡ 1–3 món rồi đặt lại chỗ khác
    const so = Math.min(manh.length, 1 + Math.floor(Math.random() * 3));
    const chon = new Set();
    while (chon.size < so) chon.add(Math.floor(Math.random() * manh.length));
    const con = manh.filter((_, i) => !chon.has(i));
    let hong = false;
    for (const i of [...chon].sort(() => Math.random() - 0.5)) {
      const cho = km.validPlacements(voiManh(nv, con), content, manh[i].item, [0, 1, 2, 3]);
      if (!cho.length) { hong = true; break; }
      con.push({ ...cho[Math.floor(Math.random() * cho.length)] });
    }
    if (!hong) {
      const moi = cham(con);
      if (moi.s >= nay.s || Math.random() < Math.exp((moi.s - nay.s) / t)) nay = moi;
      if (moi.s > tot.s + 1e-9) { tot = moi; ket = 0; } else if (++ket > 250) { nay = tot; ket = 0; }
    }
    if (performance.now() - nhip > 10) { await nghi(); nhip = performance.now(); }
  }
  return tot;
}

/** Vẫn còn phản phệ dù đã xếp: bỏ dần món dính nhiều điểm nghịch nhất. Trả { manh, d, bo: [item id] }. */
export async function boBotMon(tt, nv, content, xep, ms = 1200, dung = () => false) {
  let nay = xep;
  const bo = [];
  while (nay.d.nghich > 0 && nay.manh.length > 1 && !dung()) {
    const dinh = nay.manh.map(() => 0);
    for (const [a, b] of nay.d.kq.discordPairs) { dinh[a]++; dinh[b]++; }
    nay.d.kq.manh.forEach((m, i) => { if (m?.thong) dinh[i] += m.discord.length; });
    const i = dinh.indexOf(Math.max(...dinh));
    bo.push(nay.manh[i].item);
    nay = await toiUu(tt, nv, content, nay.manh.filter((_, j) => j !== i), ms, dung);
  }
  return { ...nay, bo };
}

const LOAI_CP = ['tam_phap', 'dau_phap'];

// Chiêu của món hệ ma tích tâm ma khi dùng: không tự gắn cho người đi chính đạo
const kyMa = (nv, it) => nv.path !== 'ma' && !!it.tag?.includes('ma');

/** Món trong túi có thể gắn: đủ cảnh giới, không phải bản mệnh, chưa có trên lưới. Công pháp trước, phẩm cao trước. */
export function monTrongTui(tt, nv, content) {
  const km = tt.core['character/kinh_mach'];
  const { spareOffGrid } = tt.core['character/tui_do'];
  const trenLuoi = new Set(nv.kinhMach.manh.map((m) => m.item));
  return Object.keys(nv.tuiDo)
    .filter((id) => !trenLuoi.has(id) && spareOffGrid(nv, id) > 0)
    .map((id) => content.items.get(id))
    .filter((it) => km.laManh(it) && km.canhGioiDungManh(it) <= nv.canhGioi && !kyMa(nv, it))
    .map((it) => ({ id: it.id, ten: it.ten, loai: km.loaiManh(it), pham: it.pham_cap ?? 0 }))
    .sort((a, b) => LOAI_CP.includes(b.loai) - LOAI_CP.includes(a.loai) || b.pham - a.pham);
}

/**
 * Tìm cách gắn mạnh nhất từ món đang đặt (`goc`) và món thêm (`kho`: [id]). `giuCu`: không tháo món đang đặt.
 * Món trong `uuTien` được ưu tiên có mặt. Không nhận cách thêm phản phệ, thêm món đứt mạch, hay biến lưới chính đạo thành có tà công.
 */
export async function timCach(tt, nv, content, goc, kho, { giuCu = true, uuTien = [], ms = 8000, dung = () => false } = {}) {
  const km = tt.core['character/kinh_mach'];
  const { openKinds } = tt.core['familiar/slots'];
  const cu = goc.map((m) => m.item);
  const tatCa = [...new Set([...cu, ...kho])];
  const d0 = danhGia(tt, nv, content, goc);
  const loai = openKinds(voiManh(nv, goc), content).length;
  const cham = (manh) => {
    const d = danhGia(tt, nv, content, manh);
    const co = new Set(manh.map((m) => m.item));
    const mat = cu.filter((id) => !co.has(id)).length;
    const s = 200 * Math.log(d.suc) - 60 * d.nghich - 15 * (d.tong - d.thong) - (giuCu ? 80 : 4) * mat
      - 60 * uuTien.filter((id) => !co.has(id)).length - (d.kq.coTaCong && !d0.kq.coTaCong ? 999 : 0)
      - (openKinds(voiManh(nv, manh), content).length < loai ? 200 : 0);
    return { manh, d, s, mat };
  };
  const dat = (x) => x.d.nghich <= d0.nghich && x.d.tong - x.d.thong <= d0.tong - d0.thong && (!giuCu || !x.mat)
    && (!x.d.kq.coTaCong || d0.kq.coTaCong);
  const dau = cham(goc.map((m) => ({ ...m })));
  let tot = dau;
  let nhip = performance.now();
  const o = (id) => content.items.get(id).hinh.join('').replace(/\./g, '').length;
  // Bỏ món phụ bị đứt mạch hoặc gây phản phệ, để cả lưới không hỏng vì một món
  const tia = (manh) => {
    let l = manh;
    for (let i = 0; i < 4; i++) {
      const kq = km.tinhKinhMach(voiManh(nv, l), content);
      const xau = new Set();
      const phu = (j) => !uuTien.includes(l[j].item);
      l.forEach((_, j) => { if (phu(j) && (!kq.manh[j]?.thong || kq.manh[j].discord.length)) xau.add(j); });
      for (const [a, b] of kq.discordPairs) if (!xau.has(a) && !xau.has(b)) { if (phu(b)) xau.add(b); else if (phu(a)) xau.add(a); }
      if (!xau.size) break;
      l = l.filter((_, j) => !xau.has(j));
    }
    return l;
  };
  // Đặt ngẫu nhiên các món còn thiếu: món của bộ trước (món to trước), rồi tới phần còn lại
  const lap = (manh, boQua) => {
    const thieu = tatCa.filter((id) => !manh.some((m) => m.item === id))
      .map((id) => [uuTien.includes(id) ? -o(id) - Math.random() * 3 : 1 + Math.random(), id]).sort((a, b) => a[0] - b[0]);
    for (const [k, id] of thieu) {
      if (k > 0 && Math.random() < boQua) continue;
      const cho = km.validPlacements(voiManh(nv, manh), content, id, [0, 1, 2, 3]);
      if (cho.length) manh.push({ ...cho[Math.floor(Math.random() * cho.length)] });
    }
    return cham(giuCu ? manh : tia(manh));
  };
  // Được tháo món cũ: dựng thử nhiều lưới từ trống, lấy cách khá nhất làm điểm xuất phát
  let goc0 = dau;
  if (!giuCu) {
    const bat = performance.now();
    let kha;
    while (performance.now() - bat < ms / 4) {
      const x = lap([], 0.3);
      if (!kha || x.s > kha.s) kha = x;
      if (x.s > tot.s && dat(x)) tot = x;
      if (performance.now() - nhip > 10) { await nghi(); nhip = performance.now(); if (dung()) return undefined; }
    }
    goc0 = kha;
  }
  const VONG = 4;
  for (let v = 0; v < VONG; v++) {
    let nay = v === 0 ? (uuTien.length ? goc0 : dau) : v === 1 && !giuCu ? goc0 : tot; // xuất phát từ cả lưới hiện tại lẫn lưới dựng mới
    const bat = performance.now();
    for (let qua = 0; qua < 1; qua = (performance.now() - bat) / ((giuCu ? 1 : 0.75) * ms / VONG)) {
      const t = Math.max(0.3, (v === 0 ? 25 : 12) * (1 - qua));
      const bo = new Set();
      const so = Math.min(nay.manh.length, Math.floor(Math.random() * 4));
      while (bo.size < so) bo.add(Math.floor(Math.random() * nay.manh.length));
      const manh = nay.manh.filter((_, i) => !bo.has(i));
      const moi = lap(manh, 0.4);
      if (moi.s >= nay.s || Math.random() < Math.exp((moi.s - nay.s) / t)) nay = moi;
      if (moi.s > tot.s && dat(moi)) tot = moi;
      if (performance.now() - nhip > 10) { await nghi(); nhip = performance.now(); if (dung()) return undefined; }
    }
  }
  const sau = new Set(tot.manh.map((m) => m.item));
  return { ...tot, them: [...sau].filter((id) => !cu.includes(id)), bo: cu.filter((id) => !sau.has(id)) };
}

/** Các bộ đồ hợp linh căn, đủ cảnh giới dùng; bỏ bộ có món hệ ma khi đang đi chính đạo. Bộ kiếm được bên ngoài trước, rồi theo số món đã có. */
export function boHopCan(tt, nv, content) {
  const km = tt.core['character/kinh_mach'];
  const he = new Set([...nv.linhCan.he.map(km.heGoc), 'vo_sac']);
  const co = (id) => (nv.tuiDo[id] ?? 0) > 0 || nv.kinhMach.manh.some((m) => m.item === id);
  const ra = [];
  for (const b of content.itemSets.values()) {
    const mon = b.mon.map((id) => content.items.get(id));
    if (!mon.every((it) => km.laManh(it) && km.canhGioiDungManh(it) <= nv.canhGioi)) continue;
    if (mon.some((it) => kyMa(nv, it))) continue;
    const hop = mon.filter((it) => km.cacHeManh(it).some((h) => he.has(km.heGoc(h)))).length;
    if (hop * 3 < mon.length * 2) continue;
    // `thuoc` ghi đồ riêng của một tông môn: không bán, không rơi như đồ thường
    ra.push({ id: b.id, ten: b.ten, rieng: mon.some((it) => String(it.thuoc ?? '').startsWith('tong_mon:') && !co(it.id)), mon: mon.map((it) => ({ id: it.id, ten: it.ten, co: co(it.id) })) });
  }
  return ra.sort((a, b) => a.rieng - b.rieng || b.mon.filter((m) => m.co).length - a.mon.filter((m) => m.co).length);
}

/** Việc ghi vào save: tháo món trong `bo`, đặt lại các món đang có theo `manh`, rồi gắn món mới trong `them` lấy từ túi. Game tự hoàn lại nếu có lỗi. */
export function dangKyXep(tt, mod) {
  mod.addAction('xep', (ctx, { manh, bo = [], them = [] }) => {
    const km = tt.core['character/kinh_mach'];
    const { LoiNguoiChoi } = tt.core['kernel/context'];
    const tuChoi = (ly) => { throw new LoiNguoiChoi(ly); };
    const nv = ctx.run.nhanVat;
    const ban = km.banViec(ctx);
    if (ban) tuChoi(ban);
    for (const id of bo) {
      const i = nv.kinhMach.manh.findIndex((m) => m.item === id);
      if (i < 0) tuChoi('Kinh mạch đã đổi, hãy tính lại');
      const ly = km.goManh(ctx, i);
      if (ly) tuChoi(ly);
    }
    const ds = (l) => l.map((m) => m.item).sort().join('|');
    const cu = manh.filter((m) => !them.includes(m.item));
    if (ds(nv.kinhMach.manh) !== ds(cu)) tuChoi('Kinh mạch đã đổi, hãy tính lại');
    nv.kinhMach.manh = [];
    for (const { item, x, y, xoay } of cu) {
      const m = { item, x, y, xoay };
      const ly = km.kiemTraDat(nv, ctx.content, m);
      if (ly) tuChoi(ly);
      nv.kinhMach.manh.push(m);
    }
    for (const f of km.sauDoiKinhMach) f(ctx);
    // Món mới đi qua hàm đặt của game để tính lĩnh ngộ như khi tự tay đặt
    for (const { item, x, y, xoay } of manh.filter((m) => them.includes(m.item))) {
      const ly = km.datManh(ctx, { item, x, y, xoay });
      if (ly) tuChoi(ly);
    }
    return 'khong_tick';
  });
}
