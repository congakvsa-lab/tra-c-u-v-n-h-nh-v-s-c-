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

## Chữ, màu chữ, khoảng cách (bộ quy tắc chung, áp dụng cho mọi trang)
Kiểu chữ định nghĩa một chỗ trong `frontend/src/index.css`; trang gọi tên kiểu, không ghi cỡ chữ và màu riêng.

| Kiểu | Dùng cho | Cỡ / dòng | Độ đậm | Màu |
|---|---|---|---|---|
| (đầu trang) | tiêu đề trang trên thanh đầu, đường dẫn theo menu | 18 / 26 | 600 cấp cuối | chu |
| `t-lon` | tên sự cố, tên báo cáo, tên tín hiệu đang xem | 22 / 30 | 600 | chu |
| `t-the` | tiêu đề thẻ, tiêu đề khối | 16 / 24 | 600 | chu |
| `t-muc` | tiêu đề mục nhỏ trong trang (chữ thường, không in hoa) | 14 / 20 | 600 | chu |
| `t-than` | chữ nội dung | 14 / 20 | 400 | chu |
| `t-phu` | chữ phụ, nhãn, dòng mô tả | 13 / 18 | 400 | chu-phu |
| `t-ghichu` | ghi chú nhỏ, số trục đồ thị | 12 / 16 | 400 | chu-nhat |
| `t-so` | số lớn trên ô thống kê | 24 / 28 | 600, chữ số đều | theo ô |

- Ba độ đậm: 400, 500 (nhấn nhẹ, mục menu con), 600 (tiêu đề). Không dùng 700–800 trong nội dung.
- Ba màu chữ: `chu` #0F172A, `chu-phu` #475569, `chu-nhat` #64748B (đều đủ tương phản trên nền trắng). Màu xanh, đỏ, cam chỉ dùng cho mức độ, trạng thái, liên kết.
- Số trong bảng, cột số: chữ số đều nhau (`tabular-nums`).
- Khoảng cách theo thang 4 · 8 · 12 · 16 · 24 · 32 px: trong một khối 8; giữa các khối 16; giữa hai cột lớn 24; đệm trong thẻ 16–20.
- Lề trang: mọi trang cùng lề trái của khung nội dung, không thêm lớp đệm riêng.
- Kích thước: nút và ô nhập cao 36 px (ô tìm kiếm chính 44–48 px); chip, nhãn cao 24 px; biểu tượng 16 px trong nút, 20 px ở menu cấp 1.
- Bo góc: thẻ 12 px; ô nhập và nút 8 px; chip, nhãn tròn hẳn.
- Điện thoại: tiêu đề 18 → 16 px, hai cột thành một cột, lề 12 px.
- Ngoại lệ có chủ ý: chữ trên sơ đồ và đồ thị rơ le (nhỏ để không đè hình).

- Màu chính (nút chính, thẻ đang chọn, liên kết, viền ô khi bấm): xanh cùng họ logo **#1D5FBF**, khi rê chuột #174C99, nền nhạt #EFF6FF. Nền trang #F1F5F9, nền thẻ trắng, viền thẻ #E2E8F0, viền ô nhập #CBD5E1 (người dùng chọn 22/12/2026).
- Khung ở màn hình diễn tập (Luyện, Học, Sát hạch): thanh tiêu đề nền nhạt #EEF3FB, chữ #0F2A5F, kẻ mảnh #D5DFEE bên dưới (đổi 29/12/2026), nền phụ (ô công suất, mặt tủ rơ le) #F5F8FC; thân khung trắng. Mọi khung cùng một màu; đỏ, xanh lá, vàng chỉ dành cho trạng thái (người dùng yêu cầu 27/12/2026).
