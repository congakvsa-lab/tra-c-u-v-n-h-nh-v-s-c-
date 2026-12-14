// DỮ LIỆU THỬ cho giao diện mẫu Diễn tập sự cố (minh họa). Sự cố lấy nguyên văn từ dữ liệu đã duyệt.
// Khi xây thật (xay-app), phần này thay bằng lệnh gọi /api.
import type { Muc } from "./types"

export type BuocDT = { so: number; text: string; dieuKien?: string }
export type CauDT = {
  id: number; maHieu: string; lan: string; dieu: number; ten: string; muc: Muc
  phanHe: "to-may" | "chung" | "tram" | "dap-tran"
  tinHieu: string[]; hienTuong: string[]; nguyenNhan: string[]
  buoc: BuocDT[]; buocBay: string[]; trangTu: number; trangDen: number
}

export const CAU_MAU: CauDT[] = [
 {
  "id": 207,
  "maHieu": "QT-VH-06",
  "lan": "4",
  "dieu": 23,
  "ten": "Tắc bộ lọc của bơm lọc dầu",
  "tinHieu": [
   "STUCK OIL FILTER PUMP"
  ],
  "hienTuong": [
   "Sáng đèn “STUCK OIL FILTER PUMP” tại tủ điều khiển tại chỗ và tủ điều khiển đập tràn. Báo còi;",
   "Rơ le chênh áp đường dầu hồi F3 tác động."
  ],
  "nguyenNhan": [
   "Trong quá trình vận hành bộ lọc bị nghẹt làm áp lực trước bộ lọc tăng cao tác động;",
   "Rơ le báo chênh áp đường dầu hồi F3 tác động nhầm."
  ],
  "buoc": [
   {
    "so": 1,
    "text": "Ghi nhận sự cố, Reset đèn và còi báo. Báo Trưởng ca đương phiên;"
   },
   {
    "so": 2,
    "text": "Tiếp tục theo dõi bơm lọc dầu;"
   },
   {
    "so": 3,
    "text": "Báo cáo Trưởng ca đương phiên. Báo PXSC."
   }
  ],
  "muc": "bao-dong",
  "trangTu": 14,
  "trangDen": 14,
  "buocBay": [
   "Cho phép Reset sự cố và tiếp tục vận hành. Báo Trưởng ca đương phiên. Báo PXSC.",
   "Kiểm tra bồn nhiên liệu và bổ sung nếu thiếu;"
  ],
  "phanHe": "dap-tran"
 },
 {
  "id": 208,
  "maHieu": "QT-VH-06",
  "lan": "4",
  "dieu": 24,
  "ten": "Sự cố nguồn cung cấp",
  "tinHieu": [
   "POWER FAULT"
  ],
  "hienTuong": [
   "Sáng đèn đỏ “POWER FAULT” tại tủ điều khiển tại chỗ và phòng điều khiển Đập tràn - Báo còi;",
   "Bơm và cửa sẽ dừng nếu đang vận hành."
  ],
  "nguyenNhan": [
   "Sự cố đường dây 22 kV;",
   "Sự cố Máy biến áp BFT03/BFT04, rớt FCO Đập tràn;",
   "Chạm chập, ngắn mạch bên trong các tủ phân phối;",
   "Do chạm chập bên trong tủ điều khiển tại chỗ hoặc trong động cơ."
  ],
  "buoc": [
   {
    "so": 1,
    "text": "Xác nhận sự cố, Reset đèn và còi báo. Báo Trưởng ca đương phiên;"
   },
   {
    "so": 2,
    "text": "a. Chưa cần nguồn ngay: Cắt MCB tổng đầu vào, chờ khi có điện lưới 22kV (Kiểm tra bằng tín hiệu đèn) thì đóng lại MCB tổng.\nb. Cần có nguồn ngay để vận hành cửa: Chuyển nguồn cấp sang Diesel (OFF MCB tổng, đóng MCB từ Diesel), sau đó chạy Diesel.",
    "dieuKien": "Nguyên nhân 1 hoặc 2"
   },
   {
    "so": 3,
    "text": "Cắt MCB tổng, kiểm tra bên trong các tủ phân phối. Nếu MCB bị Trip thì treo biển cấm thao tác tại MCB bị sự cố. Báo Trưởng ca đương phiên. Báo PXSC;",
    "dieuKien": "Nguyên nhân 3"
   },
   {
    "so": 4,
    "text": "Nếu MCB bị Trip thì treo biển cấm thao tác tại MCB sự cố. Báo Trưởng ca đương phiên. Báo PXSC;",
    "dieuKien": "Nguyên nhân 4"
   },
   {
    "so": 5,
    "text": "Báo cáo Trưởng ca đương phiên."
   }
  ],
  "muc": "khan-cap",
  "trangTu": 14,
  "trangDen": 15,
  "buocBay": [
   "Tiếp tục theo dõi bơm lọc dầu;"
  ],
  "phanHe": "dap-tran"
 },
 {
  "id": 2,
  "maHieu": "QT-VH-09",
  "lan": "04",
  "dieu": 112,
  "ten": "Sự cố Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2 (1WDX –> 4WDX)",
  "tinHieu": [
   "U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH",
   "Thrust bearing pad 1 –>4 temperature",
   "Unit faults shutdown",
   "UNIT FAULT",
   "1WDX –> 4WDX"
  ],
  "hienTuong": [
   "Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2: ĐN3(55 °C), ĐN4(70 °C) (trước đó có thể xảy ra và báo sự cố cấp 1 “U1(2) THRBRG PAD 1 TEMP HIGH”;",
   "Sáng đèn sự cố nhóm 8 ‘Thrust bearing pad 1 –>4 temperature’ và đèn ‘Unit faults shutdown’ tại màn hình LCU;",
   "Báo sự cố “U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH” tại máy tính phòng CCR và tại LCU1(2);",
   "Tác động relay và sáng đèn Sự cố tổ máy “UNIT FAULT” tại tủ LCU1(2) phòng LCU, tổ máy tự động giảm tải về 0 và dừng nhanh. Báo còi."
  ],
  "nguyenNhan": [
   "Lưu lượng nước làm mát ổ đỡ bị giảm do xì, vật lạ gây nghẹt ống dẫn, van chưa mở hết, đĩa van bị rớt;",
   "Các bộ làm mát bẩn làm hiệu suất làm mát bị giảm thấp;",
   "Bơm nước làm mát bị sự cố và Jetpump dự phòng không kịp thời đưa vào;",
   "Dầu bôi trơn bị lẫn nước, bị bẩn, lượng dầu bị thiếu;",
   "Cách điện của các segment đỡ bị hỏng;",
   "Do độ di, đảo trục lớn."
  ],
  "buoc": [
   {
    "so": 1,
    "text": "Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia;"
   },
   {
    "so": 2,
    "text": "Kiểm tra tại chỗ: Nhiệt độ dầu ổ đỡ, áp lực, lưu lượng nước làm mát;"
   },
   {
    "so": 3,
    "text": "Cô lập hệ thống nước, kiểm tra xử lý van bị hỏng (rơi cùi van gây nghẹt ống). Kiểm tra các van tay liên quan, mở các van hoàn toàn; Nếu tốt cho phép giải trừ sự cố đưa tổ máy về dự phòng, báo Điều độ viên Quốc gia. Nếu xử lý không được thì án động tổ máy, báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo lãnh đạo Genco1.",
    "dieuKien": "Nguyên nhân 1"
   },
   {
    "so": 4,
    "text": "Phải súc rửa các bộ làm mát nếu đã bẩn nhiều, kiểm tra súc rửa các bộ lọc thô;",
    "dieuKien": "Nguyên nhân 2"
   },
   {
    "so": 5,
    "text": "Kiểm tra Bơm nước làm mát, reset chạy lại nếu không thành công kiểm tra chạy Jetpump dự phòng. Khi hệ thống nước chạy ổn định đưa tổ máy về dự phòng báo A0. Báo Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo lãnh đạo Genco1.",
    "dieuKien": "Nguyên nhân 3"
   },
   {
    "so": 6,
    "text": "Sau khi máy dừng hoàn toàn án động Tổ máy. Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1.",
    "dieuKien": "Nguyên nhân 4, 5, 6"
   }
  ],
  "muc": "dung-may",
  "trangTu": 100,
  "trangDen": 101,
  "buocBay": [
   "Kiểm tra trạng thái mở van hoàn toàn của các van nước liên quan ổ đỡ và tiếp tục theo dõi các thông số;",
   "Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty."
  ],
  "phanHe": "to-may"
 },
 {
  "id": 217,
  "maHieu": "QT-VH-06",
  "lan": "4",
  "dieu": 41,
  "ten": "Máy phát không mang tải – “Generating set does not go on load”",
  "tinHieu": [
   "Generating set does not go on load"
  ],
  "hienTuong": [
   "Máy chạy nhưng công suất không tăng."
  ],
  "nguyenNhan": [
   "Các MCCB đầu cực máy phát hoặc các MCCB cấp tải chưa đóng.",
   "Do bộ điều tốc bị lỗi."
  ],
  "buoc": [
   {
    "so": 1,
    "text": "Reset và ghi nhận sự cố;"
   },
   {
    "so": 2,
    "text": "Kiểm tra và ON MCCB đầu cực máy phát và các MCCB cấp tải;",
    "dieuKien": "Nguyên nhân 1"
   },
   {
    "so": 3,
    "text": "Dừng máy, Báo cáo Trưởng ca. Báo Phân xưởng sửa chữa.",
    "dieuKien": "Nguyên nhân 2"
   }
  ],
  "muc": "bao-dong",
  "trangTu": 23,
  "trangDen": 24,
  "buocBay": [
   "Kiểm tra tình trạng bộ trao đổi nhiệt còn tốt hay không;",
   "Nếu hết nhiên liệu cho dừng máy;"
  ],
  "phanHe": "dap-tran"
 },
 {
  "id": 78,
  "maHieu": "QT-VH-11",
  "lan": "02",
  "dieu": 37,
  "ten": "Van phòng nổ tác động MBA BFT01(63)",
  "tinHieu": [],
  "hienTuong": [
   "Mất toàn bộ điện tự dùng nhà máy. Máy cắt 483 (485), QBF4 bật.",
   "Sáng đèn “TRIP” trên Relay REX 521.",
   "Báo biến sự cố trên màn hình máy tính P.ĐKTT."
  ],
  "nguyenNhan": [
   "Ngắn mạch, chạm đất cuộn dây MBA.",
   "Hư hỏng cách điện gông từ, cuộn dây gây phóng điện.",
   "Chất lượng dầu kém gây phóng điện.",
   "Mạch bảo vệ tác động nhầm."
  ],
  "buoc": [
   {
    "so": 1,
    "text": "Ghi nhận sự cố, reset còi."
   },
   {
    "so": 2,
    "text": "Kiểm tra tổng thể MBA và áp lực dầu."
   },
   {
    "so": 3,
    "text": "• Cô lập MBA, Báo lãnh đạo PXVH, Phó Giám Đốc để cấp điện tự dùng nhà máy từ máy phát Diesel. Báo PXSC kiểm tra và xử lý.\n• Chỉ tái lập MBA sau khi đã đo kiểm, thử nghiệm xong và được sự cho phép của Phó giám đốc.",
    "dieuKien": "Nguyên nhân 1,2,3"
   },
   {
    "so": 4,
    "text": "Báo PXSC kiểm tra và xử lý kiểm tra. Báo Phó Giám Đốc tái lập MBA và tự dùng nhà máy.",
    "dieuKien": "Nguyên nhân 4"
   }
  ],
  "muc": "khan-cap",
  "trangTu": 28,
  "trangDen": 28,
  "buocBay": [
   "Kiểm tra khóa chọn lựa khi chạy máy có đúng vị trí chưa (chạy tại chỗ ở vị trí RUN, chạy từ xa ở vị trí AUTO).",
   "Kiểm tra bồn nhiên liệu và bổ sung nếu thiếu."
  ],
  "phanHe": "chung"
 }
]

export const NHAN_VIEN_MAU = [
  { id: 1, ten: "Nguyễn Văn A", an: false },
  { id: 2, ten: "Trần Thị B", an: false },
  { id: 3, ten: "Lê Văn C", an: false },
  { id: 4, ten: "Phạm Văn D", an: true },
]

export const ON_LAI_MAU = [
  { suCo: "QT-VH-09 · Điều 112 · Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2", hen: "13/12/2026", dat: 0, denHen: true },
  { suCo: "QT-VH-06 · Điều 24 · Sự cố nguồn cung cấp", hen: "15/12/2026", dat: 1, denHen: false },
  { suCo: "QT-VH-05 · Điều 63 · Sự cố so lệch thanh cái C21 (87BT)", hen: "19/12/2026", dat: 2, denHen: false },
]

export const LICH_SU_MAU = [
  { ngay: "12/12/2026 09:15", phamVi: "Đập tràn", muc: "Tất cả", soCau: 5, dat: 3, diemTB: 86, giay: 212 },
  { ngay: "10/12/2026 14:40", phamVi: "Tổ máy", muc: "Dừng máy", soCau: 10, dat: 6, diemTB: 79, giay: 540 },
  { ngay: "08/12/2026 08:05", phamVi: "Tất cả", muc: "Tất cả", soCau: 5, dat: 5, diemTB: 100, giay: 190 },
]

export type LuotMau = { ngay: string; nguoi: string; phanHe: string; suCo: string; diem: number; giay: number; sai: number; bay: boolean }
export const LUOT_MAU: LuotMau[] = [
  { ngay: "12/12/2026 09:16", nguoi: "Nguyễn Văn A", phanHe: "Đập tràn", suCo: "QT-VH-06 · Điều 23 · Tắc bộ lọc của bơm lọc dầu", diem: 100, giay: 34, sai: 0, bay: false },
  { ngay: "12/12/2026 09:17", nguoi: "Nguyễn Văn A", phanHe: "Đập tràn", suCo: "QT-VH-06 · Điều 24 · Sự cố nguồn cung cấp", diem: 80, giay: 58, sai: 0, bay: true },
  { ngay: "12/12/2026 09:19", nguoi: "Nguyễn Văn A", phanHe: "Đập tràn", suCo: "QT-VH-06 · Điều 41 · Máy phát không mang tải", diem: 100, giay: 75, sai: 0, bay: false },
  { ngay: "10/12/2026 14:42", nguoi: "Trần Thị B", phanHe: "Tổ máy", suCo: "QT-VH-09 · Điều 112 · Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2", diem: 83, giay: 49, sai: 1, bay: false },
  { ngay: "10/12/2026 14:44", nguoi: "Trần Thị B", phanHe: "Tổ máy", suCo: "QT-VH-09 · Điều 89 · Bảo vệ So lệch máy phát (87G)", diem: 100, giay: 41, sai: 0, bay: false },
  { ngay: "09/12/2026 10:02", nguoi: "Lê Văn C", phanHe: "Hệ thống chung", suCo: "QT-VH-11 · Điều 37 · Van phòng nổ tác động MBA BFT01 (63)", diem: 60, giay: 66, sai: 2, bay: true },
  { ngay: "09/12/2026 10:04", nguoi: "Lê Văn C", phanHe: "Trạm phân phối", suCo: "QT-VH-05 · Điều 63 · Sự cố so lệch thanh cái C21 (87BT)", diem: 75, giay: 52, sai: 1, bay: false },
  { ngay: "05/11/2026 08:30", nguoi: "Phạm Văn D", phanHe: "Tổ máy", suCo: "QT-VH-09 · Điều 112 · Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2", diem: 67, giay: 80, sai: 2, bay: false },
]
