// Liên động thiết bị (GĐ4): kiểu dữ liệu, cách đọc điều kiện, tải từ máy chủ
import { useCallback, useEffect, useState } from "react"
import { api } from "./api"

export type BangLD = "tram-220" | "tu-dung"
export type Loai = "may-cat" | "dcl" | "dtd"
export type DongLD = { id: number; bang: BangLD; thietBi: string; loai: Loai; thaoTac: string; dieuKien: string[]; ghiChu: string | null; thuTu: number }
export type DuLieuLD = { bang: Record<BangLD, { ten: string; nguon: string }>; dong: DongLD[] }

export const CAC_BANG: BangLD[] = ["tram-220", "tu-dung"]
export const THAO_TAC = ["Đóng – từ xa", "Đóng – tại chỗ", "Đóng – từ xa/ tại chỗ", "Mở", "Đóng/ mở"]
export const LOAI: Record<Loai, { nhom: string; ngan: string }> = {
  "may-cat": { nhom: "Máy cắt", ngan: "Máy cắt" },
  dcl: { nhom: "Dao cách ly", ngan: "DCL" },
  dtd: { nhom: "Dao tiếp địa", ngan: "DTĐ" },
}

/** Loại thiết bị theo cách đánh số (giống máy chủ): không gạch nối là máy cắt; 1 chữ số sau gạch nối là dao cách ly; 2 chữ số là dao tiếp địa */
export const loaiTheoTen = (tb: string): Loai => { const m = tb.trim().match(/-(\d+)$/); return !m ? "may-cat" : m[1].length === 1 ? "dcl" : "dtd" }

export const chuan = (s: string) => s.toLowerCase().replace(/\s+/g, "")

/** "271-1, 271-4: đóng" -> { nm, ds: ["271-1","271-4"], tt: "đóng" }; "QFB7 hoặc QFB8: đóng" -> ds có "hoặc";
 *  "[Đồng Nai 3] 483, 483-38: mở" -> nm "Đồng Nai 3"; câu lời (không có ":") -> null */
export function tach(dk: string) {
  let nm: string | undefined
  const m = dk.match(/^\[(.+?)\]\s*(.*)$/)
  if (m) { nm = m[1]; dk = m[2] }
  const i = dk.lastIndexOf(":")
  if (i < 0) return null
  const ds = dk.slice(0, i).split(/,|(\s+hoặc\s+)/).map((x) => x?.trim()).filter(Boolean) as string[]
  return { nm, ds, tt: dk.slice(i + 1).trim() }
}

/** Thiết bị khớp chữ đã gõ: trùng tên đúng trước, rồi bắt đầu bằng chữ đã gõ, rồi có chứa */
export function locKhop(ds: string[], k: string) {
  if (!k) return ds
  const dung = ds.filter((t) => chuan(t) === k)
  const dau = ds.filter((t) => chuan(t) !== k && chuan(t).startsWith(k))
  const giua = ds.filter((t) => !chuan(t).startsWith(k) && chuan(t).includes(k))
  return [...dung, ...dau, ...giua]
}

/** Tải bảng liên động; trả về dữ liệu, lỗi, và hàm tải lại */
export function useLienDong() {
  const [data, setData] = useState<DuLieuLD | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const tai = useCallback(async () => {
    setLoi(null)
    try { setData(await api<DuLieuLD>("/lien-dong")) } catch (e) { setLoi((e as Error).message) }
  }, [])
  useEffect(() => { void tai() }, [tai])
  return { data, setData, loi, tai }
}
