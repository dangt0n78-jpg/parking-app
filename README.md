# PTIT Parking - Ứng dụng Gửi xe Thông minh cho Sinh viên PTIT

Ứng dụng di động (Progressive Web App) mô phỏng hệ thống gửi xe thông minh dành cho sinh viên Học viện Công nghệ Bưu chính Viễn thông (PTIT - Cơ sở Hà Đông, 96A Trần Phú).

## Tính năng chính

1. **Giao diện nhận diện thương hiệu PTIT**
   - Tông màu đỏ PTIT (`#DE221A`), thiết kế tối ưu cho màn hình di động (kèm khung xem trước điện thoại trên máy tính để chụp ảnh đưa vào báo cáo).
   - 100% giao diện tiếng Việt, sử dụng biểu tượng vector SVG thuần túy.

2. **Thẻ vé điện tử & Quét mã QR (lấy cảm hứng từ HanoiBus)**
   - Thẻ ảo hiển thị thông tin sinh viên, MSSV, biển số xe, đối tượng ưu tiên và thời hạn vé.
   - Mã QR động tự động làm mới mỗi 30 giây kèm thanh đếm ngược và chế độ tăng độ sáng màn hình khi quét tại cổng.
   - Chế độ Quét mã QR tại trạm (hỗ trợ bật camera thật hoặc mô phỏng quét qua barrier).

3. **Mua vé gửi xe trong ứng dụng**
   - Đầy đủ gói vé lượt, vé tuần, vé tháng (xe đạp, xe số/xe máy điện, xe tay ga), vé học kỳ.
   - Chính sách **Vé sinh viên hoàn cảnh đặc biệt** (giảm 50% hoặc miễn 100%) kèm quy trình gửi minh chứng xác nhận của Phòng CTSV PTIT.
   - Thanh toán mô phỏng bằng VietQR động, Ví sinh viên PTIT hoặc thẻ nội địa.

4. **Camera AI theo dõi ô trống theo thời gian thực (Mô phỏng Máy chủ AI)**
   - Mô phỏng 4 camera AI tại Khu A1, Khu A2, Khu B và Khu C.
   - Khung hình Canvas trực tiếp hiển thị phương tiện, khung nhận diện AI, độ tin cậy, số chỗ trống theo từng khu và bản tin đồng bộ từ máy chủ.
   - Cho phép bấm mô phỏng xe vào / xe ra để kiểm chứng số lượng ô trống thay đổi tức thời.

5. **Đăng ký & Quét khuôn mặt giống Thư viện PTIT**
   - Quy trình quét khuôn mặt 3 góc độ (nhìn thẳng, nghiêng trái, nghiêng phải), đồng bộ dữ liệu sinh trắc học với hệ thống Thư viện PTIT (Tầng 2 - Nhà A2).
   - Áp dụng quy định bắt buộc: Sinh viên sử dụng khuôn mặt qua barrier cần kích hoạt **Vé tháng có trả phí** tương đương mua vé tháng gửi xe.

## Cách chạy nhanh

### Chạy trên GitHub Pages (khuyên dùng cho báo cáo)
1. Vào repository trên GitHub -> **Settings** -> **Pages**.
2. Ở mục **Source**, chọn nhánh `main` và thư mục `/ (root)`, bấm **Save**.
3. Truy cập đường dẫn `https://dangt0n78-jpg.github.io/parking-app/`.

### Chạy trên máy cá nhân (Local / LAN)
```bash
python run_local.py
```
Mở trình duyệt tại `http://localhost:8080` hoặc mở địa chỉ IP nội bộ trên điện thoại cùng Wi-Fi.
