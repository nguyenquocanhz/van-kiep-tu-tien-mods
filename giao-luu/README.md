# Máy chủ giao lưu

Máy chủ cho mod `mods/giao_luu`: luận đạo, tặng quà, giao dịch hai chiều, chợ, cướp, Đấu Giá Hội, xếp hạng và Thiên Bảng. Chạy trên Cloudflare Workers, dùng Durable Object với SQLite: mỗi phòng một cái, Đấu Giá Hội là phòng `dau-gia-hoi`, bảng xếp hạng một cái riêng.

## Đưa lên Cloudflare

Trong thư mục này:

1. `npx wrangler login` rồi đăng nhập tài khoản Cloudflare.
2. `npx wrangler deploy`. Lệnh in ra địa chỉ dạng `https://giao-luu-van-kiep.<tên>.workers.dev`.
3. Ghi địa chỉ đó vào `MAY_CHU` trong `mods/giao_luu/lib/so.js` để người chơi khỏi phải gõ.

`NGUON` trong `wrangler.jsonc` là các trang được phép nối vào, cách nhau bằng dấu phẩy.

## Thử trên máy

Cần Node 24 và gói `ws`; biến `WS` trỏ tới thư mục của gói nếu nó không nằm ở đây.

- `npm test` chạy mọi bài thử luật. `test/cuop.mjs` đọc công thức từ mod, cần tệp tạm `mods/giao_luu/lib/package.json` ghi `{"type":"module"}`.
- `node test/may.mjs 8796` mở máy chủ thử ở `http://127.0.0.1:8796`. `TOC=20` cho đồng hồ chạy nhanh 20 lần, `XUC=0.01` cố định xúc xắc.

## Giới hạn

- Save nằm trên máy người chơi nên máy chủ không kiểm được đồ gửi lên là thật hay do sửa save.
- Khóa nhận dạng nằm trong trình duyệt hoặc app. Xóa dữ liệu app thì thành người mới và không lấy lại được gói đang chờ.
