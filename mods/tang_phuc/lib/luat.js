// Phần đổi luật: chỉ đăng ký được ở pha boot.
const NPC_GOC = { kem: 0.4, pham: 1, kha: 3, thien_tai: 6, thien_kieu: 8 };

/** Nhân mọi nguồn tu vi của người chơi; chia lại tốc độ NPC vì game tính NPC theo cùng hằng này. */
/** @param {import("game/mod/gate").TuTienApi} tt @param {import("game/mod/gate").ModHandle} mod @param {any} he */
export function nhanTuVi(tt, mod, he) {
  if (he === 1) return;
  const b = tt.core?.['balance/cultivation'];
  const doi = { 'cultivation.TU_VI_MOI_NAM': (b?.TU_VI_MOI_NAM ?? 5) * he };
  for (const [k, v] of Object.entries(b?.NPC_SPEED ?? NPC_GOC)) if (v) doi[`cultivation.NPC_SPEED.${k}`] = v / he;
  mod.setBalance(doi);
}

/** Sát thương người chơi gây ra và hộ thuẫn người chơi nhận. Đọc `cd` mỗi lần nên đổi là có hiệu lực ngay. */
/** @param {import("game/mod/gate").ModHandle} mod @param {any} cd */
export function nhanTran(mod, cd) {
  mod.modify('damage', ({ attacker, value }) => (attacker.ma === 'ta' ? value * cd.satThuong : value));
  mod.modify('shieldAmount', ({ target, value }) => (target.ma === 'ta' ? value * cd.giap : value));
}

export const thoConLai = (tt, nv) => tt.core['character/character'].thoNguyenToiDa(nv) - nv.tuoi;

/** Hành động `hoan_nguyen`: xóa phần thọ đã mất; có `con` thì bù thêm cho đủ số năm còn lại của mốc. Không giảm thọ đang có. */
/** @param {import("game/mod/gate").TuTienApi} tt @param {import("game/mod/gate").ModHandle} mod */
export function dangKyHoanNguyen(tt, mod) {
  mod.addAction('hoan_nguyen', (ctx, args) => {
    const { LoiNguoiChoi } = tt.core['kernel/context'];
    if (ctx.run.tran) throw new LoiNguoiChoi('Đang trong trận, chưa hoàn nguyên được.');
    const nv = ctx.run.nhanVat;
    nv.lifespanLost = 0;
    const con = args?.con;
    if (Number.isFinite(con)) {
      const thieu = con - thoConLai(tt, nv);
      if (thieu > 0) nv.thoNguyenThem += thieu;
    }
    return 'khong_tick';
  });
}

/** Còn món nào đang bị giảm công hiệu vì đã dùng trước đó không. */
export const coKhang = (nv) => ['drugUses', 'drugCapUses', 'calmUses'].some((k) => Object.keys(nv[k] ?? {}).length > 0);

/** Hành động `xoa_khang`: kháng dược, trần số viên mỗi cảnh giới và mức "tâm đã lặng" đều về 0. */
/** @param {import("game/mod/gate").TuTienApi} tt @param {import("game/mod/gate").ModHandle} mod */
export function dangKyXoaKhang(tt, mod) {
  mod.addAction('xoa_khang', (ctx) => {
    if (ctx.run.tran) throw new (tt.core['kernel/context'].LoiNguoiChoi)('Đang trong trận, chưa xóa kháng dược được.');
    Object.assign(ctx.run.nhanVat, { drugUses: {}, drugCapUses: {}, calmUses: {} });
    return 'khong_tick';
  });
}
