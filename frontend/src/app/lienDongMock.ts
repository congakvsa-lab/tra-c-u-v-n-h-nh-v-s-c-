// DỮ LIỆU THỬ cho giao diện mẫu Liên động thiết bị. Chép từ interlock.pdf (Trạm 220kV) và "tự dùng interlock.pdf" (Tự dùng),
// đã sửa các chỗ người dùng xác nhận. Khi xây thật, dữ liệu này nạp vào cơ sở dữ liệu và trang gọi /api.
// Cách ghi điều kiện: "a, b: mở" (các thiết bị phải ở trạng thái); "a hoặc b: đóng" (một trong hai);
// dòng "hoặc" giữa hai điều kiện = chỉ cần một trong hai nhóm; "[Đồng Nai 3] …" = điều kiện riêng của nhà máy đó.
export type BangLD = "tram-220" | "tu-dung"
export type DongLD = { stt: number; bang: BangLD; thietBi: string; thaoTac: string; dieuKien: string[]; ghiChu?: string }
export const BANG_LD: Record<BangLD, { ten: string; nguon: string }> = {
  "tram-220": { ten: "Trạm 220kV", nguon: "Bảng điều kiện liên động thiết bị – Trạm 220kV Đồng Nai 3, Đồng Nai 4 (interlock.pdf)" },
  "tu-dung": { ten: "Tự dùng", nguon: "Bảng điều kiện liên động máy cắt tự dùng – Đồng Nai 3, Đồng Nai 4 (tự dùng interlock.pdf)" },
}
export const LIEN_DONG_MAU: DongLD[] = [
 {
  "thietBi": "271",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "271-1, 271-4: đóng"
  ],
  "stt": 1,
  "bang": "tram-220"
 },
 {
  "thietBi": "271",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 2,
  "bang": "tram-220"
 },
 {
  "thietBi": "271",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 3,
  "bang": "tram-220"
 },
 {
  "thietBi": "272",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "272-2, 272-3: đóng"
  ],
  "stt": 4,
  "bang": "tram-220"
 },
 {
  "thietBi": "272",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 5,
  "bang": "tram-220"
 },
 {
  "thietBi": "272",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 6,
  "bang": "tram-220"
 },
 {
  "thietBi": "273",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "273-1, 273-3: đóng"
  ],
  "stt": 7,
  "bang": "tram-220"
 },
 {
  "thietBi": "273",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 8,
  "bang": "tram-220"
 },
 {
  "thietBi": "273",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 9,
  "bang": "tram-220"
 },
 {
  "thietBi": "274",
  "thaoTac": "Đóng – từ xa",
  "dieuKien": [
   "274-2, 274-4: đóng"
  ],
  "stt": 10,
  "bang": "tram-220"
 },
 {
  "thietBi": "274",
  "thaoTac": "Đóng – tại chỗ",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 11,
  "bang": "tram-220"
 },
 {
  "thietBi": "274",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 12,
  "bang": "tram-220"
 },
 {
  "thietBi": "901-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901: mở",
   "901-05, 901-38, 231-38: mở"
  ],
  "stt": 13,
  "bang": "tram-220"
 },
 {
  "thietBi": "902-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902: mở",
   "902-05, 902-38, 232-38: mở"
  ],
  "stt": 14,
  "bang": "tram-220"
 },
 {
  "thietBi": "941-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB1: mở",
   "941-38: mở"
  ],
  "stt": 15,
  "bang": "tram-220"
 },
 {
  "thietBi": "942-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB2: mở",
   "942-38: mở"
  ],
  "stt": 16,
  "bang": "tram-220"
 },
 {
  "thietBi": "901-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901-3, 941-3, 231-3: mở"
  ],
  "stt": 17,
  "bang": "tram-220"
 },
 {
  "thietBi": "902-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902-3, 942-3, 232-3: mở"
  ],
  "stt": 18,
  "bang": "tram-220"
 },
 {
  "thietBi": "901-05",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "901-3: mở",
   "Máy phát H1 không điện"
  ],
  "stt": 19,
  "bang": "tram-220"
 },
 {
  "thietBi": "902-05",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "902-3: mở",
   "Máy phát H2 không điện"
  ],
  "stt": 20,
  "bang": "tram-220"
 },
 {
  "thietBi": "941-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "941-3: mở"
  ],
  "stt": 21,
  "bang": "tram-220"
 },
 {
  "thietBi": "942-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "942-3: mở"
  ],
  "stt": 22,
  "bang": "tram-220"
 },
 {
  "thietBi": "231-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 273: mở",
   "231-38, 271-14, 273-14, 901-38: mở"
  ],
  "stt": 23,
  "bang": "tram-220"
 },
 {
  "thietBi": "232-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272, 274: mở",
   "232-38, 272-24, 274-24, 902-38: mở"
  ],
  "stt": 24,
  "bang": "tram-220"
 },
 {
  "thietBi": "231-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "231-3, 901-3: mở"
  ],
  "stt": 25,
  "bang": "tram-220"
 },
 {
  "thietBi": "232-38",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "232-3, 902-3: mở"
  ],
  "stt": 26,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-1",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271: mở",
   "271-14, 271-15, 273-14: mở"
  ],
  "stt": 27,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-4",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271: mở",
   "271-44, 271-45, 274-44: mở"
  ],
  "stt": 28,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-1",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273: mở",
   "273-14, 273-15, 271-14: mở"
  ],
  "stt": 29,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273: mở",
   "273-34, 273-35, 272-34: mở"
  ],
  "stt": 30,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-2",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272: mở",
   "272-24, 272-25, 274-24: mở"
  ],
  "stt": 31,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272: mở",
   "272-35, 272-34, 273-34: mở"
  ],
  "stt": 32,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-2",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274: mở",
   "274-24, 274-25, 272-24: mở"
  ],
  "stt": 33,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-4",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274: mở",
   "274-44, 274-45, 271-44: mở"
  ],
  "stt": 34,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-7",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 273: mở",
   "273-76, 272-34, 273-34: mở"
  ],
  "stt": 35,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-7",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271, 274: mở",
   "274-76, 271-44, 274-44: mở"
  ],
  "stt": 36,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-14",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 273-1, 231-3: mở"
  ],
  "stt": 37,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-15",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 38,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-45",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-1, 271-4: mở"
  ],
  "stt": 39,
  "bang": "tram-220"
 },
 {
  "thietBi": "271-44",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "271-4, 274-4, 274-7: mở"
  ],
  "stt": 40,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-14",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 271-1, 231-3: mở"
  ],
  "stt": 41,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-15",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 42,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-35",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-1, 273-3: mở"
  ],
  "stt": 43,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-34",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-3, 272-3, 273-7: mở"
  ],
  "stt": 44,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-24",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 274-2, 232-3: mở"
  ],
  "stt": 45,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-25",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 46,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-35",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-2, 272-3: mở"
  ],
  "stt": 47,
  "bang": "tram-220"
 },
 {
  "thietBi": "272-34",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "272-3, 273-3, 273-7: mở"
  ],
  "stt": 48,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-24",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 272-2, 232-3: mở"
  ],
  "stt": 49,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-25",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 50,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-45",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-2, 274-4: mở"
  ],
  "stt": 51,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-44",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-4, 271-4, 274-7: mở"
  ],
  "stt": 52,
  "bang": "tram-220"
 },
 {
  "thietBi": "273-76",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "273-7: mở",
   "Đường dây 273 không điện"
  ],
  "stt": 53,
  "bang": "tram-220"
 },
 {
  "thietBi": "274-76",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "274-7: mở",
   "Đường dây 274 không điện"
  ],
  "stt": 54,
  "bang": "tram-220"
 },
 {
  "bang": "tu-dung",
  "thietBi": "483",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "483-38: mở",
   "483: mở",
   "QFB4: đóng"
  ],
  "ghiChu": "483: Đồng Nai 3",
  "stt": 55
 },
 {
  "bang": "tu-dung",
  "thietBi": "483",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 56
 },
 {
  "bang": "tu-dung",
  "thietBi": "485",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "485-38: mở",
   "485: mở",
   "QFB4: đóng",
   "QFB7 hoặc QFB8: đóng"
  ],
  "ghiChu": "485: Đồng Nai 4",
  "stt": 57
 },
 {
  "bang": "tu-dung",
  "thietBi": "485",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 58
 },
 {
  "bang": "tu-dung",
  "thietBi": "941-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB1: mở",
   "941-38: mở"
  ],
  "stt": 59
 },
 {
  "bang": "tu-dung",
  "thietBi": "942-3",
  "thaoTac": "Đóng/ mở",
  "dieuKien": [
   "QFB2: mở",
   "942-38: mở"
  ],
  "stt": 60
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB1",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB5, QFB9: mở"
  ],
  "stt": 61
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB1",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 62
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB2",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB5, QFB10: mở"
  ],
  "stt": 63
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB2",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 64
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB3",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB4, QFB9, QFB10: mở"
  ],
  "stt": 65
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB3",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 66
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB4",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "[Đồng Nai 3] 483, 483-38: mở",
   "[Đồng Nai 4] 485, QFB3: mở"
  ],
  "stt": 67
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB4",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 68
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB5",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB1, QFB9: mở",
   "hoặc",
   "QFB2, QFB10: mở"
  ],
  "stt": 69
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB5",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 70
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB6",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB5: mở"
  ],
  "stt": 71
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB6",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 72
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB7",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB9: mở"
  ],
  "stt": 73
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB7",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 74
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB8",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB10: mở"
  ],
  "stt": 75
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB8",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 76
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB9",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB3, QFB4: mở",
   "hoặc",
   "QFB1, QFB5: mở"
  ],
  "stt": 77
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB9",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 78
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB10",
  "thaoTac": "Đóng – từ xa/ tại chỗ",
  "dieuKien": [
   "QFB2, QFB5: mở"
  ],
  "stt": 79
 },
 {
  "bang": "tu-dung",
  "thietBi": "QFB10",
  "thaoTac": "Mở",
  "dieuKien": [],
  "stt": 80
 }
]
