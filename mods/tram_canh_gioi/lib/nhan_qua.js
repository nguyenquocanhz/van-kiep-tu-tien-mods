// Nhân quả: truy tra kẻ thù còn sống; gọi đệ tử và người thân đã chết về từ Trường Hà Thời Gian, hoặc xuống Địa Phủ đòi.
// modData: tra { id: { den, slot, noi } }, vong { id: bản ghi đệ tử lúc chết }, goi { id: số lần đã gọi về },
// linh { id: 'song' | số điện đang giữ }, doi { id, dien } người đang đòi, khe { id: { tinh, han, dien } } khế ước chưa trả.
import * as S from './so.js';
import { KHU, idThuLinh } from './khu.js';

const THU = { tu_thu: 'Tử thù', ke_thu: 'Kẻ thù', phan_boi: 'Kẻ phản bội', hiem_khich: 'Hiềm khích' };
const VAI = { father: ['Cha', 'Mẹ'], mother: ['Mẹ', 'Mẹ'], elder_sibling: ['Anh', 'Chị'], younger_sibling: ['Em trai', 'Em gái'], con: ['Con trai', 'Con gái'], chau: ['Cháu', 'Cháu'], dao_lu: ['Đạo lữ', 'Đạo lữ'], concubine: ['Thị quân', 'Thiếp'], mentor: ['Người nuôi dạy', 'Người nuôi dạy'], su_phu: ['Sư phụ', 'Sư phụ'] };
const DIEN = KHU.find((k) => k.id === 'dia_phu').thuLinh; // [tên, cảnh giới, …]
const EV_DOI = `ev.${S.ID}_doi_nguoi`;
const CHET = { het_tho: 'hết thọ nguyên', tu_nan: 'gặp nạn', dot_pha: 'chết khi đột phá', npc: 'bị người giết' };
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const doc = (run) => run?.modData?.[S.ID] ?? {};

export const vaiCua = (n) => VAI[n.danhPhan]?.[n.gioiTinh === 'nu' ? 1 : 0] ?? 'Người thân';
/** Người thân đã mất: cha mẹ, anh chị em, con cháu, đạo lữ, sư phụ, người nuôi dạy; gồm cả người mất từ trước đầu kiếp (id bắt đầu bằng `to:`, chỉ có tên). */
export function thanMat(run) {
  const ho = new Set([...(run.family?.members ?? []), ...(run.birth?.siblings ?? [])]);
  const la = (id, n) => n.danhPhan !== 'de_tu' && (VAI[n.danhPhan] || ho.has(id));
  const ra = {};
  for (const [id, n] of Object.entries(doc(run).vong ?? {})) if (!run.npc[id] && la(id, n)) ra[id] = n;
  for (const [id, n] of Object.entries(run.npc)) if (!n.song && la(id, n)) ra[id] = n;
  for (const k of ['father', 'mother', 'mentor']) {
    const b = run.birth?.[k];
    if (b?.dead) ra[`to:${k}`] = { ten: b.name, gioiTinh: k === 'mother' ? 'nu' : 'nam', canhGioi: S.CHAN_LINH.canhTo, tieuCanhGioi: 0, danhPhan: k, to: k };
  }
  const bac = Object.keys(VAI);
  return Object.entries(ra).sort((a, b) => bac.indexOf(a[1].danhPhan) - bac.indexOf(b[1].danhPhan) || (b[1].namMat ?? 0) - (a[1].namMat ?? 0));
}

/** Đệ tử đã chết: người còn trong sổ của game, cộng bản ghi của mod cho người game đã dọn. */
export function deTuMat(run) {
  const ra = {};
  for (const [id, n] of Object.entries(doc(run).vong ?? {})) if (!run.npc[id] && n.danhPhan === 'de_tu') ra[id] = n;
  for (const [id, n] of Object.entries(run.npc)) if (!n.song && n.danhPhan === 'de_tu') ra[id] = n;
  return Object.entries(ra).sort((a, b) => (b[1].namMat ?? 0) - (a[1].namMat ?? 0));
}
/** Kẻ thù còn sống mà người chơi đã biết, gồm cả kẻ giết đệ tử. Mối nặng đứng trước. */
export function keThu(run) {
  const giet = new Map();
  for (const [, n] of deTuMat(run)) if (n.killedBy) giet.set(n.killedBy, `đệ tử ${n.ten}`);
  for (const [, n] of thanMat(run)) if (n.killedBy) giet.set(n.killedBy, `${vaiCua(n).toLowerCase()} ${n.ten}`);
  const bac = Object.keys(THU);
  const nang = ([id, n]) => (giet.has(id) ? -1 : bac.indexOf(n.danhPhan));
  return Object.entries(run.npc)
    .filter(([id, n]) => n.song && !n.chuaGap && (THU[n.danhPhan] || giet.has(id)))
    .map(([id, n]) => ({ id, n, vi: giet.has(id) ? `Đã giết ${giet.get(id)} của ngươi` : THU[n.danhPhan], nang: nang([id, n]) }))
    .sort((a, b) => a.nang - b.nang || b.n.canhGioi - a.n.canhGioi);
}

export function dangKyNhanQua(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const { CANH_GIOI } = C['kernel/realms'];
  const oDau = (ctx, n) => { const slot = C['character/npc_place'].npcLocation(ctx, n); return { slot, noi: C['world/place_name'].tenNoi(ctx, ctx.run, slot) }; };
  const ranh = (ctx) => { if (ctx.run.tran || ctx.run.active) throw loi('Đang dở việc khác.'); };
  const tra = (ctx, gia) => {
    if (ctx.run.nhanVat.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }], ctx);
  };

  // Giữ bản ghi ngay lúc đệ tử, người thân chết: game chỉ nhớ một số người chết gần nhất
  C['character/npc'].sauKhiChet.push((ctx, n, id) => {
    if (n.danhPhan !== 'de_tu' && !VAI[n.danhPhan] && !ctx.run.family?.members?.includes(id)) return;
    const d = doc(ctx.run);
    const vong = Object.entries({ ...d.vong, [id]: JSON.parse(JSON.stringify(n)) }).sort((a, b) => (b[1].namMat ?? 0) - (a[1].namMat ?? 0)).slice(0, S.TRUONG_HA.giu);
    (ctx.run.modData ??= {})[S.ID] = { ...d, vong: Object.fromEntries(vong) };
  });

  mod.addAction('truy_tra', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const ke = keThu(run).find((x) => x.id === id);
    if (!ke) throw loi('Người này không còn là kẻ thù, hoặc đã chết.');
    const cu = h.data()?.tra?.[id];
    const conTin = cu && cu.den > run.nam; // tin cũ còn hạn: hỏi lại không mất tiền, không thêm hạn
    if (!conTin) tra(ctx, S.giaTruyTra(ke.n.canhGioi));
    const { slot, noi } = oDau(ctx, ke.n);
    const den = conTin ? cu.den : run.nam + S.TRUY_TRA.nam;
    h.setData({ ...h.data(), tra: { ...h.data()?.tra, [id]: { den, slot, noi } } });
    const nhan = `Truy tra: ${ke.n.ten}`;
    run.lookupMarks = [...(run.lookupMarks ?? []).filter((m) => m.label !== nhan && m.untilYear > run.nam), { slot, label: nhan, untilYear: den }].slice(-10);
    chay([{ log: conTin && cu.slot === slot ? `${ke.n.ten} vẫn ở ${noi}.` : `Người đưa tin về báo: ${ke.n.ten} đang ở ${noi}.` }], ctx);
    return 'khong_tick';
  });

  mod.addAction('ra_tay', (ctx, { id }) => {
    ranh(ctx);
    const { run } = ctx;
    const n = run.npc[id];
    if (!keThu(run).some((x) => x.id === id)) throw loi('Người này không còn là kẻ thù, hoặc đã chết.');
    const { slot, noi } = oDau(ctx, n);
    if (slot !== run.viTri) throw loi(`${n.ten} không còn ở đây, đã sang ${noi}.`);
    if (run.nhanVat.thuongThe >= 3) throw loi('Ngươi bị thương quá nặng, chưa ra tay được.');
    if (n.injuredUntil > run.nam) throw loi(`${n.ten} đang trốn dưỡng thương tới năm ${Math.ceil(n.injuredUntil)}, chưa tìm ra chỗ nấp.`);
    // lệnh của game chỉ nhận khi đã bước vào trong nơi đó
    const cu = run.oNoi;
    run.oNoi = slot;
    const r = C['character/confront'].strikeAt(ctx, { kind: 'npc', id }, 'kill');
    if (cu === undefined) delete run.oNoi; else run.oNoi = cu;
    if (!r.ok) throw loi('Lúc này chưa ra tay được.');
    return 'khong_tick';
  });

  const timMat = (run, id) => {
    const than = thanMat(run).find(([k]) => k === id)?.[1];
    const cu = than ?? deTuMat(run).find(([k]) => k === id)?.[1];
    if (!cu) throw loi('Trên sông không thấy bóng người này.');
    return { cu, than: !!than };
  };
  // người thân có huyết mạch dẫn đường nên Luyện Khí đã tìm được; đệ tử thì phải tự nhìn thấy sông
  const duCanh = (nv, than) => { const c = than ? S.CHAN_LINH.canh : S.TRUONG_HA.canh; if (nv.canhGioi < c) throw loi(`Phải tới ${CANH_GIOI[c].ten} mới tìm được người này.`); };

  /** Cho người đã chết sống lại ngay tại chỗ ngươi đứng, xóa mọi dấu truy tìm. Trả [id, người]. */
  const hoiSinh = (ctx, h, id, cu, them = {}) => {
    const { run } = ctx;
    let n;
    let moi = id;
    if (cu.to) { // game chỉ nhớ tên: dựng người mới rồi trả về đúng chỗ trong thân thế
      moi = h.createNpc({ realm: cu.canhGioi, gender: cu.gioiTinh, place: run.viTri, name: cu.ten });
      n = run.npc[moi];
      delete n.byMod; // người nhà, không phải khách của mod: gỡ mod vẫn còn
      n.namSinh = Math.floor(run.nam - C['character/npc_items'].npcLifespan(n) * S.TRUONG_HA.tuoi);
      run.birth[cu.to] = { id: moi };
    } else {
      n = JSON.parse(JSON.stringify(cu));
      const tho = C['character/npc_items'].npcLifespan(n);
      const tuoi = Math.max(0, Math.min((n.namMat ?? run.nam) - n.namSinh, tho * S.TRUONG_HA.tuoi)); // vớt lên từ quãng còn trẻ, quá nửa thọ thì về nửa thọ
      n.namSinh = Math.floor(run.nam - tuoi);
      // chức cũ đã có người thay; các mốc của lần chết và việc dở dang thì bỏ
      for (const k of ['namMat', 'biGiet', 'deathCause', 'killedBy', 'tat', 'seat', 'factionRank', 'lifeEvent', 'lastDays', 'guardWait', 'injuredUntil', 'expeditionUntil', 'modJob', 'homePinned']) delete n[k];
      if (n.annals) n.annals = n.annals.filter((x) => x.kind !== 'chet');
      if (n.danhPhan === 'de_tu') n.master = 'player';
      // đã bái thầy khác thì thầy cũ về làm bạn, game chỉ cho một sư phụ
      if (n.danhPhan === 'su_phu' && Object.values(run.npc).some((x) => x.song && x.danhPhan === 'su_phu')) n.danhPhan = 'bang_huu';
    }
    Object.assign(n, { song: true, danhPhan: cu.to ?? n.danhPhan, chuaGap: false, namCapNhat: run.nam, namGapCuoi: run.nam, namDanhPhan: run.nam, haoCam: cu.to ? S.CHAN_LINH.haoCam : Math.min(100, Math.max(n.haoCam, 60) + 20) });
    n.trip = { to: run.viTri, until: run.nam + 2, kind: 'tham', from: n.home ?? n.que };
    run.npc[moi] = n;
    const d = h.data() ?? {};
    const vong = { ...d.vong };
    const linh = { ...d.linh };
    const khe = { ...d.khe }; // khế ước cũ của lần sống trước không theo về
    delete khe[id];
    delete vong[id];
    delete linh[id];
    h.setData({ ...d, vong, linh, khe, ...them });
    return [moi, n];
  };

  mod.addAction('truy_linh', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const nv = run.nhanVat;
    const { cu, than } = timMat(run, id);
    duCanh(nv, than);
    if (!than) throw loi('Chân linh người này vẫn ở trên sông, gọi về được ngay.');
    if (h.data()?.linh?.[id] !== undefined) throw loi('Đã truy ra chân linh người này.');
    tra(ctx, S.giaTruyLinh(cu.canhGioi));
    const noi = DIEN.map((x, i) => i).filter((i) => DIEN[i][1] <= nv.canhGioi).slice(-S.CHAN_LINH.dien);
    if (!noi.length) noi.push(0); // chưa đánh nổi điện nào thì vẫn còn đường ký khế ước
    const o = h.random() < S.CHAN_LINH.song ? 'song' : noi[Math.floor(h.random() * noi.length)];
    h.setData({ ...h.data(), linh: { ...h.data()?.linh, [id]: o } });
    const ten = `${vaiCua(cu)} ${cu.ten}`;
    chay([{ log: o === 'song' ? `Ngươi nhỏ máu xuống nước, giọt máu trôi ngược dòng rồi dừng lại. ${ten} vẫn ở trên Trường Hà, kéo về được.` : `Ngươi nhỏ máu xuống nước, giọt máu chìm thẳng xuống đáy. ${ten} đang bị ${DIEN[o][0]} giữ dưới Địa Phủ.` }], ctx);
    return 'khong_tick';
  });

  mod.addAction('truong_ha', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const nv = run.nhanVat;
    const { cu, than } = timMat(run, id);
    duCanh(nv, than);
    const o = h.data()?.linh?.[id];
    if (than && o !== 'song') throw loi(o === undefined ? 'Phải truy ra chân linh trước.' : `Người này đang bị ${DIEN[o][0]} giữ, phải xuống Địa Phủ mà đòi.`);
    const lan = h.data()?.goi?.[id] ?? 0;
    const gia = S.giaTruongHa(nv.canhGioi, cu.canhGioi, CANH_GIOI[nv.canhGioi].thoNguyen, lan);
    const con = C['character/character'].thoNguyenToiDa(nv) - nv.tuoi;
    if (con <= gia.tho) throw loi(`Phải trả ${so(gia.tho)} năm thọ nguyên, ngươi chỉ còn ${so(Math.max(0, con))}.`);
    tra(ctx, gia.tien);
    C['character/character'].loseLifespan(nv, gia.tho);
    const [moi, n] = hoiSinh(ctx, h, id, cu);
    h.setData({ ...h.data(), goi: { ...h.data()?.goi, [moi]: lan + 1 } });
    chay([{ log: `Ngươi lội xuống Trường Hà Thời Gian, nước ngang ngực thì chạm phải một bàn tay. ${n.ten} ho ra một ngụm nước, ${than ? 'nắm chặt tay ngươi mãi không buông' : 'hỏi sư phụ sao tóc bạc thêm'}. Thọ nguyên −${so(gia.tho)} năm.` }], ctx);
    return 'khong_tick';
  });

  // ---- Địa Phủ: đòi người hoặc ký khế ước ----
  mod.addAction('xuong_dia_phu', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const { cu, than } = timMat(run, id);
    duCanh(run.nhanVat, than);
    const dien = h.data()?.linh?.[id];
    if (typeof dien !== 'number') throw loi('Người này không ở dưới Địa Phủ.');
    if (run.nhanVat.thuongThe >= 2) throw loi('Thương thế còn nặng, xuống Địa Phủ lúc này thì ở lại luôn.');
    const khe = S.giaKhe(cu.canhGioi, CANH_GIOI[run.nhanVat.canhGioi].thoNguyen);
    h.setData({ ...h.data(), doi: { id, dien } });
    h.openEncounter(EV_DOI, { dich: idThuLinh('dia_phu', dien), lc_nguoi: `${vaiCua(cu)} ${cu.ten}`, lc_tinh: String(khe.tinh), lc_nam: String(khe.nam) });
  });

  mod.addEffect(`${S.ID}_don_ve`, (cach, ctx, _e, h) => {
    const { run } = ctx;
    const d = h.data()?.doi;
    if (!d) return;
    const { cu } = timMat(run, d.id);
    if (cach === 'danh') {
      const [, n] = hoiSinh(ctx, h, d.id, cu, { doi: undefined });
      chay([{ log: `${DIEN[d.dien][0]} lật Sinh Tử Bộ, gạch một nét rồi phất tay. ${n.ten} theo ngươi bước qua Quỷ Môn Quan, không ngoái lại.` }], ctx);
      return;
    }
    const g = S.giaKhe(cu.canhGioi, CANH_GIOI[run.nhanVat.canhGioi].thoNguyen);
    const [moi, n] = hoiSinh(ctx, h, d.id, cu, { doi: undefined });
    h.setData({ ...h.data(), khe: { ...h.data()?.khe, [moi]: { tinh: g.tinh, han: run.nam + g.nam, dien: d.dien } } });
    chay([{ log: `Ngươi điểm chỉ vào khế ước. ${n.ten} được về trước, ${g.tinh} Linh Tinh phải nộp trong ${g.nam} năm.` }], ctx);
  }, { validate: (v) => (v === 'danh' || v === 'ky' ? undefined : 'cần danh hoặc ky') });

  const xoaKhe = (h, id) => { const khe = { ...h.data()?.khe }; delete khe[id]; h.setData({ ...h.data(), khe }); };
  const nop = (ctx, h, id, k) => {
    chay([{ remove_item: { id: S.ID_LINH_TINH, so: k.tinh } }, { log: `Âm sai nhận ${k.tinh} Linh Tinh, đốt khế ước ngay trước mặt ngươi. ${ctx.run.npc[id]?.ten ?? 'Người ấy'} không còn nợ gì Địa Phủ.` }], ctx);
    xoaKhe(h, id);
  };
  mod.addAction('tra_khe', (ctx, { id }, h) => {
    ranh(ctx);
    const k = h.data()?.khe?.[id];
    if (!k) throw loi('Khế ước này đã xong.');
    if ((ctx.run.nhanVat.tuiDo[S.ID_LINH_TINH] ?? 0) < k.tinh) throw loi(`Cần ${k.tinh} Linh Tinh.`);
    nop(ctx, h, id, k);
    return 'khong_tick';
  });
  // Tới hạn: đủ Linh Tinh thì âm sai tự thu, thiếu thì bắt người về lại điện cũ
  mod.addTickHook((ctx, _nam, h) => {
    const { run } = ctx;
    for (const [id, k] of Object.entries(h.data()?.khe ?? {})) {
      const n = run.npc[id];
      if (!n?.song) { xoaKhe(h, id); continue; }
      if (run.nam < k.han) continue;
      if ((run.nhanVat.tuiDo[S.ID_LINH_TINH] ?? 0) >= k.tinh) { nop(ctx, h, id, k); continue; }
      xoaKhe(h, id);
      C['character/npc'].npcChet(ctx, id, 'tu_nan');
      h.setData({ ...h.data(), linh: { ...h.data()?.linh, [id]: k.dien } });
      chay([{ log: `Khế ước quá hạn mà chưa nộp đủ. Đêm ấy âm sai gõ cửa, dẫn ${n.ten} về lại Địa Phủ.` }], ctx);
    }
  });
}

export function giaoDienNhanQua(tt, mod) {
  const lam = (ten, args) => tt.game.modAction(mod.id, ten, args);
  const { CANH_GIOI, tenCanhGioi } = tt.core['kernel/realms'];
  const canh = (n) => tenCanhGioi?.(n.canhGioi, n.tieuCanhGioi) ?? CANH_GIOI[n.canhGioi].ten;
  const bang = (id, title, noiDung) => mod.ui.addPanel({ id, title, mount(el) {
    const ve = () => {
      el.replaceChildren();
      const run = tt.state().run;
      if (!run) el.append(tt.ui.kit.text('Chưa vào kiếp nào.')); else noiDung(el, run, tt.ui.kit);
    };
    ve();
    return tt.subscribe(ve);
  } });

  bang('truy_tra', 'Truy Tra Kẻ Thù', (el, run, kit) => {
    const ds = keThu(run);
    const ban = !!(run.tran || run.active);
    el.append(kit.text({ text: `Thuê người dò tung tích kẻ thù. Tin dùng được ${S.TRUY_TRA.nam} năm và có dấu trên bản đồ; còn hạn thì hỏi lại không mất tiền. Tới đúng nơi thì ra tay được.`, variant: 'muted', block: true }));
    if (!ds.length) el.append(kit.empty('Chưa có kẻ thù nào còn sống.'));
    for (const { id, n, vi } of ds) {
      const t = doc(run).tra?.[id];
      const con = t && t.den > run.nam;
      const toi = con && t.slot === run.viTri;
      const gia = S.giaTruyTra(n.canhGioi);
      el.append(kit.card({
        title: n.ten, subtitle: con ? canh(n) : vi, variant: con ? 'gold' : 'plain', ...(toi ? { stamp: 'Ở đây' } : {}),
        text: con ? `${vi}. Đang ở ${t.noi}, tin còn ${so(Math.max(1, t.den - run.nam))} năm.` : 'Chưa rõ tung tích.',
        buttons: con ? [
          toi ? { text: 'Ra tay', kind: 'danger', disabled: ban, onClick: () => lam('ra_tay', { id }) } : { text: 'Đuổi tới', disabled: ban, onClick: () => tt.game.travelTo(t.slot) },
          { text: 'Hỏi lại tin', disabled: ban, onClick: () => lam('truy_tra', { id }) },
        ] : [{ text: `Truy tra (${so(gia)})`, disabled: ban || run.nhanVat.linhThach < gia, onClick: () => lam('truy_tra', { id }) }],
      }));
    }
  });

  bang('truong_ha', 'Trường Hà Thời Gian', (el, run, kit) => {
    const nv = run.nhanVat;
    const du = nv.canhGioi >= S.TRUONG_HA.canh;
    const ban = !!(run.tran || run.active);
    // lý do khóa ghi thẳng lên nút
    const vuong = (canhCan, tien = 0) => (nv.canhGioi < canhCan ? `Cần ${CANH_GIOI[canhCan].ten}` : ban ? 'Đang dở việc khác' : nv.linhThach < tien ? 'Không đủ linh thạch' : '');
    const nut = (text, ly, kind, onClick) => ({ text: ly || text, ...(kind ? { kind } : {}), disabled: !!ly, onClick });
    const d = doc(run);
    const than = thanMat(run);
    const deTu = deTuMat(run);
    const con = tt.core['character/character'].thoNguyenToiDa(nv) - nv.tuoi;
    const lucMat = (n) => (n.to ? 'Mất từ trước khi ngươi vào đời' : `Mất năm ${so(n.namMat ?? 0)}, ${CHET[n.deathCause] ?? 'không rõ vì sao'}`);
    el.append(kit.text({ text: 'Người đã chết vẫn trôi đâu đó trên sông. Người thân thì phải nhỏ máu truy chân linh trước: còn trên sông thì trả thọ nguyên mà kéo về, đã xuống Địa Phủ thì tới đòi hoặc ký khế ước. Cảnh giới của họ còn nguyên.', variant: 'muted', block: true }));

    const theGoi = (id, n, phu, canhCan) => {
      const gia = S.giaTruongHa(nv.canhGioi, n.canhGioi, CANH_GIOI[nv.canhGioi].thoNguyen, d.goi?.[id] ?? 0);
      return kit.card({
        title: n.ten, subtitle: phu, text: `${lucMat(n)}. Đang trôi trên Trường Hà.`,
        mount: (o) => o.append(kit.row({ label: 'Phải trả', value: `${so(gia.tho)} năm thọ, ${so(gia.tien)} linh thạch` })),
        buttons: [nut('Kéo về', vuong(canhCan, gia.tien) || (con <= gia.tho ? 'Không đủ thọ nguyên' : ''), 'primary', () => lam('truong_ha', { id }))],
      });
    };

    const khe = Object.entries(d.khe ?? {}).filter(([id]) => run.npc[id]?.song);
    if (khe.length) el.append(kit.section({ title: 'Khế ước với Địa Phủ' }));
    for (const [id, k] of khe) {
      const co = nv.tuiDo[S.ID_LINH_TINH] ?? 0;
      el.append(kit.card({
        title: run.npc[id].ten, subtitle: DIEN[k.dien][0], text: `Còn ${so(Math.max(0, k.han - run.nam))} năm để nộp. Tới hạn mà trong túi không đủ thì âm sai bắt người về.`,
        mount: (o) => o.append(kit.row({ label: 'Linh Tinh', value: `${so(co)}/${so(k.tinh)}` })),
        buttons: [nut('Nộp khế ước', ban ? 'Đang dở việc khác' : co < k.tinh ? 'Chưa đủ Linh Tinh' : '', 'primary', () => lam('tra_khe', { id }))],
      }));
    }

    el.append(kit.section({ title: 'Người thân' }));
    if (!than.length) el.append(kit.empty('Người thân của ngươi chưa ai khuất núi.'));
    for (const [id, n] of than) {
      const o = d.linh?.[id];
      const phu = `${vaiCua(n)}, ${canh(n)}`;
      if (o === 'song') { el.append(theGoi(id, n, phu, S.CHAN_LINH.canh)); continue; }
      const gia = S.giaTruyLinh(n.canhGioi);
      el.append(o === undefined ? kit.card({
        title: n.ten, subtitle: phu, text: `${lucMat(n)}. Chưa rõ chân linh ở đâu.`,
        buttons: [nut(`Truy chân linh (${so(gia)})`, vuong(S.CHAN_LINH.canh, gia), '', () => lam('truy_linh', { id }))],
      }) : kit.card({
        title: n.ten, subtitle: phu, variant: 'gold', text: `${lucMat(n)}. Bị ${DIEN[o][0]} (${CANH_GIOI[DIEN[o][1]].ten}) giữ dưới Địa Phủ.`,
        buttons: [nut('Xuống Địa Phủ đòi', vuong(S.CHAN_LINH.canh) || (nv.thuongThe >= 2 ? 'Thương thế còn nặng' : ''), 'primary', () => lam('xuong_dia_phu', { id }))],
      }));
    }

    el.append(kit.section({ title: 'Đệ tử' }));
    if (!du) el.append(kit.text({ text: `Gọi đệ tử về thì cần tới ${CANH_GIOI[S.TRUONG_HA.canh].ten}.`, variant: 'hint', block: true }));
    if (!deTu.length) el.append(kit.empty('Chưa có đệ tử nào của ngươi nằm lại trên sông.'));
    for (const [id, n] of deTu) el.append(theGoi(id, n, canh(n), S.TRUONG_HA.canh));
    el.append(kit.text({ text: 'Kéo cùng một người từ sông về lần nữa thì thọ nguyên phải trả gấp đôi. Đánh thắng ở Địa Phủ thì không mất gì.', variant: 'hint', block: true }));
  });
}
