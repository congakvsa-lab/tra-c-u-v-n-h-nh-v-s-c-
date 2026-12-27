// Học rơ le 87G (GĐ14): dữ liệu và cách tính, chạy hoàn toàn trên trình duyệt.
// Mẫu bố cục và cách tính: docs/xem-thu-hoc-role-87g.html (đã thống nhất với người dùng 19/12/2026).

export type SoBV = { idmin: number; e1: number; e2: number; s2: number; s3: number; unr: number }
export type Ben = { inPrim: number; ct: number }
export type So21 = { z1: number; z2: number; t1: number; t2: number; g1: number; g2: number; k: number; zT1: number; zMF: number }
export type So40 = { zb: number; off: number; dk: number; t: number; xd: number; xdp: number; xq: number; td0: number; xt: number; xs: number }
export type TriSo = { g: SoBV; t: SoBV; ben15: Ben; ben220: Ben; nguon: string; kc?: So21; nguon21?: string; kt?: So40; nguon40?: string }
export type RL = "g" | "t"
export type DV = "pu" | "so" | "th"

export const NHAN_SO: [keyof SoBV, string][] = [
  ["idmin", "Ngưỡng cắt nhạy IdMin"], ["e1", "Hết đoạn 1 (Ibias)"], ["e2", "Hết đoạn 2 (Ibias)"],
  ["s2", "Độ dốc đoạn 2"], ["s3", "Độ dốc đoạn 3"], ["unr", "Cắt không hãm"],
]

export const fmt = (x: number, d = 2) => x.toLocaleString("vi-VN", { minimumFractionDigits: d, maximumFractionDigits: d })

/** Ngưỡng dòng so lệch tại dòng hãm ib (× In), đặc tính 3 đoạn REG670 */
export function opLimit(s: SoBV, ib: number) {
  if (ib <= s.e1) return s.idmin
  if (ib <= s.e2) return s.idmin + s.s2 * (ib - s.e1)
  return s.idmin + s.s2 * (s.e2 - s.e1) + s.s3 * (ib - s.e2)
}

export const T_RELAY = 30, T_UNR = 20 // ms, đo được trong biên bản thí nghiệm
export type KQ = { trip: boolean; kind: "unr" | "res" | "stab"; lim: number; id: number; ib: number; t: number }
export function judge(s: SoBV, id: number, ib: number): KQ {
  const lim = opLimit(s, ib)
  if (id >= s.unr) return { trip: true, kind: "unr", lim, id, ib, t: T_UNR }
  if (id > lim) return { trip: true, kind: "res", lim, id, ib, t: T_RELAY }
  return { trip: false, kind: "stab", lim, id, ib, t: 0 }
}
export type KQ3 = { g: Pick<KQ, "trip" | "t">; tr: Pick<KQ, "trip" | "t">; gt: Pick<KQ, "trip" | "t"> }

export type Fault = {
  id: string; ten: string; goiY: string; x: number; y: number
  n: [number, number]; t: [number, number]; neg: number
  dT: number; ibT: number; dGT: number; ibGT: number; why: string
}
/** n, t: véc tơ dòng phía trung tính / đầu cực (× In, hướng vào máy phát) [độ lớn, góc].
 *  dT, dGT: dòng so lệch 87T / 87GT thấy (× In). Số ước lượng để thấy nguyên lý (người dùng xác nhận 19/12/2026). */
export const FAULTS: Fault[] = [
  { id: "1", ten: "Ngắn mạch trong cuộn stato", goiY: "Trong vùng 87G và 87GT", x: 212, y: 484,
    n: [3.4, -80], t: [2.6, -85], neg: 0, dT: 0.04, ibT: 2.6, dGT: 5.9, ibGT: 3.4,
    why: "Dòng từ máy phát (phía trung tính) và dòng từ lưới (phía đầu cực) cùng chảy vào chỗ sự cố, nên hai véc tơ cùng chiều và cộng lại thành dòng so lệch lớn." },
  { id: "2", ten: "Ngắn mạch gần điểm trung tính", goiY: "Dòng sự cố nhỏ", x: 230, y: 503,
    n: [1.16, -8], t: [0.88, 172], neg: 10, dT: 0.02, ibT: 0.9, dGT: 0.30, ibGT: 1.16,
    why: "Sự cố gần trung tính chỉ chập ít vòng dây nên dòng sự cố nhỏ. Dòng tải vẫn chạy xuyên qua và gần như triệt tiêu nhau, chỉ phần sự cố còn lại làm dòng so lệch, khoảng 0,3 × In. Với trị số chỉnh định thật (hết đoạn 1 ở 0,5 × In), điểm này nằm sát đường đặc tính: phần so lệch có hãm có thể không cắt, lúc đó chức năng so lệch thứ tự nghịch nhạy (xem thẻ Thứ tự nghịch) là phần phát hiện sự cố." },
  { id: "3", ten: "Ngắn mạch thanh dẫn 15,75 kV", goiY: "Ngoài vùng 87G, trong 87T", x: 230, y: 276,
    n: [4.0, -85], t: [3.92, 95], neg: 180, dT: 6.8, ibT: 4.0, dGT: 6.8, ibGT: 4.0,
    why: "Máy phát chỉ cấp dòng xuyên qua mình ra điểm sự cố ở ngoài. Dòng vào phía trung tính bằng dòng ra phía đầu cực, hai véc tơ ngược chiều nên triệt tiêu nhau. Phần dư nhỏ là do sai số CT." },
  { id: "4", ten: "Sự cố bên trong MBA T1", goiY: "Ngoài vùng 87G, trong 87T", x: 204, y: 196,
    n: [3.5, -85], t: [3.44, 95], neg: 180, dT: 5.2, ibT: 3.5, dGT: 5.2, ibGT: 3.5,
    why: "Với 87G đây là sự cố ngoài vùng: dòng máy phát chảy xuyên qua về phía MBA. 87G không tác động, còn 87T và 87GT cắt." },
  { id: "5", ten: "Sự cố trên lưới 220 kV", goiY: "Ngoài mọi vùng so lệch", x: 150, y: -40,
    n: [2.2, -85], t: [2.17, 95], neg: 180, dT: 0.05, ibT: 2.2, dGT: 0.05, ibGT: 2.2,
    why: "Sự cố ở ngoài khối. Cả ba bảo vệ so lệch đều thấy dòng xuyên qua và không tác động. Sự cố này do bảo vệ đường dây hoặc thanh cái xử lý." },
]

/** Máy cắt bị cắt theo bảo vệ; thời gian mở sau lệnh cắt là minh họa (ms) */
export const CAT: Record<RL, string[]> = { g: ["901", "FCB"], t: ["271", "273", "901", "QFB1", "FCB"] }
export const TMO: Record<string, number> = { "901": 60, "271": 65, "273": 65, QFB1: 75, FCB: 80 }
export const TENMC: Record<string, string> = { "901": "MC 901", "271": "MC 271", "273": "MC 273", QFB1: "QFB1 (400 V)", FCB: "MC FCB" }

type V = { x: number; y: number }
const rad = (d: number) => (d * Math.PI) / 180
export const vec = (m: number, a: number): V => ({ x: m * Math.cos(rad(a)), y: m * Math.sin(rad(a)) })

export type TinhSC = { n: V; t: V; d: V; id: number; ib: number; g: KQ; tr: KQ; gt: KQ }
export function tinhSuCo(S: { g: SoBV; t: SoBV }, f: Fault, k: number): TinhSC {
  const n = vec(f.n[0] * k, f.n[1]), t = vec(f.t[0] * k, f.t[1])
  const d = { x: n.x + t.x, y: n.y + t.y }
  const id = Math.hypot(d.x, d.y), ib = Math.max(f.n[0], f.t[0]) * k
  return { n, t, d, id, ib, g: judge(S.g, id, ib), tr: judge(S.t, f.dT * k, f.ibT * k), gt: judge(S.t, f.dGT * k, f.ibGT * k) }
}

/** Danh sách bảo vệ trên thanh chọn. Thêm bảo vệ mới: thêm một mục (và phần tính riêng của nó). */
export const BV: { id: string; ten: string; ngan?: string; moTa: string; co: boolean }[] = [
  { id: "g", ten: "87G", moTa: "So lệch máy phát", co: true },
  { id: "t", ten: "87T / 87GT", ngan: "87T/GT", moTa: "So lệch MBA T1", co: true },
  // 64S (GĐ18): đã làm thật
  { id: "64S", ten: "64S", moTa: "Chạm đất stato", co: true },
  { id: "40", ten: "40", moTa: "Mất kích từ", co: true },
  // 21 (GĐ15): đang ở bước duyệt, chỉ hiện trong giao diện mẫu
  { id: "21", ten: "21", moTa: "Khoảng cách", co: true },
  // 78 (GĐ17): đang ở bước duyệt, chỉ hiện trong giao diện mẫu
  { id: "78", ten: "78", moTa: "Mất đồng bộ", co: true },
  // 32 (GĐ19): đã làm thật
  { id: "32", ten: "32", moTa: "Công suất ngược", co: true },
  // 46 (GĐ20): đã làm thật
  { id: "46", ten: "46", moTa: "Dòng thứ tự nghịch", co: true },
  // 59 (GĐ21): đang ở bước duyệt
  { id: "59", ten: "59", moTa: "Quá điện áp", co: true },
  { id: "27", ten: "27", moTa: "Kém điện áp", co: true }, // 27 (GĐ22)
  { id: "81", ten: "81", moTa: "Tần số (81H quá, 81L kém)", co: true }, // 81 (GĐ23)
  { id: "24", ten: "24G", moTa: "Quá kích từ (V/Hz)", co: true }, // 24G (GĐ24)
  { id: "64R", ten: "64R", moTa: "Chạm đất rotor", co: true }, // 64R (GĐ25)
  { id: "50", ten: "27/50", moTa: "Quá dòng kiểm tra áp (chết máy)", co: true }, // 27/50 (GĐ26)
  { id: "51GN", ten: "51GN", moTa: "So lệch ngang máy phát", co: true }, // 51GN (GĐ27)
]

export const LAMPS: { k: string; t: string; on: (k: KQ3) => boolean; amber?: boolean }[] = [
  { k: "87G", t: "U1 RJ1A 87G ACTION", on: (r) => r.g.trip },
  { k: "87T", t: "U1 RJ1A 87T ACTION", on: (r) => r.tr.trip },
  { k: "87GT", t: "U1 RJ1B 87GT ACTION", on: (r) => r.gt.trip },
  { k: "ET", t: "U1 ELECTRIC TRIP", on: (r) => r.g.trip || r.tr.trip || r.gt.trip },
  { k: "GCB", t: "GCB TRIP", on: (r) => r.g.trip || r.tr.trip || r.gt.trip },
  { k: "FCB", t: "FIELD CB TRIP", on: (r) => r.g.trip || r.tr.trip || r.gt.trip },
  { k: "SD", t: "SHUT DOWN", on: (r) => r.g.trip || r.tr.trip || r.gt.trip },
  { k: "86", t: "86 LOCKOUT", on: (r) => r.g.trip || r.tr.trip || r.gt.trip },
  { k: "220", t: "MC 271 / 273 TRIP", on: (r) => r.tr.trip || r.gt.trip, amber: true },
  { k: "QFB1", t: "QFB1 TRIP (400 V)", on: (r) => r.tr.trip || r.gt.trip, amber: true },
  { k: "50BF", t: "U1 RJ1A 50BF ACTION", on: () => false },
  { k: "DC", t: "U1 RJ1A A PROT. DEV DC FAILURE", on: () => false },
]

/** Đổi đơn vị dòng điện. ben: phía 15,75 kV ("15") hay 220 kV ("220"). Id, Ibias bằng ampe quy về phía 15,75 kV. */
export function donVi(dv: DV, ts: Pick<TriSo, "ben15" | "ben220">) {
  const base = { "15": ts.ben15, "220": ts.ben220 }
  const so = (x: number, ben: "15" | "220" = "15") => {
    if (dv === "pu") return fmt(x, 2)
    const p = x * base[ben].inPrim
    return dv === "so" ? fmt(p, 0) : fmt(p / base[ben].ct, 2)
  }
  const D = (x: number, ben: "15" | "220" = "15") => so(x, ben) + (dv === "pu" ? " × In" : " A")
  const ten = dv === "pu" ? "× In" : dv === "so" ? "A sơ cấp" : "A thứ cấp"
  /** Số cạnh biến dòng: luôn bằng ampe (sơ cấp khi sự cố, thứ cấp khi bơm) */
  const ampe = (x: number, ben: "15" | "220", thuCap: boolean) =>
    thuCap ? fmt((x * base[ben].inPrim) / base[ben].ct, 2) + " A" : fmt(x * base[ben].inPrim, 0) + " A"
  return { so, D, ten, ampe }
}
export type DonVi = ReturnType<typeof donVi>

/** Dòng qua từng CT khi sự cố (× In, số ước lượng để thấy nguyên lý) và chiều chảy trên sơ đồ (len = về phía lưới 220 kV).
 *  Sự cố 5 nằm trên đường dây phía MC 271: dòng máy phát đi ra qua MC 271, cộng thêm dòng hệ thống từ đường dây 272
 *  chảy vào qua MC 273 rồi cũng ra MC 271. Nên TI 271 = máy phát + hệ thống, TI 273 = hệ thống, ngược chiều nhau. */
export const HE_THONG_SC5 = 3.0
export function dongSuCo(f: Fault, k: number) {
  const n = f.n[0] * k, t = f.t[0] * k
  if (f.id === "1") { const h = t / 2; return { tt: { v: n, len: true }, dc87g: { v: t, len: false }, dc87t: { v: t, len: false }, h271: { v: h, len: false }, h273: { v: h, len: false } } }
  if (f.id === "5") { const ht = HE_THONG_SC5 * k; return { tt: { v: n, len: true }, dc87g: { v: t, len: true }, dc87t: { v: t, len: true }, h271: { v: t + ht, len: true }, h273: { v: ht, len: false } } }
  if (f.id === "3" || f.id === "4") { const h = (f.dT - f.t[0]) * k / 2; return { tt: { v: n, len: true }, dc87g: { v: t, len: true }, dc87t: { v: t, len: true }, h271: { v: h, len: false }, h273: { v: h, len: false } } }
  // Sự cố 2: dòng tải vẫn chạy xuyên qua ra lưới
  return { tt: { v: n, len: true }, dc87g: { v: t, len: true }, dc87t: { v: t, len: true }, h271: { v: t / 2, len: true }, h273: { v: t / 2, len: true } }
}
