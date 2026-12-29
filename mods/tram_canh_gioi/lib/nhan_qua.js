// Nhân quả: truy tra kẻ thù còn sống, gọi đệ tử đã chết về từ Trường Hà Thời Gian.
// modData: tra { id: { den, slot, noi } }, vong { id: bản ghi đệ tử lúc chết }, goi { id: số lần đã gọi về }.
import * as S from './so.js';

const THU = { tu_thu: 'Tử thù', ke_thu: 'Kẻ thù', phan_boi: 'Kẻ phản bội', hiem_khich: 'Hiềm khích' };
const CHET = { het_tho: 'hết thọ nguyên', tu_nan: 'gặp nạn', dot_pha: 'chết khi đột phá', npc: 'bị người giết' };
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const doc = (run) => run?.modData?.[S.ID] ?? {};

/** Đệ tử đã chết: người còn trong sổ của game, cộng bản ghi của mod cho người game đã dọn. */
export function deTuMat(run) {
  const ra = {};
  for (const [id, n] of Object.entries(doc(run).vong ?? {})) if (!run.npc[id]) ra[id] = n;
  for (const [id, n] of Object.entries(run.npc)) if (!n.song && n.danhPhan === 'de_tu') ra[id] = n;
  return Object.entries(ra).sort((a, b) => (b[1].namMat ?? 0) - (a[1].namMat ?? 0));
}
/** Kẻ thù còn sống mà người chơi đã biết, gồm cả kẻ giết đệ tử. Mối nặng đứng trước. */
export function keThu(run) {
  const giet = new Map();
  for (const [, n] of deTuMat(run)) if (n.killedBy) giet.set(n.killedBy, n.ten);
  const bac = Object.keys(THU);
  const nang = ([id, n]) => (giet.has(id) ? -1 : bac.indexOf(n.danhPhan));
  return Object.entries(run.npc)
    .filter(([id, n]) => n.song && !n.chuaGap && (THU[n.danhPhan] || giet.has(id)))
    .map(([id, n]) => ({ id, n, vi: giet.has(id) ? `Đã giết đệ tử ${giet.get(id)} của ngươi` : THU[n.danhPhan], nang: nang([id, n]) }))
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

  // Giữ bản ghi ngay lúc đệ tử chết: game chỉ nhớ một số người chết gần nhất
  C['character/npc'].sauKhiChet.push((ctx, n, id) => {
    if (n.danhPhan !== 'de_tu') return;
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

  mod.addAction('truong_ha', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const nv = run.nhanVat;
    if (nv.canhGioi < S.TRUONG_HA.canh) throw loi(`Phải tới ${CANH_GIOI[S.TRUONG_HA.canh].ten} mới nhìn thấy Trường Hà Thời Gian.`);
    const cu = deTuMat(run).find(([k]) => k === id)?.[1];
    if (!cu) throw loi('Trên sông không thấy bóng người này.');
    const lan = h.data()?.goi?.[id] ?? 0;
    const gia = S.giaTruongHa(nv.canhGioi, cu.canhGioi, CANH_GIOI[nv.canhGioi].thoNguyen, lan);
    const con = C['character/character'].thoNguyenToiDa(nv) - nv.tuoi;
    if (con <= gia.tho) throw loi(`Phải trả ${so(gia.tho)} năm thọ nguyên, ngươi chỉ còn ${so(Math.max(0, con))}.`);
    tra(ctx, gia.tien);
    C['character/character'].loseLifespan(nv, gia.tho);

    const n = JSON.parse(JSON.stringify(cu));
    const tho = C['character/npc_items'].npcLifespan(n);
    const tuoi = Math.max(0, Math.min((n.namMat ?? run.nam) - n.namSinh, tho * S.TRUONG_HA.tuoi)); // vớt lên từ quãng còn trẻ, quá nửa thọ thì về nửa thọ
    n.namSinh = Math.floor(run.nam - tuoi);
    // chức cũ đã có người thay; các mốc của lần chết và việc dở dang thì bỏ
    for (const k of ['namMat', 'biGiet', 'deathCause', 'killedBy', 'tat', 'seat', 'factionRank', 'lifeEvent', 'lastDays', 'guardWait', 'injuredUntil', 'expeditionUntil', 'modJob', 'homePinned']) delete n[k];
    if (n.annals) n.annals = n.annals.filter((x) => x.kind !== 'chet');
    Object.assign(n, { song: true, danhPhan: 'de_tu', master: 'player', chuaGap: false, namCapNhat: run.nam, namGapCuoi: run.nam, namDanhPhan: run.nam, haoCam: Math.min(100, Math.max(n.haoCam, 60) + 20) });
    n.trip = { to: run.viTri, until: run.nam + 2, kind: 'tham', from: n.home ?? n.que };
    run.npc[id] = n;
    const vong = { ...h.data()?.vong };
    delete vong[id];
    h.setData({ ...h.data(), vong, goi: { ...h.data()?.goi, [id]: lan + 1 } });
    chay([{ log: `Ngươi lội xuống Trường Hà Thời Gian, nước ngang ngực thì chạm phải một bàn tay. ${n.ten} ho ra một ngụm nước, hỏi sư phụ sao tóc bạc thêm. Thọ nguyên −${so(gia.tho)} năm.` }], ctx);
    return 'khong_tick';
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
    const ds = deTuMat(run);
    el.append(kit.text({ text: 'Người đã chết vẫn trôi đâu đó trên sông. Trả bằng thọ nguyên và linh thạch thì kéo lên được một người, cảnh giới còn nguyên. Gọi cùng một người lần nữa thì thọ nguyên phải trả gấp đôi.', variant: 'muted', block: true }));
    if (!du) el.append(kit.text({ text: `Cần tới ${CANH_GIOI[S.TRUONG_HA.canh].ten}.`, variant: 'hint', block: true }));
    if (!ds.length) el.append(kit.empty('Chưa có đệ tử nào của ngươi nằm lại trên sông.'));
    const con = tt.core['character/character'].thoNguyenToiDa(nv) - nv.tuoi;
    for (const [id, n] of ds) {
      const gia = S.giaTruongHa(nv.canhGioi, n.canhGioi, CANH_GIOI[nv.canhGioi].thoNguyen, doc(run).goi?.[id] ?? 0);
      const vi = CHET[n.deathCause] ?? 'không rõ vì sao';
      el.append(kit.card({
        title: n.ten, subtitle: canh(n), text: `Mất năm ${so(n.namMat ?? 0)}, ${vi}.`,
        mount: (o) => o.append(kit.row({ label: 'Phải trả', value: `${so(gia.tho)} năm thọ, ${so(gia.tien)} linh thạch` })),
        buttons: [{ text: con <= gia.tho ? 'Không đủ thọ nguyên' : nv.linhThach < gia.tien ? 'Không đủ linh thạch' : 'Gọi về', kind: 'primary', disabled: !du || !!(run.tran || run.active) || con <= gia.tho || nv.linhThach < gia.tien, onClick: () => lam('truong_ha', { id }) }],
      }));
    }
  });
}
