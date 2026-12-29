// Phần đọc dữ liệu, không vẽ và không ghi gì vào save.
const nghi = () => new Promise((r) => setTimeout(r, 0));

/** Chạy `fn` trên từng phần tử, nhường luồng mỗi 10 ms. */
export async function tungPhan(ds, fn, dung = () => false) {
  let nhip = performance.now();
  for (const x of ds) {
    if (dung()) return;
    fn(x);
    if (performance.now() - nhip > 10) { await nghi(); nhip = performance.now(); }
  }
}

const tenBien = (content, v) => {
  const s = String(v);
  if (s.startsWith('@ten|')) { const p = s.split('|'); return `${p[3]} ${p[4]}`.trim(); }
  return content.items.get(s)?.ten ?? content.enemies.get(s)?.ten ?? content.npc.get(s)?.ten ?? undefined;
};
export const tenSuKien = (content, def, vars) =>
  (def.ten ?? 'Chuyện lạ').replace(/\{(\w+)\}/g, (_, k) => tenBien(content, vars?.[k]) ?? '…');

const LA_CO_DUYEN = ['co_duyen', 'ky_van'];
const nhan = (def) => LA_CO_DUYEN.find((t) => def.tags?.tinh_chat?.includes(t));

function moTaCho(tt, ctx, slot) {
  const c = tt.core;
  const an = (f, m) => { try { return f(); } catch { return m; } };
  return {
    slot,
    noi: an(() => c['world/place_name'].tenNoi(ctx, ctx.run, slot), slot),
    nam: slot === ctx.run.viTri ? 0 : an(() => c['world/travel'].travelYears(ctx, slot), undefined),
    hiem: an(() => { const h = c['encounter/do_hiem']; return h.mucHiem(h.doChenh(ctx, ctx.run, slot)); }, undefined),
  };
}

/** Sự kiện đang chờ sẵn trên bản đồ. */
export function coDuyenTrenBanDo(tt, ctx) {
  const ra = [];
  for (const n of Object.values(ctx.run.nodes)) {
    const def = n.encounter && ctx.content.encounters.get(n.encounter);
    if (!def) continue;
    ra.push({
      ...moTaCho(tt, ctx, n.slot),
      ten: tenSuKien(ctx.content, def, n.vars),
      loai: nhan(def),
      con: n.hetHanNam == null ? undefined : n.hetHanNam - ctx.run.nam,
    });
  }
  return ra.sort((a, b) => !a.loai - !b.loai || (a.nam ?? 1e9) - (b.nam ?? 1e9));
}

/** Ước tính phần cơ duyên trong kho sự kiện của từng nơi quanh đây (theo trọng số của game). */
export async function noiDeGap(tt, ctx, dung) {
  const D = tt.core['encounter/director'];
  const ds = [...ctx.content.encounters.values()].filter((d) => !d.tien_ich && !d.bien_co && (d.weight ?? 1) > 0);
  const slots = [...new Set([ctx.run.viTri, ...Object.keys(ctx.run.nodes).map((k) => ctx.run.nodes[k].slot)])];
  const ra = [];
  await tungPhan(slots, (slot) => {
    let tong = 0, tot = 0;
    const vi = [];
    for (const d of ds) {
      if (!D.eligible(ctx, d, slot)) continue;
      const w = D.weightFor(ctx, d, slot);
      if (!(w > 0)) continue;
      tong += w;
      if (nhan(d)) { tot += w; vi.push([w, d]); }
    }
    if (!tot) return;
    vi.sort((a, b) => b[0] - a[0]);
    ra.push({ ...moTaCho(tt, ctx, slot), tiLe: tot / tong, so: vi.length, vi: vi.slice(0, 3).map(([, d]) => tenSuKien(ctx.content, d)) });
  }, dung);
  return ra.sort((a, b) => b.tiLe - a.tiLe);
}

/** So các cách dùng đan phụ trợ cho lần đột phá tới. `chuanBi(lc)` trả màn chuẩn bị của game. */
export function duDoanDotPha(chuanBi) {
  const goc = chuanBi({ dan: [], thieuDot: 0 });
  if (!goc) return undefined;
  const dan = goc.danDung.slice(0, 8);
  const bo = [[]];
  dan.forEach((a, i) => { bo.push([a]); dan.slice(i + 1).forEach((b) => bo.push([a, b])); });
  const tot = (thieuDot) => {
    let t;
    for (const d of bo) {
      const cb = d.length || thieuDot ? chuanBi({ dan: d, thieuDot }) : goc;
      if (cb && (!t || cb.tiLe > t.cb.tiLe + 1e-9)) t = { dan: d, thieuDot, cb };
    }
    return t;
  };
  const cach = [{ dan: [], thieuDot: 0, cb: goc }];
  const t0 = tot(0);
  if (t0.dan.length) cach.push(t0);
  goc.thieuDot.forEach((n, i) => { if (n.duoc) cach.push({ ...tot(i + 1), matNam: n.nam }); });
  return { goc, tot: t0, cach };
}

/** Tỉ lệ luyện chế của một bí phương; tự chọn phụ liệu rẻ nhất trong túi. */
export function duDoanLuyen(chuanBi, content, dp) {
  const lc = { dp, phu: [], hoa: 'thuong', soMe: 1 };
  let cb = chuanBi(lc);
  if (!cb) return undefined;
  if (cb.phuDung?.length) {
    const gia = (id) => content.items.get(id)?.gia ?? 0;
    lc.phu = cb.phuDung.map((o) => [...o].sort((a, b) => gia(a) - gia(b))[0]);
    if (lc.phu.every(Boolean)) cb = chuanBi(lc) ?? cb;
  }
  const theoLua = {};
  for (const hoa of ['on', 'thuong', 'lieu']) {
    const x = chuanBi({ ...lc, hoa });
    if (x) theoLua[hoa] = 1 - x.fail;
  }
  return { cb, theoLua };
}

const namTho = (it) => (it.dung ?? []).reduce((s, d) => s + (typeof d.tho_nguyen === 'number' ? d.tho_nguyen : 0), 0);

/** Các vật tăng thọ kèm bí phương. `moi()` trả một bản sao mới của kiếp đang chơi để dùng thử. */
export function vatTangTho(tt, ctx, moi) {
  const { content, run } = ctx;
  const nv = run.nhanVat;
  const Ch = tt.core['character/character'];
  const biet = new Set(nv.donPhuong ?? []);
  const quyen = new Map();
  for (const it of content.items.values()) if (it.day) quyen.set(it.day, it.id);
  const ra = [];
  for (const it of content.items.values()) {
    const nam = namTho(it);
    if (nam <= 0) continue;
    const phuong = [...content.donPhuong.values()].filter((d) => d.ra === it.id || d.ra_cuc === it.id).map((d) => ({
      id: d.id, ten: d.ten, biet: biet.has(d.id), nguon: d.nguon ?? [],
      quyen: quyen.get(d.id), coQuyen: nv.tuiDo[quyen.get(d.id)] ?? 0,
      lieu: d.chu.map((c) => ({ id: c.id, ten: content.items.get(c.id)?.ten ?? c.id, can: c.so, co: nv.tuiDo[c.id] ?? 0 })),
      phu: (d.phu ?? []).length,
    }));
    ra.push({
      id: it.id, ten: it.ten, nam, thuc: thuDung(tt, moi, it.id) ?? nam * Ch.drugUseFactor(nv, content, it.id, 'tho_nguyen'),
      daDung: Ch.drugUsesOf(nv, it.id), co: nv.tuiDo[it.id] ?? 0, phuong,
    });
  }
  return ra.sort((a, b) => (b.co > 0) - (a.co > 0) || b.phuong.some((p) => p.biet) - a.phuong.some((p) => p.biet) || b.thuc - a.thuc);
}

// Dùng thử món trên một bản sao mới để ra đúng số năm thực nhận (đã tính dược kháng). Chưa đủ điều kiện dùng thì bỏ qua.
function thuDung(tt, moi, id) {
  try {
    const c = moi();
    const nv = c.run.nhanVat;
    const { thoNguyenToiDa } = tt.core['character/character'];
    nv.tuiDo[id] = (nv.tuiDo[id] ?? 0) + 1;
    const truoc = thoNguyenToiDa(nv);
    tt.core['kernel/effects'].useItem(c, id);
    return thoNguyenToiDa(c.run.nhanVat) - truoc;
  } catch { return undefined; }
}

let chiMuc; // id vật → tên các sự kiện nhắc tới nó
export function suKienCho(content, id) {
  if (!chiMuc) {
    chiMuc = new Map();
    for (const d of content.encounters.values())
      for (const x of new Set(JSON.stringify(d).match(/item\.\w+/g) ?? [])) (chiMuc.get(x) ?? chiMuc.set(x, []).get(x)).push(d);
  }
  return [...new Set((chiMuc.get(id) ?? []).filter((d) => !d.ke_hang).map((d) => tenSuKien(content, d)))];
}

export const nguonVat = (tt, ctx, id) => tt.core['world/lookup'].itemSources(ctx, id);

/** Tìm các món `ids` đang bày trên kệ tiệm, trong vùng đã khám phá. */
export async function quetTiem(tt, ctx, ids, tien, dung) {
  const D = tt.core['encounter/director'];
  const M = tt.core['encounter/shop/market'];
  const S = tt.core['world/suong'];
  const tiem = [...ctx.content.encounters.values()].filter((d) => d.ke_hang);
  const cap = [];
  for (const s of ctx.world.slots) {
    if (!S.slotDaMo(ctx, s.id)) continue;
    for (const d of tiem) if (D.matchesPlace(ctx, d, s.id)) cap.push([s.id, d]);
  }
  const ra = [];
  let i = 0;
  await tungPhan(cap, ([slot, d]) => {
    tien?.(++i, cap.length);
    for (const e of M.shelfStock(ctx, d.id, slot))
      if (ids.has(e.itemId)) ra.push({ ...moTaCho(tt, ctx, slot), tiem: tenSuKien(ctx.content, d), id: e.itemId, ten: ctx.content.items.get(e.itemId)?.ten });
  }, dung);
  return ra.sort((a, b) => (a.nam ?? 1e9) - (b.nam ?? 1e9));
}

// ---------- Bình cảnh và tâm chướng ----------
const phaChuong = (o, id) => !!o && typeof o === 'object' && ((o.break_obstacle ?? o.pha_chuong) === id || Object.values(o).some((v) => phaChuong(v, id)));

/** Trạng thái bình cảnh: ải đang đứng, phần đã tích lũy, chướng đang mang, ngộ đang chờ chọn, đan phá chướng trong túi. */
export function binhCanh(tt, ctx) {
  const C = tt.core['character/character'];
  const O = tt.core['progress/obstacle'];
  const { content } = ctx;
  const nv = ctx.run.nhanVat;
  const can = C.binhCanhThreshold(nv);
  const id = C.activeObstacle(nv);
  const def = id && O.obstacleDef(content, id);
  const cho = O.pendingEnlightenment(nv, content);
  return {
    can, co: Math.min(nv.binhCanh ?? 0, can ?? 0),
    cham: C.atBottleneck(nv), aiLon: C.isMajorGate(nv), daPha: C.peakBottleneckCleared(nv),
    chuong: def && { id, ten: def.ten, goiY: def.hint, doi: nv.obstacle.waitYears ?? 0, ngo: def.insights.map((n) => n.ten) },
    // Mỗi cảnh giới chỉ rút chướng một lần: đã rút rồi mà không còn mang thì ải này không còn ngộ
    daRut: (nv.obstacleRealms ?? []).includes(nv.canhGioi),
    choNgo: cho && { ten: cho.obstacle.ten, chon: cho.options.map((o) => `${o.ten}: ${O.enlightenmentText(o.key, o.value)}`) },
    ngo: O.enlightenmentList(nv, content).map((n) => `${n.ten} (${n.obstacle}): ${O.enlightenmentText(n.key, n.value)}`),
    dan: Object.keys(nv.tuiDo).filter((k) => nv.tuiDo[k] > 0).flatMap((k) => {
      const p = (content.items.get(k)?.dung ?? []).find((d) => d.pha_binh_canh)?.pha_binh_canh;
      return p?.canh_gioi === nv.canhGioi ? [{ id: k, ten: content.items.get(k).ten, co: nv.tuiDo[k], phan: p.phan }] : [];
    }),
  };
}

/** Sự kiện hóa giải chướng `id`: đang chờ trên bản đồ, hoặc nơi gần nhất có thể gặp; kèm lựa chọn phá được chướng. */
export function suKienChuong(tt, ctx, id) {
  const D = tt.core['encounter/director'];
  const { content, run } = ctx;
  const nut = Object.values(run.nodes);
  const slots = [...new Set([run.viTri, ...nut.map((n) => n.slot)])];
  const ra = [];
  for (const d of content.encounters.values()) {
    if (!(d.tags?.obstacles ?? d.tags?.chuong)?.includes(id)) continue;
    const chon = (d.choices ?? []).find((c) => phaChuong(c, id));
    const san = nut.filter((n) => n.encounter === d.id);
    const cho = (san.length ? san.map((n) => n.slot) : slots.filter((s) => D.eligible(ctx, d, s)))
      .map((s) => moTaCho(tt, ctx, s)).sort((a, b) => (a.nam ?? 1e9) - (b.nam ?? 1e9))[0];
    if (cho) ra.push({ ...cho, id: d.id, ten: tenSuKien(content, d), san: san.length > 0, chon: chon && tenSuKien(content, { ten: chon.text.replace(/\{lt\.\d+\} /g, '') }) });
  }
  return ra.sort((a, b) => b.san - a.san || !a.chon - !b.chon || (a.nam ?? 1e9) - (b.nam ?? 1e9));
}
