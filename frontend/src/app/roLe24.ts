// Bảo vệ quá kích từ 24G (V/Hz) (GĐ24, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo bộ cài đặt mới người dùng gửi 25/12/2026: cấp 1 110 % / 5 s; cấp 2 đặc tuyến tự lập 110 → 140 %,
// 6 điểm theo hình đặc tuyến người dùng gửi: 110 % 7200 s, 116 % 3600, 122 % 1800, 128 % 900, 136 % 450, 140 % 225 s, giới hạn tMax 1000 s; từ 140 % trở lên cắt sau 7 s
// (người dùng xác nhận 25/12/2026: V/Hz ≥ 1,4 UB/f, 88,91 V ở 50 Hz thì t = 7 s, khớp biên bản 89,5 V 7,022 s; phiếu ghi tMin 0,5 s).
import { fmt, type TriSo } from "./roLe87"

export type TriSo24 = {
  ub: number // điện áp định mức (15750 V)
  a1: number; t1: number // cấp 1: ngưỡng (% UB/f), thời gian (s)
  vLo: number; vHi: number // cấp 2: mức đầu và mức trên của đặc tuyến (% UB/f)
  x2: number; x3: number; x4: number; x5: number // 4 mức giữa của đặc tuyến (% UB/f); điểm 1 = vLo, điểm 6 = vHi
  p1: number; p2: number; p3: number; p4: number; p5: number; p6: number // 6 điểm thời gian (s) tại vLo, x2…x5, vHi
  tMin: number; tMax: number // từ vHi trở lên cắt sau tMin; thời gian không lâu hơn tMax
  nguon: string
}
export const MAC_DINH_24: TriSo24 = {
  ub: 15750, a1: 110, t1: 5, vLo: 110, vHi: 140, x2: 116, x3: 122, x4: 128, x5: 136,
  p1: 7200, p2: 3600, p3: 1800, p4: 900, p5: 450, p6: 225, tMin: 7, tMax: 1000,
  nguon: "Bộ cài đặt 24G tổ máy H1 (người dùng gửi 25/12/2026): cấp 1 V/Hz > 110 % UB/f, 5 s, độc lập; cấp 2 đặc tuyến tự lập, V/Hz > 110 %, V/Hz >> 140 %, tMin 0,5 s, tMax 1000 s; từ 140 % (88,91 V ở 50 Hz) cắt sau 7 s theo người dùng xác nhận; 6 điểm theo hình đặc tuyến: 110 % 7200 s, 116 % 3600 s, 122 % 1800 s, 128 % 900 s, 136 % 450 s, 140 % 225 s. Phiếu cũ: báo động 108 % / 5 s, tMax 1800 s, từ 140 % cắt 7 s. Biên bản thử (theo phiếu cũ): cấp 1 69,2 V 5,031 s; cấp 2 87 V 340 s, 89,5 V 7,022 s",
}
export const TU24 = 15750 / 110 // TU901 (TU9H1) 15750/√3 / 110/√3
export const F_DM = 50

type TS24 = TriSo & { ts24?: Partial<Omit<TriSo24, "nguon">>; nguon24?: string }
/** Trị số 24G lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS24(ts: TriSo): TriSo24 {
  const t = ts as TS24
  return { ...MAC_DINH_24, ...(t.ts24 ?? {}), nguon: t.nguon24 || MAC_DINH_24.nguon }
}
export const uDm24 = (s: TriSo24) => (s.ub / TU24) / Math.sqrt(3) // 63,509 V pha thứ cấp
/** Tỉ số V/Hz (% của UB/fđm) từ áp pha thứ cấp và tần số */
export const vhz = (s: TriSo24, v: number, f: number) => ((v / uDm24(s)) * 100) / (f / F_DM)

/** Các điểm của đặc tuyến cấp 2: mức (%) và thời gian (s) */
export const diem24 = (s: TriSo24): [number, number][] => {
  const xs = [s.vLo, s.x2, s.x3, s.x4, s.x5, s.vHi], ps = [s.p1, s.p2, s.p3, s.p4, s.p5, s.p6]
  return ps.map((p, i) => [xs[i], p])
}
/** Thời gian cắt cấp 2 (s) ở mức x không đổi; null là không cắt */
export function tCap2(s: TriSo24, x: number): number | null {
  if (x < s.vLo - 1e-9) return null
  if (x >= s.vHi - 0.01) return s.tMin // sai số 0,01 %: 88,91 V ở 50 Hz là 140 %
  const d = diem24(s)
  let i = 0
  while (i < 4 && x >= d[i + 1][0]) i++
  const k = (x - d[i][0]) / (d[i + 1][0] - d[i][0])
  return Math.min(s.tMax, d[i][1] + (d[i + 1][1] - d[i][1]) * k)
}

export const LAMPS24: { k: string; t: string; amber?: boolean }[] = [
  { k: "AL", t: "24G ALARM", amber: true },
  { k: "A", t: "U1(2) RJ1A 24G ACTION" },
  { k: "B", t: "U1(2) RJ1B 24G ACTION" },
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

/* ---------- Tình huống ----------
 * ⑭ Kích từ tăng cao khi chạy không tải (MC 901 mở, f = 50 Hz): áp lên theo hằng số 3 s tới mức chọn rồi giữ.
 * ⑮ Dao động lưới (MC 271, 273, 901 đóng, tổ máy đang phát): điện áp lên và tần số xuống cùng lúc, ba đợt trong 55 s:
 *    đợt 1, 2 lên khoảng 118–120 % (báo động rồi trở về), đợt 3 lên tới mức chọn. Độ vượt e; U = 100 + 0,8·e (%), V/Hz = 100 + e, f = 50 × U / (V/Hz).
 * Cấp 1 báo động thì giảm dòng kích từ: AVR tốt → ⑭ áp về 105 % (hằng số 2 s), ⑮ áp giảm 6 % khi đang báo động (hằng số 2 s); AVR không tốt → không giảm.
 * Sau khi FCB mở: áp giảm theo T'd0 = 6 s (giả định như trang 40); ⑮ tổ máy tách lưới, tính f = 50 Hz. Dạng dao động là minh họa. */
export const SC14 = { tau: 3, tEnd: 1100, ve: 105 }
export const SC15 = { tg: 55, kU: 0.8, giam: 6, t3: 34 }
/* Hai đợt đầu (V/Hz − 100, %): mỗi đợt lên khoảng 118–120 % và giữ quá 5 s nên báo động, AVR giảm kích từ rồi đợt tắt dần → trở về */
const DOT12 = noiSuy([[0, 0], [1, 8], [2, 4], [3, 14], [4, 12], [5, 18], [7, 17], [9, 19], [11, 17], [13, 18], [14, 11], [15, 4], [16, 1], [17, 3],
  [18, 6], [19, 11], [20, 14], [21, 16], [22, 19], [24, 18], [26, 20], [28, 17], [30, 18], [31, 11], [32, 4], [33, 1], [34, 0]])
/* Đợt 3: lên tới mức chọn (V/Hz lớn nhất lần 3) rồi tắt dần */
const DOT3 = noiSuy([[34, 0], [35, 0.15], [36, 0.3], [37, 0.6], [38, 0.9], [39, 1], [41, 0.96], [43, 1], [45, 0.97], [47, 1], [49, 0.95], [51, 0.6], [53, 0.2], [55, 0]])
/** Độ vượt V/Hz (%) của ⑮ trước khi tính tới giảm kích từ; x3 = V/Hz lớn nhất của đợt 3 */
export const vuot15 = (t: number, x3: number) => (t <= 0 || t >= SC15.tg ? 0 : t < SC15.t3 ? DOT12(t) : (x3 - 100) * DOT3(t))
/** Tần số (Hz) của ⑮ (để tính trước 81 ở chế độ Tất cả bảo vệ) */
export const tanSo15 = (t: number, x3: number) => { const e = vuot15(t, x3); return (F_DM * (100 + SC15.kU * e)) / (100 + e) }
const TD0 = 6

export type Ev24 = { t: number; src: string; ev: string; cls: "redsolid" | "red" | "amber" | "green" | "grey" | "blue"; det: string; den?: string[]; mo?: string[] }
export type Mau24 = { t: number; x: number; u: number; f: number; a: number }
export type KQ24 = {
  ev: Ev24[]; mau: Mau24[]; tAl: number | null; tCat: number | null; boiAi: string | null; kd: number; tHet: number; xMax: number
}
type Khac = { s59?: { pct: number; t: number }; t81?: { t: number; ten: string } | null }
/** Mô phỏng tính trước: trả về dãy sự kiện và dãy mẫu (vẽ đồ thị) theo cùng logic của trang.
 *  kieu: "14" | "15" | "bom"; bom: áp pha (V) và tần số không đổi, hợp bộ tự ngừng khi cắt. */
export function moPhong24(s: TriSo24, kieu: "14" | "15" | "bom", o: { xCuc?: number; avrTot?: boolean; V?: number; F?: number; khac?: Khac }): KQ24 {
  const ev: Ev24[] = [], mau: Mau24[] = []
  const dt = 0.01, uDm = uDm24(s)
  const tEnd = kieu === "14" ? SC14.tEnd : kieu === "15" ? SC15.tg + 8 : 1100
  let st1: number | null = null, tAl: number | null = null, st2: number | null = null, acc = 0, kd = 0
  let tCat: number | null = null, boiAi: string | null = null, tF: number | null = null, uF = 100, xMax = 0, tHet = tEnd
  let st59: number | null = null, al = false, daVe2 = false
  let r15 = 0 // ⑮: phần áp AVR giảm (%): lên dần khi đang báo động, về dần khi đã trở về (hằng số 2 s)
  const xc = o.xCuc ?? 120
  /* Áp (%) và tần số (Hz) trước khi tính tới FCB mở */
  const goc = (t: number): [number, number] => {
    if (kieu === "bom") return [((o.V ?? 63.5) / uDm) * 100, o.F ?? 50]
    if (kieu === "14") {
      let u = 100 + (xc - 100) * (1 - Math.exp(-t / SC14.tau))
      if (o.avrTot && tAl != null && t > tAl) u = u - (u - SC14.ve) * (1 - Math.exp(-(t - tAl) / 2))
      return [u, F_DM]
    }
    const e = vuot15(t, xc)
    let u = 100 + SC15.kU * e
    const f = (F_DM * u) / (100 + e)
    if (o.avrTot) u -= r15
    return [u, f]
  }
  const t2s = (t: number) => Math.round(t * 1000)
  for (let i = 0; i * dt <= tEnd + 1e-9; i++) {
    const t = i * dt
    if (kieu === "15") r15 += ((al ? SC15.giam : 0) - r15) * (dt / 2)
    let [u, f] = goc(t)
    if (tF != null && t > tF) { u = uF * Math.exp(-(t - tF) / TD0); f = F_DM }
    const xv = u / (f / F_DM) // V/Hz (%) = U (%) / (f / 50)
    xMax = Math.max(xMax, xv)
    if (i % 5 === 0) mau.push({ t, x: xv, u, f, a: acc })
    if (tCat == null) {
      /* Các bảo vệ khác (chế độ Tất cả bảo vệ): 59 theo áp, 81 tính trước theo tần số */
      if (o.khac?.s59) {
        if (u >= o.khac.s59.pct - 1e-9) { if (st59 == null) st59 = t; if (t - st59 >= o.khac.s59.t - 1e-9) { tCat = t; boiAi = "59" } } else st59 = null
      }
      if (tCat == null && o.khac?.t81 && t >= o.khac.t81.t - 1e-9) { tCat = t; boiAi = o.khac.t81.ten }
      if (tCat != null && boiAi !== "24G") {
        ev.push({ t: t2s(t), src: boiAi!, ev: "CẮT", cls: "red", det: boiAi === "59" ? `Áp ${fmt(u, 1)} % ≥ ${fmt(o.khac!.s59!.pct, 0)} % giữ đủ ${fmt(o.khac!.s59!.t, 1)} s: 59 cắt MC 901, FCB và dừng tổ máy (xem trang 59)` : `${boiAi} cắt MC 901, FCB và dừng tổ máy (xem trang 81)`, den: [] })
        if (kieu !== "14") ev.push({ t: t2s(t) + 60, src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở", mo: ["901"] })
        ev.push({ t: t2s(t) + 80, src: "MC FCB", ev: "MỞ", cls: "green", det: "MC FCB đã mở: mất kích từ, điện áp máy phát giảm dần", mo: ["FCB"] })
        ev.push({ t: t2s(t) + 80, src: "Tổ máy", ev: "SHUT DOWN", cls: "red", det: `Lệnh dừng tổ máy do ${boiAi}` })
        tF = t + 0.08; uF = u
      }
    }
    /* Cấp 1: ≥ a1 giữ đủ t1 thì báo động (24G ALARM) và giảm dòng kích từ; tụt dưới thì trở về */
    if (xv >= s.a1 - 1e-9) {
      if (st1 == null && !al && tCat == null) {
        st1 = t; ev.push({ t: t2s(t), src: "24G cấp 1", ev: "KHỞI ĐỘNG", cls: "amber", det: `START: V/Hz = ${fmt(xv, 1)} % ≥ ${fmt(s.a1, 0)} %; bắt đầu đếm ${fmt(s.t1, 0)} s` })
      }
      if (st1 != null && !al && t - st1 >= s.t1 - 1e-9) {
        al = true; if (tAl == null) tAl = t
        ev.push({ t: t2s(t), src: "24G cấp 1", ev: "BÁO ALARM", cls: "amber", det: `Giữ đủ ${fmt(s.t1, 0)} s: phát "24G ALARM" và lệnh giảm dòng kích từ` + (kieu === "bom" ? "" : o.avrTot ? " (AVR đáp ứng tốt: áp giảm)" : " (AVR không đáp ứng: áp không giảm)"), den: ["AL", "COI"] })
      }
    } else if (st1 != null || al) {
      ev.push({ t: t2s(t), src: "24G cấp 1", ev: "TRỞ VỀ", cls: "green", det: al ? `V/Hz = ${fmt(xv, 1)} % về dưới ${fmt(s.a1, 0)} %: báo động trở về` : `V/Hz = ${fmt(xv, 1)} % về dưới ${fmt(s.a1, 0)} %, chưa hết ${fmt(s.t1, 0)} s: START trở về` })
      st1 = null; al = false
    }
    /* Cấp 2: ≥ vLo thì đếm cộng dồn theo đặc tuyến (mỗi khoảng dt cộng dt / t(x)); tụt dưới vLo thì xóa ngay */
    const tc = tCap2(s, xv)
    if (tc != null) {
      if (tCat == null) {
        if (st2 == null) { st2 = t; acc = 0; kd++; ev.push({ t: t2s(t), src: "24G cấp 2", ev: "KHỞI ĐỘNG", cls: "amber", det: `START: V/Hz = ${fmt(xv, 1)} % ≥ ${fmt(s.vLo, 0)} %; đếm theo đặc tuyến (ở mức này ${tc >= 60 ? fmt(tc, 0) : fmt(tc, 1)} s)` }) }
        acc += dt / tc
        if (acc >= 1 - 1e-9) {
          const tc0 = t + dt
          tCat = tc0; boiAi = "24G"
          ev.push({ t: t2s(tc0), src: "24G cấp 2", ev: "CẮT", cls: "red", det: `Đủ thời gian theo đặc tuyến (V/Hz lúc này ${fmt(xv, 1)} %): phát lệnh cắt MC 901 và FCB (lệnh dạng xung, phát một lần); tổ máy về không tải, không kích từ, không dừng máy`, den: ["A", "B", "GCB", "FCB", "COI"] })
          if (kieu === "15" || kieu === "bom") ev.push({ t: t2s(tc0) + 60, src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở", mo: ["901"] })
          ev.push({ t: t2s(tc0) + 80, src: "MC FCB", ev: "MỞ", cls: "green", det: "MC FCB đã mở: mất kích từ, điện áp máy phát giảm dần", mo: ["FCB"] })
          if (kieu === "bom") { tHet = tc0 + 0.1; ev.push({ t: t2s(tc0) + 85, src: "Hợp bộ thí nghiệm", ev: "NGỪNG BƠM", cls: "blue", det: "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm" }); ev.push({ t: t2s(tc0) + 85, src: "24G", ev: "TRỞ VỀ", cls: "green", det: "Hết bơm: START và TRIP trở về" }); break }
          tF = tc0 + 0.08; uF = u
        }
      }
    } else if (st2 != null) {
      if (!daVe2) ev.push({ t: t2s(t), src: "24G cấp 2", ev: "TRỞ VỀ", cls: "green", det: boiAi === "24G" ? `V/Hz = ${fmt(xv, 1)} % về dưới ${fmt(s.vLo, 0)} %: START và TRIP trở về` : `V/Hz = ${fmt(xv, 1)} % về dưới ${fmt(s.vLo, 0)} %, mới đếm được ${fmt(acc * 100, 0)} % thời gian: START trở về, xóa bộ đếm` })
      if (tCat != null) daVe2 = true
      st2 = null; acc = 0
    }
    if (tF != null && t > tF + 0.5 && xv < Math.min(s.a1, s.vLo) - 1 && st1 == null && !al && st2 == null) { tHet = Math.min(tEnd, t + 1); break }
    if (kieu === "15" && tCat == null && t >= SC15.tg + 1) { tHet = t; break }
    if (kieu === "14" && tCat == null && tAl != null && !al && st1 == null && st2 == null && t > tAl + 10) { tHet = t; break }
    if (kieu === "bom" && tCat == null && st2 == null && t >= 1.2) { tHet = t; break }
  }
  ev.sort((a, b) => a.t - b.t)
  return { ev, mau, tAl, tCat: tCat == null ? null : Math.round(tCat * 100) / 100, boiAi, kd, tHet, xMax }
}
/** Giá trị mẫu tại t (nội suy bậc thang theo mẫu 0,05 s) */
export function mauLuc(ds: Mau24[], t: number): Mau24 | null {
  if (!ds.length) return null
  const i = Math.max(0, Math.min(ds.length - 1, Math.round(t / 0.05)))
  return ds[i]
}
/** Ghi thời gian dài theo phút cho dễ đọc */
export const ghiTG = (t: number) => (t >= 120 ? `${fmt(t / 60, 1)} phút` : `${fmt(t, t < 10 ? 2 : 1)} s`)
