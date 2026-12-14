// Sơ đồ một sợi Nhà máy Đồng Nai 4, vẽ gọn theo cách nối trong bảng liên động và bản vẽ DN4-NM-SƠ ĐỒ ĐIỆN CHÍNH.
// Tọa độ theo khung 1000 x 780.
import type { TT } from "./moPhongLogic"

export type LoaiTB = "mc" | "dcl" | "dtd"
/** Thiết bị bấm được. huong: phía nhánh của dao tiếp địa ("t" trái, "p" phải, "d" xuống) */
export type TBSoDo = { id: string; loai: LoaiTB; x: number; y: number; nhan?: "t" | "p"; huong?: "t" | "p" | "d"; ngang?: boolean; ten?: string }
export type DayNoi = { d: string; mau?: "cao" | "ha" | "td" }
export type ThanhCai = { ten: string; x1: number; x2: number; y: number; mau?: "cao" | "td"; nhanPhai?: boolean }
export type Khoi = { loai: "mba" | "mf" | "diesel" | "td"; x: number; y: number; ten: string; phu?: string }

export const THANH_CAI: ThanhCai[] = [
  { ten: "C24", x1: 150, x2: 900, y: 115 },
  { ten: "C23", x1: 360, x2: 640, y: 170 },
  { ten: "C21", x1: 150, x2: 450, y: 400 },
  { ten: "C22", x1: 550, x2: 850, y: 400 },
  { ten: "TC I", x1: 385, x2: 470, y: 610, mau: "td" },
  { ten: "TC II", x1: 530, x2: 615, y: 610, mau: "td", nhanPhai: true },
  { ten: "TC III", x1: 420, x2: 580, y: 700, mau: "td" },
]

export const DAY: DayNoi[] = [
  // đường dây 273 xuống C23, nhảy qua C24
  { d: "M470 30 V107 A8 8 0 0 1 470 123 V170" },
  // đường dây 274 xuống C24
  { d: "M860 30 V115" },
  // 4 ngăn máy cắt
  { d: "M200 115 V400" }, { d: "M400 170 V400" }, { d: "M600 170 V400" }, { d: "M800 115 V400" },
  // T1, T2
  { d: "M300 400 V470" }, { d: "M700 400 V470" },
  { d: "M300 505 V680", mau: "ha" }, { d: "M700 505 V680", mau: "ha" },
  // nhánh tự dùng TD91, TD92
  { d: "M300 525 H420 V545", mau: "ha" }, { d: "M700 525 H580 V545", mau: "ha" },
  { d: "M420 575 V610", mau: "td" }, { d: "M580 575 V610", mau: "td" },
  // nối TC I – TC II qua QFB5, QFB6
  { d: "M470 610 H530", mau: "td" },
  // TC I – TC III qua QFB9, QFB7; TC II – TC III qua QFB10, QFB8
  { d: "M440 610 V700", mau: "td" }, { d: "M560 610 V700", mau: "td" },
  // nguồn TC III: Diesel qua QFB3, BFT01 qua QFB4 từ MC 485
  { d: "M470 700 V740", mau: "td" }, { d: "M530 700 V736", mau: "td" },
  // BFT01 nằm thẳng dưới QFB4; đường 22kV đi ra từ phía dưới máy biến áp, qua MC 485
  { d: "M530 764 V772 H660", mau: "td" },
  // kích từ: đầu cực máy phát -> máy biến áp kích từ TE1 (TE2) -> FCB -> cuộn dây rô to
  { d: "M300 662 H235 V666", mau: "ha" }, { d: "M700 662 H765 V666", mau: "ha" },
  // cuộn dây rô to dựng đứng cạnh máy phát
  { d: "M235 690 V745 H264 V728", mau: "td" }, { d: "M765 690 V745 H736 V728", mau: "td" },
  { d: "M264 728 a5 5 0 0 0 0 -10 a5 5 0 0 0 0 -10 a5 5 0 0 0 0 -10 V693", mau: "td" },
  { d: "M736 728 a5 5 0 0 1 0 -10 a5 5 0 0 1 0 -10 a5 5 0 0 1 0 -10 V693", mau: "td" },
]

export const KHOI: Khoi[] = [
  { loai: "mba", x: 300, y: 487, ten: "T1", phu: "200 MVA" },
  { loai: "mba", x: 700, y: 487, ten: "T2", phu: "200 MVA" },
  { loai: "mf", x: 300, y: 700, ten: "H1" },
  { loai: "mf", x: 700, y: 700, ten: "H2" },
  { loai: "td", x: 420, y: 560, ten: "TD91" },
  { loai: "td", x: 580, y: 560, ten: "TD92" },
  { loai: "diesel", x: 470, y: 750, ten: "Diesel" },
  { loai: "td", x: 530, y: 750, ten: "BFT01" },
  { loai: "td", x: 235, y: 678, ten: "TE1" },
  { loai: "td", x: 765, y: 678, ten: "TE2" },
]

/** Bộ chỉnh lưu kích từ (tam giác hở, mũi chỉ về phía rô to), nằm giữa TE và FCB */
export const CHINH_LUU: { x: number; y: number }[] = [{ x: 235, y: 701 }, { x: 765, y: 701 }]

export const NHAN: { x: number; y: number; t: string; neo?: "start" | "middle" | "end"; nho?: boolean }[] = [
  { x: 470, y: 22, t: "ĐZ 273 – Đắk Nông I", neo: "middle" },
  { x: 860, y: 22, t: "ĐZ 274 – Đắk Nông II", neo: "middle" },
  { x: 665, y: 776, t: "ĐZ 22kV 470-E54", neo: "start", nho: true },
]

export const THIET_BI: TBSoDo[] = [
  // đường dây
  { id: "273-7", loai: "dcl", x: 470, y: 75 }, { id: "273-76", loai: "dtd", x: 470, y: 48, huong: "p" },
  { id: "274-7", loai: "dcl", x: 860, y: 75 }, { id: "274-76", loai: "dtd", x: 860, y: 48, huong: "p" },
  // 4 ngăn máy cắt: mỗi dao cách ly có 2 dao tiếp địa đối xứng hai bên (phía thanh cái và phía máy cắt), nhánh ra phía không có chữ
  // ngăn 271 (C24 – C21)
  { id: "271-44", loai: "dtd", x: 200, y: 140, huong: "p" }, { id: "271-4", loai: "dcl", x: 200, y: 168 }, { id: "271-45", loai: "dtd", x: 200, y: 196, huong: "p" },
  { id: "271", loai: "mc", x: 200, y: 258 },
  { id: "271-15", loai: "dtd", x: 200, y: 318, huong: "p" }, { id: "271-1", loai: "dcl", x: 200, y: 346 }, { id: "271-14", loai: "dtd", x: 200, y: 374, huong: "p" },
  // ngăn 273 (C23 – C21)
  { id: "273-34", loai: "dtd", x: 400, y: 192, huong: "p" }, { id: "273-3", loai: "dcl", x: 400, y: 220 }, { id: "273-35", loai: "dtd", x: 400, y: 248, huong: "p" },
  { id: "273", loai: "mc", x: 400, y: 288 },
  { id: "273-15", loai: "dtd", x: 400, y: 318, huong: "p" }, { id: "273-1", loai: "dcl", x: 400, y: 346 }, { id: "273-14", loai: "dtd", x: 400, y: 374, huong: "p" },
  // ngăn 272 (C23 – C22)
  { id: "272-34", loai: "dtd", x: 600, y: 192, huong: "t" }, { id: "272-3", loai: "dcl", x: 600, y: 220, nhan: "p" }, { id: "272-35", loai: "dtd", x: 600, y: 248, huong: "t" },
  { id: "272", loai: "mc", x: 600, y: 288, nhan: "p" },
  { id: "272-25", loai: "dtd", x: 600, y: 318, huong: "t" }, { id: "272-2", loai: "dcl", x: 600, y: 346, nhan: "p" }, { id: "272-24", loai: "dtd", x: 600, y: 374, huong: "t" },
  // ngăn 274 (C24 – C22)
  { id: "274-44", loai: "dtd", x: 800, y: 140, huong: "t" }, { id: "274-4", loai: "dcl", x: 800, y: 168, nhan: "p" }, { id: "274-45", loai: "dtd", x: 800, y: 196, huong: "t" },
  { id: "274", loai: "mc", x: 800, y: 258, nhan: "p" },
  { id: "274-25", loai: "dtd", x: 800, y: 318, huong: "t" }, { id: "274-2", loai: "dcl", x: 800, y: 346, nhan: "p" }, { id: "274-24", loai: "dtd", x: 800, y: 374, huong: "t" },
  // T1 – H1
  { id: "231-3", loai: "dcl", x: 300, y: 430 }, { id: "231-38", loai: "dtd", x: 300, y: 455, huong: "t" },
  { id: "901-38", loai: "dtd", x: 300, y: 545, huong: "t" }, { id: "901-3", loai: "dcl", x: 300, y: 570 },
  { id: "901", loai: "mc", x: 300, y: 610 }, { id: "901-05", loai: "dtd", x: 300, y: 645, huong: "t" },
  { id: "FCB1", loai: "mc", x: 235, y: 724, ten: "FCB H1" },
  // T2 – H2
  { id: "232-3", loai: "dcl", x: 700, y: 430, nhan: "p" }, { id: "232-38", loai: "dtd", x: 700, y: 455, huong: "p" },
  { id: "902-38", loai: "dtd", x: 700, y: 545, huong: "p" }, { id: "902-3", loai: "dcl", x: 700, y: 570, nhan: "p" },
  { id: "902", loai: "mc", x: 700, y: 610, nhan: "p" }, { id: "902-05", loai: "dtd", x: 700, y: 645, huong: "p" },
  { id: "FCB2", loai: "mc", x: 765, y: 724, ten: "FCB H2", nhan: "p" },
  // tự dùng
  { id: "941-3", loai: "dcl", x: 360, y: 525, ngang: true }, { id: "941-38", loai: "dtd", x: 390, y: 525, huong: "d" },
  { id: "942-3", loai: "dcl", x: 640, y: 525, ngang: true, nhan: "p" }, { id: "942-38", loai: "dtd", x: 610, y: 525, huong: "d" },
  { id: "QFB1", loai: "mc", x: 420, y: 592 }, { id: "QFB2", loai: "mc", x: 580, y: 592, nhan: "p" },
  { id: "QFB5", loai: "mc", x: 484, y: 610, ngang: true }, { id: "QFB6", loai: "mc", x: 516, y: 610, ngang: true, nhan: "p" },
  { id: "QFB9", loai: "mc", x: 440, y: 640 }, { id: "QFB7", loai: "mc", x: 440, y: 675 },
  { id: "QFB10", loai: "mc", x: 560, y: 640, nhan: "p" }, { id: "QFB8", loai: "mc", x: 560, y: 675, nhan: "p" },
  { id: "QFB3", loai: "mc", x: 470, y: 723 }, { id: "QFB4", loai: "mc", x: 530, y: 723, nhan: "p" },
  { id: "485", loai: "mc", x: 610, y: 772, ngang: true, ten: "MC 485", nhan: "p" },
]

/** Trạng thái bình thường: máy cắt, dao cách ly đóng; dao tiếp địa mở; các máy cắt nối thanh cái tự dùng mở; Diesel không chạy */
export function trangThaiThuong(): Record<string, TT> {
  const st: Record<string, TT> = {}
  for (const t of THIET_BI) st[t.id] = t.loai === "dtd" ? "mo" : "dong"
  for (const id of ["QFB3", "QFB5", "QFB6", "QFB7", "QFB8", "QFB9", "QFB10"]) st[id] = "mo"
  return st
}

/** Tên đầy đủ để ghi nhật ký, ví dụ "MC 271", "DCL 271-1", "DTĐ 271-15" */
export function tenTB(id: string) {
  const t = THIET_BI.find((x) => x.id === id)
  if (t?.ten) return t.ten
  if (!t) return id
  return (t.loai === "mc" ? (id.startsWith("QFB") ? "" : "MC ") : t.loai === "dcl" ? "DCL " : "DTĐ ") + id
}
