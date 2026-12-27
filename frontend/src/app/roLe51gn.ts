// Bảo vệ so lệch ngang máy phát 51GN (GĐ27, Đồng Nai 4, H1): số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo phiếu chỉnh định và biên bản thử người dùng gửi 27/12/2026.
// Cuộn stato mỗi pha 3 nhánh song song (bản vẽ DEC-DFEM-DN4-G007: 24 cực, 324 rãnh, a = 3, dây quấn hai lớp,
// thanh dẫn 1 vòng/bối → 36 vòng mỗi nhánh). Nhánh k của ba pha nối thành điểm trung tính Nk; ba điểm nối chung
// ở thanh dẫn phía dưới. 51GN lấy dòng qua TI 21TA0 (1000/1 A) đặt trên đường nối từ N3.
import { fmt, type TriSo } from "./roLe87"

export type TriSo51 = {
  a: number // ngưỡng cắt I> (A sơ cấp) – 2500 A
  ct: number // tỷ số TI 21TA0 (A sơ cấp / 1 A) – 1000
  t: number // thời gian cài đặt (s) – 0
  tThuc: number // thời gian tác động thực đo (s) – 0,04
  nguon: string
}
export const MAC_DINH_51: TriSo51 = {
  a: 2500, ct: 1000, t: 0, tThuc: 0.04,
  nguon: "Phiếu chỉnh định và biên bản thử 51GN (so lệch ngang máy phát) tổ máy H1 (người dùng gửi 27/12/2026): I > 2500 A (2,5 A thứ cấp), TI 21TA0 G TRANSVERSE 1000/1 A 5P20, thời gian cài 0 s; cắt GCB (MC 901), FCB, dừng máy, tín hiệu. Biên bản: đo lường bơm 1 A hiển thị 999,5 A; tác động 2,5 A, 0,04 s",
}
type TS51 = TriSo & { ts51gn?: Partial<Omit<TriSo51, "nguon">>; nguon51gn?: string }
/** Trị số 51GN lấy từ máy chủ (Biên soạn → Rơ le); chưa có thì dùng số mặc định */
export function layS51(ts: TriSo): TriSo51 {
  const t = ts as TS51
  return { ...MAC_DINH_51, ...(t.ts51gn ?? {}), nguon: t.nguon51gn || MAC_DINH_51.nguon }
}
export const aTh51 = (s: TriSo51, a: number) => a / s.ct
/** Thời gian cắt dùng trong mô phỏng: lấy số thực đo nếu lớn hơn số cài */
export const tCat51 = (s: TriSo51) => Math.max(s.t, s.tThuc)

/* ---------- Mô hình (ước lượng) ----------
 * Áp pha 15750/√3 = 9 093 V chia cho 36 vòng: khoảng 253 V mỗi vòng. Chập n vòng ở một nhánh làm nhánh đó
 * yếu đi n × 253 V, đẩy dòng chạy vòng giữa các nhánh qua thanh dẫn trung tính.
 * Hệ số K (A qua TI mỗi vòng bị chập, khi TI thấy toàn bộ dòng) chọn để ngưỡng 2 500 A ứng với 5 vòng
 * (người dùng chọn 27/12/2026); nhánh nối N1, N2 thì dòng chia đôi về hai điểm còn lại nên 21TA0 chỉ thấy
 * một nửa → cần 10 vòng. Vì vậy trang ghi "khoảng 5–10 vòng". */
export const VONG = 36
export const U_VONG = 15750 / Math.sqrt(3) / VONG // V mỗi vòng
export const K_VONG = 520 // A qua 21TA0 mỗi vòng bị chập (TI thấy toàn bộ dòng), ước lượng
export const I_LECH = 50 // dòng lệch lúc bình thường (A sơ cấp), giả định
export const NHANH_TI = 3 // nhánh nối điểm trung tính có 21TA0
export const heSoNhanh = (nhanh: number) => (nhanh === NHANH_TI ? 1 : 0.5)
/** Dòng qua 21TA0 (A sơ cấp) khi chập n vòng ở nhánh "nhanh" của pha A */
export const iChap = (n: number, nhanh: number) => I_LECH + K_VONG * n * heSoNhanh(nhanh)
/** Số vòng nhỏ nhất làm 51GN cắt, theo nhánh */
export function vongCat(s: TriSo51, nhanh: number) {
  for (let n = 1; n <= VONG; n++) if (iChap(n, nhanh) >= s.a) return n
  return null
}
/* Tình huống 20: hỏng cách điện giữa thanh trên (nhánh 1, vòng thứ 30 tính từ trung tính) và thanh dưới
 * (nhánh 3, vòng thứ 18) cùng rãnh, cùng pha A: hai điểm lệch nhau 12 vòng. */
export const TH20 = { nTren: 1, vTren: 30, nDuoi: 3, vDuoi: 18 }
export const iTh20 = () => I_LECH + K_VONG * Math.abs(TH20.vTren - TH20.vDuoi)
/** Ngắn mạch ngoài: các nhánh không hoàn toàn cân bằng nên dòng lệch tăng theo dòng máy phát (giả định 0,8 %) */
export const iNgoai = (iMf: number) => I_LECH + 0.008 * iMf

export const LAMPS51: { k: string; t: string; amber?: boolean }[] = [
  { k: "RJ", t: "U1(2) RJ1B 51GN ACTION" },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "GCB", t: "GCB TRIP" },
  { k: "FCB", t: "FCB TRIP" },
  { k: "COI", t: "CÒI", amber: true },
]

/* ---------- Bộ chạy: lấy mẫu mỗi 5 ms, ghi sự kiện của 51GN ---------- */
export type Cls51 = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
export type Ev51 = { t: number; src: string; ev: string; cls: Cls51; det: string; den?: string[]; mo?: string[] }
export type Mau51 = { t: number; i: number }
export type KQ51 = { ev: Ev51[]; mau: Mau51[]; tCat: number | null; tHet: number; tMo: number | null }
const ms = (t: number) => Math.round(t * 1000)
/** Số nguyên có khoảng trắng ngăn hàng nghìn (tránh nhầm "1.350 A" với "1,350 A") */
export const fA = (x: number) => fmt(x, 0).replace(/\./g, "\u202F")

/** i(t, tMo): dòng qua 21TA0 (A sơ cấp); tMo: lúc MC 901 mở (do 51GN hoặc bảo vệ khác), null nếu chưa.
 *  tMoNgoai: lúc bảo vệ khác làm MC 901 mở. bom: hợp bộ tự ngừng bơm khi cắt. */
export function chay51(s: TriSo51, o: { i: (t: number, tMo: number | null) => number; tHet: number; tMoNgoai?: number | null; bom?: boolean }): KQ51 {
  const ev: Ev51[] = [], mau: Mau51[] = []
  const dt = 0.005, tc = tCat51(s)
  let tOn: number | null = null, tCat: number | null = null, tMo: number | null = o.tMoNgoai ?? null, tHet = o.tHet
  const at = (i: number) => `${fA(i)} A (${fmt(aTh51(s, i), 3)} A thứ cấp)`
  for (let k = 0; k * dt <= tHet + 1e-9; k++) {
    const t = k * dt
    const mo = tMo != null && t >= tMo - 1e-9 ? tMo : null
    const i = o.i(t, mo)
    const dk = i >= s.a
    if (tOn == null && dk && tCat == null) {
      tOn = t
      ev.push({ t: ms(t), src: "51GN", ev: "KHỞI ĐỘNG", cls: "amber", det: `Dòng qua 21TA0 ${at(i)} vượt ngưỡng ${fA(s.a)} A` })
    } else if (tOn != null && !dk) {
      ev.push({ t: ms(t), src: "51GN", ev: "TRỞ VỀ", cls: "green", det: o.bom && mo != null ? "Hết bơm: START và TRIP trở về" : tCat != null ? "Tổ máy đã tách và mất kích từ, dòng chạy vòng giảm dưới ngưỡng: START và TRIP trở về" : "Dòng xuống dưới ngưỡng: 51GN trở về" })
      tOn = null
    }
    if (tOn != null && tCat == null && t - tOn >= tc - 1e-9) {
      tCat = t
      ev.push({ t: ms(t), src: "51GN", ev: "CẮT", cls: "red", det: `Tác động sau ${fmt(tc * 1000, 0)} ms (cài ${fmt(s.t, 0)} s, thực đo ${fmt(s.tThuc, 2)} s): cắt MC 901, MC FCB, dừng máy, gửi tín hiệu`, den: ["RJ", "ET", "GCB", "FCB", "COI"] })
      if (tMo == null) {
        tMo = t + 0.06
        ev.push({ t: ms(tMo), src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở", mo: ["901"] })
        ev.push({ t: ms(t + 0.08), src: "MC FCB", ev: "MỞ", cls: "green", det: "Máy cắt kích từ đã mở, kích từ giảm dần", mo: ["FCB"] })
        if (!o.bom) ev.push({ t: ms(t + 0.1), src: "Tổ máy", ev: "SHUT DOWN", cls: "red", det: "Lệnh dừng máy (shutdown): đóng cánh hướng, dừng tổ máy" })
      }
      if (o.bom) ev.push({ t: ms(t) + 55, src: "Hợp bộ thí nghiệm", ev: "NGỪNG BƠM", cls: "blue", det: "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng" })
      tHet = Math.max(tHet, t + 1.5)
    }
    if (k % 4 === 0) mau.push({ t, i })
  }
  ev.sort((a, b) => a.t - b.t)
  return { ev, mau, tCat, tHet, tMo }
}
/** Lấy mẫu gần nhất ở thời điểm t */
export function mauLuc51(kq: KQ51, t: number): Mau51 {
  const a = kq.mau
  if (!a.length) return { t, i: I_LECH }
  const k = Math.max(0, Math.min(a.length - 1, Math.round((t - a[0].t) / 0.02)))
  return a[k]
}
