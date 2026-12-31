// GĐ30–31 – Bộ tính mô phỏng hệ thống kích từ UNITROL 5000, Đồng Nai 4: đợt 1 lên máy đến không tải,
// đợt 2 hòa lưới, công suất P và điều khiển Q (AVR giữ áp), cảnh báo ngoài biểu đồ P–Q, tách lưới.
// Mô hình:
// - Tuabin: tốc độ chạy theo đường cong S hết tLenToc giây; cánh hướng mở 25 % rồi về 11,8 % (theo ảnh khởi động).
// - Cuộn kích từ: uf = R·If + L·dIf/dt, L = T'd0·R (chưa bão hòa). Điện áp đầu cực = đặc tính không tải(If) × tốc độ.
// - Mồi từ: nguồn ắc quy qua Q13 đẩy dòng lên tới khi áp đạt ngưỡng (30 %), sau đó cầu chỉnh lưu tự nuôi từ đầu cực
//   (áp trần tỉ lệ điện áp đầu cực), khởi động mềm đưa điểm đặt lên dần.
// - AVR (AUTO) giữ điện áp, MANUAL giữ dòng kích từ; kênh không dùng luôn bám theo nên chuyển không giật.
// - Dập từ khi dừng bình thường: cầu đảo chiều (áp âm) kéo dòng về 0, FCB vẫn đóng. FCB chỉ mở khi sự cố (lỗi 28)
//   hoặc khi người học tự cắt; cắt FCB lúc còn dòng thì dòng xả qua F02 / R02.
// - Nối lưới (GĐ31): lưới vô cùng lớn qua điện kháng xe (T1 + lưới). Với P và điện áp đầu cực Ut, Q = (Ut² − Ut·Ug·cosδ)/xe,
//   sức điện động cực lồi tính từ P, Q, Ut (xd, xq); dòng kích từ = Ie không tải(Ut) + heSoIe·(E − Ut).
//   Ngược lại, từ dòng kích từ thật tìm Ut (chia đôi) trên nhánh ổn định; thiếu dòng giữ đồng bộ thì Ut lấy ở mép ổn định
//   (không mô phỏng trượt cực). AVR đặt dòng cần cho Ut đặt; MANUAL giữ dòng.
// - Bộ giới hạn (GĐ32, chỉ AUTO): dòng kích từ lớn nhất và dòng stator tích nhiệt theo công thức của hãng
//   t = (MAX − 0,9·TH)² / (x − 0,9·TH)² · T; đủ nhiệt thì hạ mức về TH (hằng số TC), nguội hết thì trả mức trần.
//   Thiếu kích từ Q(P) và dòng kích từ nhỏ nhất tác động ngay. Nhóm quá kích từ lấy nhỏ nhất, nhóm thiếu kích từ
//   lấy lớn nhất và được ưu tiên. V/Hz hạ điện áp lớn nhất theo tần số (cả khi không tải).

import { MAC_DINH_40 } from "./roLe40"

export type TriSoKT = {
  dacTinh: [number, number][]
  uDm: number; rKt: number; td0: number
  moiTuNguong: number; moiTuToiDa: number; tFireAll: number; khoiDongMem: number
  spMin: number; spMax: number; buoc: number; docGiu: number; uDu: number; tLenToc: number
  // GĐ31
  sDm: number; pMax: number; iDm: number; ieDm: number; xd: number; xq: number; xe: number; heSoIe: number
  uLuoiChuan: number; hoaGoc: number; hoaDf: number; hoaDu: number; tDongMC: number; truotHoa: number
  docTai: number; buocLuoi: number
  manMin: number; manMax: number; docGiuMan: number // MANUAL: % dòng kích từ định mức, s chạy hết dải
  // GĐ32 – bộ giới hạn (sổ setting 2025)
  ghIeTh: number; ghIeMax: number; ghIeT: number; ghIeTc: number; ghIeNguoi: number // 1301, 1303, 1305, 1306, 1307
  ghITh: number; ghIEq: number; ghIT: number; ghITc: number; ghINguoi: number // 1401, 1403, 1404, 1405, 1406
  qp0: number; qp25: number; qp50: number; qp75: number; qp100: number // 1501–1505, % của S định mức
  ghIeMin: number // 1507
  vhzDoc: number; vhzU: number; vhzMax: number; vhzTre: number // 1911, 1912, 1913, 1914
  qToc: number; qMin: number; qMax: number; qBuoc: number // GĐ33 MVar control: MVAr/s, MVAr, MVAr, MVAr mỗi lần bấm
  // GĐ34 – PSS (sổ setting 2025) và dao động góc rotor
  pssKs1: number; pssPMin: number; pssUMin: number; pssUMax: number; pssTOn: number; pssGh: number // 2003, 2019 (%), 2021, 2020 (%), 2032 (s), 2023 (%)
  hQt: number; skSut: number // hằng số quán tính H (s); áp lưới còn lại khi sự cố thoáng qua (%)
  // GĐ35 – sự cố
  scTocMax: number; scTocVe: number; bv40Tre: number // % tốc độ vọt khi cắt 901 ở 170 MW; s bộ điều tốc kéo về 100 %; s trễ bảo vệ 40
  nguon: string
}

export const MAC_DINH_KT: TriSoKT = {
  dacTinh: [[0, 0], [10, 68], [20, 137], [30, 202], [40, 270], [50, 340], [60, 411], [70, 492],
    [80, 566], [90, 659], [100, 785], [105, 865], [110, 942], [120, 1186], [125, 1389]],
  uDm: 15.75, rKt: 0.18, td0: 6, moiTuNguong: 10, moiTuToiDa: 10, tFireAll: 5, khoiDongMem: 8,
  spMin: 90, spMax: 105, buoc: 1, docGiu: 60, uDu: 0.6, tLenToc: 33,
  sDm: 200, pMax: 170, iDm: 7331, ieDm: 1430, xd: 1.0, xq: 0.6147, xe: 0.18, heSoIe: 881,
  uLuoiChuan: 230, hoaGoc: 30, hoaDf: 0.25, hoaDu: 10, tDongMC: 0.1, truotHoa: 0.1, docTai: 3, buocLuoi: 0.45, manMin: 0, manMax: 110, docGiuMan: 300,
  ghIeTh: 110, ghIeMax: 200, ghIeT: 10, ghIeTc: 1, ghIeNguoi: 100,
  ghITh: 105, ghIEq: 130, ghIT: 10, ghITc: 1, ghINguoi: 100,
  qp0: -40, qp25: -40, qp50: -36, qp75: -28, qp100: -20, ghIeMin: 0,
  vhzDoc: 105, vhzU: 105, vhzMax: 115, vhzTre: 0,
  qToc: 2, qMin: -104, qMax: 104, qBuoc: 5,
  pssKs1: 14, pssPMin: 50, pssUMin: 90, pssUMax: 110, pssTOn: 5, pssGh: 5, hQt: 3.3, skSut: 60,
  scTocMax: 150.7, scTocVe: 30, bv40Tre: 0.5,
  nguon: "",
}

const TRAN = 688 // V, áp trần cầu chỉnh lưu khi điện áp đầu cực định mức
const U_MOI_TU = 25 // V (dòng mồi xác lập khoảng 140 A ≈ 20 % dòng không tải), áp mồi từ (ắc quy qua Q13/V03 hoặc xoay chiều qua Q03/T03/V01, qua R01/R03) đặt vào cuộn kích từ
// F186: Fire all – cầu mở hết, áp ra = 1,35 × 700 V × U%/100 trừ sụt áp thyristor; từ dư đủ (0,6 %) thì tự kích,
// từ dư yếu (dừng máy lâu) dưới sụt áp thì không lên được
const K_FIRE_ALL = 1.35 * 700 / 100, SUT_THYR = 2, DU_YEU = 0.15
/** điện áp dư theo tình huống (F186) */
export const apDu = (s: TrangThaiKT, ts: TriSoKT) => s.tinhHuong === "bt" ? ts.uDu : DU_YEU
/** nguồn mồi từ đang cấp dòng: một chiều (Q13) trước, rồi xoay chiều (Q03) */
export function nguonMoi(s: TrangThaiKT): "dc" | "ac" | null {
  if (!s.excOn || !s.dangMoiTu || !s.cMoi) return null
  if (s.q13 && s.tinhHuong !== "matDC" && s.tinhHuong !== "mt") return "dc"
  if (s.q03 && s.tinhHuong !== "mt") return "ac"
  return null
}
const TC_AVR = 0.3 // s, độ nhanh bộ điều chỉnh khi chưa chạm trần
// GĐ34 – dao động góc rotor (mô hình cổ điển: E' sau x'd, lưới vô cùng lớn sau xe)
const XD_QD = 0.2548 // x'd, đvtđ (lý lịch máy phát)
const ZETA_TN = 0.07 // độ tắt tự nhiên khi PSS không tác động (báo cáo 2020, hình 9: 5–6 nhịp, ~4 s)
const ZETA_PSS = 0.15 // độ tắt PSS thêm vào ở KS1 = 14 (báo cáo 2020: 1–2 nhịp)
const KP_PSS = 2 // đvtđ công suất ứng với 1 đvtđ tín hiệu PSS (để quy giới hạn ±5 % ra công suất)
const TC_E = 1 // s, E' không đổi tức thời khi áp lưới đổi (từ thông rotor)
const K_E = 2.5, TC_HP = 0.3 // E' đổi nhanh theo dòng kích từ mạnh hơn mô hình tĩnh (chỉnh theo báo cáo 2020: xung 5 % → ±6 MW)
const PSS_KHOA_TRE = 0.5 // s, thiếu điều kiện liên tục bao lâu thì PSS khóa (không khóa vì sụt áp 100 ms)

export type Noi = "Trung tâm" | "Tủ" | "Tự động"
export type Dong = { t: number; noi: Noi; nd: string; loi?: boolean; vach?: string }
/** các bộ giới hạn: r dòng kích từ lớn nhất, s dòng stator, u thiếu kích từ Q(P), m dòng kích từ nhỏ nhất, v V/Hz */
export type GhKey = "r" | "s" | "u" | "m" | "v"
export const GH_KEYS: GhKey[] = ["r", "s", "u", "m", "v"]
export type SuKien = "sut" | "cao" | "tan" | "xung" | "buoc" | "thoang" | LoaiSC
export type LoaiSC = "kenh1" | "cau1" | "cau2" | "apCao40" | "loi106" | "nm78"
export const TEN_SU_KIEN: Record<SuKien, string> = {
  sut: "Sụt áp lưới còn 60 % trong 30 s", cao: "Áp lưới lên 250 kV trong 60 s", tan: "Tần số thấp khi không tải",
  xung: "Xung điện áp +5 %/100 ms", buoc: "Bước điện áp ±3 %", thoang: "Sự cố lưới thoáng qua",
  kenh1: "Hỏng kênh 1 (lỗi 120)", cau1: "Hỏng một cầu chỉnh lưu", cau2: "Hỏng nốt cầu thứ hai (lỗi 43)",
  apCao40: "Áp lưới vọt cao – bảo vệ 40 cắt 901", loi106: "Lỗi nặng kích từ (lỗi 106)",
  nm78: "Ngắn mạch gần cắt chậm (lưới 0 %, 0,3 s)", // kết quả (78 cắt hay giữ đồng bộ) ghi riêng
}
/** sự cố của đợt 5 (GĐ35): học viên tự xử lý, thẻ Xử lý sự cố chấm từng bước */
export const SK_SC: SuKien[] = ["kenh1", "cau1", "cau2", "apCao40", "loi106", "nm78"]
const SC_AP = 280, SC_AP_T = 60 // kV, s: áp lưới vọt cao (giả lập mất tải phía 500 kV)
// ngắn mạch gần cắt chậm (F185): áp lưới còn 0 % trong 0,3 s (người dùng chọn); F02 dẫn khi áp rotor vượt ±1000 V (người dùng xác nhận)
const NM_CON = 0, NM_T = 0.3, F02_NGUONG = 1000
const K_CAM = 50000 // V / đvtđ trượt: áp cảm ứng rotor khi trượt cực ≈ K·Δω·sin δ (ước lượng, đủ vượt ngưỡng F02)
const F02_GIU = 0.5 // s, giữ màu thyristor vừa dẫn trên sơ đồ để kịp nhìn
const NM_CUA = 3 // s, cửa sổ tính riêng; hết cửa sổ mà 901 còn đóng là máy giữ được đồng bộ
const GOC_CAT78 = ((360 - 80) * Math.PI) / 180 // TripAngle 80°: cắt khi góc sang phía bên kia tới 280°
/** tên lỗi hiện trên LCP (quy trình HD-QT-VH4-04-06) */
export const TEN_LOI: Record<number, [string, string]> = {
  28: ["FIELD FLASH FAILT", "Mồi từ thất bại"],
  43: ["CONVERTER FAILURE", "Mất cả hai cầu chỉnh lưu – kích từ dừng"],
  106: ["OC1 INVERSE TIME", "Mất nguồn cấp cầu chỉnh lưu – kích từ dừng"],
  107: ["CH TRANSFER FAILED", "Không chuyển được kênh – kênh 1 còn lỗi"],
  120: ["MACHINE PT FAIL", "Kênh 1 mất tín hiệu TU đo"],
}
export type BuocSC = { k: string; ten: string; xong: boolean; t?: number }
export type SuCo = { loai: LoaiSC; t0: number; buoc: BuocSC[]; sai: { t: number; nd: string }[]; xong: boolean; t40?: number; khongCham?: boolean } // khongCham: máy giữ được đồng bộ (F185), kết thúc không chấm
const BUOC_SC: Record<LoaiSC, [string, string][]> = {
  kenh1: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Kiểm tra U, P, Q ổn định (Đã kiểm tra)"],
    ["sua", "Không chuyển về kênh 1 khi lỗi còn – báo sửa (Đã sửa xong)"], ["rs", "Reset tại LCP (giữ hơn 1 s)"], ["k1", "Chuyển về kênh 1 (OTH.CH.ON tại LCP)"]],
  cau1: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Kiểm tra U, P, Q ổn định (Đã kiểm tra)"],
    ["sua", "Báo sửa cầu hỏng (Đã sửa xong)"], ["rs", "Reset tại LCP (giữ hơn 1 s) – trở lại 2 cầu"]],
  cau2: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Xác nhận lỗi 43, 901 và FCB đã mở (Đã kiểm tra)"], ["dung", "Theo dõi tổ máy dừng tới Standstill"]],
  apCao40: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Xác nhận 40 tác động, 901 mở, kích từ còn, điện áp không tải bình thường (Đã kiểm tra)"],
    ["gen", "Chờ áp lưới về bình thường rồi GEN hòa lại"]],
  loi106: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Xác nhận lỗi 106, 901 và FCB đã mở (Đã kiểm tra)"], ["dung", "Theo dõi tổ máy dừng tới Standstill"]],
  nm78: [["ar", "Alarm reset – xác nhận báo động"], ["kt", "Xác nhận 78 tác động, 901 mở, kích từ còn, F02 đã dẫn (Đã kiểm tra)"],
    ["gen", "Chờ lưới ổn định rồi GEN hòa lại"]],
}
const VOT_LEN = 4 // s, tốc độ lên tới đỉnh sau khi cắt 901
/** sự kiện của đợt 4 (PSS): ghi dao động P */
export const SK_PSS: SuKien[] = ["xung", "buoc", "thoang"]
const SK_XUNG = 5, SK_XUNG_T = 0.1, SK_BUOC = 3, SK_BUOC_T = 10, SK_THOANG_T = 0.1
/** đoạn ghi dao động P (thẻ Dao động P) */
export type DaoDong = { loai: SuKien; t0: number; dai: number; p0: number; pss: string; mau: [number, number][] } // mau: [s, P điện − P tuabin (MW)]
export const TEN_GH: Record<GhKey, string> = {
  r: "Dòng kích từ lớn nhất", s: "Dòng stator", u: "Thiếu kích từ Q(P)", m: "Dòng kích từ nhỏ nhất", v: "V/Hz",
}
const SK_SUT = 0.6, SK_SUT_T = 30, SK_CAO = 250, SK_CAO_T = 60, SK_TAN = 10, SK_TAN_GIU = 30 // sự kiện (F165)
const MUC_S_TRAN = 3.32 // mức giới hạn stator khi chưa đủ nhiệt (332 %, theo 1405)
export type Mau = { t: number; toc: number; u: number; ie: number; ue: number; p: number; q: number; c1: number; c2: number; ul: number } // c1, c2: dòng cầu 1, cầu 2 (A); ul: điện áp lưới (kV)
export type TinhHuong = "bt" | "duYeu" | "matDC" | "mt" // F186: từ dư đủ | từ dư yếu | từ dư yếu, mất DC | mất cả DC và AC
/** ghi 1,5 s đầu của sự cố ngắn mạch gần (F185): [t (s), áp rotor (V), góc rotor (°, NaN sau khi cắt 901), P (MW), áp lưới (kV)] */
export type GhiTruot = { t0: number; p0: number; mau: [number, number, number, number, number][]; t78?: number; gocMax: number }
export const TRUOT_DAI = 1.5

export type TrangThaiKT = {
  t: number
  tinhHuong: TinhHuong
  // tuabin
  lenh: "dung" | "noVolt" | "noLoad"
  pha: number // 0..1, tiến trình lên tốc độ
  toc: number; canh: number
  // kích từ
  local: boolean; auto: boolean; kenh: 1 | 2
  fcb: boolean; q13: boolean; q03: boolean; q13Tu: boolean // q13Tu: Q13 do tự động đóng khi mồi từ
  cMoi: boolean; cMoiTu: boolean; ufCau: number // cMoiTu: công tắc mồi từ do tự động đóng; công tắc mồi từ (dưới cùng A03); áp ra cầu khi Fire all (F186)
  excOn: boolean; dangMoiTu: boolean; tMoiTu: number; dapTu: boolean; tDap: number
  xaF02: boolean // FCB mở khi còn dòng: dòng xả qua F02 / R02
  mem: number // %, điểm đặt khởi động mềm đang chạy lên
  diemDat: number // %, điểm đặt điện áp (AUTO)
  diemDatDong: number // A, điểm đặt dòng kích từ (MANUAL)
  ie: number; ue: number; u: number
  loi: number | null // mã lỗi đang có (28)
  choTuDong: boolean // REMOTE NO LOAD: chờ tốc độ 95 % để tủ tự đóng FCB và EXC ON
  giuPhim: 0 | 1 | -1 // đang giữ RAISE (1) / LOWER (-1)
  // GĐ31 – lưới
  apLuoi: number // kV
  mc901: boolean
  hoa: boolean // bộ hòa đồng bộ đang chạy
  choGen: boolean // lệnh GEN khi chưa không tải: tự lên NO VOLT → NO LOAD rồi hòa
  mvar: boolean // MVar control on: tủ chỉnh điểm đặt điện áp để giữ Q = qDat
  qDat: number // MVAr
  mvarBien: boolean // đã ghi nhật ký điểm đặt chạm mép
  tocLech: number // %, độ lệch tốc độ bộ hòa đặt thêm
  goc: number // °, góc lệch máy phát – lưới
  choDong: number // s còn lại tới khi 901 đóng (−1: chưa ra lệnh)
  p: number; pDat: number; q: number; iMF: number
  tach: null | "noLoad" | "noVolt" | "dung"
  canhBao: string[] // các cảnh báo P–Q đang có
  hoaKhop: number // bit 1: đã khớp áp, bit 2: đã khớp tần số (để ghi nhật ký một lần)
  // GĐ32 – bộ giới hạn
  ghBat: Record<GhKey, boolean> // công tắc bật/tắt (như 7004–7009), không lưu
  ghDang: Record<GhKey, boolean> // đang giới hạn
  ghCho: Record<GhKey, number> // s, giữ trạng thái "đang giới hạn" thêm một chút để khỏi nhấp nháy
  nhietR: number; nhietS: number // 0..1 nhiệt tích lũy rotor, stator
  tangR: boolean; tangS: boolean // đang tích nhiệt
  nongR: boolean; nongS: boolean // đã đủ nhiệt (mức đã hạ về mức nhiệt)
  mucR: number // A, mức giới hạn dòng kích từ đang dùng
  mucS: number // đvtđ, mức giới hạn dòng stator đang dùng
  satS: boolean // đã ghi "sát giới hạn ổn định"
  daNhietR: boolean; daNhietS: boolean // đã có nhiệt (để ghi "đã nguội hết" một lần)
  ieCan: number; iCan: number // dòng kích từ (A) và dòng stator (đvtđ) mà AVR đang muốn – để biết nguyên nhân quá dòng còn không
  vhzT: number; uVhz: number // s đã vượt đường V/Hz; % điện áp lớn nhất theo V/Hz
  suKien: null | { loai: SuKien; t0: number }
  apSK: number | null // kV, áp lưới do sự kiện đặt
  tocSK: number // %, tốc độ giảm do sự kiện
  // GĐ34 – dao động góc rotor, PSS
  pe: number // MW, công suất điện (dao động quanh P của tuabin)
  gocR: number // rad, góc E' – lưới (−1: chưa khởi tạo)
  dw: number // đvtđ, độ lệch tốc độ rotor
  eLoc: number // E' đã lọc chậm (để lấy phần đổi nhanh)
  ugCham: number // đvtđ, áp lưới "chậm" dùng tính E' (từ thông không đổi tức thời)
  datSK: number // %, điểm đặt điện áp cộng thêm do sự kiện xung / bước
  pssBat: boolean; pssTd: boolean; pssT: number; pssKhoaT: number; pssLyDo: string
  pssRa: number // %, tín hiệu PSS (đã giới hạn)
  dao: DaoDong | null; daoTruoc: DaoDong | null
  truot: GhiTruot | null; truotTruoc: GhiTruot | null // thẻ "Trượt cực" (F185): lần này / lần trước
  // GĐ35 – sự cố
  hongK1: boolean // kênh 1 mất tín hiệu TU đo (lỗi 120), chưa Reset sau khi sửa
  cauHong: number // số cầu chỉnh lưu hỏng (0, 1, 2), còn tới khi Reset sau khi sửa
  daSua: boolean // thợ đã sửa xong, chờ Reset tại LCP
  baoDong: string | null // báo động không có mã lỗi
  sc: SuCo | null
  vot: null | { t0: number; a: number } // tốc độ vọt khi cắt 901 lúc đang phát (a: % vọt thêm)
  mkt: null | { epq: number; vb: number } // đang nối lưới mà không có kích từ: E'q, áp lưới sau xe
  t40: number // s tổng trở nằm liên tục trong vòng bảo vệ 40
  mat106: boolean // mất nguồn cấp cầu chỉnh lưu (lỗi 106), còn tới khi Reset sau khi sửa
  f02A: number; f02B: number // s còn giữ màu: thyristor trái (dẫn + → −) / phải (dẫn − → +) vừa dẫn vì quá áp rotor
  truot78: boolean // bảo vệ 78 đã đếm 1 lần trượt cực
  nmGoc: [number, number] | null // E', Ie lúc bắt đầu ngắn mạch (F185): E' đổi chậm theo Ie với T'd0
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
/** giới hạn điểm đặt dòng (MANUAL) theo tủ: 2105 / 2106 tính theo dòng kích từ định mức (0–110 % = 0–1573 A) */
const gioiHanDong = (ts: TriSoKT, _s?: TrangThaiKT): [number, number] => [(ts.manMin / 100) * ts.ieDm, (ts.manMax / 100) * ts.ieDm]

// ---------- nối lưới (GĐ31) ----------
/** sức điện động ngang trục máy cực lồi, đvtđ, theo P, Q, điện áp đầu cực U (đvtđ) */
export function sucDienDong(ts: TriSoKT, P: number, Q: number, U: number) {
  const ir = P / U, ii = -Q / U
  const er = U - ts.xq * ii, ei = ts.xq * ir
  const d = Math.atan2(ei, er), phi = Math.atan2(ii, ir)
  return Math.hypot(er, ei) + (ts.xd - ts.xq) * Math.hypot(ir, ii) * Math.sin(d - phi)
}
/** điểm làm việc khi nối lưới: điện áp đầu cực ut, áp lưới ug (đvtđ), P (đvtđ) → Q (đvtđ), Ie (A), E */
export function diemLuoi(ts: TriSoKT, ut: number, ug: number, P: number) {
  const d = Math.asin(Math.min(1, (P * ts.xe) / (ut * ug)))
  const Q = (ut * ut - ut * ug * Math.cos(d)) / ts.xe
  const e = sucDienDong(ts, P, Q, ut)
  return { Q, e, ie: Math.max(0, dongTheoAp(ts, ut * 100) + ts.heSoIe * (e - ut)) }
}
/** mép ổn định: điện áp đầu cực có dòng kích từ nhỏ nhất còn giữ đồng bộ với P, ug (tìm vàng) → [ut, ie] */
export function mepOnDinh(ts: TriSoKT, ug: number, P: number): [number, number] {
  let a = Math.max(0.05, ((P * ts.xe) / ug) * 1.0001), b = 1.8
  const g = 0.381966
  let c = a + g * (b - a), d = b - g * (b - a), fc = diemLuoi(ts, c, ug, P).ie, fd = diemLuoi(ts, d, ug, P).ie
  for (let k = 0; k < 44; k++) {
    if (fc < fd) { b = d; d = c; fd = fc; c = a + g * (b - a); fc = diemLuoi(ts, c, ug, P).ie }
    else { a = c; c = d; fc = fd; d = b - g * (b - a); fd = diemLuoi(ts, d, ug, P).ie }
  }
  const u = (a + b) / 2
  return [u, diemLuoi(ts, u, ug, P).ie]
}
/** điện áp đầu cực (đvtđ) ứng với dòng kích từ ie khi nối lưới, trên nhánh ổn định; thiếu dòng thì lấy mép ổn định */
function utTheoDong(ts: TriSoKT, ie: number, ug: number, P: number, mep = mepOnDinh(ts, ug, P)) {
  if (ie <= mep[1]) return mep[0]
  let lo = mep[0], hi = 1.8
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (diemLuoi(ts, m, ug, P).ie > ie) hi = m; else lo = m }
  return (lo + hi) / 2
}
/** dòng kích từ cần để có Q = Qt (đvtđ) khi nối lưới; [ie, đạt được] – Qt thấp hơn Q ở mép ổn định thì trả dòng ở mép */
function ieTheoQ(ts: TriSoKT, Qt: number, ug: number, P: number, mep: [number, number]): [number, boolean] {
  if (diemLuoi(ts, mep[0], ug, P).Q >= Qt) return [mep[1], false]
  let lo = mep[0], hi = 1.8
  if (diemLuoi(ts, hi, ug, P).Q <= Qt) return [diemLuoi(ts, hi, ug, P).ie, true]
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (diemLuoi(ts, m, ug, P).Q > Qt) hi = m; else lo = m }
  return [diemLuoi(ts, (lo + hi) / 2, ug, P).ie, true]
}
/** điện áp đầu cực trên nhánh ổn định có Q = Qt; [ut, đạt được] */
function utTheoQ(ts: TriSoKT, Qt: number, ug: number, P: number, mep: [number, number]): [number, boolean] {
  if (diemLuoi(ts, mep[0], ug, P).Q >= Qt) return [mep[0], false]
  let lo = mep[0], hi = 1.8
  if (diemLuoi(ts, hi, ug, P).Q <= Qt) return [hi, true]
  for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (diemLuoi(ts, m, ug, P).Q > Qt) hi = m; else lo = m }
  return [(lo + hi) / 2, true]
}
const dongStator = (ts: TriSoKT, ut: number, ug: number, P: number) => Math.hypot(P, diemLuoi(ts, ut, ug, P).Q) / ut
/** dòng kích từ để dòng stator bằng iT (đvtđ), về phía quá kích từ (Q > 0) hoặc thiếu kích từ (Q < 0) mà không đổi chiều Q;
 *  [ie, đạt được] – không đạt (P riêng đã vượt) thì trả dòng ở Q = 0 (hoặc mép ổn định) */
function ieTheoI(ts: TriSoKT, iT: number, phia: 1 | -1, ug: number, P: number, mep: [number, number]): [number, boolean] {
  const [u0, co0] = utTheoQ(ts, 0, ug, P, mep)
  if (dongStator(ts, u0, ug, P) >= iT) return [diemLuoi(ts, u0, ug, P).ie, co0 && false]
  let lo = phia > 0 ? u0 : mep[0], hi = phia > 0 ? 1.8 : u0
  if (phia > 0 && dongStator(ts, hi, ug, P) <= iT) return [diemLuoi(ts, hi, ug, P).ie, true]
  if (phia < 0 && dongStator(ts, lo, ug, P) <= iT) return [diemLuoi(ts, lo, ug, P).ie, true]
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2, vuot = dongStator(ts, m, ug, P) > iT
    if (phia > 0 ? vuot : !vuot) hi = m; else lo = m
  }
  return [diemLuoi(ts, (lo + hi) / 2, ug, P).ie, true]
}
/** thời gian cho phép ở x (đvtđ) theo công thức hãng */
const tQua = (x: number, th: number, mx: number, T: number) => ((mx - 0.9 * th) ** 2 / (x - 0.9 * th) ** 2) * T
/** Q nhỏ nhất (đvtđ) theo đường thiếu kích từ Q(P) ở P (đvtđ), nhân bình phương điện áp đầu cực */
export function qpGioiHan(ts: TriSoKT, P: number, ut: number) {
  const ds: [number, number][] = [[0, ts.qp0], [0.25, ts.qp25], [0.5, ts.qp50], [0.75, ts.qp75], [1, ts.qp100]]
  let q = ds[ds.length - 1][1]
  for (let i = 1; i < ds.length; i++) if (P <= ds[i][0]) { const [a, b] = ds[i - 1], [c, d] = ds[i]; q = b + ((Math.max(P, 0) - a) / (c - a)) * (d - b); break }
  return (q / 100) * ut * ut
}
/** điện áp đầu cực lớn nhất (%) theo đường V/Hz ở tốc độ toc (%) */
export const vhzGioiHan = (ts: TriSoKT, toc: number) => Math.max(0, Math.min(ts.vhzMax, ts.vhzU - ts.vhzDoc * (1 - toc / 100)))
/** công suất lớn nhất truyền được ứng với sức điện động E ở điện áp U (máy cực lồi) */
export function pLonNhat(ts: TriSoKT, E: number, U: number) {
  const k2 = 0.5 * U * U * (1 / ts.xq - 1 / ts.xd)
  let pm = 0
  for (let d = 0; d <= Math.PI / 2 + 1e-9; d += 0.004) pm = Math.max(pm, (E * U / ts.xd) * Math.sin(d) + k2 * Math.sin(2 * d))
  return pm
}
/** áp lưới đang có (sự kiện đè lên thanh kéo) */
export const apHL = (s: TrangThaiKT) => s.apSK ?? s.apLuoi
export const ugPu = (s: TrangThaiKT, ts: TriSoKT) => apHL(s) / ts.uLuoiChuan
/** góc lệch quy về −180..180 */
export const gocLech = (g: number) => (((g % 360) + 540) % 360) - 180
/** các cảnh báo khi ra ngoài biểu đồ P–Q */
export function xetCanhBao(ts: TriSoKT, P: number, Q: number, ut: number, ie: number) {
  const ds: string[] = []
  if (ie > ts.ieDm + 0.5) ds.push(`Vượt giới hạn phát nóng rotor: Ie ${so(ie)} A > ${so(ts.ieDm)} A`)
  const i = (Math.hypot(P, Q) / ut) * ts.iDm
  if (i > ts.iDm + 0.5) ds.push(`Vượt giới hạn phát nóng stator: I ${so(i)} A > ${so(ts.iDm)} A`)
  if (P > 0.005 && P > 0.9 * pLonNhat(ts, sucDienDong(ts, P, Q, ut), ut)) ds.push("Vượt giới hạn ổn định thực tế (dư 10 %)")
  return ds
}

const gio = (t: number) => `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`
export const dinhGio = gio
const so = (x: number, n = 0) => x.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n })

export function khoiTao(ts: TriSoKT, tinhHuong: TinhHuong = "bt"): TrangThaiKT {
  return {
    t: 0, tinhHuong,
    lenh: "dung", pha: 0, toc: 0, canh: 0,
    local: false, auto: true, kenh: 1,
    fcb: false, q13: false, q03: false, q13Tu: false, cMoi: false, cMoiTu: false, ufCau: 0,
    excOn: false, dangMoiTu: false, tMoiTu: 0, dapTu: false, tDap: 0, xaF02: false,
    mem: 0, diemDat: 100, diemDatDong: dongKhongTai(ts),
    ie: 0, ue: 0, u: 0,
    loi: null, choTuDong: false, giuPhim: 0,
    apLuoi: ts.uLuoiChuan, mc901: false, hoa: false, choGen: false, mvar: false, qDat: 0, mvarBien: false, tocLech: 0, goc: 180, choDong: -1,
    p: 0, pDat: 0, q: 0, iMF: 0, tach: null, canhBao: [], hoaKhop: 0,
    ghBat: tatCa(true), ghDang: tatCa(false), ghCho: tatCa(0),
    nhietR: 0, nhietS: 0, tangR: false, tangS: false, nongR: false, nongS: false,
    mucR: (ts.ghIeMax / 100) * ts.ieDm, mucS: MUC_S_TRAN, satS: false, ieCan: 0, iCan: 0, daNhietR: false, daNhietS: false, vhzT: 0, uVhz: ts.vhzU,
    suKien: null, apSK: null, tocSK: 0,
    pe: 0, gocR: -1, dw: 0, eLoc: 0, ugCham: 1, datSK: 0,
    pssBat: true, pssTd: false, pssT: 0, pssKhoaT: 0, pssLyDo: "", pssRa: 0, dao: null, daoTruoc: null, truot: null, truotTruoc: null,
    hongK1: false, cauHong: 0, daSua: false, baoDong: null, sc: null, vot: null, mkt: null, t40: 0, mat106: false, f02A: 0, f02B: 0, truot78: false, nmGoc: null,
    nhatKy: [{ t: 0, noi: "Tự động", nd: tinhHuong === "duYeu" ? "Tình huống Từ dư yếu: dừng máy lâu, từ dư không đủ tự kích" : tinhHuong === "matDC" ? "Tình huống Từ dư yếu, mất nguồn DC: ắc quy mồi từ không có điện" : tinhHuong === "mt" ? "Tình huống Mồi từ thất bại: từ dư yếu, mất cả nguồn DC lẫn AC" : "Tổ máy H1 đứng yên, tủ kích từ ở REMOTE, AUTO, kênh 1" }],
    mau: [{ t: 0, toc: 0, u: 0, ie: 0, ue: 0, p: 0, q: 0, c1: 0, c2: 0, ul: ts.uLuoiChuan }],
  }
}

const ghi = (s: TrangThaiKT, noi: Noi, nd: string, loi = false, vach?: string) => { s.nhatKy = [...s.nhatKy, { t: s.t, noi, nd, ...(loi ? { loi } : {}), ...(vach ? { vach } : {}) }] }
const tatCa = <T,>(v: T) => ({ r: v, s: v, u: v, m: v, v: v }) as Record<GhKey, T>

// ---------- đèn ----------
export function den(s: TrangThaiKT, ts: TriSoKT) {
  const [iMin, iMax] = gioiHanDong(ts, s)
  return {
    standstill: s.toc < 1 && s.lenh === "dung",
    startReady: s.toc < 1 && s.lenh === "dung" && s.loi == null && !s.excOn,
    // đèn trạng thái (người dùng chốt 29/12/2026): tốc độ ≥ 95 % → NO VOLT; thêm điện áp ≥ 95 % Uđm → NO LOAD (NO VOLT tắt); 901 đóng → GEN (NO LOAD tắt)
    noVolt: s.toc >= 95 && s.u < 95 && !s.mc901,
    noLoad: s.toc >= 95 && s.u >= 95 && !s.mc901,
    // đèn chế độ đã chọn nhấp nháy trong lúc đang chuyển tới (người dùng chốt 29/12/2026)
    nhapGen: s.loi == null && !s.mc901 && (s.choGen || s.hoa),
    nhapNoLoad: s.loi == null && (s.tach === "noLoad" || (!s.mc901 && s.lenh === "noLoad" && !s.choGen && !s.hoa && (s.choTuDong || (s.excOn && !s.dapTu) || s.local) && !(s.toc >= 95 && s.u >= 95))),
    nhapNoVolt: s.tach === "noVolt" || (s.loi == null && !s.mc901 && s.lenh === "noVolt" && !(s.toc >= 95 && s.u < 95)),
    nhapStandstill: s.tach === "dung" || (s.lenh === "dung" && s.toc >= 1),
    gen: s.mc901,
    auto: s.auto, manual: !s.auto, local: s.local,
    amTrf: s.excOn && !s.dangMoiTu,
    maxSp: s.excOn && (s.auto ? s.diemDat >= ts.spMax - 1e-6 : s.diemDatDong >= iMax - 1e-6),
    minSp: s.excOn && (s.auto ? s.diemDat <= ts.spMin + 1e-6 : s.diemDatDong <= iMin + 1e-6),
    ch1: s.kenh === 1, ch2: s.kenh === 2,
    mvar: s.mvar, pss: s.pssBat,
  }
}

/** trạng thái PSS để ghi dưới đồ thị Dao động P */
export function pssTrangThai(s: TrangThaiKT, ts: TriSoKT) {
  if (!s.pssBat) return "tắt"
  if (s.pssTd) return "đang tác động"
  return `bật nhưng khóa – ${s.pssLyDo || `chờ đủ ${so(ts.pssTOn, 0)} s`}`
}
/** lý do PSS không được tác động ("" là đủ điều kiện) */
function pssThieu(s: TrangThaiKT, ts: TriSoKT) {
  if (!s.mc901 || s.tach) return "chưa hòa lưới"
  if (!s.excOn) return "mất kích từ"
  if (!s.auto) return "AVR ở MANUAL"
  if (s.p < (ts.pssPMin / 100) * ts.sDm - 1e-6) return `P dưới ${so((ts.pssPMin / 100) * ts.sDm, 0)} MW`
  if (s.u < ts.pssUMin) return `điện áp dưới ${so(ts.pssUMin, 0)} %`
  if (s.u > ts.pssUMax) return `điện áp trên ${so(ts.pssUMax, 0)} %`
  return ""
}
/** số đo dao động trong 10 s đầu: biên độ lần đầu (MW), số nhịp, thời gian tắt (s) */
export function soDao(d: DaoDong) {
  const ds = d.mau.filter((m) => m[0] <= 10)
  let bien = 0
  for (const [, p] of ds) bien = Math.max(bien, Math.abs(p))
  const nguong = Math.max(0.3, 0.1 * bien)
  let tat = 0, nhip = 0
  for (let i = 1; i < ds.length - 1; i++) {
    const x = ds[i][1]
    if (Math.abs(x) > nguong) tat = ds[i][0]
    if (x > nguong && x >= ds[i - 1][1] && x > ds[i + 1][1]) nhip++
  }
  return { bien, nhip, tat, xong: (d.mau.at(-1)?.[0] ?? 0) >= Math.min(10, d.dai) - 0.03 }
}

// ---------- thao tác ----------
export type ThaoTac =
  | { loai: "noLoad" } | { loai: "noVolt" } | { loai: "standstill" } | { loai: "alarmReset" } | { loai: "gen" }
  | { loai: "avrAuto" } | { loai: "khoa"; ten: string }
  | { loai: "tangGiam"; huong: 1 | -1; noi: "Trung tâm" | "Tủ" }
  | { loai: "giu"; huong: 1 | -1 | 0 }
  | { loai: "fcb" } | { loai: "q13" } | { loai: "q03" } | { loai: "cMoi" } | { loai: "tinhHuong"; th: TinhHuong }
  | { loai: "excOn" } | { loai: "excOff" } | { loai: "che"; auto: boolean }
  | { loai: "kenh"; phim: "EXC.CH.SELECT" | "EXC.CH.OFF" | "CHANNEL ON" | "OTH.CH.ON" }
  | { loai: "quyen"; local: boolean } | { loai: "cosCont"; on: boolean } | { loai: "release" }
  | { loai: "reset"; giu: boolean }
  | { loai: "pDat"; huong: 1 | -1 } | { loai: "pDatSo"; mw: number } | { loai: "mvar" } | { loai: "qDatSo"; mvar: number } | { loai: "apLuoi"; kv: number; ghiLai?: boolean }
  | { loai: "ghBat"; k: GhKey; bat: boolean } | { loai: "suKien"; ten: SuKien } | { loai: "dungSuKien" }
  | { loai: "pss" } | { loai: "daKiemTra" } | { loai: "daSua" }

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
  ghi(s, noi, "EXC ON – Fire all: cầu chỉnh lưu mở hết, tự kích bằng từ dư")
}

function dapTu(s: TrangThaiKT, noi: Noi, ly_do: string) {
  s.choGen = false
  if (!s.excOn) return
  s.dangMoiTu = false; s.dapTu = true; s.tDap = 0
  ghi(s, noi, `${ly_do} – cầu chỉnh lưu đảo chiều, dập từ`)
}

// ---------- sự cố (GĐ35) ----------
/** ghi một thao tác sai vào thẻ Xử lý sự cố */
function saiSC(s: TrangThaiKT, nd: string) {
  if (!s.sc || s.sc.xong) return
  s.sc = { ...s.sc, sai: [...s.sc.sai, { t: s.t - s.sc.t0, nd }] }
  ghi(s, "Tự động", `Thao tác sai – ${nd}`, true)
}
/** tích xanh một bước; làm trước bước còn thiếu thì vẫn tích nhưng ghi sai thứ tự */
function danhDau(s: TrangThaiKT, k: string) {
  const sc = s.sc
  if (!sc || sc.xong) return
  const i = sc.buoc.findIndex((b) => b.k === k)
  if (i < 0 || sc.buoc[i].xong) return
  const thieu = sc.buoc.slice(0, i).find((b) => !b.xong)
  s.sc = { ...sc, buoc: sc.buoc.map((b, j) => (j === i ? { ...b, xong: true, t: s.t - sc.t0 } : b)) }
  if (thieu) saiSC(s, `Sai thứ tự: "${sc.buoc[i].ten}" làm trước "${thieu.ten}"`)
  if (s.sc!.buoc.every((b) => b.xong)) {
    s.sc = { ...s.sc!, xong: true }
    const n = s.sc.sai.length
    ghi(s, "Tự động", `Xử lý sự cố "${TEN_SU_KIEN[sc.loai]}" xong – ${n ? `Chưa đạt (${n} thao tác sai)` : "Đạt"}`, n > 0, "Xử lý xong")
  }
}
/** cắt 901 khi đang phát (sự cố): tốc độ vọt theo P lúc cắt */
function catMay901(s: TrangThaiKT, ts: TriSoKT, nd: string) {
  const a = Math.max(0, ((ts.scTocMax - 100) * s.p) / ts.pMax)
  ghi(s, "Tự động", `${nd} (P ${so(s.p, 0)} MW) – tốc độ vọt lên khoảng ${so(100 + a, 0)} %`, true)
  s.vot = a > 0.05 ? { t0: s.t, a } : null
  if (s.tach === "noVolt") { s.lenh = "noVolt"; s.choTuDong = false } else if (s.tach === "dung") s.lenh = "dung"
  s.mc901 = false; s.p = 0; s.pDat = 0; s.q = 0; s.iMF = 0; s.goc = 0; s.tach = null; s.mvar = false; s.mkt = null
  if (s.canhBao.length) s.canhBao = []
}
/** dòng qua cầu 1, cầu 2 (A) – hai cầu song song chia đều; hỏng cầu 1 thì cầu 2 gánh hết (F184) */
export function dongCau(s: TrangThaiKT): [number, number] {
  if (!s.excOn || (s.dangMoiTu && s.ufCau <= 0) || s.xaF02 || s.ie < 0.5 || s.cauHong >= 2) return [0, 0]
  return s.cauHong === 1 ? [0, s.ie] : [s.ie / 2, s.ie / 2]
}
/** % tốc độ vọt thêm ở thời điểm hiện tại */
function tocVot(s: TrangThaiKT, ts: TriSoKT) {
  if (!s.vot) return 0
  const el = s.t - s.vot.t0
  if (el < VOT_LEN) return s.vot.a * Math.sin((Math.PI / 2) * (el / VOT_LEN))
  const x = (el - VOT_LEN) / Math.max(ts.scTocVe, 1)
  if (x >= 1) { s.vot = null; return 0 }
  return s.vot.a * (1 - (3 * x * x - 2 * x * x * x))
}
function batDauSuCo(s: TrangThaiKT, ts: TriSoKT, ten: LoaiSC) {
  const TD = "Tự động" as const
  const tu = (m: string) => { ghi(s, TD, `Sự cố "${TEN_SU_KIEN[ten]}" ${m}`, true); return false }
  const dangPhat = s.mc901 && !s.tach && s.excOn && !s.dapTu
  if (s.sc && !s.sc.xong && !(ten === "cau2" && s.sc.loai === "cau1")) return tu(`chưa bắt đầu được: đang xử lý sự cố "${TEN_SU_KIEN[s.sc.loai]}"`)
  if (!dangPhat) return tu("chỉ dùng khi đã hòa lưới, đang có kích từ")
  if (ten === "kenh1" && (!s.auto || s.kenh !== 1 || s.hongK1)) return tu("cần AUTO, đang ở kênh 1")
  if (ten === "cau1" && s.cauHong > 0) return tu("chưa bắt đầu được: đang có cầu hỏng")
  if (ten === "cau2" && !(s.cauHong === 1 && !s.daSua)) return tu("chỉ dùng khi đang có một cầu hỏng chưa sửa")
  if ((ten === "apCao40" || ten === "nm78") && s.suKien) return tu("chưa bắt đầu được: đang có sự kiện khác")
  s.sc = { loai: ten, t0: s.t, buoc: BUOC_SC[ten].map(([k, t]) => ({ k, ten: t, xong: false })), sai: [], xong: false }
  s.giuPhim = 0
  ghi(s, TD, `Bắt đầu sự cố: ${TEN_SU_KIEN[ten]} (P ${so(s.p, 0)} MW)`, false, "Sự cố")
  if (ten === "kenh1") {
    s.hongK1 = true; s.daSua = false; s.loi = 120; s.kenh = 2
    ghi(s, TD, "Lỗi 120 – Machine PT fail: kênh 1 mất tín hiệu TU đo (EXC SYS PT FAILT) – tủ tự chuyển sang kênh 2, vẫn AUTO, không giật", true)
  } else if (ten === "cau1") {
    s.cauHong = 1; s.daSua = false; s.baoDong = "CONVERTER ALARM – CẦU 1"
    ghi(s, TD, "Báo động EXC SYS CONVERTER FAILT (Converter alarm – cầu 1): cầu 2 gánh toàn bộ dòng kích từ, tổ máy phát bình thường", true)
  } else if (ten === "cau2") {
    s.cauHong = 2; s.daSua = false; s.loi = 43; s.baoDong = null
    ghi(s, TD, "Lỗi 43 – Converter failure: mất cả hai cầu chỉnh lưu, kích từ dừng. EXC MAJOR FAULT TRIP: cắt 901, mở FCB, dừng tổ máy", true)
    s.excOn = false; s.dangMoiTu = false; s.dapTu = false; s.fcb = false; s.xaF02 = s.ie > 0.5
    s.hoa = false; s.choGen = false; s.choTuDong = false; s.lenh = "dung"
    catMay901(s, ts, "Cắt 901 do lỗi 43")
  } else if (ten === "loi106") {
    s.mat106 = true; s.daSua = false; s.loi = 106
    ghi(s, TD, "Lỗi 106 – OC1 inverse time: mất nguồn cấp cầu chỉnh lưu, kích từ dừng. EXC MAJOR FAULT TRIP: cắt 901, mở FCB, dừng tổ máy", true)
    s.excOn = false; s.dangMoiTu = false; s.dapTu = false; s.fcb = false; s.xaF02 = s.ie > 0.5
    s.hoa = false; s.choGen = false; s.choTuDong = false; s.lenh = "dung"
    catMay901(s, ts, "Cắt 901 do lỗi 106")
  } else if (ten === "nm78") {
    s.suKien = { loai: "nm78", t0: s.t }; s.truot78 = false
    s.truotTruoc = s.truot
    s.truot = { t0: s.t, p0: s.p, mau: [[0, s.ue, s.gocR >= 0 ? (s.gocR * 180) / Math.PI : NaN, s.pe, apHL(s)]], gocMax: 0 }
    ghi(s, TD, `Ngắn mạch ba pha trên đường dây 220 kV gần nhà máy: áp lưới còn ${so(NM_CON * 100, 0)} %, máy cắt đầu đường dây cắt chậm sau ${so(NM_T, 1)} s`, true)
  } else {
    // áp lưới vọt cao: kích từ khỏe; coi như bộ giới hạn thiếu kích từ không kịp giữ (giả lập để thấy 40 cắt)
    s.suKien = { loai: "apCao40", t0: s.t }
    ghi(s, TD, `Áp lưới vọt lên ${SC_AP} kV (giả lập mất tải phía 500 kV), giữ ${SC_AP_T} s – bộ giới hạn thiếu kích từ coi như không kịp giữ`, true)
  }
  return true
}
/** thao tác sai trước khi thực hiện (theo sự cố đang xử lý) */
function chamTruoc(s: TrangThaiKT, tt: ThaoTac) {
  const sc = s.sc
  if (!sc || sc.xong) return
  const L = tt.loai
  if ((sc.loai === "kenh1" || sc.loai === "cau1") && s.mc901 && (L === "noLoad" || L === "noVolt" || L === "standstill"))
    saiSC(s, `${L === "noLoad" ? "NO LOAD (tách lưới)" : L === "noVolt" ? "NO VOLT (tách lưới, dập từ)" : "Standstill (dừng máy)"} không cần – tổ máy vẫn phát bình thường`)
  if ((sc.loai === "cau2" || sc.loai === "loi106") && (L === "gen" || L === "noLoad" || L === "noVolt"))
    saiSC(s, `${L === "gen" ? "GEN" : L === "noLoad" ? "NO LOAD" : "NO VOLT"} khi còn lỗi ${sc.loai === "cau2" ? 43 : 106} – tổ máy phải dừng`)
  if (sc.loai === "nm78") {
    if (L === "standstill") saiSC(s, "Standstill – không cần dừng máy, kích từ vẫn tốt")
    if (L === "noVolt") saiSC(s, "NO VOLT – không cần dập từ, kích từ vẫn tốt")
  }
  if (sc.loai === "apCao40") {
    if (L === "gen" && s.suKien?.loai === "apCao40") saiSC(s, "GEN khi áp lưới còn cao")
    if (L === "standstill") saiSC(s, "Standstill – không cần dừng máy, kích từ vẫn tốt")
    if (L === "noVolt") saiSC(s, "NO VOLT – không cần dập từ, kích từ vẫn tốt")
  }
}
/** bước đúng sau khi thực hiện */
function chamSau(s0: TrangThaiKT, s: TrangThaiKT, tt: ThaoTac) {
  if (!s.sc || s.sc.xong) return
  if (tt.loai === "alarmReset" && !s0.local && (s0.loi != null || s0.baoDong)) danhDau(s, "ar")
  if (tt.loai === "kenh" && s0.kenh === 2 && s.kenh === 1) danhDau(s, "k1")
}
/** mô tả điều đã kiểm tra (ghi nhật ký khi bấm Đã kiểm tra) */
function moTaKiemTra(s: TrangThaiKT, ts: TriSoKT) {
  const sc = s.sc!
  if (sc.loai === "cau2" || sc.loai === "loi106") return `lỗi ${sc.loai === "cau2" ? 43 : 106}, 901 ${s.mc901 ? "đóng" : "đã mở"}, FCB ${s.fcb ? "đóng" : "đã mở"}, tốc độ ${so(s.toc, 0)} %`
  if (sc.loai === "nm78") return `bảo vệ 78 đã cắt 901${sc.t40 != null ? ` (sau ${so(sc.t40, 2)} s từ lúc ngắn mạch)` : ""}, FCB đóng, kích từ còn, F02 đã dẫn, điện áp đầu cực ${so((ts.uDm * s.u) / 100, 2)} kV, tốc độ ${so(s.toc, 0)} %`
  if (sc.loai === "apCao40") return `bảo vệ 40 đã cắt 901${sc.t40 != null ? ` (sau ${so(sc.t40, 1)} s)` : ""}, FCB đóng, kích từ còn, điện áp đầu cực ${so((ts.uDm * s.u) / 100, 2)} kV, tốc độ ${so(s.toc, 0)} %`
  return `U ${so((ts.uDm * s.u) / 100, 2)} kV, P ${so(s.pe, 0)} MW, Q ${so(s.q, 0)} MVAr ổn định${s.cauHong === 1 ? ", chạy 1 cầu" : `, kênh ${s.kenh}`}`
}

export function thaoTac(s0: TrangThaiKT, tt: ThaoTac, ts: TriSoKT): TrangThaiKT {
  const s: TrangThaiKT = { ...s0 }
  const TT = "Trung tâm" as const, TU = "Tủ" as const
  chamTruoc(s, tt)
  switch (tt.loai) {
    case "noLoad": {
      if (!s.mc901 && (s.cauHong >= 2 || s.mat106)) { ghi(s, TT, `NO LOAD không thực hiện: ${s.mat106 ? "lỗi 106 – mất nguồn cấp cầu chỉnh lưu" : "lỗi 43 – mất cả hai cầu chỉnh lưu"}`, true); break }
      if (s.mc901) {
        if (s.tach) { ghi(s, TT, "NO LOAD – đang tách lưới"); break }
        s.tach = "noLoad"; s.pDat = 0; s.giuPhim = 0
        ghi(s, TT, "Lệnh NO LOAD – giảm P và Q về gần 0 rồi cắt 901")
        break
      }
      if (s.hoa) { s.hoa = false; s.choDong = -1; ghi(s, TT, "Lệnh NO LOAD – dừng hòa đồng bộ") ; break }
      if (s.choGen) { s.choGen = false; ghi(s, TT, "Lệnh NO LOAD – bỏ hòa lưới, dừng ở không tải"); break }
      ghi(s, TT, "Lệnh NO LOAD – khởi động tổ máy H1 tới không tải")
      s.lenh = "noLoad"
      if (s.local) ghi(s, "Tự động", "Tủ kích từ đang ở LOCAL – kích từ chờ thao tác tại tủ")
      else if (s.excOn && !s.dapTu) ghi(s, "Tự động", "Kích từ đang bật")
      else s.choTuDong = true
      break
    }
    case "noVolt": {
      if (s.mc901) {
        // như thực tế: đang phát bấm NO VOLT thì tự giảm P, Q, cắt 901, dập từ, tuabin giữ tốc độ
        if (s.tach === "noVolt") { ghi(s, TT, "NO VOLT – đang tách lưới"); break }
        s.tach = "noVolt"; s.pDat = 0; s.giuPhim = 0
        ghi(s, TT, "Lệnh NO VOLT – giảm P và Q về gần 0, cắt 901, rồi dập từ (tuabin giữ tốc độ định mức)")
        break
      }
      if (s.cauHong >= 2 || s.mat106) { ghi(s, TT, `NO VOLT không thực hiện: lỗi ${s.mat106 ? 106 : 43} – tổ máy đang dừng sau sự cố`, true); break }
      if (s.hoa) { s.hoa = false; s.choDong = -1; ghi(s, "Tự động", "Dừng hòa đồng bộ") }
      ghi(s, TT, "Lệnh NO VOLT – tuabin giữ tốc độ định mức, không kích từ")
      s.lenh = "noVolt"; s.choTuDong = false
      dapTu(s, "Tự động", "NO VOLT")
      break
    }
    case "standstill": {
      if (s.mc901) {
        if (s.tach === "dung") { ghi(s, TT, "Standstill – đang tách lưới để dừng máy"); break }
        s.tach = "dung"; s.pDat = 0; s.giuPhim = 0
        ghi(s, TT, "Lệnh Standstill – giảm P và Q về gần 0, cắt 901, rồi dập từ và dừng tổ máy")
        break
      }
      if (s.hoa) { s.hoa = false; s.choDong = -1; ghi(s, "Tự động", "Dừng hòa đồng bộ") }
      ghi(s, TT, "Lệnh Standstill – dừng tổ máy")
      s.lenh = "dung"; s.choTuDong = false
      dapTu(s, "Tự động", "Standstill")
      break
    }
    case "gen": {
      if (s.mc901) { ghi(s, TT, "GEN – tổ máy đang nối lưới"); break }
      if (s.hoa) { ghi(s, TT, "GEN – đang hòa đồng bộ"); break }
      if (s.choGen) { ghi(s, TT, "GEN – đang lên máy, tới không tải sẽ tự hòa"); break }
      const thieu: string[] = []
      if (s.suKien) thieu.push("đang có sự kiện")
      if (s.local) thieu.push("tủ kích từ đang ở LOCAL")
      if (!s.auto) thieu.push("AVR đang ở MANUAL")
      if (s.loi != null) thieu.push("còn lỗi chưa xóa")
      if (thieu.length) { ghi(s, TT, `GEN không thực hiện: ${thieu.join("; ")}`, true); break }
      if (!(s.excOn && !s.dangMoiTu && !s.dapTu && s.toc >= 99.5 && s.u >= 90 && s.lenh === "noLoad")) {
        // chưa không tải: tự chạy NO VOLT → NO LOAD rồi hòa (như lệnh GEN thật)
        s.choGen = true
        ghi(s, TT, "Lệnh GEN – tự động lên máy: NO VOLT → NO LOAD → hòa đồng bộ")
        if (s.lenh !== "noLoad") s.lenh = "noLoad"
        if (!(s.excOn && !s.dapTu) && !s.choTuDong) s.choTuDong = true
        break
      }
      s.hoa = true; s.choDong = -1; s.hoaKhop = 0
      ghi(s, TT, `Lệnh GEN – bắt đầu hòa đồng bộ (áp lưới ${so(s.apLuoi)} kV)`)
      break
    }
    case "pDat": {
      if (!s.mc901) { ghi(s, TT, "P settings – chỉ dùng khi đã hòa lưới"); break }
      if (s.tach) { ghi(s, TT, "P settings – đang tách lưới"); break }
      const moi = Math.min(ts.pMax, Math.max(0, s.pDat + tt.huong * 5))
      if (moi === s.pDat) ghi(s, TT, `P settings đã ở giới hạn ${so(moi)} MW`)
      else { s.pDat = moi; ghi(s, TT, `P settings ${so(moi)} MW`) }
      break
    }
    case "pDatSo": {
      if (!s.mc901) { ghi(s, TT, "P settings – chỉ dùng khi đã hòa lưới"); break }
      if (s.tach) { ghi(s, TT, "P settings – đang tách lưới"); break }
      if (!Number.isFinite(tt.mw) || tt.mw < 0 || tt.mw > ts.pMax) { ghi(s, TT, `P settings không nhận: ngoài dải 0–${so(ts.pMax, 0)} MW`, true); break }
      const moi = Math.round(tt.mw)
      if (moi === s.pDat) break
      s.pDat = moi; ghi(s, TT, `P settings ${so(moi, 0)} MW`)
      break
    }
    case "mvar": {
      if (s.mvar) { s.mvar = false; ghi(s, TT, "MVar control off – AVR giữ áp ở điểm đặt đang có"); break }
      const thieu: string[] = []
      if (!s.mc901 || s.tach) thieu.push("chỉ dùng khi đã hòa lưới")
      if (s.local) thieu.push("tủ kích từ đang ở LOCAL")
      if (!s.auto) thieu.push("AVR đang ở MANUAL")
      if (thieu.length) { ghi(s, TT, `MVar control on không thực hiện: ${thieu.join("; ")}`, true); break }
      s.mvar = true; s.mvarBien = false
      s.qDat = Math.min(ts.qMax, Math.max(ts.qMin, Math.round(s.q)))
      ghi(s, TT, `MVar control on – giữ Q, Q đặt ${so(s.qDat, 0)} MVAr (lấy bằng Q đang có)`)
      break
    }
    case "qDatSo": {
      if (!s.mvar) { ghi(s, TT, "Q settings – bật MVar control on trước"); break }
      if (!Number.isFinite(tt.mvar) || tt.mvar < ts.qMin || tt.mvar > ts.qMax) { ghi(s, TT, `Q settings không nhận: ngoài dải ${so(ts.qMin, 0)} đến ${so(ts.qMax, 0)} MVAr`, true); break }
      const moi = Math.round(tt.mvar)
      if (moi === s.qDat) break
      s.qDat = moi; s.mvarBien = false; ghi(s, TT, `Q settings ${so(moi, 0)} MVAr`)
      break
    }
    case "pss": {
      if (s.local) { sai(s, TT, "PSS on/off"); break }
      s.pssBat = !s.pssBat
      if (!s.pssBat) { s.pssTd = false; s.pssT = 0; s.pssRa = 0; ghi(s, TT, "PSS off – tắt bộ ổn định hệ thống điện") }
      else {
        const ly = pssThieu(s, ts)
        ghi(s, TT, `PSS on – bật bộ ổn định hệ thống điện${ly ? ` (đang khóa: ${ly})` : ` (vào làm việc sau ${so(ts.pssTOn, 0)} s)`}`)
      }
      break
    }
    case "ghBat": {
      if (s.ghBat[tt.k] === tt.bat) break
      s.ghBat = { ...s.ghBat, [tt.k]: tt.bat }
      ghi(s, TU, `${tt.bat ? "Bật" : "Tắt"} bộ giới hạn ${TEN_GH[tt.k]}`)
      break
    }
    case "suKien": {
      if (s.suKien) { ghi(s, "Tự động", `Đang có sự kiện "${TEN_SU_KIEN[s.suKien.loai]}" – bấm Dừng sự kiện trước`); break }
      if (SK_SC.includes(tt.ten)) { batDauSuCo(s, ts, tt.ten as LoaiSC); break }
      if (SK_PSS.includes(tt.ten)) {
        if (!s.mc901 || s.tach || !s.auto || !s.excOn) { ghi(s, "Tự động", `Sự kiện "${TEN_SU_KIEN[tt.ten]}" chỉ dùng khi đã hòa lưới, AUTO`, true); break }
      } else if (tt.ten !== "tan") {
        if (!s.mc901 || s.tach) { ghi(s, "Tự động", `Sự kiện "${TEN_SU_KIEN[tt.ten]}" chỉ dùng khi đã hòa lưới`, true); break }
      } else if (s.mc901 || s.hoa || !s.auto || !(s.excOn && !s.dangMoiTu && !s.dapTu && s.lenh === "noLoad" && s.pha >= 1)) {
        ghi(s, "Tự động", `Sự kiện "${TEN_SU_KIEN.tan}" chỉ dùng khi không tải, 901 mở, AUTO`, true); break
      }
      s.suKien = { loai: tt.ten, t0: s.t }
      if (SK_PSS.includes(tt.ten)) {
        s.daoTruoc = s.dao
        s.dao = { loai: tt.ten, t0: s.t, dai: tt.ten === "buoc" ? 2 * SK_BUOC_T : 10, p0: s.p, pss: pssTrangThai(s, ts), mau: [[0, s.pe - s.p]] }
        const nd = tt.ten === "xung" ? `Xung điện áp: điểm đặt +${SK_XUNG} % trong ${so(SK_XUNG_T * 1000)} ms`
          : tt.ten === "buoc" ? `Bước điện áp: điểm đặt +${SK_BUOC} % giữ ${SK_BUOC_T} s rồi về`
          : `Sự cố lưới thoáng qua: áp lưới còn ${so(ts.skSut)} % (${so((s.apLuoi * ts.skSut) / 100)} kV) trong ${so(SK_THOANG_T * 1000)} ms`
        ghi(s, "Tự động", `Bắt đầu sự kiện: ${nd} (PSS ${pssTrangThai(s, ts)})`, false, "Sự kiện")
        break
      }
      const nd = tt.ten === "sut" ? `Sụt áp lưới còn 60 % (${so(SK_SUT * ts.uLuoiChuan)} kV) trong ${SK_SUT_T} s`
        : tt.ten === "cao" ? `Áp lưới lên ${SK_CAO} kV trong ${SK_CAO_T} s` : `Tần số thấp khi không tải (tốc độ xuống ${100 - SK_TAN} %, giữ ${SK_TAN_GIU} s)`
      ghi(s, "Tự động", `Bắt đầu sự kiện: ${nd}`, false, "Sự kiện")
      break
    }
    case "dungSuKien": {
      if (!s.suKien) break
      if (s.suKien.loai === "tan") {
        // đang giảm hoặc giữ: chuyển sang pha lên lại
        const el = s.t - s.suKien.t0
        if (el < SK_TAN + SK_TAN_GIU) s.suKien = { loai: "tan", t0: s.t - (SK_TAN + SK_TAN_GIU) - (SK_TAN - s.tocSK) }
        ghi(s, "Tự động", "Dừng sự kiện – tốc độ lên lại 100 %")
      } else ketThucSuKien(s, ts, "Dừng sự kiện")
      break
    }
    case "apLuoi": {
      if (s.apSK != null) break
      s.apLuoi = tt.kv
      if (tt.ghiLai) ghi(s, "Tự động", `Áp lưới 220 kV đổi thành ${so(tt.kv)} kV`)
      break
    }
    case "khoa": ghi(s, TT, tt.ten.startsWith("COS-PHI") ? `${tt.ten} – không dùng ở Đồng Nai 4` : `${tt.ten} – dùng ở các đợt sau, chưa làm được`); break
    case "alarmReset": {
      if (s.local) { sai(s, TT, "Alarm reset"); break }
      if (s.loi == null && !s.baoDong) { ghi(s, TT, "Alarm reset – không có lỗi"); break }
      if (s.hongK1 || s.cauHong > 0 || s.mat106) {
        // thiết bị còn hỏng: chỉ xác nhận báo động, lỗi còn tới khi sửa xong và Reset tại LCP
        if (s.loi === 107) s.loi = 120
        ghi(s, TT, `Alarm reset – đã xác nhận báo động (${s.loi != null ? `lỗi ${s.loi}` : s.baoDong}); lỗi còn tới khi sửa xong và Reset tại LCP`)
        break
      }
      ghi(s, TT, `Alarm reset – đã xóa ${s.loi != null ? `lỗi ${s.loi}` : `báo động ${s.baoDong}`}`); s.loi = null; s.baoDong = null
      break
    }
    case "avrAuto": {
      if (s.local) { sai(s, TT, "AVR auto"); break }
      if (s.hoa) { ghi(s, TT, "AVR auto – không chuyển chế độ khi đang hòa đồng bộ"); break }
      s.auto = !s.auto
      ghi(s, TT, s.auto ? "AVR auto – chuyển sang tự động (giữ điện áp)" : "AVR auto – chuyển sang bằng tay (giữ dòng kích từ)")
      break
    }
    case "che": {
      if (!s.local) { sai(s, TU, tt.auto ? "AUTO" : "MANUAL"); break }
      if (s.auto === tt.auto) { ghi(s, TU, `${tt.auto ? "AUTO" : "MANUAL"} – đang ở chế độ này`); break }
      if (s.hoa) { ghi(s, TU, "Không chuyển chế độ khi đang hòa đồng bộ"); break }
      s.auto = tt.auto
      ghi(s, TU, tt.auto ? "AUTO – chuyển sang tự động (giữ điện áp), không giật" : "MANUAL – chuyển sang bằng tay (giữ dòng kích từ), không giật")
      break
    }
    case "tangGiam": {
      const ten = tt.noi === "Tủ" ? (tt.huong > 0 ? "RAISE" : "LOWER") : (tt.huong > 0 ? "▲" : "▼")
      if (tt.noi === "Tủ" ? !s.local : s.local) { sai(s, tt.noi, ten); break }
      if (!s.excOn || s.dangMoiTu || s.dapTu) { ghi(s, tt.noi, `${ten} – chưa có kích từ, không đổi điểm đặt`); break }
      if (s.hoa) { ghi(s, tt.noi, `${ten} – bộ hòa đồng bộ đang chỉnh điện áp`); break }
      if (s.tach) { ghi(s, tt.noi, `${ten} – đang tách lưới`); break }
      if (s.mvar && tt.noi === "Trung tâm") {
        const moi = Math.min(ts.qMax, Math.max(ts.qMin, s.qDat + tt.huong * ts.qBuoc))
        if (moi === s.qDat) ghi(s, tt.noi, `${ten} – Q đặt đã ở giới hạn ${so(moi, 0)} MVAr`)
        else { s.qDat = moi; s.mvarBien = false; ghi(s, tt.noi, `${ten} – Q đặt ${so(moi, 0)} MVAr`) }
        break
      }
      const b = s.mc901 ? ts.buocLuoi : ts.buoc
      if (s.auto) {
        const moi = Math.round(Math.min(ts.spMax, Math.max(ts.spMin, s.diemDat + tt.huong * b)) * 1000) / 1000
        if (moi === s.diemDat) ghi(s, tt.noi, `${ten} – điểm đặt đã ở giới hạn ${so(s.diemDat, 0)} %`)
        else { s.diemDat = moi; ghi(s, tt.noi, `${ten} – điểm đặt điện áp ${so(moi, 2)} %`) }
      } else {
        const [iMin, iMax] = gioiHanDong(ts, s)
        // khi nối lưới: một lần bấm đổi dòng tương đương đổi điểm đặt áp buocLuoi % tại điểm làm việc hiện tại
        const dI = s.mc901
          ? Math.abs(diemLuoi(ts, s.u / 100 + ts.buocLuoi / 100, ugPu(s, ts), s.p / ts.sDm).ie - diemLuoi(ts, s.u / 100, ugPu(s, ts), s.p / ts.sDm).ie)
          : (ts.buoc / 100) * dongKhongTai(ts)
        const moi = Math.min(iMax, Math.max(iMin, s.diemDatDong + tt.huong * dI))
        if (Math.abs(moi - s.diemDatDong) < 1e-9) ghi(s, tt.noi, `${ten} – điểm đặt dòng đã ở giới hạn`)
        else { s.diemDatDong = moi; ghi(s, tt.noi, `${ten} – điểm đặt dòng kích từ ${so(moi, 1)} A`) }
      }
      break
    }
    case "giu": {
      if (tt.huong !== 0 && (!s.local || !s.excOn || s.dangMoiTu || s.dapTu || s.hoa || s.tach)) break
      s.giuPhim = tt.huong
      break
    }
    case "fcb": {
      if (s.fcb && s.mc901) { ghi(s, s.local ? TU : TT, "Không cắt FCB khi đang nối lưới (mất kích từ – tình huống sự cố làm ở đợt sau)", true); break }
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
      s.q13 = !s.q13; s.q13Tu = false
      ghi(s, TU, s.q13 ? "Đóng Q13 bằng tay – nguồn mồi từ một chiều (ắc quy)" : "Mở Q13 bằng tay")
      break
    }
    case "tinhHuong": {
      // đổi tình huống giữ nguyên tổ máy; chỉ có tác dụng ở lần kích từ tới (từ dư, nguồn mồi)
      if (tt.th === s.tinhHuong) break
      s.tinhHuong = tt.th
      const TEN: Record<TinhHuong, string> = { bt: "Bình thường", duYeu: "Từ dư yếu", matDC: "Từ dư yếu, mất nguồn DC", mt: "Mồi từ thất bại" }
      ghi(s, "Tự động", `Đổi tình huống: ${TEN[tt.th]} – áp dụng ở lần kích từ tới${s.excOn ? " (đang có kích từ: bấm NO VOLT để dập từ rồi NO LOAD lại để thử)" : ""}`)
      break
    }
    case "cMoi": {
      s.cMoi = !s.cMoi; s.cMoiTu = false
      ghi(s, TU, s.cMoi ? "Đóng công tắc mồi từ bằng tay" : "Mở công tắc mồi từ bằng tay")
      break
    }
    case "q03": {
      s.q03 = !s.q03
      ghi(s, TU, s.q03 ? "Đóng Q03 bằng tay – nguồn mồi từ xoay chiều (T03 → V01)" : "Mở Q03 bằng tay")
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
      if (s.mc901) { ghi(s, TU, "EXC.OFF không thực hiện: cần tách lưới trước", true); break }
      dapTu(s, TU, "EXC.OFF")
      break
    }
    case "kenh": {
      if (!s.local) { sai(s, TU, tt.phim); break }
      if (s.kenh === 2 && s.hongK1 && (tt.phim === "OTH.CH.ON" || tt.phim === "EXC.CH.SELECT")) {
        s.loi = 107
        ghi(s, TU, `${tt.phim} – Lỗi 107 – CH transfer failed: kênh 1 còn lỗi 120 (Machine PT fail), vẫn ở kênh 2`, true)
        saiSC(s, "Chuyển về kênh 1 khi lỗi còn – lỗi 107")
        break
      }
      if (tt.phim === "OTH.CH.ON") { s.kenh = s.kenh === 1 ? 2 : 1; ghi(s, TU, `OTH.CH.ON – chuyển sang kênh ${s.kenh}, không giật (kênh dự phòng luôn bám theo)`) }
      else if (tt.phim === "EXC.CH.OFF") ghi(s, TU, s.excOn ? `EXC.CH.OFF – không tắt được kênh ${s.kenh} khi đang kích từ` : `EXC.CH.OFF – kênh ${s.kenh} tắt, bấm CHANNEL ON để bật lại`)
      else ghi(s, TU, `${tt.phim} – kênh ${s.kenh} đang được chọn`)
      break
    }
    case "quyen": {
      if (s.local === tt.local) { ghi(s, TU, `${tt.local ? "LOCAL" : "REMOTE"} CONTR. – đang ở ${tt.local ? "LOCAL" : "REMOTE"}`); break }
      s.local = tt.local; s.choTuDong = false; s.giuPhim = 0
      if (s.hoa && tt.local) { s.hoa = false; s.choDong = -1; ghi(s, "Tự động", "Chuyển LOCAL – dừng hòa đồng bộ") }
      ghi(s, TU, tt.local ? "LOCAL CONTR. – điều khiển tại tủ" : "REMOTE CONTR. – điều khiển từ máy tính trung tâm")
      break
    }
    case "cosCont": ghi(s, TU, `Cos.Cont.${tt.on ? "ON" : "OFF"} – giữ cos φ làm ở đợt sau`); break
    case "release": ghi(s, TU, "RELEASE – không có tác dụng ở chế độ này"); break
    case "reset": {
      const hong = s.hongK1 || s.cauHong > 0 || s.mat106
      if (s.loi == null && !s.baoDong && !hong) { ghi(s, TU, "Reset – không có lỗi"); break }
      const ten = s.loi != null ? `lỗi ${s.loi}` : s.baoDong ? `báo động ${s.baoDong}` : "báo động"
      if (!tt.giu) { ghi(s, TU, `Reset ngắn: chỉ xóa hiển thị; ${ten} trong bộ xử lý vẫn còn – giữ phím hơn 1 s`); break }
      if (hong && !s.daSua) { ghi(s, TU, `Reset – ${ten} vẫn còn: thiết bị chưa sửa xong, không xóa được`, true); break }
      if (hong) {
        const ve = s.hongK1 ? "kênh 1 sẵn sàng, chuyển về được" : s.mat106 ? "nguồn cấp cầu chỉnh lưu sẵn sàng" : s.cauHong === 1 ? "trở lại 2 cầu làm việc song song" : "hai cầu chỉnh lưu sẵn sàng"
        s.hongK1 = false; s.cauHong = 0; s.mat106 = false; s.daSua = false
        ghi(s, TU, `Reset (giữ hơn 1 s) – đã xóa ${ten}; ${ve}`); s.loi = null; s.baoDong = null
        danhDau(s, "rs")
        break
      }
      ghi(s, TU, `Reset (giữ hơn 1 s) – đã xóa ${ten}`); s.loi = null; s.baoDong = null
      break
    }
    case "daKiemTra": {
      if (!s.sc || s.sc.xong) { ghi(s, TT, "Đã kiểm tra – không có sự cố đang xử lý"); break }
      if ((s.sc.loai === "apCao40" || s.sc.loai === "nm78") && s.mc901) { saiSC(s, `Xác nhận khi bảo vệ ${s.sc.loai === "nm78" ? 78 : 40} chưa tác động (901 còn đóng)`); break }
      ghi(s, TT, `Đã kiểm tra – ${moTaKiemTra(s, ts)}`)
      danhDau(s, "kt")
      break
    }
    case "daSua": {
      if (!(s.hongK1 || s.cauHong > 0 || s.mat106)) { ghi(s, TT, "Đã sửa xong – không có thiết bị hỏng"); break }
      if (s.daSua) { ghi(s, TT, "Đã sửa xong – thợ đã sửa, chờ Reset tại LCP"); break }
      s.daSua = true
      ghi(s, "Tự động", `Thợ sửa chữa báo đã sửa xong ${s.hongK1 ? "mạch TU đo kênh 1" : s.mat106 ? "nguồn cấp cầu chỉnh lưu" : s.cauHong > 1 ? "hai cầu chỉnh lưu" : "cầu chỉnh lưu 1"} – Reset tại LCP (giữ hơn 1 s) để xóa lỗi`)
      danhDau(s, "sua")
      break
    }
  }
  chamSau(s0, s, tt)
  return s
}

// ---------- bộ giới hạn (GĐ32) ----------
function ketThucSuKien(s: TrangThaiKT, ts: TriSoKT, ly_do = "Hết sự kiện") {
  if (!s.suKien) return
  const loai = s.suKien.loai
  s.suKien = null; s.apSK = null; s.tocSK = 0; s.datSK = 0
  if (loai === "xung" || loai === "buoc") { ghi(s, "Tự động", `${ly_do} – điểm đặt điện áp trở về ${so(s.diemDat, 1)} %`); return }
  if (loai === "thoang" || loai === "nm78") { ghi(s, "Tự động", `${ly_do} – áp lưới phục hồi ${so(s.apLuoi)} kV`, false, loai === "nm78" ? "Hết ngắn mạch" : undefined); return }
  ghi(s, "Tự động", loai === "tan" ? `${ly_do} – tốc độ về 100 %` : `${ly_do} – áp lưới trở về ${so(s.apLuoi)} kV`, false, "Hết sự kiện")
  void ts
}

/** sự kiện theo thời gian: đặt áp lưới hoặc giảm tốc độ */
function chaySuKien(s: TrangThaiKT, ts: TriSoKT) {
  const sk = s.suKien
  if (!sk) return
  const el = s.t - sk.t0
  if (sk.loai === "nm78") {
    s.apSK = s.apLuoi * NM_CON
    if (el >= NM_T - 1e-9) ketThucSuKien(s, ts, "Máy cắt đầu đường dây đã cắt ngắn mạch")
    return
  }
  if (sk.loai === "apCao40") {
    s.apSK = SC_AP
    if (el >= SC_AP_T) ketThucSuKien(s, ts)
    return
  }
  if (SK_PSS.includes(sk.loai)) {
    if (!s.mc901) { ketThucSuKien(s, ts); return }
    const dai = sk.loai === "xung" ? SK_XUNG_T : sk.loai === "buoc" ? SK_BUOC_T : SK_THOANG_T
    if (el > dai + 1e-9) { ketThucSuKien(s, ts); return }
    if (sk.loai === "thoang") s.apSK = (s.apLuoi * ts.skSut) / 100
    else s.datSK = sk.loai === "xung" ? SK_XUNG : SK_BUOC
  } else if (sk.loai === "sut" || sk.loai === "cao") {
    if (!s.mc901) { ketThucSuKien(s, ts); return }
    s.apSK = sk.loai === "sut" ? SK_SUT * ts.uLuoiChuan : SK_CAO
    if (el >= (sk.loai === "sut" ? SK_SUT_T : SK_CAO_T)) ketThucSuKien(s, ts)
  } else {
    if (s.mc901 || s.lenh !== "noLoad") { ketThucSuKien(s, ts); return }
    s.tocSK = el < SK_TAN ? el : el < SK_TAN + SK_TAN_GIU ? SK_TAN : Math.max(0, SK_TAN - (el - SK_TAN - SK_TAN_GIU))
    if (el >= 2 * SK_TAN + SK_TAN_GIU) ketThucSuKien(s, ts)
  }
}

/** nhiệt tích lũy và mức giới hạn của bộ dòng kích từ lớn nhất và bộ stator */
function chayNhiet(s: TrangThaiKT, ts: TriSoKT, dt: number) {
  // rotor
  const xr = s.ie / ts.ieDm, thr = ts.ghIeTh / 100, mxr = ts.ghIeMax / 100
  const tangR = xr > thr + 1e-6
  if (tangR) {
    if (!s.tangR && s.nhietR <= 0) ghi(s, "Tự động", `Giới hạn dòng kích từ: bắt đầu tích nhiệt (Ie ${so(s.ie)} A > ${so(thr * ts.ieDm)} A)`)
    s.nhietR = Math.min(1, s.nhietR + dt / tQua(xr, thr, mxr, ts.ghIeT))
  } else s.nhietR = Math.max(0, s.nhietR - dt / ts.ghIeNguoi)
  s.tangR = tangR
  if (!s.nongR && s.nhietR >= 1) {
    s.nongR = true
    ghi(s, "Tự động", `Giới hạn dòng kích từ: đủ nhiệt – hạ mức về ${so(thr * ts.ieDm)} A${s.ghBat.r ? "" : " (bộ đang tắt – không giới hạn)"}`, false, "Đủ nhiệt rotor")
  }
  if (s.nongR && s.nhietR <= 0) { s.nongR = false; ghi(s, "Tự động", `Giới hạn dòng kích từ: hết nhiệt – trả trần ${so(mxr * ts.ieDm)} A`) }
  else if (s.nongR && s.ieCan < thr * ts.ieDm - 1) {
    // hết nguyên nhân quá dòng: trả trần, nhiệt còn và nguội dần (lần sau thời gian ở trần ngắn hơn)
    s.nongR = false
    ghi(s, "Tự động", `Giới hạn dòng kích từ: hết quá dòng – trả trần ${so(mxr * ts.ieDm)} A (nhiệt còn ${so(s.nhietR * 100)} %, đang nguội)`)
  }
  if (!s.nongR && !tangR && s.nhietR <= 0 && s.daNhietR) { s.daNhietR = false; ghi(s, "Tự động", "Giới hạn dòng kích từ: đã nguội hết") }
  if (s.nongR) s.daNhietR = true
  s.mucR += ((s.nongR ? thr : mxr) * ts.ieDm - s.mucR) * Math.min(1, dt / ts.ghIeTc)
  // stator
  const xs = s.mc901 ? s.iMF / ts.iDm : 0, ths = ts.ghITh / 100, mxs = ts.ghIEq / 100
  const tangS = xs > ths + 1e-6
  if (tangS) {
    if (!s.tangS && s.nhietS <= 0) ghi(s, "Tự động", `Giới hạn dòng stator: bắt đầu tích nhiệt (I ${so(s.iMF)} A > ${so(ths * ts.iDm)} A)`)
    s.nhietS = Math.min(1, s.nhietS + dt / tQua(xs, ths, mxs, ts.ghIT))
  } else s.nhietS = Math.max(0, s.nhietS - dt / ts.ghINguoi)
  s.tangS = tangS
  if (!s.nongS && s.nhietS >= 1) {
    s.nongS = true
    if (!s.ghBat.s) ghi(s, "Tự động", "Giới hạn dòng stator: đủ nhiệt (bộ đang tắt – không giới hạn)", false, "Đủ nhiệt stator")
  }
  if (s.nongS && s.nhietS <= 0) { s.nongS = false; ghi(s, "Tự động", "Giới hạn dòng stator: hết nhiệt – trả mức 332 %") }
  else if (s.nongS && (!s.mc901 || s.iCan < ths - 1e-3)) {
    s.nongS = false
    ghi(s, "Tự động", `Giới hạn dòng stator: hết quá dòng – trả mức 332 % (nhiệt còn ${so(s.nhietS * 100)} %, đang nguội)`)
  }
  if (!s.nongS && !tangS && s.nhietS <= 0 && s.daNhietS) { s.daNhietS = false; ghi(s, "Tự động", "Giới hạn dòng stator: đã nguội hết") }
  if (s.nongS) s.daNhietS = true
  s.mucS += ((s.nongS ? ths : MUC_S_TRAN) - s.mucS) * Math.min(1, dt / ts.ghITc)
}

/** cập nhật cờ "đang giới hạn" (giữ thêm 1 s cho khỏi nhấp nháy) và ghi nhật ký khi vào / ra */
function capNhatDang(s: TrangThaiKT, ts: TriSoKT, act: Record<GhKey, boolean>, dt: number, them: { qm?: number; satS?: boolean }) {
  const cho = { ...s.ghCho }, dang = { ...s.ghDang }
  for (const k of GH_KEYS) {
    cho[k] = act[k] ? 1 : Math.max(0, cho[k] - dt)
    const moi = cho[k] > 0
    if (moi === dang[k]) continue
    dang[k] = moi
    if (moi) {
      const nd = k === "r" ? (s.nongR ? `Giới hạn dòng kích từ làm việc: giữ Ie ≤ ${so(s.mucR)} A` : `Giới hạn dòng kích từ làm việc: giữ ở trần ${so(s.mucR)} A`)
        : k === "s" ? (s.nongS ? `Giới hạn dòng stator: đủ nhiệt – kéo Q về (I ${so(s.iMF)} A > ${so((ts.ghITh / 100) * ts.iDm)} A)` : `Giới hạn dòng stator làm việc: kéo Q về (I ${so(s.iMF)} A)`)
        : k === "u" ? `Giới hạn thiếu kích từ Q(P) làm việc: giữ Q ≥ ${so((them.qm ?? 0) * ts.sDm)} MVAr`
        : k === "m" ? `Giới hạn dòng kích từ nhỏ nhất làm việc: giữ Ie ≥ ${so((ts.ghIeMin / 100) * ts.ieDm)} A`
        : `Giới hạn V/Hz làm việc: ${so((50 * s.toc) / 100, 1)} Hz, điện áp tối đa ${so(s.uVhz, 1)} %`
      ghi(s, "Tự động", nd, false, `${TEN_GH[k]} làm việc`)
    } else {
      ghi(s, "Tự động", `Giới hạn ${TEN_GH[k] === "V/Hz" ? "V/Hz" : TEN_GH[k].charAt(0).toLowerCase() + TEN_GH[k].slice(1)} thôi làm việc`, false, `${TEN_GH[k]} thôi`)
      if (k === "s") s.satS = false
    }
  }
  if (dang.s && them.satS && !s.satS) { s.satS = true; ghi(s, "Tự động", "Bộ stator không kéo Q thêm được – sát giới hạn ổn định") }
  s.ghCho = cho; s.ghDang = dang
}

/** các bộ giới hạn khi nối lưới, AUTO: sửa dòng kích từ đặt iRef0 của AVR */
function apGioiHan(s: TrangThaiKT, ts: TriSoKT, iRef0: number, ug: number, P: number, mep: [number, number]) {
  const act = tatCa(false)
  const ut = Math.max(s.u / 100, 0.05), Q = s.q / ts.sDm
  let iRef = iRef0, satS = false, qm: number | undefined
  // nhóm quá kích từ: lấy nhỏ nhất
  // chỉ báo "đang giới hạn" khi dòng thật đã tới gần mức (lúc dòng còn đang lên thì trần áp kích từ là giới hạn)
  if (s.ghBat.r && iRef > s.mucR) { iRef = s.mucR; act.r = s.ie >= 0.98 * s.mucR }
  if (s.ghBat.s && Q >= 0 && s.mucS < MUC_S_TRAN - 1e-3) {
    const [iS, toi] = ieTheoI(ts, s.mucS, 1, ug, P, mep)
    if (iRef > iS + 0.01) { iRef = iS; act.s = true; satS = !toi }
  }
  // nhóm thiếu kích từ: lấy lớn nhất, ưu tiên
  if (s.ghBat.s && Q < 0 && s.mucS < MUC_S_TRAN - 1e-3) {
    const [iS] = ieTheoI(ts, s.mucS, -1, ug, P, mep)
    if (iRef < iS - 0.01) { iRef = iS; act.s = true }
  }
  void ut
  if (s.ghBat.u && s.suKien?.loai !== "apCao40") {
    qm = qpGioiHan(ts, P, ut)
    const [iU] = ieTheoQ(ts, qm, ug, P, mep)
    if (iU > iRef + 0.01) { iRef = iU; act.u = true }
  }
  if (s.ghBat.m && ts.ghIeMin > 0) {
    const m = (ts.ghIeMin / 100) * ts.ieDm
    if (m > iRef + 0.01) { iRef = m; act.m = true }
  }
  return { iRef, act, satS, qm }
}

// ---------- chạy theo thời gian ----------
const cong = (x: number) => { const k = Math.min(1, Math.max(0, x)); return 100 * (3 * k * k - 2 * k * k * k) }

/** dao động góc rotor khi nối lưới (F173): 2H·dω/dt = Pm − Pe − D·ω, dδ/dt = ω0·ω; PSS thêm độ tắt */
function dongGoc(s: TrangThaiKT, ts: TriSoKT, dt: number, ug: number, P: number, ut: number, Q: number, mep: [number, number]) {
  s.ugCham += (ug - s.ugCham) * Math.min(1, dt / TC_E)
  // E' sau x'd tính ở áp lưới "chậm" (từ thông rotor không đổi tức thời khi lưới sụt)
  let uC = ut, qC = Q
  if (Math.abs(s.ugCham - ug) > 1e-4) { uC = utTheoDong(ts, s.ie, s.ugCham, P); qC = diemLuoi(ts, uC, s.ugCham, P).Q }
  const E = Math.hypot(uC + (XD_QD * qC) / uC, (XD_QD * P) / uC)
  const Xt = XD_QD + ts.xe, w0 = 2 * Math.PI * 50, H = Math.max(ts.hQt, 0.5)
  if (s.gocR < 0) { s.gocR = Math.asin(Math.min(1, (P * Xt) / (E * s.ugCham))); s.dw = 0; s.eLoc = E }
  const coDinh = dangNM78(s) // F185: nhịp lắc đầu tiên, từ thông rotor (E') chỉ đổi chậm theo Ie (T'd0)
  if (coDinh) {
    if (!s.nmGoc) s.nmGoc = [s.eLoc, Math.max(s.ie, 1)]
    s.eLoc += ((s.nmGoc[0] * s.ie) / s.nmGoc[1] - s.eLoc) * Math.min(1, dt / Math.max(ts.td0, 0.5))
  } else s.eLoc += (E - s.eLoc) * Math.min(1, dt / TC_HP)
  const Ed = coDinh ? s.eLoc : E + K_E * (E - s.eLoc)
  const n = 4, h = dt / n
  let pe = P
  for (let k = 0; k < n; k++) {
    const pe0 = (Ed * ug * Math.sin(s.gocR)) / Xt
    const ks = Math.max(0.05, (Ed * ug * Math.cos(s.gocR)) / Xt)
    const wn = Math.sqrt((w0 * ks) / (2 * H))
    const dn = 4 * H * ZETA_TN * wn
    const dp = s.pssTd ? 4 * H * ZETA_PSS * (ts.pssKs1 / 14) * wn : 0
    const gh = (KP_PSS * ts.pssGh) / 100
    // F185: PSS tác động qua AVR (đang ở trần) nên không hãm được nhịp lắc đầu tiên của sự cố lớn
    const pp = coDinh ? 0 : Math.max(-gh, Math.min(gh, dp * s.dw))
    s.pssRa = (pp / KP_PSS) * 100
    pe = pe0 + dn * s.dw + pp
    s.dw += (h * (P - pe)) / (2 * H)
    s.gocR += h * w0 * s.dw
  }
  s.pe = pe * ts.sDm
  void mep
}

/** điều kiện PSS (F174): đủ liên tục pssTOn s thì vào; thiếu liên tục PSS_KHOA_TRE s thì khóa */
function chayPss(s: TrangThaiKT, ts: TriSoKT, dt: number) {
  if (!s.pssBat) { s.pssTd = false; s.pssT = 0; s.pssLyDo = ""; s.pssRa = 0; return }
  const ly = pssThieu(s, ts)
  if (!ly) {
    s.pssKhoaT = 0; s.pssLyDo = ""
    if (!s.pssTd) {
      s.pssT += dt
      if (s.pssT >= ts.pssTOn - 1e-9) {
        s.pssTd = true
        ghi(s, "Tự động", `PSS vào làm việc (P ≥ ${so((ts.pssPMin / 100) * ts.sDm, 0)} MW, điện áp ${so(ts.pssUMin, 0)}–${so(ts.pssUMax, 0)} % đủ ${so(ts.pssTOn, 0)} s)`)
      }
    }
    return
  }
  s.pssT = 0
  if (!s.pssTd) { s.pssLyDo = ly; s.pssRa = 0; return }
  if (ly === "chưa hòa lưới") { s.pssTd = false; s.pssLyDo = ly; s.pssRa = 0; return }
  s.pssKhoaT += dt
  if (s.pssKhoaT >= PSS_KHOA_TRE) { s.pssTd = false; s.pssLyDo = ly; s.pssRa = 0; ghi(s, "Tự động", `PSS khóa – ${ly}`) }
}

/** vòng tròn bảo vệ 40 theo đơn vị tương đối (ZB 86,9 Ω thứ cấp ≈ Z cơ sở máy phát) */
function vong40pu(ts: TriSoKT) {
  const zb = MAC_DINH_40.zb / MAC_DINH_40.k / ((ts.uDm * ts.uDm) / ts.sDm)
  const off = (zb * MAC_DINH_40.off) / 100, dk = (zb * MAC_DINH_40.dk) / 100
  return { cy: -(off + dk / 2), r: dk / 2 }
}
/** đang nối lưới mà mất kích từ (F181): E'q giảm theo T'd0, mỗi bước tìm góc rotor để công suất điện bằng P tuabin
 *  (cách tính như trang bảo vệ 40); tổng trở nằm trong vòng 40 đủ trễ thì cắt 901 */
function matKichTu(s: TrangThaiKT, ts: TriSoKT, dt: number) {
  const P = s.p / ts.sDm, xe = ts.xe, xdp = XD_QD, xq = ts.xq
  if (!s.mkt) {
    const ut = Math.max(s.u / 100, 0.3), Q = s.q / ts.sDm
    const Ire = P / ut, Iim = -Q / ut
    const VbRe = ut + xe * Iim, VbIm = -xe * Ire
    const th = Math.atan2(VbIm, VbRe)
    const rot = (re: number, im: number, a: number) => [re * Math.cos(a) - im * Math.sin(a), re * Math.sin(a) + im * Math.cos(a)]
    const [iR, iI] = rot(Ire, Iim, -th), [vR, vI] = rot(ut, 0, -th)
    const d0 = Math.atan2(vI + xq * iR, vR - xq * iI)
    const [, idm] = rot(iR, iI, -d0), [vq] = rot(vR, vI, -d0)
    s.mkt = { epq: vq - xdp * idm, vb: Math.hypot(VbRe, VbIm) }
  }
  const m = s.mkt
  const pe = (dl: number) => {
    const Id = (m.epq - m.vb * Math.cos(dl)) / (xdp + xe), Iq = (m.vb * Math.sin(dl)) / (xq + xe)
    return { p: m.epq * Iq + (xq - xdp) * Id * Iq, Id, Iq }
  }
  let dl = -1, best = 0, pBest = -1
  for (let k = 1; k < 900; k++) {
    const x = (k * Math.PI) / 900, v = pe(x).p
    if (v >= P) { dl = x; break }
    if (v > pBest) { pBest = v; best = x }
  }
  if (dl < 0) dl = best // hết đồng bộ: lấy góc có công suất lớn nhất
  const { Id, Iq } = pe(dl)
  const Vd = xq * Iq, Vq = m.epq - xdp * Id
  const ut = Math.hypot(Vd, Vq), Pe = Vq * Iq + Vd * Id, Q = Vq * Id - Vd * Iq
  s.u = ut * 100; s.q = Q * ts.sDm; s.iMF = (Math.hypot(Pe, Q) / ut) * ts.iDm
  const Eq = m.epq + (ts.xd - xdp) * Id
  const epq = m.epq + (dt * (0 - Eq)) / Math.max(ts.td0, 0.1)
  // tổng trở nhìn từ đầu cực Z = U² / (P − jQ)
  s.mkt = { ...m, epq }
  xet40(s, ts, dt, ut, Pe, Q)
}
/** cửa sổ tính riêng của sự cố ngắn mạch gần (F185): 3 s đầu, còn nối lưới */
function dangNM78(s: TrangThaiKT) {
  return !!s.sc && !s.sc.xong && s.sc.loai === "nm78" && s.mc901 && s.t - s.sc.t0 < NM_CUA
}
/** trượt cực (F185): áp cảm ứng rotor ≈ K·Δω·sin δ khi đang có sự cố nm78; bảo vệ 78 (N1 = 1, không trễ):
 *  góc vượt 180° đếm 1 lần trượt, góc tới 280° (TripAngle 80°) thì chỉ cắt 901 */
function xetTruot(s: TrangThaiKT, ts: TriSoKT, dt: number) {
  void dt
  const sc = s.sc && !s.sc.xong && s.sc.loai === "nm78" ? s.sc : null
  if (!sc) return 0 // chỉ xét trong sự cố ngắn mạch gần; các sự kiện khác dùng mô hình lắc rotor tuyến tính hóa
  const uCam = K_CAM * s.dw * Math.sin(s.gocR)
  if (s.gocR > Math.PI && !s.truot78) {
    s.truot78 = true
    ghi(s, "Tự động", "Mất đồng bộ: góc rotor vượt 180° – bảo vệ 78 đếm 1 lần trượt cực (N1 = 1)", true, "Trượt cực")
  }
  if (s.truot78 && s.gocR >= GOC_CAT78) {
    const t = sc ? s.t - sc.t0 : 0
    if (sc) s.sc = { ...sc, t40: t }
    ghi(s, "Tự động", `78 ACTION (U1 RJ1B 78 ACTION) – bảo vệ mất đồng bộ tác động${sc ? ` sau ${so(t, 2)} s từ lúc ngắn mạch` : ""}, góc tới 280° (TripAngle 80°), chỉ cắt 901 (FCB vẫn đóng)`, true, "Bảo vệ 78")
    s.baoDong = "78 ACTION – bảo vệ mất đồng bộ cắt 901"
    catMay901(s, ts, "Bảo vệ 78 cắt 901")
    s.truot78 = false
  }
  return uCam
}
/** bảo vệ 40 (chỉ cắt 901): tổng trở nhìn từ đầu cực Z = U² / (P − jQ) nằm trong vòng tròn liên tục bv40Tre s */
function xet40(s: TrangThaiKT, ts: TriSoKT, dt: number, ut: number, P: number, Q: number) {
  const s2 = P * P + Q * Q
  if (!s.mc901 || s2 < 1e-6) { s.t40 = 0; return }
  const zr = (ut * ut * P) / s2, zi = (ut * ut * Q) / s2
  const v = vong40pu(ts)
  const trong = Math.hypot(zr, zi - v.cy) <= v.r
  if (trong && s.t40 === 0) ghi(s, "Tự động", "Tổng trở đi vào vùng tác động bảo vệ 40 – bắt đầu đếm trễ")
  s.t40 = trong ? s.t40 + dt : 0
  if (s.t40 < ts.bv40Tre - 1e-9) return
  s.t40 = 0
  const sc = s.sc && !s.sc.xong && s.sc.loai === "apCao40" ? s.sc : null
  const t = sc ? s.t - sc.t0 : 0
  if (sc) s.sc = { ...sc, t40: t }
  ghi(s, "Tự động", `40 ACTION (U1 RJ1A / RJ1B 40 ACTION) – bảo vệ mất kích từ tác động${sc ? ` sau ${so(t, 1)} s kể từ áp lưới vọt lên` : ""}, chỉ cắt 901 (FCB vẫn đóng)`, true, "Bảo vệ 40")
  s.baoDong = "40 ACTION – bảo vệ mất kích từ cắt 901"
  catMay901(s, ts, "Bảo vệ 40 cắt 901")
}

function buoc(s: TrangThaiKT, dt: number, ts: TriSoKT) {
  const t0 = s.t
  s.t = t0 + dt
  // tuabin
  if (s.lenh !== "dung" || s.mc901) s.pha = Math.min(1, s.pha + dt / ts.tLenToc)
  else s.pha = Math.max(0, s.pha - dt / (3 * ts.tLenToc))
  const tocTruoc = s.toc
  chaySuKien(s, ts)
  const tocDich = s.hoa ? (ts.truotHoa / 50) * 100 : 0
  if (s.mc901) s.tocLech = 0
  else s.tocLech += Math.max(-0.05 * dt, Math.min(0.05 * dt, tocDich - s.tocLech))
  const coVot = s.vot != null
  s.toc = cong(s.pha) + s.tocLech - s.tocSK + tocVot(s, ts)
  if (coVot && !s.vot && s.lenh !== "dung") ghi(s, "Tự động", "Bộ điều tốc đã kéo tốc độ về 100 %")
  // công suất P theo bộ điều tốc
  if (s.mc901) s.p += Math.max(-ts.docTai * dt, Math.min(ts.docTai * dt, s.pDat - s.p))
  else s.p = 0
  if (s.mc901) {
    const dich = 11.8 + (s.p / ts.pMax) * 78.2
    s.canh += Math.max(-dt * 5, Math.min(dt * 5, dich - s.canh))
  } else if (s.lenh === "dung") s.canh = Math.max(0, s.canh - dt * 10)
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
  // GEN tự động: tới không tải thì bắt đầu hòa
  if (s.choGen) {
    const huy = s.loi != null ? "có lỗi" : s.local ? "tủ kích từ chuyển LOCAL" : !s.auto ? "AVR chuyển MANUAL" : s.suKien ? "có sự kiện" : s.lenh !== "noLoad" ? "lệnh khác" : ""
    if (huy) { s.choGen = false; ghi(s, "Tự động", `Bỏ hòa lưới tự động: ${huy}`, true) }
    else if (s.excOn && !s.dangMoiTu && !s.dapTu && s.toc >= 99.5 && s.u >= Math.min(99.5, s.diemDat - 0.5) && s.pha >= 1) {
      s.choGen = false; s.hoa = true; s.choDong = -1; s.hoaKhop = 0
      ghi(s, "Tự động", `Đã không tải – bắt đầu hòa đồng bộ (áp lưới ${so(s.apLuoi)} kV)`)
    }
  }

  // góc lệch máy phát – lưới
  if (s.mc901) s.goc = 0
  else if (s.toc > 1) s.goc = (((s.goc + 360 * ((50 * s.toc) / 100 - 50) * dt) % 360) + 360) % 360
  const ugP = ugPu(s, ts) * 100
  const dichAp = Math.min(ts.spMax, Math.max(ts.spMin, ugP))
  const keoVe = (x: number, dich: number, toc: number) => x + Math.max(-toc * dt, Math.min(toc * dt, dich - x))

  // bộ hòa đồng bộ tự động
  if (s.hoa) {
    if (!(s.excOn && !s.dangMoiTu && !s.dapTu)) {
      s.hoa = false; s.choDong = -1; ghi(s, "Tự động", "Dừng hòa đồng bộ: kích từ không làm việc", true)
    } else {
      s.diemDat = keoVe(s.diemDat, dichAp, 1)
      const dU = s.u - ugP, dF = (50 * s.toc) / 100 - 50, a = gocLech(s.goc)
      if (!(s.hoaKhop & 1) && Math.abs(s.diemDat - dichAp) < 0.01 && Math.abs(s.u - dichAp) < 0.3) {
        s.hoaKhop |= 1; ghi(s, "Tự động", `Khớp áp: điện áp đầu cực ${so((ts.uDm * s.u) / 100, 2)} kV, lệch ${so(dU, 1)} %`)
      }
      if (!(s.hoaKhop & 2) && Math.abs(s.tocLech - tocDich) < 1e-6) {
        s.hoaKhop |= 2; ghi(s, "Tự động", `Khớp tần số: máy phát ${so((50 * s.toc) / 100, 2)} Hz, lưới 50,00 Hz (trượt ${so(dF, 2)} Hz)`)
      }
      if (s.choDong >= 0) {
        s.choDong -= dt
        if (s.choDong <= 0) {
          s.mc901 = true; s.hoa = false; s.choDong = -1; s.tocLech = 0; s.pDat = 0; s.p = 0; s.canhBao = []
          ghi(s, "Tự động", `Đóng 901 ở góc ${so(a, 1)}° – hòa lưới xong`)
          s.goc = 0
        }
      } else if (s.hoaKhop === 3 && Math.abs(dU) <= ts.hoaDu && Math.abs(dF) <= ts.hoaDf && Math.abs(a) <= ts.hoaGoc
        && a < 0 && a >= -(360 * dF * ts.tDongMC) - 0.8) {
        s.choDong = ts.tDongMC
        ghi(s, "Tự động", `Đủ điều kiện hòa (ΔU ${so(dU, 1)} %, Δf ${so(dF, 2)} Hz, δ ${so(a, 1)}°) – lệnh đóng 901`)
      }
    }
  }

  // tách lưới: giảm P và Q về gần 0 rồi cắt 901
  if (s.mc901 && s.tach) {
    s.pDat = 0
    if (s.auto) s.diemDat = keoVe(s.diemDat, dichAp, 1)
    else s.diemDatDong = keoVe(s.diemDatDong, diemLuoi(ts, ugP / 100, ugP / 100, 0).ie, 20)
    const veDich = s.auto ? Math.abs(s.diemDat - dichAp) < 0.01 : false
    if (s.p <= 2 && (Math.abs(s.q) <= 2 || veDich)) {
      ghi(s, "Tự động", `Cắt 901 – tách lưới (P ${so(s.p, 1)} MW, Q ${so(s.q, 1)} MVAr)`)
      s.mc901 = false; s.p = 0; s.q = 0; s.iMF = 0; s.goc = 0
      if (s.canhBao.length) { s.canhBao = []; ghi(s, "Tự động", "Hết cảnh báo") }
      if (s.tach === "dung") { s.lenh = "dung"; dapTu(s, "Tự động", "Standstill") }
      else if (s.tach === "noVolt") { s.lenh = "noVolt"; s.choTuDong = false; dapTu(s, "Tự động", "NO VOLT") }
      else s.lenh = "noLoad"
      s.tach = null
    }
  }

  // MVar control: tự tắt khi không còn điều kiện; đang bật thì chỉnh dần điểm đặt điện áp để Q về Q đặt
  if (s.mvar) {
    const ly = !s.mc901 ? "cắt 901" : s.tach ? "tách lưới" : !s.auto ? "chuyển MANUAL" : s.local ? "chuyển LOCAL" : ""
    if (ly) { s.mvar = false; ghi(s, "Tự động", `MVar control tự tắt (${ly}) – AVR giữ áp ở điểm đặt đang có`) }
    else {
      // độ nhạy ≈ qBuoc MVAr cho mỗi buocLuoi % điểm đặt; tốc độ tối đa qToc MVAr/s
      const nhay = 5 / ts.buocLuoi // MVAr mỗi %
      const dq = s.qDat - s.q
      let v = Math.max(-ts.qToc, Math.min(ts.qToc, dq / 1.5)) // MVAr/s, chậm lại khi gần tới
      // bộ giới hạn đang giữ: không đẩy điểm đặt sâu thêm vào giới hạn (chiều kéo ra vẫn chạy)
      if ((s.ghDang.u || s.ghDang.m) && v < 0) v = 0
      if ((s.ghDang.r || s.ghDang.s) && v > 0) v = 0
      const moi = s.diemDat + (v / nhay) * dt
      const kep = Math.min(ts.spMax, Math.max(ts.spMin, moi))
      if (kep !== moi && Math.abs(dq) > 2 && !s.mvarBien) { s.mvarBien = true; ghi(s, "Tự động", "Điểm đặt điện áp đã ở giới hạn – Q chưa đạt Q đặt", true) }
      s.diemDat = kep
    }
  }

  // giữ RAISE / LOWER: chạy dốc
  if (s.giuPhim !== 0 && s.excOn && !s.dangMoiTu && !s.dapTu && s.local && !s.hoa && !s.tach) {
    const toc_sp = (ts.spMax - ts.spMin) / ts.docGiu // %/s
    if (s.auto) s.diemDat = Math.min(ts.spMax, Math.max(ts.spMin, s.diemDat + s.giuPhim * toc_sp * dt))
    else {
      const [iMin, iMax] = gioiHanDong(ts, s)
      s.diemDatDong = Math.min(iMax, Math.max(iMin, s.diemDatDong + s.giuPhim * ((iMax - iMin) / ts.docGiuMan) * dt))
    }
  }

  // F186: hết mồi từ (dập từ, dừng, lỗi) thì mở công tắc mồi từ; Q13 do tự động đóng thì mở lại
  if (!(s.excOn && s.dangMoiTu)) { if (s.cMoiTu) { s.cMoi = false; s.cMoiTu = false } if (s.q13Tu) { s.q13 = false; s.q13Tu = false } }
  // cuộn kích từ
  const R = ts.rKt, L = ts.td0 * ts.rKt
  const tran = TRAN * Math.max(s.u, 0) / 100
  let uf = 0, uCam = 0 // uCam: áp cảm ứng trên rotor khi trượt cực (F185)
  if (s.xaF02) {
    // xả qua F02 / R02: tắt nhanh
    // đang nối lưới: dòng cảm ứng từ stator giữ dòng rotor lâu hơn (thấy rõ đường xả qua F02 / R02)
    s.ie = s.ie * Math.exp(-dt / (s.mc901 ? 1 : 0.3))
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
    // F186: Fire all bằng từ dư; hết tFireAll mà chưa đạt ngưỡng thì tự đóng công tắc mồi từ và Q13 (DC trước)
    s.tMoiTu += dt
    if (s.tMoiTu - dt < ts.tFireAll && s.tMoiTu >= ts.tFireAll) {
      if (!s.cMoi) { s.cMoi = true; s.cMoiTu = true }
      if (!s.q13) { s.q13 = true; s.q13Tu = true }
      const ng = nguonMoi(s)
      ghi(s, "Tự động", `Hết ${so(ts.tFireAll, 0)} s Fire all, điện áp chưa lên (từ dư yếu) – Đóng mồi từ: ${[s.cMoiTu && "công tắc mồi từ", s.q13Tu && "Q13"].filter(Boolean).join(" và ") || "công tắc mồi từ, Q13 đã đóng sẵn"}${s.cMoiTu || s.q13Tu ? " tự đóng" : ""}${ng === "dc" ? ", nguồn một chiều (Q13 → V03)" : ng === "ac" ? ", nguồn một chiều không có – lấy nguồn xoay chiều (Q03 → T03 → V01)" : " – không có dòng mồi (mất nguồn)"}`)
    }
    s.ufCau = Math.max(0, K_FIRE_ALL * s.u - SUT_THYR)
    uf = s.ufCau + (nguonMoi(s) ? U_MOI_TU : 0)
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    const tatMoi = () => { if (s.cMoiTu) { s.cMoi = false; s.cMoiTu = false } if (s.q13Tu) { s.q13 = false; s.q13Tu = false } }
    if (s.u >= ts.moiTuNguong) {
      const coMoi = s.cMoi, tay = s.cMoi && !s.cMoiTu
      s.dangMoiTu = false; s.mem = s.u; tatMoi()
      ghi(s, "Tự động", coMoi
        ? `Ngắt mồi từ – điện áp đầu cực đạt ${so(ts.moiTuNguong, 0)} %: ${tay ? "công tắc mồi từ đang đóng bằng tay (mở tay)" : "mở công tắc mồi từ"}, cầu chỉnh lưu tự nuôi từ TE1`
        : `Điện áp đầu cực đạt ${so(ts.moiTuNguong, 0)} % bằng từ dư – hết Fire all, cầu điều khiển 6 xung, không cần mồi từ`)
      ghi(s, "Tự động", `Khởi động mềm: điểm đặt lên ${so(s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong), 0)} % trong ${so(ts.khoiDongMem, 0)} s`)
    } else if (s.tMoiTu >= ts.tFireAll + ts.moiTuToiDa) {
      s.loi = 28; s.excOn = false; s.dangMoiTu = false; s.fcb = false; tatMoi()
      if (s.ie > 0.5) s.xaF02 = true
      ghi(s, "Tự động", "Lỗi 28 – Mồi từ thất bại (FIELD FLASH FAILT): cắt kích từ, mở FCB", true)
    }
  } else if (s.excOn && s.mc901 && dangNM78(s)) {
    // F185: ngắn mạch gần rồi trượt cực – E' không đổi, dòng và áp tính theo góc rotor (mô hình E' sau x'd)
    const ug = ugP / 100, P = s.p / ts.sDm
    uf = Math.max(-tran, Math.min(tran, R * s.ie + 60 * (s.diemDat - s.u))) // AVR: áp thấp thì lên trần
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    dongGoc(s, ts, dt, ug, P, s.u / 100, s.q / ts.sDm, [0, 0])
    const Xt = XD_QD + ts.xe, E = s.eLoc
    // I = (E'∠δ − Ug) / jXt ; Ut = Ug + j·xe·I ; S = Ut·I*
    const iRe = (E * Math.sin(s.gocR)) / Xt, iIm = -(E * Math.cos(s.gocR) - ug) / Xt
    const vRe = ug - ts.xe * iIm, vIm = ts.xe * iRe
    const ut = Math.max(0.01, Math.hypot(vRe, vIm)), Q = vIm * iRe - vRe * iIm
    s.u = ut * 100; s.q = Q * ts.sDm; s.iMF = Math.hypot(iRe, iIm) * ts.iDm
    uCam = xetTruot(s, ts, dt)
  } else if (s.excOn && s.mc901) {
    // nối lưới: AVR đặt dòng cần cho điện áp đặt (qua các bộ giới hạn); MANUAL giữ dòng
    const ug = ugP / 100, P = s.p / ts.sDm
    s.mem = s.diemDat
    const mep = mepOnDinh(ts, ug, P)
    s.uVhz = vhzGioiHan(ts, s.toc)
    const vhzCo = s.auto && s.ghBat.v && s.diemDat > s.uVhz
    s.vhzT = vhzCo ? s.vhzT + dt : 0
    const uDat = (vhzCo && s.vhzT >= ts.vhzTre ? s.uVhz : s.diemDat) + (s.auto ? s.datSK : 0)
    let iRef = s.auto ? diemLuoi(ts, uDat / 100, ug, P).ie : s.diemDatDong
    if (s.auto) { s.ieCan = iRef; s.iCan = dongStator(ts, uDat / 100, ug, P) } else { s.ieCan = s.diemDatDong; s.iCan = s.iMF / ts.iDm }
    if (s.auto) {
      const g = apGioiHan(s, ts, iRef, ug, P, mep)
      iRef = g.iRef
      capNhatDang(s, ts, { ...g.act, v: vhzCo && s.vhzT >= ts.vhzTre }, dt, { qm: g.qm, satS: g.satS })
    } else capNhatDang(s, ts, tatCa(false), dt, {})
    uf = R * iRef + (L * (iRef - s.ie)) / TC_AVR
    uf = Math.max(-tran, Math.min(tran, uf))
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    const ut = utTheoDong(ts, s.ie, ug, P, mep)
    s.u = ut * 100
    const d = diemLuoi(ts, ut, ug, P)
    s.q = d.Q * ts.sDm
    s.iMF = (Math.hypot(P, d.Q) / ut) * ts.iDm
    dongGoc(s, ts, dt, ug, P, ut, d.Q, mep)
    uCam = xetTruot(s, ts, dt)
    if (s.mc901) {
    const [iMin, iMax] = gioiHanDong(ts, s)
    if (s.auto) s.diemDatDong = Math.min(iMax, Math.max(iMin, s.ie))
    else s.diemDat = Math.min(ts.spMax, Math.max(ts.spMin, s.u))
    // cảnh báo ngoài biểu đồ P–Q (chỉ cảnh báo, chưa có bộ giới hạn)
    const cb = xetCanhBao(ts, P, d.Q, ut, s.ie)
    const loai = (x: string) => x.split(":")[0]
    const cu = s.canhBao.map(loai)
    for (const c of cb) if (!cu.includes(loai(c))) ghi(s, "Tự động", `Cảnh báo – ${c}`, true)
    if (s.canhBao.length && !cb.length) ghi(s, "Tự động", "Hết cảnh báo – điểm làm việc trở lại trong biểu đồ P–Q")
    s.canhBao = cb
    xet40(s, ts, dt, ut, P, d.Q)
    }
  } else if (s.excOn) {
    // khởi động mềm rồi điều chỉnh
    const dich = s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong)
    if (s.mem < dich) s.mem = Math.min(dich, s.mem + (100 / Math.max(ts.khoiDongMem, 0.1)) * dt)
    else s.mem = dich
    // giới hạn V/Hz (1911–1914): chỉ AUTO
    s.uVhz = vhzGioiHan(ts, Math.max(s.toc, 1))
    const vhzCo = s.auto && s.ghBat.v && s.mem > s.uVhz
    s.vhzT = vhzCo ? s.vhzT + dt : 0
    const vhzTd = vhzCo && s.vhzT >= ts.vhzTre
    let iRef: number
    if (s.auto) {
      const uDat = vhzTd ? s.uVhz : s.mem
      iRef = dongTheoAp(ts, (uDat * 100) / Math.max(s.toc, 1))
    } else {
      iRef = s.diemDatDong
    }
    // ghi nhật ký V/Hz chỉ khi tuabin đã lên đủ tốc độ (bỏ qua lúc đang lên máy)
    capNhatDang(s, ts, { ...tatCa(false), v: vhzTd && s.pha >= 1 && s.lenh !== "dung" }, dt, {})
    uf = R * iRef + (L * (iRef - s.ie)) / TC_AVR
    uf = Math.max(-tran, Math.min(tran, uf))
    s.ie = Math.max(0, s.ie + (uf - R * s.ie) / L * dt)
    // kênh không dùng bám theo kênh đang dùng (chuyển không giật)
    if (s.auto) s.diemDatDong = Math.min(gioiHanDong(ts, s)[1], Math.max(gioiHanDong(ts, s)[0], s.ie))
    else if (s.toc >= 95) s.diemDat = Math.min(ts.spMax, Math.max(ts.spMin, (s.u * 100) / s.toc))
    const uTruoc = s.u
    const uMoi = Math.max(apTheoDong(ts, s.ie), apDu(s, ts)) * s.toc / 100
    if (uTruoc < 99.5 && uMoi >= 99.5 && s.lenh !== "dung" && !s.suKien) ghi(s, "Tự động", `Điện áp đầu cực đạt ${so(ts.uDm * s.diemDat / 100, 2)} kV – NO LOAD`)
  } else {
    s.ie = Math.max(0, s.ie - (R * s.ie) / L * dt)
  }
  if (s.mc901 && !s.excOn) matKichTu(s, ts, dt)
  else if (!s.mc901) s.mkt = null
  if (s.sc && !s.sc.xong && (s.sc.loai === "cau2" || s.sc.loai === "loi106") && s.toc < 1 && s.sc.buoc[0].xong && s.sc.buoc[1].xong) danhDau(s, "dung")
  if (s.sc && !s.sc.xong && (s.sc.loai === "apCao40" || s.sc.loai === "nm78") && s.sc.t40 != null && s.mc901) danhDau(s, "gen")
  if (s.sc && !s.sc.xong && s.sc.loai === "nm78" && s.sc.t40 == null && s.mc901 && s.t - s.sc.t0 >= NM_CUA) {
    s.sc = { ...s.sc, xong: true, khongCham: true }; s.f02A = 0; s.f02B = 0
    s.gocR = -1; s.dw = 0; s.nmGoc = null // trả về cách tính thường: khởi tạo lại góc từ P, không giật
    ghi(s, "Tự động", `Máy giữ được đồng bộ – bảo vệ 78 không tác động (P ${so(s.p, 0)} MW): không cần xử lý, kết thúc không chấm`, false, "Giữ đồng bộ")
  }
  if (!(s.excOn && !s.dangMoiTu && !s.dapTu)) capNhatDang(s, ts, tatCa(false), dt, {})
  if (!(s.excOn && s.mc901)) { s.pe = s.p; s.gocR = -1; s.dw = 0; s.ugCham = ugPu(s, ts); s.truot78 = false; s.nmGoc = null }
  chayPss(s, ts, dt)
  if (s.dao && s.t - s.dao.t0 <= s.dao.dai + 1e-9) s.dao = { ...s.dao, mau: [...s.dao.mau, [s.t - s.dao.t0, s.pe - s.p]] }
  if (!s.mc901) { s.ieCan = s.ie; s.iCan = 0 }
  if (!dangNM78(s)) chayNhiet(s, ts, dt) // vài trăm ms của sự cố: không tính nhiệt (tránh ghi lặp)
  // F02 ghìm áp rotor ở ±1000 V: vượt chiều + thì thyristor trái dẫn, chiều − thì thyristor phải dẫn
  const uRotor = (s.xaF02 ? 0 : uf) + uCam
  s.f02A = Math.max(0, s.f02A - dt); s.f02B = Math.max(0, s.f02B - dt)
  if (uRotor > F02_NGUONG) { if (s.f02A <= 0) ghi(s, "Tự động", `F02 dẫn (chiều +): áp rotor vượt +${F02_NGUONG} V – thyristor dẫn + → −, xả qua R02`, true); s.f02A = F02_GIU }
  if (uRotor < -F02_NGUONG) { if (s.f02B <= 0) ghi(s, "Tự động", `F02 dẫn (chiều −): áp rotor vượt −${F02_NGUONG} V – thyristor dẫn − → +, xả qua R02`, true); s.f02B = F02_GIU }
  s.ue = Math.max(-F02_NGUONG, Math.min(F02_NGUONG, uRotor))
  if (!s.mc901) s.u = Math.max(apTheoDong(ts, s.ie), apDu(s, ts)) * s.toc / 100
  // ghi mẫu đồ thị mỗi 0,25 s
  if (s.truot && s.t - s.truot.t0 <= TRUOT_DAI + 1e-9) {
    const g = s.mc901 && s.gocR >= 0 ? (s.gocR * 180) / Math.PI : NaN
    const t78 = s.sc?.loai === "nm78" && s.sc.t0 === s.truot.t0 ? s.sc.t40 : undefined
    s.truot = { ...s.truot, mau: [...s.truot.mau, [s.t - s.truot.t0, s.ue, g, s.mc901 ? s.pe : 0, apHL(s)]],
      gocMax: Number.isFinite(g) ? Math.max(s.truot.gocMax, g) : s.truot.gocMax, t78 }
  }
  const day = !!s.sc && !s.sc.xong && s.sc.loai === "nm78" && s.t - s.sc.t0 < 3 // ghi mỗi bước: trượt cực chưa tới 1 s
  if (day || Math.floor(s.t * 4) !== Math.floor(t0 * 4)) {
    const [c1, c2] = dongCau(s)
    s.mau.push({ t: s.t, toc: s.toc, u: s.u, ie: s.ie, ue: s.ue, p: s.pe, q: s.q, c1, c2, ul: apHL(s) })
    if (s.mau.length > 4 * 600 + 200) s.mau.splice(0, s.mau.length - 4 * 600 - 200)
  }
}

/** chạy thêm dt giây mô phỏng (chia bước nhỏ 0,02 s) */
export function chay(s0: TrangThaiKT, dt: number, ts: TriSoKT): TrangThaiKT {
  const s: TrangThaiKT = { ...s0, mau: [...s0.mau] }
  let con = dt
  while (con > 1e-9) { const h = Math.min(0.02, con); buoc(s, h, ts); con -= h }
  return s
}

export type TrangThaiGH = "cho" | "tich" | "gh" | "nguoi" | "tat"
/** các dòng của khung Bộ giới hạn (F166) */
export function bangGioiHan(s: TrangThaiKT, ts: TriSoKT) {
  const tt = (k: GhKey, nhiet?: number, tang?: boolean): TrangThaiGH =>
    !s.ghBat[k] ? "tat" : s.ghDang[k] ? "gh" : tang ? "tich" : (nhiet ?? 0) > 0 ? "nguoi" : "cho"
  const qm = s.mc901 ? qpGioiHan(ts, s.p / ts.sDm, s.u / 100) * ts.sDm : null
  const ieMin = (ts.ghIeMin / 100) * ts.ieDm
  return [
    { k: "r" as GhKey, ten: TEN_GH.r, so: "1301/1303", tt: tt("r", s.nhietR, s.tangR), nhiet: s.nhietR,
      gt: `Ie ${so(s.ie)} A / ${s.nongR || s.mucR < (ts.ghIeMax / 100) * ts.ieDm - 1 ? "mức" : "trần"} ${so(s.mucR)} A` },
    { k: "s" as GhKey, ten: TEN_GH.s, so: "1401/1403", tt: tt("s", s.nhietS, s.tangS), nhiet: s.nhietS,
      gt: `I ${so(s.iMF)} A / ${s.mucS < MUC_S_TRAN - 0.01 ? `mức ${so(s.mucS * ts.iDm)} A` : `tích nhiệt từ ${so((ts.ghITh / 100) * ts.iDm)} A`}` },
    { k: "u" as GhKey, ten: TEN_GH.u, so: "1501–1505", tt: tt("u"),
      gt: qm == null ? "chưa hòa lưới" : `Q ${so(s.q)} MVAr / ≥ ${so(qm)} MVAr` },
    { k: "m" as GhKey, ten: TEN_GH.m, so: "1507", tt: tt("m"),
      gt: ieMin <= 0 ? "0 A – không tác dụng" : `Ie ${so(s.ie)} A / ≥ ${so(ieMin)} A` },
    { k: "v" as GhKey, ten: TEN_GH.v, so: "1911–1914", tt: tt("v"),
      gt: `${so((50 * s.toc) / 100, 2)} Hz / điện áp tối đa ${so(s.uVhz, 1)} %` },
  ]
}

/** 8 giá trị LCP */
export function giaTriLCP(s: TrangThaiKT, ts: TriSoKT) {
  return {
    uMF: (ts.uDm * s.u) / 100, iMF: s.iMF, ie: s.ie, ue: s.ue, p: s.pe, q: s.q, f: (50 * s.toc) / 100,
    sp: s.auto ? s.diemDat : apTheoDong(ts, s.diemDatDong),
  }
}
