// Sơ đồ một sợi Nhà máy Đồng Nai 4, bố trí theo màn hình SCADA của nhà máy (người dùng gửi 27/12/2026):
// hai thanh cái đứng C22 (trái, T2 – H2) và C21 (phải, T1 – H1); hai hàng ngang 272 – C23 – 273 và 274 – C24 – 271;
// đường dây 273, 274 đi ra bên phải. Tọa độ theo khung 1000 x 810.
import type { TT } from "./moPhongLogic"

export type LoaiTB = "mc" | "dcl" | "dtd"
/** Thiết bị bấm được. huong: phía nhánh của dao tiếp địa ("t" trái, "p" phải, "d" xuống); ngang: nằm trên đường ngang */
export type TBSoDo = { id: string; loai: LoaiTB; x: number; y: number; nhan?: "t" | "p"; huong?: "t" | "p" | "d"; ngang?: boolean; ten?: string }
export type DayNoi = { d: string; mau?: "cao" | "ha" | "td" }
/** Thanh cái: có y2 là thanh đứng từ (x1, y) đến (x1, y2); nhan "tren": ghi tên phía trên bên trái (nút C23, C24) */
export type ThanhCai = { ten: string; x1: number; x2: number; y: number; y2?: number; mau?: "cao" | "td"; nhanPhai?: boolean; nhan?: "tren" }
export type Khoi = { loai: "mba" | "mf" | "diesel" | "td"; x: number; y: number; ten: string; phu?: string; nhanTrai?: boolean }

/** Khung vẽ */
/** khung nhìn ôm sát nét vẽ (bỏ lề trống quanh sơ đồ) */
export const KHUNG = { x: 60, y: 15, w: 940, h: 800 }

export const THANH_CAI: ThanhCai[] = [
  { ten: "C22", x1: 120, x2: 120, y: 80, y2: 300 },
  { ten: "C21", x1: 880, x2: 880, y: 80, y2: 300 },
  { ten: "C23", x1: 500, x2: 532, y: 120, nhan: "tren" },
  { ten: "C24", x1: 500, x2: 532, y: 260, nhan: "tren" },
  { ten: "TC II", x1: 280, x2: 440, y: 640, mau: "td" },
  { ten: "TC I", x1: 560, x2: 720, y: 640, mau: "td", nhanPhai: true },
  { ten: "TC III", x1: 380, x2: 620, y: 720, mau: "td" },
]

export const DAY: DayNoi[] = [
  // hai hàng ngang nối C22 – C21
  { d: "M120 120 H880" }, { d: "M120 260 H880" },
  // đường dây 273 từ nút C23 đi lên rồi ra phải; đường dây 274 từ nút C24, nhảy qua thanh cái C21
  { d: "M516 120 V40 H985" },
  { d: "M516 260 V190 H872 A8 8 0 0 1 888 190 H985" },
  // C22 – T2, C21 – T1
  { d: "M120 300 V388" }, { d: "M880 300 V388" },
  { d: "M120 432 V682", mau: "ha" }, { d: "M880 432 V682", mau: "ha" },
  // nhánh tự dùng TD92 (từ H2), TD91 (từ H1)
  { d: "M120 455 H300 V531", mau: "ha" }, { d: "M880 455 H700 V531", mau: "ha" },
  { d: "M300 559 V640", mau: "td" }, { d: "M700 559 V640", mau: "td" },
  // TC II – TC I qua QFB6, QFB5; TC II – TC III qua QFB10, QFB8; TC I – TC III qua QFB9, QFB7
  { d: "M440 640 H560", mau: "td" },
  { d: "M410 640 V720", mau: "td" }, { d: "M590 640 V720", mau: "td" },
  // nguồn TC III: Diesel qua QFB3, BFT01 qua QFB4, phía 22 kV qua MC 485
  { d: "M470 720 V765", mau: "td" }, { d: "M530 720 V761", mau: "td" },
  { d: "M530 789 V797 H660", mau: "td" },
  // kích từ: đầu cực máy phát -> máy biến áp kích từ TE -> chỉnh lưu -> FCB -> cuộn dây rô to
  { d: "M120 662 H185 V666", mau: "ha" }, { d: "M880 662 H815 V666", mau: "ha" },
  { d: "M185 690 V745 H149 V728", mau: "td" }, { d: "M815 690 V745 H851 V728", mau: "td" },
  { d: "M149 728 a5 5 0 0 1 0 -10 a5 5 0 0 1 0 -10 a5 5 0 0 1 0 -10 V693", mau: "td" },
  { d: "M851 728 a5 5 0 0 0 0 -10 a5 5 0 0 0 0 -10 a5 5 0 0 0 0 -10 V693", mau: "td" },
]

export const KHOI: Khoi[] = [
  { loai: "mba", x: 120, y: 410, ten: "T2" },
  { loai: "mba", x: 880, y: 410, ten: "T1" },
  { loai: "mf", x: 120, y: 700, ten: "H2" },
  { loai: "mf", x: 880, y: 700, ten: "H1" },
  { loai: "td", x: 300, y: 545, ten: "TD92" },
  { loai: "td", x: 700, y: 545, ten: "TD91", nhanTrai: true },
  { loai: "diesel", x: 470, y: 775, ten: "Diesel", nhanTrai: true },
  { loai: "td", x: 530, y: 775, ten: "BFT01" },
  { loai: "td", x: 185, y: 678, ten: "TE2" },
  { loai: "td", x: 815, y: 678, ten: "TE1", nhanTrai: true },
]

/** Bộ chỉnh lưu kích từ (tam giác hở, mũi chỉ về phía rô to), nằm giữa TE và FCB */
export const CHINH_LUU: { x: number; y: number }[] = [{ x: 185, y: 701 }, { x: 815, y: 701 }]

export const NHAN: { x: number; y: number; t: string; neo?: "start" | "middle" | "end"; nho?: boolean }[] = [
  { x: 860, y: 32, t: "ĐZ 273", neo: "end" },
  { x: 860, y: 207, t: "ĐZ 274", neo: "end" },
  { x: 665, y: 801, t: "ĐZ 470", neo: "start", nho: true },
]

/** Một hàng ngang: dao tiếp địa – dao cách ly – dao tiếp địa – máy cắt – dao tiếp địa – dao cách ly – dao tiếp địa */
const hang = (y: number, ds: [string, LoaiTB, number][]): TBSoDo[] =>
  ds.map(([id, loai, x]) => (loai === "dtd" ? { id, loai, x, y, huong: "d" } : { id, loai, x, y, ngang: true }))

export const THIET_BI: TBSoDo[] = [
  // hàng trên: C22 – 272 – C23 – 273 – C21
  ...hang(120, [["272-24", "dtd", 168], ["272-2", "dcl", 212], ["272-25", "dtd", 254], ["272", "mc", 295], ["272-35", "dtd", 346], ["272-3", "dcl", 381], ["272-34", "dtd", 423],
    ["273-34", "dtd", 595], ["273-3", "dcl", 636], ["273-35", "dtd", 672], ["273", "mc", 724], ["273-15", "dtd", 773], ["273-1", "dcl", 805], ["273-14", "dtd", 841]]),
  // hàng dưới: C22 – 274 – C24 – 271 – C21
  ...hang(260, [["274-24", "dtd", 168], ["274-2", "dcl", 212], ["274-25", "dtd", 254], ["274", "mc", 295], ["274-45", "dtd", 346], ["274-4", "dcl", 381], ["274-44", "dtd", 423],
    ["271-44", "dtd", 595], ["271-4", "dcl", 636], ["271-45", "dtd", 672], ["271", "mc", 724], ["271-15", "dtd", 773], ["271-1", "dcl", 805], ["271-14", "dtd", 841]]),
  // đường dây
  { id: "273-7", loai: "dcl", x: 925, y: 40, ngang: true }, { id: "273-76", loai: "dtd", x: 955, y: 40, huong: "d" },
  { id: "274-7", loai: "dcl", x: 925, y: 190, ngang: true }, { id: "274-76", loai: "dtd", x: 955, y: 190, huong: "d" },
  // T2 – H2 (trái)
  { id: "232-3", loai: "dcl", x: 120, y: 340 }, { id: "232-38", loai: "dtd", x: 120, y: 365, huong: "p" },
  { id: "902-38", loai: "dtd", x: 120, y: 480, huong: "p" }, { id: "902-3", loai: "dcl", x: 120, y: 510 },
  { id: "902", loai: "mc", x: 120, y: 550 }, { id: "902-05", loai: "dtd", x: 120, y: 585, huong: "p" },
  { id: "FCB2", loai: "mc", x: 185, y: 724, ten: "FCB H2", nhan: "p" },
  // T1 – H1 (phải)
  { id: "231-3", loai: "dcl", x: 880, y: 340 }, { id: "231-38", loai: "dtd", x: 880, y: 365, huong: "p" },
  { id: "901-38", loai: "dtd", x: 880, y: 480, huong: "p" }, { id: "901-3", loai: "dcl", x: 880, y: 510 },
  { id: "901", loai: "mc", x: 880, y: 550 }, { id: "901-05", loai: "dtd", x: 880, y: 585, huong: "p" },
  { id: "FCB1", loai: "mc", x: 815, y: 724, ten: "FCB H1" },
  // tự dùng
  { id: "942-3", loai: "dcl", x: 300, y: 480, nhan: "p" }, { id: "942-38", loai: "dtd", x: 300, y: 505, huong: "t" },
  { id: "941-3", loai: "dcl", x: 700, y: 480 }, { id: "941-38", loai: "dtd", x: 700, y: 505, huong: "p" },
  { id: "QFB2", loai: "mc", x: 300, y: 590, nhan: "p" }, { id: "QFB1", loai: "mc", x: 700, y: 590 },
  { id: "QFB6", loai: "mc", x: 470, y: 640, ngang: true }, { id: "QFB5", loai: "mc", x: 530, y: 640, ngang: true },
  { id: "QFB10", loai: "mc", x: 410, y: 668 }, { id: "QFB8", loai: "mc", x: 410, y: 698 },
  { id: "QFB9", loai: "mc", x: 590, y: 668, nhan: "p" }, { id: "QFB7", loai: "mc", x: 590, y: 698, nhan: "p" },
  { id: "QFB3", loai: "mc", x: 470, y: 742 }, { id: "QFB4", loai: "mc", x: 530, y: 742, nhan: "p" },
  { id: "485", loai: "mc", x: 610, y: 797, ngang: true },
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

/** Nối điện giữa các nút: [nút, nút, thiết bị nối tiếp phải đóng hết]. Dao tiếp địa không tính. */
const NOI: [string, string, string[]][] = [
  ["C22", "C23", ["272-2", "272", "272-3"]], ["C23", "C21", ["273-3", "273", "273-1"]],
  ["C22", "C24", ["274-2", "274", "274-4"]], ["C24", "C21", ["271-4", "271", "271-1"]],
  ["C23", "DZ273", ["273-7"]], ["C24", "DZ274", ["274-7"]],
  ["C22", "T2", ["232-3"]], ["C21", "T1", ["231-3"]],
  ["T2", "H2", ["902-3", "902"]], ["T1", "H1", ["901-3", "901"]],
  ["T2", "TC II", ["942-3", "QFB2"]], ["T1", "TC I", ["941-3", "QFB1"]],
  ["TC II", "TC I", ["QFB6", "QFB5"]], ["TC II", "TC III", ["QFB10", "QFB8"]], ["TC I", "TC III", ["QFB9", "QFB7"]],
  ["TC III", "DIESEL", ["QFB3"]], ["TC III", "DZ470", ["QFB4", "485"]],
]
/** Nút đang có điện: nguồn là lưới (ĐZ 273, 274, 470) và tổ máy đang phát; lan qua các đoạn có thiết bị đóng hết */
export function nutCoDien(tt: Record<string, TT>, mf: Record<string, string> = {}): Set<string> {
  const co = new Set(["DZ273", "DZ274", "DZ470", ...["H1", "H2"].filter((h) => mf[h] === "chay")])
  let them = true
  while (them) {
    them = false
    for (const [a, b, tb] of NOI) {
      if (co.has(a) === co.has(b) || !tb.every((id) => tt[id] === "dong")) continue
      co.add(a); co.add(b); them = true
    }
  }
  return co
}
