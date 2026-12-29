// Luật sản nghiệp. Tiến độ trong modData của kiếp:
// { ten, phu, quy, le, nha: { id: { cap, du, tre, cho } }, nguoi: [{ ma, ten, sao, giao }], kho: { itemId: n }, gui: { itemId: n }, su, tong, soNguoi }
import * as S from './so.js';

const HO = ['Lâm', 'Trần', 'Diệp', 'Tô', 'Hứa', 'Cố', 'Bạch', 'Mạc', 'Tần', 'Ôn'];
const TEN = ['Phúc An', 'Đại Thạch', 'Tiểu Mãn', 'Văn Khê', 'Tứ Nương', 'Trường Sinh', 'Bình Nhi', 'Lão Quý', 'Như Ý', 'Thiết Trụ', 'Hạnh Hoa', 'Cát Tường'];
export const so = (x) => Math.round(x).toLocaleString('vi-VN');
export const doc = (run) => run?.modData?.[S.ID];
export const giaVat = (content, id) => content.items.get(id)?.gia ?? 0;

/** Hàng một sản nghiệp làm ra được ở cảnh giới ứng với cấp của nó. */
export function nguonHang(content, id, cap) {
  const cg = Math.floor((cap - 1) / 2);
  if (S.QUANG[id]) {
    const co = S.QUANG[id].map((x) => content.items.get(`item.${x}`)).filter((x) => x?.gia > 0);
    const vua = co.filter((x) => x.gia <= S.co(cap));
    return (vua.length ? vua : co.slice(0, 1)).slice(-3);
  }
  const loai = { duoc_vien: 'linh_duoc', dan_pho: 'dan_duoc' }[id];
  if (!loai) return [];
  const cam = ['chi_khai_bao', 'rieng_bi_canh', 'di_bao'];
  const ds = [...content.items.values()].filter((x) => x.loai === loai && x.gia > 0 && !x.id.includes('~') && !(x.tag ?? []).some((t) => cam.includes(t)));
  for (let c = cg; c >= 0; c--) {
    const vua = ds.filter((x) => (x.canh_gioi ?? 0) === c && x.gia <= 3 * S.co(cap));
    if (vua.length) return vua;
  }
  return [];
}

/** Giá trị một mẻ của sản nghiệp, tính cả quản sự, sự cố và Dược Viên. */
export function loiMe(d, id) {
  const n = d.nha[id];
  if (!n) return 0;
  const N = S.NHA[id];
  const q = d.nguoi.find((x) => x.giao === id);
  let v = S.co(n.cap) * S.LOI * S.ME * N.loi * (q ? 1 + S.SAO * q.sao[N.nghe] : S.VANG_QUAN_SU);
  if (id === 'dan_pho' && d.nha.duoc_vien) v *= 1 + S.DUOC_VIEN_THEM * Math.min(1, d.nha.duoc_vien.cap / n.cap);
  return n.tre > 0 ? v * S.TRE.he : v;
}

/** Chạy một mẻ trên bản nháp `d`. Trả tiền thu được. */
export function motMe(d, content, random) {
  let thu = 0;
  for (const id of Object.keys(d.nha)) {
    const n = d.nha[id];
    const v = loiMe(d, id);
    if (n.tre > 0) n.tre--;
    const hang = v * S.NHA[id].hang;
    thu += v - hang;
    if (!hang) continue;
    n.du += hang;
    const ds = nguonHang(content, id, n.cap);
    if (!ds.length) { thu += n.du; n.du = 0; continue; }
    // chọn trước món sẽ làm rồi góp đủ giá mới nhập kho, nên món quý cũng có lượt; quá ba món một mẻ thì phần dư ra linh thạch
    const chon = () => { n.cho = ds[Math.floor(random() * ds.length)].id; };
    if (!ds.some((x) => x.id === n.cho)) chon();
    for (let i = 0; i < 3 && giaVat(content, n.cho) <= n.du; i++) {
      n.du -= giaVat(content, n.cho);
      d.kho[n.cho] = (d.kho[n.cho] ?? 0) + 1;
      chon();
    }
    const giu = giaVat(content, n.cho);
    if (n.du > giu) { thu += n.du - giu; n.du = giu; }
  }
  // Hàng người chơi gửi bán ở Đan Dược Phô; món đắt hơn sức một mẻ thì góp dần nhiều mẻ
  if (d.nha.dan_pho && Object.keys(d.gui).length) {
    d.guiDu = (d.guiDu ?? 0) + S.GUI.moiMe * S.co(d.nha.dan_pho.cap);
    for (const id of Object.keys(d.gui)) {
      const gia = giaVat(content, id);
      const ban = gia > 0 ? Math.min(d.gui[id], Math.floor(d.guiDu / gia)) : d.gui[id];
      if (!ban) continue;
      d.guiDu -= ban * gia;
      thu += ban * gia * S.GUI.gia;
      if ((d.gui[id] -= ban) <= 0) delete d.gui[id];
    }
    if (!Object.keys(d.gui).length) d.guiDu = 0;
  }
  if (!d.su && random() < S.SU_CO) {
    const co = Object.keys(d.nha).flatMap((id) => Object.keys(S.SU).filter((k) => S.SU[k].nha.includes(id)).map((k) => ({ k, nha: id })));
    if (co.length) d.su = co[Math.floor(random() * co.length)];
  }
  return thu;
}

export const tiLeGiai = (d) => {
  const q = d.nguoi.find((x) => x.giao === d.su?.nha);
  return q ? Math.min(0.95, S.GIAI.goc + S.GIAI.sao * q.sao[S.NHA[d.su.nha].nghe]) : 0;
};
export const giaGiai = (d) => S.tron(S.GIAI.tien * S.co(d.nha[d.su.nha].cap));
/** Đan trong kho dùng giao đơn lớn: lấy món đắt nhất trước. */
export function danGiao(d, content) {
  const ds = Object.entries(d.kho).filter(([id]) => content.items.get(id)?.loai === 'dan_duoc').sort((a, b) => giaVat(content, b[0]) - giaVat(content, a[0]));
  const lay = [];
  for (const [id, n] of ds) for (let i = 0; i < n && lay.length < S.DON_LON.can; i++) lay.push(id);
  return lay;
}

export function dangKyLuat(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const nhap = (h) => { const d = h.data(); if (!d?.ten) throw loi('Chưa khai tộc.'); return structuredClone(d); };
  /** Chi từ ngân khố trước, thiếu mới lấy túi người chơi. */
  const chi = (ctx, d, gia) => {
    const tui = ctx.run.nhanVat.linhThach;
    if (d.quy + tui < gia) throw loi(`Cần ${so(gia)} linh thạch, ngân khố và túi chỉ có ${so(d.quy + tui)}.`);
    const quy = Math.min(d.quy, gia);
    d.quy -= quy;
    if (gia > quy) chay([{ linh_thach: -(gia - quy) }], ctx);
  };
  const hanh = (ten, lam) => mod.addAction(ten, (ctx, args, h) => {
    if (ctx.run.tran) throw loi('Đang trong trận.');
    lam(ctx, args ?? {}, h);
    return 'khong_tick';
  });
  const cg = (ctx) => ctx.run.nhanVat.canhGioi;

  hanh('khai_toc', (ctx, { ten }, h) => {
    if (h.data()?.ten) throw loi('Đã khai tộc rồi.');
    const t = String(ten ?? '').trim().slice(0, 20);
    if (!t) throw loi('Đặt tên cho gia tộc đã.');
    const d = { ten: t, phu: 1, quy: 0, le: 0, nha: {}, nguoi: [], kho: {}, gui: {}, tong: 0, soNguoi: 0 };
    chi(ctx, d, S.giaKhaiToc(cg(ctx)));
    h.setData(d);
    chay([{ log: `${t} lập phủ, dựng bia đầu ngõ. Bia còn trống, chờ chuyện để khắc.` }], ctx);
  });

  hanh('nang_phu', (ctx, _a, h) => {
    const d = nhap(h);
    const cu = S.phamToc(d.phu);
    chi(ctx, d, S.giaPhu(d.phu));
    d.phu++;
    h.setData(d);
    const moi = S.phamToc(d.phu);
    chay([{ log: `Phủ ${d.ten} mở rộng tới bậc ${d.phu}${moi !== cu ? `, người ngoài bắt đầu gọi là ${moi.toLowerCase()}` : ''}.` }], ctx);
  });

  hanh('mo_nha', (ctx, { id }, h) => {
    const d = nhap(h);
    if (!S.NHA[id]) throw loi('Không có sản nghiệp này.');
    if (d.nha[id]) throw loi('Đã mở rồi.');
    chi(ctx, d, S.giaMo);
    d.nha[id] = { cap: 1, du: 0, tre: 0 };
    h.setData(d);
    chay([{ log: `${d.ten} mở ${S.NHA[id].ten}.` }], ctx);
  });

  hanh('nang_nha', (ctx, { id, het }, h) => {
    const d = nhap(h);
    const n = d.nha[id];
    if (!n) throw loi('Chưa mở sản nghiệp này.');
    const tran = S.tranCap(d.phu, cg(ctx));
    if (n.cap >= tran) throw loi(`Đã tới cấp ${tran}. Mở rộng phủ hoặc lên đại cảnh giới để nâng tiếp.`);
    let tien = 0;
    const co = d.quy + ctx.run.nhanVat.linhThach;
    do {
      const g = S.giaNang(n.cap);
      if (tien && co < tien + g) break;
      tien += g;
      n.cap++;
    } while (het && n.cap < tran);
    chi(ctx, d, tien);
    h.setData(d);
    chay([{ log: `${S.NHA[id].ten} lên cấp ${n.cap}.` }], ctx);
  });

  hanh('thue', (ctx, _a, h) => {
    const d = nhap(h);
    if (d.nguoi.length >= S.soGhe(d.phu)) throw loi('Phủ hết chỗ, mở rộng phủ hoặc cho người cũ nghỉ.');
    chi(ctx, d, S.giaThue(cg(ctx)));
    const r = (n) => Math.floor(h.random() * n);
    const sao = Object.fromEntries(Object.keys(S.NGHE).map((k) => [k, r(4)])); // 0–3 sao, một nghề tủ được thêm 1–2
    const tu = Object.keys(S.NGHE)[r(3)];
    sao[tu] = Math.min(5, sao[tu] + 1 + r(2));
    const q = { ma: ++d.soNguoi, ten: `${HO[r(HO.length)]} ${TEN[r(TEN.length)]}`, sao };
    d.nguoi.push(q);
    h.setData(d);
    chay([{ log: `${q.ten} tới phủ ${d.ten} xin làm quản sự.` }], ctx);
  });
  hanh('giao', (_ctx, { ma, id }, h) => {
    const d = nhap(h);
    const q = d.nguoi.find((x) => x.ma === ma);
    if (!q || (id && !d.nha[id])) throw loi('Không giao được việc này.');
    for (const x of d.nguoi) if (id && x.giao === id) delete x.giao;
    if (id) q.giao = id; else delete q.giao;
    h.setData(d);
  });
  hanh('cho_nghi', (ctx, { ma }, h) => {
    const d = nhap(h);
    const q = d.nguoi.find((x) => x.ma === ma);
    if (!q) throw loi('Không có người này.');
    d.nguoi = d.nguoi.filter((x) => x !== q);
    h.setData(d);
    chay([{ log: `${q.ten} gói áo rời phủ, để lại chùm chìa khóa trên bàn.` }], ctx);
  });

  hanh('rut', (ctx, _a, h) => {
    const d = nhap(h);
    const n = Math.floor(d.quy);
    if (n < 1) throw loi('Ngân khố trống.');
    d.quy -= n;
    h.setData(d);
    chay([{ linh_thach: n }, { log: `Rút ${so(n)} linh thạch từ ngân khố ${d.ten}.` }], ctx);
  });
  hanh('lay_kho', (ctx, { id }, h) => {
    const d = nhap(h);
    const ds = (id ? [id] : Object.keys(d.kho)).filter((x) => d.kho[x] > 0 && ctx.content.items.has(x));
    if (!ds.length) throw loi('Kho không có món này.');
    const nhanVe = ds.map((x) => ({ add_item: { id: x, so: d.kho[x] } }));
    for (const x of ds) delete d.kho[x];
    h.setData(d);
    chay(nhanVe, ctx);
  });
  hanh('ban_kho', (ctx, { id }, h) => {
    const d = nhap(h);
    const ds = (id ? [id] : Object.keys(d.kho)).filter((x) => d.kho[x] > 0);
    if (!ds.length) throw loi('Kho không có món này.');
    let tien = 0;
    for (const x of ds) { tien += giaVat(ctx.content, x) * d.kho[x] * S.BAN_KHO; delete d.kho[x]; }
    d.quy += tien;
    h.setData(d);
    chay([{ log: `Bán hàng trong kho, ngân khố thêm ${so(tien)} linh thạch.` }], ctx);
  });

  hanh('gui_ban', (ctx, { id }, h) => {
    const d = nhap(h);
    if (!d.nha.dan_pho) throw loi('Phải có Đan Dược Phô mới gửi bán được.');
    const n = ctx.run.nhanVat.tuiDo[id] ?? 0;
    const x = ctx.content.items.get(id);
    if (n < 1 || x?.loai !== 'dan_duoc' || !(x.gia > 0)) throw loi('Chỉ gửi bán được đan dược có trong túi.');
    chay([{ remove_item: { id, so: n } }], ctx);
    d.gui[id] = (d.gui[id] ?? 0) + n;
    h.setData(d);
  });
  hanh('lay_gui', (ctx, { id }, h) => {
    const d = nhap(h);
    const n = d.gui[id];
    if (!n) throw loi('Không có món này ở cửa hàng.');
    delete d.gui[id];
    h.setData(d);
    chay([{ add_item: { id, so: n } }], ctx);
  });

  hanh('xu_ly', (ctx, { cach }, h) => {
    const d = nhap(h);
    if (!d.su) throw loi('Trong tộc đang yên.');
    const su = S.SU[d.su.k];
    const n = d.nha[d.su.nha];
    let chu;
    if (su.don) {
      if (cach === 'giao') {
        const lay = danGiao(d, ctx.content);
        if (lay.length < S.DON_LON.can) throw loi(`Kho cần đủ ${S.DON_LON.can} viên đan.`);
        let tien = 0;
        for (const x of lay) { tien += giaVat(ctx.content, x) * S.DON_LON.gia; if (--d.kho[x] <= 0) delete d.kho[x]; }
        d.quy += tien;
        chu = `Giao đủ đan, ngân khố thêm ${so(tien)} linh thạch.`;
      } else chu = 'Từ chối đơn, quản gia nọ sang tiệm đối diện.';
    } else if (cach === 'tien') {
      chi(ctx, d, giaGiai(d));
      chu = su.xong;
    } else {
      const p = tiLeGiai(d);
      if (cach === 'nguoi' && !p) throw loi('Nơi này chưa có quản sự.');
      if (cach === 'nguoi' && h.random() < p) chu = su.xong;
      else { n.tre = S.TRE.me; chu = `${S.NHA[d.su.nha].ten} làm ăn sa sút một thời gian.`; }
    }
    delete d.su;
    h.setData(d);
    chay([{ log: `${su.ten}: ${chu}` }], ctx);
  });

  mod.addTickHook((ctx, nam, h) => {
    const cu = h.data();
    if (!cu?.ten || !(nam > 0) || !Object.keys(cu.nha).length) return;
    const d = structuredClone(cu);
    d.le += nam / C['kernel/realms'].CANH_GIOI[cg(ctx)].thoNguyen;
    const n = Math.min(200, Math.floor(d.le / S.ME + 1e-9));
    if (n) {
      d.le = Math.max(0, d.le - n * S.ME);
      let thu = 0;
      for (let i = 0; i < n; i++) thu += motMe(d, ctx.content, () => h.random());
      d.quy += thu;
      d.tong += thu;
      if (d.su && !cu.su) chay([{ log: `Người nhà báo tin: ${S.SU[d.su.k].ten.toLowerCase()} ở ${S.NHA[d.su.nha].ten}. Xem trong nút Mod → Gia Tộc.` }], ctx);
    }
    h.setData(d);
  });
}
