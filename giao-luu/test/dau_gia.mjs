import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { PhongGiaoLuu } from '../src/phong.js';
import { DG, giaoDau } from '../src/dau_gia.js';

const db = new DatabaseSync(':memory:');
const ds = new Set(); let nay = 1e12; let xuc = 0.5; let hen;
const p = new PhongGiaoLuu({
  hoi: (q, ...a) => db.prepare(q).all(...a), ketNoi: () => [...ds], hen: (x) => { hen = x; },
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
const A = await nguoi('A Chủ', { c: 5, tc: 0, hp: 1000, st: 100 });
const B = await nguoi('B Bán', { c: 5, tc: 0, hp: 1000, st: 100 });
const C = await nguoi('C Mua', { c: 5, tc: 0, hp: 1000, st: 100 });
const D = await nguoi('D Mạnh', { c: 7, tc: 0, hp: 9000, st: 900 });
const mon = (id = 'item.x', n = 1) => ({ lt: 0, mon: [[id, n]] }); const L = (lt) => ({ lt, mon: [] });
const loCua = (o) => o.dau.lo.at(-1);
assert.deepEqual(A.dau, { lo: [] });
assert.match(await B.lam({ t: 'dg_dua', hang: mon(), san: 100 }), /Chưa ai mở/);
assert.match(await A.lam({ t: 'dg_mo', phut: 5 }), /không hợp lệ/);
assert.equal(await A.lam({ t: 'dg_mo', phut: 10 }), 'ok'); assert.match(await B.lam({ t: 'dg_mo', phut: 10 }), /Đang có/);
assert.equal(B.dau.hoi.ten, 'A Chủ'); assert.ok(hen > nay);
for (const x of [{ san: 0 }, { san: 1.5 }, { san: 1e13 }, { hang: L(5) }, { hang: { lt: 1, mon: [['a', 1]] } }, { hang: { lt: 0, mon: [['a', 1], ['b', 1]] } }]) assert.notEqual(await B.lam({ t: 'dg_dua', hang: mon(), san: 100, ...x }), 'ok');
const opDua = randomUUID(); assert.equal(await B.lam({ t: 'dg_dua', hang: mon('item.x', 2), san: 100 }, opDua), 'ok'); await B.lam({ t: 'dg_dua', hang: mon('item.x', 2), san: 100 }, opDua);
assert.equal(C.dau.lo.length, 1); const lo = loCua(C).id;
// ra giá: dưới sàn, bằng giá cũ, tự mua đều bị chặn; bị vượt thì tiền quay về
assert.match(await C.lam({ t: 'dg_ra', lo, hang: L(99) }), /thấp hơn giá trị/); assert.match(await B.lam({ t: 'dg_ra', lo, hang: L(500) }), /của ngươi/);
assert.equal(await C.lam({ t: 'dg_ra', lo, hang: L(100) }), 'ok'); assert.match(await D.lam({ t: 'dg_ra', lo, hang: L(100) }), /bằng hoặc cao hơn/);
assert.equal(await D.lam({ t: 'dg_ra', lo, hang: L(150) }), 'ok'); assert.equal((await C.don('dgtra'))[0].hang.lt, 100);
assert.equal(await C.lam({ t: 'dg_ra', lo, hang: L(205) }), 'ok'); assert.equal((await D.don('dgtra'))[0].hang.lt, 150);
await C.lam({ t: 'dg_ra', lo, hang: L(255) }); assert.equal((await C.don('dgtra'))[0].hang.lt, 205, 'tự nâng giá thì trả lại lần trước');
await B.lam({ t: 'dg_dua', hang: mon('item.e'), san: 1 }); // món không ai mua
for (let i = 0; i < 3; i++) assert.equal(await B.lam({ t: 'dg_dua', hang: mon('item.e'), san: 1 }), 'ok'); assert.match(await B.lam({ t: 'dg_dua', hang: mon('item.e'), san: 1 }), /tối đa 5/);
// trả sát giờ thì hội kéo thêm một phút
nay = hen - 5000; const truoc = hen; await C.lam({ t: 'dg_ra', lo, hang: L(1005) }); await C.don('dgtra'); assert.ok(hen > truoc && hen - nay <= DG.keo);
// tan hội: 10% cho người mở, 90% cho người bán, món ế quay về
nay = hen; p.quet();
assert.equal((await A.don('dghoa'))[0].hang.lt, 100); assert.equal((await B.don('dgban'))[0].hang.lt, 905); assert.equal((await B.don('dgve')).length, 4);
assert.equal(C.dau.hoi, undefined); assert.equal(C.dau.lo.length, 1); assert.equal(loCua(C).trang, 'truy'); assert.equal(C.goi.length, 0, 'món còn trên đường');
assert.match(await C.lam({ t: 'dg_ra', lo, hang: L(5000) }), /xong/);
// thư khiêu chiến
assert.match(await C.lam({ t: 'dg_thu', lo }), /ở tay ngươi|sức chiến đấu/);
const SD = { c: 7, tc: 0, hp: 9000, st: 900 }; const SC = { c: 5, tc: 0, hp: 1000, st: 100 };
assert.equal(await D.lam({ t: 'dg_thu', lo, ...SD }), 'ok'); assert.match(await B.lam({ t: 'dg_thu', lo, ...SC }), /người khác/); assert.match(C.bao.at(-1), /khiêu chiến/);
assert.match(await B.lam({ t: 'dg_dap', lo, danh: true, ...SC }), /Không còn thư/);
assert.equal(await C.lam({ t: 'dg_dap', lo, danh: true, ...SC }), 'ok');
assert.equal(loCua(C).mua, D.id); let [v] = await C.don('thuong'); assert.equal(v.hang.ly, 'thu'); assert.ok(v.hang.mat > 80 && v.hang.muc === 3); assert.equal(D.goi.length, 0);
// người vừa mất món được đòi lại một lần, thua thì mang thương thêm; không trả lời thì hết hạn tự đánh
assert.equal(await C.lam({ t: 'dg_thu', lo, ...SC }), 'ok'); nay = hen; p.quet(); assert.equal(loCua(C).mua, D.id); assert.equal((await C.don('thuong')).length, 1);
assert.match(await C.lam({ t: 'dg_thu', lo, ...SC }), /một lần/);
// nhường món thì không ai bị thương
assert.equal(await B.lam({ t: 'dg_thu', lo, ...SC }), 'ok'); await D.lam({ t: 'dg_dap', lo, danh: false }); assert.equal(loCua(C).mua, B.id); assert.equal(D.goi.length + B.goi.length, 0);
// thư gửi sát giờ: đánh xong mới giao món, giao đúng một lần
nay = hen - 1000 - 2000; assert.equal(await A.lam({ t: 'dg_thu', lo, ...SD }), 'ok'); nay += 5000; p.quet(); assert.equal(A.dau.lo.length, 1);
nay = hen; p.quet(); assert.equal(A.dau.lo.length, 0); assert.deepEqual((await A.don('dgduoc'))[0].hang, mon('item.x', 2)); assert.equal(hen, undefined); p.quet(); assert.equal(A.goi.length, 0);
// giao đấu: ngang sức thì thương nhẹ hơn áp đảo, số xấu không làm hỏng
const d1 = giaoDau({ hp: 100, st: 10 }, { hp: 100, st: 10 }, () => 0.5); const d2 = giaoDau({ hp: 1e15, st: 1e15 }, { hp: 1, st: 1 }, () => 0.5);
assert.ok(!d1.thang && d1.mat < 40, JSON.stringify(d1)); assert.deepEqual(d2, { thang: true, mat: 90 }); assert.ok(giaoDau({ hp: 1e9, st: 1 }, { hp: 1e9, st: 1 }, () => 0.5).mat <= 90);
let n = 0; for (let i = 0; i < 400; i++) if (giaoDau({ hp: 100, st: 10 }, { hp: 100, st: 10 }, Math.random).thang) n++; assert.ok(n > 150 && n < 250, `ngang sức: ${n}/400`);
console.log('ĐẤU GIÁ OK');
