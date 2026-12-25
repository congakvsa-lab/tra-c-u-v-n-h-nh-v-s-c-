// Bảo vệ quá điện áp 59 (GĐ21, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thử người dùng gửi 25/12/2026.
import { fmt, type TriSo } from "./roLe87"

export type TriSo59 = {
  pct: number // ngưỡng, % UB (130 %)
  ub: number // điện áp định mức (15750 V)
  t: number // thời gian trễ (s)
  nguon: string
}
export const MAC_DINH_59: TriSo59 = {
  pct: 130, ub: 15750, t: 0.5,
  nguon: "Phiếu chỉnh định bảo vệ 59 tổ máy H1 (cấp 1: 130 % UB, độc lập, 0,5 s); biên bản thử: tác động 82,53–82,56 V, 0,536–0,54 s",
}
export const TU59 = 15750 / 110 // TU901 (TU9H1) 15750/√3 / 110/√3

type TS59 = TriSo & { qa?: Partial<Omit<TriSo59, "nguon">>; nguon59?: string }
/** Trị số 59 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS59(ts: TriSo): TriSo59 {
  const t = ts as TS59
  return { ...MAC_DINH_59, ...(t.qa ?? {}), nguon: t.nguon59 || MAC_DINH_59.nguon }
}

/** Áp pha định mức thứ cấp và ngưỡng (V thứ cấp, kV sơ cấp) */
export function tinh59(s: TriSo59) {
  const uDm = (s.ub / TU59) / Math.sqrt(3) // 63,509 V
  const vTrip = Math.round(uDm * (s.pct / 100) * 100) / 100 // 82,56 V
  return { uDm, vTrip, kvTrip: (s.ub * s.pct) / 100 / 1000 }
}
/** Áp pha thứ cấp (V) có đạt ngưỡng không, so trên 2 chữ số như hợp bộ */
export const dat59 = (s: TriSo59, v: number) => Math.round(v * 100) / 100 >= tinh59(s).vTrip

export type DV59 = "so" | "th"
/** Đổi % UB sang đơn vị đang chọn */
export function donVi59(dv: DV59, s: TriSo59) {
  const c = tinh59(s)
  const tu = (pct: number) => (dv === "so" ? (s.ub * pct) / 100 / 1000 : (c.uDm * pct) / 100)
  return { tu, U: (pct: number) => fmt(tu(pct), 2) + (dv === "so" ? " kV" : " V"), ten: dv === "so" ? "kV sơ cấp (dây)" : "V thứ cấp (pha)" }
}
export type DonVi59 = ReturnType<typeof donVi59>

export const LAMPS59: { k: string; t: string; amber?: boolean }[] = [
  { k: "A", t: "U1(2) RJ1A 59 ACTION" },
  { k: "B", t: "U1(2) RJ1B 59 ACTION" },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/* Số thử sa thải phụ tải (chỉ để tham khảo ở thẻ Trị số) và thử ngắn mạch máy phát */
export const SA_THAI = { nMax: 150.7, uMax: 107.7, ifTai: 995.7, ifSc: 687, ifScMba: 779, xd: 0.8606 }

/* Mức trở về và thời gian trở về theo phiếu chỉnh định 59: HystAbs1 = 0,5 % UB, tReset1 = 0,025 s */
export const HYST59 = 0.5 // % UB
export const T_RESET59 = 0.025 // s

/* ---------- Tình huống ⑪ dao động điện áp lưới 220 kV (MC 271, 273, 901 đều đóng, không ngắn mạch) ----------
 * Áp lưới dao động không đều trong 10 s giữa 100 % và mức lớn nhất (dạng dựng theo hình nguyên lý của hãng), rồi về 100 %.
 * Áp đầu cực ≈ 11,8 % × kích từ + 88,2 % × áp lưới: tỉ lệ lấy từ hai biên bản thử ngắn mạch
 * (điện kháng T1 ≈ 0,8606 × (779 − 687)/687 ≈ 0,115 so với Xd 0,8606 → 0,115/(0,8606 + 0,115) ≈ 11,8 %).
 * AVR đáp ứng không tốt: kích từ giữ nguyên (995,7 A). AVR đáp ứng tốt: giảm kích từ để giữ áp đầu cực,
 * tới giới hạn thiếu kích từ 40 %, hằng số thời gian 0,4 s (giả định). */
export const DD59 = { tg: 10, k: 0.882, eMin: 0.4, tau: 0.4, buoc: 0.005, sau: 3, tDinh: 3.2 }
// Các điểm mốc của dao động: [giây, phần của (mức lớn nhất − 100 %)]
const MOC: [number, number][] = [[0, 0], [0.6, 0.05], [1.2, 0.95], [1.6, 0.5], [2.2, 0.97], [2.6, 0.55], [3.2, 1], [3.6, 0.6], [4.3, 0.98], [4.65, 0.9],
  [5.0, 0.97], [5.4, 0.91], [5.8, 0.96], [6.5, 0.4], [7.3, 0.55], [8.0, 0.25], [8.8, 0.3], [9.4, 0.1], [10, 0]]
export function apLuoi59(t: number, dinh: number) {
  if (t <= 0 || t >= DD59.tg) return 100
  let i = 0; while (MOC[i + 1][0] < t) i++
  const [t0, f0] = MOC[i], [t1, f1] = MOC[i + 1], x = (t - t0) / (t1 - t0)
  return 100 + (dinh - 100) * (f0 + ((f1 - f0) * (1 - Math.cos(Math.PI * x))) / 2)
}
/** Bảng áp lưới, áp đầu cực (% UB) mỗi 5 ms, từ 0 tới hết dao động + 3 s */
export function mau59(dinh: number, avr: boolean) {
  const { k, eMin, tau, buoc, sau, tg } = DD59
  const n = Math.ceil((tg + sau) / buoc), ug: number[] = [], ut: number[] = []
  let e = 1
  for (let i = 0; i <= n; i++) {
    const u = apLuoi59(i * buoc, dinh)
    if (avr) { const eT = Math.max(eMin, Math.min(1.2, (100 - k * u) / (100 * (1 - k)))); e += ((eT - e) * buoc) / tau }
    ug.push(u); ut.push(100 * (1 - k) * e + k * u)
  }
  const lay = (a: number[], t: number) => a[Math.max(0, Math.min(a.length - 1, Math.round(t / buoc)))]
  return { tEnd: tg + sau, luoi: (t: number) => lay(ug, t), dau: (t: number) => lay(ut, t) }
}
export type Mau59 = ReturnType<typeof mau59>
/** Kết quả ⑪ tính trước (có mức trở về và tReset1): số lần khởi động, lúc cắt (s) hoặc null, áp đầu cực lớn nhất */
export function ketQua59(s: TriSo59, mm: Mau59) {
  let tOn: number | null = null, duoi: number | null = null, kd = 0, uMax = 0
  for (let t = 0; t <= mm.tEnd; t += DD59.buoc) {
    const u = mm.dau(t); uMax = Math.max(uMax, u)
    if (tOn == null) { if (u >= s.pct) { tOn = t; kd++; duoi = null } continue }
    if (t - tOn >= s.t - 1e-9) return { kd, tCat: Math.round(t * 100) / 100, uMax }
    if (u < s.pct - HYST59) { if (duoi == null) duoi = t; else if (t - duoi >= T_RESET59 - 1e-9) { tOn = null; duoi = null } } else duoi = null
  }
  return { kd, tCat: null as number | null, uMax }
}
