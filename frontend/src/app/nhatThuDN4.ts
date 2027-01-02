// Thao tác nhất thứ (GĐ36): sơ đồ một sợi toàn Nhà máy Đồng Nai 4 + khung Trạm Đắk Nông, khung vẽ 1600 x 910.
// Bố cục người dùng chốt 31/12/2026: thanh cái 220 kV nằm ngang (C22 trên, C21 dưới), khung Đắk Nông bên phải,
// tổ máy ở giữa, tự dùng dưới cùng vẽ tới tủ. Màu và ký hiệu trạng thái học theo màn hình SCADA của nhà máy.
import type { DongLD } from "./lienDongData"

export const KHUNG_W = 1600
export const KHUNG_H = 900

export type TT = "dong" | "mo"
export type LoaiTB = "mc" | "dcl" | "dtd" | "mba" | "fco"
export type Khu = "dn4" | "dk" | "td"
/** Thiết bị: nối nút a – b (dao nối đất chỉ có a). ngang: nằm trên dây ngang. nhanh: hướng nhánh dao nối đất.
 *  nhan: phía ghi tên (t trái, p phải, tr trên, d dưới) */
export type TB = {
  id: string; loai: LoaiTB; a: string; b?: string; x: number; y: number; khu: Khu
  ngang?: boolean; nhanh?: "t" | "p" | "tr" | "d"; nhan?: "t" | "p" | "tr" | "d"; nho?: boolean; ten?: string; anNhan?: boolean
  /** tổ đấu dây máy biến áp: cuộn phía a / cuộn phía b (Y sao, D tam giác) */
  noi?: "YD" | "DY"
}
export type Day = { d: string; nut: string; day?: number }

export type Cap = "500" | "220" | "22" | "15" | "04"
/** Màu lấy theo giao diện Sáng / Tối đang chọn (bảng màu --nt-* trong index.css) */
export const MAU = {
  nen: "var(--nt-nen)", khung: "var(--nt-khung)", vien: "var(--nt-vien)", chu: "var(--nt-chu)", chuPhu: "var(--nt-chu-phu)",
  dong: "var(--nt-dong)", mo: "var(--nt-mo)", matDien: "var(--nt-mat-dien)", dayMat: "var(--nt-day-mat)", dat: "var(--nt-dat)", canhBao: "var(--nt-canh-bao)",
  suaChua: "var(--nt-sua-chua)", nutChon: "var(--nt-nut-chon)",
  cap: { "500": "var(--nt-500)", "220": "var(--nt-220)", "22": "var(--nt-22)", "15": "var(--nt-15)", "04": "var(--nt-04)" } as Record<Cap, string>,
}

export function capCua(nut: string): Cap {
  if (nut.startsWith("TU_")) return /^TU_TU9/.test(nut) ? "15" : "220"
  if (/^(TCI|TCII|TCIII|P_|nTD9.l|nTie|nT10|nT9|DIESEL|nBFTl|f\d+l|PT_)/.test(nut)) return "04"
  if (/^(nBFTh|DZ470|n22|L22|f\d+h)/.test(nut)) return "22"
  if (/^(U1|U2|n90|nH|nTD9.h)/.test(nut)) return "15"
  return "220"
}

// ---------- vị trí (theo bản in "Sơ đồ nối điện chính" xoay cho tiêu đề đứng thẳng, giống màn hình SCADA) ----------
// C22 đứng bên trái, C21 đứng bên phải; hàng trên 272 – điểm rẽ – 273, hàng dưới 274 – điểm rẽ – 271; đường dây ra bên phải.
const XC22 = 120, XC21 = 880, YBT = 90, YBD = 330 // hai thanh cái đứng
const YA = 140, YB = 270 // hai hàng máy cắt
const XTAP = 500
const XT2 = XC22, XT1 = XC21, XTD2 = 300, XTD1 = 700
const XB279 = 1310, XB278 = 1470 // hai ngăn ở Đắk Nông
// đường dây 22 kV (theo bản in): X22 = vị trí FCO 400-1, FCO 400-12, FCO 400-11, FCO 400-10
const X22 = [690, 1115, 1400, 1560] as const
export const Y22 = 615
/** tâm máy phát H1, H2 (cùng cao độ); máy biến áp kích từ TE vẽ song song bên phải máy phát, rẽ từ thanh dẫn tại Y_TE */
export const Y_MP = 816, Y_TE = 776
/** Máy biến điện áp (TU) và máy biến áp kích từ (TE) theo bản in; tô theo đoạn dây nối vào.
 *  huong: phía rẽ ra (t trái, p phải, x xuống từ đường dây, d xuống từ trung tính máy phát).
 *  nhan (TU 15,75 kV): mặc định ghi tên phía ngoài cụm cuộn dây; ben = phía bên kia thanh dẫn; duoi = dưới cụm.
 *  cc: có cầu chì thao tác được (thiết bị "CC-<tên>", nối nút của TU sang nút riêng "TU_<tên>") */
export type TUVe = { ten: string; nut: string; x: number; y: number; huong: "t" | "p" | "d"; cc?: boolean; nhan?: "ben" | "duoi" }
/** TU 220 kV là TU phân áp (tụ): hai tụ nối tiếp xuống đất, lấy điện ở điểm giữa lên cụm cuộn dây */
export const laTUPhanAp = (u: TUVe) => capCua(u.nut) === "220"
/** TU phân áp: khoảng cách từ dây đến điểm giữa hai tụ, và từ điểm giữa lên cầu chì */
export const TU_PA = { giua: 26, cc: 20, cum: 47 }
/** vị trí cầu chì trên nhánh rẽ của TU */
export const viTriCC = (u: TUVe) => {
  const k = u.huong === "p" ? 1 : -1
  return laTUPhanAp(u)
    ? { x: u.x + k * TU_PA.giua, y: u.y - TU_PA.cc, ngang: false }
    : { x: u.x + k * (u.cc ? 14 : 18), y: u.y, ngang: true }
}
export const DS_TU: TUVe[] = [
  // trạm 220 kV Đồng Nai 4: TU thanh cái, TU đường dây
  { ten: "TUC22", nut: "C22", x: XC22, y: 300, huong: "t", cc: true },
  { ten: "TUC21", nut: "C21", x: XC21, y: 300, huong: "p", cc: true },
  { ten: "TU273", nut: "DZ273", x: 1080, y: 110, huong: "p", cc: true },
  { ten: "TU274", nut: "DZ274", x: 1060, y: 330, huong: "t", cc: true },
  // tổ H1 (cột phải)
  { ten: "TU2T1", nut: "nT1h", x: XT1, y: 400, huong: "t", cc: true },
  { ten: "TU9T1", nut: "U1", x: XT1, y: 525, huong: "p", cc: true, nhan: "ben" },
  { ten: "TU9H1", nut: "nH1", x: XT1, y: 738, huong: "p", cc: true },
  { ten: "TU901", nut: "nH1", x: XT1, y: 762, huong: "t", cc: true, nhan: "duoi" },
  { ten: "TU0H1-0", nut: "nH1", x: XT1, y: Y_MP + 24, huong: "d" },
  // tổ H2 (cột trái)
  { ten: "TU2T2", nut: "nT2h", x: XT2, y: 400, huong: "p", cc: true },
  { ten: "TU9T2", nut: "U2", x: XT2, y: 525, huong: "t", cc: true, nhan: "ben" },
  { ten: "TU9H2", nut: "nH2", x: XT2, y: 738, huong: "t", cc: true },
  { ten: "TU902", nut: "nH2", x: XT2, y: 762, huong: "p", cc: true },
  { ten: "TU0H2-0", nut: "nH2", x: XT2, y: Y_MP + 24, huong: "d" },
]
export const NHANH22 = [
  // theo bản in, tính từ nhà máy đi ra: 485 → 400-1 → Nhà nghỉ ca → 400-12 → Xưởng cưa, Cửa nhận nước → 400-11 → Đập tràn → 400-10 → Đắk Nông
  { x: 1040, ma: "249", fco: "FCO-T249", mba: "T249", tai: "Nhà nghỉ ca ĐN4", nut: "n22c" },
  { x: 1195, ma: "460", fco: "FCO-T460", mba: "T460", tai: "Xưởng cưa – CSBL", nut: "n22b" },
  { x: 1335, ma: "487", fco: "FCO-T487", mba: "BFT03", tai: "Cửa nhận nước", nut: "n22b" },
  { x: 1500, ma: "248", fco: "FCO-T248", mba: "BFT04", tai: "Đập tràn", nut: "n22a" },
] as const
export const TU = { y: 640, II: [250, 490] as const, I: [510, 750] as const, III: [430, 570] as const, yIII: 560 }
export const TU_TU = [272, 344, 416, 488, 560, 632, 704, 776] // tâm 8 tủ
export const TEN_TU = ["1BJA", "2BJA", "BLA", "BLB", "BLC", "BLD", "BLF", "BLH"]
export const Y_TU = 790
export const KHUNG_DK = { x: 1200, y: 20, w: 385, h: 480 }
const RANH_II = (k: number) => 310 + 19 * k, RANH_I = (k: number) => 555 + 19 * k // lệch khỏi cột QFB2, QFB1 để không trông như một nét xuyên thanh cái

/** cầu vượt trên dây ngang tại x (đi từ trái sang phải) */
const hopN = (x: number, y: number) => `H${x - 8} A8 8 0 0 1 ${x + 8} ${y}`
/** cầu vượt trên dây đứng đi lên tại (x, y) */
const hopD = (x: number, y: number) => `V${y + 8} A8 8 0 0 1 ${x} ${y - 8}`

/** vị trí x các thiết bị trên một hàng: dao nối đất – dao cách ly – dao nối đất – máy cắt – dao nối đất – dao cách ly – dao nối đất | điểm rẽ | … */
const HX = { e1: 160, d1: 200, e2: 240, mc1: 285, e3: 330, d2: 370, e4: 410, e5: 590, d3: 630, e6: 670, mc2: 715, e7: 760, d4: 800, e8: 840 }

export const DAY: Day[] = [
  // thanh cái 220 kV Đồng Nai 4
  { d: `M${XC22} ${YBT} V${YBD}`, nut: "C22", day: 4 }, { d: `M${XC21} ${YBT} V${YBD}`, nut: "C21", day: 4 },
  // hàng trên: C22 – 272 – điểm rẽ – 273 – C21; đường dây 273 đi lên rồi ra phải
  { d: `M${XC22} ${YA} H${HX.d1}`, nut: "C22" }, { d: `M${HX.d1} ${YA} H${HX.mc1}`, nut: "n272b" }, { d: `M${HX.mc1} ${YA} H${HX.d2}`, nut: "n272c" },
  { d: `M${HX.d2} ${YA} H${HX.d3} M${XTAP} ${YA} V60 H940`, nut: "T273" },
  { d: `M${HX.d3} ${YA} H${HX.mc2}`, nut: "n273c" }, { d: `M${HX.mc2} ${YA} H${HX.d4}`, nut: "n273b" }, { d: `M${HX.d4} ${YA} H${XC21}`, nut: "C21" },
  // hàng dưới: C22 – 274 – điểm rẽ – 271 – C21; đường dây 274 đi lên, nhảy qua C21 rồi ra phải
  { d: `M${XC22} ${YB} H${HX.d1}`, nut: "C22" }, { d: `M${HX.d1} ${YB} H${HX.mc1}`, nut: "n274b" }, { d: `M${HX.mc1} ${YB} H${HX.d2}`, nut: "n274c" },
  { d: `M${HX.d2} ${YB} H${HX.d3} M${XTAP} ${YB} V210 ${hopN(XC21, 210)} H940`, nut: "T274" },
  { d: `M${HX.d3} ${YB} H${HX.mc2}`, nut: "n271c" }, { d: `M${HX.mc2} ${YB} H${HX.d4}`, nut: "n271b" }, { d: `M${HX.d4} ${YB} H${XC21}`, nut: "C21" },
  // đường dây sang Đắk Nông (ĐZ 273 vào ngăn 279, ĐZ 274 vào ngăn 278)
  { d: `M940 60 H1080 V455 H${XB279} ${hopD(XB279, 400)} V335`, nut: "DZ273" },
  { d: `M940 210 H1060 V475 H${XB278} ${hopD(XB278, 400)} V335`, nut: "DZ274" },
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
  // T2 – H2, TD92 (dưới C22)
  { d: `M${XT2} ${YBD} V365`, nut: "C22" }, { d: `M${XT2} 365 V428`, nut: "nT2h" },
  { d: `M${XT2} 472 V600 M${XT2} 488 H${XTD2} V503`, nut: "U2" }, { d: `M${XT2} 600 V660`, nut: "n902" }, { d: `M${XT2} 660 V${Y_MP - 24}`, nut: "nH2" },
  { d: `M${XTD2} 503 V535`, nut: "nTD92h" }, { d: `M${XTD2} 561 V598`, nut: "nTD92l" }, { d: `M${XTD2} 598 V${TU.y}`, nut: "TCII" },
  // T1 – H1, TD91 (dưới C21)
  { d: `M${XT1} ${YBD} V365`, nut: "C21" }, { d: `M${XT1} 365 V428`, nut: "nT1h" },
  { d: `M${XT1} 472 V600 M${XT1} 488 H${XTD1} V503`, nut: "U1" }, { d: `M${XT1} 600 V660`, nut: "n901" }, { d: `M${XT1} 660 V${Y_MP - 24}`, nut: "nH1" },
  { d: `M${XTD1} 503 V535`, nut: "nTD91h" }, { d: `M${XTD1} 561 V598`, nut: "nTD91l" }, { d: `M${XTD1} 598 V${TU.y}`, nut: "TCI" },
  // tự dùng 0,4 kV: TC II (trái), TC I (phải), TC III (giữa, phía trên) nhận diesel và lưới 22 kV
  { d: `M${TU.II[0]} ${TU.y} H${TU.II[1]}`, nut: "TCII", day: 3 }, { d: `M${TU.I[0]} ${TU.y} H${TU.I[1]}`, nut: "TCI", day: 3 },
  { d: `M${TU.III[0]} ${TU.yIII} H${TU.III[1]}`, nut: "TCIII", day: 3 },
  { d: `M465 ${TU.y} V620`, nut: "TCII" }, { d: "M465 620 V590", nut: "nT10" }, { d: `M465 590 V${TU.yIII}`, nut: "TCIII" },
  { d: `M535 ${TU.y} V620`, nut: "TCI" }, { d: "M535 620 V590", nut: "nT9" }, { d: `M535 590 V${TU.yIII}`, nut: "TCIII" },
  { d: `M475 ${TU.y} V665`, nut: "TCII" }, { d: "M475 665 V688 H525 V665", nut: "nTie" }, { d: `M525 665 V${TU.y}`, nut: "TCI" },
  { d: `M475 ${TU.yIII} V540`, nut: "TCIII" }, { d: "M475 540 V505", nut: "DIESEL" },
  { d: `M525 ${TU.yIII} V540`, nut: "TCIII" }, { d: "M525 540 V529", nut: "nBFTl" }, { d: "M525 495 V470", nut: "nBFTh" }, { d: `M525 470 V414 H${X22[0]}`, nut: "DZ470" },
  // đường dây 22 kV: FCO 400-1 → vượt cột T1 → xuống trục 22 kV bên phải → FCO 400-12, 400-11, 400-10 → 22 kV Đắk Nông
  { d: `M${X22[0]} 414 ${hopN(XC21, 414)} H1000 V${Y22} H${X22[1]}`, nut: "n22c" },
  { d: `M${X22[1]} ${Y22} H${X22[2]}`, nut: "n22b" }, { d: `M${X22[2]} ${Y22} H${X22[3]}`, nut: "n22a" },
  { d: `M${X22[3]} ${Y22} H1590`, nut: "L22" },
  ...NHANH22.flatMap(({ x, ma, nut }) => [
    { d: `M${x} ${Y22} V${Y22 + 45}`, nut },
    { d: `M${x} ${Y22 + 45} V${Y22 + 87}`, nut: `f${ma}h` },
    { d: `M${x} ${Y22 + 113} V${Y22 + 150} M${x - 40} ${Y22 + 150} H${x + 40}`, nut: `f${ma}l` },
  ]),
  { d: `M${NHANH22[3].x + 30} ${Y22 + 150} V${Y22 + 135}`, nut: "f248l" },
  // dây cấp tủ: mỗi tủ một dây từ TC II, một dây từ TC I
  ...TU_TU.flatMap((c, k) => [
    { d: `M${RANH_II(k)} ${TU.y} V660`, nut: "TCII", day: 1.4 }, { d: `M${RANH_II(k)} 660 V${726 + 3 * (7 - k)} H${c - 9} V${Y_TU}`, nut: `P_${TEN_TU[k]}`, day: 1.2 },
    { d: `M${RANH_I(k)} ${TU.y} V660`, nut: "TCI", day: 1.4 }, { d: `M${RANH_I(k)} 660 V${RANH_I(k) > c + 9 ? 754 + 4 * k : 754 + 4 * (12 - k) - 20} H${c + 9} V${Y_TU}`, nut: `P_${TEN_TU[k]}`, day: 1.2 },
  ]),
]

const ct = (id: string, loai: LoaiTB, a: string, b: string | undefined, x: number, y: number, khu: Khu, o: Partial<TB> = {}): TB => ({ id, loai, a, b, x, y, khu, ...o })
const hang = (y: number, ds: [string, LoaiTB, number, string, string?][]): TB[] =>
  ds.map(([id, loai, x, a, b]) => ct(id, loai, a, b, x, y, "dn4", loai === "dtd" ? { nhanh: "d" } : { ngang: true, nhan: "tr" }))

export const THIET_BI: TB[] = [
  ...hang(YA, [
    ["272-24", "dtd", HX.e1, "C22"], ["272-2", "dcl", HX.d1, "C22", "n272b"], ["272-25", "dtd", HX.e2, "n272b"], ["272", "mc", HX.mc1, "n272b", "n272c"],
    ["272-35", "dtd", HX.e3, "n272c"], ["272-3", "dcl", HX.d2, "n272c", "T273"], ["272-34", "dtd", HX.e4, "T273"],
    ["273-34", "dtd", HX.e5, "T273"], ["273-3", "dcl", HX.d3, "T273", "n273c"], ["273-35", "dtd", HX.e6, "n273c"], ["273", "mc", HX.mc2, "n273c", "n273b"],
    ["273-15", "dtd", HX.e7, "n273b"], ["273-1", "dcl", HX.d4, "n273b", "C21"], ["273-14", "dtd", HX.e8, "C21"],
  ]),
  ...hang(YB, [
    ["274-24", "dtd", HX.e1, "C22"], ["274-2", "dcl", HX.d1, "C22", "n274b"], ["274-25", "dtd", HX.e2, "n274b"], ["274", "mc", HX.mc1, "n274b", "n274c"],
    ["274-45", "dtd", HX.e3, "n274c"], ["274-4", "dcl", HX.d2, "n274c", "T274"], ["274-44", "dtd", HX.e4, "T274"],
    ["271-44", "dtd", HX.e5, "T274"], ["271-4", "dcl", HX.d3, "T274", "n271c"], ["271-45", "dtd", HX.e6, "n271c"], ["271", "mc", HX.mc2, "n271c", "n271b"],
    ["271-15", "dtd", HX.e7, "n271b"], ["271-1", "dcl", HX.d4, "n271b", "C21"], ["271-14", "dtd", HX.e8, "C21"],
  ]),
  // đầu đường dây
  ct("273-7", "dcl", "T273", "DZ273", 940, 60, "dn4", { ngang: true, nhan: "tr" }),
  ct("273-76", "dtd", "DZ273", undefined, 975, 60, "dn4", { nhanh: "d" }),
  ct("274-7", "dcl", "T274", "DZ274", 940, 210, "dn4", { ngang: true, nhan: "tr" }),
  ct("274-76", "dtd", "DZ274", undefined, 975, 210, "dn4", { nhanh: "d" }),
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
  // T2 – H2, TD92
  ct("232-3", "dcl", "C22", "nT2h", XT2, 365, "dn4", { nhan: "t" }),
  ct("232-38", "dtd", "nT2h", undefined, XT2, 395, "dn4", { nhanh: "t", nhan: "t" }),
  ct("T2", "mba", "nT2h", "U2", XT2, 450, "dn4", { noi: "YD" }), // YNd11
  ct("902-38", "dtd", "U2", undefined, XT2, 560, "dn4", { nhanh: "t", nhan: "t" }),
  ct("902-3", "dcl", "U2", "n902", XT2, 600, "dn4"),
  ct("902", "mc", "n902", "nH2", XT2, 660, "dn4"),
  ct("902-05", "dtd", "nH2", undefined, XT2, 710, "dn4", { nhanh: "t", nhan: "t" }),
  ct("942-3", "dcl", "U2", "nTD92h", XTD2, 503, "dn4"),
  ct("942-38", "dtd", "nTD92h", undefined, XTD2, 520, "dn4", { nhanh: "p" }),
  ct("TD92", "mba", "nTD92h", "nTD92l", XTD2, 548, "td", { nho: true }),
  ct("QFB2", "mc", "nTD92l", "TCII", XTD2, 598, "td"),
  // T1 – H1, TD91
  ct("231-3", "dcl", "C21", "nT1h", XT1, 365, "dn4"),
  ct("231-38", "dtd", "nT1h", undefined, XT1, 395, "dn4", { nhanh: "p" }),
  ct("T1", "mba", "nT1h", "U1", XT1, 450, "dn4", { noi: "YD" }), // YNd11
  ct("901-38", "dtd", "U1", undefined, XT1, 560, "dn4", { nhanh: "p" }),
  ct("901-3", "dcl", "U1", "n901", XT1, 600, "dn4"),
  ct("901", "mc", "n901", "nH1", XT1, 660, "dn4"),
  ct("901-05", "dtd", "nH1", undefined, XT1, 710, "dn4", { nhanh: "p" }),
  ct("941-3", "dcl", "U1", "nTD91h", XTD1, 503, "dn4", { nhan: "t" }),
  ct("941-38", "dtd", "nTD91h", undefined, XTD1, 520, "dn4", { nhanh: "t", nhan: "t" }),
  ct("TD91", "mba", "nTD91h", "nTD91l", XTD1, 548, "td", { nho: true }),
  ct("QFB1", "mc", "nTD91l", "TCI", XTD1, 598, "td", { nhan: "t" }),
  // tự dùng
  ct("QFB10", "mc", "TCII", "nT10", 465, 620, "td", { nhan: "t" }),
  ct("QFB8", "mc", "nT10", "TCIII", 465, 590, "td", { nhan: "t" }),
  ct("QFB9", "mc", "TCI", "nT9", 535, 620, "td"),
  ct("QFB7", "mc", "nT9", "TCIII", 535, 590, "td"),
  ct("QFB6", "mc", "TCII", "nTie", 475, 665, "td", { anNhan: true }),
  ct("QFB5", "mc", "nTie", "TCI", 525, 665, "td", { anNhan: true }),
  ct("QFB3", "mc", "TCIII", "DIESEL", 475, 540, "td", { nhan: "t" }),
  ct("QFB4", "mc", "TCIII", "nBFTl", 525, 540, "td"),
  ct("BFT01", "mba", "nBFTh", "nBFTl", 525, 512, "td", { nho: true }), // cuộn 22 kV ở trên
  ct("485", "mc", "nBFTh", "DZ470", 525, 470, "td"),
  ct("FCO 400-1", "fco", "DZ470", "n22c", X22[0], 414, "td", { ngang: true, nhan: "tr" }),
  ct("FCO 400-12", "fco", "n22c", "n22b", X22[1], Y22, "td", { ngang: true, nhan: "tr" }),
  ct("FCO 400-11", "fco", "n22b", "n22a", X22[2], Y22, "td", { ngang: true, nhan: "tr" }),
  ct("FCO 400-10", "fco", "n22a", "L22", X22[3], Y22, "td", { ngang: true, nhan: "d" }),
  ...NHANH22.flatMap(({ x, ma, fco, mba, nut }) => [
    ct(fco, "fco", nut, `f${ma}h`, x, Y22 + 45, "td", { nhan: "t" }),
    ct(mba, "mba", `f${ma}h`, `f${ma}l`, x, Y22 + 100, "td", { nho: true }),
  ]),
  ...TU_TU.flatMap((_, k) => [
    ct(`II-${TEN_TU[k]}`, "mc", "TCII", `P_${TEN_TU[k]}`, RANH_II(k), 660, "td", { nho: true, anNhan: true }),
    ct(`I-${TEN_TU[k]}`, "mc", "TCI", `P_${TEN_TU[k]}`, RANH_I(k), 660, "td", { nho: true, anNhan: true }),
  ]),
]
THIET_BI.push(...DS_TU.filter((u) => u.cc).map((u) => {
  const v = viTriCC(u)
  return ct(`CC-${u.ten}`, "fco", u.nut, `TU_${u.ten}`, v.x, v.y, "dn4", { ngang: v.ngang, anNhan: true })
}))
export const TB_THEO_ID = new Map(THIET_BI.map((t) => [t.id, t]))

/** Tên đầy đủ, ví dụ "MC 271", "DCL 271-1", "DTĐ 271-15", "QFB5", "I-BLA" */
export function tenDayDu(id: string) {
  const t = TB_THEO_ID.get(id)
  if (!t) return id
  if (t.loai === "mba") return id
  if (id.startsWith("CC-")) return "Cầu chì " + id.slice(3)
  if (t.loai === "fco") return id
  if (t.loai === "mc") return id.startsWith("QFB") || id.includes("-") ? id : `MC ${id}`
  return (t.loai === "dcl" ? "DCL " : "DTĐ ") + id
}

// ---------- trạng thái ----------
export type TTMay = "dung" | "khongTai" | "phat" | "suaChua"
export const TEN_TT_MAY: Record<TTMay, string> = { phat: "Đang phát", khongTai: "Không tải", dung: "Dừng dự phòng", suaChua: "Sửa chữa" }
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
  const s: TrangThai = { tb, may: { H1: "phat", H2: "phat" }, p: { H1: 170, H2: 170 }, diesel: "dung", luoi22: true }
  if (th === "h2Dung") { tb["902"] = "mo"; s.may.H2 = "dung" }
  if (th === "t1SuaChua") {
    s.may.H1 = "suaChua"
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
    if (s.may.H1 === "phat" || s.may.H1 === "khongTai") co.add("nH1")
    if (s.may.H2 === "phat" || s.may.H2 === "khongTai") co.add("nH2")
    if (s.diesel === "chay") co.add("DIESEL")
    if (s.luoi22) co.add("L22")
  }
  let them = true
  while (them) {
    them = false
    for (const t of CANH) {
      if (t.loai !== "mba" && s.tb[t.id] !== "dong") continue
      const a = co.has(t.a), b = co.has(t.b!)
      // tủ tự dùng có bộ tự động chuyển đổi: chỉ nhận điện từ thanh cái, không cấp ngược sang thanh cái kia
      if (!a && b && t.b!.startsWith("P_")) continue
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
const Q_PHAT = 0 // người dùng bỏ công suất phản kháng (31/12/2026)

/** Đường dây đang nối ra lưới: có điện, đầu Đồng Nai 4 đóng (27x-7) và đầu Đắk Nông đóng (máy cắt, -7, -1 hoặc -2) */
function dzNoi(s: TrangThai, co: Set<string>, dz: "273" | "274") {
  const b = dz === "273" ? "279" : "278"
  const dk = s.tb[`${b}-7`] === "dong" && s.tb[b] === "dong" && (s.tb[`${b}-1`] === "dong" || s.tb[`${b}-2`] === "dong")
  const nm = s.tb[`${dz}-7`] === "dong" && co.has(`T${dz}`)
  return co.has(`DZ${dz}`) && dk && nm
}

export function tinhSoDo(s: TrangThai, co: Set<string>): SoDo {
  const phat = (["H1", "H2"] as const).filter((h) => s.may[h] === "phat")
  const pTong = phat.reduce((a, h) => a + s.p[h], 0)
  const qTong = phat.length * Q_PHAT
  const noi = (["273", "274"] as const).filter((d) => dzNoi(s, co, d))
  const pRa = pTong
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
    mba[h === "H1" ? "T1" : "T2"] = { p: co.has(h === "H1" ? "nT1h" : "nT2h") ? p : 0, q }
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
  ["nT1h", "T1"], ["nT2h", "T2"], ["TCI", "TC I"], ["TCII", "TC II"], ["TCIII", "TC III"], ["n22c", "ĐZ 22 kV phía nhà máy"],
  ...NHANH22.map(({ ma, tai }) => [`f${ma}l`, tai] as [string, string]),
]
