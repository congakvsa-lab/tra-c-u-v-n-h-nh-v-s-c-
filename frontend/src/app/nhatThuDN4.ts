// Thao tác nhất thứ (GĐ36): sơ đồ một sợi toàn Nhà máy Đồng Nai 4 + khung Trạm Đắk Nông, khung vẽ 1600 x 910.
// Bố cục người dùng chốt 31/12/2026: thanh cái 220 kV nằm ngang (C22 trên, C21 dưới), khung Đắk Nông bên phải,
// tổ máy ở giữa, tự dùng dưới cùng vẽ tới tủ. Màu và ký hiệu trạng thái học theo màn hình SCADA của nhà máy.
import type { DongLD } from "./lienDongData"

export const KHUNG_W = 1600
export const KHUNG_H = 910

export type TT = "dong" | "mo"
export type LoaiTB = "mc" | "dcl" | "dtd" | "mba"
export type Khu = "dn4" | "dk" | "td"
/** Thiết bị: nối nút a – b (dao nối đất chỉ có a). ngang: nằm trên dây ngang. nhanh: hướng nhánh dao nối đất.
 *  nhan: phía ghi tên (t trái, p phải, tr trên, d dưới) */
export type TB = {
  id: string; loai: LoaiTB; a: string; b?: string; x: number; y: number; khu: Khu
  ngang?: boolean; nhanh?: "t" | "p" | "tr" | "d"; nhan?: "t" | "p" | "tr" | "d"; nho?: boolean; ten?: string
}
export type Day = { d: string; nut: string; day?: number }

export type Cap = "500" | "220" | "22" | "15" | "04"
export const MAU = {
  nen: "#131a23", khung: "#1a232e", vien: "#2b3746", chu: "#e9e4d8", chuPhu: "#9aa5b4",
  dong: "#ef4444", mo: "#22c55e", matDien: "#5b6573", dat: "#fb923c", canhBao: "#fbbf24",
  cap: { "500": "#7dd3fc", "220": "#a78bfa", "22": "#2dd4bf", "15": "#e879f9", "04": "#facc15" } as Record<Cap, string>,
}

export function capCua(nut: string): Cap {
  if (/^(TCI|TCII|TCIII|P_|nTD9.l|nTie|nT10|nT9|DIESEL|nBFTl)/.test(nut)) return "04"
  if (/^(nBFTh|DZ470)/.test(nut)) return "22"
  if (/^(U1|U2|n90|nH|nTD9.h)/.test(nut)) return "15"
  return "220"
}

// ---------- vị trí ----------
const X1 = 430, X2 = 740 // hai cột máy cắt
const YC22 = 50, YC21 = 420
const XT2 = 110, XT1 = 1040, XTD2 = 320, XTD1 = 1300
const XB279 = 1310, XB278 = 1470 // hai ngăn ở Đắk Nông
export const TU = { tren: 745, duoi: 880 } // TC II, TC I
export const TU_TU = [430, 530, 630, 730, 830, 930, 1030, 1130]
export const TEN_TU = ["1BJA", "2BJA", "BLA", "BLB", "BLC", "BLD", "BLF", "BLH"]
export const KHUNG_DK = { x: 1200, y: 20, w: 385, h: 480 }

/** cầu vượt trên dây đứng đi lên tại (x, y) */
const hopD = (x: number, y: number) => `V${y + 8} A8 8 0 0 1 ${x} ${y - 8}`

export const DAY: Day[] = [
  // thanh cái 220 kV Đồng Nai 4
  { d: `M90 ${YC22} H800`, nut: "C22", day: 4 }, { d: `M260 ${YC21} H1060`, nut: "C21", day: 4 },
  // cột 1: C22 – 272 – điểm rẽ 273 – 273 – C21
  { d: `M${X1} ${YC22} V90`, nut: "C22" }, { d: `M${X1} 90 V132`, nut: "n272b" }, { d: `M${X1} 132 V174`, nut: "n272c" },
  { d: `M${X1} 174 V248`, nut: "T273" }, { d: `M${X1} 205 H${X2 - 8} A8 8 0 0 1 ${X2 + 8} 205 H900`, nut: "T273" },
  { d: `M${X1} 248 V295`, nut: "n273c" }, { d: `M${X1} 295 V345`, nut: "n273b" }, { d: `M${X1} 345 V${YC21}`, nut: "C21" },
  // cột 2: C22 – 274 – điểm rẽ 274 – 271 – C21
  { d: `M${X2} ${YC22} V92`, nut: "C22" }, { d: `M${X2} 92 V140`, nut: "n274b" }, { d: `M${X2} 140 V190`, nut: "n274c" },
  { d: `M${X2} 190 V297`, nut: "T274" }, { d: `M${X2} 255 H900`, nut: "T274" },
  { d: `M${X2} 297 V343`, nut: "n271c" }, { d: `M${X2} 343 V383`, nut: "n271b" }, { d: `M${X2} 383 V${YC21}`, nut: "C21" },
  // đường dây sang Đắk Nông (ĐZ 273 vào ngăn 279, ĐZ 274 vào ngăn 278)
  { d: `M900 205 H1170 V455 H${XB279} ${hopD(XB279, 400)} V335`, nut: "DZ273" },
  { d: `M900 255 H1150 V475 H${XB278} ${hopD(XB278, 400)} V335`, nut: "DZ274" },
  // Đắk Nông: thanh cái C21, C22, C29
  { d: "M1215 70 H1575", nut: "DKC21", day: 4 }, { d: "M1215 100 H1575", nut: "DKC22", day: 4 }, { d: "M1215 400 H1575", nut: "DKC29", day: 4 },
  ...[XB279, XB278].flatMap((X) => {
    const n = X === XB279 ? "279" : "278"; const dz = X === XB279 ? "DZ273" : "DZ274"
    return [
      { d: `M${X - 18} 70 ${hopD(X - 18, 100)} V132`, nut: "DKC21" }, { d: `M${X + 18} 100 V132`, nut: "DKC22" },
      { d: `M${X - 18} 132 V160 H${X + 18} V132 M${X} 160 V200`, nut: `n${n}a` },
      { d: `M${X} 200 V280`, nut: `n${n}b` },
      { d: `M${X} 280 V335 M${X} 335 H${X + 40} V362`, nut: dz },
      { d: `M${X + 40} 362 V400`, nut: "DKC29" },
    ]
  }),
  // T2 – H2, TD92 (trái)
  { d: `M${XT2} ${YC22} V440`, nut: "C22" }, { d: `M${XT2} 440 V490`, nut: "nT2h" },
  { d: `M${XT2} 532 V585 M${XT2} 548 H${XTD2} V570`, nut: "U2" }, { d: `M${XT2} 585 V615`, nut: "n902" }, { d: `M${XT2} 615 V656`, nut: "nH2" },
  { d: `M${XTD2} 570 V612`, nut: "nTD92h" }, { d: `M${XTD2} 644 V690`, nut: "nTD92l" }, { d: `M${XTD2} 690 V${TU.tren}`, nut: "TCII" },
  // T1 – H1, TD91 (phải)
  { d: `M${XT1} ${YC21} V440`, nut: "C21" }, { d: `M${XT1} 440 V490`, nut: "nT1h" },
  { d: `M${XT1} 532 V585 M${XT1} 548 H${XTD1} V570`, nut: "U1" }, { d: `M${XT1} 585 V615`, nut: "n901" }, { d: `M${XT1} 615 V656`, nut: "nH1" },
  { d: `M${XTD1} 570 V612`, nut: "nTD91h" }, { d: `M${XTD1} 644 V690`, nut: "nTD91l" }, { d: `M${XTD1} 690 V${TU.duoi}`, nut: "TCI" },
  // tự dùng 0,4 kV
  { d: `M300 ${TU.tren} H1250`, nut: "TCII", day: 3 }, { d: `M300 ${TU.duoi} H1300`, nut: "TCI", day: 3 },
  { d: `M340 ${TU.tren} V778`, nut: "TCII" }, { d: "M340 778 V845", nut: "nTie" }, { d: `M340 845 V${TU.duoi}`, nut: "TCI" },
  { d: `M180 ${TU.tren - 5} V${TU.duoi + 5}`, nut: "TCIII", day: 3 },
  { d: `M300 ${TU.tren} H278`, nut: "TCII" }, { d: `M278 ${TU.tren} H222`, nut: "nT10" }, { d: `M222 ${TU.tren} H180`, nut: "TCIII" },
  { d: `M300 ${TU.duoi} H278`, nut: "TCI" }, { d: `M278 ${TU.duoi} H222`, nut: "nT9" }, { d: `M222 ${TU.duoi} H180`, nut: "TCIII" },
  { d: "M180 790 H150", nut: "TCIII" }, { d: "M150 790 H118", nut: "DIESEL" },
  { d: "M180 840 H160", nut: "TCIII" }, { d: "M160 840 H152", nut: "nBFTl" }, { d: "M118 840 H100", nut: "nBFTh" }, { d: "M100 840 H58", nut: "DZ470" },
  ...TU_TU.flatMap((x, i) => [
    { d: `M${x} ${TU.tren} V765`, nut: "TCII" }, { d: `M${x} 765 V790 M${x} 830 V858`, nut: `P_${TEN_TU[i]}` }, { d: `M${x} 858 V${TU.duoi}`, nut: "TCI" },
  ]),
]

const ct = (id: string, loai: LoaiTB, a: string, b: string | undefined, x: number, y: number, khu: Khu, o: Partial<TB> = {}): TB => ({ id, loai, a, b, x, y, khu, ...o })

export const THIET_BI: TB[] = [
  // cột 1
  ct("272-24", "dtd", "C22", undefined, X1, 70, "dn4", { nhanh: "t" }),
  ct("272-2", "dcl", "C22", "n272b", X1, 90, "dn4"),
  ct("272-25", "dtd", "n272b", undefined, X1, 110, "dn4", { nhanh: "t" }),
  ct("272", "mc", "n272b", "n272c", X1, 132, "dn4"),
  ct("272-35", "dtd", "n272c", undefined, X1, 154, "dn4", { nhanh: "t" }),
  ct("272-3", "dcl", "n272c", "T273", X1, 174, "dn4"),
  ct("272-34", "dtd", "T273", undefined, X1, 190, "dn4", { nhanh: "t" }),
  ct("273-34", "dtd", "T273", undefined, X1, 226, "dn4", { nhanh: "t" }),
  ct("273-3", "dcl", "T273", "n273c", X1, 248, "dn4"),
  ct("273-35", "dtd", "n273c", undefined, X1, 270, "dn4", { nhanh: "t" }),
  ct("273", "mc", "n273c", "n273b", X1, 295, "dn4"),
  ct("273-15", "dtd", "n273b", undefined, X1, 320, "dn4", { nhanh: "t" }),
  ct("273-1", "dcl", "n273b", "C21", X1, 345, "dn4"),
  ct("273-14", "dtd", "C21", undefined, X1, 380, "dn4", { nhanh: "t" }),
  // cột 2
  ct("274-24", "dtd", "C22", undefined, X2, 70, "dn4", { nhanh: "t" }),
  ct("274-2", "dcl", "C22", "n274b", X2, 92, "dn4"),
  ct("274-25", "dtd", "n274b", undefined, X2, 114, "dn4", { nhanh: "t" }),
  ct("274", "mc", "n274b", "n274c", X2, 140, "dn4"),
  ct("274-45", "dtd", "n274c", undefined, X2, 166, "dn4", { nhanh: "t" }),
  ct("274-4", "dcl", "n274c", "T274", X2, 190, "dn4"),
  ct("274-44", "dtd", "T274", undefined, X2, 232, "dn4", { nhanh: "t" }),
  ct("271-44", "dtd", "T274", undefined, X2, 276, "dn4", { nhanh: "t" }),
  ct("271-4", "dcl", "T274", "n271c", X2, 297, "dn4"),
  ct("271-45", "dtd", "n271c", undefined, X2, 320, "dn4", { nhanh: "t" }),
  ct("271", "mc", "n271c", "n271b", X2, 343, "dn4"),
  ct("271-15", "dtd", "n271b", undefined, X2, 364, "dn4", { nhanh: "t" }),
  ct("271-1", "dcl", "n271b", "C21", X2, 383, "dn4"),
  ct("271-14", "dtd", "C21", undefined, X2, 402, "dn4", { nhanh: "t" }),
  // đầu đường dây
  ct("273-7", "dcl", "T273", "DZ273", 900, 205, "dn4", { ngang: true, nhan: "tr" }),
  ct("273-76", "dtd", "DZ273", undefined, 935, 205, "dn4", { nhanh: "tr" }),
  ct("274-7", "dcl", "T274", "DZ274", 900, 255, "dn4", { ngang: true, nhan: "tr" }),
  ct("274-76", "dtd", "DZ274", undefined, 935, 255, "dn4", { nhanh: "d", nhan: "p" }),
  // Đắk Nông: ngăn 279 (ĐZ 273), ngăn 278 (ĐZ 274)
  ...[XB279, XB278].flatMap((X) => {
    const n = X === XB279 ? "279" : "278"; const dz = X === XB279 ? "DZ273" : "DZ274"
    return [
      ct(`${n}-1`, "dcl", "DKC21", `n${n}a`, X - 18, 132, "dk", { nhan: "t" }),
      ct(`${n}-2`, "dcl", "DKC22", `n${n}a`, X + 18, 132, "dk"),
      ct(`${n}-15`, "dtd", `n${n}a`, undefined, X, 180, "dk", { nhanh: "t" }),
      ct(n, "mc", `n${n}a`, `n${n}b`, X, 200, "dk"),
      ct(`${n}-75`, "dtd", `n${n}b`, undefined, X, 240, "dk", { nhanh: "t" }),
      ct(`${n}-7`, "dcl", `n${n}b`, dz, X, 280, "dk"),
      ct(`${n}-76`, "dtd", dz, undefined, X, 310, "dk", { nhanh: "t" }),
      ct(`${n}-9`, "dcl", dz, "DKC29", X + 40, 362, "dk"),
    ]
  }),
  // T2 – H2
  ct("232-3", "dcl", "C22", "nT2h", XT2, 440, "dn4"),
  ct("232-38", "dtd", "nT2h", undefined, XT2, 464, "dn4", { nhanh: "p" }),
  ct("T2", "mba", "nT2h", "U2", XT2, 511, "dn4"),
  ct("902-38", "dtd", "U2", undefined, XT2, 566, "dn4", { nhanh: "t", nhan: "t" }),
  ct("902-3", "dcl", "U2", "n902", XT2, 585, "dn4"),
  ct("902", "mc", "n902", "nH2", XT2, 615, "dn4"),
  ct("902-05", "dtd", "nH2", undefined, XT2, 638, "dn4", { nhanh: "t", nhan: "t" }),
  ct("942-3", "dcl", "U2", "nTD92h", XTD2, 570, "dn4"),
  ct("942-38", "dtd", "nTD92h", undefined, XTD2, 592, "dn4", { nhanh: "t", nhan: "t" }),
  ct("TD92", "mba", "nTD92h", "nTD92l", XTD2, 628, "td", { nho: true }),
  ct("QFB2", "mc", "nTD92l", "TCII", XTD2, 690, "td"),
  // T1 – H1
  ct("231-3", "dcl", "C21", "nT1h", XT1, 440, "dn4"),
  ct("231-38", "dtd", "nT1h", undefined, XT1, 464, "dn4", { nhanh: "t", nhan: "t" }),
  ct("T1", "mba", "nT1h", "U1", XT1, 511, "dn4"),
  ct("901-38", "dtd", "U1", undefined, XT1, 566, "dn4", { nhanh: "t", nhan: "t" }),
  ct("901-3", "dcl", "U1", "n901", XT1, 585, "dn4"),
  ct("901", "mc", "n901", "nH1", XT1, 615, "dn4"),
  ct("901-05", "dtd", "nH1", undefined, XT1, 638, "dn4", { nhanh: "t", nhan: "t" }),
  ct("941-3", "dcl", "U1", "nTD91h", XTD1, 570, "dn4"),
  ct("941-38", "dtd", "nTD91h", undefined, XTD1, 592, "dn4", { nhanh: "p" }),
  ct("TD91", "mba", "nTD91h", "nTD91l", XTD1, 628, "td", { nho: true }),
  ct("QFB1", "mc", "nTD91l", "TCI", XTD1, 690, "td"),
  // tự dùng
  ct("QFB6", "mc", "TCII", "nTie", 340, 778, "td", { nhan: "p" }),
  ct("QFB5", "mc", "nTie", "TCI", 340, 845, "td", { nhan: "p" }),
  ct("QFB10", "mc", "TCII", "nT10", 278, TU.tren, "td", { ngang: true, nhan: "tr" }),
  ct("QFB8", "mc", "nT10", "TCIII", 222, TU.tren, "td", { ngang: true, nhan: "d" }),
  ct("QFB9", "mc", "TCI", "nT9", 278, TU.duoi, "td", { ngang: true, nhan: "tr" }),
  ct("QFB7", "mc", "nT9", "TCIII", 222, TU.duoi, "td", { ngang: true, nhan: "tr" }),
  ct("QFB3", "mc", "TCIII", "DIESEL", 152, 790, "td", { ngang: true, nhan: "tr" }),
  ct("QFB4", "mc", "TCIII", "nBFTl", 160, 840, "td", { ngang: true, nhan: "d" }),
  ct("BFT01", "mba", "nBFTl", "nBFTh", 135, 840, "td", { ngang: true, nho: true }),
  ct("485", "mc", "nBFTh", "DZ470", 100, 840, "td", { ngang: true, nhan: "d" }),
  ...TU_TU.flatMap((x, i) => [
    ct(`II-${TEN_TU[i]}`, "mc", "TCII", `P_${TEN_TU[i]}`, x, 765, "td", { nho: true, nhan: "p" }),
    ct(`I-${TEN_TU[i]}`, "mc", "TCI", `P_${TEN_TU[i]}`, x, 858, "td", { nho: true, nhan: "p" }),
  ]),
]
export const TB_THEO_ID = new Map(THIET_BI.map((t) => [t.id, t]))

/** Tên đầy đủ, ví dụ "MC 271", "DCL 271-1", "DTĐ 271-15", "QFB5", "I-BLA" */
export function tenDayDu(id: string) {
  const t = TB_THEO_ID.get(id)
  if (!t) return id
  if (t.loai === "mba") return id
  if (t.loai === "mc") return id.startsWith("QFB") || id.includes("-") ? id : `MC ${id}`
  return (t.loai === "dcl" ? "DCL " : "DTĐ ") + id
}

// ---------- trạng thái ----------
export type TTMay = "dung" | "khongTai" | "phat"
export type TTDiesel = "dung" | "khoiDong" | "chay"
export type TrangThai = {
  tb: Record<string, TT>
  may: Record<"H1" | "H2", TTMay>
  p: Record<"H1" | "H2", number>
  diesel: TTDiesel
  luoi22: boolean
}

export type TinhHuong = "bt" | "h2Dung" | "t1SuaChua" | "matLuoi22"
export const TEN_TINH_HUONG: Record<TinhHuong, string> = {
  bt: "Vận hành bình thường", h2Dung: "H2 dừng", t1SuaChua: "T1 đang sửa chữa", matLuoi22: "Mất lưới 22 kV",
}

export function trangThaiDau(th: TinhHuong): TrangThai {
  const tb: Record<string, TT> = {}
  for (const t of THIET_BI) if (t.loai !== "mba") tb[t.id] = t.loai === "dtd" ? "mo" : "dong"
  for (const id of ["QFB3", "QFB5", "QFB6", "QFB7", "QFB8", "QFB9", "QFB10", "279-2", "278-2", "279-9", "278-9"]) tb[id] = "mo"
  const s: TrangThai = { tb, may: { H1: "phat", H2: "phat" }, p: { H1: 160, H2: 160 }, diesel: "dung", luoi22: true }
  if (th === "h2Dung") { tb["902"] = "mo"; s.may.H2 = "dung" }
  if (th === "t1SuaChua") {
    s.may.H1 = "dung"
    for (const id of ["901", "901-3", "231-3", "941-3", "QFB1"]) tb[id] = "mo"
    for (const id of ["231-38", "901-38", "QFB6", "QFB5"]) tb[id] = "dong"
  }
  if (th === "matLuoi22") s.luoi22 = false
  return s
}

// ---------- lan điện ----------
const CANH = THIET_BI.filter((t) => t.b)
/** Các nút có điện, lan từ nguồn qua thiết bị đang đóng (máy biến áp luôn nối) */
export function lanDien(s: TrangThai, chiLuoi = false): Set<string> {
  const co = new Set<string>(["DKC21", "DKC22"])
  if (!chiLuoi) {
    if (s.may.H1 !== "dung") co.add("nH1")
    if (s.may.H2 !== "dung") co.add("nH2")
    if (s.diesel === "chay") co.add("DIESEL")
    if (s.luoi22) co.add("DZ470")
  }
  let them = true
  while (them) {
    them = false
    for (const t of CANH) {
      if (t.loai !== "mba" && s.tb[t.id] !== "dong") continue
      const a = co.has(t.a), b = co.has(t.b!)
      if (a !== b) { co.add(t.a); co.add(t.b!); them = true }
    }
  }
  return co
}

/** Nút đang được nối đất (dao nối đất đóng) */
export function nutNoiDat(s: TrangThai): Set<string> {
  return new Set(THIET_BI.filter((t) => t.loai === "dtd" && s.tb[t.id] === "dong").map((t) => t.a))
}

// ---------- liên động ----------
export type KetQuaLD = { dat: true } | { dat: false; loi: string[]; vuong: string[] }

function tachDK(dk: string): { nm: string | null; ds: string[]; tt: string } | null {
  let nm: string | null = null
  const m = dk.match(/^\[(.+?)\]\s*(.*)$/)
  if (m) { nm = m[1]; dk = m[2] }
  const i = dk.lastIndexOf(":")
  if (i < 0) return null
  const ds = dk.slice(0, i).split(/,|\s+(hoặc)\s+/).map((x) => x?.trim()).filter((x): x is string => !!x)
  return { nm, ds, tt: dk.slice(i + 1).trim() }
}

/** Một điều kiện có thỏa không; trả về thiết bị gây vướng nếu không thỏa */
function xetDK(dk: string, s: TrangThai, co: Set<string>): { ok: boolean; vuong: string[] } {
  const ld = dk.match(/Đường dây\s+(\d+)\s+không điện/i)
  if (ld) return { ok: !co.has(`DZ${ld[1]}`), vuong: [] }
  const t = tachDK(dk)
  if (!t || (t.nm && t.nm !== "Đồng Nai 4")) return { ok: true, vuong: [] }
  const can: TT = t.tt.includes("đóng") ? "dong" : "mo"
  const ds = t.ds.filter((x) => x !== "hoặc" && s.tb[x] != null)
  if (!ds.length) return { ok: true, vuong: [] }
  const sai = ds.filter((x) => s.tb[x] !== can)
  const ok = t.ds.includes("hoặc") ? sai.length < ds.length : sai.length === 0
  return { ok, vuong: ok ? [] : sai }
}

const hopThaoTac = (op: string, tt: TT, cach: "xa" | "tai") => {
  op = op.trim()
  if (op === "Đóng/ mở") return true
  const che = cach === "xa" ? "từ xa" : "tại chỗ"
  if (tt === "dong") return op.startsWith("Đóng") && op.includes(che)
  return op === "Mở" || (op.startsWith("Mở") && op.includes(che))
}

/** Thiết bị có điều kiện khác nhau cho từ xa và tại chỗ (thì hiện ô chọn) */
export function coHaiCach(rows: DongLD[], id: string) {
  const ops = rows.filter((r) => r.thietBi === id).map((r) => r.thaoTac.trim())
  return ops.some((o) => o.includes("từ xa") && !o.includes("tại chỗ")) && ops.some((o) => o.includes("tại chỗ") && !o.includes("từ xa"))
}

/** Kiểm tra theo bảng Liên động thiết bị (phía Đồng Nai 4) */
export function kiemTraBang(rows: DongLD[], id: string, tt: TT, cach: "xa" | "tai", s: TrangThai, co: Set<string>): KetQuaLD {
  const loi: string[] = [], vuong: string[] = []
  for (const r of rows) {
    if (r.thietBi !== id || r.ghiChu?.trim() === "ĐN3" || !hopThaoTac(r.thaoTac, tt, cach)) continue
    const nhom: string[][] = [[]]
    for (const dk of r.dieuKien) { if (dk.trim() === "hoặc") nhom.push([]); else nhom[nhom.length - 1].push(dk) }
    let datNhom = false
    let loiDau: { loi: string[]; vuong: string[] } | null = null
    for (const g of nhom) {
      const sai = g.map((dk) => ({ dk, ...xetDK(dk, s, co) })).filter((x) => !x.ok)
      if (!sai.length) { datNhom = true; break }
      loiDau ??= { loi: sai.map((x) => x.dk), vuong: sai.flatMap((x) => x.vuong) }
    }
    if (!datNhom && loiDau) {
      loi.push(...(nhom.length > 1 ? loiDau.loi.map((x) => `${x} (hoặc nhóm điều kiện khác)`) : loiDau.loi))
      vuong.push(...loiDau.vuong)
    }
  }
  return loi.length ? { dat: false, loi, vuong } : { dat: true }
}

/** Luật chung cho thiết bị trạm Đắk Nông (chưa có bảng liên động) */
export function kiemTraDakNong(id: string, tt: TT, s: TrangThai, co: Set<string>): KetQuaLD {
  const m = id.match(/^(\d+)(?:-(\d+))?$/)
  if (!m || !m[2]) return { dat: true } // máy cắt: tự do
  const n = m[1], dao = m[2]
  const t = TB_THEO_ID.get(id)!
  const loi: string[] = [], vuong: string[] = []
  const can = (ids: string[], tt2: TT, cau: string) => {
    const sai = ids.filter((x) => s.tb[x] !== tt2)
    if (sai.length) { loi.push(cau.replace("{}", sai.join(", "))); vuong.push(...sai) }
  }
  if (t.loai === "dcl") {
    if (dao !== "9") can([n], "mo", `Máy cắt {} phải mở`)
    if (tt === "dong") {
      const ke: Record<string, string[]> = { "1": ["-15"], "2": ["-15"], "7": ["-75", "-76"], "9": ["-76"] }
      can((ke[dao] ?? []).map((x) => n + x), "mo", "Dao nối đất {} phải mở")
    }
  } else if (tt === "dong") {
    const ke: Record<string, string[]> = { "15": ["-1", "-2"], "75": ["-7"], "76": ["-7", "-9"] }
    can((ke[dao] ?? []).map((x) => n + x), "mo", "Dao cách ly {} phải mở")
    if (dao === "15" || dao === "75") can([n], "mo", "Máy cắt {} phải mở")
    if (co.has(t.a)) loi.push("Đoạn này còn điện")
  }
  return loi.length ? { dat: false, loi, vuong } : { dat: true }
}

// ---------- số đo ----------
export type SoDo = {
  dz: Record<"273" | "274", { u: number; p: number; q: number }>
  mba: Record<"T1" | "T2", { p: number; q: number }>
  may: Record<"H1" | "H2", { u: number; i: number; p: number; q: number }>
  u: Record<string, number>
}
const Q_PHAT = 30

/** Đường dây đang nối ra lưới: có điện, đầu Đồng Nai 4 đóng (27x-7) và đầu Đắk Nông đóng (máy cắt, -7, -1 hoặc -2) */
function dzNoi(s: TrangThai, co: Set<string>, dz: "273" | "274") {
  const b = dz === "273" ? "279" : "278"
  const dk = s.tb[`${b}-7`] === "dong" && s.tb[b] === "dong" && (s.tb[`${b}-1`] === "dong" || s.tb[`${b}-2`] === "dong")
  const nm = s.tb[`${dz}-7`] === "dong" && co.has(`T${dz}`)
  return co.has(`DZ${dz}`) && dk && nm
}

export function tinhSoDo(s: TrangThai, co: Set<string>): SoDo {
  const tdLay = (["QFB1", "QFB2"] as const).filter((q) => s.tb[q] === "dong" && co.has(q === "QFB1" ? "nTD91l" : "nTD92l")).length
  const phat = (["H1", "H2"] as const).filter((h) => s.may[h] === "phat")
  const pTong = phat.reduce((a, h) => a + s.p[h], 0)
  const qTong = phat.length * Q_PHAT
  const noi = (["273", "274"] as const).filter((d) => dzNoi(s, co, d))
  const pRa = Math.max(0, pTong - tdLay)
  const dz = {} as SoDo["dz"]
  for (const d of ["273", "274"] as const) {
    const on = noi.includes(d) && noi.length > 0
    dz[d] = { u: co.has(`DZ${d}`) ? 230 : 0, p: on ? pRa / noi.length : 0, q: on ? qTong / noi.length : 0 }
  }
  const may = {} as SoDo["may"], mba = {} as SoDo["mba"]
  for (const h of ["H1", "H2"] as const) {
    const p = s.may[h] === "phat" ? s.p[h] : 0, q = s.may[h] === "phat" ? Q_PHAT : 0
    const u = co.has(h === "H1" ? "nH1" : "nH2") ? 15.75 : 0
    may[h] = { u, p, q, i: u ? (Math.hypot(p, q) / (Math.sqrt(3) * u)) * 1000 : 0 }
    const td = s.tb[h === "H1" ? "QFB1" : "QFB2"] === "dong" && co.has(h === "H1" ? "nTD91l" : "nTD92l") ? 1 : 0
    mba[h === "H1" ? "T1" : "T2"] = { p: co.has(h === "H1" ? "nT1h" : "nT2h") ? p - td : 0, q }
  }
  const u: Record<string, number> = {}
  for (const n of ["C21", "C22", "U1", "U2", "TCI", "TCII", "TCIII"]) {
    u[n] = co.has(n) ? (n.startsWith("TC") ? 0.4 : n.startsWith("U") ? 15.75 : 230) : 0
  }
  return { dz, mba, may, u }
}

/** Tổ máy đang phát có còn đường ra lưới không (chỉ lan từ lưới, bỏ nguồn tổ máy) */
export function conLuoi(s: TrangThai, h: "H1" | "H2") {
  return lanDien(s, true).has(h === "H1" ? "U1" : "U2")
}

/** Đoạn có tên để báo mất điện */
export const DOAN_BAO: [string, string][] = [
  ["C21", "Thanh cái C21"], ["C22", "Thanh cái C22"], ["DZ273", "ĐZ 273"], ["DZ274", "ĐZ 274"],
  ["nT1h", "T1"], ["nT2h", "T2"], ["TCI", "TC I"], ["TCII", "TC II"], ["TCIII", "TC III"],
]
