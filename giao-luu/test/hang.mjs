import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { BangXepHang, HANG } from '../src/xep_hang.js';

const db = new DatabaseSync(':memory:');
let nay = 1e6;
const b = new BangXepHang({ hoi: (q, ...a) => db.prepare(q).all(...a) }, () => nay);
const khoa = (i) => i.toString(16).padStart(64, '0');
const ghi = async (i, canh, tieu, tu, ten = `N${i}`, ip = `ip${i}`) => { nay += HANG.nhip; return b.xuLy('POST', JSON.stringify({ khoa: khoa(i), ten, canh, tieu, tu }), ip); };
await ghi(1, 5, 2, 100); await ghi(2, 5, 3, 1); await ghi(3, 6, 0, 0); await ghi(4, 5, 2, 200);
let r = await ghi(5, 5, 2, 100);
assert.deepEqual(r.body.top.map((x) => x.ten), ['N3', 'N2', 'N4', 'N1', 'N5'], 'cảnh giới, tiểu cảnh, tu vi, ai tới trước');
assert.equal(r.body.ta.hang, 5); assert.equal(r.body.tong, 5); assert.equal(r.body.top.filter((x) => x.ta).length, 1);
assert.ok(!('id' in r.body.top[0]), 'không lộ mã người chơi');
// kiếp mới yếu hơn thì kỷ lục cũ còn nguyên, hơn thì lên hạng
r = await ghi(3, 0, 0, 0, 'Kiếp sau'); assert.equal(r.body.ta.canh, 6); assert.equal(r.body.ta.ten, 'N3');
r = await ghi(1, 99, 0, 5); assert.equal(r.body.ta.hang, 1);
// ghi dồn dập bị bỏ qua
r = await b.xuLy('POST', JSON.stringify({ khoa: khoa(1), ten: 'x', canh: 99, tieu: 3, tu: 5 }), ''); assert.equal(r.body.ta.tieu, 0);
for (const x of [{ canh: 100 }, { canh: -1 }, { canh: 1.5 }, { tu: 1e300 }, { tu: null }, { tieu: '1' }, { khoa: 'zz' }]) assert.equal((await b.xuLy('POST', JSON.stringify({ khoa: khoa(9), ten: 'a', canh: 1, tieu: 1, tu: 1, ...x }), '')).status, 400);
assert.equal((await b.xuLy('POST', '{', '')).status, 400); assert.equal((await b.xuLy('PUT', '', '')).status, 405);
// gỡ tên
r = await b.xuLy('POST', JSON.stringify({ khoa: khoa(1), go: true }), ''); assert.equal(r.body.tong, 4); assert.ok(!r.body.ta);
// một mạng không ghi được hàng loạt
let chan = 0; for (let i = 100; i < 115; i++) if ((await ghi(i, 1, 0, 0, 'rác', 'mot-ip')).status === 429) chan++; assert.equal(chan, 5);
nay += HANG.gio; assert.equal((await ghi(130, 1, 0, 0, 'a', 'mot-ip')).status, 200);
// Thiên Bảng
{
  const db2 = new DatabaseSync(':memory:'); let xuc = 0.5; let gio2 = 1e9;
  const t = new BangXepHang({ hoi: (q, ...a) => db2.prepare(q).all(...a) }, () => gio2, () => xuc);
  const g = async (i, x) => { gio2 += HANG.nhip; return t.xuLy('POST', JSON.stringify({ khoa: khoa(i), ...x }), `ip${i}`); };
  for (let i = 1; i <= 13; i++) await g(i, { ten: `T${i}`, canh: 1, tieu: 0, tu: i, hp: 100 * i, st: 10 * i });
  let k = await g(13, { ten: 'T13', canh: 1, tieu: 0, tu: 13, hp: 1300, st: 130 });
  assert.equal(k.body.top[0].ten, 'T13', 'thẻ tu vi vẫn xếp theo tu vi'); assert.equal(k.body.taBac, 13); assert.deepEqual(k.body.bac.slice(0, 3).map((x) => x.ten), ['T1', 'T2', 'T3']);
  assert.equal(k.body.bac.filter((x) => x.duoc).length, 10); const ma = (n) => k.body.bac.find((x) => x.ten === n).ma;
  assert.match((await g(13, { danh: ma('T2'), hp: 1300, st: 130 })).body.loi, /vòng 10/); assert.match((await g(99, { danh: ma('T1') })).body.loi, /Ghi danh/); assert.match((await g(5, { danh: ma('T9') })).body.loi, /không còn/);
  k = await g(13, { danh: ma('T3'), hp: 1300, st: 130 }); assert.equal(k.body.tran.thang, true); assert.equal(k.body.taBac, 3);
  assert.deepEqual(k.body.bac.map((x) => x.ten), ['T1', 'T2', 'T13', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12']); assert.equal(k.body.top[0].ten, 'T13');
  assert.equal((await g(13, { danh: ma('T1') })).status, 429); assert.ok(k.body.nghi > 0);
  k = await g(4, { danh: ma('T13'), hp: 400, st: 40 }); assert.equal(k.body.tran.thang, false); assert.equal(k.body.tran.muc, 3); assert.equal(k.body.taBac, 5);
  await g(1, { go: true }); k = await t.xuLy('GET'); assert.deepEqual(k.body.bac.slice(0, 2).map((x) => [x.ten, x.bac]), [['T2', 1], ['T13', 2]]);
  k = await g(1, { ten: 'T1', canh: 1, tieu: 0, tu: 1 }); assert.equal(k.body.taBac, 13, 'ghi danh lại thì đứng cuối');
  assert.match((await g(1, { danh: k.body.bac[5].ma })).body.loi, /sức chiến đấu/);
}
// chỉ giữ 1000 dòng, trả 50 dòng
for (let i = 2000; i < 3010; i++) await ghi(i, 2, 0, i); r = await b.xuLy('GET'); assert.equal(r.body.tong, HANG.giu); assert.equal(r.body.top.length, HANG.hien);
r = await ghi(9999, 0, 0, 0); assert.ok(!r.body.ta, 'quá thấp thì chưa có hạng');
console.log('XẾP HẠNG OK');
