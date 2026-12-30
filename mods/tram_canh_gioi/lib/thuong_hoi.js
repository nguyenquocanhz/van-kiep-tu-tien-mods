// Vạn Giới Thương Hội: bán pháp khí và công pháp theo từng giới. Mỗi giới một quầy, mở khi người chơi đã đặt chân tới giới đó.
import * as S from './so.js';
import { LOAI, HE_DS, doCua, idDo, giaDo, coDo, heCua } from './do_moi.js';

const CHO = /^noi\.(tran|thanh|kinh_do|phuong_thi)$/;
const so = (x) => Math.round(x).toLocaleString('vi-VN');
const phan = (x) => `${String(Math.round(x * 1000) / 10).replace('.', ',')}%`;

export function dangKyThuongHoi(tt, mod) {
  const C = tt.core;
  const chay = (ds, ctx) => C['kernel/effects'].applyEffects(ds, ctx);
  const loi = (chu) => new C['kernel/context'].LoiNguoiChoi(chu);
  const oCho = (ctx, slot) => CHO.test(C['world/places'].placeKind(ctx, ctx.run, slot)?.id ?? '');

  mod.addAction('mo_thuong_hoi', () => { setTimeout(() => mod.ui.openPanel('thuong_hoi')); return 'khong_tick'; });
  mod.addPlaceRow((ctx, { slot, closed }) => (!closed && ctx.run.nhanVat.canhGioi >= S.GOC && oCho(ctx, slot)
    ? [{ key: 'thuong_hoi', label: 'Vạn Giới Thương Hội', note: 'pháp khí, công pháp từ Luyện Hư trở lên', action: 'mo_thuong_hoi', icon: 'store' }] : []));

  mod.addAction('mua_do', (ctx, { loai, he, cg }) => {
    const { run } = ctx;
    const nv = run.nhanVat;
    if (run.tran || run.active) throw loi('Đang dở việc khác.');
    if (!oCho(ctx, run.viTri)) throw loi('Thương hội chỉ mở quầy ở trấn, thành, kinh đô và phường thị.');
    if (!Number.isInteger(cg) || !coDo(cg) || !LOAI[loai] || !heCua(cg).includes(he)) throw loi('Thương hội không có món này.');
    if (cg > nv.canhGioi) throw loi(`Món này chỉ bán cho người từ ${C['kernel/realms'].CANH_GIOI[cg].ten} trở lên.`);
    const gia = giaDo(cg, loai);
    if (nv.linhThach < gia) throw loi(`Cần ${so(gia)} linh thạch.`);
    chay([{ linh_thach: -gia }, { add_item: idDo(loai, he, cg) }], ctx);
    return 'khong_tick';
  });

  // Hạ địch từ Luyện Hư trở lên có cơ hội nhặt được đồ đúng cảnh giới của nó
  C['combat/combat'].sauThangTran.push((ctx, enemy, muc) => {
    const cg = enemy?.canh_gioi ?? 0;
    if (!coDo(cg) || cg < ctx.run.nhanVat.canhGioi - S.DO_MOI.kem) return;
    const rng = ctx.rngFor(`${S.ID}_do_moi`);
    if (rng.next() < (S.DO_MOI.roi[muc] ?? S.DO_MOI.roi.thuong)) chay([{ add_item: boc(cg, () => rng.next()).id }], ctx);
  });

  // Dùng trong di tích: nhặt một món đúng cảnh giới mình, `v` là loại hoặc "ngau"
  mod.addEffect(`${S.ID}_do_tien`, (v, ctx, _e, h) => {
    const cg = Math.max(S.GOC + 1, ctx.run.nhanVat.canhGioi);
    chay([{ add_item: boc(cg, () => h.random(), v === 'ngau' ? undefined : v).id }], ctx);
  }, { validate: (v) => (v === 'ngau' || LOAI[v] ? undefined : `cần ngau hoặc ${Object.keys(LOAI).join(', ')}`) });
}
function boc(cg, ngau, loai) {
  const ds = doCua(cg).filter((x) => !loai || x.loai === loai);
  return ds[Math.min(ds.length - 1, Math.floor(ngau() * ds.length))];
}

/** Một dòng số của món đồ để so ngay trong quầy. */
function chuSo(d) {
  const b = d.bi_dong ?? {};
  const ds = [
    d.linh_luc && `linh lực ${String(d.linh_luc).replace('.', ',')}`,
    d.chieu && `chiêu ${d.chieu.ten}`,
    b.khi_huyet && `khí huyết +${phan(b.khi_huyet)}`, b.ho_the && `hộ thể +${phan(b.ho_the)}`, b.phap_luc && `pháp lực +${phan(b.phap_luc)}`,
    b.toc_do && `tốc độ tu luyện +${phan(b.toc_do)}`,
  ].filter(Boolean).join(', ');
  return ds[0].toUpperCase() + ds.slice(1);
}

export function giaoDienThuongHoi(tt, mod) {
  const C = tt.core;
  const { CANH_GIOI } = C['kernel/realms'];
  let gioi; // quầy đang xem; chưa chọn thì là giới người chơi đang đứng
  let loai = 'binh';
  mod.ui.addPanel({ id: 'thuong_hoi', title: 'Vạn Giới Thương Hội', mount(el) {
    const { kit } = tt.ui;
    let cu = '';
    const ve = () => {
      const { run } = tt.state();
      const nv = run?.nhanVat;
      const moi = run ? JSON.stringify([gioi, loai, run.viTri, nv.canhGioi, nv.linhThach, !!(run.tran || run.active), Object.keys(nv.tuiDo).length]) : 'khong';
      if (moi === cu) return;
      cu = moi;
      el.replaceChildren();
      if (!run) { el.append(kit.text('Chưa vào kiếp nào.')); return; }
      if (nv.canhGioi <= S.GOC) {
        el.append(kit.text({ text: `Quầy đầu tiên bán đồ ${CANH_GIOI[S.GOC + 1].ten}. Tới cảnh giới đó rồi quay lại, chưởng quầy sẽ bày hàng.`, block: true }));
        return;
      }
      const toi = S.GIOI.indexOf(S.gioiCua(nv.canhGioi));
      const i = Math.min(gioi ?? toi, toi);
      const g = S.GIOI[i];
      const oCho = CHO.test(C['world/places'].placeKind(tt.game.env, run, run.viTri)?.id ?? '');
      el.append(kit.text({ text: `Mỗi giới một quầy, bán đồ tới đúng cảnh giới của ngươi. Chiêu của mỗi món theo kịp ngươi thêm ${S.DO_MOI.theoKip} cảnh giới rồi mới hụt dần. Trong túi có ${so(nv.linhThach)} linh thạch.${oCho ? '' : ' Phải đứng ở trấn, thành, kinh đô hoặc phường thị mới mua được.'}`, block: true }));
      el.append(kit.select({ options: S.GIOI.slice(0, toi + 1).map((x, k) => ({ value: String(k), label: `Quầy ${x.ten} (${S.DO_MOI.pham[k].ten})` })), value: String(i), size: 'md', onChange: (v) => { gioi = Number(v); ve(); } }));
      el.append(kit.segmented({ options: Object.entries(LOAI).map(([value, label]) => ({ value, label })), value: loai, block: true, size: 'sm', onChange: (v) => { loai = v; ve(); } }));
      const vuong = run.tran || run.active ? 'Đang dở việc khác' : oCho ? '' : 'Phải tới trấn';
      for (let cg = Math.min(g.den, nv.canhGioi); cg > S.GOC && cg >= g.tu; cg--) {
        const gia = giaDo(cg, loai);
        el.append(kit.section({ title: CANH_GIOI[cg].ten }));
        for (const he of HE_DS.filter((x) => heCua(cg).includes(x))) {
          const id = idDo(loai, he, cg);
          const d = tt.content.items.get(id);
          if (!d) continue;
          const co = nv.tuiDo[id] ?? 0;
          el.append(kit.card({
            itemId: id, title: d.ten, subtitle: `${so(gia)} linh thạch${co ? `, trong túi có ${co}` : ''}`, text: `${chuSo(d)}. ${d.mo_ta}`,
            buttons: [{ text: vuong || (nv.linhThach < gia ? 'Không đủ linh thạch' : 'Mua'), kind: 'primary', size: 'sm', disabled: !!vuong || nv.linhThach < gia, onClick: () => tt.game.modAction(mod.id, 'mua_do', { loai, he, cg }) }],
          }));
        }
      }
    };
    ve();
    return tt.subscribe(ve);
  } });
}
