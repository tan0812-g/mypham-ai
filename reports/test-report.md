# Báo cáo kiểm thử Mỹ Phẩm AI

- Thời gian chạy: lúc 15:18:57 Thứ Ba, 1 tháng 12, 2026 (Việt Nam)
- Kết quả: **4/4 bước đạt**
- Node.js: v26.10.0

## Kết quả tự động

| Bước | Lệnh | Kết quả | Thời gian |
| --- | --- | --- | ---: |
| Kiểm thử backend (14 bài) | `cd server && npm test` | Đạt | 936 ms |
| Luồng nghiệp vụ trên CSDL tạm (15 bài) | `node scripts/run-isolated-tests.mjs` | Đạt | 7554 ms |
| Kiểm tra mã frontend | `cd client && npm run lint` | Đạt | 2113 ms |
| Tạo bản build frontend | `cd client && npm run build` | Đạt | 580 ms |

## Kết quả chi tiết

### Kiểm thử backend

```text
> server@1.0.0 test
> node --test

▶ luồng API: đăng nhập, quyền truy cập, đơn hàng, ảnh và xuất báo cáo
  ✔ sai mật khẩu bị từ chối (108.732375ms)
  ✔ khách hàng không xem được trang quản trị và đơn người khác (15.944916ms)
  ✔ nhân viên không sửa quyền nhân viên; quản trị truy cập được (5.826834ms)
  ✔ đặt đơn thiếu dữ liệu và hủy đơn không thuộc tài khoản bị chặn (5.40875ms)
  ✔ ảnh không hợp lệ không được lưu (1.884ms)
  ✔ báo cáo xuất CSV đủ bốn kỳ và chỉ quản trị được truy cập (25.952666ms)
  ✔ đăng xuất thu hồi phiên (5.446958ms)
✔ luồng API: đăng nhập, quyền truy cập, đơn hàng, ảnh và xuất báo cáo (455.826167ms)
✔ gộp sản phẩm trùng trong giỏ và tính tiền từ giá trong database (0.608417ms)
✔ chặn vượt số lượng còn bán kể cả khi giỏ có dòng trùng (0.484209ms)
✔ từ chối số lượng không hợp lệ thay vì tự đổi thành 1 (0.724875ms)
✔ chỉ chấp nhận chữ ký của nguyên văn body (2.57075ms)
✔ chỉ đối chiếu giao dịch tiền vào đúng tài khoản và mã đơn (0.695084ms)
✔ giữ và trả tồn kho trong transaction, sau đó rollback dữ liệu thử (85.741875ms)
ℹ tests 14
ℹ suites 0
ℹ pass 14
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 729.433459
```

### Luồng nghiệp vụ trên CSDL tạm

```text
▶ luồng đầy đủ trên cơ sở dữ liệu kiểm thử riêng
  ✔ đặt đơn COD, tính lại giá từ CSDL và giữ kho (12.030042ms)
  ✔ khách khác không xem hoặc hủy được đơn (4.989083ms)
  ✔ hủy đơn trả lại số lượng giữ (6.921708ms)
  ✔ chặn đặt quá tồn kho và số lượng không hợp lệ (3.768583ms)
  ✔ hai khách mua đồng thời sản phẩm còn một chiếc (11.314292ms)
  ✔ đơn QR chờ xử lý thanh toán (7.224ms)
  ✔ nhân viên bị chặn quản lý nhân viên; admin đổi quyền có hiệu lực (18.141917ms)
  ✔ upload ảnh chính và ảnh hover đúng sản phẩm (16.413458ms)
  ✔ xuất CSV tuần, tháng, quý, năm (17.521875ms)
✔ luồng đầy đủ trên cơ sở dữ liệu kiểm thử riêng (481.546292ms)
ℹ Mã đơn thử: #MPAI-0010
ℹ tests 10
ℹ suites 0
ℹ pass 10
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 666.089958
▶ trình duyệt: khách mua hàng, quản trị xuất báo cáo, màn hình điện thoại
  ✔ khách đăng nhập, chuyển trang và đặt đơn COD trên giao diện (1075.620667ms)
  ✔ admin đăng nhập và tải báo cáo CSV bốn kỳ (1306.913667ms)
  ✔ giao diện trang chủ và danh mục hiển thị trên điện thoại (692.031209ms)
  ✔ biểu mẫu đăng nhập dùng được bằng bàn phím (502.071625ms)
✔ trình duyệt: khách mua hàng, quản trị xuất báo cáo, màn hình điện thoại (5390.226167ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 5789.752042

◇ injected env (6) from server/.env
```

### Kiểm tra mã frontend

```text
> client@0.0.0 lint
> eslint .
```

### Tạo bản build frontend

```text
> client@0.0.0 build
> vite build

vite v8.3.8 building client environment for production...
transforming...
✓ 2132 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.62 kB │ gzip:   0.39 kB
dist/assets/index-Bsml7fPG.css  338.57 kB │ gzip:  51.28 kB
dist/assets/index-D5YY50-P.js   430.10 kB │ gzip: 120.00 kB

✓ built in 272ms
```

## Phạm vi chưa kiểm thử tự động

Bộ kiểm thử kiểm tra đăng nhập, phân quyền, tạo/hủy đơn, giữ/trả tồn kho, hai khách mua đồng thời, thanh toán QR chờ xử lý, tải ảnh chính và ảnh hover, xuất CSV bốn kỳ trên cơ sở dữ liệu tạm. Trình duyệt Chromium kiểm tra đăng nhập, đặt hàng, upload ảnh, tải CSV và hiển thị các trang chính ở kích thước điện thoại. Bài CSDL tạm yêu cầu quyền tạo/xóa database, mysql CLI và trình duyệt Playwright đã cài. Chưa đối chiếu chuyển khoản thật với ngân hàng; kiểm thử kích thước điện thoại không thay thế thử trên thiết bị thật.

## Kiểm thử thủ công

Bảng `reports/manual-test-checklist.md` dành cho việc nghiệm thu thêm trên thiết bị và tài khoản thực tế. Các dòng chưa ghi kết quả không được tính là đã kiểm thử thủ công.

## Cách chạy lại

Từ thư mục dự án, chạy `cd server && npm run test:report`. Lệnh sẽ ghi đè báo cáo và dữ liệu kết quả bằng lần chạy mới nhất.
