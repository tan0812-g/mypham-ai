# Bảng kiểm thử thủ công Mỹ Phẩm AI

Ngày chạy: ____ / ____ / ______    Người kiểm thử: __________________

Môi trường: Node.js ______; MySQL ______; trình duyệt ______; bản commit ______.

Chạy `cd server && npm run test:report` trước. Dùng dữ liệu thử; sau mỗi tình huống ghi **Đạt**, **Lỗi** hoặc **Chưa chạy** và mô tả bằng chứng (mã đơn, ảnh chụp màn hình, thông báo lỗi). Không thực hiện chuyển khoản thật chỉ để thử web.

| Mã | Tình huống và thao tác | Kết quả mong đợi | Kết quả thực tế / bằng chứng | Trạng thái |
| --- | --- | --- | --- | --- |
| TC01 | Đăng nhập khách hàng, tải lại trang, vào Trang chủ rồi Sản phẩm | Vẫn đăng nhập đúng tài khoản khách | | Chưa chạy |
| TC02 | Đăng nhập admin ở tab khác, quay về tab khách | Tài khoản khách và admin không bị lẫn | | Chưa chạy |
| TC03 | Đăng nhập sai mật khẩu, rồi đăng xuất | Sai mật khẩu bị chặn; sau đăng xuất không truy cập được dữ liệu riêng | | Chưa chạy |
| TC04 | Tạo đơn COD với 1 sản phẩm còn hàng; ghi mã đơn | Tổng tiền theo giá server, đơn xuất hiện trong lịch sử | | Chưa chạy |
| TC05 | So tồn kho trước và sau TC04 bằng trang quản trị | Số đang giữ tăng đúng số lượng đặt; số còn bán giảm tương ứng | | Chưa chạy |
| TC06 | Hủy đơn ở TC04; kiểm tra lại tồn kho | Đơn chuyển Đã hủy; số đang giữ được trả lại | | Chưa chạy |
| TC07 | Đặt số lượng vượt tồn và dùng số lượng 0 | Không tạo đơn, có thông báo dễ hiểu | | Chưa chạy |
| TC08 | Đặt đơn thanh toán QR nhưng chưa chuyển tiền | Đơn ở trạng thái chờ xác nhận tiền, không hiện đã thanh toán | | Chưa chạy |
| TC09 | Đăng nhập nhân viên chỉ có quyền đơn hàng; mở trang Sản phẩm, Báo cáo, Nhân viên | Các chức năng ngoài quyền bị chặn cả trên giao diện và API | | Chưa chạy |
| TC10 | Admin cấp/tháo một quyền cho nhân viên, thử lại | Quyền mới có hiệu lực; quyền bị tháo không còn dùng được | | Chưa chạy |
| TC11 | Upload ảnh chính và ảnh hover JPG/PNG/WebP cho sản phẩm thử | Ảnh xuất hiện đúng sản phẩm và đúng vị trí; tải lại trang vẫn còn | | Chưa chạy |
| TC12 | Upload file sai định dạng hoặc quá 5 MB | Có thông báo lỗi; ảnh cũ không bị thay | | Chưa chạy |
| TC13 | Xuất báo cáo tuần, tháng, quý, năm; mở file CSV | File tải được, có kỳ hiện tại/kỳ trước, tồn kho và dữ liệu khớp giao diện | | Chưa chạy |
| TC14 | Chạy `npm run lint` và `npm run build` trong `client` | Cả hai lệnh kết thúc với mã 0 | | Chưa chạy |

## Ghi chú lỗi

Ghi theo mẫu: mã tình huống; các bước tái hiện; kết quả thực tế; kết quả mong đợi; ảnh chụp hoặc log; mức độ ảnh hưởng.

## Kết luận

Đạt: ____ / 14    Lỗi: ____ / 14    Chưa chạy: ____ / 14

Các lỗi cần sửa trước khi bàn giao: ________________________________________________
