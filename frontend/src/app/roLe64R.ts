// Bảo vệ chạm đất rotor 64R (GĐ25, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Nguyên lý bơm áp xoay chiều 50 Hz: bộ bơm RXTTE4 + rơ le REG670 (ABB). Số liệu người dùng cung cấp 26/12/2026:
// cấp 1 R ≤ 5 kΩ giữ 2 s báo "U1(2) RJ1B 64R ACTION"; cấp 2 R ≤ 1 kΩ giữ 1 s cắt MC 901, FCB và dừng máy.
// Mạch bơm: cực âm rotor → Rp 220 Ω (RJ1D) → R 220 Ω trong RXTTE4 → tụ 6,8 µF → biến áp bơm → cực 321 → trục máy phát.
// Nguồn bơm lấy từ TU9T1 (phía MBA T1 của MC 901) nên luôn có áp, kể cả khi tổ máy đã dừng; áp bơm khoảng 41 V.
import { fmt, type TriSo } from "./roLe87"

export type TriSo64R = {
  r1: number; t1: number // cấp 1: ngưỡng điện trở (kΩ), thời gian (s) – báo tín hiệu
  r2: number; t2: number // cấp 2: ngưỡng điện trở (kΩ), thời gian (s) – cắt
  rp: number; r: number // điện trở ngoài Rp và điện trở trong RXTTE4 (Ω)
  c: number // tụ chặn một chiều (µF)
  uBom: number // áp bơm vào mạch rotor (V)
  nguon: string
}
export const MAC_DINH_64R: TriSo64R = {
  r1: 5, t1: 2, r2: 1, t2: 1, rp: 220, r: 220, c: 6.8, uBom: 41,
  nguon: "Phiếu chỉnh định và biên bản thử 64R tổ máy H1 (người dùng gửi 26/12/2026): bộ bơm RXTTE4 + REG670; cấp 1 5 kΩ, 2 s, báo tín hiệu; cấp 2 1 kΩ, 1 s, cắt MC 901, FCB, dừng máy; Rp 220 Ω (RJ1D), R 220 Ω, C 6,8 µF; nguồn bơm từ TU9T1 (110 V vào nấc 120 V, áp bơm khoảng 41 V). Biên bản: 5 kΩ tác động 2 s, 1 kΩ tác động 1 s",
}
/** Điện trở cách điện rotor lúc bình thường (giả định) */
export const R_TOT = 2000 // kΩ = 2 MΩ
/** Thông số kích từ Đồng Nai 4 (UNITROL 5000) để hiển thị */
export const KT64R = { ufn: 344, ifn: 1430, ufo: 131, ifo: 722, up: 688, ip: 2860 }

type TS64R = TriSo & { ts64r?: Partial<Omit<TriSo64R, "nguon">>; nguon64r?: string }
/** Trị số 64R lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS64R(ts: TriSo): TriSo64R {
  const t = ts as TS64R
  return { ...MAC_DINH_64R, ...(t.ts64r ?? {}), nguon: t.nguon64r || MAC_DINH_64R.nguon }
}

/** Dung kháng của tụ chặn ở 50 Hz (Ω) */
export const xc64 = (s: TriSo64R) => 1 / (2 * Math.PI * 50 * s.c * 1e-6)
/** Dòng bơm (mA) khi điện trở chạm đất là rf (kΩ); rf rất lớn thì dòng gần 0 */
export const iBom = (s: TriSo64R, rf: number) => (s.uBom / Math.hypot(s.rp + s.r + rf * 1000, xc64(s))) * 1000
/** Rơ le tính ngược điện trở chạm đất từ dòng đo được (kΩ) */
/** Biến dòng trong RXTTE4 (ICT 1:10): rơ le đo dòng bằng 10 lần dòng chạy trong rotor */
export const ICT = 10
/** Dòng phía rơ le (mA), số REG670 hiển thị; khớp biểu đồ độ nhạy REG670 50 Hz của hãng ở 0 µF */
export const iRL = (s: TriSo64R, rf: number) => iBom(s, rf) * ICT

export const rTuDong = (s: TriSo64R, i: number) => {
  const z = s.uBom / (i / 1000)
  return Math.max(0, Math.sqrt(Math.max(0, z * z - xc64(s) ** 2)) - s.rp - s.r) / 1000
}

export const LAMPS64R: { k: string; t: string; amber?: boolean }[] = [
  { k: "AL", t: "U1(2) RJ1B 64R ACTION", amber: true },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FIELD CB TRIP" },
  { k: "SD", t: "SHUT DOWN" },
  { k: "COI", t: "CÒI" },
]

/** Vị trí chạm đất: phần của cuộn rotor tính từ cực dương (0) tới cực âm (1), hoặc phía xoay chiều trước cầu chỉnh lưu */
export type ViTri = { loai: "rotor"; p: number } | { loai: "ac" }
export const tenViTri = (v: ViTri) => v.loai === "ac" ? "phía xoay chiều (sau MBA kích từ, trước cầu chỉnh lưu)"
  : v.p < 0.2 ? "gần cực dương cuộn rotor" : v.p > 0.8 ? "gần cực âm cuộn rotor" : `giữa cuộn rotor (khoảng ${fmt(v.p * 100, 0)} % tính từ cực dương)`

export type Ev64R = { t: number; src: string; ev: string; cls: "redsolid" | "red" | "amber" | "green" | "grey" | "blue"; det: string; den?: string[]; mo?: string[] }
export type Mau64R = { t: number; r: number }
export type KQ64R = { ev: Ev64R[]; mau: Mau64R[]; tAl: number | null; tCat: number | null; tHet: number; rMin: number; chay: boolean }

/** Thời gian rút gọn của tình huống ⑯: cách điện giảm từ 2 MΩ xuống mức thấp nhất trong 30 s (thực tế nhiều ngày) */
export const T16 = 30
const ms = (t: number) => Math.round(t * 1000)

/** Mô phỏng tính trước. kieu "16": cách điện giảm dần; "17": chạm đất đột ngột; "bom": nối điện trở thử.
 *  Chạm đất vẫn còn thì 64R giữ trạng thái khởi động, không trở về (người dùng xác nhận 26/12/2026). */
export function moPhong64R(s: TriSo64R, kieu: "16" | "17" | "bom", o: { rMin?: number; rf?: number; vt?: ViTri }): KQ64R {
  const rCuoi = kieu === "16" ? (o.rMin ?? 3) : (o.rf ?? 0.2)
  const rLuc = (t: number) => kieu === "16" ? (t >= T16 ? rCuoi : R_TOT * Math.pow(rCuoi / R_TOT, t / T16)) : rCuoi
  /* Thời điểm điện trở xuống tới ngưỡng (tính đúng theo đường giảm, không theo bước) */
  const tToi = (nguong: number) => {
    if (rCuoi > nguong + 1e-9) return null
    if (kieu !== "16") return 0
    return Math.min(T16, (T16 * Math.log(nguong / R_TOT)) / Math.log(rCuoi / R_TOT))
  }
  const ev: Ev64R[] = []
  const t1 = tToi(s.r1), t2 = tToi(s.r2)
  let tAl: number | null = null, tCat: number | null = null
  if (t1 != null) {
    ev.push({ t: ms(t1), src: "64R cấp 1", ev: "KHỞI ĐỘNG", cls: "amber", det: `R đo ${fmt(rLuc(t1 + 1e-6), 2)} kΩ ≤ ${fmt(s.r1, 0)} kΩ: cấp 1 bắt đầu đếm ${fmt(s.t1, 0)} s` })
    tAl = t1 + s.t1
    ev.push({ t: ms(tAl), src: "64R cấp 1", ev: "BÁO ALARM", cls: "amber", det: `Giữ đủ ${fmt(s.t1, 0)} s: báo "U1(2) RJ1B 64R ACTION" (không cắt)`, den: ["AL", "COI"] })
  }
  if (t2 != null) {
    ev.push({ t: ms(t2), src: "64R cấp 2", ev: "KHỞI ĐỘNG", cls: "amber", det: `R đo ${fmt(rLuc(t2 + 1e-6), 2)} kΩ ≤ ${fmt(s.r2, 0)} kΩ: cấp 2 bắt đầu đếm ${fmt(s.t2, 0)} s` })
    tCat = t2 + s.t2
    ev.push({ t: ms(tCat), src: "64R cấp 2", ev: "CẮT", cls: "red", det: `Giữ đủ ${fmt(s.t2, 0)} s: lệnh cắt MC 901, FCB và dừng tổ máy`, den: ["ET", "GCB", "FCB", "SD", "COI"] })
    ev.push({ t: ms(tCat) + 60, src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở", mo: ["901"] })
    ev.push({ t: ms(tCat) + 80, src: "MC FCB", ev: "MỞ", cls: "green", det: "Máy cắt kích từ đã mở: rotor mất kích từ", mo: ["FCB"] })
    ev.push({ t: ms(tCat) + 100, src: "Tổ máy H1", ev: "SHUT DOWN", cls: "red", det: "Lệnh dừng tổ máy (đóng cánh hướng, dừng máy)", mo: ["H1"] })
  }
  let tHet: number, chay = false
  const tCuoiEv = Math.max(tAl ?? 0, tCat != null ? tCat + 0.1 : 0)
  if (kieu === "16") tHet = Math.max(T16 + 5, tCuoiEv + 3)
  else if (kieu === "17") tHet = Math.max(3, tCuoiEv + 1.5)
  else if (t1 != null || t2 != null) {
    tHet = tCuoiEv + 0.1
    ev.push({ t: ms(tHet) - 5, src: "Hợp bộ thí nghiệm", ev: "NGỪNG BƠM", cls: "blue", det: `Đã ghi đủ thời gian tác động${tCat != null ? `: cấp 2 ${fmt(s.t2, 3)} s` : ""}${tAl != null ? `, cấp 1 ${fmt(s.t1, 3)} s` : ""}; tháo điện trở thử` })
    ev.push({ t: ms(tHet), src: "64R", ev: "TRỞ VỀ", cls: "green", det: "Tháo điện trở thử: R đo về lại cách điện tốt, START trở về" })
  } else { tHet = 1.5; chay = true }
  const mau: Mau64R[] = []
  for (let i = 0; i <= Math.round(tHet / 0.05); i++) { const t = i * 0.05; mau.push({ t, r: t <= 0 && kieu !== "bom" ? R_TOT : rLuc(t) }) }
  ev.sort((a, b) => a.t - b.t)
  return { ev, mau, tAl, tCat, tHet, rMin: rCuoi, chay }
}

export function mauLuc64R(ds: Mau64R[], t: number): Mau64R | null {
  if (!ds.length) return null
  return ds[Math.max(0, Math.min(ds.length - 1, Math.round(t / 0.05)))]
}
/** Ghi điện trở dễ đọc: dưới 1 kΩ ghi Ω, từ 1000 kΩ ghi MΩ */
export const ghiR = (k: number) => k >= 1000 ? `${fmt(k / 1000, k >= 10000 ? 0 : 1)} MΩ` : k < 1 ? `${fmt(k * 1000, 0)} Ω` : `${fmt(k, k < 10 ? 2 : 1)} kΩ`
