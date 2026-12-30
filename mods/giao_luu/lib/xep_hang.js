// Bảng xếp hạng tu vi toàn máy chủ. Chỉ gửi tên và tu vi lên khi người chơi đã bấm Ghi danh; từ đó tự cập nhật khi mạnh lên.
import { nho, layKhoa, so } from './chung.js';
import { dangBan } from './luat.js';
import { daoHieu, THUONG } from './so.js';

const NHIP = 60000; // tu vi nhích từng chút thì mỗi phút gửi một lần; lên cảnh giới thì gửi ngay
const TU_VI = 1e15;

export function xepHang(tt, mod, m) {
  const nghe = new Set();
  const b = { top: undefined, ta: undefined, tong: 0, bac: [], taBac: undefined, choDanh: 0, loi: undefined, dang: false, ghi: nho.doc('ghiDanh', false) };
  let cuoi = { canh: -1, tieu: -1, tu: -1, luc: 0 };
  let hen;
  const bao = () => { for (const f of nghe) f(); };
  const run = () => tt.state().run;
  const cua = (r) => ({ canh: r.nhanVat.canhGioi, tieu: r.nhanVat.tieuCanhGioi, tu: Math.min(TU_VI, Math.max(0, Math.floor(r.nhanVat.tuVi) || 0)) });
  const tenCanh = (x) => { try { return tt.core['kernel/realms'].nameOfRealm(x.canh, x.tieu); } catch { return `Cảnh giới thứ ${x.canh + 1}`; } };

  async function goi(tin) {
    if (b.dang) return false;
    b.dang = true;
    b.loi = undefined;
    bao();
    try {
      const r = await fetch(`${m.may}/xep-hang`, { signal: AbortSignal.timeout(15000), ...(tin ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(tin) } : {}) });
      const kq = await r.json();
      if (!r.ok) throw new Error(kq.loi);
      Object.assign(b, { top: kq.top, ta: kq.ta, tong: kq.tong, bac: kq.bac, taBac: kq.taBac, choDanh: Date.now() + (kq.nghi ?? 0) });
      return kq;
    } catch (e) {
      b.loi = e.name === 'Error' && e.message ? e.message : 'Chưa nối được với máy chủ.';
      return false;
    } finally { b.dang = false; bao(); }
  }
  function gui() {
    clearTimeout(hen);
    hen = undefined;
    const r = run();
    if (!r) return goi();
    cuoi = { ...cua(r), luc: Date.now() };
    return goi({ khoa: layKhoa(), ten: r.nhanVat.ten, ...cua(r), ...suc() });
  }
  const suc = () => { const { hp, st } = m.sucNay(); return { hp, st }; };
  async function khieuChien(x) {
    if (!await mod.ui.confirm({ title: `Khiêu chiến ${x.ten}`, text: `Thắng thì chiếm hạng ${x.bac}, đạo hiệu ${daoHieu(x.bac)}. Thua thì mất khí huyết theo sát thương, từ ${THUONG[1]} tới ${THUONG[3]}.`, ok: 'Khiêu chiến' })) return;
    const kq = await goi({ khoa: layKhoa(), danh: x.ma, ...suc() });
    if (!kq) return;
    tt.ui.toast(kq.tran.thang ? `Thắng ${kq.tran.ten}! Ngươi lên hạng ${so(kq.taBac)}, đạo hiệu ${daoHieu(kq.taBac)}.` : `Ngươi thua ${kq.tran.ten}.`);
    if (!kq.tran.thang) tt.game.modAction(mod.id, 'thua_dau', kq.tran);
  }
  const tai = () => (b.ghi ? gui() : goi());

  tt.subscribe(() => {
    const r = run();
    if (!b.ghi || !m.may || !r || r.tran) return;
    const x = cua(r);
    if (x.canh === cuoi.canh && x.tieu === cuoi.tieu && x.tu === cuoi.tu) return;
    const len = x.canh > cuoi.canh || (x.canh === cuoi.canh && x.tieu > cuoi.tieu);
    const cho = Math.max(len ? 5000 : NHIP, 0) - (Date.now() - cuoi.luc);
    if (hen && !len) return;
    clearTimeout(hen);
    hen = setTimeout(gui, Math.max(500, cho));
  });

  let the = 'tu_vi';
  mod.ui.addPanel({ id: 'xep_hang', title: 'Bảng Xếp Hạng', mount(el) {
    const { kit } = tt.ui;
    const o = (css, ...con) => { const e = document.createElement('div'); e.style.cssText = css; e.append(...con); return e; };
    const dong = (hang, x, ta) => o(`display:flex;gap:10px;align-items:baseline;padding:7px 4px;border-bottom:1px solid var(--vien-hud);${ta ? 'background:color-mix(in srgb, var(--vang-kim) 28%, transparent)' : ''}`,
      o('width:2.4em;text-align:right;flex-shrink:0', kit.text({ text: so(hang), bold: true, tone: hang <= 3 ? 'red' : 'plain' })),
      o('flex:1;min-width:0;overflow-wrap:anywhere', kit.text({ text: x.ten, bold: true }), kit.text({ text: tenCanh(x), variant: 'muted', block: true, size: 'sm' })),
      o('flex-shrink:0;text-align:right', kit.text({ text: so(x.tu), size: 'sm' })));
    const dongBac = (x, ban) => o(`padding:7px 4px;border-bottom:1px solid var(--vien-hud);${x.ta ? 'background:color-mix(in srgb, var(--vang-kim) 28%, transparent)' : ''}`,
      o('display:flex;gap:10px;align-items:baseline', o('width:2.4em;text-align:right;flex-shrink:0', kit.text({ text: so(x.bac), bold: true, tone: x.bac <= 3 ? 'red' : 'plain' })),
        o('flex:1;min-width:0;overflow-wrap:anywhere', kit.text({ text: x.ten, bold: true }), kit.text({ text: `${daoHieu(x.bac)}, ${tenCanh(x)}`, variant: 'muted', block: true, size: 'sm' })),
        ...(x.duoc && b.ghi ? [kit.button({ text: 'Đấu', size: 'sm', kind: 'flat', disabled: !!ban, onClick: () => khieuChien(x) })] : [])));
    const veBac = () => {
      const r = run();
      const cho = Math.ceil((b.choDanh - Date.now()) / 60000);
      const ban = b.dang || !r || dangBan(r) ? 'Đang dở việc khác.' : r.nhanVat.thuongThe >= 3 ? 'Đang trọng thương, dưỡng thương rồi hãy đấu.' : cho > 0 ? `${cho} phút nữa mới khiêu chiến tiếp được.` : '';
      el.append(kit.text({ text: 'Khiêu chiến người hơn mình tối đa 10 bậc, thắng thì chiếm chỗ của họ. Đối phương không cần có mặt.', variant: 'muted', block: true }));
      if (b.taBac) el.append(kit.section({ title: `Hạng ${so(b.taBac)}: ${daoHieu(b.taBac)}` }), ...(ban && b.taBac > 1 ? [kit.text({ text: ban, tone: 'red', block: true })] : []));
      else el.append(kit.text({ text: 'Ghi danh để có vị trí trên Thiên Bảng.', block: true }));
      el.append(...(b.bac.length ? b.bac.map((x) => dongBac(x, ban)) : [kit.empty('Chưa ai ghi danh.')]));
    };
    const ve = () => {
      el.replaceChildren(kit.text({ text: 'Xếp theo cảnh giới rồi tới tu vi, giữ kỷ lục cao nhất qua các kiếp. Ghi danh thì mọi người chơi thấy tên và tu vi của ngươi.', variant: 'muted', block: true }));
      if (!m.may) { el.append(kit.empty('Vào phòng Giao Lưu một lần để ghi địa chỉ máy chủ.')); return; }
      const co = !!run();
      el.append(kit.actionBar({ buttons: [
        b.ghi ? { text: 'Gỡ tên', disabled: b.dang, onClick: async () => {
          if (!await mod.ui.confirm({ title: 'Gỡ tên', text: 'Xóa kỷ lục của ngươi khỏi bảng?', ok: 'Gỡ' })) return;
          clearTimeout(hen);
          hen = undefined;
          if (await goi({ khoa: layKhoa(), go: true })) { b.ghi = false; nho.ghi('ghiDanh', false); bao(); }
        } } : { text: co ? 'Ghi danh' : 'Chưa vào kiếp nào', kind: 'primary', disabled: b.dang || !co, onClick: async () => { if (await gui()) { b.ghi = true; nho.ghi('ghiDanh', true); bao(); } } },
        { text: b.dang ? 'Đang tải' : 'Làm mới', disabled: b.dang, onClick: tai }] }));
      if (b.loi) el.append(kit.text({ text: b.loi, tone: 'red', block: true }));
      if (!b.top) return;
      el.append(o('margin:8px 0', kit.segmented({ options: [{ value: 'tu_vi', label: 'Tu vi' }, { value: 'bac', label: 'Thiên Bảng' }], value: the, block: true, size: 'sm', onChange: (v) => { the = v; ve(); } })));
      if (the === 'bac') { veBac(); return; }
      if (b.ta) el.append(kit.section({ title: `Hạng của ngươi: ${so(b.ta.hang)} trên ${so(b.tong)}` }), dong(b.ta.hang, b.ta, true));
      el.append(kit.section({ title: 'Cao thủ thiên hạ' }), ...(b.top.length ? b.top.map((x, i) => dong(i + 1, x, x.ta)) : [kit.empty('Chưa ai ghi danh.')]));
    };
    ve();
    nghe.add(ve);
    if (m.may) tai();
    return () => nghe.delete(ve);
  } });
}
