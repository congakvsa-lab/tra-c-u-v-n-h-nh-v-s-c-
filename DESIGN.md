# Giao diện

## Phong cách của ứng dụng này
Trạng thái: **đã chọn** (phương án C).

| Mục | Giá trị |
|---|---|
| Bảng màu (id) | tùy chỉnh theo người dùng (sửa tay trong `frontend/src/theme.css`, không chạy lại apply-theme.js): nền #F8FAFC, chữ #0F172A, nút chính #1E40AF, viền focus #3B82F6, đường kẻ #E2E8F0, thanh bên tối #0F172A |
| Font (id) | be-vietnam-pro-noto-sans |
| Bố cục | Menu bên trái; trang Tra cứu chia đôi trên màn hình rộng (tìm kiếm và cây tổ máy → hệ thống → sự cố bên trái, nội dung sự cố bên phải), trên điện thoại mở trang riêng; trang sự cố có ô "Xử lý ngay" nổi bật, các mục xếp chồng và thanh nhảy nhanh. |

## Quy tắc
- Dùng thành phần shadcn/ui có sẵn, không tự làm lại. Icon Lucide, không emoji.
- Tình trạng **chỉ** thể hiện bằng nhãn (`badge`) có chữ: không tô nền dòng hay thẻ, không thêm vạch màu ở mép.
- Mục không có giá trị thì không hiện (thẻ, danh sách) hoặc để trống (bảng); không viết "Ngày trả: —".
- Màu nhãn: đạt `bg-green-100 text-green-800`, cảnh báo `bg-amber-100 text-amber-900`, lỗi `bg-red-100 text-red-800`.
- Mỗi trang một nút hành động chính. Xóa thì hỏi lại.
- Có trạng thái đang tải, chưa có dữ liệu, báo lỗi.
- Tiếng Việt, không thuật ngữ. Ngày `dd/mm/yyyy`, số kiểu `1.234,5`.
- Không tải gì từ mạng khi ứng dụng chạy.
