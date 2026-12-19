// Mô phỏng sự cố (Đào tạo vận hành): kiểu dữ liệu kịch bản và kết quả.
// Kiểm tra liên động (R11) do máy chủ làm (backend/app/mo_phong.py); chấm điểm 7 bước (R16): backend/app/dien_tap.py.

export type TT = "dong" | "mo"
export type CoRele = { tu: string; co: string }
/** Trạng thái máy phát: đang phát, không chạy, dừng sự cố */
export type TTMayPhat = "chay" | "dung" | "su-co"
/** Một mốc diễn biến: sau t giây kể từ lúc bắt đầu */
export type Moc = { t: number; co?: CoRele[]; canhBao?: string[]; coi?: boolean; doi?: Record<string, TT>; so?: Record<string, number>; mayPhat?: Record<string, TTMayPhat> }
/** bay: bước bẫy của kịch bản cũ, không còn hiện khi diễn tập; banDau: hành động xử lý ban đầu (bước 3) */
export type HanhDong = { id: string; ten: string; ketQua?: string; bay?: boolean; banDau?: boolean }
/** Mục kiểm tra (bước 4): kết quả và "cần kiểm tra" theo trường hợp nguyên nhân */
export type MucKiemTra = { id: string; gi: string; thongSo: string; viTri: string; phut: number; ketQua: Record<string, string>; can: string[] }
export type DapAnBaoCao = { hinhThuc: string[]; tinhTrang: string; khaNang: string; thuTuc: string[] }
/** Một bước chuẩn: hoặc một hành động (hd), hoặc một thao tác thiết bị (tb, tt) */
export type Buoc = { hd: string; nguon?: string } | { tb: string; tt: TT; nguon?: string }
export type TruongHop = {
  id: string; ten: string
  /** Các trường hợp cùng nhóm tín hiệu thì chọn trường hợp nào trong nhóm cũng tính đúng */
  nhomTH: string
  nguon: string
  dienBien?: Moc[]
  /** Kết quả riêng của hành động ở trường hợp này (ghi đè kết quả chung) */
  ketQua?: Record<string, string>
  buoc: Buoc[]
  /** Thiết bị được bỏ qua liên động ở trường hợp này */
  boQuaLD: string[]
  baiHoc?: string
  dapAnBaoCao?: DapAnBaoCao
  /** Thao tác nguy hiểm: làm là lỗi nghiêm trọng, không đạt */
  nguyHiem?: { tb: string; tt: TT }[]
}
export type ThongSo = { ma: string; ten: string; donVi: string }
export type KichBan = {
  id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: "DN4"; nguon: string
  banDau: { tt: Record<string, TT>; so: Record<string, number>; ghiChu: string[]; mayPhat?: Record<string, TTMayPhat> }
  thongSo: ThongSo[]
  dienBien: Moc[]
  hanhDong: HanhDong[]
  truongHop: TruongHop[]
  /** phút */
  thoiGianChuan: number
  mucKiemTra?: MucKiemTra[]
  dapAnBaoCao?: DapAnBaoCao
  /** Sát hạch: trường hợp máy chủ bốc cho đề */
  truongHopBoc?: string
}
/** R16: bốn phần cộng lại 100; trừ mỗi hành động không thuộc nguyên nhân, mỗi thao tác sơ đồ sai */
export type CaiDat = { kiemTra: number; nguyenNhan: number; hanhDong: number; thoiGian: number; dat: number; truKhongThuoc: number; truSaiTB: number }
export const CAI_DAT_MAC_DINH: CaiDat = { kiemTra: 20, nguyenNhan: 20, hanhDong: 40, thoiGian: 20, dat: 80, truKhongThuoc: 5, truSaiTB: 10 }

export type Cap = "hoc" | "luyen" | "sat-hach"
export const TEN_CAP: Record<Cap, string> = { hoc: "Học", luyen: "Luyện", "sat-hach": "Sát hạch" }
export const BUOC_7 = ["Tình trạng trước sự cố", "Hiện tượng", "Xử lý ban đầu", "Kiểm tra", "Nguyên nhân", "Hành động", "Rút kinh nghiệm"]
export const NGUOI_SO_BO = ["Trưởng ca", "Điều độ viên Quốc gia (A0)", "Điều độ miền (A2)", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"]
export const HINH_THUC_BAO_CAO = ["Báo cáo nhanh sự cố cho A0", "Báo cáo nhanh sự cố cho A2", "Báo cáo sự cố", "Nhắn tin báo cáo LĐ EVNGENCO1"]
export const TINH_TRANG = ["Đã khôi phục", "Đang cách ly", "Đang chờ sửa chữa"]
export const KHA_NANG = ["Sẵn sàng", "Hạn chế công suất", "Không khả dụng"]
export const THU_TUC = ["Ghi sổ nhật ký vận hành", "Lập phiếu khiếm khuyết / đề nghị sửa chữa", "Treo biển, khóa cách ly thiết bị", "Đăng ký với điều độ khi đưa thiết bị trở lại"]
export type BaoCao = { soBo: string[]; hinhThuc: string[]; tinhTrang: string; khaNang: string; mw: string; thuTuc: string[]; kienNghi: string; lyDo: string }
export const BAO_CAO_TRONG: BaoCao = { soBo: [], hinhThuc: [], tinhTrang: "", khaNang: "", mw: "", thuTuc: [], kienNghi: "", lyDo: "" }

export const NHOM_KB: Record<1 | 2 | 3, string> = {
  1: "Nhóm 1 – Tổ máy và hệ thống phụ trợ",
  2: "Nhóm 2 – Máy biến áp và Trạm 220kV",
  3: "Nhóm 3 – Tự dùng và mất điện toàn nhà máy",
}

/** Nhật ký thao tác của người tập; s là số giây kể từ lúc bắt đầu */
export type NhatKy =
  | { s: number; loai: "hd" | "bo"; hd: string; text: string }
  | { s: number; loai: "tt"; tb: string; tt: TT; text: string; viPham?: string }
  | { s: number; loai: "nn"; th: string; text: string }
  | { s: number; loai: "kt"; muc: string; text: string }
  | { s: number; loai: "bc" | "goi-y"; text: string }

export const laTT = (b: Buoc): b is { tb: string; tt: TT; nguon?: string } => "tb" in b

export type DanhGia = "dung" | "sai-thu-tu" | "thieu" | "khong-thuoc"
export type KetQua = {
  coKiemTra: boolean; kiemTra: number | null; nguyenNhan: number; hanhDong: number; thoiGian: number; tong: number; dat: boolean; datTu: number
  nghiemTrong: string[]; nguyenNhanDung: boolean; nguyenNhanChon: string | null; nguyenNhanChonId: string | null
  truongHop: string; truongHopId: string; daKiemTra: string[]; canKiemTra: string[]
  doiChieu: { khoa: string; ten: string; nguon: string; danhGia: DanhGia }[]
  tongGiay: number; chuanPhut: number; toiDa: { kiemTra: number; nguyenNhan: number; hanhDong: number; thoiGian: number }
}

/** Dãy hành động và thao tác sơ đồ đang làm (như máy chủ): bấm lại một hành động là bỏ khỏi dãy */
export function dayDaLam(log: NhatKy[]): string[] {
  const out: string[] = []
  for (const x of log) {
    if (x.loai === "hd") { const k = `hd:${x.hd}`; if (!out.includes(k)) out.push(k) }
    else if (x.loai === "bo") { const k = `hd:${x.hd}`; const i = out.indexOf(k); if (i >= 0) out.splice(i, 1) }
    else if (x.loai === "tt") out.push(`tb:${x.tt}:${x.tb}`)
  }
  return out
}
export const khoaBuoc = (b: Buoc) => (laTT(b) ? `tb:${b.tt}:${b.tb}` : `hd:${b.hd}`)

/** Gộp diễn biến chung và diễn biến riêng của trường hợp, xếp theo thời gian */
export const dienBienDayDu = (kb: KichBan, th: TruongHop) => [...kb.dienBien, ...(th.dienBien ?? [])].sort((a, b) => a.t - b.t)

export const fmtGiay = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`
