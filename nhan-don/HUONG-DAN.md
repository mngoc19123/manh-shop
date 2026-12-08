# Nối web GitHub Pages với Google Sheet để nhận đơn

Làm một lần, khoảng 10 phút, miễn phí. Nên dùng tài khoản Google chung của nhóm: email báo đơn gửi về chính tài khoản này.

Khi chưa nối, đơn không tự tới Mảnh: ở bước cuối khách thấy "Còn một bước nữa" và nút chép nội dung đơn để nhắn cho Mảnh.

## 1. Tạo trang tính

1. Đăng nhập tài khoản Google của nhóm, mở https://sheets.new và đặt tên, ví dụ "Đơn hàng Mảnh".
2. Chọn **Tiện ích mở rộng > Apps Script**.
3. Xóa hết chữ có sẵn, dán toàn bộ nội dung file `Code.gs` trong thư mục này, rồi bấm biểu tượng **Lưu**.

## 2. Chạy cài đặt

1. Ở thanh trên, chọn hàm **caiDat** rồi bấm **Chạy**.
2. Google hỏi quyền: chọn tài khoản của nhóm. Nếu hiện "Google chưa xác minh ứng dụng này", bấm **Nâng cao** rồi **Đi tới dự án**. Cảnh báo này hiện vì mã do nhóm tự dán, không phải ứng dụng trên cửa hàng.
3. Quay lại trang tính, bạn sẽ thấy ba trang mới: **Đơn hàng**, **Workshop**, **Báo giá**.

Bước này cần bản web mới đã ở trên mạng, vì mã đọc giá từ `web/du-lieu.js`.

## 3. Lấy đường dẫn

1. Trong Apps Script, bấm **Triển khai > Tùy chọn triển khai mới**.
2. Bấm hình bánh răng, chọn **Ứng dụng web**.
3. **Thực thi bằng tên:** Tôi. **Người có quyền truy cập:** Bất kỳ ai.
4. Bấm **Triển khai** rồi chép **URL ứng dụng web** (kết thúc bằng `/exec`).

"Bất kỳ ai" chỉ cho phép gửi đơn và tra đơn bằng đúng mã cùng số điện thoại. Không ai mở được trang tính nếu nhóm không chia sẻ.

## 4. Dán vào web

Mở `public/js/noi-nhan-don.js`, dán đường dẫn vào giữa hai dấu nháy:

```js
window.NOI_NHAN_DON = 'https://script.google.com/macros/s/.../exec';
```

Commit và push (hoặc sửa thẳng file này trên GitHub). Khoảng 10 phút sau, đặt thử một đơn: bước cuối phải hiện "Mảnh đã nhận đơn của bạn". Xem đơn hiện trong trang tính, rồi đổi trạng thái đơn đó thành **Đã hủy**.

## Dùng hằng ngày

- **Đổi trạng thái** ở cột Trạng thái. Khách tra cứu đơn sẽ thấy trạng thái mới.
- **Hủy đơn:** chọn "Đã hủy". Số món hoặc số chỗ được trả lại để bán tiếp. Đừng xóa dòng.
- **Tồn kho và số chỗ** trong trang quản trị trên máy là tổng số đem bán qua web này, tính cả món đã bán. Máy nhận đơn lấy số đó trừ đi các đơn chưa hủy. May thêm 10 cái thì cộng thêm 10.
- Trang sản phẩm không tự đổi sang "Hết hàng" khi bán hết; khách được báo lúc bấm đặt. Muốn hiện "Hết hàng", đặt tồn kho bằng 0 trên máy rồi xuất lại. Khi may thêm, nhập lại tổng số gồm cả món đã bán.
- **Workshop chưa chốt ngày:** web hẹn khách là lịch sẽ gửi qua email. Khi chốt, gửi email cho từng người trong trang **Workshop**, ghi ngày giờ, địa điểm, chủ đề và các hoạt động, rồi đổi trạng thái. Máy không tự gửi email này.
- **Đổi giá, sản phẩm, lịch workshop:** sửa trong trang quản trị trên máy, chạy `npm run pages`, commit và push.
- **Sửa `Code.gs`:** sau khi dán bản mới, vào **Triển khai > Quản lý các bản triển khai**, bấm bút chì, chọn **Phiên bản mới**. Cách này giữ nguyên đường dẫn.
- Tài khoản Gmail thường có giới hạn số email gửi mỗi ngày. Hết lượt thì đơn vẫn vào trang tính, chỉ không có email báo.

Đơn ở đây không hiện trong trang quản trị của bản Node.js (Hostinger). Khi chuyển sang Hostinger, dùng trang quản trị thay cho trang tính này.
