// Nhiều nhân vật trên một máy: mỗi nhân vật có bộ save và danh tính máy chủ riêng, mỗi tab chọn một người.
// Nhân vật gốc dùng đúng các khóa save của game; nhân vật thêm dùng khóa đó kèm đuôi "@gl:<mã>".
import { CHUNG, KHOA_TAB, NV, chung, ne } from './chung.js';

const LOAI = ['tu-tien:run', 'tu-tien:meta'];
const duoi = (id) => `@gl:${id}`;

/** Trước khi game nạp save: cho tab này đọc và ghi save của nhân vật đã chọn. */
export function doiSave(mod) {
  if (!NV) return;
  const cua = (k) => (LOAI.some((l) => k === l || k.startsWith(`${l}:`)) ? k + duoi(NV) : k);
  const kho = { getItem: (k) => localStorage.getItem(cua(k)), setItem: (k, v) => localStorage.setItem(cua(k), v), removeItem: (k) => localStorage.removeItem(cua(k)) };
  mod.patch('services/saveStorage', 'saveStorage', (goc) => () => { const g = goc(); return g === localStorage ? kho : g; });
  // mốc lùi năm của game là kho chung, chỉ để nhân vật gốc dùng, kẻo khôi phục nhầm người
  mod.patch('game/rollback', 'markYear', () => () => {});
  mod.patch('game/rollback', 'clearYearMarks', () => () => Promise.resolve());
  mod.patch('game/rollback', 'listYearMarks', () => () => Promise.resolve([]));
  // cùng nhân vật ghi từ tab khác: báo cho game khóa save như với nhân vật gốc
  addEventListener('storage', (e) => { if (e.storageArea === localStorage && LOAI.some((l) => e.key === l + duoi(NV))) dispatchEvent(new StorageEvent('storage', { key: e.key.slice(0, -duoi(NV).length) })); });
}

const CHU_NE = ne && `${ne} đang mở ở tab khác nên tab này là nhân vật khác.`;

export function bangNhanVat(tt, mod) {
  const ds = () => { const d = chung.doc('nhanVat', {}); return d && typeof d === 'object' ? d : {}; };
  const ghi = (f) => { const d = ds(); f(d); chung.ghi('nhanVat', d); };
  const chep = () => {
    const n = tt.state().run?.nhanVat;
    const moi = n ? { ten: n.ten, canh: tt.core['kernel/realms'].nameOfRealm(n.canhGioi, n.tieuCanhGioi) } : undefined;
    const cu = ds()[NV];
    if (moi ? cu?.ten !== moi.ten || cu.canh !== moi.canh : !cu) ghi((d) => { d[NV] = moi ?? {}; });
  };
  const xoaSave = (id) => { for (const k of Object.keys(localStorage)) if (k.endsWith(duoi(id)) && k.startsWith('tu-tien:') || k.startsWith(`${CHUNG}@${id}:`)) localStorage.removeItem(k); };

  function chon(id) {
    if (tt.game.saveAllNow?.() === false) { tt.ui.toast('Chưa ghi xong save, thử lại sau.'); return; }
    sessionStorage.setItem(CHUNG + 'nv', id);
    chung.ghi('nvCuoi', id);
    location.reload();
  }
  async function dangMo() {
    const k = await navigator.locks?.query();
    return new Set((k?.held ?? []).filter((x) => x.name.startsWith(KHOA_TAB)).map((x) => x.name.slice(KHOA_TAB.length)));
  }

  const mount = (el) => {
    const { kit } = tt.ui;
    let con = true;
    const ve = async () => {
      chep();
      const mo = await dangMo();
      if (!con) return;
      const d = ds();
      const ban = !!(tt.state().run?.tran);
      el.replaceChildren(
        kit.text({ text: 'Mỗi nhân vật có kiếp, túi đồ, điểm luân hồi và danh tính riêng trên máy chủ. Mở thêm tab rồi chọn người khác thì hai tab là hai người chơi.', variant: 'muted', block: true }),
        ...(ne ? [kit.text({ text: CHU_NE, tone: 'red', block: true })] : []),
        ...Object.entries({ '': {}, ...d }).map(([id, n]) => {
          const day = id === NV;
          return kit.card({
            title: n.ten ?? 'Chưa vào kiếp nào', subtitle: [n.canh, id ? '' : 'nhân vật gốc'].filter(Boolean).join(', '), ...(day ? { stamp: 'Tab này' } : {}),
            buttons: day ? [] : [{ text: mo.has(id) ? 'Đang mở ở tab khác' : ban ? 'Đang trong trận' : 'Chọn', disabled: mo.has(id) || ban, onClick: () => chon(id) },
              ...(id ? [{ text: 'Xóa', disabled: mo.has(id), onClick: async () => {
                if (!await mod.ui.confirm({ title: `Xóa ${n.ten ?? 'nhân vật'}`, text: 'Mất hẳn kiếp, điểm luân hồi và mọi gói đang chờ của nhân vật này, không lấy lại được. Muốn gỡ khỏi Bảng Xếp Hạng thì vào nhân vật này gỡ tên trước.', ok: 'Xóa' })) return;
                if ((await dangMo()).has(id)) { tt.ui.toast('Nhân vật này vừa được mở ở tab khác.'); return; }
                xoaSave(id);
                ghi((x) => { delete x[id]; });
                ve();
              } }] : [])],
          });
        }),
        kit.actionBar({ buttons: [{ text: ban ? 'Đang trong trận' : 'Tạo nhân vật mới', kind: 'primary', disabled: ban, onClick: () => {
          const id = crypto.randomUUID().slice(0, 8);
          ghi((x) => { x[id] = {}; });
          chon(id);
        } }] }));
    };
    ve();
    return () => { con = false; };
  };
  mod.ui.addPanel({ id: 'nhan_vat', title: 'Nhân Vật', mount });

  // Chưa vào kiếp thì game không có nút Mod: đặt một nút ở góc để còn đổi về nhân vật khác
  let goc;
  const canhGoc = () => {
    const can = !tt.state().run && Object.keys(ds()).length > 1;
    if (!can) { goc?.go(); goc = undefined; return; }
    if (goc) return;
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;top:8px;right:8px;z-index:250;width:min(300px,calc(100vw - 16px));max-height:80vh;overflow:auto;display:flex;flex-direction:column;align-items:flex-end;gap:6px';
    const bang = document.createElement('div');
    bang.style.cssText = 'width:100%;box-sizing:border-box;padding:12px;background:#f3ead6;color:#2b2118;border:1px solid #8a1c1c;display:none';
    let dong;
    const bat = () => {
      if (dong) { dong(); dong = undefined; bang.style.display = 'none'; } else { bang.style.display = 'block'; dong = mount(bang); }
    };
    o.append(tt.ui.kit.button({ text: 'Đổi nhân vật', onClick: bat }), bang);
    document.body.append(o);
    if (ne) bat();
    goc = { go() { dong?.(); o.remove(); } };
  };
  chep();
  canhGoc();
  tt.subscribe(() => { chep(); canhGoc(); });
  if (ne) setTimeout(() => tt.ui.toast(CHU_NE), 1500);
}
