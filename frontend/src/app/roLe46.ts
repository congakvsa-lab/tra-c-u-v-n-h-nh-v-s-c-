// Bảo vệ dòng thứ tự nghịch 46 (GĐ20, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thí nghiệm người dùng gửi 25/12/2026.
import { fmt, type TriSo } from "./roLe87"

export type TriSo46 = {
  ib: number // dòng định mức máy phát (7331 A)
  aPct: number; aT: number // cấp 1 – chỉ báo động: 13 % IB, 3 s
  tPct: number // cấp 2 – cắt: ngưỡng 10 % IB, thời gian theo đường cong
  A: number; P: number; B: number; C: number; K: number // t = (A / ((I2/I2đặt)^P − C) + B) · K  (40, 2, 0, 1, 1)
  ti: number // tỉ số TI trung tính (10000/1)
  nguon: string
}
export const MAC_DINH_46: TriSo46 = {
  ib: 7331, aPct: 13, aT: 3, tPct: 10, A: 40, P: 2, B: 0, C: 1, K: 1, ti: 10000,
  nguon: "Phiếu chỉnh định bảo vệ 46 tổ máy H1; biên bản thí nghiệm bảo vệ dòng thứ tự nghịch (TI trung tính 10000/1)",
}

type TS46 = TriSo & { ns?: Partial<Omit<TriSo46, "ti" | "nguon">>; nguon46?: string }
/** Trị số 46 lấy từ máy chủ (Biên soạn → Rơ le); tỉ số TI cố định. Chưa có thì dùng số mặc định */
export function layS46(ts: TriSo): TriSo46 {
  const t = ts as TS46
  return { ...MAC_DINH_46, ...(t.ns ?? {}), nguon: t.nguon46 || MAC_DINH_46.nguon }
}

const r3 = (x: number) => Math.round(x * 1000) / 1000
/** Các ngưỡng theo A thứ cấp, làm tròn 3 chữ số như ghi trong phiếu (0,095 A và 0,073 A) */
export function tinh46(s: TriSo46) {
  const ibtc = s.ib / s.ti
  return { ibtc, aA: r3((s.aPct / 100) * ibtc), tA: r3((s.tPct / 100) * ibtc) }
}
/** Thời gian cắt cấp 2 (s) với dòng nghịch i2 (A thứ cấp); null nếu chưa vượt ngưỡng. Không giới hạn thời gian lớn nhất. */
export function tCat46(s: TriSo46, i2: number) {
  const { tA } = tinh46(s)
  if (i2 <= tA) return null
  const d = Math.pow(i2 / tA, s.P) - s.C
  return d > 0 ? (s.A / d + s.B) * s.K : null
}
export const baoDong46 = (s: TriSo46, i2: number) => i2 >= tinh46(s).aA

/** Đổi đơn vị hiển thị dòng nghịch: A sơ cấp hoặc A thứ cấp (vẽ và tính đều theo A thứ cấp) */
export type DV46 = "so" | "th"
export function donVi46(dv: DV46, s: TriSo46) {
  const ibtc = s.ib / s.ti
  const so = (a: number) => (dv === "so" ? fmt(a * s.ti, 0) : fmt(a, 3))
  return { so, A: (a: number) => so(a) + " A", pct: (a: number) => fmt((a / ibtc) * 100, 1) + " % IB", ten: dv === "so" ? "A sơ cấp" : "A thứ cấp" }
}
export type DonVi46 = ReturnType<typeof donVi46>
/** Thời gian hiển thị gọn: dưới 10 s lấy 2 chữ số, dưới 100 s lấy 1 chữ số */
export const giay = (t: number) => fmt(t, t < 10 ? 2 : t < 100 ? 1 : 0) + " s"

export const LAMPS46: { k: string; t: string; amber?: boolean }[] = [
  { k: "AL", t: "46 ALARM", amber: true },
  { k: "A", t: "U1 RJ1A 46 ACTION" },
  { k: "B", t: "U1 RJ1B 46 ACTION" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/** Dòng nghịch (A thứ cấp) khi ngắn mạch ①–⑤, giả định ngắn mạch hai pha: I2 = I sự cố / √3.
 *  n: dòng sự cố qua TI trung tính tính theo bội số định mức (lấy từ dữ liệu sự cố của trang 87). */
export const i2NganMach = (s: TriSo46, n: number) => (n / Math.sqrt(3)) * (s.ib / s.ti)
