// Đấu Giá Hội toàn máy chủ: một phòng riêng, nối riêng với phòng Giao Lưu.
import { dangBan } from './luat.js';
import { THUONG } from './so.js';
import { so } from './chung.js';

const o = (css, ...con) => { const e = document.createElement('div'); e.style.cssText = css; e.append(...con); return e; };
const PHUT = [10, 30, 60];

export function dauGia(tt, mod, d, { chonDo, keHang }) {
  const giaTri = (h) => Math.max(1, Math.ceil(h.mon.reduce((t, [id, n]) => t + (tt.content.items.get(id)?.gia ?? 0) * n, 0)));
  const canhCua = (id) => d.nguoi.find((n) => n.id === id)?.canh ?? '';

  /** Ô nhập linh thạch, sàn thay đổi được. */
  function oGia(dau) {
    let v = dau;
    const el = tt.ui.kit.input({ type: 'number', min: 1, value: String(dau), addonAfter: 'linh thạch', onChange: (x) => { v = Math.floor(Number(x)) || 0; } });
    return { el, lay: () => v, dat: (x) => { v = x; el.update({ value: String(x) }); } };
  }
  function moDua() {
    let c;
    let g;
    const { kit } = tt.ui;
    kit.modal({ title: 'Đưa vật phẩm lên đấu giá', size: 'sm', mount(el) {
      const ghi = kit.text({ text: 'Chọn một món trong túi.', variant: 'muted', block: true });
      g = oGia(1);
      c = chonDo(true, undefined, (h) => { if (h.mon.length) { g.dat(giaTri(h)); ghi.update({ text: `Giá trị ${so(giaTri(h))} linh thạch, giá khởi điểm không được thấp hơn.` }); } }, { toiDa: 1, coLt: false });
      el.append(kit.text({ text: 'Món rời túi ngay. Bán được thì ngươi nhận 90%, người mở hội hưởng 10% hoa hồng. Không ai mua thì món quay về.', variant: 'muted', block: true }), c.el, kit.section({ title: 'Giá khởi điểm' }), g.el, ghi);
    }, buttons: [{ text: 'Đưa lên', kind: 'primary', onClick: () => {
      const h = c.lay();
      if (!h.mon.length) { tt.ui.toast('Chưa chọn món nào.'); return false; }
      if (g.lay() < giaTri(h)) { tt.ui.toast(`Giá khởi điểm không được thấp hơn giá trị món: ${so(giaTri(h))}.`); return false; }
      return d.lenh({ t: 'dg_dua', hang: h, san: g.lay() }, h);
    } }, { text: 'Thôi' }] });
  }
  function moRa(l) {
    const it = Math.max(l.san, l.gia ? l.gia + Math.max(1, Math.ceil(l.gia / 100)) : 0);
    let g;
    const { kit } = tt.ui;
    kit.modal({ title: 'Ra giá', size: 'sm', mount(el) {
      g = oGia(it);
      el.append(kit.text({ text: `${keHang(l.hang)}. ${l.gia ? `${l.tenMua} đang trả ${so(l.gia)} linh thạch.` : `Giá khởi điểm ${so(l.san)} linh thạch.`} Linh thạch rời túi ngay, có người trả cao hơn thì quay về.`, block: true }), g.el);
    }, buttons: [{ text: 'Ra giá', kind: 'primary', onClick: () => {
      const lt = g.lay();
      if (lt < l.san || lt <= l.gia) { tt.ui.toast(`Phải trả ít nhất ${so(Math.max(l.san, l.gia + 1))} linh thạch.`); return false; }
      return d.lenh({ t: 'dg_ra', lo: l.id, hang: { lt, mon: [] } }, { lt, mon: [] });
    } }, { text: 'Thôi' }] });
  }

  mod.ui.addPanel({ id: 'dau_gia', title: 'Đấu Giá Hội', mount(el) {
    const { kit } = tt.ui;
    let phut = 30;
    let dongHo = []; // [phần tử, hạn, câu]
    const gio = (han, cau) => { const t = kit.text({ text: '', variant: 'muted', block: true }); dongHo.push([t, han, cau]); return t; };
    const chay = () => { for (const [t, han, cau] of dongHo) { const s = Math.max(0, Math.ceil((han - Date.now()) / 1000)); t.update({ text: `${cau} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }); } };
    const hinh = (h) => o('display:flex;gap:8px;align-items:center;margin-bottom:4px', ...h.mon.map(([id]) => (tt.content.items.has(id) ? kit.itemIcon({ id, size: 32 }) : '')), o('flex:1;min-width:0;overflow-wrap:anywhere', kit.text({ text: keHang(h), bold: true })));
    const khung = (...con) => o('border:1px solid var(--vien-hud);padding:10px;margin:8px 0', ...con);

    function ve() {
      const { run } = tt.state();
      dongHo = [];
      el.replaceChildren();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      if (d.trangThai === 'ngoai') {
        el.append(kit.text({ text: 'Hội chung cho cả máy chủ. Ai vào cũng đưa đồ lên và ra giá được, trả cao nhất thì được món.', block: true }),
          kit.text({ text: 'Tan hội còn 10 phút truy đuổi: người khác gửi thư khiêu chiến để đoạt món. Người thua mất khí huyết theo sát thương, nặng nhất là trọng thương, không chết. Người dự hội thấy tên và cảnh giới của ngươi.', variant: 'muted', block: true }),
          kit.actionBar({ buttons: [{ text: 'Vào hội', kind: 'primary', onClick: () => d.vao(d.may, d.phong) }] }));
        if (d.loi) el.append(kit.text({ text: d.loi, tone: 'red', block: true }));
        return;
      }
      if (d.trangThai === 'noi') { el.append(kit.text(d.loi ?? 'Đang vào hội.'), kit.actionBar({ buttons: [{ text: 'Rời hội', onClick: () => d.ra() }] })); return; }
      const ban = dangBan(run);
      const { hoi, lo } = d.dau;
      const dangGui = (id) => d.dangGui().some((l) => l.noi === d.noiNay() && l.tin.lo === id);
      const nut = (id, text, onClick, chan, kind) => ({ text: ban ? 'Đang dở việc khác' : dangGui(id) ? 'Đang gửi' : chan || text, disabled: !!(ban || dangGui(id) || chan), onClick, ...(kind ? { kind } : {}) });
      const roi = { text: 'Rời hội', onClick: () => d.ra() };
      if (hoi) {
        el.append(kit.text({ text: `${hoi.ten} mở hội, hưởng 10% giá chốt.`, block: true }), gio(hoi.het, 'Tan hội sau'),
          kit.actionBar({ buttons: [{ text: ban ? 'Đang dở việc khác' : 'Đưa đồ lên', kind: 'primary', disabled: ban, onClick: moDua }, roi] }));
      } else {
        el.append(kit.text({ text: 'Chưa có hội nào đang mở. Người mở hội hưởng 10% giá chốt của mọi món.', block: true }),
          o('margin:8px 0', kit.segmented({ options: PHUT.map((x) => ({ value: String(x), label: `${x} phút` })), value: String(phut), block: true, size: 'sm', onChange: (v) => { phut = +v; } })),
          kit.actionBar({ buttons: [{ text: ban ? 'Đang dở việc khác' : 'Mở hội', kind: 'primary', disabled: ban, onClick: () => d.lenh({ t: 'dg_mo', phut }) }, roi] }));
      }
      const cho = d.goi.length;
      if (cho) el.append(kit.text({ text: ban ? `Có ${cho} gói chờ, xong việc đang dở sẽ vào túi.` : `Có ${cho} gói chưa nhận được vì thiếu mod.`, variant: 'hint', block: true }));

      const truy = lo.filter((l) => l.trang === 'truy');
      if (truy.length) {
        el.append(kit.section({ title: 'Đang bị truy đuổi' }), ...truy.map((l) => {
          const ta = l.mua === d.id;
          return khung(hinh(l.hang), kit.text({ text: ta ? 'Đang ở tay ngươi.' : `Đang ở tay ${l.tenMua}${canhCua(l.mua) ? `, ${canhCua(l.mua)}` : ''}.`, block: true }), gio(l.het, 'Về tới nơi an toàn sau'),
            ...(l.thu ? [kit.text({ text: l.thu === d.id ? 'Thư khiêu chiến đã tới, chờ đối phương trả lời.' : `${l.tenThu}${canhCua(l.thu) ? `, ${canhCua(l.thu)},` : ''} gửi thư khiêu chiến.`, tone: 'red', block: true }), gio(l.han, 'Không trả lời thì tự giao đấu sau')] : []),
            ...(ta && l.thu ? [kit.actionBar({ buttons: [nut(l.id, 'Ứng chiến', () => d.lenh({ t: 'dg_dap', lo: l.id, danh: true, ...d.sucNay() }), '', 'primary'), nut(l.id, 'Nhường món', () => d.lenh({ t: 'dg_dap', lo: l.id, danh: false }))] })]
              : !ta && !l.thu ? [kit.actionBar({ buttons: [nut(l.id, 'Gửi thư khiêu chiến', async () => {
                if (await mod.ui.confirm({ title: 'Khiêu chiến', text: `Thắng ${l.tenMua} thì đoạt ${keHang(l.hang)}. Thua thì ngươi mất khí huyết theo sát thương, từ ${THUONG[1]} tới ${THUONG[3]}.`, ok: 'Gửi thư' })) d.lenh({ t: 'dg_thu', lo: l.id, ...d.sucNay() });
              }, l.da.includes(d.id) ? 'Đã khiêu chiến' : run.nhanVat.thuongThe >= 3 ? 'Đang trọng thương' : '')] })] : []));
        }));
      }
      if (hoi) {
        const ds = lo.filter((l) => l.trang === 'ban');
        el.append(kit.section({ title: 'Vật phẩm đấu giá' }), ...(ds.length ? ds.map((l) => khung(hinh(l.hang),
          kit.text({ text: `Của ${l.ai === d.id ? 'ngươi' : l.ten}. Giá khởi điểm ${so(l.san)}.`, variant: 'muted', block: true }),
          kit.text({ text: l.gia ? `${l.mua === d.id ? 'Ngươi' : l.tenMua} đang trả ${so(l.gia)} linh thạch.` : 'Chưa ai ra giá.', tone: l.mua === d.id ? 'green' : 'plain', block: true }),
          ...(l.ai === d.id ? [] : [kit.actionBar({ buttons: [nut(l.id, l.mua === d.id ? 'Trả cao hơn' : 'Ra giá', () => moRa(l), l.hang.mon.every(([id]) => tt.content.items.has(id)) ? '' : 'Thiếu mod', l.mua === d.id ? undefined : 'primary')] })]))) : [kit.empty('Chưa có món nào.')]));
      }
      chay();
    }
    ve();
    const tuiNay = () => { const r = tt.state().run; return [r?.active, r?.tran, r?.modData?.giao_luu, r?.nhanVat.thuongThe]; };
    let tui = tuiNay();
    const nhip = setInterval(chay, 1000);
    const thoi = [d.nghe((loai) => { if (loai !== 'chu' && loai !== 'doc') ve(); }), tt.subscribe(() => { const x = tuiNay(); if (x.some((v, i) => v !== tui[i])) { tui = x; ve(); } })];
    return () => { clearInterval(nhip); thoi.forEach((f) => f()); };
  } });
}
