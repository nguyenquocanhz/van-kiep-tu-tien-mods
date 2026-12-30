// Luật thiên đạo: thiên vận của thế giới, công đức và nghiệp lực, bia đạo, hải đồ.
// modData của kiếp: cong, nghiep, van { i, tu, den, ke }, bia { châu: 'ha' | 'xong' }, do { châu: năm }, hoa (hải đồ đã mua), phatNam, banNam.
import * as S from './so.js';

export const doc = (run) => run?.modData?.[S.ID] ?? {};
export const so = (x) => Math.round(x).toLocaleString('vi-VN');
export const phan = (x) => `${x > 0 ? '+' : ''}${(Math.round(x * 1000) / 10).toLocaleString('vi-VN')}%`;
export const thienMenh = (run) => (doc(run).cong ?? 0) - (doc(run).nghiep ?? 0);
export const vanNay = (run) => S.VAN[doc(run).van?.i];
export const nganCo = (run) => S.CHAU.filter((c) => doc(run).bia?.[c.id] === 'xong');
export const hopDao = (run) => nganCo(run).length === S.CHAU.length;
export const namNgo = (run) => Math.round(S.BIA.nam * (vanNay(run)?.he.ngo ?? 1) * 10) / 10;

/** Tổng phần cộng của thiên vận, thiên mệnh, đạo ngân cho một chỉ số. */
export const cong = (run, k) => (vanNay(run)?.he[k] ?? 0) + (S.menhCua(thienMenh(run)).he[k] ?? 0) + nganCo(run).reduce((t, c) => t + (c.ngan[1][k] ?? 0), 0) + (hopDao(run) ? S.HOP_DAO[k] ?? 0 : 0);
export const giaHaiDo = (run, c) => Math.round(S.HAI_DO.gia * S.giaCanh(Math.max(run.nhanVat.canhGioi, c.can)));

export function dangKyThienDao(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ghi = (h, moi) => h.setData({ ...h.data(), ...moi });
  const ranh = ({ run }) => { if (run.ketThuc) throw loi('Kiếp này đã hết.'); if (run.active || run.tran || run.realmTrip) throw loi('Đang dở việc khác.'); };
  const tra = (ctx, gia) => { if (ctx.run.nhanVat.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`); };
  const themCong = (run, h, n) => { const them = Math.round(n * (vanNay(run)?.he.cong ?? 1)); ghi(h, { cong: (doc(run).cong ?? 0) + them }); return them; };
  const kiep = () => (tt.phase === 'ready' ? tt.state().run : undefined); // game hỏi chỉ số từ lúc còn đang nạp save

  /** Thưởng tu vi bằng một phần tầng hiện tại, đã tính thiên vận, thiên mệnh và đạo ngân. */
  const thuongTuVi = (ctx, he) => { const nv = ctx.run.nhanVat; C['character/character'].addTuVi(ctx, C['kernel/realms'].tuViCan(nv.canhGioi, nv.tieuCanhGioi) * he * (1 + cong(ctx.run, 'tuVi'))); };

  // ---- Thiên vận ----
  const boc = (h, tru) => {
    const ds = S.VAN.map((v, i) => [i, v.w]).filter(([i]) => i !== tru);
    let x = h.random() * ds.reduce((t, [, w]) => t + w, 0);
    return (ds.find(([, w]) => (x -= w) < 0) ?? ds.at(-1))[0];
  };
  const keoDai = (h) => S.VAN_NAM[0] + Math.floor(h.random() * (S.VAN_NAM[1] - S.VAN_NAM[0] + 1));
  const moVan = (ctx, h, i) => {
    const { run } = ctx;
    ghi(h, { van: { i, tu: run.nam, den: run.nam + keoDai(h), ke: boc(h, i) } });
    chay([{ log: `Thiên vận xoay chuyển: ${S.VAN[i].ten}. ${S.VAN[i].mo}` }], ctx);
  };
  const xoayVan = (ctx, h) => {
    const { run } = ctx;
    if (run.ketThuc) return;
    const v = doc(run).van;
    if (!v || !S.VAN[v.i]) moVan(ctx, h, boc(h));
    else if (run.nam >= v.den) moVan(ctx, h, S.VAN[v.ke] ? v.ke : boc(h, v.i));
  };

  // ---- Thiên phạt và thiên ban ----
  const xetMenh = (ctx, h) => {
    const { run } = ctx;
    const d = doc(run);
    const m = S.menhCua(thienMenh(run));
    const nv = run.nhanVat;
    if (m.phat) {
      if (d.phatNam === undefined) { ghi(h, { phatNam: run.nam }); chay([{ log: 'Mây trên đầu ngươi không chịu tan. Nghiệp lực đã nặng, thiên phạt sắp tới.' }], ctx); return; }
      if (run.nam - d.phatNam < S.PHAT.cach) return;
      const mat = nv.tuVi * S.PHAT.tuVi * m.phat;
      nv.tuVi = Math.max(0, nv.tuVi - mat);
      ghi(h, { phatNam: run.nam, nghiep: Math.max(0, (d.nghiep ?? 0) - S.PHAT.bot) });
      // không đánh thêm khi đã trọng thương: thiên phạt răn người chứ không giết người
      chay([...((nv.thuongThe ?? 0) < 2 ? [{ injury: 1 }] : []), { log: `Thiên phạt giáng xuống, sét đánh tan ${so(mat)} tu vi. Nghiệp lực vơi đi ${S.PHAT.bot}.` }], ctx);
    } else if (m.ban) {
      if (d.banNam === undefined) { ghi(h, { banNam: run.nam }); return; }
      if (run.nam - d.banNam < S.BAN.cach) return;
      const tien = Math.round(S.giaCanh(nv.canhGioi) * 0.5 * m.ban);
      ghi(h, { banNam: run.nam });
      chay([{ linh_thach: tien }, { log: `Trời quang bỗng đổ mưa linh khí ngay chỗ ngươi đứng, mưa tạnh nhặt được ${so(tien)} linh thạch. Thiên đạo còn nhớ việc thiện của ngươi.` }], ctx);
      thuongTuVi(ctx, 0.1 * m.ban);
    } else if (d.phatNam !== undefined || d.banNam !== undefined) ghi(h, { phatNam: undefined, banNam: undefined });
  };
  mod.addTickHook((ctx, _nam, h) => { xoayVan(ctx, h); if (!ctx.run.active && !ctx.run.tran && !ctx.run.ketThuc) xetMenh(ctx, h); });

  mod.addAction('mo_van', (ctx, _a, h) => { if (!doc(ctx.run).van) xoayVan(ctx, h); return 'khong_tick'; });

  mod.addAction('sau_tran', (ctx, { enemies }, h) => {
    const { run } = ctx;
    let c = 0;
    let n = 0;
    for (const id of enemies ?? []) {
      const e = ctx.content.enemies.get(id);
      if (!e) continue;
      const he = e.muc === 'boss' ? S.TRAN.trum : 1;
      if (e.loai === 'yeu_thu') c += S.TRAN.yeu * he;
      else if (e.kieu === 'ma' || (e.tag ?? []).some((t) => t === 'ma_tu' || t === 'ta_tong' || t === 'tac' || t === 'dao_tac' || t.startsWith('de_tu_'))) c += S.TRAN.ma * he;
      else if (e.loai === 'tu_si' && e.kieu !== 'pham') n += S.TRAN.nguoi * he;
    }
    if (c) themCong(run, h, c);
    if (n) ghi(h, { nghiep: (doc(run).nghiep ?? 0) + n });
    return 'khong_tick';
  });

  mod.addAction('bo_thi', (ctx, _a, h) => {
    ranh(ctx);
    const gia = Math.round(S.BO_THI.gia * S.giaCanh(ctx.run.nhanVat.canhGioi));
    tra(ctx, gia);
    const them = themCong(ctx.run, h, S.BO_THI.cong);
    chay([{ linh_thach: -gia }, { log: `Ngươi phát ${so(gia)} linh thạch cho người đói rét quanh vùng, được ${them} công đức.` }, { time: 0.25 }], ctx);
  });
  mod.addAction('hoa_nghiep', (ctx, _a, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    const dung = Math.min(S.HOA_NGHIEP.moi, d.cong ?? 0, Math.ceil((d.nghiep ?? 0) / S.HOA_NGHIEP.nghiep));
    if (dung < 1) throw loi((d.nghiep ?? 0) > 0 ? 'Không còn công đức để hóa nghiệp.' : 'Ngươi không mang nghiệp lực.');
    const bot = Math.min(d.nghiep, dung * S.HOA_NGHIEP.nghiep);
    ghi(h, { cong: d.cong - dung, nghiep: d.nghiep - bot });
    chay([{ log: `Ngươi tụng kinh siêu độ, tiêu ${dung} công đức, nghiệp lực vơi ${bot}.` }, { time: 0.5 }], ctx);
  });
  mod.addAction('van_thien', (ctx, _a, h) => {
    ranh(ctx);
    const d = doc(ctx.run);
    if (!d.van) throw loi('Thiên vận chưa định.');
    if ((d.cong ?? 0) < S.VAN_THIEN.cong) throw loi(`Cần ${S.VAN_THIEN.cong} công đức.`);
    ghi(h, { cong: d.cong - S.VAN_THIEN.cong, van: { ...d.van, biet: true } });
    chay([{ log: `Quẻ thiên cơ hiện: sau ${S.VAN[d.van.i].ten} là ${S.VAN[d.van.ke].ten}, còn chừng ${so(Math.max(0, d.van.den - ctx.run.nam))} năm.` }], ctx);
    return 'khong_tick';
  });
  mod.addAction('cai_van', (ctx, { i }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const d = doc(run);
    if (!S.VAN[i] || i === d.van?.i) throw loi('Thiên vận này không đổi được.');
    if (!hopDao(run)) throw loi('Phải khắc đủ bảy đạo ngân mới cải được thiên vận.');
    if ((d.cong ?? 0) < S.CAI_VAN.cong) throw loi(`Cần ${S.CAI_VAN.cong} công đức.`);
    ghi(h, { cong: d.cong - S.CAI_VAN.cong, nghiep: (d.nghiep ?? 0) + S.CAI_VAN.nghiep });
    chay([{ log: 'Ngươi đưa tay chỉ trời, bảy đạo ngân cùng sáng. Bánh xe thiên vận khựng lại rồi quay sang hướng khác.' }], ctx);
    moVan(ctx, h, i);
    return 'khong_tick';
  });

  // ---- Hải đồ ----
  const chauCua = (id) => { const c = S.CHAU.find((x) => x.id === id); if (!c) throw loi('Không có châu này.'); return c; };
  mod.addAction('mua_hai_do', (ctx, { id }, h) => {
    ranh(ctx);
    const { run } = ctx;
    const c = chauCua(id);
    const d = doc(run);
    if (d.hoa?.includes(id)) throw loi('Đã có hải đồ châu này.');
    const gia = giaHaiDo(run, c);
    tra(ctx, gia);
    ghi(h, { hoa: [...(d.hoa ?? []), id] });
    C['world/fog'].revealFog(run, c.than[0], c.than[1], Math.max(c.than[2], c.than[3]) + S.HAI_DO.vuot, 'item');
    chay([{ linh_thach: -gia }, { log: `Ngươi mua được hải đồ ${c.ten} của một lão thuyền phu. Mây trên vùng biển ấy tan ra trong đầu ngươi.` }], ctx);
    return 'khong_tick';
  });
  mod.addAction('danh_dau', (ctx, { id }) => {
    const { run } = ctx;
    const c = chauCua(id);
    run.lookupMarks = [...(run.lookupMarks ?? []).filter((m) => m.label !== 'Châu mới' && m.untilYear > run.nam), { slot: S.slotBia(c), label: 'Châu mới', untilYear: run.nam + 50 }].slice(-10);
    return 'khong_tick';
  });

  // ---- Bia đạo ----
  const laChau = { validate: (v) => (S.CHAU.some((c) => c.id === v) ? undefined : 'cần mã châu') };
  mod.addCondition(`${S.ID}_bia`, (v, ctx) => {
    const [id, k] = v.split(':');
    const d = doc(ctx.run);
    if (k === 'chua_ha') return !d.bia?.[id];
    if (k === 'ngo_duoc') return d.bia?.[id] === 'ha';
    return ctx.run.nam - (d.do?.[id] ?? -Infinity) >= 3;
  }, { describe: (v) => (v.endsWith('do_duoc') ? 'mỗi 3 năm một lần' : v.endsWith('chua_ha') ? 'kẻ thủ bia còn đó' : 'đã hạ kẻ thủ bia') });
  mod.addEffect(`${S.ID}_ha_thu`, (id, ctx, _e, h) => {
    ghi(h, { bia: { ...doc(ctx.run).bia, [id]: 'ha' } });
    chay([{ log: 'Kẻ thủ bia tan thành khói, chữ trên bia sáng lên từng hàng.' }], ctx);
  }, laChau);
  mod.addEffect(`${S.ID}_tham_ngo`, (id, ctx, _e, h) => {
    const { run } = ctx;
    if (doc(run).bia?.[id] !== 'ha') throw loi('Chưa hạ kẻ thủ bia, hoặc đã tham ngộ xong bia này.');
    const c = chauCua(id);
    const nam = namNgo(run);
    ghi(h, { bia: { ...doc(run).bia, [id]: 'xong' } });
    themCong(run, h, S.BIA.cong);
    thuongTuVi(ctx, S.BIA.tuVi);
    chay([{ log: `Ngươi ngồi trước ${c.bia[0]} ${nam.toLocaleString('vi-VN')} năm, đạo ngân ${c.ngan[0]} khắc vào thần hồn.` },
      ...(hopDao(run) ? [{ log: 'Bảy đạo ngân nối thành một vòng. Từ nay ngươi hợp đạo, có thể đưa tay xoay thiên vận.' }] : []), { time: nam }], ctx);
  }, laChau);
  mod.addEffect(`${S.ID}_do_chau`, (id, ctx, _e, h) => {
    const { run } = ctx;
    ghi(h, { do: { ...doc(run).do, [id]: run.nam } });
    const tien = Math.round(S.giaCanh(run.nhanVat.canhGioi) * (0.1 + 0.2 * h.random()));
    chay([{ linh_thach: tien }, { log: `Ngươi đi khắp ${chauCua(id).ten}, hái được linh thảo, nhặt được ít vật liệu và ${so(tien)} linh thạch.` }, { time: 0.5 }], ctx);
  }, laChau);

  // ---- Tác dụng lên luật chơi ----
  // game báo ở đây tu vi từ bế quan và sự kiện; addTuVi gọi thẳng thì không báo nên không lặp
  C['kernel/effects'].theoDoiTuVi.push((_nguon, n, ctx) => {
    const { run } = ctx;
    if (!(n > 0) || !run?.nhanVat) return;
    const he = cong(run, 'tuVi');
    if (he < 0) run.nhanVat.tuVi = Math.max(0, run.nhanVat.tuVi + n * he);
    else if (he) C['character/character'].addTuVi(ctx, n * he);
  });
  mod.modify('breakthroughChance', ({ value }) => { const run = kiep(); return run && value > 0 ? Math.max(0.01, Math.min(1, value + cong(run, 'dotPha'))) : value; });
  mod.modify('spiritQi', ({ value }) => { const he = vanNay(kiep())?.he.khi ?? 0; return he ? Math.max(0, value + he) : value; });
  mod.modify('dropChance', ({ value }) => Math.min(1, value * (vanNay(kiep())?.he.roi ?? 1)));
  mod.modify('price', ({ side, value }) => (side === 'buy' ? value * (vanNay(kiep())?.he.gia ?? 1) : value));
  mod.modify('damage', ({ value }) => value * (vanNay(kiep())?.he.uy ?? 1));
  mod.modify('playerSheet', ({ value }) => {
    const run = kiep();
    if (!run || !nganCo(run).length) return value;
    const nhan = (k) => { const x = value[k]; const he = cong(run, k); return x === undefined || !he ? {} : { [k]: Number.isInteger(x) ? Math.round(x * (1 + he)) : x * (1 + he) }; };
    const tran = C['balance/combat'].HO_THE_MAX - 0.01;
    return { ...value, ...nhan('maxHp'), ...nhan('spiritMax'), ...nhan('spellPower'), ...nhan('bodyPower'), guard: Math.max(value.guard, Math.min(tran, value.guard + cong(run, 'guard'))) };
  });
}
