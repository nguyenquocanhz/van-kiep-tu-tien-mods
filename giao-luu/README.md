# Máy chủ giao lưu

Máy chủ cho mod `mods/giao_luu`: luận đạo, tặng quà, giao dịch hai chiều, chợ. Chạy trên Cloudflare Workers, mỗi phòng là một Durable Object dùng SQLite.

## Đưa lên Cloudflare

Trong thư mục này:

1. `npx wrangler login` rồi đăng nhập tài khoản Cloudflare.
2. `npx wrangler deploy`. Lệnh in ra địa chỉ dạng `https://giao-luu-van-kiep.<tên>.workers.dev`.
3. Ghi địa chỉ đó vào `MAY_CHU` trong `mods/giao_luu/lib/so.js` để người chơi khỏi phải gõ.

`NGUON` trong `wrangler.jsonc` là các trang được phép nối vào, cách nhau bằng dấu phẩy.

## Thử trên máy

Cần Node 24 và gói `ws`; biến `WS` trỏ tới thư mục của gói nếu nó không nằm ở đây.

- `node test/thu.mjs` chạy bài thử luật.
- `node test/may.mjs 8796` mở máy chủ thử ở `http://127.0.0.1:8796`.

## Giới hạn

- Save nằm trên máy người chơi nên máy chủ không kiểm được đồ gửi lên là thật hay do sửa save.
- Khóa nhận dạng nằm trong trình duyệt hoặc app. Xóa dữ liệu app thì thành người mới và không lấy lại được gói đang chờ.
