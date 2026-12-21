// Bảo vệ mất đồng bộ 78 (GĐ17, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo "tài liệu 78" (REG670, chức năng trượt cực), người dùng chốt 20/12/2026.
// Đường bao vẽ thẳng (hình thoi A–E–B–F) như tài liệu: thử thật điểm H = 24 V ∠180° thì rơ le cắt.
import { fmt, type TriSo } from "./roLe87"

export type TriSo78 = {
  za: number; zb: number; zc: number // % ZBase: phía lưới (A), phía máy phát (B), ranh giới vùng 1 (C)
  zbase: number // ZBase (Ω thứ cấp) = 86,903
  sa: number; ta: number // góc khởi động, góc cắt (độ)
  n1: number // số lần trượt vùng 1
  v2: boolean; n2: number // vùng 2 bật/tắt, số lần trượt vùng 2
  h: number // hằng số quán tính H (s), giả định
  ke: number // tỉ số áp máy phát (sau X'd) / áp lưới khi bơm dao động, giả định
  xdd: number // tổng trở đường dây tới điểm sự cố ⑦ (đơn vị tương đối), giả định
  k: number // Ω thứ cấp = Ω sơ cấp × k (dùng chung với 21)
  nguon: string
}
export const MAC_DINH_78: TriSo78 = {
  za: 22.3, zb: 28.96, zc: 14, zbase: 86.903, sa: 60, ta: 80, n1: 1, v2: false, n2: 2, h: 3, ke: 1.1, xdd: 0.06, k: 69.84,
  nguon: "Tài liệu 78 (REG670 – chức năng trượt cực), tổ máy H1",
}
type TS78 = TriSo & { db?: Partial<TriSo78>; nguon78?: string }
/** Trị số 78 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS78(ts: TriSo): TriSo78 {
  const t = ts as TS78
  return { ...MAC_DINH_78, ...(t.db ?? {}), k: ts.kc?.k ?? MAC_DINH_78.k, nguon: t.nguon78 || MAC_DINH_78.nguon }
}

const rad = (d: number) => (d * Math.PI) / 180
/** Hình thoi (Ω thứ cấp): A, B, C trên trục X; D trung điểm AB; E, F hai đỉnh trên đường ngang qua D */
export function hinh78(s: TriSo78) {
  const A = (s.zbase * s.za) / 100, B = -(s.zbase * s.zb) / 100, C = (s.zbase * s.zc) / 100
  const D = (A + B) / 2, DA = (A - B) / 2
  const DE = DA / Math.tan(rad(s.sa / 2)), DF = DA / Math.tan(rad(s.ta / 2))
  // Chỗ hình thoi cắt trục R (điểm G bên phải, H bên trái như tài liệu)
  const G = DE * (1 - Math.abs(D) / DA), Hh = DF * (1 - Math.abs(D) / DA)
  return { A, B, C, D, DA, DE, DF, G, H: Hh }
}
export type Hinh78 = ReturnType<typeof hinh78>
const r2 = (x: number) => Math.round(x * 100) / 100
/** Điểm (R, X Ω thứ cấp) nằm ở nửa phải, nửa trái hình thoi, hay ngoài. So trên số làm tròn 2 chữ số như hợp bộ. */
export function viTri78(h: Hinh78, R: number, X: number): "phai" | "trai" | null {
  const y = Math.abs(X - h.D)
  if (r2(y) > r2(h.DA)) return null
  if (R >= 0) return r2(R) <= r2(h.DE * (1 - y / h.DA)) ? "phai" : null
  return r2(-R) <= r2(h.DF * (1 - y / h.DA)) ? "trai" : null
}
/** Đi qua trục X ở đoạn nào: vùng 1 (B–C) hay vùng 2 (C–A) */
export const doanCat = (h: Hinh78, X: number) => (X >= h.B && X <= h.C ? 1 : X > h.C && X <= h.A ? 2 : 0)

export type Z = { m: number; a: number } // Ω sơ cấp, độ
export const zRX = (z: Z, k: number) => ({ R: z.m * k * Math.cos(rad(z.a)), X: z.m * k * Math.sin(rad(z.a)) })

export type DV78 = "so" | "th"
export function donVi78(dv: DV78, s: TriSo78) {
  const so = (z: number) => (dv === "so" ? fmt(z, 3) : fmt(z * s.k, 2))
  return { so, D: (z: number) => so(z) + " Ω", ten: dv === "so" ? "Ω sơ cấp" : "Ω thứ cấp" }
}
export type DonVi78 = ReturnType<typeof donVi78>

/** Ba điểm thử theo tài liệu: bơm 1 A */
export const DIEM_BB78: { id: "G" | "C" | "H"; U: number; goc: number; y: string }[] = [
  { id: "G", U: 33, goc: 0, y: "khởi động" },
  { id: "C", U: 12.1, goc: 90, y: "trong vùng 1" },
  { id: "H", U: 24, goc: 180, y: "vùng cắt" },
]

export const LAMPS78: { k: string; t: string; amber?: boolean }[] = [
  { k: "B", t: "U1(2) RJ1B 78 ACTION" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/** z: điểm vẽ trên mặt phẳng R–X và để 78 xét (luôn theo đường dao động, kể cả lúc sự cố, cho người học thấy điểm đi liền từ ngoài vào);
 *  zr: tổng trở rơ le thấy thật (lúc sự cố là tổng trở tới điểm sự cố), dùng cho 21 và 40 */
export type Mau78 = { t: number; z: Z; zr: Z; d: number; p: number; i: number; suCo: boolean }
export type Ev78 = { t: number; ev: "KHỞI ĐỘNG" | "ĐẾM" | "CẮT" | "TRỞ VỀ"; vung?: number; d: number; z: Z; dem?: number }
/** Dao động sau sự cố ⑦ (tính gần đúng): máy phát sau X'd nối lưới vô cùng lớn qua T1 và lưới tương đương
 *  (lấy từ ZA: lưới = ZA − T1). Trong lúc sự cố công suất điện bằng 0, rơ le thấy tổng trở tới điểm sự cố
 *  (T1 + đường dây). Sức điện động sau X'd không đổi, bỏ qua bộ điều tốc; có lực cản để dao động tắt dần.
 *  Mặt phẳng R–X vẽ điểm theo đường dao động suốt cả lúc sự cố (cho thấy điểm đi liền từ ngoài vào); 78 xét trên điểm này.
 *  Trả về các mẫu (mỗi 5 ms) và sự kiện rơ le 78 theo hình thoi; dừng khi 78 cắt hoặc hết tMax. */
export const CAN_DB = 6 // hệ số lực cản (tương đối): dao động tắt dần, vào vùng khởi động 2–3 lần rồi thôi
export function dongBo78(s: TriSo78, xdp: number, xt: number, mw: number, tcl: number, tMax = 10) {
  const h = hinh78(s), zbSo = s.zbase / s.k
  const xs = s.za / 100 - xt, X = xdp + xt + xs
  const P = mw / 200, Q = P * Math.tan(Math.acos(0.95))
  // Điện áp đầu cực 1∠0, I = P − jQ; V lưới = Ut − jI(XT + Xs); E' = Ut + jI·X'd
  const vR = 1 + Q * (xt + xs), vI = -P * (xt + xs), eR = 1 + Q * xdp, eI = P * xdp
  const Vm = Math.hypot(vR, vI), Em = Math.hypot(eR, eI)
  let d = Math.atan2(eI, eR) - Math.atan2(vI, vR), w = 0
  const w0 = 2 * Math.PI * 50, dt = 0.0005
  const mau: Mau78[] = [], ev: Ev78[] = []
  let tVe = 0 // lúc trở về gần nhất
  let kd = false, dem = 0, truoc: { R: number; X: number } | null = null
  const d0 = d // góc lúc phát bình thường
  // tổng trở theo góc δ: I = (E'∠δ − V)/(jX); U = V + jI(XT + Xs); Z = U / I
  const zTheo = (dd: number) => {
    const iR = (Em * Math.sin(dd)) / X, iI = -(Em * Math.cos(dd) - Vm) / X
    const uR = Vm - iI * (xt + xs), uI = iR * (xt + xs)
    const den = iR * iR + iI * iI
    const zr = (uR * iR + uI * iI) / den, zi = (uI * iR - uR * iI) / den
    return { z: { m: Math.hypot(zr, zi) * zbSo, a: (Math.atan2(zi, zr) * 180) / Math.PI } as Z, den }
  }
  for (let n = 0; n * dt <= tMax + 1e-9; n++) {
    const t = n * dt
    const suCo = t < tcl
    const that = zTheo(d)
    // điểm vẽ: lúc rotor giật ngược về dưới góc ban đầu thì giữ ở điểm làm việc bình thường (xa bên phải, ngoài hình thoi),
    // để đường vẽ không vòng qua vô cùng sang mép trái làm người học hiểu nhầm; 78 vẫn không tác động như thật
    const z = d >= d0 ? that.z : zTheo(d0).z
    const Ip = suCo ? Em / (xdp + xt + s.xdd) : Math.sqrt(that.den), Pe = suCo ? 0 : ((Em * Vm) / X) * Math.sin(d)
    const zThat: Z = suCo ? { m: (xt + s.xdd) * zbSo, a: 90 } : that.z
    if (n % 10 === 0) mau.push({ t, z, zr: zThat, d: (d * 180) / Math.PI, p: Pe * 200, i: Ip, suCo })
    {
      const { R, X: Xx } = zRX(z, s.k), vt = viTri78(h, R, Xx)
      const dd = (d * 180) / Math.PI
      if (vt === "phai" && !kd) { kd = true; ev.push({ t, ev: "KHỞI ĐỘNG", d: dd, z }) }
      if (kd && truoc && truoc.R > 0 && R <= 0) {
        // nội suy chỗ cắt trục X
        const Xc = truoc.X + ((Xx - truoc.X) * truoc.R) / (truoc.R - R), vg = doanCat(h, Xc)
        if (vg === 1 || (vg === 2 && s.v2)) { dem++; ev.push({ t, ev: "ĐẾM", vung: vg, d: dd, z, dem }) }
        else if (vg === 2) ev.push({ t, ev: "ĐẾM", vung: 2, d: dd, z, dem: 0 })
      }
      if (kd && vt === null) {
        if (R < 0 && dem >= (s.n1 || 1)) { ev.push({ t, ev: "CẮT", d: dd, z }); mau.push({ t, z, zr: zThat, d: dd, p: Pe * 200, i: Ip, suCo }); break }
        if (R > 0 && dem === 0) { kd = false; ev.push({ t, ev: "TRỞ VỀ", d: dd, z }); tVe = t }
      }
      truoc = { R, X: Xx }
    }
    w += ((P - Pe - (suCo ? 0 : CAN_DB * w / w0)) * w0 / (2 * s.h)) * dt
    d += w * dt
    // dao động đã tắt (lệch tốc độ và công suất gần 0): dừng
    // dừng khi dao động đã tắt, hoặc đã trở về hơn 1,2 s mà không vào lại vùng khởi động
    if (!suCo && t > tcl + 1 && ((Math.abs(w) < 0.05 && Math.abs(P - Pe) < 0.01) || (!kd && t - tVe > 1.2))) { mau.push({ t, z, zr: zThat, d: (d * 180) / Math.PI, p: Pe * 200, i: Ip, suCo }); break }
  }
  return { mau, ev, cat: ev.find((e) => e.ev === "CẮT")?.t ?? null }
}

/* ---------- Bơm dao động (20/12/2026): đường tổng trở theo mô hình hai nguồn ----------
 * Máy phát E' = ke·U lưới, góc δ, sau X'd; lưới sau Xe (T1 + lưới). Rơ le ở đầu cực máy phát nhìn về phía lưới:
 * Z = jXe + j(X'd + Xe) / (ke·e^{jδ} − 1) (đơn vị tương đối, × ZBase ra Ω thứ cấp).
 * Xe chọn sao cho ở δ = 180° đường đi qua trục X đúng độ cao X0 người học nhập. ke cố định (mặc định 1,1) cho đường cong nhẹ như thực tế. */
export const D0_DD = 30 // góc lệch lúc tổ máy đang phát bình thường (độ)
/** Độ cao thấp nhất (Ω thứ cấp) mà đường dao động có thể đi qua: thấp hơn thì phải có lưới tổng trở âm */
export const xMinDD = (s: TriSo78, xdp: number) => (-xdp / (s.ke + 1)) * s.zbase
export function zDD(s: TriSo78, xdp: number, X0: number, d: number) {
  const x0 = X0 / s.zbase, xe = ((s.ke + 1) * x0 + xdp) / s.ke, xt = xdp + xe
  const a = s.ke * Math.cos(rad(d)) - 1, b = s.ke * Math.sin(rad(d)), n = a * a + b * b
  return { R: ((xt * b) / n) * s.zbase, X: (xe + (xt * a) / n) * s.zbase }
}
/** Góc δ lúc vào hình thoi (khởi động) và lúc ra khỏi bên trái, theo độ cao X0 */
export function nguongDD(s: TriSo78, xdp: number, X0: number) {
  const h = hinh78(s)
  let vao: number | null = null, ra: number | null = null
  for (let d = D0_DD; d <= 360 - D0_DD; d += 0.5) {
    const { R, X } = zDD(s, xdp, X0, d), vt = viTri78(h, R, X)
    if (vao == null && vt === "phai") vao = d
    if (vao != null && vt === null && R < 0) { ra = d; break }
  }
  return { vao, ra, qua: doanCat(h, zDD(s, xdp, X0, 180).X) }
}
