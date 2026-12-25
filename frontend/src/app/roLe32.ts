// Bảo vệ công suất ngược 32 (GĐ19, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thí nghiệm mục 2.5 người dùng gửi 25/12/2026.
import { fmt, type TriSo } from "./roLe87"

export type TriSo32 = {
  pct: number // ngưỡng công suất ngược, % SB (2,2 %)
  ib: number; ub: number // dòng, áp định mức dùng tính SB (7331 A, 15750 V)
  t: number // thời gian trễ (s)
  khoa: number // khóa khi dòng hoặc áp thứ tự thuận < khoa % định mức (5 %)
  tu: number; ti: number // tỉ số TU (15750/110) và TI (10000/1)
  nguon: string
}
export const MAC_DINH_32: TriSo32 = {
  pct: 2.2, ib: 7331, ub: 15750, t: 0.5, khoa: 5, tu: 15750 / 110, ti: 10000,
  nguon: "Phiếu chỉnh định bảo vệ 32 tổ máy H1; biên bản thí nghiệm mục 2.5 (bơm 0,1 A, tác động 10,2 V, 0,533 s)",
}

type TS32 = TriSo & { cs?: Partial<Omit<TriSo32, "tu" | "ti" | "nguon">>; nguon32?: string }
/** Trị số 32 lấy từ máy chủ (Biên soạn → Rơ le); tỉ số TU, TI cố định. Chưa có thì dùng số mặc định */
export function layS32(ts: TriSo): TriSo32 {
  const t = ts as TS32
  return { ...MAC_DINH_32, ...(t.cs ?? {}), nguon: t.nguon32 || MAC_DINH_32.nguon }
}

/** Các đại lượng tính từ trị số: SB (MVA), ngưỡng (MW sơ cấp và VA thứ cấp), hệ số quy đổi, mức khóa thứ cấp */
export function tinh32(s: TriSo32) {
  const sb = (s.ub * s.ib * Math.sqrt(3)) / 1e6 // MVA
  const pTrip = (s.pct / 100) * sb // MW sơ cấp
  const k = (s.tu * s.ti) / 1e6 // MW sơ cấp ứng với 1 VA thứ cấp
  const iDm = s.ib / s.ti, uDm = 110 / Math.sqrt(3) // dòng, áp pha định mức thứ cấp
  return { sb, pTrip, k, vaTrip: pTrip / k, iKhoa: (s.khoa / 100) * iDm, uKhoa: (s.khoa / 100) * uDm, iDm, uDm }
}
const r2 = (x: number) => Math.round(x * 100) / 100
/** Công suất ngược (MW sơ cấp, số dương) có đạt ngưỡng không. So trên VA thứ cấp làm tròn 2 chữ số như hợp bộ. */
export const dat32 = (s: TriSo32, pNguoc: number) => { const c = tinh32(s); return r2(pNguoc / c.k) >= r2(c.vaTrip) }

export type DV32 = "so" | "th"
export function donVi32(dv: DV32, s: TriSo32) {
  const k = tinh32(s).k
  const so = (mw: number) => (dv === "so" ? fmt(mw, 2) : fmt(mw / k, 2))
  return { so, P: (mw: number) => so(mw) + (dv === "so" ? " MW" : " VA"), Q: (mv: number) => so(mv) + (dv === "so" ? " Mvar" : " var"),
    ten: dv === "so" ? "MW sơ cấp" : "VA thứ cấp", tenQ: dv === "so" ? "Mvar sơ cấp" : "var thứ cấp", k: dv === "so" ? 1 : 1 / k }
}
export type DonVi32 = ReturnType<typeof donVi32>

export const LAMPS32: { k: string; t: string; amber?: boolean }[] = [
  { k: "A", t: "U1 RJ1A 32 ACTION" },
  { k: "B", t: "U1 RJ1B 32 ACTION" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/** Điểm làm việc bình thường: 170 MW, cos φ 0,95 phát vô công */
export const TAI32 = { p: 170, q: 170 * Math.tan(Math.acos(0.95)) }

/** Tình huống ⑧ cánh hướng đóng khi MC 901 còn đóng (giả định): công suất giảm đều từ 170 MW xuống −Pngược
 *  trong T_GIAM giây, vô công giảm đều về 0 (máy chạy động cơ coi như hệ số công suất 1), rồi giữ nguyên. */
export const T_GIAM = 4
export function pq8(t: number, pNguoc: number) {
  const x = Math.min(1, Math.max(0, t / T_GIAM))
  return { p: TAI32.p + (-pNguoc - TAI32.p) * x, q: TAI32.q * (1 - x) }
}
/** Thời điểm (s) công suất đi qua ngưỡng −pTrip trong ⑧ (null nếu không tới) */
export function tQua8(s: TriSo32, pNguoc: number) {
  if (!dat32(s, pNguoc)) return null
  const pT = tinh32(s).pTrip
  return ((TAI32.p + pT) / (TAI32.p + pNguoc)) * T_GIAM
}
/** Tình huống ⑨ công suất ngược thoáng qua khi hòa lưới (giả định): −5 MW trong 0,3 s rồi về +10 MW */
export const NGUOC9 = { p: 5, t: 0.3, sau: 10 }
