// Bảo vệ quá dòng kiểm tra áp 27/50 – "bảo vệ chết máy" (GĐ26, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thử người dùng gửi 26/12/2026.
// Logic: cắt khi dòng > I> VÀ rơ le đang "cho phép" đủ thời gian t. Rơ le dùng điện áp dây lớn nhất:
// áp xuống dưới U< (70 % UB) thì cho phép, lên trên U> (80 % UB) thì khóa; ở giữa giữ trạng thái trước.
import { fmt, type TriSo } from "./roLe87"

export type TriSo50 = {
  iPct: number // ngưỡng dòng I>, % IB (150 %)
  ib: number // dòng cơ bản IB (A sơ cấp)
  uMo: number // U<: dưới mức này thì cho phép bảo vệ làm việc (% UB)
  uKhoa: number // U>: trên mức này thì khóa (% UB)
  t: number // thời gian trễ (s)
  ub: number // điện áp định mức (V dây)
  nguon: string
}
export const MAC_DINH_50: TriSo50 = {
  iPct: 150, ib: 7332, uMo: 70, uKhoa: 80, t: 3, ub: 15750,
  nguon: "Phiếu chỉnh định và biên bản thử 27/50 (bảo vệ chết máy) tổ máy H1 (người dùng gửi 26/12/2026): I> 150 % IB (IB 7332 A, 1,0998 A thứ cấp); U< 70 % UB cho phép, U> 80 % UB khóa, dùng điện áp dây lớn nhất; 3 s; cắt MC 901, khởi tạo chống hỏng máy cắt đầu cực. Biên bản: khóa 50,3 V, mở 44,4 V (3 pha), một pha 87,1 / 76,9 V; I 1,1 A; 3,01–3,04 s",
}
export const CT50 = 10000 // TI trung tính 10000/1 A
export const TU50 = 15750 / 110 // TU9H1 (TU901) 15750/√3 / 110/√3

type TS50 = TriSo & { ts50?: Partial<Omit<TriSo50, "nguon">>; nguon50?: string }
/** Trị số 27/50 lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS50(ts: TriSo): TriSo50 {
  const t = ts as TS50
  return { ...MAC_DINH_50, ...(t.ts50 ?? {}), nguon: t.nguon50 || MAC_DINH_50.nguon }
}

/** Quy đổi: áp pha thứ cấp định mức, ngưỡng (V pha thứ cấp, V khi bơm một pha), dòng thứ cấp */
export function tinh50(s: TriSo50) {
  const uDm = s.ub / TU50 / Math.sqrt(3) // 63,509 V pha
  const r = (x: number, d = 2) => Math.round(x * 10 ** d) / 10 ** d
  return {
    uDm,
    vMo: r((uDm * s.uMo) / 100), vKhoa: r((uDm * s.uKhoa) / 100, 3),
    vMo1: r((110 * s.uMo) / 100), vKhoa1: r((110 * s.uKhoa) / 100), // bơm một pha: áp dây lớn nhất = áp pha đó
    aTrip: r((s.ib * s.iPct) / 100 / CT50, 4), aTripSo: (s.ib * s.iPct) / 100,
  }
}
export const vPha = (s: TriSo50, u: number) => (tinh50(s).uDm * u) / 100
export const aTh = (s: TriSo50, i: number) => (s.ib * i) / 100 / CT50

export const LAMPS50: { k: string; t: string; amber?: boolean }[] = [
  { k: "RJ", t: "U1(2) RJ1B 27/50 ACTION" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/* ---------- Tình huống ⑱: đóng nhầm MC 901 khi tổ máy đang dừng ----------
 * Máy đứng yên, chưa kích từ: lưới đẩy dòng qua T1 vào máy phát. Lúc đầu máy phát giống một điện kháng
 * bằng X2 (lý lịch máy 0,1091). Dòng = 1 / (X2 + XT + Xs); áp đầu cực = dòng × X2 (đơn vị tương đối, gốc 200 MVA).
 * Xs lưới 0,05 lấy như trang 40 (giả định). Dòng giữ không đổi trong lúc mô phỏng (thực tế giảm dần khi rotor tăng tốc). */
export const DN18 = {
  x2: 0.1091, xt: 0.13, xs: 0.05, r2: 0.02, tDong: 1,
  zb: (15.75 * 15.75) / 200, // tổng trở gốc sơ cấp (Ω)
  k: CT50 / TU50, // Ω thứ cấp = Ω sơ cấp × k
}
export function soLieu18() {
  const { x2, xt, xs, r2, zb, k } = DN18
  const i = 1 / (x2 + xt + xs) // tương đối
  return {
    iPct: i * 100, uPct: i * x2 * 100, kA: (i * 200) / (Math.sqrt(3) * 15.75),
    pMW: i * i * r2 * 200, // công suất hút vào (ước lượng, điện trở rotor tương đương r2 giả định)
    z40: x2 * zb * k, // Ω thứ cấp rơ le 40 thấy (−jX)
    z21: x2 * zb, // Ω sơ cấp rơ le 21 thấy
    x2b: ((0.1799 + 0.1985) / 2), // X2 tính theo (X''d + X''q) / 2
  }
}

/* ---------- Tình huống ⑲: hòa đồng bộ bình thường ----------
 * Tổ máy đủ tốc độ, kích từ lên từ 1 s tới 6 s (áp 0 → 100 %); 8 s đóng MC 901 hòa lưới; dòng tăng 0 → 100 % tới 14 s. */
export const HD19 = { tKt: 1, tAp: 6, tHoa: 8, tTai: 14, tHet: 16 }
const lerp = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)))
export const u19 = (t: number) => 100 * (1 - Math.cos(Math.PI * lerp(t, HD19.tKt, HD19.tAp))) / 2
export const i19 = (t: number) => 100 * lerp(t, HD19.tHoa, HD19.tTai)

/* ---------- Bộ chạy chung: lấy mẫu mỗi 5 ms, ghi sự kiện của 27/50 ---------- */
export type Cls50 = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
export type Ev50 = { t: number; src: string; ev: string; cls: Cls50; det: string; den?: string[]; mo?: string[] }
export type Mau50 = { t: number; u: number; i: number; cp: boolean }
export type KQ50 = { ev: Ev50[]; mau: Mau50[]; tCat: number | null; tHet: number; tMo: number | null }
const ms = (t: number) => Math.round(t * 1000)
const pc = (x: number) => fmt(x, 1) + " %"

/** u(t, tMo), i(t, tMo): áp dây lớn nhất và dòng (% định mức); tMo: lúc MC 901 mở (do 27/50 hoặc bảo vệ khác), null nếu chưa.
 *  tMoNgoai: lúc bảo vệ khác làm MC 901 mở (để 27/50 trở về). bom: hợp bộ tự ngừng bơm khi cắt. */
export function chay50(s: TriSo50, o: {
  u: (t: number, tMo: number | null) => number; i: (t: number, tMo: number | null) => number
  cp0: boolean; tHet: number; tMoNgoai?: number | null; bom?: boolean; tBatDau?: number; uTruoc?: number
}): KQ50 {
  const ev: Ev50[] = [], mau: Mau50[] = []
  const dt = 0.005
  let cp = o.cp0, tOn: number | null = null, tCat: number | null = null, tMo: number | null = o.tMoNgoai ?? null, tHet = o.tHet
  const vp = (u: number) => fmt(vPha(s, u), 2) + " V"
  const at = (i: number) => fmt(aTh(s, i), 3) + " A"
  const t0 = o.tBatDau ?? 0
  ev.push({ t: ms(t0), src: "27/50", ev: cp ? "CHO PHÉP" : "BỊ KHÓA", cls: cp ? "amber" : "grey",
    det: cp ? `Áp dây lớn nhất ${pc(o.uTruoc ?? o.u(t0, null))} dưới U< ${fmt(s.uMo, 0)} % UB: rơ le đang cho phép bảo vệ làm việc (chỉ còn chờ dòng lớn)`
      : `Áp dây lớn nhất ${pc(o.uTruoc ?? o.u(t0, null))} trên U> ${fmt(s.uKhoa, 0)} % UB: rơ le đang khóa, dòng lớn cũng không cắt` })
  for (let k = Math.round(t0 / dt); k * dt <= tHet + 1e-9; k++) {
    const t = k * dt
    const mo = tMo != null && t >= tMo - 1e-9 ? tMo : null
    const u = o.u(t, mo), i = o.i(t, mo)
    if (!cp && u < s.uMo) { cp = true; ev.push({ t: ms(t), src: "27/50", ev: "CHO PHÉP", cls: "amber", det: `Áp dây lớn nhất ${pc(u)} (${vp(u)} pha) xuống dưới U< ${fmt(s.uMo, 0)} % UB: rơ le cho phép bảo vệ làm việc` }) }
    else if (cp && u > s.uKhoa) { cp = false; ev.push({ t: ms(t), src: "27/50", ev: "BỊ KHÓA", cls: "grey", det: `Áp dây lớn nhất ${pc(u)} (${vp(u)} pha) lên trên U> ${fmt(s.uKhoa, 0)} % UB: rơ le khóa bảo vệ` }) }
    const dk = cp && i > s.iPct
    if (tOn == null && dk && tCat == null) {
      tOn = t
      ev.push({ t: ms(t), src: "27/50", ev: "KHỞI ĐỘNG", cls: "amber", det: `Dòng ${pc(i)} (${at(i)}) lớn hơn I> ${fmt(s.iPct, 0)} % IB và rơ le đang cho phép (áp ${pc(u)}): bắt đầu đếm t = ${fmt(s.t, 0)} s` })
    } else if (tOn != null && !dk) {
      const lyDo = o.bom && mo != null ? "Hết bơm: START và TRIP trở về" : mo != null ? (tCat != null ? "MC 901 đã mở, hết dòng: START và TRIP trở về" : "MC 901 đã mở (do bảo vệ khác cắt), hết dòng: 27/50 trở về trước khi hết thời gian trễ")
        : !cp ? `Áp lên trên U> ${fmt(s.uKhoa, 0)} % UB, rơ le khóa: 27/50 trở về` : `Dòng xuống dưới I> ${fmt(s.iPct, 0)} % IB: 27/50 trở về`
      ev.push({ t: ms(t), src: "27/50", ev: "TRỞ VỀ", cls: "green", det: lyDo })
      tOn = null
    }
    if (tOn != null && tCat == null && t - tOn >= s.t - 1e-9) {
      tCat = t
      ev.push({ t: ms(t), src: "27/50", ev: "CẮT", cls: "red", det: `Đủ ${fmt(s.t, 0)} s: phát lệnh cắt MC 901, khởi tạo bảo vệ chống hỏng máy cắt đầu cực (50BF), gửi tín hiệu về phòng điều khiển trung tâm`, den: ["RJ", "GCB", "COI"] })
      if (tMo == null) { tMo = t + 0.06; ev.push({ t: ms(tMo), src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở", mo: ["901"] }) }
      if (o.bom) ev.push({ t: ms(t) + 55, src: "Hợp bộ thí nghiệm", ev: "NGỪNG BƠM", cls: "blue", det: "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm áp và dòng" })
      tHet = Math.max(tHet, t + 1.5)
    }
    if (k % 4 === 0) mau.push({ t, u, i, cp })
  }
  ev.sort((a, b) => a.t - b.t)
  return { ev, mau, tCat, tHet, tMo }
}
/** Lấy mẫu gần nhất ở thời điểm t */
export function mauLuc50(kq: KQ50, t: number): Mau50 {
  const a = kq.mau
  if (!a.length) return { t, u: 100, i: 0, cp: false }
  const k = Math.max(0, Math.min(a.length - 1, Math.round((t - a[0].t) / 0.02)))
  return a[k]
}
