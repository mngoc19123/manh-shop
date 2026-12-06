# Đưa website Mảnh lên mạng

Tên nút trên Hostinger lấy từ tài liệu của Hostinger đọc ngày 07/12/2026 và có thể thay đổi.

## 1. Đưa code lên GitHub

1. Vào https://github.com/new, đặt tên kho (ví dụ `manh-shop`), chọn **Private**, không tích thêm file nào, bấm **Create repository**.
2. Mở PowerShell trong thư mục dự án, chạy lần lượt (thay `TEN-GITHUB` bằng tên tài khoản của bạn):

```powershell
git init -b main
```
```powershell
git add .
```
```powershell
git commit -m "Website Manh"
```
```powershell
git remote add origin https://github.com/TEN-GITHUB/manh-shop.git
```
```powershell
git push -u origin main
```

Nếu Git báo chưa biết bạn là ai, chạy `git config user.name "Tên"` và `git config user.email "email"` rồi commit lại.

Các ảnh JPG tham khảo, file `.env` và dữ liệu chạy thử đã được loại ra, không lên GitHub.

## 2. Mua hosting

Theo tài liệu Hostinger, mọi gói web hosting và Cloud đều chạy được Node.js. Gói VPS cũng chạy được nhưng phải tự cài, không cần cho website này. Trước khi trả tiền, kiểm tra trang gói có ghi Node.js và MySQL.

## 3. Tạo website và database

Website cần database ngay khi khởi động. Lần triển khai đầu có thể báo lỗi nếu chưa có database, tạo xong rồi triển khai lại là được.

1. **Websites → Create site → Web App**, chọn tên miền hoặc **Continue with temporary domain**.
2. Chọn **Import your Git repository → Connect with GitHub**, cho phép truy cập và chọn kho `manh-shop`.
3. Kiểm tra cấu hình:

| Mục | Giá trị |
| --- | --- |
| Framework preset | Express |
| Node.js version | 22 hoặc 24 |
| Root directory | `/` |
| Build command | để trống |
| Entry file | `server.js` |
| Package manager | npm |

4. Ở **Environment variables**, điền:

| Biến | Giá trị |
| --- | --- |
| `ADMIN_PASSWORD` | Mật khẩu vào trang quản trị, dài và khó đoán |
| `SESSION_SECRET` | Chuỗi ngẫu nhiên, tạo bằng lệnh bên dưới |
| `DB_HOST` | `127.0.0.1` (không dùng `localhost`) |
| `DB_USER` | Tên người dùng MySQL, có tiền tố dạng `u123456789_` |
| `DB_PASSWORD` | Mật khẩu MySQL |
| `DB_NAME` | Tên database, có tiền tố dạng `u123456789_` |
| `SITE_URL` | `https://` và tên miền thật. Cần có trước khi in mã QR hoặc ghi thẻ NFC |

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

5. Bấm **Deploy**.
6. Tạo database: **Websites → Manage site → Databases → Add database → Create a new database**. Tên, người dùng và mật khẩu phải khớp với các biến ở bước 4. Nếu khác, sửa ở mục **Environment variables** rồi **Redeploy**.

Website tự tạo bảng và nhập sản phẩm mẫu ở lần chạy đầu.

## 4. Trước khi mở bán

Vào `https://ten-mien/quan-tri`. Cửa hàng mặc định **đang đóng**: khách xem được nhưng chưa đặt được.

- [ ] Sửa tên, giá, kích thước, số lượng của 23 sản phẩm mẫu, và thêm ảnh thật.
- [ ] Đặt lại ngày đóng đợt đặt trước của hai món Tết. Mặc định là 7 ngày sau lần chạy đầu.
- [ ] Thay trang nguồn gốc mẫu `MAU-TAMCAM` bằng hồ sơ thật.
- [ ] Đọc lại trang Chính sách, Về Mảnh và Quà doanh nghiệp.
- [ ] Trong **Cài đặt**: điền liên hệ, thông tin đăng ký kinh doanh và phí giao hàng.
- [ ] Bật **Mở nhận đơn**, đặt thử một đơn, rồi hủy đơn thử.

Website chưa gửi email báo đơn mới. Cả nhóm cần phân công người xem trang quản trị mỗi ngày.

## 5. Cập nhật về sau

Sửa sản phẩm và đơn hàng thì làm trong trang quản trị, không cần triển khai lại. Sửa code thì push lên GitHub, Hostinger tự triển khai bản mới:

```powershell
git add .
```
```powershell
git commit -m "Cap nhat"
```
```powershell
git push
```

Ảnh và lời nhắn của khách nằm trong MySQL nên không mất khi triển khai lại. Hãy tải bản sao lưu database định kỳ.

## Khi gặp lỗi

Xem **Runtime Logs** trong trang quản lý website.

| Dòng báo lỗi | Cách sửa |
| --- | --- |
| `Thiếu biến môi trường: …` | Thêm đúng các biến được nêu tên rồi Redeploy |
| `Access denied for user` | Sai tên người dùng, mật khẩu hoặc `DB_HOST` không phải `127.0.0.1` |
| `Unknown database` | `DB_NAME` thiếu tiền tố hoặc chưa tạo database |
| `ECONNREFUSED` | `DB_HOST` hoặc `DB_PORT` sai |

## Nguồn

- https://www.hostinger.com/support/how-to-deploy-a-nodejs-website-in-hostinger/
- https://www.hostinger.com/support/connecting-a-hostinger-mysql-database-to-a-node-js-application/
- https://docs.hostinger.com/node.js/build-settings
- https://docs.hostinger.com/node.js/environment-variables
