// Gia Tộc Sản Nghiệp. Số cân bằng ở lib/so.js, luật ở lib/luat.js, màn hình ở lib/giao_dien.js.
import { dangKyLuat } from './lib/luat.js';
import { giaoDien } from './lib/giao_dien.js';

(window.tuTienMods ??= []).push({
  id: 'gia_toc',
  boot(tt, mod) { dangKyLuat(tt, mod); },
  ready(tt, mod) { giaoDien(tt, mod); },
});
