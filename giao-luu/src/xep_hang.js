// Bảng xếp hạng tu vi chung cho cả máy chủ. Mỗi người một dòng, giữ kỷ lục cao nhất qua các kiếp.
// Thiên Bảng là thứ tự riêng: ghi danh thì đứng cuối, khiêu chiến thắng người trên thì chiếm chỗ người đó.
import { TI_LE, bamKhoa, sach } from './phong.js';
import { giaoDau } from './dau_gia.js';

export const HANG = { hien: 50, giu: 1000, canh: 99, tieu: 9, tuVi: 1e15, nhip: 5000, moiIp: 10, gio: 36e5, tam: 10, nghi: 10 * 60e3 };
const la = (x, max) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const loi = (status, chu) => ({ status, body: { loi: chu } });
const XEP = 'canh DESC, tieu DESC, tu DESC, luc ASC, id ASC';

export class BangXepHang {
  constructor(kho, gio = Date.now, xuc = Math.random) {
    this.xuc = xuc;
    this.kho = kho;
    this.gio = gio;
    this.nhip = new Map(); // id → lần ghi gần nhất
    this.ip = new Map(); // địa chỉ mạng → { tu, so }: chặn một máy ghi hàng loạt tên; chỉ nằm trong bộ nhớ
    kho.hoi('CREATE TABLE IF NOT EXISTS hang (id TEXT PRIMARY KEY, ten TEXT, canh INTEGER, tieu INTEGER, tu INTEGER, luc INTEGER, vt INTEGER, hp INTEGER, st INTEGER, danh INTEGER DEFAULT 0)');
    kho.hoi('CREATE INDEX IF NOT EXISTS hang_xep ON hang (canh DESC, tieu DESC, tu DESC, luc ASC, id ASC)');
  }

  xem(id) {
    const cot = 'ten, canh, tieu, tu';
    const top = this.kho.hoi(`SELECT id, ${cot} FROM hang ORDER BY ${XEP} LIMIT ?`, HANG.hien).map(({ id: ai, ...r }) => ({ ...r, ...(ai === id ? { ta: true } : {}) }));
    const tong = this.kho.hoi('SELECT COUNT(*) n FROM hang')[0].n;
    const ta = id && this.kho.hoi(`SELECT ${cot}, hang FROM (SELECT *, ROW_NUMBER() OVER (ORDER BY ${XEP}) hang FROM hang) WHERE id = ?`, id)[0];
    // Thiên Bảng: đầu bảng, và những người ngay trên mình để khiêu chiến
    const cuaTa = id && this.vi(id);
    const bac = this.kho.hoi(`SELECT * FROM (SELECT id ma, ${cot}, ROW_NUMBER() OVER (ORDER BY vt) bac FROM hang) WHERE bac <= ? OR bac BETWEEN ? AND ? ORDER BY bac`, HANG.hien, (cuaTa ?? 0) - HANG.tam, cuaTa ?? 0)
      .map((r) => ({ ...r, ...(r.ma === id ? { ta: true } : cuaTa && r.bac < cuaTa && r.bac >= cuaTa - HANG.tam ? { duoc: true } : {}) }));
    const nghi = id ? Math.max(0, (this.kho.hoi('SELECT danh FROM hang WHERE id = ?', id)[0]?.danh ?? 0) + HANG.nghi - this.gio()) : 0;
    return { status: 200, body: { top, tong, bac, ...(ta ? { ta } : {}), ...(cuaTa ? { taBac: cuaTa, nghi } : {}) } };
  }

  vi(id) { return this.kho.hoi('SELECT bac FROM (SELECT id, ROW_NUMBER() OVER (ORDER BY vt) bac FROM hang) WHERE id = ?', id)[0]?.bac; }
  datSuc(id, { hp, st }) { if (hp && st && la(hp, 1e15) && la(st, 1e15)) this.kho.hoi('UPDATE hang SET hp = ?, st = ? WHERE id = ?', hp, st, id); }

  /** Khiêu chiến người trên Thiên Bảng, đối phương không cần có mặt: đánh theo sức lần cuối họ báo lên. */
  khieuChien(id, tin) {
    const nay = this.gio();
    const [ta] = this.kho.hoi('SELECT * FROM hang WHERE id = ?', id);
    const [ho] = this.kho.hoi('SELECT * FROM hang WHERE id = ?', String(tin.danh));
    if (!ta) return loi(400, 'Ghi danh trước rồi mới khiêu chiến được.');
    if (!ho || ho.vt >= ta.vt) return loi(400, 'Người này không còn đứng trên ngươi.');
    if (this.vi(id) - this.vi(ho.id) > HANG.tam) return loi(400, `Chỉ khiêu chiến được người hơn mình trong vòng ${HANG.tam} bậc.`);
    const con = ta.danh + HANG.nghi - nay;
    if (con > 0) return loi(429, `Vừa đấu xong, ${Math.ceil(con / 60e3)} phút nữa mới khiêu chiến tiếp được.`);
    this.datSuc(id, tin);
    const [{ hp, st }] = this.kho.hoi('SELECT hp, st FROM hang WHERE id = ?', id);
    if (!hp) return loi(400, 'Chưa đọc được sức chiến đấu của ngươi.');
    const tran = ho.hp ? giaoDau({ hp, st }, ho, this.xuc) : { thang: true, mat: 20 };
    if (tran.thang) {
      this.kho.hoi('UPDATE hang SET vt = vt + 1 WHERE vt >= ? AND vt < ?', ho.vt, ta.vt);
      this.kho.hoi('UPDATE hang SET vt = ? WHERE id = ?', ho.vt, id);
    }
    this.kho.hoi('UPDATE hang SET danh = ? WHERE id = ?', nay, id);
    const kq = this.xem(id);
    kq.body.tran = { ten: ho.ten, thang: tran.thang, ...(tran.thang ? {} : { mat: tran.mat, muc: TI_LE.muc(tran.mat) }) };
    return kq;
  }

  /** tin: { khoa, ten, canh, tieu, tu } để ghi danh, { khoa, go: true } để gỡ tên, { khoa, danh: mã, hp, st } để khiêu chiến. */
  async ghi(tin, ip = '') {
    if (typeof tin?.khoa !== 'string' || !/^[0-9a-f]{64}$/.test(tin.khoa)) return loi(400, 'Khóa không hợp lệ.');
    const id = await bamKhoa(tin.khoa);
    const nay = this.gio();
    if (tin.go === true) { this.kho.hoi('DELETE FROM hang WHERE id = ?', id); this.nhip.delete(id); return this.xem(); }
    if (tin.danh !== undefined) return this.khieuChien(id, tin);
    if (!la(tin.canh, HANG.canh) || !la(tin.tieu, HANG.tieu) || !la(tin.tu, HANG.tuVi)) return loi(400, 'Tu vi không hợp lệ.');
    if (nay - (this.nhip.get(id) ?? -Infinity) < HANG.nhip) return this.xem(id);
    const cu = this.kho.hoi('SELECT canh, tieu, tu FROM hang WHERE id = ?', id)[0];
    if (!cu) {
      if (this.ip.size > 5000) this.ip.clear();
      const m = this.ip.get(ip);
      const dem = m && nay - m.tu < HANG.gio ? m : { tu: nay, so: 0 };
      if (dem.so >= HANG.moiIp) return loi(429, 'Mạng này vừa ghi danh quá nhiều người, lát nữa hãy thử lại.');
      dem.so++;
      this.ip.set(ip, dem);
    }
    if (this.nhip.size > 5000) this.nhip.clear();
    this.nhip.set(id, nay);
    const hon = !cu || tin.canh - cu.canh || tin.tieu - cu.tieu || tin.tu - cu.tu;
    if (hon === true || hon > 0) {
      this.kho.hoi('INSERT INTO hang (id, ten, canh, tieu, tu, luc, vt) VALUES (?, ?, ?, ?, ?, ?, (SELECT COALESCE(MAX(vt), 0) + 1 FROM hang)) ON CONFLICT (id) DO UPDATE SET ten = excluded.ten, canh = excluded.canh, tieu = excluded.tieu, tu = excluded.tu, luc = excluded.luc', id, sach(tin.ten, 24) || 'Vô Danh', tin.canh, tin.tieu, tin.tu, nay);
      if (!cu) this.kho.hoi(`DELETE FROM hang WHERE id IN (SELECT id FROM hang ORDER BY ${XEP} LIMIT -1 OFFSET ?)`, HANG.giu);
    }
    this.datSuc(id, tin);
    return this.xem(id);
  }

  async xuLy(method, chuoi, ip) {
    if (method === 'GET') return this.xem();
    if (method !== 'POST') return loi(405, 'Không hỗ trợ.');
    let tin;
    try { if (chuoi.length > 1024) throw 0; tin = JSON.parse(chuoi); } catch { return loi(400, 'Tin không hợp lệ.'); }
    return this.ghi(tin, ip);
  }
}
