// Bảng Giao Lưu: Luận đạo, Đạo hữu, Chợ, Gói hàng. Chữ từ người khác luôn đưa vào dưới dạng chữ thường, không định dạng.
import { MAY_CHU, PHONG_CHUNG, MON, SO, LINH_THACH, CHU, TI_LE, THUONG, PHONG_DAU_GIA, apChe } from './so.js';
import { dangBan, guiDuoc, nhanDuoc } from './luat.js';
import { daChot } from './mang.js';
import { so } from './chung.js';

const o = (css, ...con) => { const e = document.createElement('div'); e.style.cssText = css; e.append(...con); return e; };

export function giaoDien(tt, mod, m) {
  const ten = (id) => tt.content.items.get(id)?.ten ?? 'vật lạ (thiếu mod)';
  const keHang = (h) => [...(h.lt ? [`${so(h.lt)} linh thạch`] : []), ...h.mon.map(([id, n]) => `${ten(id)}${n > 1 ? ` ×${so(n)}` : ''}`)].join(', ');
  const laAn = (id) => m.an.has(id);
  const lenhCho = (f) => m.dangGui().some((l) => l.noi === m.noiNay() && f(l.tin));

  /** Ô chọn đồ. `tuTui`: lấy từ túi của mình, ngược lại chọn trong mọi vật của game. Trả { el, lay() }. */
  function chonDo(tuTui, dau, doi = () => {}, { toiDa = MON, coLt = true } = {}) {
    const { kit } = tt.ui;
    const chon = new Map(dau?.mon);
    let lt = dau?.lt ?? 0;
    const lay = () => ({ lt, mon: [...chon] });
    const el = o('');
    const run = tt.state().run;
    const ctx = tt.game.readCtx();
    const con = (id) => (tuTui ? Math.min(SO, tt.core['character/bag'].spareInBag(run.nhanVat, tt.content, id)) : SO);
    const ds = (tuTui ? Object.keys(run.nhanVat.tuiDo).filter((id) => guiDuoc(tt, ctx, id)) : [...tt.content.items.values()].filter((x) => x.loai !== 'lenh_bai').map((x) => x.id))
      .map((id) => ({ value: id, label: tuTui ? `${ten(id)} ×${so(con(id))}` : ten(id) })).sort((a, b) => a.label.localeCompare(b.label, 'vi'));
    const oLt = kit.input({ type: 'number', min: 0, max: tuTui ? Math.min(LINH_THACH, Math.floor(run.nhanVat.linhThach)) : LINH_THACH, value: lt ? String(lt) : '', placeholder: '0', addonAfter: 'linh thạch', onChange: (v) => { lt = Math.max(0, Math.floor(Number(v)) || 0); if (tuTui) lt = Math.min(lt, Math.floor(tt.state().run.nhanVat.linhThach)); doi(lay()); } });
    const dsEl = o('');
    const ve = () => {
      dsEl.replaceChildren(...[...chon].map(([id, n]) => o('display:flex;align-items:center;gap:8px;margin:6px 0',
        o('flex:1;min-width:0;overflow-wrap:anywhere', kit.text(ten(id))),
        kit.stepper({ value: n, min: 1, max: con(id), onChange: (v) => { chon.set(id, v); doi(lay()); } }),
        kit.button({ text: 'Bỏ', kind: 'ghost', size: 'sm', onClick: () => { chon.delete(id); ve(); doi(lay()); } }))));
      if (chon.size < toiDa) dsEl.append(kit.combobox({ placeholder: 'Thêm món', options: ds.filter((x) => !chon.has(x.value)), onChange: (v) => { if (v) { chon.set(v, 1); ve(); doi(lay()); } } }));
    };
    ve();
    el.append(...(coLt ? [oLt] : []), dsEl);
    return { el, lay };
  }

  const coGi = (h) => { if (h.lt || h.mon.length) return true; tt.ui.toast('Chưa chọn món nào.'); return false; };

  function moTang(n) {
    let c;
    tt.ui.kit.modal({ title: 'Tặng quà', size: 'sm', mount(el) {
      c = chonDo(true);
      el.append(tt.ui.kit.text({ text: `Gửi cho ${n.ten}. Quà rời túi ngay; người ấy không nhận thì có thể gửi trả.`, variant: 'muted', block: true }), c.el);
    }, buttons: [{ text: 'Gửi tặng', kind: 'primary', onClick: () => { const h = c.lay(); return coGi(h) && m.lenh({ t: 'tang', den: n.id, hang: h }, h); } }, { text: 'Thôi' }] });
  }
  function moRao(n) {
    let ban;
    let doi;
    const { kit } = tt.ui;
    kit.modal({ title: n ? 'Đề nghị đổi đồ' : 'Treo món ở chợ', size: 'sm', mount(el) {
      ban = chonDo(true);
      doi = chonDo(false);
      el.append(kit.text({ text: n ? `Chỉ ${n.ten} thấy và đổi được.` : 'Ai trong phòng cũng đổi được. Đồ đưa ra rời túi ngay, rút về lúc nào cũng được.', variant: 'muted', block: true }),
        kit.section({ title: 'Đưa ra' }), ban.el, kit.section({ title: 'Đổi lấy' }), doi.el);
    }, buttons: [{ text: n ? 'Gửi đề nghị' : 'Treo lên', kind: 'primary', onClick: () => { const h = ban.lay(); const g = doi.lay(); return coGi(h) && coGi(g) && m.lenh({ t: 'rao', hang: h, doi: g, ...(n ? { den: n.id } : {}) }, h); } }, { text: 'Thôi' }] });
  }

  async function raTay(n) {
    const d = apChe(m.nguoi.find((x) => x.id === m.id), n);
    const thua = TI_LE.mat(-d);
    const ok = await mod.ui.confirm({ title: `Cướp ${n.ten}`, text: `Tỉ lệ thành ${TI_LE.cuop(d)}%. Thành thì lấy ${TI_LE.phan(d)}% linh thạch${d >= 1 ? ' và một món ngẫu nhiên' : ''} của người ấy. Thua thì ngươi mất ${thua}% khí huyết, ít nhất ${THUONG[TI_LE.muc(thua)]}.`, ok: 'Ra tay' });
    if (ok) m.lenh({ t: 'cuop', den: n.id });
  }

  const moiGiaoDich = (n) => {
    const b = m.ban.find((x) => x.voi.id === n.id);
    if (!b) m.viec('gd_moi', { den: n.id });
    else if (b.trang === 'moi' && !b.taMoi) m.viec('gd_vao', { ban: b.id });
    mod.ui.openPanel('giao_dich');
  };

  const THE = {
    dao(el) {
      const { kit } = tt.ui;
      const ds = o('max-height:46vh;overflow-y:auto;overscroll-behavior:contain');
      let chu = '';
      const gui = () => { if (!chu.trim()) return; m.noi(chu); chu = ''; oChu.update({ value: '' }); };
      const oChu = kit.input({ value: '', placeholder: 'Nói với cả phòng', maxLength: CHU, onChange: (v) => { chu = v; }, onEnter: (v) => { chu = v; gui(); } });
      oChu.style.cssText += ';display:block;width:100%';
      const ve = () => {
        const cuoi = ds.scrollHeight - ds.scrollTop - ds.clientHeight < 40;
        const tin = m.chu.filter((c) => !laAn(c.ai));
        ds.replaceChildren(...(tin.length ? tin.map((c) => o('margin:0 0 8px;overflow-wrap:anywhere',
          kit.text({ text: c.ten, bold: true, tone: c.ai === m.id ? 'green' : 'red' }), ' ',
          kit.text({ text: `${c.canh}, ${new Date(c.luc).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`, variant: 'muted', size: 'xs' }),
          kit.text({ text: c.chu, block: true }))) : [kit.empty('Chưa ai lên tiếng.')]));
        if (cuoi) ds.scrollTop = ds.scrollHeight;
        m.daDoc();
      };
      el.append(ds, o('display:flex;gap:6px;margin-top:8px', o('flex:1;min-width:0', oChu), kit.button({ text: 'Gửi', kind: 'flat', size: 'sm', onClick: gui })));
      requestAnimationFrame(() => { ds.scrollTop = ds.scrollHeight; });
      return [['chu', 'chao', 'nguoi'], ve];
    },
    nguoi(el) {
      const { kit } = tt.ui;
      return [['nguoi', 'chao', 'tui'], () => {
        const { run } = tt.state();
        const yeu = run.nhanVat.thuongThe >= 3 ? 'Đang trọng thương' : '';
        const ds = m.nguoi.filter((n) => n.id !== m.id).sort((a, b) => b.on - a.on);
        el.replaceChildren(...(ds.length ? ds.map((n) => kit.card({
          title: n.ten, subtitle: `${n.canh}${n.on ? '' : ', đang vắng'}`, ...(laAn(n.id) ? { variant: 'muted' } : {}),
          buttons: [{ text: 'Tặng quà', onClick: () => moTang(n) }, n.on ? { text: 'Giao dịch', onClick: () => moiGiaoDich(n) } : { text: 'Đề nghị đổi', onClick: () => moRao(n) }, ...(n.on && Number.isInteger(n.c) ? [{ text: yeu || 'Cướp', disabled: !!yeu || dangBan(run) || lenhCho((t) => t.t === 'cuop'), onClick: () => raTay(n) }] : []), { text: laAn(n.id) ? 'Hiện lời' : 'Ẩn lời', onClick: () => m.anNguoi(n.id) }],
        })) : [kit.empty('Trong phòng chưa có ai khác. Đưa mã phòng cho bạn để cùng vào.')]));
      }];
    },
    cho(el) {
      const { kit } = tt.ui;
      return [['cho', 'chao', 'tui'], () => {
        const { run } = tt.state();
        const ban = dangBan(run);
        const du = (h) => h.lt <= run.nhanVat.linhThach && h.mon.every(([id, n]) => tt.content.items.has(id) && tt.core['character/bag'].spareInBag(run.nhanVat, tt.content, id) >= n);
        el.replaceChildren(kit.actionBar({ buttons: [{ text: ban ? 'Đang dở việc khác' : 'Treo món', kind: 'primary', disabled: ban, onClick: () => moRao() }] }),
          ...(m.cho.length ? m.cho.map((r) => {
            const cuaTa = r.ai === m.id;
            const cho = lenhCho((t) => t.rao === r.id);
            const khoa = ban ? 'Đang dở việc khác' : cho ? 'Đang gửi' : cuaTa ? '' : !nhanDuoc(tt, r.ban) ? 'Thiếu mod' : !du(r.doi) ? 'Không đủ đồ để đổi' : '';
            return kit.card({
              title: cuaTa ? 'Món của ngươi' : r.ten, ...(r.den ? { stamp: 'Riêng' } : {}),
              text: `Đưa: ${keHang(r.ban)}. Lấy: ${keHang(r.doi)}.`,
              buttons: [{ text: khoa || (cuaTa ? 'Rút về' : 'Đổi'), disabled: !!khoa, onClick: async () => {
                if (cuaTa) { m.lenh({ t: 'huy', rao: r.id }); return; }
                if (await mod.ui.confirm({ title: 'Đổi đồ', text: `Đưa ${keHang(r.doi)} để lấy ${keHang(r.ban)}?`, ok: 'Đổi' })) m.lenh({ t: 'mua', rao: r.id, hang: r.doi }, r.doi);
              } }],
            });
          }) : [kit.empty('Chợ đang trống.')]));
      }];
    },
    goi(el) {
      const { kit } = tt.ui;
      const KIEU = { tang: 'Quà tặng', doi: 'Hàng đổi', rut: 'Rút từ chợ', tra: 'Quà bị trả', gd: 'Hàng giao dịch', gdtra: 'Đồ giao dịch quay về', cuop: 'Đồ cướp được', thuong: 'Vết thương' };
      return [['goi', 'chao', 'tui'], () => {
        const ban = dangBan(tt.state().run);
        const gui = m.dangGui().filter((l) => !l.noi.endsWith(`|${PHONG_DAU_GIA}`)); // hàng đấu giá báo ở bảng của nó
        const duoc = m.goi.filter((g) => nhanDuoc(tt, g.hang) && !lenhCho((t) => t.goi === g.id));
        el.replaceChildren(
          ...(gui.length ? [kit.text({ text: gui.some((l) => l.noi !== m.noiNay()) ? `Còn món gửi dở ở phòng ${gui.find((l) => l.noi !== m.noiNay()).noi.split('|')[1]}. Vào lại phòng đó để gửi nốt.` : 'Đang chờ máy chủ xác nhận món vừa gửi.', variant: 'hint', block: true })] : []),
          ...(duoc.length > 1 ? [kit.actionBar({ buttons: [{ text: ban ? 'Đang dở việc khác' : 'Nhận hết', kind: 'primary', disabled: ban, onClick: () => { for (const g of duoc) if (!m.nhanGoi(g)) break; } }] })] : []),
          ...(m.goi.length ? m.goi.map((g) => {
            const co = nhanDuoc(tt, g.hang);
            const cho = lenhCho((t) => t.goi === g.id);
            return kit.card({
              title: KIEU[g.kieu] ?? 'Gói hàng', ...(g.kieu === 'rut' ? {} : { subtitle: g.ten }), text: g.kieu === 'thuong' ? `Mất ${g.hang.mat}% khí huyết.` : `${keHang(g.hang)}.`,
              buttons: [{ text: ban ? 'Đang dở việc khác' : cho ? 'Đang trả' : co ? 'Nhận' : 'Thiếu mod', disabled: ban || cho || !co, onClick: () => m.nhanGoi(g) },
                ...(g.kieu === 'tang' ? [{ text: 'Gửi trả', disabled: ban || cho, onClick: () => m.lenh({ t: 'tra', goi: g.id }) }] : [])],
            });
          }) : [kit.empty('Không có gói nào chờ nhận.')]));
      }];
    },
  };

  let the = 'dao';
  mod.ui.addPanel({ id: 'giao_luu', title: 'Giao Lưu', mount(el) {
    const { kit } = tt.ui;
    let dang; // [các tin làm thẻ đổi, hàm vẽ]
    let khung;
    const nhan = () => [
      { value: 'dao', label: 'Luận đạo' }, { value: 'nguoi', label: 'Đạo hữu' },
      { value: 'cho', label: 'Chợ' }, { value: 'goi', label: m.goi.length ? `Gói (${m.goi.length})` : 'Gói' }];
    const moThe = () => { const c = o('margin-top:8px'); khung.replaceChildren(c); dang = THE[the](c); dang[1](); };

    function cua() { // chưa vào phòng
      let may = m.may;
      let phong = m.phong;
      el.append(kit.text({ text: 'Trò chuyện, tặng quà và đổi đồ với người chơi khác. Vào phòng thì người trong phòng thấy tên và cảnh giới của ngươi, và có thể ra tay cướp ngươi. Muốn yên ổn thì đặt mã phòng riêng.', variant: 'muted', block: true }),
        kit.section({ title: 'Mã phòng' }), kit.input({ value: phong, maxLength: 32, onChange: (v) => { phong = v.trim().toLowerCase(); } }),
        kit.text({ text: `Phòng chung là ${PHONG_CHUNG}. Đặt mã khác rồi đưa cho bạn để chơi riêng.`, variant: 'hint', block: true }));
      if (!MAY_CHU) el.append(kit.section({ title: 'Máy chủ' }), kit.input({ value: may, placeholder: 'https://…workers.dev', onChange: (v) => { may = v.trim(); } }));
      el.append(kit.actionBar({ buttons: [{ text: 'Vào phòng', kind: 'primary', onClick: () => m.vao(may, phong) }] }));
    }
    let kieu;
    let dau;
    const veLai = (ep) => {
      const moi = !tt.state().run ? 'chua' : m.trangThai;
      if (!ep && moi === kieu) { dau?.(); return; }
      kieu = moi;
      dang = undefined;
      dau = undefined;
      el.replaceChildren();
      if (moi === 'chua') { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      if (moi === 'ngoai') { if (m.loi) el.append(kit.text({ text: m.loi, tone: 'red', block: true })); cua(); return; }
      const dong = kit.text({ text: '', variant: 'muted' });
      el.append(o('display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px', o('flex:1;min-width:0', dong), kit.button({ text: 'Rời phòng', kind: 'ghost', size: 'sm', onClick: () => m.ra() })));
      el.firstChild.lastChild.style.cssText += ';white-space:nowrap;flex-shrink:0';
      if (moi === 'noi') { dau = () => dong.update({ text: m.loi ?? 'Đang vào phòng.' }); dau(); return; }
      const thanh = kit.segmented({ options: nhan(), value: the, block: true, size: 'sm', onChange: (v) => { the = v; moThe(); } });
      khung = o('');
      el.append(thanh, khung);
      dau = () => { dong.update({ text: `Phòng ${m.phong}, ${m.nguoi.filter((n) => n.on).length} người đang ở đây` }); thanh.update({ options: nhan() }); };
      dau();
      moThe();
    };
    veLai();
    const tuiNay = () => { const r = tt.state().run; return r && [r.nhanVat.tuiDo, r.nhanVat.linhThach, r.nhanVat.thuongThe, r.active, r.tran, r.modData?.giao_luu]; };
    let tui = tuiNay();
    const thoi = [
      m.nghe((loai) => { veLai(); if (dang?.[0].includes(loai)) dang[1](); }),
      tt.subscribe(() => {
        const moi = tuiNay();
        if (moi && tui && moi.every((x, i) => x === tui[i])) return;
        tui = moi;
        veLai();
        if (dang?.[0].includes('tui')) dang[1]();
      }),
    ];
    return () => thoi.forEach((f) => f());
  } });

  // Bàn giao dịch hai bên: cột trái là đồ của mình, cột phải là đồ của đối phương, đổi là thấy ngay
  mod.ui.addPanel({ id: 'giao_dich', title: 'Giao Dịch', mount(el) {
    const { kit } = tt.ui;
    let dang; // bàn đang vẽ: { id, khoa, nhan(b) }

    function cot(tieuDe, ben, truoc, nop) {
      const cu = new Map([['lt', truoc?.lt ?? 0], ...(truoc?.mon ?? [])]);
      const moi = (k, n) => truoc && (cu.get(k) ?? 0) !== n;
      const dong = (k, n, ...con) => o(`display:flex;align-items:center;gap:6px;min-width:0;padding:4px;margin:0 -4px;${moi(k, n) ? 'background:color-mix(in srgb, var(--vang-kim) 28%, transparent)' : ''}`, ...con);
      const { hang } = ben;
      return o(`flex:1 1 0;min-width:0;border:1px solid ${ben.khoa ? 'var(--ngoc-luc)' : 'var(--vien-hud)'};padding:8px`,
        o('overflow-wrap:anywhere', kit.text({ text: tieuDe, bold: true })),
        o('margin:4px 0', kit.badge({ text: nop ? 'Đã nộp đồ' : ben.khoa ? 'Đã xác nhận' : 'Chưa xác nhận', tone: ben.khoa ? 'green' : 'plain', variant: 'soft' })),
        dong('lt', hang.lt, kit.price(hang.lt)),
        ...hang.mon.map(([id, n]) => dong(id, n, ...(tt.content.items.has(id) ? [kit.itemIcon({ id, size: 24 })] : []), o('flex:1;min-width:0;overflow-wrap:anywhere', kit.text({ text: ten(id), size: 'sm' })), kit.text({ text: `×${so(n)}`, bold: true, size: 'sm' }))),
        ...(hang.mon.length ? [] : [kit.text({ text: 'Chưa đặt vật phẩm', variant: 'hint', block: true })]));
    }

    function moBan(b0) {
      const bao = kit.text({ text: '', variant: 'muted', block: true });
      const hai = o('display:flex;gap:8px;align-items:stretch;margin:8px 0');
      const hiem = kit.text({ text: '', block: true });
      const nut = o('');
      const dat = o('');
      let hang = b0.ta.hang;
      // đồ trước lần đổi gần nhất của đối phương, để tô sáng món vừa đổi cho tới lần đổi sau
      const vet = {};
      const truoc = (h) => { if (JSON.stringify(h) !== JSON.stringify(vet.nay)) { vet.cu = vet.nay; vet.nay = h; } return vet.cu; };
      let dau;
      const doDo = chonDo(true, hang, (h) => { hang = h; m.datDo(b0.id, h); ve(m.ban.find((x) => x.id === b0.id)); });
      dat.append(kit.section({ title: 'Đặt đồ của ngươi' }), doDo.el);
      el.append(bao, hai, hiem, nut, dat);
      function ve(b) {
        if (!b) return;
        const chot = daChot(b);
        const ban = dangBan(tt.state().run);
        const nay = JSON.stringify([b, hang, chot, ban, m.vuaDoi]);
        if (nay === dau) return;
        dau = nay;
        const lech = JSON.stringify(hang) !== JSON.stringify(b.ta.hang);
        const la = !nhanDuoc(tt, b.ho.hang);
        const trong = !b.ta.hang.lt && !b.ta.hang.mon.length && !b.ho.hang.lt && !b.ho.hang.mon.length;
        bao.update({
          text: chot ? (ban ? 'Hai bên đã chốt. Xong việc đang dở thì đồ sẽ được đổi.' : 'Hai bên đã chốt, đang đổi đồ.')
            : !b.voi.on ? `${b.voi.ten} đang vắng.` : m.vuaDoi === b.id ? `${b.voi.ten} vừa thay đổi đồ. Xem kỹ rồi xác nhận.`
              : b.ta.khoa ? `Đang chờ ${b.voi.ten} xác nhận.` : 'Đổi món nào thì cả hai phải xác nhận lại. Đồ chỉ rời túi khi cả hai đã xác nhận.',
          tone: m.vuaDoi === b.id && !chot ? 'red' : 'plain' });
        hiem.update(b.nguy > 0 ? { text: `${b.voi.ten} tu vi cao hơn: ${b.nguy}% trở mặt, cướp sạch đồ ngươi đặt lên bàn.`, tone: 'red' } : { text: b.nguy < 0 ? `Ngươi tu vi cao hơn: ${-b.nguy}% ngươi trở mặt, lấy đồ của ${b.voi.ten} mà không mất gì.` : '', tone: 'plain' });
        hai.replaceChildren(cot('Đồ của ngươi', b.ta, undefined, b.ta.nop), cot(`Đồ của ${b.voi.ten}`, b.ho, truoc(b.ho.hang), b.ho.nop));
        const khoa = ban ? 'Đang dở việc khác' : lech ? 'Đang cập nhật' : la ? 'Có vật thiếu mod' : trong ? 'Chưa có món nào' : '';
        nut.replaceChildren(kit.actionBar({ buttons: [
          ...(chot ? [] : [b.ta.khoa ? { text: 'Bỏ xác nhận', onClick: () => m.viec('gd_mo', { ban: b.id }) }
            : { text: khoa || 'Xác nhận', kind: 'primary', disabled: !!khoa, onClick: () => m.viec('gd_khoa', { ban: b.id, so: b.so }) }]),
          { text: 'Hủy giao dịch', onClick: () => m.viec('gd_bo', { ban: b.id }) }] }));
        dat.style.display = b.ta.khoa ? 'none' : '';
      }
      return ve;
    }

    const veLai = () => {
      const { run } = tt.state();
      const b = run && m.trangThai === 'trong' ? m.ban.find((x) => x.trang === 'mo') : undefined;
      if (b && dang?.id === b.id) { dang.ve(b); return; }
      dang = undefined;
      el.replaceChildren();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      if (m.trangThai !== 'trong') {
        el.append(kit.text(m.trangThai === 'noi' ? m.loi ?? 'Đang vào phòng.' : 'Vào phòng Giao Lưu trước rồi mới giao dịch được.'), kit.actionBar({ buttons: [{ text: 'Mở Giao Lưu', kind: 'primary', onClick: () => mod.ui.openPanel('giao_luu') }] }));
        return;
      }
      if (b) { dang = { id: b.id, ve: moBan(b) }; dang.ve(b); return; }
      if (m.ban.length) el.append(kit.section({ title: 'Lời mời' }), ...m.ban.map((x) => kit.card({
        title: x.voi.ten, subtitle: x.taMoi ? 'Đang chờ nhận lời' : x.voi.canh,
        buttons: x.taMoi ? [{ text: 'Rút lời mời', onClick: () => m.viec('gd_bo', { ban: x.id }) }]
          : [{ text: 'Nhận lời', onClick: () => m.viec('gd_vao', { ban: x.id }) }, { text: 'Từ chối', onClick: () => m.viec('gd_bo', { ban: x.id }) }] })));
      const ds = m.nguoi.filter((n) => n.on && n.id !== m.id && !m.ban.some((x) => x.voi.id === n.id));
      el.append(kit.section({ title: 'Mời giao dịch' }), ...(ds.length ? ds.map((n) => kit.card({ title: n.ten, subtitle: n.canh, buttons: [{ text: 'Mời', onClick: () => moiGiaoDich(n) }] })) : [kit.empty('Trong phòng chưa có ai khác.')]));
    };
    veLai();
    let cu;
    const thoi = [
      m.nghe((loai) => { if (loai !== 'chu' && loai !== 'doc') veLai(); }),
      tt.subscribe(() => { const { run } = tt.state(); const moi = [!!run, run && dangBan(run)].join(); if (moi !== cu) { cu = moi; veLai(); } }),
    ];
    return () => thoi.forEach((f) => f());
  } });

  // Ô nhỏ trong nút Mod: số tin chưa đọc và gói chờ nhận
  const dock = mod.ui.addDock({ id: 'tin', title: 'Giao Lưu', mount(el) {
    const { kit } = tt.ui;
    const ve = () => el.replaceChildren(kit.text(m.trangThai === 'trong' ? `${m.chuaDoc} lời chưa đọc, ${m.goi.length} gói chờ nhận` : 'Chưa vào phòng'), kit.button({ text: 'Mở', kind: 'flat', size: 'sm', onClick: () => mod.ui.openPanel('giao_luu') }));
    ve();
    return m.nghe(ve);
  } });
  const dat = () => dock.setValue(m.trangThai === 'trong' ? String(m.chuaDoc + m.goi.length + m.ban.filter((b) => b.trang === 'moi' && !b.taMoi).length) : '-');
  dat();
  m.nghe(dat);
  return { chonDo, keHang };
}
