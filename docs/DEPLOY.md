# Đưa website Mỹ Phẩm lên mạng

Hướng dẫn này dùng Railway cho MySQL và API Express, Render Static Site cho giao diện React. Cần tạo tài khoản trên hai dịch vụ và kết nối repository GitHub `tan0812-g/mypham-ai`.

## 1. Tạo MySQL trên Railway

Trong Railway, tạo project mới rồi thêm dịch vụ **MySQL**. Ghi lại `MYSQLHOST`, `MYSQLPORT`, `MYSQLUSER`, `MYSQLPASSWORD`, `MYSQLDATABASE` trong tab Variables. Khi cần nhập dữ liệu từ máy, bật **Public Access / TCP Proxy** trong phần Networking của MySQL và lấy host, port công khai. Không đưa mật khẩu vào Git.

Trên Mac có XAMPP, từ thư mục gốc của project chạy lệnh dưới đây. Thay `HOST_CONG_KHAI`, `PORT_CONG_KHAI`, `USER_RAILWAY` và `TEN_DATABASE` bằng thông tin Railway trước khi chạy. Lệnh `-p` sẽ hỏi mật khẩu riêng trong Terminal:

```bash
/Applications/XAMPP/xamppfiles/bin/mysql -h HOST_CONG_KHAI -P PORT_CONG_KHAI -u USER_RAILWAY -p TEN_DATABASE < database/mypham_ai.sql
/Applications/XAMPP/xamppfiles/bin/mysql -h HOST_CONG_KHAI -P PORT_CONG_KHAI -u USER_RAILWAY -p TEN_DATABASE < database/migrations/2026-11-27-staff-permissions.sql
```

File SQL hiện có tài khoản mẫu với mật khẩu `password`. Trước khi gửi link web cho người khác, đăng nhập quản trị và đổi mật khẩu, khóa hoặc thay tài khoản nhân viên và khách hàng mẫu. Cần kiểm tra dữ liệu sản phẩm và ảnh mẫu trước khi công khai.

## 2. Đưa backend lên Railway

Trong cùng project Railway, thêm service từ GitHub repository này. Chọn **Root Directory** là `server`, build bằng `npm ci`, start bằng `npm start`. Bật Public Networking và tạo domain HTTPS; kiểm tra địa chỉ API có hậu tố `/api/health`.

Đặt các biến môi trường cho backend:

| Biến | Giá trị |
| --- | --- |
| `DB_HOST` | `MYSQLHOST` của dịch vụ MySQL |
| `DB_PORT` | `MYSQLPORT` của dịch vụ MySQL |
| `DB_USER` | `MYSQLUSER` của dịch vụ MySQL |
| `DB_PASSWORD` | `MYSQLPASSWORD` của dịch vụ MySQL |
| `DB_NAME` | `MYSQLDATABASE` của dịch vụ MySQL |
| `CLIENT_ORIGIN` | URL HTTPS của giao diện Render, không có dấu `/` cuối |
| `NODE_ENV` | `production` |

Railway cung cấp biến `PORT` cho web service; không dùng cổng `3308` của XAMPP trên cloud. Có thể để Railway cấp `PORT` tự động. `PAYMENT_ACCOUNT_NO` và `PAYMENT_WEBHOOK_SECRET` chỉ cần khi kết nối dịch vụ báo giao dịch ngân hàng; chuyển khoản QR chưa tự xác nhận tiền.

## 3. Đưa frontend lên Render

Chọn **New > Static Site**, kết nối cùng repository, nhánh `main`, **Root Directory** là `client`, **Build Command** là `npm ci && npm run build`, **Publish Directory** là `dist`. Trước khi deploy, đặt biến `VITE_API_URL` bằng URL HTTPS của API Railway, không có dấu `/` cuối; Vite đưa giá trị này vào bản build. Nếu dùng QR, đặt thêm các biến `VITE_PAYMENT_BANK_ID`, `VITE_PAYMENT_ACCOUNT_NO`, `VITE_PAYMENT_ACCOUNT_NAME`, `VITE_PAYMENT_BANK_NAME`. Các biến có tiền tố `VITE_` xuất hiện trong mã phía trình duyệt, nên không đặt mật khẩu hoặc khóa bí mật ở đây.

Trong **Redirects/Rewrites**, thêm quy tắc: Source `/*`, Destination `/index.html`, Action `Rewrite`. Quy tắc này cho phép tải trực tiếp `/admin/login`, `/san-pham/1` và các đường dẫn React Router.

Sau khi Render cấp URL, quay lại Railway đặt `CLIENT_ORIGIN` bằng đúng URL đó rồi redeploy backend. Nếu đổi `VITE_API_URL`, redeploy frontend để bản build mới nhận giá trị.

## 4. Kiểm tra sau khi lên mạng

1. Mở trang chủ và `/admin/login` bằng URL Render; tải lại trang ở các đường dẫn con.
2. Kiểm tra danh mục, ảnh sản phẩm, đăng nhập và đặt đơn COD thử.
3. Xem đơn trong trang quản trị, hủy đơn và kiểm tra tồn kho.
4. Tải báo cáo CSV; kiểm tra trang QR hiển thị thông tin tài khoản đúng.

Ảnh có sẵn trong Git sẽ đi theo bản deploy. Ảnh upload mới hiện ghi vào thư mục cục bộ `server/uploads/products`; trên dịch vụ không có lưu trữ bền vững chúng có thể mất khi redeploy hoặc restart. Trước khi dùng chức năng upload ảnh trong vận hành thực tế, cần gắn volume bền vững cho thư mục upload hoặc chuyển sang kho lưu trữ ảnh riêng. Dữ liệu MySQL cũng cần bật sao lưu theo khả năng của gói dịch vụ.
