export type Muc = "dung-may" | "khong-tai" | "bao-dong" | "khan-cap"
export type TrangThai = "nhap" | "da-duyet" | "het-hieu-luc"
export type ToMay = "to-may" | "chung" | "tram" | "dap-tran"  // H1 và H2 dùng chung một danh sách hệ thống nên gộp một ô

export type HeThong = { id: number; ten: string; thuoc: "to-may" | "chung" | "tram" | "dap-tran"; thuTu: number }

export type TaiLieu = {
  id: number
  ten: string
  maHieu: string
  lan: string
  hieuLuc: string // yyyy-mm-dd
  soTrang: number
  tenFile: string
  soSuCo?: number
}

export type Buoc = { so: number; text: string; dieuKien?: string }
export type LuuY = { text: string; boSung?: boolean }

/** Các mục người biên soạn nhập; gửi lên máy chủ khi lưu */
export type SuCoNhap = {
  taiLieuId: number
  dieu: number
  ten: string
  nhom: string
  muc: Muc | null
  heThong: number[]
  tu: number | null
  den: number | null
  tinHieu: string[]
  hienTuong: string[]
  nguyenNhan: string[]
  xuLyNgay: Buoc[]
  xuLyTiep: Buoc[]
  /** Không chia Xử lý ngay / tiếp theo: mọi bước nằm trong xuLyNgay, hiện tên "Xử lý" */
  khongTach: boolean
  dienBienNhom: string[]
  luuY: LuuY[]
  baoCao: string[]
  tuKhoa: string[]
}

/** Dấu cần chú ý trên một dòng của bản nháp do AI soạn (R1–R3) */
export type Flag = {
  key: string
  kind: "khong_co_nguon" | "so_lieu_la" | "thieu_buoc"
  field: string // tinHieu, hienTuong, nguyenNhan, buoc, dienBienNhom, luuY, baoCao
  index: number | null
  note: string
  daSoat: boolean
}

export const FLAG_LABEL: Record<Flag["kind"], string> = {
  khong_co_nguon: "Không thấy trong bản gốc",
  so_lieu_la: "Số liệu không khớp bản gốc",
  thieu_buoc: "Có thể thiếu bước",
}

export type LanSoan = {
  id: number
  taiLieuId: number
  tu: number
  den: number
  trangThai: "dang-chay" | "xong" | "loi"
  tong: number
  daXuLy: number
  ketQua: { soan?: number[]; da_co?: number[]; khong_phai_su_co?: number[]; bo_sot?: { dieu: number; ly_do: string }[]; tim_thay?: number[] }
  loi: string | null
  batDau: string
  ketThuc: string | null
}

export type Incident = SuCoNhap & {
  id: number
  doAi: boolean
  dau: Flag[]
  trangThai: TrangThai
  nguoiDuyet: string | null
  ngayDuyet: string | null
  suaLuc: string | null
}

export type TraCuu = {
  taiLieu: TaiLieu[]
  heThong: HeThong[]
  suCo: Incident[]
  capNhat: string
  soNgayNhac: number
}

export const MUC_LABEL: Record<Muc, string> = {
  "dung-may": "Dừng máy",
  "khong-tai": "Về không tải",
  "bao-dong": "Báo động",
  "khan-cap": "Khẩn cấp",
}
export const MUC_ORDER: Muc[] = ["dung-may", "khong-tai", "bao-dong", "khan-cap"]

export const TT_LABEL: Record<TrangThai, string> = { nhap: "Nháp", "da-duyet": "Đã duyệt", "het-hieu-luc": "Hết hiệu lực" }
