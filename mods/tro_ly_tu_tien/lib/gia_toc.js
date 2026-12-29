// Tình trạng người nhà và người trong tộc. Chỉ hiện điều nhân vật biết được (theo cùng luật với bảng Nhân mạch của game).

/** Id người thật trong nhà: cha mẹ, anh chị em, người nuôi dạy, đạo lữ, thiếp, con cháu; rồi người của gia tộc mình đứng đầu. */
function idNguoiNha(tt, run) {
  const K = tt.core['character/family_kin'];
  const ids = new Set([...K.birthKinIds(run, true), ...K.familyMemberIds(run)]);
  for (const id in run.npc) if (['dao_lu', 'concubine'].includes(run.npc[id].danhPhan)) ids.add(id);
  return [...ids].filter((id) => run.npc[id]);
}

const anToan = (f, m) => { try { return f(); } catch { return m; } };

export function nguoiNha(tt, ctx) {
  const c = tt.core;
  const { run } = ctx;
  const F = c['world/faction'];
  const vai = new Map();
  const di = (u) => {
    if (!u) return;
    if (u.person.id) vai.set(u.person.id, u.person.role);
    for (const p of u.partners) { if (p.person.id) vai.set(p.person.id, p.person.role); p.kids.forEach(di); }
    u.kids.forEach(di);
  };
  const cay = c['admin/family_tree'].familyTree(ctx);
  di(cay?.root);
  if (cay?.mentor?.id) vai.set(cay.mentor.id, cay.mentor.role);
  for (const id of idNguoiNha(tt, run)) if (!vai.has(id)) vai.set(id, 'Người nhà');
  const toc = anToan(() => c['admin/core'].clanAdmin(ctx), undefined);
  if (toc) for (const m of anToan(() => F.factionMembers(ctx, toc.key), [])) if (m.npcId && run.npc[m.npcId] && !vai.has(m.npcId)) vai.set(m.npcId, 'Người trong tộc');

  const ra = [];
  for (const [id, v] of vai) {
    const n = run.npc[id];
    if (!n) continue;
    const tin = c['character/nhan_mach_view'].relationInfo(ctx, id, n);
    const ro = n.canhGioi <= run.nhanVat.canhGioi; // cao hơn mình thì game giấu cảnh giới, không suy ra thọ nguyên
    const con = n.song && ro ? c['character/npc_items'].npcLifespan(n) - (run.nam - n.namSinh) : undefined;
    const bien = anToan(() => c['character/npc_annals'].npcAnnalLines(ctx, id, n), []).filter((x) => !x.unknown).slice(-3).reverse();
    ra.push({
      id, vai: v, ten: c['character/person_name'].personName(n), song: n.song, namMat: n.namMat,
      canhGioi: tin.realm, tuoi: tin.age, con, bien, haoCam: Math.round(n.haoCam),
      noi: tin.place, gapCuoi: tin.lastSeen, dau: dauHieu(run, n, con),
    });
  }
  const nang = (x) => x.dau.reduce((s, d) => s + d.nang, 0);
  return ra.sort((a, b) => b.song - a.song || nang(b) - nang(a) || (a.con ?? 1e9) - (b.con ?? 1e9));
}

const lam = (x) => Math.max(1, Math.ceil(x));
function dauHieu(run, n, con) {
  if (!n.song) return [];
  const d = [];
  if (con !== undefined && con <= Math.max(5, (run.nam - n.namSinh + con) * 0.08)) d.push({ nang: 8, mau: 'red', chu: `Sắp hết thọ, còn khoảng ${lam(con)} năm` });
  const g = n.guardWait;
  if (g && !g.done && g.until > run.nam) d.push({ nang: 6, mau: 'gold', chu: `Chờ ngươi hộ pháp đột phá, còn ${lam(g.until - run.nam)} năm` });
  if ((n.injuredUntil ?? 0) > run.nam) d.push({ nang: 5, mau: 'red', chu: `Trọng thương, còn ${lam(n.injuredUntil - run.nam)} năm` });
  if (n.crippled) d.push({ nang: 2, mau: 'red', chu: 'Đan điền đã vỡ' });
  if ((n.expeditionUntil ?? 0) > run.nam) d.push({ nang: 1, mau: 'plain', chu: `Đang thám hiểm bí cảnh, còn ${lam(n.expeditionUntil - run.nam)} năm` });
  return d;
}

/** Báo khi người nhà vừa mất, trọng thương hoặc chờ hộ pháp. Không báo chuyện đã có từ trước khi mở kiếp. */
export function theoDoiNha(tt, mod) {
  let kiep, npc, cu;
  const chup = (run) => new Map(idNguoiNha(tt, run).map((id) => {
    const n = run.npc[id];
    return [id, { song: n.song, thuong: (n.injuredUntil ?? 0) > run.nam, cho: !!n.guardWait && !n.guardWait.done && n.guardWait.until > run.nam }];
  }));
  const xem = ({ run }) => {
    if (!run) { kiep = npc = cu = undefined; return; }
    if (run.npc === npc && run.seed === kiep) return;
    const moi = chup(run);
    const truoc = run.seed === kiep ? cu : undefined;
    kiep = run.seed; npc = run.npc; cu = moi;
    if (!truoc) return;
    const tin = [];
    for (const [id, m] of moi) {
      const t = truoc.get(id);
      if (!t) continue;
      const ten = () => tt.core['character/person_name'].personName(run.npc[id]);
      if (t.song && !m.song) tin.push(`${ten()} đã mất`);
      else if (!t.thuong && m.thuong) tin.push(`${ten()} bị trọng thương`);
      else if (!t.cho && m.cho) tin.push(`${ten()} chờ ngươi về hộ pháp đột phá`);
    }
    if (tin.length) mod.ui.toast(`Tin nhà: ${tin.slice(0, 3).join('; ')}${tin.length > 3 ? ` và ${tin.length - 3} tin khác` : ''}. Xem thẻ Gia tộc.`);
  };
  xem(tt.state());
  tt.subscribe(xem);
}
