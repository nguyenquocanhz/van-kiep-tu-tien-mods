// Bảng Thiên Đạo: Thiên vận, Thiên mệnh, Bảy châu.
import * as S from './so.js';
import { doc, so, phan, thienMenh, vanNay, nganCo, hopDao, giaHaiDo } from './thien_dao.js';

const TEN = { tuVi: 'tu vi nhận được', dotPha: 'tỉ lệ đột phá', maxHp: 'khí huyết', spiritMax: 'linh lực', spellPower: 'pháp lực', bodyPower: 'quyền kình', guard: 'hộ thể', gia: 'giá mua', roi: 'tỉ lệ rơi vật hiếm', uy: 'sát thương của mọi bên' };
const hoa = (s) => s[0].toUpperCase() + s.slice(1);
export const chuHe = (he) => Object.entries(he).map(([k, x]) => (k === 'khi' ? `linh khí mọi nơi ${x > 0 ? '+' : ''}${x}` : k === 'cong' ? `công đức ×${x.toLocaleString('vi-VN')}` : k === 'ngo' ? `thời gian tham ngộ bia ×${x.toLocaleString('vi-VN')}` : `${TEN[k]} ${phan(k === 'gia' || k === 'roi' || k === 'uy' ? x - 1 : x)}`)).join(', ') || 'không có tác dụng riêng';

export function giaoDien(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  tt.on('combatEnd', ({ result, enemies }) => { if (result === 'win' && tt.state().run) lam('sau_tran', { enemies }); });
  let tab = 'van';

  mod.ui.addPanel({ id: 'thien_dao', title: 'Thiên Đạo', mount(el) {
    const { kit } = tt.ui;
    const the = {
      van(run, d, ban) {
        const v = vanNay(run);
        if (!v) { el.append(kit.card({ title: 'Thiên vận chưa định', text: 'Ngẩng đầu nhìn trời để biết thế giới đang ở vận nào.', buttons: [{ text: 'Xem thiên vận', kind: 'primary', onClick: () => lam('mo_van') }] })); return; }
        const con = Math.max(0, d.van.den - run.nam);
        el.append(kit.card({ title: v.ten, stamp: 'Đang diễn ra', variant: 'gold', text: `${v.mo} Tác dụng: ${chuHe(v.he)}.`, subtitle: `Từ năm ${so(d.van.tu)}` }));
        el.append(d.van.biet
          ? kit.card({ title: `Vận kế tiếp: ${S.VAN[d.van.ke].ten}`, text: `Còn chừng ${so(con)} năm. ${hoa(chuHe(S.VAN[d.van.ke].he))}.` })
          : kit.card({ title: 'Vấn thiên', text: `Tiêu ${S.VAN_THIEN.cong} công đức để biết vận kế tiếp và còn bao nhiêu năm.`, buttons: [{ text: 'Gieo quẻ', disabled: ban || (d.cong ?? 0) < S.VAN_THIEN.cong, onClick: () => lam('van_thien') }] }));
        const duoc = hopDao(run) && (d.cong ?? 0) >= S.CAI_VAN.cong && !ban;
        el.append(kit.section({ title: 'Nghịch thiên cải vận' }), kit.text({ text: `Khắc đủ bảy đạo ngân thì chọn được thiên vận. Mỗi lần tốn ${S.CAI_VAN.cong} công đức và gánh ${S.CAI_VAN.nghiep} nghiệp lực.`, variant: 'muted', block: true }));
        S.VAN.forEach((x, i) => { if (x !== v) el.append(kit.card({ title: x.ten, text: `${hoa(chuHe(x.he))}.`, buttons: [{ text: hopDao(run) ? 'Xoay sang vận này' : `Đạo ngân ${nganCo(run).length}/${S.CHAU.length}`, disabled: !duoc, onClick: () => lam('cai_van', { i }) }] })); });
      },
      menh(run, d, ban) {
        const x = thienMenh(run);
        const m = S.menhCua(x);
        const gia = Math.round(S.BO_THI.gia * S.giaCanh(run.nhanVat.canhGioi));
        el.append(kit.card({
          title: m.ten, variant: 'gold', subtitle: `Thiên mệnh ${so(x)}`,
          text: `${hoa(chuHe(m.he))}.${m.phat ? ` Cứ ${S.PHAT.cach} năm một lần thiên phạt.` : m.ban ? ` Cứ ${S.BAN.cach} năm được trời ban một lần.` : ''}`,
          mount: (o) => o.append(kit.row({ label: 'Công đức', value: so(d.cong ?? 0) }), kit.row({ label: 'Nghiệp lực', value: so(d.nghiep ?? 0) })),
          buttons: [
            { text: `Bố thí (${so(gia)})`, kind: 'primary', disabled: ban || run.nhanVat.linhThach < gia, onClick: () => lam('bo_thi') },
            { text: 'Hóa nghiệp', disabled: ban || !(d.nghiep > 0) || !(d.cong > 0), onClick: () => lam('hoa_nghiep') },
          ],
        }));
        el.append(kit.text({ text: `Hạ yêu thú, ma tu, tà tông thì được công đức; hạ tu sĩ khác thì mang nghiệp. Hóa nghiệp tiêu 1 công đức xóa ${S.HOA_NGHIEP.nghiep} nghiệp lực.`, variant: 'muted', block: true }));
        el.append(kit.section({ title: 'Các bậc thiên mệnh' }));
        S.MENH.forEach((b, i) => el.append(kit.row({ label: b === m ? `${b.ten} (hiện tại)` : b.ten, value: `${i ? `từ ${so(b.tu)}` : `dưới ${so(S.MENH[1].tu)}`}: ${chuHe(b.he)}` })));
      },
      chau(run, d, ban) {
        const C = tt.core;
        const { world } = tt.game.env;
        const ctx = { run, world, content: tt.content };
        const ngan = nganCo(run);
        el.append(kit.text({ text: `Đạo ngân ${ngan.length}/${S.CHAU.length}. Đủ bảy thì hợp đạo: ${chuHe(S.HOP_DAO)}, mở nghịch thiên cải vận.`, variant: 'muted', block: true }));
        const tam = C['character/bag'].travelRange(run.nhanVat, tt.content);
        for (const c of S.CHAU) {
          const dich = S.slotChau(c).map((s) => ({ s, xa: world.distance(run.viTri, s) })).sort((a, b) => a.xa - b.xa)[0];
          const day = S.slotChau(c).includes(run.viTri);
          const mo = C['world/fog'].isSlotRevealed(ctx, dich.s);
          const vuong = run.nhanVat.canhGioi < c.can ? `Cần ${C['kernel/realms'].CANH_GIOI[c.can].ten} mới vượt được biển.` : dich.xa > tam ? `Còn xa ${so(dich.xa)}, tầm đi của ngươi là ${so(tam)}. Đi dần ra bờ biển gần đó.` : !mo ? 'Còn bị mây phủ, cần hải đồ.' : '';
          const gia = giaHaiDo(run, c);
          const dau = (run.lookupMarks ?? []).some((x) => x.slot === S.slotBia(c) && x.untilYear > run.nam);
          const tt1 = d.bia?.[c.id];
          el.append(kit.card({
            title: c.ten, variant: tt1 === 'xong' ? 'gold' : 'plain', ...(day ? { stamp: 'Ở đây' } : tt1 === 'xong' ? { stamp: 'Đã khắc' } : {}),
            subtitle: `${c.bia[0]}, ${c.noi.map((n) => n[0]).join(', ')}`,
            text: `${c.mo} Đạo ngân ${c.ngan[0]}: ${chuHe(c.ngan[1])}.${tt1 === 'ha' ? ' Đã hạ kẻ thủ bia, chờ tham ngộ.' : ''}${day || !vuong ? '' : ` ${vuong}`}`,
            buttons: [
              ...(day ? [] : [{ text: 'Đi tới', kind: 'primary', disabled: ban || !!vuong, onClick: () => tt.game.travelTo(dich.s) }]),
              ...(d.hoa?.includes(c.id) || mo ? [] : [{ text: `Mua hải đồ (${so(gia)})`, disabled: ban || run.nhanVat.linhThach < gia, onClick: () => lam('mua_hai_do', { id: c.id }) }]),
              ...(day ? [] : [{ text: dau ? 'Đã đánh dấu' : 'Đánh dấu', disabled: dau, onClick: () => lam('danh_dau', { id: c.id }) }]),
            ],
          }));
        }
      },
    };
    const ve = () => {
      const { run } = tt.state();
      el.replaceChildren();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      el.append(kit.actionBar({ buttons: [['van', 'Thiên vận'], ['menh', 'Thiên mệnh'], ['chau', 'Bảy châu']].map(([k, ten]) => ({ text: ten, ...(tab === k ? { kind: 'primary' } : {}), onClick: () => { tab = k; ve(); } })) }));
      the[tab](run, doc(run), !!(run.tran || run.active || run.realmTrip || run.ketThuc));
    };
    ve();
    return tt.subscribe(ve);
  } });
}
