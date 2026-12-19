# Giao diện

## Phong cách của ứng dụng này
Trạng thái: **đã chọn** (phương án C).

| Mục | Giá trị |
|---|---|
| Bảng màu (id) | tùy chỉnh theo ảnh người dùng gửi (sửa tay trong `frontend/src/theme.css`, không chạy lại apply-theme.js): thanh bên xanh lam đậm #0D3A9C→#0A2F85, mục đang chọn #2563EB có vạch đỏ, nút chính #1D4ED8, nền #EEF3FB, điểm nhấn đỏ #E31E24 và vàng #FFC20E |
| Font (id) | Roboto, JetBrains Mono cho mã tín hiệu (sửa tay trong `frontend/src/theme.css`) |
| Bố cục | Menu bên trái; trang Tra cứu chia đôi trên màn hình rộng (tìm kiếm và cây tổ máy → hệ thống → sự cố bên trái, nội dung sự cố bên phải), trên điện thoại mở trang riêng; trang sự cố có ô "Xử lý ngay" nổi bật, các mục xếp chồng và thanh nhảy nhanh. |

## Quy tắc
- Dùng thành phần shadcn/ui có sẵn, không tự làm lại. Icon Lucide, không emoji.
- Tình trạng **chỉ** thể hiện bằng nhãn (`badge`) có chữ: không tô nền dòng hay thẻ, không thêm vạch màu ở mép.
- Mục không có giá trị thì không hiện (thẻ, danh sách) hoặc để trống (bảng); không viết "Ngày trả: —".
- Màu nhãn: đạt `bg-green-100 text-green-800`, cảnh báo `bg-amber-100 text-amber-900`, lỗi `bg-red-100 text-red-800`.
- Riêng nhãn mức sự cố dùng nền đậm (theo yêu cầu người dùng): Dừng máy, Khẩn cấp `bg-red-600 text-white`; Về không tải `bg-amber-400 text-amber-950`. Báo động dùng xanh dương nhạt (nhãn nền `#DBEAFE` chữ `#1D4ED8`, chấm `#60A5FA`, khung Xử lý viền `#3B82F6` nền `#EFF6FF`), theo yêu cầu người dùng 19/12/2026.
- Mỗi trang một nút hành động chính. Xóa thì hỏi lại.
- Có trạng thái đang tải, chưa có dữ liệu, báo lỗi.
- Tiếng Việt, không thuật ngữ. Ngày `dd/mm/yyyy`, số kiểu `1.234,5`.
- Không tải gì từ mạng khi ứng dụng chạy.
