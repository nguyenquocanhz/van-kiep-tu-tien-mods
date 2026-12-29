// Các thẻ của bảng Trợ Lý. Mỗi thẻ là hàm (el, tt, mod): tự vẽ, có nút Làm mới, không tự chạy nền.
import * as KM from './kinh_mach.js';
import * as DL from './du_lieu.js';
import * as DT from './da_thong.js';
import * as GT from './gia_toc.js';

const pt = (x) => `${Math.round(x * 1000) / 10}%`.replace('.', ',');
const so = (x, le = 1) => (Math.round(x * 10 ** le) / 10 ** le).toLocaleString('vi-VN');
const nam = (x) => (x == null ? 'không rõ đường' : x <= 0 ? 'ngay tại đây' : x < 1 ? `${Math.max(1, Math.round(x * 12))} tháng đường` : `${so(x)} năm đường`);
const mauTiLe = (p) => (p >= 0.7 ? 'green' : p >= 0.4 ? 'gold' : 'red');
const LUA = { on: 'Ổn', thuong: 'Thường', lieu: 'Liều' };
const NGUON = { pho_bien: 'phổ biến', tong_mon: 'tông môn', co: 'cổ phương', sinh_ra: 'tự ngộ' };

export function hop(...con) {
  const d = document.createElement('div');
  d.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 0';
  d.append(...con.filter((x) => x != null && x !== false));
  return d;
}
const khoi = () => document.createElement('div');

/** Khung chung: nút Làm mới, báo lỗi gọn, bỏ kết quả của lượt vẽ cũ. */
function khung(el, tt, ve) {
  const kit = tt.ui.kit;
  const than = khoi();
  let luot = 0;
  const chay = async () => {
    const toi = ++luot;
    const cu = () => toi !== luot;
    than.replaceChildren();
    if (!tt.state().run) { than.append(kit.empty('Vào một kiếp rồi mới dùng được.')); return; }
    try { await ve(than, cu, chay); } catch (e) {
      if (cu()) return;
      console.error('[tro_ly_tu_tien]', e);
      than.append(kit.text({ text: `Không tính được: ${e.message}`, tone: 'red', block: true }));
    }
  };
  el.append(hop(kit.button({ text: 'Làm mới', kind: 'flat', size: 'sm', onClick: chay })), than);
  chay();
  return () => { luot++; };
}

function nutDi(tt, mod, cho) {
  if (!cho.slot || cho.slot === tt.state().run?.viTri) return null;
  return tt.ui.kit.button({ text: 'Đi tới', kind: 'flat', size: 'xs', onClick: async () => {
    const chan = tt.game.travelBlockReason(cho.slot);
    if (chan) return mod.ui.toast(chan);
    if (await mod.ui.confirm({ title: 'Lên đường', text: `Đi tới ${cho.noi ?? cho.name}: ${nam(cho.nam ?? tt.game.travelYears(cho.slot))}.`, ok: 'Đi' })) tt.game.enterNode(cho.slot);
  } });
}

// ---------- Kinh mạch ----------
const dongSuc = (kit, d) => hop(
  kit.badge({ text: `Phản phệ ${d.nghich}`, tone: d.nghich ? 'red' : 'green', variant: 'soft' }),
  kit.badge({ text: `Thông mạch ${d.thong}/${d.tong}`, tone: d.thong === d.tong ? 'green' : 'gold', variant: 'soft' }),
  kit.text({ text: `Sát thương ~${so(d.dame, 0)} mỗi lượt · Khí huyết ${so(d.mau, 0)} · Hộ thể ${pt(d.hoThe)} · Tốc độ tu luyện ${so(d.tocDo, 2)}`, variant: 'muted' }),
);

export function theKinhMach(el, tt, mod, tuXep) {
  const kit = tt.ui.kit;
  return khung(el, tt, async (than, cu, veLai) => {
    const { run } = tt.state();
    const nv = run.nhanVat;
    const content = tt.content;
    const goc = nv.kinhMach.manh;
    const d0 = KM.danhGia(tt, nv, content, goc);
    const dong = (d) => dongSuc(kit, d);
    const tenMon = (l) => l.map((id) => content.items.get(id)?.ten ?? id).join(', ');
    than.append(kit.section({ title: 'Đang dùng' }), dong(d0));
    const ten = (i) => d0.kq.manh[i]?.item.ten ?? '?';
    for (const [a, b] of d0.kq.discordPairs) than.append(kit.text({ text: `• ${ten(a)} khắc ${ten(b)} (kề nhau)`, tone: 'red', block: true }));
    d0.kq.manh.forEach((m, i) => m?.thong && m.discord.forEach((c) => than.append(kit.text({ text: `• ${ten(i)}: ${c === 'cell' ? 'quá nửa món nằm trên ô khắc nó' : 'hai hệ trong món khắc nhau'}`, tone: 'red', block: true }))));
    if (tuXep.coHoanTac()) than.append(hop(kit.button({ text: 'Hoàn tác lần xếp gần nhất', kind: 'flat', size: 'sm', onClick: () => { tuXep.hoanTac(); veLai(); } })));

    const apDung = (kq, { bo = [], them = [] } = {}) => {
      tt.game.modAction(mod.id, 'xep', { manh: kq.manh, bo, them });
      tuXep.nho(goc);
      veLai();
    };
    const cho = kit.text({ text: 'Đang thử các cách xếp…', variant: 'hint', block: true });

    // Gắn công pháp từ túi
    than.append(kit.section({ title: 'Gắn từ túi' }));
    const tui = KM.monTrongTui(tt, nv, content);
    if (!tui.length) than.append(kit.text({ text: 'Trong túi không có công pháp hay pháp khí nào gắn được ở cảnh giới này.', variant: 'muted', block: true }));
    else {
      const kho = tui.map((x) => x.id);
      const tim = kit.text({ text: 'Đang tìm cách gắn đánh đau và trâu nhất, khoảng 20 giây…', variant: 'hint', block: true });
      than.append(tim);
      const gan = await KM.timCach(tt, nv, content, goc, kho, { ms: 7000, dung: cu });
      if (cu()) return;
      const doi = await KM.timCach(tt, nv, content, gan.manh, [...kho, ...goc.map((m) => m.item)], { giuCu: false, ms: 12000, dung: cu });
      if (cu()) return;
      tim.remove();
      if (gan.them.length) than.append(dong(gan.d),
        kit.text({ text: `Gắn thêm ${gan.them.length} món, giữ mọi món cũ: ${tenMon(gan.them)}`, block: true }),
        hop(kit.button({ text: 'Gắn giúp', kind: 'primary', size: 'sm', onClick: () => apDung(gan, gan) })));
      else than.append(kit.text({ text: `Có ${tui.length} món trong túi nhưng gắn thêm không làm mạnh hơn, hoặc không còn chỗ. Mở thêm ô ở thẻ Đả thông.`, variant: 'muted', block: true }));
      const co = new Set(goc.map((m) => m.item));
      const sau = new Set(doi.manh.map((m) => m.item));
      const doiMon = { bo: [...co].filter((id) => !sau.has(id)), them: [...sau].filter((id) => !co.has(id)) };
      if (doiMon.bo.length && doi.d.suc > gan.d.suc * 1.02) than.append(kit.section({ title: 'Mạnh hơn nữa nếu tháo bớt món cũ' }), dong(doi.d),
        kit.text({ text: `Tháo về túi: ${tenMon(doiMon.bo)}`, block: true }),
        ...(doiMon.them.length ? [kit.text({ text: `Gắn vào: ${tenMon(doiMon.them)}`, block: true })] : []),
        hop(kit.button({ text: 'Đổi và gắn', kind: 'flat', size: 'sm', onClick: () => apDung(doi, doiMon) })));
      than.append(kit.text({ text: 'Số trên tính khi đã lĩnh ngộ xong. Món gắn lần đầu chỉ có một nửa hiệu lực, tăng dần khi nằm trên kinh mạch.', variant: 'hint', block: true }));
    }
    if (!goc.length) return;

    than.append(cho);
    const moi = await KM.toiUu(tt, nv, content, goc, 2500, cu);
    if (cu()) return;
    const bot = moi.d.nghich > 0 ? await KM.boBotMon(tt, nv, content, moi, 1200, cu) : undefined;
    if (cu()) return;
    cho.remove();

    than.append(kit.section({ title: 'Xếp lại, giữ mọi món' }));
    const hon = moi.d.nghich < d0.nghich || moi.d.thong > d0.thong || moi.d.suc > d0.suc * 1.005;
    if (hon) than.append(dong(moi.d), hop(kit.button({ text: 'Áp dụng', kind: 'primary', size: 'sm', onClick: () => apDung(moi) })));
    else than.append(kit.text({ text: 'Cách xếp hiện tại đã tốt nhất trong các cách đã thử.', variant: 'muted', block: true }));
    if (bot?.bo.length) {
      than.append(kit.section({ title: 'Bỏ bớt món xung khắc' }), dong(bot.d),
        kit.text({ text: `Tháo về túi: ${bot.bo.map((id) => content.items.get(id)?.ten ?? id).join(', ')}`, block: true }),
        hop(kit.button({ text: 'Tháo và áp dụng', kind: 'flat', size: 'sm', onClick: () => apDung(bot, { bo: bot.bo }) })));
    }
  });
}

// ---------- Bộ đồ ----------
export function theBoDo(el, tt, mod, tuXep) {
  const kit = tt.ui.kit;
  return khung(el, tt, async (than, cu, veLai) => {
    const nv = tt.state().run.nhanVat;
    const content = tt.content;
    const goc = nv.kinhMach.manh;
    const ds = KM.boHopCan(tt, nv, content);
    const d0 = KM.danhGia(tt, nv, content, goc);
    than.append(kit.section({ title: 'Đang dùng' }), dongSuc(kit, d0), kit.section({ title: `Bộ hợp linh căn (${ds.length})` }));
    if (!ds.length) { than.append(kit.empty('Chưa có bộ nào hợp linh căn mà cảnh giới này gắn được.')); return; }
    const kq = new Map();
    const list = khoi();
    const c = tt.game.readCtx();
    const ve = () => list.replaceChildren(...[...ds].sort((a, b) => a.rieng - b.rieng || (kq.get(b.id)?.d.suc ?? 0) - (kq.get(a.id)?.d.suc ?? 0)).flatMap((b) => {
      const x = kq.get(b.id);
      const thieu = b.mon.filter((m) => !m.co);
      const du = x && b.mon.every((m) => x.manh.some((p) => p.item === m.id));
      const nguon = khoi();
      return [
        kit.text({ text: b.ten, variant: 'heading', block: true }),
        hop(b.rieng && kit.badge({ text: 'Đồ riêng của tông môn', tone: 'gold', variant: 'soft' }), ...b.mon.map((m) => kit.badge({ text: m.ten, tone: m.co ? 'green' : undefined, variant: 'soft' }))),
        ...(x ? [du ? dongSuc(kit, x.d) : kit.text({ text: 'Kinh mạch chưa đủ chỗ cho cả bộ.', variant: 'muted', block: true })] : []),
        hop(
          thieu.length ? kit.button({ text: `Tìm ${thieu.length} món còn thiếu`, kind: 'flat', size: 'xs', onClick: () => {
            nguon.replaceChildren(...thieu.flatMap((m) => [kit.text({ text: m.ten, bold: true }), ...DL.nguonVat(tt, c, m.id).map((l) => hop(kit.text(l.text), l.place && nutDi(tt, mod, l.place)))]));
          } }) : du && kit.button({ text: 'Gắn bộ này', kind: 'primary', size: 'xs', onClick: async () => {
            const ten = (l) => l.map((id) => content.items.get(id)?.ten ?? id).join(', ') || 'không có';
            if (!await mod.ui.confirm({ title: b.ten, text: `Gắn vào: ${ten(x.them)}. Tháo về túi: ${ten(x.bo)}.`, ok: 'Gắn' })) return;
            tt.game.modAction(mod.id, 'xep', { manh: x.manh, bo: x.bo, them: x.them });
            tuXep.nho(goc);
            veLai();
          } }),
        ), nguon,
      ];
    }));
    const tinh = kit.button({ text: `So sánh các bộ (khoảng ${ds.length * 4} giây)`, kind: 'primary', size: 'sm', onClick: async () => {
      tinh.disabled = true;
      const tui = KM.monTrongTui(tt, nv, content).map((x) => x.id);
      for (const b of ds) {
        const ids = b.mon.map((m) => m.id);
        // Thử như thể đã có đủ bộ, trên bản sao
        const thu = { ...nv, tuiDo: { ...nv.tuiDo, ...Object.fromEntries(ids.map((id) => [id, Math.max(1, nv.tuiDo[id] ?? 0)])) } };
        const x = await KM.timCach(tt, thu, content, goc, [...tui, ...ids], { giuCu: false, uuTien: ids, ms: 4000, dung: cu });
        if (cu()) return;
        kq.set(b.id, x);
        ve();
      }
      tinh.remove();
    } });
    than.append(hop(tinh), kit.text({ text: 'Tính như thể đã có đủ bộ và lĩnh ngộ xong, gắn chung với món đang có. Chưa tính khống chế, hồi máu và chảy máu.', variant: 'hint', block: true }), list);
    ve();
  });
}

// ---------- Cơ duyên ----------
export function theCoDuyen(el, tt, mod) {
  const kit = tt.ui.kit;
  return khung(el, tt, async (than, cu) => {
    const ctx = tt.game.readCtx();
    const ds = DL.coDuyenTrenBanDo(tt, ctx);
    const tot = ds.filter((x) => x.loai);
    const veDong = (x) => hop(
      x.loai && kit.badge({ text: x.loai === 'co_duyen' ? 'Cơ duyên' : 'Kỳ văn', tone: 'gold', variant: 'soft' }),
      kit.text({ text: x.ten, bold: true }),
      kit.text({ text: [x.noi, nam(x.nam), x.hiem?.ten, x.con != null && `còn ${so(Math.max(0, x.con))} năm`].filter(Boolean).join(' · '), variant: 'muted' }),
      x.con != null && x.nam != null && x.nam > x.con && kit.badge({ text: 'Không kịp', tone: 'red', variant: 'soft' }),
      nutDi(tt, mod, x),
    );
    than.append(kit.section({ title: `Đang chờ trên bản đồ (${tot.length})` }));
    if (tot.length) than.append(...tot.map(veDong));
    else than.append(kit.text({ text: 'Quanh đây chưa có cơ duyên nào chờ sẵn.', variant: 'muted', block: true }));
    const khac = ds.filter((x) => !x.loai);
    if (khac.length) than.append(kit.collapse({ title: 'Chuyện khác trên bản đồ', summary: `${khac.length}`, open: false, mount: (b) => { b.append(...khac.map(veDong)); } }));

    than.append(kit.section({ title: 'Nơi dễ gặp cơ duyên' }));
    const cho = kit.text({ text: 'Đang tính…', variant: 'hint', block: true });
    than.append(cho);
    const noi = await DL.noiDeGap(tt, ctx, cu);
    if (cu()) return;
    cho.replaceWith(kit.text({ text: 'Ước tính theo kho sự kiện của từng nơi lúc này, tới nơi chưa chắc gặp.', variant: 'hint', block: true }));
    for (const x of noi.slice(0, 10)) than.append(hop(
      kit.badge({ text: pt(x.tiLe), tone: mauTiLe(x.tiLe), variant: 'soft' }), kit.text({ text: x.noi, bold: true }),
      kit.text({ text: [nam(x.nam), x.hiem?.ten, `ví dụ: ${x.vi.join(', ')}`].filter(Boolean).join(' · '), variant: 'muted' }), nutDi(tt, mod, x)));
    if (!noi.length) than.append(kit.text({ text: 'Không có nơi nào.', variant: 'muted', block: true }));
  });
}

// ---------- Gia phả ----------
export function theGiaPha(el, tt) {
  const kit = tt.ui.kit;
  return khung(el, tt, (than) => {
    const cay = tt.core['admin/family_tree'].familyTree(tt.game.readCtx());
    if (!cay) { than.append(kit.empty('Kiếp này không có ghi chép huyết thống.')); return; }
    than.append(kit.section({ title: cay.name }), kit.text({ text: `${cay.total} người · còn sống ${cay.alive} · tu sĩ ${cay.cultivators}`, variant: 'muted', block: true }));
    const nguoi = (p, them) => {
      const d = hop(
        kit.badge({ text: p.me ? 'Ngươi' : p.role, tone: p.me ? 'red' : 'plain', variant: p.me ? 'soft' : 'outline' }),
        kit.text({ text: p.name, bold: true }),
        kit.text({ text: [p.gender === 'nu' ? 'nữ' : 'nam', p.realm, p.years, p.note, them].filter(Boolean).join(' · '), variant: 'muted' }),
        p.mark && kit.badge({ text: p.mark.text, tone: 'gold', variant: 'soft' }),
        p.dead && kit.badge({ text: 'Đã mất', variant: 'soft' }),
      );
      if (p.dead) d.style.opacity = '0.65';
      return d;
    };
    const nhanh = (u) => {
      const d = khoi();
      d.append(nguoi(u.person, u.adopted ? 'con nuôi' : u.mentor ? 'nuôi dạy' : ''));
      const con = khoi();
      con.style.cssText = 'margin-left:10px;padding-left:12px;border-left:1px solid var(--vien-hud)';
      for (const b of u.partners) con.append(nguoi(b.person), ...b.kids.map(nhanh));
      con.append(...u.kids.map(nhanh));
      if (con.childNodes.length) d.append(con);
      return d;
    };
    than.append(nhanh(cay.root));
    if (cay.mentor) than.append(kit.section({ title: 'Người nuôi dạy' }), nguoi(cay.mentor));
  });
}

// ---------- Tỉ lệ ----------
export function theTiLe(el, tt) {
  const kit = tt.ui.kit;
  return khung(el, tt, (than) => {
    const content = tt.content;
    const ten = (id) => content.items.get(id)?.ten ?? id;
    than.append(kit.section({ title: 'Đột phá' }));
    const dp = DL.duDoanDotPha((lc) => tt.game.chuanBiDotPha(lc));
    if (!dp) than.append(kit.text({ text: 'Chưa có cảnh giới kế tiếp để đột phá.', variant: 'muted', block: true }));
    else {
      if (dp.goc.chan) than.append(kit.text({ text: `Chưa đột phá được: ${dp.goc.chan}. Số dưới đây là tỉ lệ nếu làm ngay.`, tone: 'gold', block: true }));
      for (const c of dp.cach) than.append(hop(
        kit.badge({ text: pt(c.cb.tiLe), tone: mauTiLe(c.cb.tiLe), variant: 'soft' }),
        kit.text({ text: [c.dan.length ? c.dan.map(ten).join(' + ') : 'Không dùng đan', c.thieuDot ? `đốt ${so(c.matNam)} năm thọ nguyên` : ''].filter(Boolean).join(', ') }),
        c.cb.tiLeBiQuay != null && kit.text({ text: `nếu bị quấy còn ${pt(c.cb.tiLeBiQuay)}`, variant: 'muted' })));
      than.append(kit.collapse({ title: 'Các nguồn cộng, trừ', summary: `${dp.tot.cb.nguon.length} nguồn`, open: false, mount: (b) => {
        for (const n of dp.tot.cb.nguon) b.append(kit.row({ label: n.ten, value: `${n.gt > 0 ? '+' : '−'}${pt(Math.abs(n.gt))}` }));
      } }));
      if (dp.goc.tamMa) than.append(kit.text({ text: `Phải qua trận tâm ma (${dp.goc.tamMa.ten}) trước khi tính tỉ lệ trên.`, variant: 'muted', block: true }));
    }

    than.append(kit.section({ title: 'Sự kiện đang mở' }));
    const n = tt.state().run.active ? (tt.game.encounterView()?.choices ?? []) : [];
    const xem = n.map((c) => tt.game.previewChoice(c.index)).filter((x) => x?.check);
    if (!xem.length) than.append(kit.text({ text: 'Không có lựa chọn nào cần thử vận.', variant: 'muted', block: true }));
    for (const x of xem) than.append(hop(kit.badge({ text: pt(x.check.p), tone: mauTiLe(x.check.p), variant: 'soft' }), kit.text(x.text)));

    than.append(kit.section({ title: 'Luyện chế bí phương đã học' }));
    const hoc = (tt.state().run.nhanVat.donPhuong ?? []).slice(0, 40);
    if (!hoc.length) than.append(kit.text({ text: 'Chưa học bí phương nào.', variant: 'muted', block: true }));
    else than.append(kit.text({ text: 'Tính cho chỗ đang đứng. Có đan phòng hay lò tốt hơn thì tỉ lệ khác.', variant: 'hint', block: true }));
    // game.chuanBiLuyen chỉ chạy khi màn luyện chế đang mở, nên gọi thẳng lõi
    const L = tt.core['progress/luyen_che'];
    const ctx = tt.game.readCtx();
    const cho = L.noiTaiCho(ctx);
    for (const id of hoc) {
      const l = DL.duDoanLuyen((lc) => L.chuanBiLuyen(ctx, lc, cho), content, id);
      if (!l) continue;
      than.append(hop(
        kit.badge({ text: pt(l.theoLua.thuong ?? 1 - l.cb.fail), tone: mauTiLe(l.theoLua.thuong ?? 1 - l.cb.fail), variant: 'soft' }), kit.text({ text: l.cb.ra.ten, bold: true }),
        kit.text({ text: [...Object.entries(l.theoLua).map(([k, v]) => `lửa ${LUA[k]} ${pt(v)}`), l.cb.chan ?? (l.cb.soMeToiDa ? `đủ liệu ${l.cb.soMeToiDa} mẻ` : 'chưa đủ liệu')].join(' · '), variant: 'muted' })));
    }
  });
}

/** Dòng nhỏ dưới mỗi lựa chọn của sự kiện. */
export function dongTiLe(el, tt, { index }) {
  const c = tt.game.previewChoice(index)?.check;
  if (!c) return;
  el.append(tt.ui.kit.text({ size: 'xs', tone: mauTiLe(c.p), text: [`Thành công ${pt(c.p)}`, c.pPartial > 0 && `một phần ${pt(c.pPartial)}`, `thất bại ${pt(c.pFailure)}`].filter(Boolean).join(' · ') }));
}

// ---------- Thọ nguyên ----------
export function theThoNguyen(el, tt, mod) {
  const kit = tt.ui.kit;
  return khung(el, tt, (than, cu) => {
    const ctx = tt.game.readCtx();
    const nv = tt.state().run.nhanVat;
    const max = tt.core['character/character'].thoNguyenToiDa(nv);
    than.append(kit.progress({ value: Math.floor(nv.tuoi), max: Math.round(max), label: `Tuổi, còn khoảng ${so(max - nv.tuoi, 0)} năm`, showValue: true, tone: max - nv.tuoi < max * 0.15 ? 'red' : 'green' }));
    const ds = DL.vatTangTho(tt, ctx, () => tt.game.readCtx());

    // Tiệm đang bán: đan, đan phương và nguyên liệu còn thiếu
    const kq = khoi();
    than.append(hop(kit.button({ text: 'Tìm ở các tiệm đã khám phá', kind: 'flat', size: 'sm', onClick: async () => {
      const ids = new Set(ds.flatMap((x) => [x.id, ...x.phuong.flatMap((p) => [...(p.biet ? [] : [p.quyen]), ...p.lieu.filter((l) => l.co < l.can).map((l) => l.id)])]).filter(Boolean));
      const chu = kit.text({ text: 'Đang xem kệ hàng…', variant: 'hint', block: true });
      kq.replaceChildren(chu);
      const ban = await DL.quetTiem(tt, tt.game.readCtx(), ids, undefined, cu);
      if (cu()) return;
      kq.replaceChildren(...(ban.length ? ban.slice(0, 30).map((b) => hop(kit.itemIcon(b.id), kit.text({ text: b.ten, bold: true }), kit.text({ text: `${b.tiem}, ${b.noi} · ${nam(b.nam)}`, variant: 'muted' }), nutDi(tt, mod, b)))
        : [kit.text({ text: 'Năm nay chưa tiệm nào bày bán.', variant: 'muted', block: true })]));
    } })), kq);

    for (const x of ds) {
      const biet = x.phuong.some((p) => p.biet);
      than.append(kit.collapse({
        title: x.ten, variant: 'card', open: x.co > 0,
        summary: [`+${so(x.thuc)} năm`, x.co && `có ${x.co}`, biet ? 'đã biết phương' : x.phuong.length && 'có đan phương'].filter(Boolean).join(' · '),
        mount: (b) => {
          b.append(hop(kit.itemIcon(x.id), kit.text({ text: `Ghi ${x.nam} năm, ngươi dùng lúc này nhận ${so(x.thuc)} năm${x.daDung ? ` (đã dùng ${x.daDung})` : ''}.` }),
            x.co > 0 && kit.button({ text: 'Dùng 1', kind: 'flat', size: 'xs', onClick: async () => {
              if (await mod.ui.confirm({ title: 'Dùng vật phẩm', text: `Dùng 1 ${x.ten}?`, ok: 'Dùng' })) tt.game.useItem(x.id, 1);
            } })));
          for (const p of x.phuong) {
            b.append(hop(kit.badge({ text: p.biet ? 'Đã học' : p.coQuyen ? 'Có quyển, chưa học' : 'Chưa có', tone: p.biet ? 'green' : 'plain', variant: 'soft' }), kit.text({ text: p.ten, bold: true }),
              kit.text({ text: p.nguon.map((n) => NGUON[n] ?? n).join(', '), variant: 'muted' })));
            for (const l of p.lieu) b.append(kit.text({ text: `• ${l.ten} ${l.co}/${l.can}`, tone: l.co >= l.can ? 'green' : 'red', block: true }));
            if (p.phu) b.append(kit.text({ text: `• thêm ${p.phu} loại phụ liệu`, variant: 'muted', block: true }));
          }
          // Tra nguồn tốn thời gian nên chỉ làm khi bấm
          const ng = khoi();
          b.append(hop(kit.button({ text: 'Tìm ở đâu?', kind: 'flat', size: 'xs', onClick: () => {
            const c = tt.game.readCtx();
            const muc = [[x.id, x.ten], ...x.phuong.filter((p) => !p.biet && p.quyen).map((p) => [p.quyen, p.ten]), ...x.phuong.flatMap((p) => p.lieu.filter((l) => l.co < l.can).map((l) => [l.id, l.ten]))];
            ng.replaceChildren();
            for (const [id, ten] of muc) {
              ng.append(kit.text({ text: ten, variant: 'heading', block: true }));
              for (const l of DL.nguonVat(tt, c, id)) ng.append(hop(kit.text(l.text), l.place && nutDi(tt, mod, l.place)));
              const sk = DL.suKienCho(c.content, id);
              if (sk.length) ng.append(kit.text({ text: `Sự kiện có nhắc tới: ${sk.slice(0, 6).join(', ')}${sk.length > 6 ? '…' : ''}`, variant: 'muted', block: true }));
            }
          } })), ng);
        },
      }));
    }
  });
}

// ---------- Bình cảnh ----------
/** Việc làm ngoài sự kiện mà engine cũng tính là phá chướng. */
const CACH_PHA = {
  sat: () => 'Thắng một đối thủ có cảnh giới từ ngang ngươi trở lên, rồi tha cho hắn đi.',
  nga: () => 'Thua một trận. Bỏ chạy không tính, và thua trận có thể mất đồ, trọng thương hoặc bỏ mạng.',
  tran: () => 'Bước vào một nước ngươi chưa từng tới trong kiếp này.',
  tu: (B) => `Thắng một trận khi khí huyết cuối trận còn dưới ${pt(B.OBSTACLE_WIN_HP)}. Rất nguy hiểm.`,
};

export function theBinhCanh(el, tt, mod) {
  const kit = tt.ui.kit;
  return khung(el, tt, (than) => {
    const ctx = tt.game.readCtx();
    const b = DL.binhCanh(tt, ctx);
    const B = tt.core['balance/obstacle'];
    const chu = (text, them) => than.append(kit.text({ text, block: true, ...them }));

    than.append(kit.section({ title: 'Bình cảnh' }));
    if (b.can === undefined && ctx.run.nhanVat.tieuCanhGioi >= 3) chu('Đã Đại viên mãn: ải lớn và tâm chướng của cảnh giới này đã qua rồi. Tu cho đầy tu vi rồi đột phá, chướng kế tiếp ở cảnh giới sau.', { tone: 'green' });
    else if (b.can === undefined) chu('Lúc này không có bình cảnh nào chặn ngươi.', { variant: 'muted' });
    else if (b.daPha) chu('Đã phá bình cảnh, có thể đột phá mà không bị phạt.', { tone: 'green' });
    else {
      than.append(kit.progress({ value: Math.round(b.co), max: Math.round(b.can), label: b.cham ? 'Đang chạm bình cảnh' : 'Tu vi chưa đầy, chưa chạm bình cảnh', showValue: true, tone: 'gold' }));
      if (!b.aiLon) chu('Ải nhỏ, không có tâm chướng. Cứ tích lũy hoặc dùng đan.', { variant: 'muted' });
      else if (!b.cham && !b.daRut) chu('Tới đây tu vi đầy thì tâm chướng sẽ hiện. Muốn lấy ngộ thì đừng chọn tự dùng đan phá chướng khi bế quan.', { tone: 'gold' });
      else if (b.cham && !b.chuong && !b.choNgo) chu('Ải này không còn tâm chướng, cứ tích lũy hoặc dùng đan.', { variant: 'muted' });
    }
    if (b.dan.length) chu(`Đan phá chướng trong túi: ${b.dan.map((d) => `${d.ten} ×${d.co} (${pt(d.phan)} ải mỗi viên)`).join(', ')}`, { variant: 'muted' });

    if (b.choNgo) {
      than.append(kit.section({ title: `Đã phá ${b.choNgo.ten}, đang chờ chọn ngộ` }));
      for (const c of b.choNgo.chon) chu(`• ${c}`);
    }
    if (b.chuong) {
      const c = b.chuong;
      than.append(kit.section({ title: `Đang mang ${c.ten}` }));
      chu(c.goiY, { variant: 'hint' });
      chu(`Phá đúng chướng thì qua ải ngay và được chọn một ngộ: ${c.ngo.join(', ')}. Qua ải bằng đan hay tích lũy thì mất phần ngộ.`, { tone: 'gold' });
      const cach = CACH_PHA[c.id]?.(B);
      if (cach) chu(`Cách phá không cần sự kiện: ${cach}`);
      else chu(`Đã đi ngoài ${so(c.doi)}/${B.OBSTACLE_WAIT_YEARS} năm chưa gặp chuyện hợp. Đủ số năm, game sẽ đặt một chuyện gần ngươi. Bế quan và luyện chế không tính.`, { variant: 'muted' });
      than.append(kit.section({ title: 'Sự kiện hóa giải' }));
      const ds = DL.suKienChuong(tt, ctx, c.id);
      if (!ds.length) chu('Quanh đây chưa có nơi nào hợp. Đi xa hơn rồi bấm Làm mới.', { variant: 'muted' });
      for (const x of ds) {
        than.append(hop(
          kit.badge({ text: x.san ? 'Đang chờ' : 'Có thể gặp', tone: x.san ? 'green' : 'plain', variant: 'soft' }), kit.text({ text: x.ten, bold: true }),
          kit.text({ text: [x.noi, nam(x.nam), x.hiem?.ten].filter(Boolean).join(' · '), variant: 'muted' }), nutDi(tt, mod, x)));
        chu(x.chon ? `Chọn: “${x.chon}”` : 'Mở đầu một chuỗi chuyện dài, có thể phá chướng ở đoạn sau.', { variant: x.chon ? undefined : 'muted' });
      }
    }
    if (b.ngo.length) {
      than.append(kit.section({ title: 'Ngộ đã có' }));
      for (const n of b.ngo) chu(`• ${n}`);
    }
  });
}

// ---------- Gia tộc ----------
export function theGiaToc(el, tt, mod) {
  const kit = tt.ui.kit;
  return khung(el, tt, (than) => {
    const ds = GT.nguoiNha(tt, tt.game.readCtx());
    if (!ds.length) { than.append(kit.empty('Kiếp này chưa có người nhà nào để theo dõi.')); return; }
    const song = ds.filter((x) => x.song);
    const mat = ds.filter((x) => !x.song);
    const gap = song.filter((x) => x.dau.length);
    than.append(kit.text({ text: `Còn sống ${song.length} · cần để ý ${gap.length} · đã mất ${mat.length}`, variant: 'muted', block: true }));
    const nguoi = (x) => {
      const d = khoi();
      d.style.cssText = 'padding:4px 0;border-bottom:1px solid var(--vien-hud)';
      d.append(hop(
        kit.badge({ text: x.vai, variant: 'outline' }), kit.text({ text: x.ten, bold: true }),
        kit.text({ text: [x.canhGioi, x.tuoi != null && `${x.tuoi} tuổi`, x.con !== undefined && `còn khoảng ${so(Math.max(0, x.con), 0)} năm thọ`, x.song ? `hảo cảm ${x.haoCam}` : x.namMat != null && `mất năm ${Math.floor(x.namMat)}`].filter(Boolean).join(' · '), variant: 'muted' }),
      ));
      if (x.dau.length) d.append(hop(...x.dau.map((h) => kit.badge({ text: h.chu, tone: h.mau, variant: 'soft' }))));
      if (x.song) d.append(hop(kit.text({ text: x.noi ? x.noi.text : `Gặp hoặc nghe tin lần cuối: ${x.gapCuoi}`, variant: 'muted' }), x.noi && nutDi(tt, mod, { slot: x.noi.slot, noi: x.noi.text.split(' · ')[0] })));
      for (const b of x.bien.slice(0, 2)) d.append(kit.text({ text: `Năm ${Math.floor(b.year)}: ${b.text}`, variant: 'hint', block: true }));
      return d;
    };
    if (gap.length) than.append(kit.section({ title: 'Cần để ý' }), ...gap.map(nguoi));
    const on = song.filter((x) => !x.dau.length);
    if (on.length) than.append(kit.section({ title: 'Bình an' }), ...on.map(nguoi));
    if (mat.length) than.append(kit.collapse({ title: 'Đã mất', summary: `${mat.length}`, open: false, mount: (b) => { b.append(...mat.map(nguoi)); } }));
  });
}

// ---------- Đả thông ----------
const MAU_O = { thong: '#9cc3a0', tac: '#8d857a', ton: '#b4483c' };

/** Lưới kinh mạch thu nhỏ; `danh` là Map ô → số thứ tự gợi ý. */
function luoiMach(m, tr, danh) {
  const d = khoi();
  d.style.cssText = `display:grid;grid-template-columns:repeat(${m.k.rong},20px);gap:2px;margin:6px 0`;
  m.k.vung.forEach((v, i) => {
    const o = khoi();
    o.style.cssText = 'width:20px;height:20px;box-sizing:border-box;border-radius:3px;font-size:12px;line-height:20px;text-align:center;color:#1d1a16';
    if (v >= 0) {
      const n = danh.get(i);
      if (tr[i] === 'an') o.style.border = '1px dashed #b9ae98';
      else o.style.background = n ? '#e8b93c' : MAU_O[tr[i]];
      if (n) o.style.fontWeight = '700';
      o.textContent = n ?? (i === m.k.danDien ? '◎' : m.huyet.has(i) ? '•' : '');
    }
    d.append(o);
  });
  return d;
}

export function theDaThong(el, tt, mod) {
  const kit = tt.ui.kit;
  return khung(el, tt, async (than, cu, veLai) => {
    const content = tt.content;
    const nv = tt.state().run.nhanVat;
    const tr = nv.kinhMach.trangThai;
    const m = DT.tinhTrangMach(tt, nv, content);
    const tenVung = (v) => (v > 5 ? 'mọi vùng' : `vùng ${tt.core['kernel/realms'].tenCanhGioi(v, 0).replace(/ (Sơ kỳ|sơ kỳ).*$/, '')}`);
    const tong = (k) => m.vung.reduce((s, x) => s + x[k], 0);
    const chu = (text, them) => than.append(kit.text({ text, block: true, ...them }));

    than.append(kit.section({ title: 'Tình trạng kinh mạch' }), hop(
      kit.badge({ text: `Thông ${tong('thong')}`, tone: 'green', variant: 'soft' }), kit.badge({ text: `Tắc ${tong('tac')}`, variant: 'soft' }),
      tong('ton') > 0 && kit.badge({ text: `Tổn ${tong('ton')}`, tone: 'red', variant: 'soft' }),
      kit.badge({ text: `Lượt đả thông ${m.luot}`, tone: m.luot ? 'gold' : 'plain', variant: 'soft' })));
    for (const x of m.vung) if (x.tac || x.ton) chu(`• ${tenVung(x.v)}: còn ${x.tac} ô tắc${x.ton ? `, ${x.ton} ô tổn` : ''}`, { variant: 'muted' });
    if (m.luot) chu([m.luotChung && `${m.luotChung} lượt mở được mọi vùng`, ...m.luotDan.map((l) => `${l.n} lượt từ đan, mở tới ${tenVung(l.toi)}`)].filter(Boolean).join('; ') + '.');

    // Việc cần làm
    than.append(kit.section({ title: 'Cần làm gì' }));
    if (!tong('tac') && !tong('ton')) { chu('Mọi ô đã mở vùng đều thông. Lên đại cảnh giới sẽ mở vùng mới.', { tone: 'green' }); return; }
    const canDan = (ds, loai) => {
      const v = Math.max(...m.vung.filter((x) => x[loai]).map((x) => x.v));
      const it = m.vung.filter((x) => x[loai]).map((x) => x.v);
      return ds.filter((d) => it.some((y) => y <= d.toi)).map((d) => `${d.ten} (tới ${tenVung(d.toi)}${d.toi < v ? ', không tới được vùng cao hơn' : ''}${d.co ? `, có ${d.co}` : ''})`);
    };
    if (tong('ton')) chu(`Chữa ô tổn thành ô tắc trước, bằng: ${canDan(m.cao, 'ton').join('; ') || 'chưa có cao nào đủ bậc'}.`, { tone: 'red' });
    if (tong('tac')) {
      if (m.luot) chu('Còn lượt chưa dùng: chọn ô theo gợi ý dưới đây.', { tone: 'gold' });
      chu(`Thêm lượt: mỗi lần lên tiểu cảnh giới được một lượt, mở vùng nào cũng được. Hoặc dùng: ${canDan(m.dan, 'tac').join('; ') || 'chưa có đan nào đủ bậc'}.`);
      chu('Dùng lượt từ đan trước, giữ lượt lên tiểu cảnh giới cho vùng cao. Game tự trừ lượt đan trước. Đột phá phẩm chất càng cao thì vùng mới càng ít ô tắc.', { variant: 'hint' });
    }
    const vat = [...m.dan, ...m.cao].filter((d) => d.co > 0);
    if (vat.length) than.append(hop(...vat.map((d) => kit.button({ text: `Dùng ${d.ten}`, kind: 'flat', size: 'sm', onClick: async () => {
      if (!await mod.ui.confirm({ title: 'Dùng vật phẩm', text: `Dùng 1 ${d.ten}?`, ok: 'Dùng' })) return;
      tt.game.useItem(d.id, 1);
      veLai();
    } }))));
    const ng = khoi();
    than.append(hop(kit.button({ text: 'Tìm đan ở đâu?', kind: 'flat', size: 'sm', onClick: () => {
      const c = tt.game.readCtx();
      ng.replaceChildren();
      for (const d of [...(tong('tac') ? m.dan : []), ...(tong('ton') ? m.cao : [])]) {
        ng.append(kit.text({ text: d.ten, variant: 'heading', block: true }));
        for (const l of DL.nguonVat(tt, c, d.id)) ng.append(hop(kit.text(l.text), l.place && nutDi(tt, mod, l.place)));
      }
    } })), ng);
    if (!tong('tac')) return;

    than.append(kit.section({ title: 'Nên mở ô nào' }));
    const cho = kit.text({ text: 'Đang thử từng ô…', variant: 'hint', block: true });
    than.append(cho);
    const hang = (await DT.xepHangO(tt, nv, content, m, cu)).slice(0, 5);
    if (cu()) return;
    cho.remove();
    if (!hang.length) { chu('Chưa có ô tắc nào kề ô đã thông.', { variant: 'muted' }); return; }
    const chuThich = [['#e8b93c', 'gợi ý'], [MAU_O.thong, 'thông'], [MAU_O.tac, 'tắc'], ...(tong('ton') ? [[MAU_O.ton, 'tổn']] : [])].map(([mau, t]) => {
      const o = khoi();
      o.style.cssText = `width:12px;height:12px;border-radius:2px;background:${mau}`;
      return hop(o, kit.text({ text: t, variant: 'muted' }));
    });
    than.append(luoiMach(m, tr, new Map(hang.map((x, i) => [x.o, `${i + 1}`]))), hop(...chuThich, kit.text({ text: '◎ đan điền · • huyệt · viền đứt: chưa mở vùng', variant: 'muted' })));
    hang.forEach((x, i) => {
      const ly = [
        x.huyet ? 'là huyệt, món đặt lên mạnh hơn nhiều' : x.xa && `cách huyệt ${x.xa - 1} ô`,
        x.mon && `${x.them ? 'đặt thêm' : 'dời'} ${x.mon} vào đây${x.nghich < 0 ? `, phản phệ giảm ${-x.nghich}` : ''}${x.suc > 0.001 ? `, sức +${pt(x.suc)}` : ''}`,
        !x.mon && 'chưa có món nào trong tay lợi thêm ngay',
      ].filter(Boolean).join('; ');
      than.append(hop(kit.badge({ text: `${i + 1}`, tone: 'gold', variant: 'soft' }), kit.text({ text: `Hàng ${Math.floor(x.o / m.k.rong) + 1}, cột ${(x.o % m.k.rong) + 1}`, bold: true }), kit.text({ text: `${tenVung(m.k.vung[x.o])} · ${ly}`, variant: 'muted' }),
        m.moDuoc.has(x.o) && kit.button({ text: 'Đả thông', kind: 'flat', size: 'xs', onClick: async () => {
          if (!await mod.ui.confirm({ title: 'Đả thông', text: `Dùng 1 lượt để mở ô ${i + 1}? Không hoàn lại được.`, ok: 'Mở' })) return;
          tt.game.moO(x.o);
          veLai();
        } })));
    });
    chu('Mở xong, vào thẻ Kinh mạch để xếp lại món cho hợp ô mới.', { variant: 'hint' });
  });
}
