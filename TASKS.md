# Việc cần làm

## GĐ1. Tra cứu và biên soạn tay — xong
- [x] Dựng khung máy chủ, cơ sở dữ liệu, bảng và migration (tài liệu gốc, hệ thống, sự cố, cài đặt)
- [x] F5, R7: Mã PIN vào Biên soạn, sai 5 lần khóa 5 phút, đổi PIN, số ngày nhắc cập nhật
- [x] F5, R4, R5: Thêm, sửa sự cố; duyệt (tên, ngày), thu hồi, hết hiệu lực, dùng lại; chặn trùng điều, chặn duyệt khi thiếu
- [x] F6: Tải PDF quy trình lên, ghi mã hiệu, lần ban hành, ngày hiệu lực; trả file PDF
- [x] F7: Sửa danh mục hệ thống (danh mục ban đầu theo đặc tả)
- [x] F1, F2, F3: Dữ liệu tra cứu (chỉ bản đã duyệt), tìm có dấu/không dấu, xếp hạng
- [x] Nhập 6 sự cố thử (Điều 89, 112, 121, 133, 169, 187) và file PDF mẫu
- [x] Giao diện: nối Tra cứu, Sự cố, Biên soạn, Soát và duyệt với máy chủ
- [x] F4: Xem bản gốc bằng PDF.js, mở đúng trang
- [x] Build và chạy cả ứng dụng

## GĐ2. AI soạn nháp từ quy trình PDF — đang làm
- [x] F8: Đọc chữ PDF, bỏ tiêu đề trang, chuẩn hóa dấu, tách từng điều, nhóm, trang, số bước gốc
- [x] F8: Bảng và migration cho lượt soạn, nguồn từng dòng, dòng đã soát
- [x] R1, R2, R3, R4: Kiểm tra tự động (không thấy trong bản gốc, số liệu lạ, thiếu bước), chặn duyệt khi chưa soát
- [x] F8: Gọi AI soạn từng điều (chạy nền, báo tiến độ, báo điều bỏ sót), xử lý lỗi AI
- [x] F9: Giao diện AI soạn từ PDF, màn hình soát có dấu cần chú ý và nút "Đã soát", lọc dòng cần soát
- [ ] Chạy thật trên file mẫu (cần khóa AI trong .env), build và chạy cả ứng dụng
## GĐ3. Lưu trữ và tra cứu báo cáo sự cố — xong
- [x] F12, R8, R9, R10: Bảng báo cáo, tải lên nhiều file PDF/.docx, đọc thông tin, chặn trùng và file không nhận
- [x] F13: Tìm theo nội dung (có dấu/không dấu), lọc năm, tháng, tổ máy, Cần bổ sung
- [x] F14, F15: Xem PDF/Word trên web, tải bản gốc, sửa thông tin, xóa
- [x] Giao diện: nối trang Báo cáo sự cố với máy chủ

## GĐ4. Tra cứu liên động thiết bị — đang làm
- [x] Bảng liên động trong cơ sở dữ liệu, nạp sẵn 2 bảng (Trạm 220kV 54 dòng, Tự dùng 26 dòng), API tra cứu và sửa (F16, F17)
- [x] Trang Liên động thiết bị nối API; thẻ "Liên động" trong Biên soạn (F16, F17)
- [ ] Build, kiểm tra C26–C32, đưa lên web chạy thật
## GĐ5. Dùng không mạng trên điện thoại và mã QR — chưa làm
