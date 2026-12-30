// Luật của một phòng giao lưu, không phụ thuộc Cloudflare để chạy thử được bằng Node.
// Đồ gửi đi rời túi người gửi trước rồi nằm ở đây thành "gói" cho tới khi người nhận báo đã cất.
// Mỗi lệnh có mã riêng và kết quả được nhớ lại: gửi trùng do rớt mạng không làm nhân đôi đồ.
import { BANG_DAU_GIA, LENH_DAU_GIA, dsDau, gioToi, quet } from './dau_gia.js';

export const TOI_DA = { ketNoi: 100, chu: 200, luuChu: 100, mon: 5, so: 9999, linhThach: 1e12, cho: 100, choMoiNguoi: 10, goiMoiNguoi: 50, loiMoi: 10, byte: 4096 };
export const NGHI = { ke: 10 * 60e3, nan: 30 * 60e3 }; // kẻ cướp nghỉ tay, nạn nhân được yên
const NGAY = 864e5;
const TU_CHOI = Symbol('từ chối');

export const duongPhong = (p) => /^\/phong\/([a-z0-9-]{4,32})$/.exec(p)?.[1];
export const tuChoi = (chu) => { throw Object.assign(new Error(chu), { [TU_CHOI]: true }); };
export const sach = (s, n) => String(s ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').trim().slice(0, n);
/** Tên công khai là băm của khóa bí mật: không cần đăng ký, không ai mạo nhận được. */
export async function bamKhoa(khoa) {
  const bam = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(khoa));
  return [...new Uint8Array(bam)].slice(0, 10).map((x) => x.toString(16).padStart(2, '0')).join('');
}
const nguyen = (x, max) => Number.isSafeInteger(x) && x >= 0 && x <= max;

/** Kiểm món hàng { lt, mon: [[id, số]] }; `rong` cho phép không có gì. */
export function kiemDo(d, rong = false) {
  const lt = d?.lt ?? 0;
  const mon = d?.mon ?? [];
  if (!nguyen(lt, TOI_DA.linhThach) || !Array.isArray(mon) || mon.length > TOI_DA.mon) tuChoi('Món hàng không hợp lệ.');
  const ids = new Set();
  for (const m of mon) {
    if (!Array.isArray(m) || m.length !== 2 || typeof m[0] !== 'string' || !/^[a-z0-9_.~]{1,80}$/.test(m[0]) || !nguyen(m[1], TOI_DA.so) || !m[1] || ids.has(m[0])) tuChoi('Món hàng không hợp lệ.');
    ids.add(m[0]);
  }
  if (!rong && !lt && !mon.length) tuChoi('Chưa chọn món nào.');
  return JSON.stringify({ lt, mon: mon.map(([id, n]) => [id, n]) });
}

// Áp chế: hơn kém bao nhiêu đại cảnh giới (tiểu cảnh giới tính phần mười). Hai bản ở máy chủ và mod phải giống nhau, test/cuop.mjs đối chiếu.
const kep = (x, a, b) => Math.min(b, Math.max(a, Math.round(x)));
export const apChe = (x, y) => (x.c * 10 + x.tc - y.c * 10 - y.tc) / 10;
export const TI_LE = {
  ban: (d) => kep(5 + 5 * d, 5, 30), // giao dịch: bên cao hơn trở mặt
  cuop: (d) => kep(50 + 15 * d, 5, 95), // ra tay cướp, d âm khi kẻ cướp yếu hơn
  mat: (d) => kep(20 + 14 * Math.max(0, d), 20, 90), // khí huyết bên thua mất
  muc: (mat) => (mat < 40 ? 1 : mat < 70 ? 2 : 3), // thương nhẹ, thương nặng, trọng thương
  phan: (d) => kep(5 + 3 * d, 5, 20), // linh thạch bị cướp
};

export class PhongGiaoLuu {
  /** kho: { hoi(sql, ...a) → hàng[], giaoDich(f), ketNoi() → ws[] } */
  constructor(kho, gio = Date.now, xuc = Math.random) {
    this.kho = kho;
    this.gio = gio;
    this.xuc = xuc;
    this.nhip = new WeakMap(); // ws → { luong, luc }: chống dội tin
    for (const q of [
      'CREATE TABLE IF NOT EXISTS nguoi (id TEXT PRIMARY KEY, ten TEXT, canh TEXT, luc INTEGER)',
      'CREATE TABLE IF NOT EXISTS chu (stt INTEGER PRIMARY KEY AUTOINCREMENT, ai TEXT, ten TEXT, canh TEXT, chu TEXT, luc INTEGER)',
      'CREATE TABLE IF NOT EXISTS goi (id TEXT PRIMARY KEY, den TEXT, tu TEXT, ten TEXT, kieu TEXT, hang TEXT, luc INTEGER)',
      'CREATE TABLE IF NOT EXISTS rao (id TEXT PRIMARY KEY, ai TEXT, ten TEXT, den TEXT, ban TEXT, doi TEXT, luc INTEGER)',
      'CREATE TABLE IF NOT EXISTS lenh (ma TEXT PRIMARY KEY, loi TEXT, luc INTEGER)',
      // bàn giao dịch: a mời b. so tăng mỗi lần một bên đổi đồ; khóa chỉ có hiệu lực với đúng số đó
      "CREATE TABLE IF NOT EXISTS ban (id TEXT PRIMARY KEY, a TEXT, b TEXT, trang TEXT, so INTEGER, ha TEXT, hb TEXT, ka INTEGER, kb INTEGER, na INTEGER, nb INTEGER, luc INTEGER)",
      // tu vi để tính áp chế; bản mod cũ không gửi lên thì không có dòng ở đây, không cướp cũng không bị cướp
      'CREATE TABLE IF NOT EXISTS suc (id TEXT PRIMARY KEY, c INTEGER, tc INTEGER, cuop INTEGER, bi INTEGER, hp INTEGER, st INTEGER)',
      // cướp thành mà đồ còn nằm trong túi nạn nhân: máy của nạn nhân nộp lên sau
      'CREATE TABLE IF NOT EXISTS no (id TEXT PRIMARY KEY, ke TEXT, nan TEXT, phan INTEGER, vat INTEGER, luc INTEGER)',
      ...BANG_DAU_GIA,
      'CREATE INDEX IF NOT EXISTS goi_den ON goi (den)',
    ]) kho.hoi(q);
  }

  id(ws) { return ws.deserializeAttachment()?.id; }
  gui(ws, tin) { try { ws.send(JSON.stringify(tin)); } catch { /* đã rớt */ } }
  moi(f) { for (const ws of this.kho.ketNoi()) { const id = this.id(ws); if (id) f(ws, id); } }

  dsNguoi(tru) {
    const on = new Set();
    this.moi((ws, id) => { if (ws !== tru) on.add(id); });
    return this.kho.hoi('SELECT n.id, ten, canh, c, tc FROM nguoi n LEFT JOIN suc s ON s.id = n.id ORDER BY luc DESC LIMIT 200').map((n) => ({ ...n, on: on.has(n.id) }));
  }
  dsCho(id) {
    return this.kho.hoi("SELECT id, ai, ten, den, ban, doi FROM rao WHERE den = '' OR den = ? OR ai = ? ORDER BY luc DESC", id, id)
      .map((r) => ({ ...r, ban: JSON.parse(r.ban), doi: JSON.parse(r.doi) }));
  }
  dsGoi(id) {
    return this.kho.hoi('SELECT id, tu, ten, kieu, hang FROM goi WHERE den = ? ORDER BY luc LIMIT 100', id).map((g) => ({ ...g, hang: JSON.parse(g.hang) }));
  }
  dsBan(id) {
    const on = new Set();
    this.moi((_, x) => on.add(x));
    return this.kho.hoi('SELECT * FROM ban WHERE a = ? OR b = ? ORDER BY luc', id, id).map((g) => {
      const [t, h] = g.a === id ? ['a', 'b'] : ['b', 'a'];
      const ben = (x) => ({ hang: JSON.parse(g[`h${x}`]), khoa: !!g[`k${x}`], nop: !!g[`n${x}`] });
      const n = this.kho.hoi('SELECT id, ten, canh FROM nguoi WHERE id = ?', g[h])[0];
      return { id: g.id, trang: g.trang, taMoi: t === 'a', so: g.so, nguy: this.nguy(id, g[h]), ta: ben(t), ho: ben(h), voi: { ...n, on: on.has(g[h]) } };
    });
  }
  suc(id) { return this.kho.hoi('SELECT * FROM suc WHERE id = ?', id)[0]; }
  /** Phần trăm bàn giao dịch hóa thành cướp: dương là id bị cướp, âm là id đi cướp, 0 là ngang sức. */
  nguy(id, ho) {
    const [a, b] = [this.suc(id), this.suc(ho)];
    const d = a && b ? apChe(b, a) : 0;
    return d && Math.sign(d) * TI_LE.ban(Math.abs(d));
  }
  /** Ghi vết thương thành một gói để người đang vắng cũng nhận được. ly: gd (bị trở mặt), cuop (bị cướp), hut (đi cướp mà thua). */
  thuong(ma, den, tu, ly) {
    const mat = TI_LE.mat(apChe(this.suc(tu), this.suc(den)));
    this.bo(ma, den, tu, 'thuong', JSON.stringify({ lt: 0, mon: [], mat, muc: TI_LE.muc(mat), ly }));
  }
  dsNo(id) { return this.kho.hoi('SELECT id, phan, vat FROM no WHERE nan = ? ORDER BY luc LIMIT 20', id); }
  baoRieng(ai, tin) { this.moi((ws, id) => { if (id === ai) this.gui(ws, tin); }); }
  datSuc(id, { c, tc, hp, st }) {
    if (!nguyen(c, 99) || !nguyen(tc, 9)) { this.kho.hoi('DELETE FROM suc WHERE id = ?', id); return; }
    this.kho.hoi('INSERT INTO suc VALUES (?, ?, ?, 0, 0, NULL, NULL) ON CONFLICT (id) DO UPDATE SET c = excluded.c, tc = excluded.tc', id, c, tc);
    if (nguyen(hp, 1e15) && nguyen(st, 1e15) && hp && st) this.kho.hoi('UPDATE suc SET hp = ?, st = ? WHERE id = ?', hp, st, id);
  }
  baoBan(...ai) { this.moi((ws, id) => { if (ai.includes(id)) this.gui(ws, { t: 'ban', ban: this.dsBan(id) }); }); }
  baoNguoi(tru) { const nguoi = this.dsNguoi(tru); this.moi((ws) => { if (ws !== tru) this.gui(ws, { t: 'nguoi', nguoi }); }); }
  baoCho() { this.moi((ws, id) => this.gui(ws, { t: 'cho', cho: this.dsCho(id) })); }
  baoGoi(...ai) { this.moi((ws, id) => { if (ai.includes(id)) this.gui(ws, { t: 'goi', goi: this.dsGoi(id) }); }); }

  roi(ws) {
    const id = this.id(ws);
    if (!id) return;
    let con = false;
    this.moi((w, x) => { if (w !== ws && x === id) con = true; });
    if (!con) for (const g of this.kho.hoi("SELECT * FROM ban WHERE a = ? AND trang = 'moi'", id)) { this.dongBan(g); this.baoBan(g.b); }
    this.baoNguoi(ws);
  }

  /** Mỗi kết nối: tối đa 20 tin dồn, hồi 2 tin mỗi giây. */
  doi(ws) {
    const nay = this.gio();
    const n = this.nhip.get(ws) ?? { luong: 20, luc: nay };
    n.luong = Math.min(20, n.luong + (nay - n.luc) / 500);
    n.luc = nay;
    this.nhip.set(ws, n);
    if (n.luong < 1) return false;
    n.luong--;
    return true;
  }

  /** Tan hội, giao món, đánh thư quá hạn; gọi theo hẹn giờ và trước mỗi tin. */
  quet() { quet(this); this.kho.hen?.(gioToi(this)); }

  async nhan(ws, chuoi) {
    if (chuoi === 'ping') { ws.send('pong'); return; }
    let tin;
    try { if (typeof chuoi !== 'string' || chuoi.length > TOI_DA.byte) throw 0; tin = JSON.parse(chuoi); } catch { ws.close(1008, 'Tin không hợp lệ'); return; }
    this.quet();
    const id = this.id(ws);
    if (tin?.t === 'vao' && !id) { await this.vao(ws, tin); return; }
    if (!id || !tin) { ws.close(1008, 'Chưa vào phòng'); return; }
    if (tin.t === 'nhan') { // báo đã cất gói vào túi: không tính vào giới hạn nhịp
      this.kho.hoi('DELETE FROM goi WHERE id = ? AND den = ?', String(tin.goi), id);
      this.gui(ws, { t: 'goi', goi: this.dsGoi(id) });
      return;
    }
    if (!this.doi(ws)) { this.gui(ws, { t: 'cham', op: tin.op, viec: tin.t }); return; }
    if (tin.t === 'noi') this.noi(id, tin);
    else if (tin.t === 'canh') { // lên hay tụt cảnh giới giữa chừng
      this.kho.hoi('UPDATE nguoi SET canh = ? WHERE id = ?', sach(tin.canh, 40), id);
      this.datSuc(id, tin);
      this.baoNguoi();
      for (const b of this.dsBan(id)) this.baoBan(id, b.voi.id);
    }
    else if (Object.hasOwn(BAN, tin.t)) this.viecBan(ws, id, tin);
    else this.lenh(ws, id, tin);
  }

  async vao(ws, tin) {
    if (typeof tin.khoa !== 'string' || !/^[0-9a-f]{64}$/.test(tin.khoa)) { ws.close(1008, 'Khóa không hợp lệ'); return; }
    const id = await bamKhoa(tin.khoa);
    const nay = this.gio();
    this.kho.hoi('INSERT INTO nguoi VALUES (?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET ten = excluded.ten, canh = excluded.canh, luc = excluded.luc', id, sach(tin.ten, 24) || 'Vô Danh', sach(tin.canh, 40), nay);
    this.datSuc(id, tin);
    this.kho.hoi('DELETE FROM no WHERE luc < ?', nay - 90 * NGAY);
    this.kho.hoi('DELETE FROM suc WHERE id NOT IN (SELECT id FROM nguoi)');
    this.kho.hoi('DELETE FROM lenh WHERE luc < ?', nay - 90 * NGAY);
    this.kho.hoi('DELETE FROM nguoi WHERE luc < ? AND id NOT IN (SELECT ai FROM rao) AND id NOT IN (SELECT den FROM goi)', nay - 90 * NGAY);
    ws.serializeAttachment({ id });
    this.kho.giaoDich(() => { for (const g of this.kho.hoi('SELECT * FROM ban WHERE luc < ?', nay - NGAY)) this.dongBan(g); });
    const chu = this.kho.hoi('SELECT stt, ai, ten, canh, chu, luc FROM chu ORDER BY stt DESC LIMIT 50').reverse();
    this.gui(ws, { t: 'chao', id, nguoi: this.dsNguoi(), chu, cho: this.dsCho(id), goi: this.dsGoi(id), ban: this.dsBan(id), no: this.dsNo(id), dau: dsDau(this) });
    this.baoNguoi();
  }

  noi(id, tin) {
    const chu = sach(tin.chu, TOI_DA.chu);
    if (!chu) return;
    const [{ ten, canh }] = this.kho.hoi('SELECT ten, canh FROM nguoi WHERE id = ?', id);
    const [m] = this.kho.hoi('INSERT INTO chu (ai, ten, canh, chu, luc) VALUES (?, ?, ?, ?, ?) RETURNING stt, ai, ten, canh, chu, luc', id, ten, canh, chu, this.gio());
    this.kho.hoi('DELETE FROM chu WHERE stt <= ?', m.stt - TOI_DA.luuChu);
    this.moi((ws) => this.gui(ws, { t: 'chu', chu: m }));
  }

  /** Bỏ bàn giao dịch; ai đã nộp đồ thì đồ quay về người đó. */
  dongBan(g) {
    this.kho.hoi('DELETE FROM ban WHERE id = ?', g.id);
    for (const [x, y] of [['a', 'b'], ['b', 'a']]) if (g[`n${x}`]) this.bo(`${g.id}:tra-${x}`, g[x], g[y], 'gdtra', g[`h${x}`]);
  }

  /** Việc trên bàn giao dịch không động tới đồ thật: mời, nhận lời, đặt đồ, khóa, mở khóa, hủy. */
  viecBan(ws, id, tin) {
    let ai;
    try { this.kho.giaoDich(() => { ai = BAN[tin.t](this, id, tin); }); } catch (e) {
      if (!e[TU_CHOI]) throw e;
      this.gui(ws, { t: 'bao', chu: e.message });
      this.baoBan(id);
      return;
    }
    this.baoBan(...ai);
    this.baoGoi(...ai);
  }

  /** Lệnh có chuyển đồ: tang, rao, mua, huy, tra, gd_nop, cuop, nop_cuop, dg_*. Làm trọn hoặc không làm gì, kết quả nhớ theo mã lệnh. */
  lenh(ws, id, tin) {
    if (typeof tin.op !== 'string' || !/^[0-9a-f-]{16,40}$/.test(tin.op)) return;
    const ma = `${id}:${tin.op}`;
    const cu = this.kho.hoi('SELECT loi FROM lenh WHERE ma = ?', ma)[0];
    if (cu) { this.gui(ws, { t: 'xong', op: tin.op, loi: cu.loi || undefined }); return; }
    let loi = '';
    let sau;
    const nho = () => this.kho.hoi('INSERT INTO lenh VALUES (?, ?, ?)', ma, loi, this.gio());
    try {
      this.kho.giaoDich(() => {
        if (!Object.hasOwn(LENH, tin.t)) tuChoi('Lệnh không hợp lệ.');
        sau = LENH[tin.t](this, id, tin, ma);
        nho();
      });
    } catch (e) {
      if (!e[TU_CHOI]) throw e; // lỗi máy chủ: không nhớ kết quả, để lệnh được gửi lại
      loi = e.message;
      nho();
    }
    this.gui(ws, { t: 'xong', op: tin.op, loi: loi || undefined });
    sau?.();
    this.kho.hen?.(gioToi(this));
  }

  ten(id) { return this.kho.hoi('SELECT ten FROM nguoi WHERE id = ?', id)[0]?.ten; }
  bo(ma, den, tu, kieu, hang) { this.kho.hoi('INSERT INTO goi VALUES (?, ?, ?, ?, ?, ?, ?)', ma, den, tu, this.ten(tu) ?? '', kieu, hang, this.gio()); }
}

const dem = (p, sql, ...a) => p.kho.hoi(sql, ...a)[0].n;
const dangGiao = (p, id) => dem(p, "SELECT COUNT(*) n FROM ban WHERE trang = 'mo' AND (a = ? OR b = ?)", id, id) > 0;
const layBan = (p, id, ma, trang) => {
  const g = p.kho.hoi('SELECT * FROM ban WHERE id = ? AND (a = ? OR b = ?)', String(ma), id, id)[0];
  if (!g || (trang && g.trang !== trang)) tuChoi('Bàn giao dịch này đã đóng.');
  return { g, x: g.a === id ? 'a' : 'b', y: g.a === id ? 'b' : 'a' };
};
const RONG = '{"lt":0,"mon":[]}';

const BAN = {
  gd_moi(p, id, { den }) {
    if (typeof den !== 'string' || den === id || !p.ten(den)) tuChoi('Không tìm thấy người muốn giao dịch.');
    let on = false;
    p.moi((_, x) => { on ||= x === den; });
    if (!on) tuChoi('Người này đang vắng.');
    if (dangGiao(p, id)) tuChoi('Ngươi đang giao dịch với người khác.');
    if (dangGiao(p, den)) tuChoi('Người này đang giao dịch với người khác.');
    if (dem(p, 'SELECT COUNT(*) n FROM ban WHERE (a = ? AND b = ?) OR (a = ? AND b = ?)', id, den, den, id)) tuChoi('Hai bên đã có lời mời giao dịch.');
    if (dem(p, 'SELECT COUNT(*) n FROM ban WHERE b = ?', den) >= TOI_DA.loiMoi) tuChoi('Người này đang có quá nhiều lời mời.');
    // mỗi người chỉ mời một người một lúc: lời mời cũ tự rút
    const cu = p.kho.hoi("SELECT * FROM ban WHERE a = ? AND trang = 'moi'", id);
    for (const g of cu) p.dongBan(g);
    p.kho.hoi("INSERT INTO ban VALUES (?, ?, ?, 'moi', 0, ?, ?, 0, 0, 0, 0, ?)", crypto.randomUUID(), id, den, RONG, RONG, p.gio());
    return [id, den, ...cu.map((g) => g.b)];
  },
  gd_vao(p, id, { ban }) {
    const { g, x } = layBan(p, id, ban, 'moi');
    if (x !== 'b') tuChoi('Đang chờ đối phương nhận lời.');
    if (dangGiao(p, g.a) || dangGiao(p, id)) tuChoi('Một trong hai bên đang giao dịch với người khác.');
    p.kho.hoi("UPDATE ban SET trang = 'mo', luc = ? WHERE id = ?", p.gio(), g.id);
    return [g.a, g.b];
  },
  gd_dat(p, id, { ban, hang }) {
    const { g, x } = layBan(p, id, ban, 'mo');
    if (g.ka && g.kb) tuChoi('Hai bên đã chốt, không đổi đồ được nữa.');
    const h = kiemDo(hang, true);
    // đổi đồ thì cả hai phải xác nhận lại
    if (h !== g[`h${x}`]) p.kho.hoi(`UPDATE ban SET h${x} = ?, so = so + 1, ka = 0, kb = 0, luc = ? WHERE id = ?`, h, p.gio(), g.id);
    return [g.a, g.b];
  },
  gd_khoa(p, id, { ban, so }) {
    const { g, x } = layBan(p, id, ban, 'mo');
    if (so !== g.so) tuChoi('Đồ trên bàn vừa thay đổi, xem lại rồi hãy xác nhận.');
    if (g.ha === RONG && g.hb === RONG) tuChoi('Trên bàn chưa có món nào.');
    p.kho.hoi(`UPDATE ban SET k${x} = 1, luc = ? WHERE id = ?`, p.gio(), g.id);
    return [g.a, g.b];
  },
  gd_mo(p, id, { ban }) {
    const { g, x } = layBan(p, id, ban, 'mo');
    if (g.ka && g.kb) tuChoi('Hai bên đã chốt rồi.');
    p.kho.hoi(`UPDATE ban SET k${x} = 0 WHERE id = ?`, g.id);
    return [g.a, g.b];
  },
  gd_bo(p, id, { ban }) {
    const { g } = layBan(p, id, ban);
    p.dongBan(g);
    return [g.a, g.b];
  },
};

const LENH = {
  ...LENH_DAU_GIA,
  /** Hai bên đã khóa: mỗi bên nộp đồ thật. Đủ cả hai thì đổi chủ trong cùng một giao dịch. */
  gd_nop(p, id, { ban, hang }) {
    const { g, x, y } = layBan(p, id, ban, 'mo');
    if (!g.ka || !g.kb || g[`n${x}`]) tuChoi('Giao dịch chưa được hai bên xác nhận.');
    if (kiemDo(hang, true) !== g[`h${x}`]) tuChoi('Đồ nộp không khớp đồ trên bàn.');
    const xong = g[`n${y}`] || g[`h${y}`] === RONG;
    let ke;
    if (xong) {
      p.kho.hoi('DELETE FROM ban WHERE id = ?', g.id);
      const nguy = p.nguy(g.a, g.b);
      const nan = nguy > 0 ? 'a' : 'b';
      if (nguy && g[`h${nan}`] !== RONG && p.xuc() * 100 < Math.abs(nguy)) {
        // bên cao tu vi trở mặt: lấy hết đồ trên bàn, bên kia mất đồ và mang thương
        const kia = nan === 'a' ? 'b' : 'a';
        ke = g[kia];
        p.bo(`${g.id}:cuop`, ke, g[nan], 'cuop', g[`h${nan}`]);
        if (g[`h${kia}`] !== RONG) p.bo(`${g.id}:tra-${kia}`, ke, g[nan], 'gdtra', g[`h${kia}`]);
        p.thuong(`${g.id}:thuong`, g[nan], ke, 'gd');
      } else for (const [tu, den] of [['a', 'b'], ['b', 'a']]) if (g[`h${tu}`] !== RONG) p.bo(`${g.id}:${tu}`, g[den], g[tu], 'gd', g[`h${tu}`]);
    } else p.kho.hoi(`UPDATE ban SET n${x} = 1 WHERE id = ?`, g.id);
    return () => { if (xong) p.moi((ws, i) => { if (i === g.a || i === g.b) p.gui(ws, { t: 'gdxong', ban: g.id, ke }); }); p.baoBan(g.a, g.b); p.baoGoi(g.a, g.b); };
  },
  /** Ra tay cướp người đang ở trong phòng. Thành thì máy nạn nhân nộp đồ sau bằng nop_cuop, thua thì kẻ cướp mang thương. */
  cuop(p, id, { den }, ma) {
    const nay = p.gio();
    const ta = p.suc(id);
    const ho = typeof den === 'string' && den !== id ? p.suc(den) : undefined;
    let on = false;
    p.moi((_, x) => { on ||= x === den; });
    if (!ta || !ho) tuChoi('Không cướp được người này.');
    if (!on) tuChoi('Người này đang vắng.');
    const con = (luc, cho) => Math.ceil((luc + cho - nay) / 60e3);
    if (con(ta.cuop, NGHI.ke) > 0) tuChoi(`Vừa ra tay xong, ${con(ta.cuop, NGHI.ke)} phút nữa mới cướp tiếp được.`);
    if (con(ho.bi, NGHI.nan) > 0) tuChoi(`Người này vừa bị cướp, ${con(ho.bi, NGHI.nan)} phút nữa mới động vào được.`);
    const d = apChe(ta, ho);
    const thang = p.xuc() * 100 < TI_LE.cuop(d);
    p.kho.hoi('UPDATE suc SET cuop = ? WHERE id = ?', nay, id);
    p.kho.hoi('UPDATE suc SET bi = ? WHERE id = ?', nay, den);
    if (thang) {
      p.kho.hoi('INSERT INTO no VALUES (?, ?, ?, ?, ?, ?)', ma, id, den, TI_LE.phan(d), d >= 1 ? 1 : 0, nay);
      p.thuong(`${ma}:thuong`, den, id, 'cuop');
    } else p.thuong(`${ma}:thuong`, id, den, 'hut');
    return () => {
      p.baoRieng(id, { t: 'bao', chu: thang ? `Ngươi đánh gục ${p.ten(den)}, đang lục túi.` : `${p.ten(den)} đánh lui ngươi.` });
      if (thang) p.baoRieng(den, { t: 'no', no: p.dsNo(den) }); else p.baoRieng(den, { t: 'bao', chu: `${p.ten(id)} định cướp ngươi nhưng bị đánh lui.` });
      p.baoGoi(id, den);
    };
  },
  nop_cuop(p, id, { ma: no, hang }, ma) {
    const n = p.kho.hoi('SELECT * FROM no WHERE id = ? AND nan = ?', String(no), id)[0];
    if (!n) tuChoi('Món nợ này đã xong.');
    const h = kiemDo(hang, true);
    p.kho.hoi('DELETE FROM no WHERE id = ?', n.id);
    if (h !== RONG) p.bo(`${ma}:cuop`, n.ke, id, 'cuop', h);
    return () => { if (h === RONG) p.baoRieng(n.ke, { t: 'bao', chu: `Túi của ${p.ten(id)} trống trơn, cướp hụt.` }); p.baoGoi(n.ke); };
  },
  tang(p, id, { den, hang }, ma) {
    const h = kiemDo(hang);
    if (den === id) tuChoi('Không tự tặng mình được.');
    if (typeof den !== 'string' || !p.ten(den)) tuChoi('Không tìm thấy người nhận trong phòng.');
    if (dem(p, 'SELECT COUNT(*) n FROM goi WHERE den = ?', den) >= TOI_DA.goiMoiNguoi) tuChoi('Người này còn quá nhiều gói chưa nhận.');
    p.bo(ma, den, id, 'tang', h);
    return () => p.baoGoi(den);
  },
  rao(p, id, { hang, doi, den = '' }, ma) {
    const ban = kiemDo(hang);
    const gia = kiemDo(doi);
    if (typeof den !== 'string' || den === id || (den && !p.ten(den))) tuChoi('Không tìm thấy người muốn giao dịch.');
    if (dem(p, 'SELECT COUNT(*) n FROM rao WHERE ai = ?', id) >= TOI_DA.choMoiNguoi) tuChoi(`Mỗi người chỉ treo được ${TOI_DA.choMoiNguoi} món.`);
    if (dem(p, 'SELECT COUNT(*) n FROM rao') >= TOI_DA.cho) tuChoi('Chợ đã kín chỗ.');
    p.kho.hoi('INSERT INTO rao VALUES (?, ?, ?, ?, ?, ?, ?)', ma, id, p.ten(id), den, ban, gia, p.gio());
    return () => p.baoCho();
  },
  mua(p, id, { rao, hang }, ma) {
    const r = p.kho.hoi("SELECT * FROM rao WHERE id = ? AND (den = '' OR den = ?)", String(rao), id)[0];
    if (!r) tuChoi('Món này đã có người đổi hoặc đã được rút về.');
    if (r.ai === id) tuChoi('Đây là món của ngươi.');
    if (kiemDo(hang) !== r.doi) tuChoi('Đồ đưa ra không khớp giá đã treo.');
    p.kho.hoi('DELETE FROM rao WHERE id = ?', r.id);
    p.bo(`${ma}:a`, id, r.ai, 'doi', r.ban);
    p.bo(`${ma}:b`, r.ai, id, 'doi', r.doi);
    return () => { p.baoCho(); p.baoGoi(id, r.ai); };
  },
  huy(p, id, { rao }, ma) {
    const r = p.kho.hoi('SELECT * FROM rao WHERE id = ? AND ai = ?', String(rao), id)[0];
    if (!r) tuChoi('Món này đã được đổi hoặc đã rút về.');
    p.kho.hoi('DELETE FROM rao WHERE id = ?', r.id);
    p.bo(ma, id, id, 'rut', r.ban);
    return () => { p.baoCho(); p.baoGoi(id); };
  },
  tra(p, id, { goi }, ma) {
    const g = p.kho.hoi("SELECT * FROM goi WHERE id = ? AND den = ? AND kieu = 'tang'", String(goi), id)[0];
    if (!g) tuChoi('Không còn gói này.');
    p.kho.hoi('DELETE FROM goi WHERE id = ?', g.id);
    p.bo(ma, g.tu, id, 'tra', g.hang);
    return () => p.baoGoi(id, g.tu);
  },
};
