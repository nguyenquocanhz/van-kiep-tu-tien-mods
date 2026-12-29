// Số quá dài trên giao diện được viết gọn: 1,28 tỷ · 45,1 nghìn tỷ · 1,28×10²⁸.
// Game in thẳng số ở nhiều chỗ khác nhau nên phải sửa trên chữ đã hiện; giá trị tính toán giữ nguyên.
const MU = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const DON_VI = [[1e15, 'triệu tỷ'], [1e12, 'nghìn tỷ'], [1e9, 'tỷ']];
const TU = 1e9; // dưới một tỷ để nguyên cho dễ tính giá mua bán
// Thanh chỉ số chỉ đủ chỗ cho khoảng 19 chữ "a / b" nên viết ngắn hơn và rút gọn từ một triệu
const THANH = '.hud-thanh';
const DON_VI_NGAN = [[1e9, 'tỷ'], [1e6, 'tr']];

// 1.234.567.890(,5) hoặc 1,234,567,890(.5) · 1234567890(.5) · 1.28e+28
const MAU = /(?<![\w.,])(?:\d{1,3}(?:\.\d{3}){2,}(?:,\d+)?|\d{1,3}(?:,\d{3}){2,}(?:\.\d+)?|\d+(?:[.,]\d+)?e\+\d+|\d{7,}(?:[.,]\d+)?)(?![\w]|[.,]\d)/g;
const BO_QUA = 'script,style,textarea,pre,code,[contenteditable="true"]';

function doc(s) {
  if (s.includes('e+')) return Number(s.replace(',', '.'));
  if (/^\d{1,3}(\.\d{3}){2,}/.test(s)) return Number(s.replaceAll('.', '').replace(',', '.'));
  if (/^\d{1,3}(,\d{3}){2,}/.test(s)) return Number(s.replaceAll(',', ''));
  return Number(s.replace(',', '.'));
}

// Làm tròn xuống để không hiện nhiều hơn số đang có
function catLe(x, le) {
  const k = 10 ** le;
  return String(Math.floor(x * k + 1e-11) / k).replace('.', ',');
}
const baSo = (x) => catLe(x, x >= 100 ? 0 : x >= 10 ? 1 : 2);

export function gon(n, ngan = false) {
  if (!Number.isFinite(n) || n < (ngan ? 1e6 : TU)) return undefined;
  if (n < (ngan ? 1e12 : 1e18)) {
    const [moc, ten] = (ngan ? DON_VI_NGAN : DON_VI).find(([m]) => n >= m);
    return `${baSo(n / moc)} ${ten}`;
  }
  const [so, mu] = n.toExponential(12).split('e+');
  return `${catLe(Number(so), ngan ? 1 : 2)}×10${[...mu].map((c) => MU[c]).join('')}`;
}

export const gonChu = (chu, ngan) => chu.replace(MAU, (s) => gon(doc(s), ngan) ?? s);

// Nhật ký trận tô đậm "+26 sát thương" nên cắt đôi "4.73e+26": ghép lại vào mảnh sau
function ghepManh(nut) {
  const dau = /(?<![\w.,])(\d+(?:[.,]\d+)?e)$/.exec(nut.data);
  let sau = dau && nut.nextSibling;
  while (sau && sau.nodeType !== Node.TEXT_NODE) sau = sau.firstChild;
  const mu = sau && /^\+\d+/.exec(sau.data);
  const so = mu && gon(doc(dau[1] + mu[0]));
  if (!so) return;
  nut.data = nut.data.slice(0, dau.index);
  sau.data = so + sau.data.slice(mu[0].length);
}

export function ngheSoDai() {
  const sua = (nut) => {
    ghepManh(nut);
    const cu = nut.data;
    if (cu.length < 5 || !/\d{7}|\d[.,]\d{3}[.,]\d{3}|e\+/.test(cu)) return;
    if (nut.parentElement?.closest(BO_QUA)) return;
    const moi = gonChu(cu, !!nut.parentElement?.closest(THANH));
    if (moi !== cu) nut.data = moi;
  };
  const duyet = (goc) => {
    if (goc.nodeType === Node.TEXT_NODE) return sua(goc);
    if (goc.nodeType !== Node.ELEMENT_NODE) return;
    const w = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) sua(w.currentNode);
  };
  duyet(document.body);
  new MutationObserver((ds) => {
    for (const d of ds) d.type === 'characterData' ? sua(d.target) : d.addedNodes.forEach(duyet);
  }).observe(document.body, { childList: true, characterData: true, subtree: true });
}
