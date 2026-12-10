export type Muc = "dung-may" | "khong-tai" | "bao-dong" | "khan-cap"
export type TrangThai = "nhap" | "da-duyet" | "het-hieu-luc"
export type ToMay = "H1" | "H2" | "chung"

export type HeThong = { id: number; ten: string; thuoc: "to-may" | "chung"; thuTu: number }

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

export type Incident = SuCoNhap & {
  id: number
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
