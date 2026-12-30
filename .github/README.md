# Mod Vạn Kiếp Tu Tiên

Hướng dẫn cài app và giới thiệu từng mod: https://nguyenquocanhz.github.io/van-kiep-tu-tien-mods/

| Thư mục | Mod | Bản |
| --- | --- | --- |
| `mods/tram_canh_gioi` | Trăm Cảnh Giới | 2.11.0 |
| `mods/tang_phuc` | Tăng Phúc | 1.1.0 |
| `mods/tro_ly_tu_tien` | Trợ Lý Tu Tiên | 1.4.0 |
| `mods/gia_toc` | Gia Tộc Sản Nghiệp | 1.1.0 |
| `mods/giao_luu` | Giao Lưu Đạo Hữu | 1.2.0 |
| `mods/thien_dao` | Thiên Đạo Đại Thế Giới | 1.0.0 |

`apk/` là mã nguồn app Android mở trang game và nhúng sẵn các mod trên. `giao-luu/` là máy chủ của mod Giao Lưu Đạo Hữu, chạy trên Cloudflare Workers. `trang/` là trang wiki, đăng từ nhánh `gh-pages`: `git subtree push --prefix trang origin gh-pages`.

## Nhánh

`main` luôn là bản mới nhất. Mỗi bản cập nhật có một nhánh riêng, đặt tên theo phiên bản Trăm Cảnh Giới; bản chỉ đổi mod khác thì đặt theo mod đó. File APK nằm ở mục Releases.

| Nhánh | APK | Nội dung chính |
| --- | --- | --- |
| `v2.11.0` | 1.14 | Nhân Giới chia lại thành năm cảnh, 456 pháp khí và công pháp từ Luyện Hư, Vạn Giới Thương Hội, Di Tích Tiên Nhân; thêm mod Thiên Đạo Đại Thế Giới với bảy châu mới |
| `giao-luu-v1.2.0` | 1.13 | Đấu Giá Hội nằm trong giao diện game, đặt được đạo hiệu riêng khi vào hội |
| `v2.10.0` | 1.12 | 20 mỏ Linh Tinh; Giao Lưu Đạo Hữu 1.1.0: xếp hạng, Thiên Bảng, cướp, Đấu Giá Hội, nhiều nhân vật |
| `giao-luu-v1.0.0` | 1.11 | Mod Giao Lưu Đạo Hữu: luận đạo, tặng quà, giao dịch hai chiều, chợ giữa người chơi |
| `v2.9.0` | 1.10 | Linh vực xanh đậm trên bản đồ (+70% tỉ lệ đột phá), kỳ thu đồ của các tông môn |
| `v2.8.0` | 1.9 | 29 danh hiệu giữ qua mọi kiếp, thêm điểm luân hồi lúc hết kiếp, linh thạch cho kiếp sau |
| `gia-toc-v1.1.0` | 1.8 | Bảng Tặng Quà: gửi từ xa, tặng cả nhà, không giới hạn số lần mỗi năm |
| `v2.7.1` | 1.7.1 | Truy chân linh người thân từ Luyện Khí, nút khóa ghi rõ lý do |
| `v2.7.0` | 1.7 | Truy chân linh, đòi người và ký khế ước ở Địa Phủ, Tụ Linh Trận |
| `v2.6.0` | 1.6 | Đạo Cơ Thạch nâng phẩm nền tảng |
| `v2.5.0` | 1.5 | Truy tra kẻ thù, gọi đệ tử về từ Trường Hà; thêm mod Gia Tộc Sản Nghiệp |
| `v2.4.0` | 1.4 | Pháp bảo nuôi cấp, linh thú |
| `v2.3.0` | 1.3 | Thiên kiếp nhiều đợt, nới bình cảnh, Đốn Ngộ Đan, Nhiên Thọ Đan, bậc Đan Thần |
| `v2.0.1` | 1.1, 1.2 | Trăm cảnh giới, các giới và thủ lĩnh; thêm Tăng Phúc, Trợ Lý Tu Tiên |

## Cài mod

Nén thư mục của mod thành `.zip` rồi nạp trong màn Mods của game.

## Dựng APK

Cần PowerShell 7, JDK và Android SDK 35, rồi chạy `pwsh apk\dung.ps1`. Lần đầu script tự tạo khóa ký trong `apk/khoa/`. Thư mục này không có trong repo; mất khóa thì bản sau không cài đè lên bản cũ được.
