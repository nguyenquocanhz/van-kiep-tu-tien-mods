// Nối cảnh giới và kéo dài các bảng cân bằng. Chạy ở pha boot; số gốc đọc từ game để theo đúng phiên bản đang chơi.
import * as S from './so.js';

export function themCanhGioi(tt, mod) {
  const goc = { ...tt.core['kernel/realms'].CANH_GIOI[S.GOC] };
  const xh = tt.core['balance/social'].NPC_MIN_AGE_BY_REALM;
  const tuoiGoc = Object.fromEntries(Object.entries(xh).map(([k, v]) => [k, v[S.GOC]]));
  const doi = {};
  S.TEN.forEach((ten, i) => {
    const du = S.GOC + 1 + i;
    const tuVi = Math.round(goc.tuViMoiTieu * S.heTuVi(du));
    const tho = Math.round(goc.thoNguyen * S.heThoNguyen(du));
    const p = S.tiLeDotPha(du);
    const cg = mod.addRealm({
      id: `tcg_${du}`, ten, thoNguyen: tho, tuViMoiTieu: tuVi, tiLeDotPha: p,
      namXungKich: goc.namXungKich, mocBeQuan: [...goc.mocBeQuan],
      tocDoDiLai: Math.round(goc.tocDoDiLai * S.heDiDuong(du)), tamDiLai: Math.round(goc.tamDiLai * S.heLinhLuc(du)),
    });
    const k = cg - S.GOC;
    const dat = (khoa, v) => { doi[`${khoa}.${cg}`] = v; };
    const le = (x) => Math.round(x * 10) / 10;
    dat('cultivation.REALM_CULTIVATION_PER_STAGE', tuVi);
    dat('breakthrough.REALM_BREAKTHROUGH_BASE', p);
    // Có tới 94 lần đột phá nên mỗi lần trượt phải nhẹ hơn Hóa Thần nhiều
    dat('breakthrough.FAIL_DEATH_BELOW', 0.002);
    dat('breakthrough.PREV_FAIL_PENALTY', 0.02);
    dat('social.NPC_BREAKTHROUGH_DEATH', 0.01);
    dat('cultivation.DAN_DIEN', le(16 * S.heLinhLuc(du)));
    dat('cultivation.LINH_LUC_CHUAN', le(50 * S.heLinhLuc(du)));
    dat('combat.PHAP_LUC_SPIRIT_STANDARD', le(70 * S.heLinhLuc(du)));
    dat('combat.ENEMY_BASE_STAT', 30 + 4 * k);
    dat('familiar.NPC_SENSE_BY_REALM', 30 + 4 * k);
    for (const [muc, v] of Object.entries({ lau_la: 30, thuong: 55, tinh_anh: 65, boss: 80 })) dat(`combat.ENEMY_PHYSIQUE.${muc}`, v + 4 * k);
    dat('travel.REALM_TRAVEL_SPEED', Math.round(24 * S.heDiDuong(du)));
    dat('sect.HAN_VANG_CANH_GIOI', le(8 * S.heThoNguyen(du)));
    for (const [pc, tuoi] of Object.entries(tuoiGoc)) dat(`social.NPC_MIN_AGE_BY_REALM.${pc}`, Math.round(tuoi * S.heThoNguyen(du)));
  });
  mod.setBalance(doi);
}
