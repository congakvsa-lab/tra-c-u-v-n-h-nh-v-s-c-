// GĐ30 – Bộ tính mô phỏng hệ thống kích từ UNITROL 5000, đợt 1 (lên máy đến không tải), Đồng Nai 4.
// Mô hình:
// - Tuabin: tốc độ chạy theo đường cong S hết tLenToc giây; cánh hướng mở 25 % rồi về 11,8 % (theo ảnh khởi động).
// - Cuộn kích từ: uf = R·If + L·dIf/dt, L = T'd0·R (chưa bão hòa). Điện áp đầu cực = đặc tính không tải(If) × tốc độ.
// - Mồi từ: nguồn ắc quy qua Q13 đẩy dòng lên tới khi áp đạt ngưỡng (30 %), sau đó cầu chỉnh lưu tự nuôi từ đầu cực
//   (áp trần tỉ lệ điện áp đầu cực), khởi động mềm đưa điểm đặt lên dần.
// - AVR (AUTO) giữ điện áp, MANUAL giữ dòng kích từ; kênh không dùng luôn bám theo nên chuyển không giật.
// - Dập từ khi dừng bình thường: cầu đảo chiều (áp âm) kéo dòng về 0, FCB vẫn đóng. FCB chỉ mở khi sự cố (lỗi 28)
//   hoặc khi người học tự cắt; cắt FCB lúc còn dòng thì dòng xả qua F02 / R02.

export type TriSoKT = {
  dacTinh: [number, number][]
  uDm: number; rKt: number; td0: number
  moiTuNguong: number; moiTuToiDa: number; khoiDongMem: number
  spMin: number; spMax: number; buoc: number; docGiu: number; uDu: number; tLenToc: number
  nguon: string
}

export const MAC_DINH_KT: TriSoKT = {
  dacTinh: [[0, 0], [10, 68], [20, 137], [30, 202], [40, 270], [50, 340], [60, 411], [70, 492],
    [80, 566], [90, 659], [100, 785], [105, 865], [110, 942], [120, 1186], [125, 1389]],
  uDm: 15.75, rKt: 0.18, td0: 6, moiTuNguong: 30, moiTuToiDa: 10, khoiDongMem: 8,
  spMin: 90, spMax: 105, buoc: 1, docGiu: 60, uDu: 0.6, tLenToc: 33, nguon: "",
}

const TRAN = 688 // V, áp trần cầu chỉnh lưu khi điện áp đầu cực định mức
const U_MOI_TU = 160 // V, áp mồi từ từ ắc quy (qua R01/R03) đặt vào cuộn kích từ
const TC_AVR = 0.3 // s, độ nhanh bộ điều chỉnh khi chưa chạm trần

export type Noi = "Trung tâm" | "Tủ" | "Tự động"
export type Dong = { t: number; noi: Noi; nd: string; loi?: boolean }
export type Mau = { t: number; toc: number; u: number; ie: number; ue: number }
export type TinhHuong = "bt" | "mt"

export type TrangThaiKT = {
  t: number
  tinhHuong: TinhHuong
  // tuabin
  lenh: "dung" | "noVolt" | "noLoad"
  pha: number // 0..1, tiến trình lên tốc độ
  toc: number; canh: number
  // kích từ
  local: boolean; auto: boolean; kenh: 1 | 2
  fcb: boolean; q13: boolean
  excOn: boolean; dangMoiTu: boolean; tMoiTu: number; dapTu: boolean; tDap: number
  xaF02: boolean // FCB mở khi còn dòng: dòng xả qua F02 / R02
  mem: number // %, điểm đặt khởi động mềm đang chạy lên
  diemDat: number // %, điểm đặt điện áp (AUTO)
  diemDatDong: number // A, điểm đặt dòng kích từ (MANUAL)
  ie: number; ue: number; u: number
  loi: number | null // mã lỗi đang có (28)
  choTuDong: boolean // REMOTE NO LOAD: chờ tốc độ 95 % để tủ tự đóng FCB và EXC ON
  giuPhim: 0 | 1 | -1 // đang giữ RAISE (1) / LOWER (-1)
  nhatKy: Dong[]
  mau: Mau[]
}

// ---------- đặc tính không tải ----------
/** điện áp % theo dòng kích từ A (ở tốc độ định mức, chưa tính điện áp dư) */
export function apTheoDong(ts: TriSoKT, a: number) {
  const d = ts.dacTinh
  if (a <= 0) return 0
  for (let i = 1; i < d.length; i++) {
    const [u0, a0] = d[i - 1], [u1, a1] = d[i]
    if (a <= a1) return u0 + ((a - a0) / (a1 - a0)) * (u1 - u0)
  }
  const [u0, a0] = d[d.length - 2], [u1, a1] = d[d.length - 1]
  return u1 + ((a - a1) / (a1 - a0)) * (u1 - u0)
}
/** dòng kích từ A cần để có điện áp u % */
export function dongTheoAp(ts: TriSoKT, u: number) {
  const d = ts.dacTinh
  if (u <= 0) return 0
  for (let i = 1; i < d.length; i++) {
    const [u0, a0] = d[i - 1], [u1, a1] = d[i]
    if (u <= u1) return a0 + ((u - u0) / (u1 - u0)) * (a1 - a0)
  }
  const [u0, a0] = d[d.length - 2], [u1, a1] = d[d.length - 1]
  return a1 + ((u - u1) / (u1 - u0)) * (a1 - a0)
}
export const dongKhongTai = (ts: TriSoKT) => dongTheoAp(ts, 100)
const gioiHanDong = (ts: TriSoKT): [number, number] => [dongTheoAp(ts, ts.spMin), dongTheoAp(ts, ts.spMax)]

const gio = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`
export const dinhGio = gio
const so = (x: number, n = 0) => x.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n })

export function khoiTao(ts: TriSoKT, tinhHuong: TinhHuong = "bt"): TrangThaiKT {
  return {
    t: 0, tinhHuong,
    lenh: "dung", pha: 0, toc: 0, canh: 0,
    local: false, auto: true, kenh: 1,
    fcb: false, q13: tinhHuong === "bt",
    excOn: false, dangMoiTu: false, tMoiTu: 0, dapTu: false, tDap: 0, xaF02: false,
    mem: 0, diemDat: 100, diemDatDong: dongKhongTai(ts),
    ie: 0, ue: 0, u: 0,
    loi: null, choTuDong: false, giuPhim: 0,
    nhatKy: [{ t: 0, noi: "Tự động", nd: tinhHuong === "mt" ? "Tình huống Mồi từ thất bại: nguồn mồi từ Q13 đang mở" : "Tổ máy H1 đứng yên, tủ kích từ ở REMOTE, AUTO, kênh 1" }],
    mau: [{ t: 0, toc: 0, u: 0, ie: 0, ue: 0 }],
  }
}

const ghi = (s: TrangThaiKT, noi: Noi, nd: string, loi = false) => { s.nhatKy = [...s.nhatKy, { t: s.t, noi, nd, ...(loi ? { loi } : {}) }] }

// ---------- đèn ----------
export function den(s: TrangThaiKT, ts: TriSoKT) {
  const daCoAp = s.excOn && !s.dangMoiTu && !s.dapTu
  const [iMin, iMax] = gioiHanDong(ts)
  return {
    standstill: s.toc < 1 && s.lenh === "dung",
    startReady: s.toc < 1 && s.lenh === "dung" && s.loi == null && !s.excOn,
    noVolt: s.toc >= 95 && !s.excOn && s.lenh !== "dung",
    noLoad: daCoAp && s.toc >= 95 && s.u >= 95,
    gen: false,
    auto: s.auto, manual: !s.auto, local: s.local,
    amTrf: s.excOn && !s.dangMoiTu,
    maxSp: s.excOn && (s.auto ? s.diemDat >= ts.spMax - 1e-6 : s.diemDatDong >= iMax - 1e-6),
    minSp: s.excOn && (s.auto ? s.diemDat <= ts.spMin + 1e-6 : s.diemDatDong <= iMin + 1e-6),
    ch1: s.kenh === 1, ch2: s.kenh === 2,
  }
}

// ---------- thao tác ----------
export type ThaoTac =
  | { loai: "noLoad" } | { loai: "noVolt" } | { loai: "standstill" } | { loai: "alarmReset" } | { loai: "gen" }
  | { loai: "avrAuto" } | { loai: "khoa"; ten: string }
  | { loai: "tangGiam"; huong: 1 | -1; noi: "Trung tâm" | "Tủ" }
  | { loai: "giu"; huong: 1 | -1 | 0 }
  | { loai: "fcb" } | { loai: "q13" }
  | { loai: "excOn" } | { loai: "excOff" } | { loai: "che"; auto: boolean }
  | { loai: "kenh"; phim: "EXC.CH.SELECT" | "EXC.CH.OFF" | "CHANNEL ON" | "OTH.CH.ON" }
  | { loai: "quyen"; local: boolean } | { loai: "cosCont"; on: boolean } | { loai: "release" }
  | { loai: "reset"; giu: boolean }

const sai = (s: TrangThaiKT, noi: Noi, ten: string) =>
  ghi(s, noi, `${ten} – không đúng quyền điều khiển (đang ở ${s.local ? "LOCAL" : "REMOTE"})`, true)

/** các điều kiện cho EXC ON còn thiếu */
function thieuDieuKien(s: TrangThaiKT) {
  const thieu: string[] = []
  if (s.loi != null) thieu.push("còn lỗi chưa xóa")
  if (s.toc < 95) thieu.push("Tốc độ chưa đạt 95 %")
  if (!s.fcb) thieu.push("FCB chưa đóng")
  return thieu
}

function batDauMoiTu(s: TrangThaiKT, noi: Noi) {
  s.excOn = true; s.dangMoiTu = true; s.tMoiTu = 0; s.mem = 0; s.dapTu = false; s.xaF02 = false
  ghi(s, noi, s.q13 ? "EXC ON – bắt đầu mồi từ (nguồn ắc quy qua Q13)" : "EXC ON – bắt đầu mồi từ (Q13 đang mở, không có nguồn mồi từ)")
}

function dapTu(s: TrangThaiKT, noi: Noi, ly_do: string) {
  if (!s.excOn) return
  s.dangMoiTu = false; s.dapTu = true; s.tDap = 0
  ghi(s, noi, `${ly_do} – cầu chỉnh lưu đảo chiều, dập từ`)
}

export function thaoTac(s0: TrangThaiKT, tt: ThaoTac, ts: TriSoKT): TrangThaiKT {
  const s: TrangThaiKT = { ...s0 }
  const TT = "Trung tâm" as const, TU = "Tủ" as const
  switch (tt.loai) {
    case "noLoad": {
      ghi(s, TT, "Lệnh NO LOAD – khởi động tổ máy H1 tới không tải")
      s.lenh = "noLoad"
      if (s.local) ghi(s, "Tự động", "Tủ kích từ đang ở LOCAL – kích từ chờ thao tác tại tủ")
      else if (s.excOn && !s.dapTu) ghi(s, "Tự động", "Kích từ đang bật")
      else s.choTuDong = true
      break
    }
    case "noVolt": {
      ghi(s, TT, "Lệnh NO VOLT – tuabin giữ tốc độ định mức, không kích từ")
      s.lenh = "noVolt"; s.choTuDong = false
      dapTu(s, "Tự động", "NO VOLT")
      break
    }
    case "standstill": {
      ghi(s, TT, "Lệnh Standstill – dừng tổ máy")
      s.lenh = "dung"; s.choTuDong = false
      dapTu(s, "Tự động", "Standstill")
      break
    }
    case "gen": ghi(s, TT, "GEN – hòa lưới dùng ở đợt 2, chưa làm được"); break
    case "khoa": ghi(s, TT, `${tt.ten} – dùng ở các đợt sau, chưa làm được`); break
    case "alarmReset": {
      if (s.local) { sai(s, TT, "Alarm reset"); break }
      if (s.loi == null) { ghi(s, TT, "Alarm reset – không có lỗi"); break }
      ghi(s, TT, `Alarm reset – đã xóa lỗi ${s.loi}`); s.loi = null
      break
    }
    case "avrAuto": {
      if (s.local) { sai(s, TT, "AVR auto"); break }
      s.auto = !s.auto
      ghi(s, TT, s.auto ? "AVR auto – chuyển sang tự động (giữ điện áp)" : "AVR auto – chuyển sang bằng tay (giữ dòng kích từ)")
      break
    }
    case "che": {
      if (!s.local) { sai(s, TU, tt.auto ? "AUTO" : "MANUAL"); break }
      if (s.auto === tt.auto) { ghi(s, TU, `${tt.auto ? "AUTO" : "MANUAL"} – đang ở chế độ này`); break }
      s.auto = tt.auto
      ghi(s, TU, tt.auto ? "AUTO – chuyển sang tự động (giữ điện áp), không giật" : "MANUAL – chuyển sang bằng tay (giữ dòng kích từ), không giật")
      break
    }
    case "tangGiam": {
      const ten = tt.noi === "Tủ" ? (tt.huong > 0 ? "RAISE" : "LOWER") : (tt.huong > 0 ? "▲" : "▼")
      if (tt.noi === "Tủ" ? !s.local : s.local) { sai(s, tt.noi, ten); break }
      if (!s.excOn || s.dangMoiTu || s.dapTu) { ghi(s, tt.noi, `${ten} – chưa có kích từ, không đổi điểm đặt`); break }
      if (s.auto) {
        const moi = Math.min(ts.spMax, Math.max(ts.spMin, s.diemDat + tt.huong * ts.buoc))
        if (moi === s.diemDat) ghi(s, tt.noi, `${ten} – điểm đặt đã ở giới hạn ${so(s.diemDat, 0)} %`)
        else { s.diemDat = moi; ghi(s, tt.noi, `${ten} – điểm đặt điện áp ${so(moi, 1)} %`) }
      } else {
        const [iMin, iMax] = gioiHanDong(ts)
        const moi = Math.min(iMax, Math.max(iMin, s.diemDatDong + tt.huong * (ts.buoc / 100) * dongKhongTai(ts)))
        if (Math.abs(moi - s.diemDatDong) < 1e-9) ghi(s, tt.noi, `${ten} – điểm đặt dòng đã ở giới hạn`)
        else { s.diemDatDong = moi; ghi(s, tt.noi, `${ten} – điểm đặt dòng kích từ ${so(moi, 1)} A`) }
      }
      break
    }
    case "giu": {
      if (tt.huong !== 0 && (!s.local || !s.excOn || s.dangMoiTu || s.dapTu)) break
      s.giuPhim = tt.huong
      break
    }
    case "fcb": {
      if (s.fcb) {
        s.fcb = false
        if (s.excOn || s.ie > 1) {
          s.excOn = false; s.dangMoiTu = false; s.dapTu = false; s.xaF02 = true
          ghi(s, s.local ? TU : TT, "Cắt FCB khi đang có dòng kích từ – dòng xả qua F02 / R02, mất kích từ", true)
        } else ghi(s, s.local ? TU : TT, "Cắt FCB")
      } else {
        s.fcb = true
        ghi(s, s.local ? TU : TT, "Đóng FCB")
      }
      break
    }
    case "q13": {
      s.q13 = !s.q13
      ghi(s, s.local ? TU : TT, s.q13 ? "Đóng Q13 – có nguồn mồi từ (ắc quy)" : "Mở Q13 – mất nguồn mồi từ")
      break
    }
    case "excOn": {
      if (!s.local) { sai(s, TU, "EXC.ON"); break }
      if (s.excOn && !s.dapTu) { ghi(s, TU, "EXC.ON – kích từ đang bật"); break }
      const thieu = thieuDieuKien(s)
      if (thieu.length) { ghi(s, TU, `EXC.ON không thực hiện: ${thieu.join("; ")}`, true); break }
      batDauMoiTu(s, TU)
      break
    }
    case "excOff": {
      if (!s.local) { sai(s, TU, "EXC.OFF"); break }
      if (!s.excOn) { ghi(s, TU, "EXC.OFF – kích từ đang tắt"); break }
      dapTu(s, TU, "EXC.OFF")
      break
    }
    case "kenh": {
      if (!s.local) { sai(s, TU, tt.phim); break }
      if (tt.phim === "OTH.CH.ON") { s.kenh = s.kenh === 1 ? 2 : 1; ghi(s, TU, `OTH.CH.ON – chuyển sang kênh ${s.kenh}, không giật (kênh dự phòng luôn bám theo)`) }
      else if (tt.phim === "EXC.CH.OFF") ghi(s, TU, s.excOn ? `EXC.CH.OFF – không tắt được kênh ${s.kenh} khi đang kích từ` : `EXC.CH.OFF – kênh ${s.kenh} tắt, bấm CHANNEL ON để bật lại`)
      else ghi(s, TU, `${tt.phim} – kênh ${s.kenh} đang được chọn`)
      break
    }
    case "quyen": {
      if (s.local === tt.local) { ghi(s, TU, `${tt.local ? "LOCAL" : "REMOTE"} CONTR. – đang ở ${tt.local ? "LOCAL" : "REMOTE"}`); break }
      s.local = tt.local; s.choTuDong = false; s.giuPhim = 0
      ghi(s, TU, tt.local ? "LOCAL CONTR. – điều khiển tại tủ" : "REMOTE CONTR. – điều khiển từ máy tính trung tâm")
      break
    }
    case "cosCont": ghi(s, TU, `Cos.Cont.${tt.on ? "ON" : "OFF"} – chỉ có tác dụng khi đã hòa lưới`); break
    case "release": ghi(s, TU, "RELEASE – không có tác dụng ở chế độ này"); break
    case "reset": {
      if (s.loi == null) { ghi(s, TU, "Reset – không có lỗi"); break }
      if (!tt.giu) { ghi(s, TU, `Reset ngắn: chỉ xóa hiển thị; lỗi ${s.loi} trong bộ xử lý vẫn còn – giữ phím hơn 1 s`); break }
      ghi(s, TU, `Reset (giữ hơn 1 s) – đã xóa lỗi ${s.loi}`); s.loi = null
      break
    }
  }
  return s
}

// ---------- chạy theo thời gian ----------
const cong = (x: number) => { const k = Math.min(1, Math.max(0, x)); return 100 * (3 * k * k - 2 * k * k * k) }

function buoc(s: TrangThaiKT, dt: number, ts: TriSoKT) {
  const t0 = s.t
  s.t = t0 + dt
  // tuabin
  if (s.lenh !== "dung") s.pha = Math.min(1, s.pha + dt / ts.tLenToc)
  else s.pha = Math.max(0, s.pha - dt / (3 * ts.tLenToc))
  const tocTruoc = s.toc
  s.toc = cong(s.pha)
  if (s.lenh === "dung") s.canh = Math.max(0, s.canh - dt * 10)
  else if (s.pha < 0.4) s.canh = Math.min(25, s.canh + dt * 10)
  else s.canh = Math.max(11.8, s.canh - dt * 2)
  if (s.lenh !== "dung" && tocTruoc < 100 - 1e-9 && s.toc >= 100 - 1e-9) ghi(s, "Tự động", "Tốc độ 100 %")
  if (s.lenh === "dung" && tocTruoc >= 1 && s.toc < 1) ghi(s, "Tự động", "Tổ máy đã dừng (Standstill)")

  // REMOTE NO LOAD: tới 95 % tủ tự đóng FCB và EXC ON
  if (s.choTuDong && s.toc >= 95) {
    s.choTuDong = false
    if (s.local) ghi(s, "Tự động", "Tủ đang ở LOCAL – không tự kích từ")
    else if (s.loi != null) ghi(s, "Tự động", `Tốc độ đạt 95 % – kích từ không lên: còn lỗi chưa xóa (lỗi ${s.loi})`, true)
    else {
      if (!s.fcb) { s.fcb = true; ghi(s, "Tự động", "Tốc độ đạt 95 % – tủ kích từ tự đóng FCB") }
      batDauMoiTu(s, "Tự động")
    }
  }

  // giữ RAISE / LOWER: chạy dốc
  if (s.giuPhim !== 0 && s.excOn && !s.dangMoiTu && !s.dapTu && s.local) {
    const toc_sp = (ts.spMax - ts.spMin) / ts.docGiu // %/s
    if (s.auto) s.diemDat = Math.min(ts.spMax, Math.max(ts.spMin, s.diemDat + s.giuPhim * toc_sp * dt))
    else {
      const [iMin, iMax] = gioiHanDong(ts)
      s.diemDatDong = Math.min(iMax, Math.max(iMin, s.diemDatDong + s.giuPhim * (toc_sp / 100) * dongKhongTai(ts) * dt))
    }
  }

  // cuộn kích từ
  const R = ts.rKt, L = ts.td0 * ts.rKt
  const tran = TRAN * Math.max(s.u, 0) / 100
  let uf = 0
  if (s.xaF02) {
    // xả qua F02 / R02: tắt nhanh
    s.ie = s.ie * Math.exp(-dt / 0.3)
    if (s.ie < 0.5) { s.ie = 0; s.xaF02 = false }
    uf = 0
  } else if (s.excOn && s.dapTu) {
    s.tDap += dt
    uf = -Math.max(tran, 20)
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    if (s.ie < 0.5) {
      // dừng bình thường: FCB vẫn đóng (FCB chỉ mở khi sự cố)
      s.ie = 0; s.excOn = false; s.dapTu = false
      ghi(s, "Tự động", "Dòng kích từ về 0 – kích từ tắt, FCB vẫn đóng")
    }
  } else if (s.excOn && s.dangMoiTu) {
    s.tMoiTu += dt
    uf = s.q13 ? U_MOI_TU : 0
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    if (s.u >= ts.moiTuNguong) {
      s.dangMoiTu = false; s.mem = s.u
      ghi(s, "Tự động", `Điện áp đầu cực đạt ${so(ts.moiTuNguong, 0)} % – ngắt mồi từ, cầu chỉnh lưu tự nuôi từ TE1`)
      ghi(s, "Tự động", `Khởi động mềm: điểm đặt lên ${so(s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong), 0)} % trong ${so(ts.khoiDongMem, 0)} s`)
    } else if (s.tMoiTu >= ts.moiTuToiDa) {
      s.loi = 28; s.excOn = false; s.dangMoiTu = false; s.fcb = false
      if (s.ie > 0.5) s.xaF02 = true
      ghi(s, "Tự động", "Lỗi 28 – Mồi từ thất bại (FIELD FLASH FAILT): cắt kích từ, mở FCB", true)
    }
  } else if (s.excOn) {
    // khởi động mềm rồi điều chỉnh
    const dich = s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong)
    if (s.mem < dich) s.mem = Math.min(dich, s.mem + (100 / Math.max(ts.khoiDongMem, 0.1)) * dt)
    else s.mem = dich
    const vhz = 1.05 * Math.max(s.toc, 1) // giới hạn V/Hz 105 %
    let iRef: number
    if (s.auto) {
      const uDat = Math.min(s.mem, vhz)
      iRef = dongTheoAp(ts, (uDat * 100) / Math.max(s.toc, 1))
    } else {
      iRef = Math.min(s.diemDatDong, dongTheoAp(ts, (Math.min(s.mem, vhz) * 100) / Math.max(s.toc, 1)))
    }
    uf = R * iRef + (L * (iRef - s.ie)) / TC_AVR
    uf = Math.max(-tran, Math.min(tran, uf))
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    // kênh không dùng bám theo kênh đang dùng (chuyển không giật)
    if (s.auto) s.diemDatDong = Math.min(gioiHanDong(ts)[1], Math.max(gioiHanDong(ts)[0], s.ie))
    else if (s.toc >= 95) s.diemDat = Math.min(ts.spMax, Math.max(ts.spMin, (s.u * 100) / s.toc))
    const uTruoc = s.u
    const uMoi = Math.max(apTheoDong(ts, s.ie), ts.uDu) * s.toc / 100
    if (uTruoc < 99.5 && uMoi >= 99.5 && s.lenh !== "dung") ghi(s, "Tự động", `Điện áp đầu cực đạt ${so(ts.uDm * s.diemDat / 100, 2)} kV – NO LOAD`)
  } else {
    s.ie = Math.max(0, s.ie - (R * s.ie) / L * dt)
  }
  s.ue = s.xaF02 ? 0 : uf
  s.u = Math.max(apTheoDong(ts, s.ie), ts.uDu) * s.toc / 100
  // ghi mẫu đồ thị mỗi 0,25 s
  if (Math.floor(s.t * 4) !== Math.floor(t0 * 4)) {
    s.mau.push({ t: s.t, toc: s.toc, u: s.u, ie: s.ie, ue: s.ue })
    if (s.mau.length > 4 * 600) s.mau.splice(0, s.mau.length - 4 * 600)
  }
}

/** chạy thêm dt giây mô phỏng (chia bước nhỏ 0,02 s) */
export function chay(s0: TrangThaiKT, dt: number, ts: TriSoKT): TrangThaiKT {
  const s: TrangThaiKT = { ...s0, mau: [...s0.mau] }
  let con = dt
  while (con > 1e-9) { const h = Math.min(0.02, con); buoc(s, h, ts); con -= h }
  return s
}

/** 8 giá trị LCP */
export function giaTriLCP(s: TrangThaiKT, ts: TriSoKT) {
  return {
    uMF: (ts.uDm * s.u) / 100, iMF: 0, ie: s.ie, ue: s.ue, p: 0, q: 0, f: (50 * s.toc) / 100,
    sp: s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong),
  }
}
