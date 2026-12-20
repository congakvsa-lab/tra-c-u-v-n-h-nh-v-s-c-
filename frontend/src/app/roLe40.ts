// Bảo vệ mất kích từ 40 (GĐ16, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định REG670 (UEX1) và biên bản thí nghiệm H1; người dùng xác nhận 20/12/2026.
import { fmt, type TriSo } from "./roLe87"

export type TriSo40 = {
  zb: number // tổng trở cơ sở ZB (Ω thứ cấp) theo phiếu chỉnh định: 86,9
  off: number; dk: number // offset và đường kính, % ZB (10 %, 100 %)
  t: number // thời gian trễ (s)
  k: number // Ω thứ cấp = Ω sơ cấp × k (CT 10000/1, TU 15750/110), dùng chung với 21
  xd: number; xdp: number; xq: number // điện kháng máy phát (đơn vị tương đối, theo 200 MVA)
  td0: number // hằng số thời gian quá độ dọc trục khi hở mạch T'd0 (s), giả định 6 s
  xt: number; xs: number // MBA T1 (uk 13 %) và lưới 220 kV tương đương (giả định), đơn vị tương đối
  nguon: string
}
export const MAC_DINH_40: TriSo40 = {
  zb: 86.9, off: 10, dk: 100, t: 0.5, k: 69.84,
  xd: 0.8606, xdp: 0.2548, xq: 0.6147, td0: 6, xt: 0.13, xs: 0.05,
  nguon: "Phiếu chỉnh định REG670 (UEX1); biên bản thí nghiệm bảo vệ 40 tổ máy H1; lý lịch máy phát SF170-24/7250",
}

/** Trị số 40 lấy từ máy chủ (Biên soạn → Rơ le); hệ số quy đổi k dùng chung với 21. Chưa có thì dùng số mặc định */
export function layS40(ts: TriSo): TriSo40 {
  return { ...MAC_DINH_40, ...(ts.kt ?? {}), k: ts.kc?.k ?? MAC_DINH_40.k, nguon: ts.nguon40 || MAC_DINH_40.nguon }
}

/** Hình vòng tròn (Ω thứ cấp): đỉnh ở −offset, đáy ở −(offset + đường kính) trên trục X */
export function vong40(s: TriSo40) {
  const off = (s.zb * s.off) / 100, dk = (s.zb * s.dk) / 100
  return { off, dk, r: dk / 2, cy: -(off + dk / 2), day: off + dk }
}
const r2 = (x: number) => Math.round(x * 100) / 100
export type Z = { m: number; a: number } // Ω sơ cấp, độ
const rad = (d: number) => (d * Math.PI) / 180
/** Điểm Z (Ω sơ cấp) có nằm trong vòng tròn 40 không. So trên số thứ cấp làm tròn 2 chữ số như hợp bộ. */
export function trong40(s: TriSo40, z: Z) {
  const v = vong40(s), R = z.m * s.k * Math.cos(rad(z.a)), X = z.m * s.k * Math.sin(rad(z.a))
  return r2(Math.hypot(R, X - v.cy)) <= r2(v.r)
}

export type DV40 = "so" | "th"
export function donVi40(dv: DV40, s: TriSo40) {
  const so = (z: number) => (dv === "so" ? fmt(z, 3) : fmt(z * s.k, 2))
  return { so, D: (z: number) => so(z) + " Ω", ten: dv === "so" ? "Ω sơ cấp" : "Ω thứ cấp" }
}
export type DonVi40 = ReturnType<typeof donVi40>

/** Hai điểm thử trong biên bản: bơm 1 A, góc −90°, áp bằng đỉnh và đáy vòng tròn (V thứ cấp) */
export const DIEM_BB40: { ten: string; vi: "dinh" | "day"; doU: string; doT: string }[] = [
  { ten: "Đỉnh vòng tròn", vi: "dinh", doU: "8,8 V", doT: "0,54 s" },
  { ten: "Đáy vòng tròn", vi: "day", doU: "95,5 V", doT: "0,56 s" },
]

export const LAMPS40: { k: string; t: string; amber?: boolean }[] = [
  { k: "A", t: "U1 RJ1A 40 ACTION" },
  { k: "B", t: "U1 RJ1B 40 ACTION" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/** Quỹ đạo tổng trở khi mất kích từ (tính gần đúng):
 *  máy phát cực lồi nối lưới vô cùng lớn qua MBA T1 và lưới tương đương; mất kích từ thì sức điện động quá độ E'q
 *  giảm theo T'd0; mỗi bước tìm góc rotor để công suất điện bằng công suất trước sự cố (tua bin giữ nguyên);
 *  hết tìm được là mất đồng bộ. Bỏ qua bộ tự động điều chỉnh điện áp và dao động tốc độ.
 *  Trả về các điểm Z (Ω sơ cấp) theo thời gian (s). */
export function quyDao40(s: TriSo40, P: number, Q: number, tMax = 15, dt = 0.02): { t: number; z: Z }[] {
  const Xe = s.xt + s.xs, zbSo = s.zb / s.k
  // Điều kiện đầu: điện áp đầu cực 1, máy phát P, Q
  const Ire = P, Iim = -Q // I = conj(S / V) với V = 1∠0
  const VbRe = 1 + Xe * Iim, VbIm = -Xe * Ire // Vb = Vt − jXe·I
  const Vb = Math.hypot(VbRe, VbIm), th = Math.atan2(VbIm, VbRe)
  // Quay về hệ có điện áp lưới ở góc 0
  const rot = (re: number, im: number, a: number) => [re * Math.cos(a) - im * Math.sin(a), re * Math.sin(a) + im * Math.cos(a)]
  const [iR, iI] = rot(Ire, Iim, -th), [vR, vI] = rot(1, 0, -th)
  const [eR, eI] = [vR - s.xq * iI, vI + s.xq * iR] // EQ = Vt + jXq·I
  const d0 = Math.atan2(eI, eR)
  const [, idm] = rot(iR, iI, -d0), [vq] = rot(vR, vI, -d0)
  let Epq = vq + s.xdp * -idm // trục d trễ trục q 90°: Id = −Im
  const pe = (dl: number) => {
    const Vbd = Vb * Math.sin(dl), Vbq = Vb * Math.cos(dl)
    const Id = (Epq - Vbq) / (s.xdp + Xe), Iq = Vbd / (s.xq + Xe)
    return { p: Epq * Iq + (s.xq - s.xdp) * Id * Iq, Id, Iq }
  }
  const out: { t: number; z: Z }[] = []
  for (let t = 0; t <= tMax + 1e-9; t += dt) {
    let dl = -1
    for (let k = 1; k < 900; k++) { const x = (k * Math.PI) / 900; if (pe(x).p >= P) { dl = x; break } }
    if (dl < 0) break // mất đồng bộ
    const { Id, Iq } = pe(dl)
    const Vd = s.xq * Iq, Vq = Epq - s.xdp * Id
    // Z = Vt / It với Vt = Vq − jVd, It = Iq − jId (cùng quy ước với hướng phát công suất)
    const den = Iq * Iq + Id * Id
    const zr = (Vq * Iq + Vd * Id) / den, zi = (-Vd * Iq + Vq * Id) / den
    out.push({ t, z: { m: Math.hypot(zr, zi) * zbSo, a: (Math.atan2(zi, zr) * 180) / Math.PI } })
    const Eq = Epq + (s.xd - s.xdp) * Id
    Epq += (dt * (0 - Eq)) / s.td0
  }
  return out
}

/** Công suất trước sự cố (MW) → P, Q tương đối (200 MVA). Giả định hệ số công suất 0,95 phát vô công. */
export const PQ = (mw: number) => ({ P: mw / 200, Q: (mw / 200) * Math.tan(Math.acos(0.95)) })
