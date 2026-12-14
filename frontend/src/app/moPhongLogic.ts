// Mô phỏng sự cố (Đào tạo vận hành): kiểu dữ liệu kịch bản và kết quả.
// Kiểm tra liên động (R11) và chấm điểm (R12) do máy chủ làm: backend/app/mo_phong.py.

export type TT = "dong" | "mo"
export type CoRele = { tu: string; co: string }
/** Trạng thái máy phát: đang phát, không chạy, dừng sự cố */
export type TTMayPhat = "chay" | "dung" | "su-co"
/** Một mốc diễn biến: sau t giây kể từ lúc bắt đầu */
export type Moc = { t: number; co?: CoRele[]; canhBao?: string[]; coi?: boolean; doi?: Record<string, TT>; so?: Record<string, number>; mayPhat?: Record<string, TTMayPhat> }
export type HanhDong = { id: string; ten: string; ketQua?: string; bay?: boolean }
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
}
export type CaiDat = { trinhTu: number; thaoTac: number; thoiGian: number; dat: number; truSaiTB: number; truBay: number; truNguyenNhan: number }
export const CAI_DAT_MAC_DINH: CaiDat = { trinhTu: 50, thaoTac: 30, thoiGian: 20, dat: 80, truSaiTB: 10, truBay: 5, truNguyenNhan: 10 }

export const NHOM_KB: Record<1 | 2 | 3, string> = {
  1: "Nhóm 1 – Tổ máy và hệ thống phụ trợ",
  2: "Nhóm 2 – Máy biến áp và Trạm 220kV",
  3: "Nhóm 3 – Tự dùng và mất điện toàn nhà máy",
}

/** Nhật ký thao tác của người tập; s là số giây kể từ lúc bắt đầu */
export type NhatKy =
  | { s: number; loai: "hd"; hd: string; text: string }
  | { s: number; loai: "tt"; tb: string; tt: TT; text: string; viPham?: string }
  | { s: number; loai: "nn"; th: string; text: string }

export const laTT = (b: Buoc): b is { tb: string; tt: TT; nguon?: string } => "tb" in b

export type KetQua = {
  trinhTu: number; thaoTac: number; thoiGian: number; tong: number; dat: boolean
  buocDung: number; buocChuan: number; ttDung: number; ttChuan: number
  bay: string[]; saiTB: Extract<NhatKy, { loai: "tt" }>[]; nguyenNhanDung: boolean; nguyenNhanChon: string | null
  phanHoi: number | null; tongGiay: number; datTu: number
}

/** Gộp diễn biến chung và diễn biến riêng của trường hợp, xếp theo thời gian */
export const dienBienDayDu = (kb: KichBan, th: TruongHop) => [...kb.dienBien, ...(th.dienBien ?? [])].sort((a, b) => a.t - b.t)

export const fmtGiay = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`
