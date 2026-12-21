// Bảo vệ chạm đất stato 64S (GĐ18, Đồng Nai 4, H1): 59N + 64N (REG670, STE1). Số liệu và cách tính, chạy trên trình duyệt.
// Trị số theo tài liệu tính toán và biên bản thí nghiệm người dùng gửi 21/12/2026.
import { type TriSo } from "./roLe87"

export type TriSo64 = {
  u59: number; t59: number // 59N: % điện áp pha (cuộn tam giác hở TU đầu cực), thời gian (s)
  uf: number; tf: number // 64N sóng cơ bản UNFund>: % điện áp pha ở trung tính, tUNFund (s)
  beta: number // 64N hài bậc 3: |U3N + U3T| ≥ Beta·|U3N|
  un3: number; ut3blk: number // UN3rdH< (%), UT3BlkLevel (%)
  t3: number // t3rdH (s)
  ubN: number // điện áp pha cơ sở phía trung tính quy về thứ cấp (V): 15800 / (15750/100) / √3
  ubTD: number // 59N: điện áp pha cơ sở cuộn tam giác hở (V): 63,5 / √3
  ubT3: number // 64N: điện áp pha cơ sở hài bậc 3 phía đầu cực (V): 15800 / (15750/190,5) / √3
  e3: number // giả định: tổng sức điện động hài bậc 3 lúc phát 170 MW (% điện áp pha)
  a: number // giả định: lúc bình thường hài bậc 3 chia hai đầu, phần ở trung tính chiếm a %
  nguon: string
}
export const MAC_DINH_64: TriSo64 = {
  u59: 10, t59: 2, uf: 5, tf: 0.5, beta: 1, un3: 2, ut3blk: 4, t3: 3,
  ubN: 57.918, ubTD: 36.66, ubT3: 110.35, e3: 10, a: 45,
  nguon: "Tài liệu tính toán bảo vệ chạm đất 100 % stato và biên bản thí nghiệm mục 2.14 (59N, 64N) tổ máy H1, REG670 STE1",
}
type TS64 = TriSo & { cd?: Partial<TriSo64>; nguon64?: string }
export function layS64(ts: TriSo): TriSo64 {
  const t = ts as TS64
  return { ...MAC_DINH_64, ...(t.cd ?? {}), nguon: t.nguon64 || MAC_DINH_64.nguon }
}

/** Đại lượng thấy được khi chạm đất pha A tại x (0–1, tính từ trung tính). Chạm đất trực tiếp (không điện trở sự cố).
 *  x = null: làm việc bình thường. Điện áp theo % điện áp pha và theo V thứ cấp. */
export function doLuong64(s: TriSo64, x: number | null) {
  const u0 = x == null ? 0 : x * 100 // điện áp thứ tự không (% pha): tỉ lệ với vị trí chạm đất
  // Hài bậc 3 phân bố đều dọc cuộn dây: chỗ nối đất (điểm sự cố, hoặc "điểm đất ảo" a lúc bình thường) có điện áp 0
  const xa = x == null ? s.a / 100 : x
  const u3n = xa * s.e3, u3t = (1 - xa) * s.e3 // % pha, U3N ∠0°, U3T ∠180°
  return {
    u0, u3n, u3t,
    vN: (u0 / 100) * s.ubN, // V thứ cấp TU trung tính (sóng cơ bản)
    vTD: (u0 / 100) * s.ubTD, // V thứ cấp cuộn tam giác hở (59N)
    v3n: (u3n / 100) * s.ubN, v3t: (u3t / 100) * s.ubT3,
  }
}

/** Ba chức năng xét trên các đại lượng (% điện áp pha). U3N ∠0°, U3T ∠(góc) */
export function xet64(s: TriSo64, d: { u0: number; u3n: number; u3t: number; gocT?: number }) {
  const g = ((d.gocT ?? 180) * Math.PI) / 180
  const tong = Math.hypot(d.u3n + d.u3t * Math.cos(g), d.u3t * Math.sin(g))
  const khoa = d.u3t < s.ut3blk // hài bậc 3 đầu cực quá nhỏ: khóa
  return {
    f: d.u0 >= s.uf, // 64N sóng cơ bản
    n59: d.u0 >= s.u59,
    h3: !khoa && tong >= s.beta * d.u3n,
    tong, khoa,
  }
}

/** Vùng phủ trên cuộn dây (% từ trung tính) */
export function vungPhu64(s: TriSo64) {
  return { f: [s.uf, 100] as const, n59: [s.u59, 100] as const, h3: [0, Math.round(100 / (2 + s.beta))] as const }
}

export const LAMPS64: { k: string; t: string; amber?: boolean }[] = [
  { k: "64N", t: "U1(2) RJ1B 64N ACTION" },
  { k: "ET", t: "U1(2) ELECTRIC TRIP" },
  { k: "59N", t: "59N ACTION (tên tạm)" },
  { k: "AL", t: "64S ALARM", amber: true },
  { k: "COI", t: "CÒI", amber: true },
]

/** Điểm thử trong biên bản (V thứ cấp) */
export const DIEM_BB64 = {
  n59: { u: 3.67, doU: "3,66 V", doT: "2,04 s" },
  f: { u: 2.9, doU: "2,9 V", doT: "0,54 s" },
  h3: { u3n: 1.159, u3t: 4.43, doU: "U3N 1,159 V ∠0°, U3T ≥ 4,43 V ∠180°" },
}

/** Các vị trí chạm đất mẫu (% từ trung tính) */
export const VI_TRI_MAU = [2, 8, 30, 50, 100]

/** Điểm chạm đất ngoài cuộn stato nhưng nối liền đầu cực (MC 901 đóng): tương đương 100 % */
export const DIEM_NGOAI64 = [
  { id: "3", ten: "Thanh dẫn 15,75 kV (điểm ③)", ngan: "3" },
  { id: "td", ten: "Nhánh TD91 phía 15,75 kV", ngan: "TD" },
] as const
export type DiemNgoai64 = (typeof DIEM_NGOAI64)[number]["id"]
