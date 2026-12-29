// Đả thông kinh mạch: đếm ô, và xếp hạng ô tắc nên mở trước.
import { danhGia, voiManh } from './kinh_mach.js';
import { tungPhan } from './du_lieu.js';

export function tinhTrangMach(tt, nv, content) {
  const km = tt.core['character/kinh_mach'];
  const k = km.khuonCua(content, nv);
  const tt0 = nv.kinhMach.trangThai;
  const vung = [];
  tt0.forEach((s, i) => {
    const v = k.vung[i];
    if (v < 0 || s === 'an' || i === k.danDien) return;
    const o = (vung[v] ??= { v, thong: 0, tac: 0, ton: 0 });
    if (s in o) o[s]++;
  });
  const cho = nv.kinhMach.cho;
  const vat = (khoa) => [...content.items.values()].flatMap((it) => {
    const d = (it.dung ?? []).find((x) => x[khoa] !== undefined)?.[khoa];
    if (d === undefined) return [];
    const bac = typeof d === 'object' ? d.bac ?? 1 : 1;
    return [{ id: it.id, ten: it.ten, bac, toi: km.vungCuaBac(bac), co: nv.tuiDo[it.id] ?? 0 }];
  }).sort((a, b) => a.bac - b.bac || b.co - a.co);
  return {
    k, vung: vung.filter(Boolean), huyet: km.acupointsOf(k, nv.kinhMach),
    luot: km.luotMo(nv), luotChung: cho.mo, luotDan: (cho.moDan ?? []).map((n, i) => ({ n, toi: km.vungCuaBac(i + 1) })).filter((x) => x.n > 0),
    moDuoc: new Set(km.oMoDuoc(nv, content)), dan: vat('unlock_cell'), cao: vat('heal_cell'),
  };
}

/** Chỉ số ô tắc kề ô thông, không xét lượt đang có. */
const oUngVien = (km, k, tr) => tr.flatMap((s, i) => (s === 'tac' && km.hangXom(k, i).some((j) => tr[j] === 'thong') ? [i] : []));

/** Số ô phải mở kể từ ô `i` (tính cả nó) để tới huyệt gần nhất còn tắc. */
function toiHuyet(km, k, tr, huyet, i) {
  let lop = [i];
  const qua = new Set(lop);
  for (let buoc = 1; lop.length && buoc <= 5; buoc++) {
    if (lop.some((o) => huyet.has(o))) return buoc;
    lop = lop.flatMap((o) => km.hangXom(k, o)).filter((o) => tr[o] === 'tac' && !qua.has(o) && qua.add(o));
  }
  return undefined;
}

/**
 * Xếp hạng ô nên mở: thử dời từng món đang đặt, và từng món đặt được trong túi, vào chỗ có ô đó, rồi so với cách tốt nhất khi chưa mở.
 * Trả về từ tốt tới kém: { o, huyet, xa, ke, mon, them, suc, nghich }.
 */
export async function xepHangO(tt, nv, content, m, dung) {
  const km = tt.core['character/kinh_mach'];
  const tr = nv.kinhMach.trangThai;
  const manh = nv.kinhMach.manh;
  const d0 = danhGia(tt, nv, content, manh);
  const voiO = (o) => ({ ...nv, kinhMach: { ...nv.kinhMach, trangThai: tr.map((s, i) => (i === o ? 'thong' : s)) } });
  const diem = (d) => -50 * (d.tong - d.thong) - 10 * d.nghich + (10 * Math.max(0, d.suc)) / Math.max(1, d0.suc);
  const s0 = diem(d0);

  // Món đang đặt, rồi tới món phẩm cao trong túi chưa lên lưới
  const tren = manh.map((x) => x.item);
  const tui = Object.keys(nv.tuiDo).map((id) => content.items.get(id))
    .filter((it) => it && nv.tuiDo[it.id] > 0 && km.laManh(it) && km.canhGioiDungManh(it) <= nv.canhGioi && !tren.includes(it.id))
    .sort((a, b) => (b.pham_cap ?? 0) - (a.pham_cap ?? 0)).slice(0, 6);
  const thu = [...manh.map((x, i) => ({ id: x.item, con: manh.filter((_, j) => j !== i) })), ...tui.map((it) => ({ id: it.id, con: manh, moi: true }))];
  const cho = (n, t) => km.validPlacements(voiManh(n, t.con), content, t.id, [0, 1, 2, 3]);
  const phu = (p, o) => km.oCuaManh(m.k, p, content.items.get(p.item))?.includes(o);
  const cham = (t, p) => { const d = danhGia(tt, nv, content, [...t.con, p]); return { d, s: diem(d) }; };

  // Mức tốt nhất của từng món khi chưa mở ô nào
  const viec = thu.flatMap((t) => { t.tot = t.moi ? -Infinity : s0; return cho(nv, t).map((p) => [t, p]); });
  await tungPhan(viec, ([t, p]) => { t.tot = Math.max(t.tot, cham(t, p).s); }, dung);

  const ra = [];
  for (const o of oUngVien(km, m.k, tr)) {
    if (dung()) return [];
    const n = voiO(o);
    const x = { o, huyet: m.huyet.has(o), xa: toiHuyet(km, m.k, tr, m.huyet, o), ke: km.hangXom(m.k, o).filter((j) => tr[j] === 'thong').length, loi: 0 };
    await tungPhan(thu.flatMap((t) => cho(n, t).filter((p) => phu(p, o)).map((p) => [t, p])), ([t, p]) => {
      const { d, s } = cham(t, p);
      if (d.nghich > d0.nghich) return;
      const loi = s - Math.max(s0, t.tot);
      if (loi > x.loi + 1e-6) Object.assign(x, { loi, mon: content.items.get(t.id).ten, them: !!t.moi, suc: d.suc / Math.max(1, d0.suc) - 1, nghich: d.nghich - d0.nghich });
    }, dung);
    x.diem = x.loi + (x.huyet ? 0.4 : x.xa ? 0.2 / x.xa : 0) + 0.02 * x.ke;
    ra.push(x);
  }
  return ra.sort((a, b) => b.diem - a.diem);
}
