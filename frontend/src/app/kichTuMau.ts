// Số liệu giả cho bản xem thử trang Hệ thống kích từ (GĐ30). Đặc tính không tải lấy từ biên bản thí nghiệm hở mạch H1 3/2012.

/** đặc tính không tải (khi tăng kích từ): u = điện áp đầu cực %, a = dòng kích từ A; điểm 0 A là điện áp dư 0,6 % */
export const DAC_TINH = [
  { u: 0.6, a: 0 }, { u: 10, a: 68 }, { u: 20, a: 137 }, { u: 30, a: 202 }, { u: 40, a: 270 }, { u: 50, a: 340 },
  { u: 60, a: 411 }, { u: 70, a: 492 }, { u: 80, a: 566 }, { u: 90, a: 659 }, { u: 100, a: 785 }, { u: 105, a: 865 },
  { u: 110, a: 942 }, { u: 120, a: 1186 }, { u: 125, a: 1389 },
]

/** dòng kích từ cần để có điện áp u % (nội suy đặc tính) */
export function dongTheoAp(u: number) {
  for (let i = 1; i < DAC_TINH.length; i++) {
    const p = DAC_TINH[i - 1], q = DAC_TINH[i]
    if (u <= q.u) return p.a + ((u - p.u) / (q.u - p.u)) * (q.a - p.a)
  }
  return DAC_TINH[DAC_TINH.length - 1].a
}

const R_KT = 0.18 // Ω, cuộn kích từ (thí nghiệm ngắn mạch 124 V / 687 A)
const L_KT = 6 * R_KT // H, từ hằng số thời gian giả định 6 s
const T_EXC = 28.7 // s, tốc độ qua 95 %

/** trạng thái lúc chụp (41 s sau lệnh NO LOAD, đã lên không tải) */
export const TRANG_THAI = {
  t: 41,
  tocDo: 100, canhHuong: 11.8,
  u: 100, ie: 785, ue: Math.round(785 * R_KT), ig: 0, p: 0, q: 0, f: 50, diemDat: 100,
  excOn: true, fcb: true, q13: false, dangMoiTu: false, mc901: false,
  den: {
    standstill: false, startReady: false, noVolt: false, noLoad: true, gen: false,
    pss: false, auto: true, manual: false, cosPhi: false, mvar: false,
    local: false, amTrf: true, maxSp: false, minSp: false, ch1: true, ch2: false,
  },
}

/** các điểm đồ thị theo thời gian từ 0 tới tNow (bước 0,25 s) */
export function duongThoiGian(tNow: number) {
  const ds: { t: number; toc: number; u: number; ie: number; ue: number }[] = []
  let ieTruoc = 0
  for (let t = 0; t <= tNow + 1e-9; t += 0.25) {
    const s = Math.min(1, t / 33)
    const toc = 100 * (3 * s * s - 2 * s * s * s)
    let u = 0.6 * (toc / 100)
    if (t >= T_EXC && t < T_EXC + 1.5) u = 0.6 + ((t - T_EXC) / 1.5) * 29.4
    else if (t >= T_EXC + 1.5 && t < T_EXC + 5) { const k = (t - T_EXC - 1.5) / 3.5; u = 30 + 70 * (1 - (1 - k) ** 2) }
    else if (t >= T_EXC + 5) u = 100
    const ie = t >= T_EXC ? dongTheoAp(u) : 0
    const dang_moi = t >= T_EXC && t < T_EXC + 1.5
    const ue = t < T_EXC ? 0 : dang_moi ? 60 : Math.max(0, R_KT * ie + L_KT * (ie - ieTruoc) / 0.25)
    ieTruoc = ie
    ds.push({ t, toc, u, ie, ue: Math.min(ue, 480) })
  }
  return ds
}

export const NHAT_KY: { gio: string; noi: "Trung tâm" | "Tủ" | "Tự động"; nd: string; loi?: boolean }[] = [
  { gio: "00:00", noi: "Trung tâm", nd: "Lệnh NO LOAD – khởi động tổ máy H1 tới không tải" },
  { gio: "00:01", noi: "Tự động", nd: "Cánh hướng mở 25 %" },
  { gio: "00:14", noi: "Tự động", nd: "Cánh hướng về độ mở không tải 11,8 %" },
  { gio: "00:28", noi: "Tự động", nd: "Tốc độ đạt 95 % – tủ kích từ tự đóng FCB" },
  { gio: "00:28", noi: "Tự động", nd: "EXC ON – bắt đầu mồi từ (nguồn ắc quy qua Q13)" },
  { gio: "00:30", noi: "Tự động", nd: "Điện áp đầu cực đạt 30 % – ngắt mồi từ, tự nuôi từ TE1" },
  { gio: "00:30", noi: "Tự động", nd: "Khởi động mềm: điểm đặt lên 100 %" },
  { gio: "00:33", noi: "Tự động", nd: "Điện áp đầu cực 15,75 kV – NO LOAD" },
  { gio: "00:33", noi: "Tự động", nd: "Tốc độ 100 %" },
  { gio: "00:38", noi: "Tủ", nd: "RAISE – không đúng quyền điều khiển (đang ở REMOTE)", loi: true },
]
