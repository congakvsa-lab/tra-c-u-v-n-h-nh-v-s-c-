// Bảo vệ quá điện áp 59 (GĐ21, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thử người dùng gửi 25/12/2026; diễn biến sa thải phụ tải theo
// biên bản thử sa thải (tốc độ max 150,7 %, áp max 16,96 kV, kích từ 995,7 A) và hình dao động ký.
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

/* ---------- Tình huống ⑪ sa thải phụ tải 170 MW (t = 0 lúc MC 901 mở) ----------
 * Số thử thật: tốc độ max 150,7 % (đỉnh khoảng 9 s theo dao động ký), áp max 16,96 kV = 107,7 % (đỉnh khoảng 4,5 s).
 * AVR hỏng (giả định): kích từ giữ 995,7 A. Thử ngắn mạch: 687 A cho dòng định mức → kích từ không tải ≈ 687/0,8606 ≈ 798 A
 * → sức điện động E ≈ 995,7/798 ≈ 1,25 lần định mức; lúc vừa mở máy cắt áp nhảy lên E' ≈ 1,155 (x'd 0,2548),
 * rồi tăng dần về E với T'd0 giả định 6 s; áp = tốc độ × sức điện động (bỏ qua bão hòa). */
export const SA_THAI = { nMax: 150.7, tN: 9, uMax: 107.7, tU: 4.5, ifTai: 995.7, ifSc: 687, ifScMba: 779, xd: 0.8606, xd1: 0.2548, td0: 6, tKetThuc: 20 }
const E_DONG = SA_THAI.ifTai / (SA_THAI.ifSc / SA_THAI.xd) // ≈ 1,25
const E_QUA = Math.hypot(1 + SA_THAI.xd1 * 0.527, SA_THAI.xd1 * 0.85) // ≈ 1,155 (cos φ 0,85)
export const E59 = { dong: E_DONG, qua: E_QUA }

/** Tốc độ (% định mức) theo thời gian sau sa thải */
export function tocDo59(t: number) {
  const { nMax, tN } = SA_THAI
  if (t <= 0) return 100
  if (t <= tN) { const x = 1 - t / tN; return 100 + (nMax - 100) * (1 - x * x) }
  return 100 + (nMax - 100) * Math.exp(-(t - tN) / 30)
}
/** Điện áp máy phát (% UB) theo thời gian. avr = true: AVR làm việc tốt (số thử thật); false: kích từ giữ nguyên.
 *  tCatFcb: lúc FCB mở (s) thì áp giảm dần (dập từ, hằng số giả định 0,8 s) */
export function ap59(t: number, avr: boolean, tCatFcb: number | null = null) {
  let u: number
  if (t <= 0) u = 100
  else if (avr) { const x = t / SA_THAI.tU; u = 100 + (SA_THAI.uMax - 100) * x * Math.exp(1 - x) }
  else u = tocDo59(t) * (E_DONG - (E_DONG - E_QUA) * Math.exp(-t / SA_THAI.td0))
  if (tCatFcb != null && t > tCatFcb) { const u0 = ap59(tCatFcb, avr); u = u0 * Math.exp(-(t - tCatFcb) / 0.8) }
  return u
}
/* ---------- Tình huống ⑪ sự cố ngoài đường dây 220 kV (t = 0 lúc ngắn mạch) ----------
 * BV đường dây cắt sau 100 ms, MC 271, 273 mở sau 165 ms: tổ máy đang phát 170 MW bị tách khỏi lưới (sa thải phụ tải).
 * Áp đầu cực lúc ngắn mạch 3 pha gần trạm (phía 220 kV) tính từ hai biên bản thử ngắn mạch 26/03/2012:
 * dòng định mức cần 687 A kích từ (riêng máy phát) và 779 A (có MBA) → XT ≈ 0,8606 × (779 − 687)/687 ≈ 0,115;
 * dòng máy phát lúc ngắn mạch ≈ E' / (x'd + XT) ≈ 3,1 lần định mức → áp đầu cực = dòng × XT ≈ 36 %.
 * Từ lúc tách lưới dùng diễn biến sa thải ở trên. */
export const T_TACH = 0.165
export const XT59 = SA_THAI.xd * (SA_THAI.ifScMba - SA_THAI.ifSc) / SA_THAI.ifSc
export const I_NGAN_MACH = E_QUA / (SA_THAI.xd1 + XT59)
export const AP_NGAN_MACH = Math.round(I_NGAN_MACH * XT59 * 1000) / 10
export function tocDo11(t: number) { return tocDo59(t - T_TACH) }
export function ap11(t: number, avr: boolean, tCatFcb: number | null = null): number {
  if (tCatFcb != null && t > tCatFcb) return ap11(tCatFcb, avr) * Math.exp(-(t - tCatFcb) / 0.8)
  if (t <= 0) return 100
  if (t < T_TACH) return AP_NGAN_MACH
  return ap59(t - T_TACH, avr)
}
/** Thời điểm áp vượt ngưỡng lần đầu trong ⑪ (s, tính từ lúc ngắn mạch), null nếu không vượt trong 20 s */
export function tVuot59(s: TriSo59, avr: boolean) {
  for (let t = 0; t <= SA_THAI.tKetThuc; t += 0.005) if (ap11(t, avr) >= s.pct) return Math.round(t * 1000) / 1000
  return null
}
