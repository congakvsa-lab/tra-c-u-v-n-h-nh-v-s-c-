// Bảo vệ tần số 81H / 81L (GĐ23, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định (81H theo phiếu mới của Điều độ A0) và biên bản thử người dùng gửi 25/12/2026.
import { fmt, type TriSo } from "./roLe87"

export type TriSo81 = {
  ub: number // điện áp định mức (15750 V)
  khoa: number // mức khóa: U1 < khoa (% UB) thì bị khóa
  hF1: number; hT1: number; hF2: number; hT2: number; hF3: number; hT3: number // 81H: ngưỡng (Hz), thời gian (s)
  lF1: number; lT1: number; lF2: number; lT2: number; lF3: number; lT3: number // 81L
  nguon: string
}
export const MAC_DINH_81: TriSo81 = {
  ub: 15750, khoa: 50,
  hF1: 51.2, hT1: 0.5, hF2: 51.2, hT2: 0.5, hF3: 51.2, hT3: 0.5,
  lF1: 48.5, lT1: 60, lF2: 47.5, lT2: 30, lF3: 46, lT3: 0.5,
  nguon: "Phiếu chỉnh định bảo vệ 81 tổ máy H1: 81H theo phiếu mới Điều độ A0 (cấp 1–3: 51,2 Hz / 0,5 s; phiếu cũ 51,5 Hz / 180 s, 52 Hz / 30 s, 54 Hz / 0,5 s); 81L 48,5 Hz / 60 s, 47,5 Hz / 30 s, 46 Hz / 0,5 s; khóa U1 < 50 % UB. Biên bản thử: 81H 54 Hz đo 0,68 s; 81L 48,498 / 47,498 / 45,998 Hz, 60,16 / 30,18 / 0,676 s; khóa đo 32,1–33,3 V",
}
export const TU81 = 15750 / 110 // TU901 (TU9H1) 15750/√3 / 110/√3
export const F_DM = 50

type TS81 = TriSo & { ts81?: Partial<Omit<TriSo81, "nguon">>; nguon81?: string }
/** Trị số 81 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS81(ts: TriSo): TriSo81 {
  const t = ts as TS81
  return { ...MAC_DINH_81, ...(t.ts81 ?? {}), nguon: t.nguon81 || MAC_DINH_81.nguon }
}
export function tinh81(s: TriSo81) {
  const uDm = (s.ub / TU81) / Math.sqrt(3) // 63,509 V
  return { uDm, vKhoa: Math.round(uDm * s.khoa) / 100, kvKhoa: (s.ub * s.khoa) / 100 / 1000 }
}

export type Loai81 = "H" | "L"
export type Cap81 = { n: number; f: number; t: number }
export const capCua = (s: TriSo81, l: Loai81): Cap81[] => l === "H"
  ? [{ n: 1, f: s.hF1, t: s.hT1 }, { n: 2, f: s.hF2, t: s.hT2 }, { n: 3, f: s.hF3, t: s.hT3 }]
  : [{ n: 1, f: s.lF1, t: s.lT1 }, { n: 2, f: s.lF2, t: s.lT2 }, { n: 3, f: s.lF3, t: s.lT3 }]
/** Gộp các cấp trùng ngưỡng và thời gian (81H theo phiếu A0: ba cấp cùng 51,2 Hz / 0,5 s) thành một nhóm */
export type Nhom81 = { ten: string; f: number; t: number; cap: number[] }
export function nhomCua(s: TriSo81, l: Loai81): Nhom81[] {
  const ds: Nhom81[] = []
  for (const c of capCua(s, l)) {
    const g = ds.find((x) => x.f === c.f && x.t === c.t)
    if (g) g.cap.push(c.n); else ds.push({ ten: "", f: c.f, t: c.t, cap: [c.n] })
  }
  ds.forEach((g) => { g.ten = `81${l} cấp ${g.cap.join(", ")}` })
  return ds
}
/** Tần số đang ở vùng tác động của nhóm không: 81H f ≥ ngưỡng, 81L f < ngưỡng */
export const vao81 = (l: Loai81, f: number, ng: number) => (l === "H" ? f >= ng - 1e-9 : f < ng - 1e-9)

export const LAMPS81: { k: string; t: string; amber?: boolean }[] = [
  { k: "HA", t: "U1(2) RJ1A 81H ACTION" },
  { k: "HB", t: "U1(2) RJ1B 81H ACTION" },
  { k: "LA", t: "U1(2) RJ1A 81L ACTION" },
  { k: "LB", t: "U1(2) RJ1B 81L ACTION" },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/* ---------- Nội suy đơn điệu (không vọt quá các điểm mốc) ---------- */
function noiSuy(K: [number, number][]) {
  const n = K.length, xs = K.map((k) => k[0]), ys = K.map((k) => k[1])
  const d = xs.slice(0, -1).map((_, i) => (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]))
  const m = [d[0], ...xs.slice(1, -1).map((_, j) => (d[j] * d[j + 1] <= 0 ? 0 : (d[j] + d[j + 1]) / 2)), d[n - 2]]
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue }
    const a = m[i] / d[i], b = m[i + 1] / d[i], q = a * a + b * b
    if (q > 9) { const k = 3 / Math.sqrt(q); m[i] = k * a * d[i]; m[i + 1] = k * b * d[i] }
  }
  return (x: number) => {
    if (x <= xs[0]) return ys[0]
    if (x >= xs[n - 1]) return ys[n - 1]
    let i = 0; while (xs[i + 1] < x) i++
    const h = xs[i + 1] - xs[i], t = (x - xs[i]) / h
    return (2 * t ** 3 - 3 * t ** 2 + 1) * ys[i] + (t ** 3 - 2 * t ** 2 + t) * h * m[i] + (-2 * t ** 3 + 3 * t ** 2) * ys[i + 1] + (t ** 3 - t ** 2) * h * m[i + 1]
  }
}

/* ---------- Tình huống ⑫: mất tải do sự cố thanh cái trạm 500 kV Đắk Nông ----------
 * 87B trạm Đắk Nông cắt sau 0,1 s (minh họa), hai đường dây Đắk Nông 1, 2 mất điện, tổ máy mất 170 MW.
 * Tốc độ (% định mức) theo bản ghi thử sa thải phụ tải thật: đỉnh 150,7 % sau khoảng 9 s, rồi giảm chậm (cánh hướng đóng hết).
 * Sau khi FCB mở: áp giảm theo T'd0 = 6 s (giả định như trang 40) nhân tốc độ. */
export const SC12 = { tXoa: 0.1, tEnd: 25, td0: 6, uAvr: 103 }
const TOC_DO = noiSuy([[0, 100], [1, 108.5], [2, 116], [3, 123], [4, 129], [5, 134.5], [6, 139.5], [7, 143.5], [8, 147], [9.1, 150.7], [11, 150],
  [13.5, 148], [17, 144], [22, 136], [30, 122], [40, 100], [50, 84], [60, 74], [75, 64], [88, 57.6]])
export const tocDo12 = (t: number) => (t <= SC12.tXoa ? 100 : TOC_DO(t - SC12.tXoa))
export const tanSo12 = (t: number) => (F_DM * tocDo12(t)) / 100

/* ---------- Tình huống ⑬: tần số lưới dao động (MC 271, 273, 901 đều đóng, không ngắn mạch) ----------
 * Dao động không đều trong 80 s (dạng như ⑪ của 59), độ lệch lớn nhất bằng mức chọn, rồi về 50 Hz. Dạng là minh họa. */
export const DD81 = { tg: 80 }
const DANG = noiSuy([[0, 0], [0.6, 0.1], [1.2, 0.93], [1.6, 0.55], [2.2, 0.96], [2.6, 0.6], [2.9, 0.62], [3.2, 0.97], [3.5, 0.6], [4.4, 0.97], [4.8, 0.9],
  [5.4, 0.98], [6, 0.9], [7, 0.96], [9, 0.88], [12, 0.95], [16, 0.87], [20, 0.94], [26, 0.86], [32, 0.93], [40, 0.87], [48, 0.94], [56, 0.86],
  [64, 0.92], [70, 0.88], [74, 0.5], [78, 0.1], [80, 0]])
/** Tần số lưới (Hz) lúc t: 81H lệch lên tới fCuc, 81L lệch xuống tới fCuc */
export const tanSo13 = (t: number, fCuc: number) => (t <= 0 || t >= DD81.tg ? F_DM : F_DM + (fCuc - F_DM) * DANG(t))

/** Kết quả tính trước theo cùng logic (khởi động khi vào vùng, trở về ngay khi ra, đủ thời gian thì cắt):
 *  số lần khởi động của nhóm cắt, nhóm cắt, lúc cắt (s) */
export function ketQua81(s: TriSo81, l: Loai81, f: (t: number) => number, tEnd: number) {
  const ns = nhomCua(s, l), vao: (number | null)[] = ns.map(() => null), kd = ns.map(() => 0)
  for (let i = 0; i * 0.005 <= tEnd; i++) {
    const t = i * 0.005, x = f(t)
    for (let j = 0; j < ns.length; j++) {
      if (vao81(l, x, ns[j].f)) {
        if (vao[j] == null) { vao[j] = t; kd[j]++ }
        if (t - (vao[j] as number) >= ns[j].t - 1e-9) return { nhom: ns[j], tCat: Math.round(t * 100) / 100, kd: kd[j] }
      } else vao[j] = null
    }
  }
  return { nhom: null as Nhom81 | null, tCat: null as number | null, kd: 0 }
}
export const hz = (f: number, so = 2) => fmt(f, so) + " Hz"
