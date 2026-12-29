// Tặng quà cho người nhà và người trong tộc: gửi được từ xa, một năm tặng bao nhiêu lần cũng được.
// Hảo cảm vẫn theo luật game: chỉ món đầu trong năm của mỗi người được tính; món sau chỉ có công dụng.
const VAI = { father: 'Cha', mother: 'Mẹ', elder_sibling: 'Anh chị', younger_sibling: 'Em', con: 'Con', chau: 'Cháu', dao_lu: 'Đạo lữ', concubine: 'Thiếp', mentor: 'Người nuôi dạy', su_phu: 'Sư phụ', de_tu: 'Đồ đệ' };
const thu = (f, m) => { try { return f(); } catch { return m; } };

/** Người nhận còn sống, người nhà đứng trước: [{ id, n, vai }]. */
export function nguoiNhan(tt, ctx) {
  const C = tt.core;
  const { run } = ctx;
  const K = C['character/family_kin'];
  const ids = new Set([...K.birthKinIds(run, true), ...K.familyMemberIds(run)]);
  for (const id in run.npc) if (['dao_lu', 'concubine'].includes(run.npc[id].danhPhan)) ids.add(id);
  const nha = new Set(ids);
  const toc = thu(() => C['admin/core'].clanAdmin(ctx), undefined);
  if (toc) for (const m of thu(() => C['world/faction'].factionMembers(ctx, toc.key), [])) if (m.npcId) ids.add(m.npcId);
  return [...ids].filter((id) => run.npc[id]?.song).map((id) => ({ id, n: run.npc[id], vai: VAI[run.npc[id].danhPhan] ?? (nha.has(id) ? 'Người nhà' : 'Người trong tộc') }));
}

export function dangKyTangQua(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const I = C['character/npc_interact'];
  const N = C['character/npc_items'];
  const B = C['character/bag'];

  /** Tặng một người. Trả câu từ chối, hoặc undefined khi đã nhận. */
  const tang = (ctx, { id, n }, itemId, so) => {
    if (!I.giftable(ctx, itemId)) return 'Trong túi không còn món này để tặng.';
    if (n.lastGiftYear !== I.yearOf(ctx)) return I.giveGift(ctx, id, itemId, so);
    const mon = ctx.content.items.get(itemId);
    if (mon.cho_an && C['familiar/npc'].feedNpcFamiliar(ctx, id, itemId)) return undefined;
    if (N.stashBlocked(n, mon)) return `Hành trang của ${C['character/person_name'].personName(n)} đã đầy, lấy lại bớt một món trước đã.`;
    const dung = N.npcItemUse(ctx, id, n, mon);
    const sl = dung.stackable ? Math.max(1, Math.min(so, B.spareInBag(ctx.run.nhanVat, ctx.content, itemId), dung.maxCount ?? Infinity)) : 1;
    B.takeFromBag(ctx, itemId, sl);
    chay(N.npcReceiveItem(ctx, id, mon, sl).lines.map((log) => ({ log })), ctx);
    n.namGapCuoi = ctx.run.nam;
    return undefined;
  };

  mod.addAction('tang_qua', (ctx, { id, itemId, so } = {}) => {
    if (ctx.run.tran || ctx.run.active) throw loi('Đang dở việc khác.');
    const sl = Math.max(1, Math.floor(Number(so)) || 1);
    const ds = nguoiNhan(tt, ctx);
    if (id) {
      const p = ds.find((x) => x.id === id);
      if (!p) throw loi('Không tìm thấy người này trong nhà.');
      const tuChoi = tang(ctx, p, itemId, sl);
      if (tuChoi) throw loi(tuChoi);
      return 'khong_tick';
    }
    // cả nhà: ai năm nay chưa có quà thì nhận trước
    const nay = I.yearOf(ctx);
    ds.sort((a, b) => (a.n.lastGiftYear === nay) - (b.n.lastGiftYear === nay));
    let nhan = 0;
    let cuoi;
    for (const p of ds) { const r = tang(ctx, p, itemId, sl); if (r) cuoi = r; else nhan++; }
    if (!nhan) throw loi(cuoi ?? 'Trong nhà không có ai để tặng.');
    chay([{ log: `Người đưa tin đi một vòng về báo: ${nhan}/${ds.length} người đã nhận quà.` }], ctx);
    return 'khong_tick';
  });
}

export function giaoDienTangQua(tt, mod) {
  let chon; // món và số lượng đang chọn, nhớ qua các lần vẽ lại
  let sl = 1;
  mod.ui.addPanel({ id: 'tang_qua', title: 'Tặng Quà', mount(el) {
    const C = tt.core;
    let cu;
    const ve = (ep) => {
      const { run } = tt.state();
      const moi = run && [run.npc, run.nhanVat.tuiDo, run.active, run.tran, Math.floor(run.nam)];
      if (!ep && cu && moi && moi.every((x, i) => x === cu[i])) return;
      cu = moi;
      el.replaceChildren();
      const { kit } = tt.ui;
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const ctx = tt.game.readCtx();
      const I = C['character/npc_interact'];
      const N = C['character/npc_items'];
      const { items } = tt.content;
      const con = (id) => C['character/bag'].spareInBag(run.nhanVat, tt.content, id); // trừ món đang mặc
      const dangBan = !!(run.tran || run.active);
      el.append(kit.text({ text: 'Người đưa tin mang quà tới tận nơi, không cần gặp mặt. Một năm tặng bao nhiêu lần cũng được, nhưng chỉ món đầu trong năm tăng hảo cảm.', variant: 'muted', block: true }));

      const tui = Object.keys(run.nhanVat.tuiDo).filter((id) => I.giftable(ctx, id)).map((id) => items.get(id))
        .sort((a, b) => (b.loai === 'dan_duoc') - (a.loai === 'dan_duoc') || (b.gia ?? 0) - (a.gia ?? 0));
      const ds = nguoiNhan(tt, ctx);
      if (!ds.length) { el.append(kit.empty('Trong nhà không còn ai để tặng.')); return; }
      if (!tui.length) { el.append(kit.empty('Trong túi không có món nào tặng được.')); return; }
      if (!tui.some((x) => x.id === chon)) chon = undefined;
      el.append(kit.combobox({ value: chon, placeholder: 'Chọn món quà', options: tui.map((x) => ({ value: x.id, label: `${x.ten} ×${con(x.id)}` })), onChange: (v) => { chon = v; sl = 1; ve(true); } }));
      const mon = chon && items.get(chon);
      if (mon) {
        const co = con(chon);
        sl = Math.min(sl, co);
        if (co > 1 && ds.some(({ id, n }) => thu(() => N.npcItemUse(ctx, id, n, mon).stackable, false))) {
          const o = document.createElement('div');
          o.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin:6px 0';
          o.append(kit.text('Mỗi người'), kit.stepper({ value: sl, min: 1, max: co, onChange: (v) => { sl = v; ve(true); } }));
          el.append(o);
        } else sl = 1;
        el.append(kit.actionBar({ buttons: [{ text: dangBan ? 'Đang dở việc khác' : 'Tặng cả nhà', kind: 'primary', disabled: dangBan, onClick: () => tt.game.modAction(mod.id, 'tang_qua', { itemId: chon, so: sl }) }] }));
      }
      const nay = I.yearOf(ctx);
      for (const { id, n, vai } of ds) {
        const roi = n.lastGiftYear === nay;
        const dung = mon && thu(() => N.npcItemUse(ctx, id, n, mon), undefined);
        const day = mon && N.stashBlocked(n, mon);
        el.append(kit.card({
          title: C['character/person_name'].personName(n), subtitle: `${vai}, hảo cảm ${Math.round(n.haoCam)}`,
          ...(mon ? { text: `${roi ? 'Năm nay đã nhận quà' : `Hảo cảm +${I.giftAffinity(ctx, id, n, mon)}`}${dung?.preview ? `; ${dung.preview}` : ''}.` } : {}),
          buttons: mon ? [{ text: dangBan ? 'Đang dở việc khác' : day ? 'Hành trang đã đầy' : `Tặng${dung?.stackable && sl > 1 ? ` ×${sl}` : ''}`, disabled: dangBan || day, onClick: () => tt.game.modAction(mod.id, 'tang_qua', { id, itemId: chon, so: sl }) }] : [],
        }));
      }
    };
    ve();
    return tt.subscribe(() => ve());
  } });
}
