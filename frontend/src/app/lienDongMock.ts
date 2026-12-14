// DỮ LIỆU THỬ cho giao diện mẫu Liên động thiết bị: chép từ interlock.pdf (đã sửa 3 chỗ người dùng xác nhận).
// Khi xây thật, dữ liệu này nạp vào cơ sở dữ liệu và trang gọi /api.
export type DongLD = { stt: number; thietBi: string; thaoTac: string; dieuKien: string[]; ghiChu?: string }
export const NGUON_LD = "Bảng điều kiện liên động thiết bị – Trạm 220kV Đồng Nai 3, Đồng Nai 4 (interlock.pdf)"
export const LIEN_DONG_MAU: DongLD[] = [
 {
  "thietBi": "271",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "271-1, 271-4: đóng"
  ],
  "stt": 1
 },
 {
  "thietBi": "271",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 2
 },
 {
  "thietBi": "271",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 3
 },
 {
  "thietBi": "272",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "272-2, 272-3: đóng"
  ],
  "stt": 4
 },
 {
  "thietBi": "272",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 5
 },
 {
  "thietBi": "272",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 6
 },
 {
  "thietBi": "273",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "273-1, 273-3: đóng"
  ],
  "stt": 7
 },
 {
  "thietBi": "273",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 8
 },
 {
  "thietBi": "273",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 9
 },
 {
  "thietBi": "274",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "274-2, 274-4: đóng"
  ],
  "stt": 10
 },
 {
  "thietBi": "274",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 11
 },
 {
  "thietBi": "274",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 12
 },
 {
  "thietBi": "901-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901: mở",
   "901-05, 901-38, 231-38: mở"
  ],
  "stt": 13
 },
 {
  "thietBi": "902-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902: mở",
   "902-05, 902-38, 232-38: mở"
  ],
  "stt": 14
 },
 {
  "thietBi": "941-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB1: mở",
   "941-38: mở"
  ],
  "stt": 15
 },
 {
  "thietBi": "942-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB2: mở",
   "942-38: mở"
  ],
  "stt": 16
 },
 {
  "thietBi": "901-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901-3, 941-3, 231-3: mở"
  ],
  "stt": 17
 },
 {
  "thietBi": "902-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902-3, 942-3, 232-3: mở"
  ],
  "stt": 18
 },
 {
  "thietBi": "901-05",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901-3: mở",
   "Máy phát H1 không điện"
  ],
  "stt": 19
 },
 {
  "thietBi": "902-05",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902-3: mở",
   "Máy phát H2 không điện"
  ],
  "stt": 20
 },
 {
  "thietBi": "941-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "941-3: mở"
  ],
  "stt": 21
 },
 {
  "thietBi": "942-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "942-3: mở"
  ],
  "stt": 22
 },
 {
  "thietBi": "231-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 273: mở",
   "231-38, 271-14, 273-14, 901-38: mở"
  ],
  "stt": 23
 },
 {
  "thietBi": "232-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272, 274: mở",
   "232-38, 272-24, 274-24, 902-38: mở"
  ],
  "stt": 24
 },
 {
  "thietBi": "231-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "231-3, 901-3: mở"
  ],
  "stt": 25
 },
 {
  "thietBi": "232-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "232-3, 902-3: mở"
  ],
  "stt": 26
 },
 {
  "thietBi": "271-1",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271: mở",
   "271-14, 271-15, 273-14: mở"
  ],
  "stt": 27
 },
 {
  "thietBi": "271-4",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271: mở",
   "271-44, 271-45, 274-44: mở"
  ],
  "stt": 28
 },
 {
  "thietBi": "273-1",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273: mở",
   "273-14, 273-15, 271-14: mở"
  ],
  "stt": 29
 },
 {
  "thietBi": "273-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273: mở",
   "273-34, 273-35, 272-34: mở"
  ],
  "stt": 30
 },
 {
  "thietBi": "272-2",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272: mở",
   "272-24, 272-25, 274-24: mở"
  ],
  "stt": 31
 },
 {
  "thietBi": "272-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272: mở",
   "272-35, 272-34, 273-34: mở"
  ],
  "stt": 32
 },
 {
  "thietBi": "274-2",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274: mở",
   "274-24, 274-25, 272-24: mở"
  ],
  "stt": 33
 },
 {
  "thietBi": "274-4",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274: mở",
   "274-44, 274-45, 271-44: mở"
  ],
  "stt": 34
 },
 {
  "thietBi": "273-7",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 273: mở",
   "273-76, 272-34, 273-34: mở"
  ],
  "stt": 35
 },
 {
  "thietBi": "274-7",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 274: mở",
   "274-76, 271-44, 274-44: mở"
  ],
  "stt": 36
 },
 {
  "thietBi": "271-14",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 273-1, 231-3: mở"
  ],
  "stt": 37
 },
 {
  "thietBi": "271-15",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 38
 },
 {
  "thietBi": "271-45",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 39
 },
 {
  "thietBi": "271-44",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-4, 274-4, 274-7: mở"
  ],
  "stt": 40
 },
 {
  "thietBi": "273-14",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 271-1, 231-3: mở"
  ],
  "stt": 41
 },
 {
  "thietBi": "273-15",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 42
 },
 {
  "thietBi": "273-35",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 43
 },
 {
  "thietBi": "273-34",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-3, 272-3, 273-7: mở"
  ],
  "stt": 44
 },
 {
  "thietBi": "272-24",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 274-2, 232-3: mở"
  ],
  "stt": 45
 },
 {
  "thietBi": "272-25",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 46
 },
 {
  "thietBi": "272-35",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 47
 },
 {
  "thietBi": "272-34",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-3, 273-3, 273-7: mở"
  ],
  "stt": 48
 },
 {
  "thietBi": "274-24",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 272-2, 232-3: mở"
  ],
  "stt": 49
 },
 {
  "thietBi": "274-25",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 50
 },
 {
  "thietBi": "274-45",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 51
 },
 {
  "thietBi": "274-44",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-4, 271-4, 274-7: mở"
  ],
  "stt": 52
 },
 {
  "thietBi": "273-76",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-7: mở",
   "Đường dây 273 không điện"
  ],
  "stt": 53
 },
 {
  "thietBi": "274-76",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-7: mở",
   "Đường dây 274 không điện"
  ],
  "stt": 54
 }
]
