// Tên bảo vệ đang xem trên trang Mô phỏng nguyên lý → Rơ le bảo vệ: hiện ở cuối dòng đường dẫn đầu trang
// (Đào tạo và diễn tập › Mô phỏng nguyên lý › Rơ le bảo vệ › <tên bảo vệ>).
import { useEffect, useSyncExternalStore } from "react"

let tenHienTai = ""
const nghe = new Set<() => void>()
const bao = () => nghe.forEach((f) => f())

/** Mỗi trang bảo vệ gọi để đặt tên của mình lên dòng đường dẫn */
export function useTenBV(ten: string) {
  useEffect(() => {
    tenHienTai = ten; bao()
    return () => { if (tenHienTai === ten) { tenHienTai = ""; bao() } }
  }, [ten])
}
/** Tiêu đề đầu trang cho màn hình Rơ le bảo vệ */
export function useTieuDeRoLe() {
  const ten = useSyncExternalStore((f) => { nghe.add(f); return () => { nghe.delete(f) } }, () => tenHienTai)
  return ["Đào tạo và diễn tập", "Mô phỏng nguyên lý", "Rơ le bảo vệ", ...(ten ? [ten] : [])]
}
