import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { moMay } from './may.mjs';

// Mặc định thử với máy chủ trên máy này; đặt XA=wss://địa-chỉ để thử máy chủ thật, trong các phòng có tên ngẫu nhiên
const XA = process.env.XA;
const NGUON = process.env.NGUON ?? 'https://van-kiep-tu-tien.vuhaiquan2k1.workers.dev';
const { may, lay, cong } = XA ? {} : await moMay(0);
const duoi = randomBytes(4).toString('hex');
const cho = (ms) => new Promise((r) => setTimeout(r, XA && ms < 1000 ? ms * 8 : ms));
async function nguoi(ten, khoa = randomBytes(32).toString('hex'), phong = 'thu-nghiem') {
  const ws = new WebSocket(`${XA ?? `ws://127.0.0.1:${cong}`}/phong/${phong}${XA ? `-${duoi}` : ''}`, { headers: { origin: NGUON } });
  const o = { ws, khoa, chu: [], xong: {}, dem: 0, gui: (x) => ws.send(JSON.stringify(x)) };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'chao') { Object.assign(o, { id: m.id, nguoi: m.nguoi, cho: m.cho, goi: m.goi, chu: m.chu, ban: m.ban }); }
    else if (m.t === 'chu') o.chu.push(m.chu);
    else if (m.t === 'xong') { o.xong[m.op] = m.loi ?? 'ok'; o.dem++; }
    else if (m.t === 'cham') o.cham = true;
    else o[m.t] = m[m.t];
  };
  ws.onclose = (e) => { o.dong = e.code; };
  o.lam = async (x, op = randomUUID()) => { o.gui({ op, ...x }); await cho(40); return o.xong[op]; };
  await new Promise((r) => { ws.onopen = r; });
  o.gui({ t: 'vao', khoa, ten, canh: 'Trúc Cơ' });
  await cho(60);
  return o;
}
const A = await nguoi('Lạc\u202eSơn<b>');
const B = await nguoi('Tử Uyển');
const C = await nguoi('Người thứ ba có cái tên rất là dài ơi là dài');
assert.equal(A.nguoi.length, 3); assert.ok(A.nguoi.every((n) => n.on));
assert.ok(!JSON.stringify(A.nguoi).includes('\u202e')); assert.ok(A.nguoi.every((n) => n.ten.length <= 24));
assert.ok(!JSON.stringify(B.nguoi).includes(A.khoa), 'không lộ khóa');

// luận đạo
A.gui({ t: 'noi', chu: 'Đạo hữu khỏe' }); A.gui({ t: 'noi', chu: '   ' }); A.gui({ t: 'noi', chu: 'x'.repeat(500) }); await cho(50);
assert.deepEqual(B.chu.map((m) => m.chu.length), [12, 200]);

// tặng, gửi trùng mã không nhân đôi
const op = randomUUID(); const qua = { lt: 100, mon: [['item.hoan_hon_dan', 2]] };
assert.equal(await A.lam({ t: 'tang', den: B.id, hang: qua }, op), 'ok');
await A.lam({ t: 'tang', den: B.id, hang: qua }, op);
assert.equal(A.dem, 2); assert.equal(B.goi.length, 1); assert.deepEqual(B.goi[0].hang, qua);
C.gui({ t: 'nhan', goi: B.goi[0].id }); await cho(40);
if (!XA) assert.equal(lay('thu-nghiem').db.prepare('SELECT COUNT(*) n FROM goi').get().n, 1, 'người khác không nhận hộ được');
B.gui({ t: 'nhan', goi: B.goi[0].id }); await cho(40); assert.equal(B.goi.length, 0);
assert.match(await A.lam({ t: 'tang', den: A.id, hang: qua }), /tự tặng/);
assert.match(await A.lam({ t: 'tang', den: 'khong_co', hang: qua }), /Không tìm thấy/);
for (const h of [{ lt: -5 }, { lt: 1.5 }, { lt: 1e15 }, {}, { mon: [['a', 0]] }, { mon: [['a', 1], ['a', 1]] }, { mon: [['<b>', 1]] }, null]) assert.notEqual(await C.lam({ t: 'tang', den: B.id, hang: h }), 'ok', JSON.stringify(h));
await cho(3000);

// trả quà
await A.lam({ t: 'tang', den: B.id, hang: { lt: 7 } });
assert.equal(await B.lam({ t: 'tra', goi: B.goi[0].id }), 'ok');
assert.equal(A.goi[0].kieu, 'tra'); assert.equal(A.goi[0].hang.lt, 7);
A.gui({ t: 'nhan', goi: A.goi[0].id }); await cho(40);

// chợ: hai người cùng đổi một món thì chỉ một người được
const gia = { lt: 500, mon: [] };
assert.equal(await A.lam({ t: 'rao', hang: qua, doi: gia }), 'ok');
assert.equal(B.cho.length, 1); const r = B.cho[0].id;
assert.match(await B.lam({ t: 'mua', rao: r, hang: { lt: 1 } }), /không khớp/);
assert.match(await A.lam({ t: 'mua', rao: r, hang: gia }), /của ngươi/);
assert.match(await C.lam({ t: 'huy', rao: r }), /đã được đổi/);
await cho(3000);
const kq = await Promise.all([B.lam({ t: 'mua', rao: r, hang: gia }), C.lam({ t: 'mua', rao: r, hang: gia })]);
assert.equal(kq.filter((x) => x === 'ok').length, 1);
assert.equal(A.goi.length, 1); assert.deepEqual(A.goi[0].hang, gia);
assert.equal((B.goi?.length ?? 0) + (C.goi?.length ?? 0), 1);
// rao riêng cho B, C không thấy và không mua được; rút về thì đồ quay lại
await A.lam({ t: 'rao', hang: qua, doi: gia, den: B.id });
assert.equal(B.cho.length, 1); assert.equal(C.cho.length, 0);
assert.match(await C.lam({ t: 'mua', rao: B.cho[0].id, hang: gia }), /đã có người/);
await cho(2000);
assert.equal(await A.lam({ t: 'huy', rao: A.cho[0].id }), 'ok');
assert.equal(A.goi.at(-1).kieu, 'rut'); assert.equal(B.cho.length, 0);

// ngoại tuyến vẫn nhận được quà, vào lại đúng người cũ
B.ws.close(); await cho(60); assert.equal(A.nguoi.find((n) => n.id === B.id).on, false);
assert.equal(await A.lam({ t: 'tang', den: B.id, hang: { lt: 9 } }), 'ok');
const B2 = await nguoi('Tử Uyển', B.khoa); assert.equal(B2.id, B.id); assert.ok(B2.goi.some((g) => g.hang.lt === 9));
assert.equal(B2.chu.length, 2);
// bàn giao dịch hai chiều
const viec = async (n, x) => { n.bao = undefined; n.gui(x); await cho(40); return n.bao; };
{ const E = await nguoi('Bên A', undefined, 'giao-dich'); const F = await nguoi('Bên B', undefined, 'giao-dich'); const G = await nguoi('Kẻ thứ ba', undefined, 'giao-dich');
  E.ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.t === 'bao') E.bao = m.chu; }); F.ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.t === 'bao') F.bao = m.chu; }); G.ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.t === 'bao') G.bao = m.chu; });
  const mo = async () => { await viec(E, { t: 'gd_moi', den: F.id }); const ban = F.ban[0].id; await viec(F, { t: 'gd_vao', ban }); return ban; };
  let ban = await mo(); assert.equal(E.ban[0].trang, 'mo');
  assert.match(await viec(G, { t: 'gd_moi', den: F.id }), /đang giao dịch/); assert.match(await viec(G, { t: 'gd_dat', ban, hang: { lt: 1 } }), /đã đóng/);
  assert.match(await viec(E, { t: 'gd_khoa', ban, so: 0 }), /chưa có món/);
  await viec(E, { t: 'gd_dat', ban, hang: qua }); assert.deepEqual(F.ban[0].ho.hang, qua, 'bên kia thấy ngay');
  await viec(F, { t: 'gd_dat', ban, hang: { lt: 300, mon: [] } }); assert.equal(E.ban[0].ho.hang.lt, 300);
  await viec(E, { t: 'gd_khoa', ban, so: E.ban[0].so }); assert.ok(F.ban[0].ho.khoa);
  assert.match(await E.lam({ t: 'gd_nop', ban, hang: qua }), /chưa được/);
  // đổi đồ phút chót: khóa bị gỡ, xác nhận theo số cũ bị từ chối
  const soCu = F.ban[0].so; await viec(F, { t: 'gd_dat', ban, hang: { lt: 3, mon: [] } });
  assert.ok(!E.ban[0].ta.khoa); assert.equal(E.ban[0].ho.hang.lt, 3); assert.match(await viec(E, { t: 'gd_khoa', ban, so: soCu }), /vừa thay đổi/);
  for (const n of [E, F]) await viec(n, { t: 'gd_khoa', ban, so: n.ban[0].so });
  assert.match(await viec(F, { t: 'gd_dat', ban, hang: { lt: 1 } }), /đã chốt/);
  assert.match(await F.lam({ t: 'gd_nop', ban, hang: { lt: 1 } }), /không khớp/);
  assert.equal(await E.lam({ t: 'gd_nop', ban, hang: qua }), 'ok'); assert.ok(F.ban[0].ho.nop); assert.equal(F.goi.length, 0);
  assert.equal(await F.lam({ t: 'gd_nop', ban, hang: { lt: 3, mon: [] } }), 'ok');
  assert.equal(E.ban.length + F.ban.length, 0); assert.equal(E.goi[0].hang.lt, 3); assert.deepEqual(F.goi[0].hang, qua); assert.equal(E.goi.length + F.goi.length, 2);
  await cho(5000);
  // một bên nộp rồi bên kia hủy: đồ quay về; nộp muộn bị từ chối
  ban = await mo(); await viec(E, { t: 'gd_dat', ban, hang: { lt: 50 } }); await viec(F, { t: 'gd_dat', ban, hang: { lt: 60 } });
  for (const n of [E, F]) await viec(n, { t: 'gd_khoa', ban, so: n.ban[0].so });
  await E.lam({ t: 'gd_nop', ban, hang: { lt: 50 } }); await viec(F, { t: 'gd_bo', ban });
  assert.equal(E.goi.at(-1).kieu, 'gdtra'); assert.equal(E.goi.at(-1).hang.lt, 50); assert.match(await F.lam({ t: 'gd_nop', ban, hang: { lt: 60 } }), /đã đóng/);
  // cho không một chiều: chỉ một bên phải nộp; rời phòng thì lời mời tự rút
  ban = await mo(); await viec(E, { t: 'gd_dat', ban, hang: { lt: 8 } }); for (const n of [E, F]) await viec(n, { t: 'gd_khoa', ban, so: n.ban[0].so });
  assert.equal(await E.lam({ t: 'gd_nop', ban, hang: { lt: 8 } }), 'ok'); assert.equal(F.goi.at(-1).hang.lt, 8); assert.equal(F.ban.length, 0);
  await viec(E, { t: 'gd_moi', den: G.id }); assert.equal(G.ban.length, 1); E.ws.close(); await cho(60); assert.equal(G.ban.length, 0);
  F.ws.close(); G.ws.close(); }
// phòng khác tách biệt; dội tin bị chặn; tin rác bị ngắt
const D = await nguoi('Phòng khác', undefined, 'phong-hai'); assert.equal(D.nguoi.length, 1); assert.equal(D.chu.length, 0);
for (let i = 0; i < 30; i++) D.gui({ t: 'noi', chu: `${i}` }); await cho(60); assert.equal(D.chu.length, 20); assert.ok(D.cham);
D.ws.send('x'.repeat(5000)); await cho(60); assert.equal(D.dong, 1008);
console.log('MÁY CHỦ OK');
for (const x of [A, B2, C]) x.ws.close();
may?.close(); setTimeout(() => process.exit(0), 100);
