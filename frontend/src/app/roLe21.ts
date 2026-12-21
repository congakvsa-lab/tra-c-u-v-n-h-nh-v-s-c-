// Bảo vệ khoảng cách 21 (GĐ15, Đồng Nai 4): số liệu và cách tính, chạy trên trình duyệt.
// Số đo thực tế theo biên bản thí nghiệm 21 H1, H2 (người dùng chọn 20/12/2026).
import { fmt, type TriSo } from "./roLe87"

export type TriSo21 = {
  z1: number; z2: number // bán kính vùng 1, vùng 2 (Ω sơ cấp), vòng tròn tâm ở gốc (không hướng)
  t1: number; t2: number // thời gian trễ (s)
  g1: number; g2: number // góc đặc tính (độ) theo phiếu chỉnh định: vùng 1 (pha – đất) 80°, vùng 2 (pha – pha) 85°
  k: number // Ω thứ cấp = Ω sơ cấp × k (CT 10000/1, TU 15750/110)
  zT1: number; zMF: number // tổng trở MBA T1 (uk 13 %) và Xd" máy phát (Ω sơ cấp)
  nguon: string
}
export const MAC_DINH_21: TriSo21 = {
  z1: 0.2, z2: 0.26, t1: 2.0, t2: 2.5, g1: 80, g2: 85, k: 69.84, zT1: 0.161, zMF: 0.223,
  nguon: "Biên bản thí nghiệm bảo vệ 21 tổ máy H1, H2 (số đo thực tế)",
}

/** Trị số 21 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS21(ts: TriSo): TriSo21 {
  return ts.kc ? { ...ts.kc, nguon: ts.nguon21 || MAC_DINH_21.nguon } : MAC_DINH_21
}

/** Tổng trở 21 nhìn thấy ở 5 điểm sự cố (Ω sơ cấp, góc độ). Góc dương: phía lưới (qua MBA T1); âm: phía máy phát.
 *  Số ước lượng từ uk T1 13 % và Xd" 0,1799 để thấy nguyên lý. */
export const Z_SC: Record<string, { m: number; a: number }> = {
  "1": { m: 0.085, a: -90 }, "2": { m: 1.07, a: 32 }, "3": { m: 0.004, a: 80 }, "4": { m: 0.08, a: 85 }, "5": { m: 0.161, a: 85 },
}
/** Điểm làm việc bình thường: phát 170 MW, cos φ 0,95 ở 15,75 kV → |Z| = 15,75² / 178,9 MVA ≈ 1,39 Ω ∠18° (sơ cấp) */
export const Z_TAI = { m: 1.386, a: 18.2 }
export const T_XOA_DZ = 100 // ms, bảo vệ đường dây cắt sự cố 5 (minh họa)

const r2 = (x: number) => Math.round(x * 100) / 100
/** Vùng chứa điểm |Z| (Ω sơ cấp). So trên số thứ cấp làm tròn 2 chữ số như hợp bộ thí nghiệm. */
export function vung21(s: TriSo21, zm: number) {
  const z = r2(zm * s.k)
  return { v1: z <= r2(s.z1 * s.k), v2: z <= r2(s.z2 * s.k) }
}

export type DV21 = "so" | "th"
export function donVi21(dv: DV21, s: TriSo21) {
  const so = (z: number) => (dv === "so" ? fmt(z, 3) : fmt(z * s.k, 2))
  return { so, D: (z: number) => so(z) + " Ω", ten: dv === "so" ? "Ω sơ cấp" : "Ω thứ cấp" }
}
export type DonVi21 = ReturnType<typeof donVi21>

/** Sáu điểm thử trong biên bản: bơm 1 A, áp bằng bán kính vùng (thứ cấp), ba góc */
export const DIEM_BB: { vung: 1 | 2; goc: number; doU: string; doT: string }[] = [
  { vung: 1, goc: 0, doU: "14,00 V", doT: "2,02 s" }, { vung: 1, goc: 90, doU: "14,00 V", doT: "2,02 s" }, { vung: 1, goc: -90, doU: "14,00 V", doT: "2,02 s" },
  { vung: 2, goc: 0, doU: "18,20 V", doT: "2,52 s" }, { vung: 2, goc: 90, doU: "18,20 V", doT: "2,52 s" }, { vung: 2, goc: -90, doU: "18,20 V", doT: "2,52 s" },
]

/** Máy cắt do từng vùng cắt; thời gian mở sau lệnh cắt (ms, minh họa) */
export const CAT21: Record<1 | 2, string[]> = { 1: ["271", "273"], 2: ["901", "FCB"] }

export const LAMPS21: { k: string; t: string; amber?: boolean }[] = [
  { k: "V1", t: "U1 RJ1A 21G ACTION" },
  { k: "V2", t: "U1 RJ1B 21G ACTION" },
  { k: "ET", t: "U1 ELECTRIC TRIP" },
  { k: "220", t: "MC 271 / 273 TRIP", amber: true },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "SD", t: "SHUT DOWN" },
  { k: "87", t: "BẢO VỆ CHÍNH (87) TÁC ĐỘNG", amber: true },
]
