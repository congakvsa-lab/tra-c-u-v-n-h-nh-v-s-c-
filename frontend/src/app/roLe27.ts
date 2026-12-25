// Bảo vệ kém điện áp 27 (GĐ22, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thử người dùng gửi 25/12/2026.
import { FAULTS, fmt, type TriSo } from "./roLe87"
import { Z_SC } from "./roLe21"
import { HYST59, T_RESET59 } from "./roLe59"

export type TriSo27 = {
  pct: number // ngưỡng U1<, % UB (70 %)
  ub: number // điện áp định mức (15750 V)
  t: number // thời gian trễ t1 (s)
  khoa: number // mức khóa: bất kỳ pha nào dưới mức này thì không tác động (% UB)
  blk: number // IntBlkStVal1: khóa chức năng (% UB)
  tBlk: number // tBlkUV1 (s)
  nguon: string
}
export const MAC_DINH_27: TriSo27 = {
  pct: 70, ub: 15750, t: 5, khoa: 20, blk: 10, tBlk: 5.2,
  nguon: "Phiếu chỉnh định bảo vệ 27 tổ máy H1 (70 % UB, độc lập, 5 s; khóa khi một pha < 20 % UB; IntBlkStVal1 10 % UB, tBlkUV1 5,2 s); biên bản thử: tác động 44,40–44,66 V, 5,024–5,08 s; khóa đo 13,1 V",
}
/* Mức trở về và tReset1 lấy giống 59 (người dùng xác nhận 25/12/2026) */
export const HYST27 = HYST59
export const T_RESET27 = T_RESET59
export const TU27 = 15750 / 110 // TU901 (TU9H1) 15750/√3 / 110/√3

type TS27 = TriSo & { ka?: Partial<Omit<TriSo27, "nguon">>; nguon27?: string }
/** Trị số 27 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS27(ts: TriSo): TriSo27 {
  const t = ts as TS27
  return { ...MAC_DINH_27, ...(t.ka ?? {}), nguon: t.nguon27 || MAC_DINH_27.nguon }
}

/** Áp pha định mức thứ cấp, ngưỡng và mức khóa (V thứ cấp) */
export function tinh27(s: TriSo27) {
  const uDm = (s.ub / TU27) / Math.sqrt(3) // 63,509 V
  const v = (pct: number) => Math.round(uDm * (pct / 100) * 1000) / 1000
  return { uDm, vTrip: Math.round(uDm * (s.pct / 100) * 100) / 100, vKhoa: v(s.khoa), vBlk: v(s.blk), kvTrip: (s.ub * s.pct) / 100 / 1000 }
}

export type DV27 = "so" | "th"
/** Đổi % UB sang đơn vị đang chọn */
export function donVi27(dv: DV27, s: TriSo27) {
  const c = tinh27(s)
  const tu = (pct: number) => (dv === "so" ? (s.ub * pct) / 100 / 1000 : (c.uDm * pct) / 100)
  return { tu, U: (pct: number) => fmt(tu(pct), 2) + (dv === "so" ? " kV" : " V"), ten: dv === "so" ? "kV sơ cấp (dây)" : "V thứ cấp (pha)" }
}
export type DonVi27 = ReturnType<typeof donVi27>

export const LAMPS27: { k: string; t: string; amber?: boolean }[] = [
  { k: "A", t: "U1(2) RJ1A 27 ACTION" },
  { k: "B", t: "U1(2) RJ1B 27 ACTION" },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/* ---------- Áp đầu cực tại TU901 lúc ngắn mạch ①–⑤ ----------
 * Lấy cùng số liệu với trang 21 (21 cũng đo áp ở TU901): áp pha sơ cấp = tổng trở đo được × dòng máy phát,
 * dòng máy phát = (bội số dòng ở CT trung tính) × 7331,4 A; chia cho áp pha định mức 15750/√3 V. */
const IN_MF = 7331.4
export function apSuCo27(id: string) {
  const z = Z_SC[id], f = FAULTS.find((x) => x.id === id)
  if (!z || !f) return 100
  return Math.round(((z.m * f.n[0] * IN_MF) / (15750 / Math.sqrt(3))) * 1000) / 10
}

/* ---------- Tình huống ⑪ áp lưới 220 kV sụt và dao động (MC 271, 273, 901 đều đóng, không ngắn mạch) ----------
 * Áp lưới sụt không đều trong 17 s, thấp nhất bằng mức chọn, rồi về 100 %. Dạng dựng theo hình nguyên lý của hãng.
 * Áp đầu cực ≈ 11,8 % × kích từ + 88,2 % × áp lưới (tỉ lệ từ hai biên bản thử ngắn mạch, như trang 59).
 * AVR đáp ứng không tốt: kích từ giữ nguyên. AVR đáp ứng tốt: tăng kích từ cưỡng bức để giữ áp đầu cực,
 * tới trần kích từ 2 lần (giả định), hằng số thời gian 0,4 s (giả định). */
export const DD27 = { tg: 17, k: 0.882, eMax: 2, tau: 0.4, buoc: 0.005, sau: 3, tDay: 6 }
// Các điểm mốc: [giây, phần của (100 % − mức thấp nhất)]
const MOC: [number, number][] = [[0, 0], [0.8, 0.05], [2.0, 0.95], [2.8, 0.5], [4.0, 0.97], [4.8, 0.55], [6.0, 1], [6.8, 0.6], [8.0, 0.98], [9.0, 0.9],
  [10.2, 0.97], [11.4, 0.91], [12.6, 0.96], [13.8, 0.88], [15.0, 0.5], [16.2, 0.15], [17, 0]]
export function apLuoi27(t: number, thap: number) {
  if (t <= 0 || t >= DD27.tg) return 100
  let i = 0; while (MOC[i + 1][0] < t) i++
  const [t0, f0] = MOC[i], [t1, f1] = MOC[i + 1], x = (t - t0) / (t1 - t0)
  return 100 - (100 - thap) * (f0 + ((f1 - f0) * (1 - Math.cos(Math.PI * x))) / 2)
}
/** Bảng áp lưới, áp đầu cực (% UB) mỗi 5 ms, từ 0 tới hết dao động + 3 s */
export function mau27(thap: number, avr: boolean) {
  const { k, eMax, tau, buoc, sau, tg } = DD27
  const n = Math.ceil((tg + sau) / buoc), ug: number[] = [], ut: number[] = []
  let e = 1
  for (let i = 0; i <= n; i++) {
    const u = apLuoi27(i * buoc, thap)
    if (avr) { const eT = Math.max(1, Math.min(eMax, (100 - k * u) / (100 * (1 - k)))); e += ((eT - e) * buoc) / tau }
    ug.push(u); ut.push(100 * (1 - k) * e + k * u)
  }
  const lay = (a: number[], t: number) => a[Math.max(0, Math.min(a.length - 1, Math.round(t / buoc)))]
  return { tEnd: tg + sau, luoi: (t: number) => lay(ug, t), dau: (t: number) => lay(ut, t) }
}
export type Mau27 = ReturnType<typeof mau27>
/** Khởi động khi áp dưới ngưỡng mà vẫn trên mức khóa; trở về khi áp lên trên ngưỡng + hysteresis (hoặc xuống dưới mức khóa) liền tReset1 */
export const trongVung27 = (s: TriSo27, u: number) => u < s.pct && u >= s.khoa
export const raVung27 = (s: TriSo27, u: number) => u > s.pct + HYST27 || u < s.khoa
/** Kết quả ⑪ tính trước: số lần khởi động, lúc cắt (s) hoặc null, áp đầu cực thấp nhất */
export function ketQua27(s: TriSo27, mm: Mau27) {
  let tOn: number | null = null, ra: number | null = null, kd = 0, uMin = 200
  for (let t = 0; t <= mm.tEnd; t += DD27.buoc) {
    const u = mm.dau(t); uMin = Math.min(uMin, u)
    if (tOn == null) { if (trongVung27(s, u)) { tOn = t; kd++; ra = null } continue }
    if (t - tOn >= s.t - 1e-9) return { kd, tCat: Math.round(t * 100) / 100, uMin }
    if (raVung27(s, u)) { if (ra == null) ra = t; else if (t - ra >= T_RESET27 - 1e-9) { tOn = null; ra = null } } else ra = null
  }
  return { kd, tCat: null as number | null, uMin }
}
