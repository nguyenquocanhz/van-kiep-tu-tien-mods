import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { PhongGiaoLuu, NGHI, TI_LE, apChe } from '../src/phong.js';
import * as mod from '../../mods/giao_luu/lib/so.js';

// công thức hiện cho người chơi phải đúng bằng công thức máy chủ dùng
for (let c = 0; c < 100; c += 3) for (let t = 0; t < 4; t++) {
  const x = { c, tc: t }; const y = { c: 40, tc: 1 }; const d = apChe(x, y);
  assert.equal(d, mod.apChe(x, y));
  for (const k of Object.keys(TI_LE)) assert.equal(TI_LE[k](d), mod.TI_LE[k](d), k);
}
assert.deepEqual([0, 1, 2, 3, 9].map((d) => TI_LE.muc(TI_LE.mat(d))), [1, 1, 2, 2, 3]);

const db = new DatabaseSync(':memory:');
// phòng đã chạy từ bản trước: bảng cũ còn nguyên, bảng mới tự thêm
db.exec("CREATE TABLE nguoi (id TEXT PRIMARY KEY, ten TEXT, canh TEXT, luc INTEGER); INSERT INTO nguoi VALUES ('cu', 'Người cũ', 'Kim Đan', 1e12)");
const ds = new Set(); let nay = 1e12; let xuc = 0;
const p = new PhongGiaoLuu({
  hoi: (q, ...a) => db.prepare(q).all(...a), ketNoi: () => [...ds],
  giaoDich: (f) => { db.exec('BEGIN'); try { f(); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; } },
}, () => nay, () => xuc);
async function nguoi(ten, suc) {
  let nho; const o = { xong: {}, bao: [] };
  o.ws = { serializeAttachment: (x) => { nho = x; }, deserializeAttachment: () => nho, close: () => { o.dong = true; },
    send: (s) => { const m = JSON.parse(s); if (m.t === 'chao') Object.assign(o, m); else if (m.t === 'xong') o.xong[m.op] = m.loi ?? 'ok'; else if (m.t === 'bao') o.bao.push(m.chu); else if (m.t === 'gdxong') o.gdxong = m; else o[m.t] = m[m.t]; } };
  ds.add(o.ws); o.gui = (x) => { nay += 2000; return p.nhan(o.ws, JSON.stringify(x)); };
  o.lam = async (x, op = randomUUID()) => { await o.gui({ op, ...x }); return o.xong[op]; };
  o.don = async (kieu) => { const g = o.goi.filter((x) => x.kieu === kieu); for (const x of g) await o.gui({ t: 'nhan', goi: x.id }); return g; };
  o.khoa = ten.charCodeAt(0).toString(16).padStart(64, '0');
  await o.gui({ t: 'vao', khoa: o.khoa, ten, canh: 'x', ...suc });
  return o;
}
const A = await nguoi('Ác Bá', { c: 7, tc: 0 });
const B = await nguoi('Bé Con', { c: 5, tc: 0 });
const C = await nguoi('Cũ Kỹ'); // bản 1.0.0, không gửi tu vi
assert.equal(A.nguoi.length, 4);

async function giaoDich(x, y, hx, hy) {
  await x.gui({ t: 'gd_moi', den: y.id }); const ban = y.ban[0].id; await y.gui({ t: 'gd_vao', ban });
  await x.gui({ t: 'gd_dat', ban, hang: hx }); await y.gui({ t: 'gd_dat', ban, hang: hy });
  const nguy = [x.ban[0].nguy, y.ban[0].nguy]; const { so } = x.ban[0];
  await x.gui({ t: 'gd_khoa', ban, so }); await y.gui({ t: 'gd_khoa', ban, so });
  if (hx.lt) assert.equal(await x.lam({ t: 'gd_nop', ban, hang: hx }), 'ok');
  if (hy.lt) assert.equal(await y.lam({ t: 'gd_nop', ban, hang: hy }), 'ok');
  return nguy;
}
const H = (lt) => ({ lt, mon: [] });
// xúc xắc 0: bên cao trở mặt, giữ đồ mình và lấy đồ bên kia
assert.deepEqual(await giaoDich(A, B, H(10), H(99)), [-15, 15]);
assert.equal(A.gdxong.ke, A.id);
assert.equal((await A.don('cuop'))[0].hang.lt, 99); assert.equal((await A.don('gdtra'))[0].hang.lt, 10);
let [v] = await B.don('thuong'); assert.deepEqual([v.hang.ly, v.hang.mat, v.hang.muc, v.ten], ['gd', 48, 2, 'Ác Bá']); assert.equal(B.goi.length, 0); assert.equal(A.goi.length, 0);
// đảo thứ tự mời và nộp vẫn đúng bên
await giaoDich(B, A, H(99), H(10)); assert.equal((await A.don('cuop'))[0].hang.lt, 99); assert.equal((await A.don('gdtra')).length, 1); assert.equal((await B.don('thuong')).length, 1);
// bên thấp không đặt gì thì không có gì để cướp
await giaoDich(A, B, H(10), H(0)); assert.equal(A.gdxong.ke, undefined); assert.equal((await B.don('gd'))[0].hang.lt, 10);
// xúc xắc cao: giao dịch thường
xuc = 0.15; await giaoDich(A, B, H(10), H(99)); assert.equal((await A.don('gd'))[0].hang.lt, 99); assert.equal((await B.don('gd'))[0].hang.lt, 10); xuc = 0;
// người dùng bản cũ không dính tới cướp
assert.deepEqual(await giaoDich(A, C, H(1), H(2)), [0, 0]); assert.equal((await C.don('gd')).length, 1); await A.don('gd');
assert.match(await A.lam({ t: 'cuop', den: C.id }), /Không cướp được/); assert.match(await C.lam({ t: 'cuop', den: A.id }), /Không cướp được/);

// ra tay cướp thành: gửi trùng không cướp hai lần
const op = randomUUID(); assert.equal(await A.lam({ t: 'cuop', den: B.id }, op), 'ok'); await A.lam({ t: 'cuop', den: B.id }, op);
assert.deepEqual(B.no.map((n) => [n.phan, n.vat]), [[11, 1]]); assert.equal((await B.don('thuong'))[0].hang.ly, 'cuop');
assert.match(await C.lam({ t: 'nop_cuop', ma: B.no[0].id, hang: H(1) }), /đã xong/);
// nạn nhân vào lại vẫn còn nợ, nộp một lần là hết
await B.gui({ t: 'noi', chu: 'a' }); ds.delete(B.ws); p.roi(B.ws); const B2 = await nguoi('Bé Con', { c: 5, tc: 0 }); assert.equal(B2.no.length, 1);
const loot = { lt: 55, mon: [['item.hoan_hon_dan', 1]] }; assert.equal(await B2.lam({ t: 'nop_cuop', ma: B2.no[0].id, hang: loot }), 'ok');
assert.deepEqual((await A.don('cuop'))[0].hang, loot); assert.match(await B2.lam({ t: 'nop_cuop', ma: B2.no[0].id, hang: loot }), /đã xong/);
// nghỉ tay và được yên
assert.match(await A.lam({ t: 'cuop', den: B2.id }), /mới cướp tiếp/); nay += NGHI.ke; assert.match(await A.lam({ t: 'cuop', den: B2.id }), /vừa bị cướp/); nay += NGHI.nan;
// yếu đi cướp mạnh: thua thì mang thương, mục tiêu không mất gì
xuc = 0.2; assert.equal(await B2.lam({ t: 'cuop', den: A.id }), 'ok'); [v] = await B2.don('thuong'); assert.deepEqual([v.hang.ly, v.hang.mat], ['hut', 48]); assert.equal(A.no.length, 0); assert.equal(A.goi.length, 0); assert.match(A.bao.at(-1), /đánh lui/);
// túi trống
xuc = 0; nay += NGHI.nan; await A.lam({ t: 'cuop', den: B2.id }); await B2.lam({ t: 'nop_cuop', ma: B2.no[0].id, hang: H(0) }); assert.match(A.bao.at(-1), /trống trơn/);
// lên cảnh giới giữa chừng, và số bậy thì coi như không có tu vi
await B2.gui({ t: 'canh', canh: 'Mới', c: 9, tc: 0 }); assert.equal(A.nguoi.find((n) => n.id === B2.id).c, 9);
await B2.gui({ t: 'canh', canh: 'Mới', c: 1e9, tc: 0 }); assert.equal(A.nguoi.find((n) => n.id === B2.id).c, null);
ds.delete(B2.ws); p.roi(B2.ws); nay += NGHI.nan; assert.match(await A.lam({ t: 'cuop', den: B2.id }), /Không cướp được/);
assert.match(await A.lam({ t: 'cuop', den: A.id }), /Không cướp được/);
console.log('CƯỚP OK');
