// Bảng Gia Tộc: Sản nghiệp, Quản sự, Kho.
import * as S from './so.js';
import { doc, so, loiMe, tiLeGiai, giaGiai, danGiao, giaVat } from './luat.js';

export function giaoDien(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  let tab = 'nha'; // nhớ thẻ đang mở qua các lần vẽ lại

  mod.ui.addPanel({ id: 'gia_toc', title: 'Gia Tộc', mount(el) {
    const { kit } = tt.ui;
    let tenMoi;
    let dau;
    const ve = () => {
      const run = tt.state().run;
      const d = doc(run);
      // chỉ vẽ lại khi có gì đổi, để ô nhập tên và chỗ cuộn không bị giật
      const moi = run && JSON.stringify([d, run.nhanVat.linhThach, run.nhanVat.canhGioi, run.nhanVat.tuiDo, !!run.tran]);
      if (dau !== undefined && moi === dau) return;
      dau = moi;
      el.replaceChildren();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      if (!d?.ten) khaiToc(run); else { dauBang(run, d); suCo(run, d); chonThe(); ({ nha: theNha, nguoi: theNguoi, kho: theKho })[tab](run, d); }
    };

    function khaiToc(run) {
      tenMoi ??= `${run.nhanVat.ten.trim().split(/\s+/)[0]} gia`;
      const gia = S.giaKhaiToc(run.nhanVat.canhGioi);
      el.append(
        kit.text({ text: 'Khai tộc rồi mở mỏ, lập cửa hàng. Sản nghiệp tự sinh lời khi năm tháng trôi qua, kể cả lúc bế quan.', block: true }),
        kit.input({ value: tenMoi, maxLength: 20, addonBefore: 'Tên tộc', onChange: (v) => { tenMoi = v; } }),
        kit.actionBar({ buttons: [{ text: `Khai tộc (${so(gia)})`, kind: 'primary', disabled: !!run.tran || run.nhanVat.linhThach < gia, onClick: () => lam('khai_toc', { ten: tenMoi }) }] }),
      );
      if (run.nhanVat.linhThach < gia) el.append(kit.text({ text: `Cần ${so(gia)} linh thạch.`, variant: 'hint', block: true }));
    }

    function dauBang(run, d) {
      const moiDoi = Object.keys(d.nha).reduce((t, id) => t + loiMe(d, id), 0) / S.ME;
      const nam = tt.core['kernel/realms'].CANH_GIOI[run.nhanVat.canhGioi].thoNguyen;
      const moiNam = moiDoi / nam;
      el.append(kit.card({
        title: d.ten, subtitle: `${S.phamToc(d.phu)}, phủ bậc ${d.phu}`, variant: 'gold',
        mount: (o) => o.append(
          kit.row({ label: 'Ngân khố', value: `${so(d.quy)} linh thạch` }),
          kit.row({ label: 'Lời mỗi năm', value: `khoảng ${moiNam >= 10 || !moiNam ? so(moiNam) : moiNam.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}, gồm cả hàng nhập kho` }),
          kit.row({ label: 'Đã thu từ khi lập tộc', value: `${so(d.tong)} linh thạch` }),
        ),
        buttons: [
          { text: 'Rút hết', disabled: d.quy < 1 || !!run.tran, onClick: () => lam('rut') },
          { text: `Mở rộng phủ (${so(S.giaPhu(d.phu))})`, disabled: !!run.tran, onClick: () => lam('nang_phu') },
        ],
      }));
    }

    function suCo(run, d) {
      if (!d.su) return;
      const su = S.SU[d.su.k];
      const p = tiLeGiai(d);
      const du = su.don && danGiao(d, tt.content).length >= S.DON_LON.can;
      el.append(kit.card({
        title: su.ten, subtitle: S.NHA[d.su.nha].ten, stamp: 'Có việc', text: su.chu,
        buttons: su.don ? [
          { text: `Giao ${S.DON_LON.can} viên, giá gấp ${S.DON_LON.gia.toLocaleString('vi-VN')}`, disabled: !du || !!run.tran, onClick: () => lam('xu_ly', { cach: 'giao' }) },
          { text: 'Từ chối', disabled: !!run.tran, onClick: () => lam('xu_ly', { cach: 'ke' }) },
        ] : [
          { text: `${su.tien} (${so(giaGiai(d))})`, disabled: !!run.tran, onClick: () => lam('xu_ly', { cach: 'tien' }) },
          { text: p ? `Để quản sự lo (${Math.round(p * 100)}%)` : 'Chưa có quản sự', disabled: !p || !!run.tran, onClick: () => lam('xu_ly', { cach: 'nguoi' }) },
          { text: 'Bỏ mặc', disabled: !!run.tran, onClick: () => lam('xu_ly', { cach: 'ke' }) },
        ],
      }));
    }

    const chonThe = () => el.append(kit.segmented({
      options: [{ value: 'nha', label: 'Sản nghiệp' }, { value: 'nguoi', label: 'Quản sự' }, { value: 'kho', label: 'Kho' }],
      value: tab, block: true, onChange: (v) => { tab = v; dau = undefined; ve(); },
    }));

    function theNha(run, d) {
      const tran = S.tranCap(d.phu, run.nhanVat.canhGioi);
      el.append(kit.text({ text: `Trần cấp hiện tại ${tran}: phủ mở thêm 5 mỗi bậc, đại cảnh giới mở thêm 2. Mua sắm lấy ngân khố trước, thiếu mới lấy túi.`, variant: 'muted', block: true }));
      for (const [nhom, tieuDe] of [['mo', 'Mỏ khoáng sản'], ['tiem', 'Cửa hàng, sản nghiệp']]) {
        el.append(kit.section({ title: tieuDe }));
        for (const [id, N] of Object.entries(S.NHA)) {
          if (N.nhom !== nhom) continue;
          const n = d.nha[id];
          if (!n) { el.append(kit.card({ title: N.ten, subtitle: 'chưa mở', variant: 'muted', text: N.mo, buttons: [{ text: `Mở (${so(S.giaMo)})`, disabled: !!run.tran, onClick: () => lam('mo_nha', { id }) }] })); continue; }
          const q = d.nguoi.find((x) => x.giao === id);
          const day = n.cap >= tran;
          el.append(kit.card({
            title: N.ten, subtitle: `cấp ${n.cap}/${tran}`, ...(n.tre > 0 ? { stamp: 'Sa sút' } : {}),
            text: `${raGi(id)} ${q ? `${q.ten} trông coi, tay nghề ${q.sao[N.nghe]} sao.` : `Chưa có quản sự, chỉ đạt ${S.VANG_QUAN_SU * 100}%.`}`,
            buttons: [
              { text: day ? 'Tới trần' : `Nâng cấp (${so(S.giaNang(n.cap))})`, disabled: day || !!run.tran, onClick: () => lam('nang_nha', { id }) },
              { text: 'Nâng hết', disabled: day || !!run.tran, onClick: () => lam('nang_nha', { id, het: true }) },
            ],
          }));
        }
      }
    }
    const raGi = (id) => ({
      linh_thach: 'Ra linh thạch.', huyen_thiet: 'Ra quặng sắt, kim loại luyện khí.', linh_ngoc: 'Ra ngọc, đá phù và chu sa.',
      duoc_vien: 'Ra linh dược, giúp Đan Dược Phô bán chạy hơn.', dan_pho: 'Ra linh thạch và đan dược, nhận bán hộ đan trong túi ngươi.', thuong_doi: 'Ra linh thạch.',
    })[id];

    function theNguoi(run, d) {
      const ghe = S.soGhe(d.phu);
      const gia = S.giaThue(run.nhanVat.canhGioi);
      el.append(kit.text({ text: `Đang có ${d.nguoi.length}/${ghe} người. Mỗi sao đúng nghề thêm ${S.SAO * 100}% lời và dễ dẹp sự cố hơn.`, variant: 'muted', block: true }));
      for (const q of d.nguoi) {
        el.append(kit.card({
          title: q.ten, text: Object.entries(S.NGHE).map(([k, t]) => `${t} ${q.sao[k]} sao`).join(', '),
          mount: (o) => o.append(kit.select({
            prefix: 'Trông', value: q.giao ?? '', onChange: (id) => lam('giao', { ma: q.ma, id: id || undefined }),
            options: [{ value: '', label: 'chưa giao việc' }, ...Object.keys(d.nha).map((id) => ({ value: id, label: S.NHA[id].ten }))],
          })),
          buttons: [{ text: 'Cho nghỉ', kind: 'danger', disabled: !!run.tran, onClick: () => lam('cho_nghi', { ma: q.ma }) }],
        }));
      }
      el.append(kit.actionBar({ buttons: [{ text: `Thuê quản sự (${so(gia)})`, disabled: d.nguoi.length >= ghe || !!run.tran, onClick: () => lam('thue') }] }));
    }

    function theKho(run, d) {
      const { items } = tt.content;
      const dong = (id, n, nut, he) => el.append(kit.card({ itemId: id, layout: 'inline', title: items.get(id).ten, subtitle: `×${n}`, text: `${so(giaVat(tt.content, id) * he)} linh thạch mỗi món`, buttons: nut }));
      el.append(kit.section({ title: 'Hàng trong kho' }));
      const kho = Object.entries(d.kho).filter(([id]) => items.has(id));
      if (!kho.length) el.append(kit.empty('Kho trống. Mỏ quặng, Dược Viên và Đan Dược Phô sẽ nhập hàng dần.'));
      else {
        el.append(kit.actionBar({ buttons: [
          { text: 'Lấy hết vào túi', disabled: !!run.tran, onClick: () => lam('lay_kho') },
          { text: 'Bán hết', disabled: !!run.tran, onClick: () => lam('ban_kho') },
        ] }));
        for (const [id, n] of kho) dong(id, n, [{ text: 'Lấy', disabled: !!run.tran, onClick: () => lam('lay_kho', { id }) }, { text: 'Bán', disabled: !!run.tran, onClick: () => lam('ban_kho', { id }) }], S.BAN_KHO);
      }
      el.append(kit.section({ title: 'Gửi Đan Dược Phô bán hộ' }));
      if (!d.nha.dan_pho) { el.append(kit.text({ text: 'Mở Đan Dược Phô rồi mới gửi bán được.', variant: 'muted', block: true })); return; }
      el.append(kit.text({ text: `Được ${S.GUI.gia * 100}% giá gốc, bán dần theo năm tháng, tiền vào ngân khố. Cửa hàng cấp cao bán nhanh hơn.`, variant: 'muted', block: true }));
      for (const [id, n] of Object.entries(d.gui)) if (items.has(id)) dong(id, n, [{ text: 'Lấy về', disabled: !!run.tran, onClick: () => lam('lay_gui', { id }) }], S.GUI.gia);
      const tui = Object.entries(run.nhanVat.tuiDo).filter(([id, n]) => n > 0 && items.get(id)?.loai === 'dan_duoc' && giaVat(tt.content, id) > 0);
      for (const [id, n] of tui) dong(id, n, [{ text: 'Gửi bán', disabled: !!run.tran, onClick: () => lam('gui_ban', { id }) }], S.GUI.gia);
      if (!tui.length && !Object.keys(d.gui).length) el.append(kit.text({ text: 'Trong túi không có đan nào bán được.', variant: 'hint', block: true }));
    }

    ve();
    return tt.subscribe(ve);
  } });
}
