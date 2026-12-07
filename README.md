# Mảnh

Website bán hàng của Mảnh: phụ kiện và quà tặng từ vải vụn, kể chuyện cổ tích Việt. Node.js, Express, EJS, MySQL.

## Chạy thử trên máy

Cần Node.js 22.13 trở lên.

```
npm install
npm run dev
```

Mở http://localhost:3000. Trang quản trị ở `/quan-tri`, mật khẩu chạy thử là `manh-demo`. Bản chạy thử lưu dữ liệu trong `data/manh.db`; xóa file này để làm lại từ đầu.

`npm test` chạy bộ kiểm thử.

## Đưa lên mạng

**Bản GitHub Pages:** https://mngoc19123.github.io/manh-shop/. Có giỏ hàng, đặt mua COD, giữ chỗ workshop, báo giá và tra cứu đơn; đơn về Google Sheet sau khi nối theo [nhan-don/HUONG-DAN.md](nhan-don/HUONG-DAN.md), chưa nối thì khách chép nội dung đơn và tự nhắn cho Mảnh. Không có trang quản trị online và lời nhắn NFC. `index.html` và `web/` do máy tạo, đừng sửa tay. Sau khi sửa giao diện hoặc sản phẩm trên máy, chạy `npm run pages` rồi commit và push.

**Bản đầy đủ (Hostinger):** xem [HUONG-DAN-DEPLOY.md](HUONG-DAN-DEPLOY.md).

## Sửa ở đâu

| Muốn đổi | Chỗ sửa |
| --- | --- |
| Sản phẩm, ảnh, giá, tồn kho, workshop, liên hệ, phí giao | Trang quản trị |
| Nền lụa đỏ, vàng kim, màu chữ và ô của trang khách | Đầu file `public/css/nen-lua.css` |
| Tranh nền (lụa đỏ, dải lụa vàng, hoa batik, cành mai, đèn lồng) | `art/lua.js` và cuối `art/build.js`, rồi chạy `node art/build.js lua` (hoa batik: `node art/build.js roi-`) |
| Màu nút, phông chữ, màu trang quản trị | Đầu file `public/css/site.css` |
| Giỏ hàng và form của bản GitHub Pages | `public/js/tinh.js`; nơi nhận đơn ở `public/js/noi-nhan-don.js` |
| Logo chữ "Mảnh" và biểu tượng trên tab | `art/logo.js`, rồi chạy `node art/logo.js`; hoặc thay thẳng `public/logo.svg`, `public/favicon.svg` |
| Nội dung sáu truyện | `src/tales.js` |
| Mức giá hộp quà doanh nghiệp | `PACKS` trong `src/util.js` |
| Chính sách, giới thiệu | `views/policy.ejs`, `views/about.ejs` |
| Độ bo góc của các ô | `--r`, `--r2` ở đầu `public/css/site.css` |
| Tranh vải chắp | `art/`, sau đó chạy `npm run art` |
| Chuyển động (tốc độ, biên độ) | `public/css/dong.css`, `public/js/dong.js`; phần nào trong tranh động thì ở các lệnh `mv(...)` trong `art/build.js` |

Phông Phudu và Be Vietnam Pro dùng giấy phép OFL, kèm trong `public/fonts`.

## Đăng web từ repo private (Cloudflare Pages)

Cloudflare chỉ đăng thư mục `dist/` do `dong-goi.js` gom ra (trang khách xem, ảnh, CSS, JS), không đăng code máy chủ. Cài đặt khi nối repo: production branch `main`, framework preset **None**, build command `node dong-goi.js`, build output directory `dist`. Thêm biến `SKIP_DEPENDENCY_INSTALL` = `1` để khỏi cài thư viện không dùng tới.

Cập nhật web: sửa, chạy `npm run pages`, commit, push; Cloudflare tự đăng lại. Dùng tên miền riêng thì thêm biến `PAGES_URL`. Sau khi có địa chỉ mới, đổi `TRANG_WEB` trong `nhan-don/Code.gs` cho khớp.
