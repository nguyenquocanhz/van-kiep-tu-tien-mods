// Nền tảng: Đạo Cơ Thạch nâng phẩm (Hạ, Trung, Thượng, Hoàn Mỹ) của cảnh giới đang ở và tăng cơ hội ra phẩm cao khi đột phá.
import * as S from './so.js';

const BAC = ['ha', 'trung', 'thuong', 'hoan_my'];
const TEN = { ha: 'Hạ phẩm', trung: 'Trung phẩm', thuong: 'Thượng phẩm', hoan_my: 'Hoàn Mỹ' };
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const pt = (x) => `${Math.round(x * 100)}%`;
const co = (run, k) => run.nhanVat.tuiDo[S.idDa(k)] ?? 0;

export const vatDa = () => Object.entries(S.NEN.da).map(([k, d]) => ({
  id: S.idDa(k), name: d.ten, type: 'pill', grade_level: d.bacVat, realm: S.NEN.canh, price: d.gia, tag: ['treasure_digging_only', 'realm_only'],
  description: `Đá kết từ đạo cơ của tu sĩ đã tọa hóa. Mở bảng Nền Tảng để nâng ${TEN[k]} lên ${TEN[BAC[BAC.indexOf(k) + 1]]}, hoặc mang theo lúc đột phá: ${d.bac ? 'phẩm chất cao thêm một bậc và không tụt' : `thêm ${pt(d.len)} cơ hội lên một bậc phẩm chất`}.`,
  breakthrough: d.bac ? { grade: d.bac } : { grade_up: d.len },
}));

// Hình đá vẽ bằng SVG: thân tinh thể nhiều mặt, bậc cao thêm vân sáng ở lõi
const MAU = { ha: ['#8d9a8b', '#5f6e62', '#c3ccbd', '#3c4740'], trung: ['#4f9db0', '#2c6a80', '#a9dbe2', '#1c4454'], thuong: ['#e0ae45', '#a8701f', '#fbe6a4', '#6d4412'] };
const hinh = ([giua, toi, sang, vien], loi) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128"><g stroke="${vien}" stroke-width="2.5" stroke-linejoin="round"><path fill="${toi}" d="M30 58 44 44l10 22-6 44-20-14z"/><path fill="${giua}" d="M98 62 84 50 74 70l6 40 20-16z"/><path fill="${toi}" d="M64 10 88 36 84 104 64 118z"/><path fill="${giua}" d="M64 10 42 34 46 102 64 118z"/><path fill="${sang}" d="M64 10 42 34 64 46 88 36z"/><path fill="none" d="M64 46V118"/></g>${loi ? `<path fill="${sang}" d="M64 58 ${64 + loi} 78 64 98 ${64 - loi} 78z"/>` : ''}</svg>`)}`;
export const ganHinhDa = (tt) => { Object.keys(MAU).forEach((k, i) => tt.assets.set('item', S.idDa(k), hinh(MAU[k], i * 6))); };

export function dangKyNenTang(tt, mod) {
  ganHinhDa(tt);
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const ranh = (ctx) => { if (ctx.run.tran || ctx.run.active) throw loi('Đang dở việc khác.'); };

  mod.addEffect(`${S.ID}_mua_da`, (k, ctx) => {
    const nv = ctx.run.nhanVat;
    const gia = S.giaDa(nv.canhGioi, k);
    if (nv.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }, { add_item: S.idDa(k) }], ctx);
  }, { validate: (v) => (S.NEN.da[v]?.ban ? undefined : 'cần ha hoặc trung') });

  mod.addAction('boi_nen', (ctx) => {
    ranh(ctx);
    const { run } = ctx;
    const nv = run.nhanVat;
    if (nv.canhGioi < S.NEN.canh) throw loi('Từ Trúc Cơ trở lên mới có nền tảng để bồi dưỡng.');
    const k = C['progress/dot_pha'].phamDotPha(nv);
    const da = S.NEN.da[k];
    if (!da) throw loi('Nền tảng đã Hoàn Mỹ.');
    const can = S.soDa(nv.canhGioi);
    if (co(run, k) < can) throw loi(`Cần ${can} ${da.ten}.`);
    const nam = S.namBoi(C['kernel/realms'].CANH_GIOI[nv.canhGioi].thoNguyen);
    if (C['character/character'].thoNguyenToiDa(nv) - nv.tuoi <= nam) throw loi(`Phải ngồi ${nam} năm, thọ nguyên của ngươi không còn đủ.`);
    chay([{ remove_item: { id: S.idDa(k), so: can } }, { time: nam }], ctx);
    if (!run.ketThuc) C['progress/grade'].changeGrade(ctx, BAC[BAC.indexOf(k) + 1], 'duong_pham', nam);
    return 'khong_tick';
  });

  mod.addAction('hop_da', (ctx, { k }) => {
    ranh(ctx);
    const tren = { ha: 'trung', trung: 'thuong' }[k];
    if (!tren) throw loi('Loại đá này không hợp lên được nữa.');
    if (co(ctx.run, k) < S.NEN.hop) throw loi(`Cần ${S.NEN.hop} ${S.NEN.da[k].ten}.`);
    chay([{ remove_item: { id: S.idDa(k), so: S.NEN.hop } }, { add_item: { id: S.idDa(tren), so: 1 } }], ctx);
    return 'khong_tick';
  });

  C['combat/combat'].sauThangTran.push((ctx, enemy, muc) => {
    const cg = enemy?.canh_gioi ?? 0;
    if (cg < S.NEN.canh || cg < ctx.run.nhanVat.canhGioi - S.NEN.kem) return;
    const rng = ctx.rngFor(`${S.ID}_da`);
    if (rng.next() >= (S.NEN.roi[muc] ?? S.NEN.roi.thuong)) return;
    const r = rng.next();
    chay([{ add_item: S.idDa(S.NEN.loai.find(([, moc]) => r < moc)[0]) }], ctx);
  });
}

export function giaoDienNenTang(tt, mod) {
  const lam = (ten, args = {}) => tt.game.modAction(mod.id, ten, args);
  const D = tt.core['progress/dot_pha'];
  const { CANH_GIOI } = tt.core['kernel/realms'];
  mod.ui.addPanel({ id: 'nen_tang', title: 'Nền Tảng', mount(el) {
    const ve = () => {
      el.replaceChildren();
      const kit = tt.ui.kit;
      const ctx = { ...tt.state(), content: tt.content };
      const { run } = ctx;
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      const nv = run.nhanVat;
      const ban = !!(run.tran || run.active);
      const chu = (text, variant = 'muted') => el.append(kit.text({ text, variant, block: true }));

      if (nv.canhGioi < S.NEN.canh) chu('Lên Trúc Cơ mới có nền tảng. Từ đó mỗi cảnh giới có một phẩm riêng: Hạ, Trung, Thượng, Hoàn Mỹ. Phẩm càng cao tu luyện càng nhanh.');
      else {
        const k = D.phamDotPha(nv);
        const da = S.NEN.da[k];
        const can = S.soDa(nv.canhGioi);
        const tocDo = tt.core['balance/cultivation'].TOC_DO_PHAM;
        const sau = BAC[BAC.indexOf(k) + 1];
        el.append(kit.card({
          title: D.tenPhamChat(nv, nv.canhGioi), subtitle: `${TEN[k]}, tu luyện ×${String(tocDo[k]).replace('.', ',')}`, variant: BAC.indexOf(k) > 1 ? 'gold' : 'plain',
          text: da ? `Ngồi ${S.namBoi(CANH_GIOI[nv.canhGioi].thoNguyen)} năm với ${can} ${da.ten} thì lên ${TEN[sau]}, tu luyện ×${String(tocDo[sau]).replace('.', ',')}. Chắc chắn thành.` : 'Nền tảng đã tới tận cùng, không cần bồi thêm.',
          buttons: da ? [{ text: co(run, k) < can ? `Thiếu đá (${co(run, k)}/${can})` : `Bồi lên ${TEN[sau]}`, kind: 'primary', disabled: ban || co(run, k) < can, onClick: () => lam('boi_nen') }] : [],
        }));
      }

      el.append(kit.section({ title: 'Đạo Cơ Thạch' }));
      for (const [k, d] of Object.entries(S.NEN.da)) {
        const n = co(run, k);
        const tren = { ha: 'Trung', trung: 'Thượng' }[k];
        el.append(kit.card({
          itemId: S.idDa(k), title: d.ten, subtitle: `Đang có ${so(n)}`, text: d.bac ? 'Mang vào đột phá: phẩm cao thêm một bậc, không tụt.' : `Mang vào đột phá: +${pt(d.len)} cơ hội lên một bậc.`,
          buttons: tren ? [{ text: `Hợp ${S.NEN.hop} lên ${tren}`, disabled: ban || n < S.NEN.hop, onClick: () => lam('hop_da', { k }) }] : [],
        }));
      }

      const len = nv.canhGioi + 1;
      if (len >= S.NEN.canh && len < CANH_GIOI.length) {
        el.append(kit.section({ title: `Cơ hội ra phẩm khi lên ${CANH_GIOI[len].ten}` }));
        // tính như đã Đại viên mãn đầy tu vi: đột phá sớm bị game trừ bậc, xem lúc đang dở cảnh giới thì số sẽ lệch
        const du = { ...ctx, run: { ...run, nhanVat: { ...nv, tieuCanhGioi: 3, tuVi: tt.core['kernel/realms'].tuViCan(nv.canhGioi, 3) } } };
        const kha = (...ks) => {
          const lc = { dan: ks.map(S.idDa), thieuDot: 0 };
          const o = Object.fromEntries(D.gradeOdds(D.bacPhamGoc(du, lc), D.holdsGrade(du, lc), undefined, D.pillGradeUp(du, lc)).map((x) => [x.grade, x.chance]));
          return `Thượng ${pt(o.thuong)}, Hoàn Mỹ ${pt(o.hoan_my)}`;
        };
        for (const [ten, ks] of [['Không đá', []], ['Đá Hạ', ['ha']], ['Đá Trung', ['trung']], ['Hạ + Trung', ['ha', 'trung']], ['Đá Thượng', ['thuong']]]) el.append(kit.row({ label: ten, value: kha(...ks) }));
        chu('Tính cho lúc Đại viên mãn đã đầy tu vi, đột phá sớm thì thấp hơn. Chọn đá ở ô đan phụ trợ trong màn đột phá, tối đa hai vật khác loại. Đột phá hỏng thì đá cũng mất.', 'hint');
      }
      chu('Đá rơi khi thắng kẻ địch từ Trúc Cơ trở lên và không kém ngươi quá hai cảnh giới, thủ lĩnh dễ rơi hơn. Người bán đá ở thị trấn có loại Hạ và Trung.');
    };
    ve();
    return tt.subscribe(ve);
  } });
}
