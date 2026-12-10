export type Muc = "dung-may" | "khong-tai" | "bao-dong" | "khan-cap"
export type TrangThai = "nhap" | "da-duyet" | "het-hieu-luc"
export type ToMay = "H1" | "H2" | "chung"

export type HeThong = { id: string; ten: string; thuoc: "to-may" | "chung" }

export type ListItem = {
  dieu: number
  ten: string
  nhom: string
  muc: Muc
  heThong: string
  tu: number
  den: number
}

export type Buoc = { so: number; text: string; dieuKien?: string }

export type Detail = {
  tinHieu: string[]
  hienTuong: string[]
  nguyenNhan: string[]
  xuLyNgay: Buoc[]
  xuLyTiep: Buoc[]
  /** Không chia Xử lý ngay / tiếp theo: mọi bước nằm trong xuLyNgay, hiện tên "Xử lý" */
  khongTach?: boolean
  dienBienNhom?: string[]
  luuY?: string[]
  baoCao: string[]
  tuKhoa?: string[]
}

/** Dấu cần chú ý trên một dòng của bản nháp (R1–R3) */
export type Flag = { field: string; index?: number; kind: "khong-nguon" | "so-lieu" | "thieu-buoc"; note: string; daSoat?: boolean }

export type Incident = ListItem & {
  heThongPhu?: string[]
  detail?: Detail
  trangThai: TrangThai
  nguoiDuyet?: string
  ngayDuyet?: string
  flags?: Flag[]
}

export const MUC_LABEL: Record<Muc, string> = {
  "dung-may": "Dừng máy",
  "khong-tai": "Về không tải",
  "bao-dong": "Báo động",
  "khan-cap": "Khẩn cấp",
}
export const MUC_ORDER: Muc[] = ["khan-cap", "dung-may", "khong-tai", "bao-dong"]

export const TT_LABEL: Record<TrangThai, string> = { nhap: "Nháp", "da-duyet": "Đã duyệt", "het-hieu-luc": "Hết hiệu lực" }

export const FLAG_LABEL: Record<Flag["kind"], string> = {
  "khong-nguon": "Không thấy trong bản gốc",
  "so-lieu": "Số liệu không khớp bản gốc",
  "thieu-buoc": "Có thể thiếu bước",
}
