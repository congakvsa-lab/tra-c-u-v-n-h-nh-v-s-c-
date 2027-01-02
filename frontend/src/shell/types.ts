import type { ComponentType } from "react"
import type { LucideIcon } from "lucide-react"

export type Layout = "sidebar" | "topbar" | "tabs"
export type Variant = { id: "a" | "b" | "c"; label: string; layout: Layout }
export type ScreenProps = { variant: Variant }
export type Screen = {
  id: string; label: string; icon: LucideIcon; component: ComponentType<ScreenProps>
  /** Màn hình con (chi tiết, thêm, sửa): không lên menu, menu vẫn sáng ở màn hình cha */
  parent?: string
  /** Không lên menu (ví dụ đăng nhập) */
  hidden?: boolean
  /** Mục con hiện ngay dưới mục này trên menu (thành phần do màn hình cung cấp) */
  submenu?: ComponentType
  /** Tiêu đề nhóm của mục con (mục con hiện thành nhóm riêng dưới menu chính) */
  submenuTitle?: string
  /** Khi đang ở màn hình này, nhóm mục con có tự mở không (mặc định có); là hook React, gọi mỗi lần vẽ menu */
  useSubmenuMo?: () => boolean
  /** Tiêu đề đầu trang riêng (hook React), ví dụ Tra cứu đang ở một phân hệ: ["Phân hệ thiết bị", "Tổ máy"]; null thì dùng mặc định */
  useTieuDe?: () => string[] | null
  /** Thông tin nhỏ hiện ở bên phải thanh tiêu đề khi đang mở màn hình này */
  headerExtra?: ComponentType
  /** Hiện trên menu trong một nhóm riêng có tiêu đề này (ví dụ "TÀI LIỆU"), không nằm ở nhóm chức năng */
  menuGroup?: string
  /** Lề quanh nội dung hẹp (khoảng 8 điểm ảnh), cho các trang mô phỏng cần rộng chỗ */
  sat?: boolean
  /** Đặt mục này ở dưới cùng thanh menu, sau mọi nhóm */
  menuBottom?: boolean
  /** Trong nhóm menu, thay nút thường bằng thành phần riêng (ví dụ cây mục con nhiều tầng) */
  menuItem?: ComponentType
}
export type AppConfig = {
  name: string; subtitle?: string; subnote?: string; icon: LucideIcon; screens: Screen[]; variants: Variant[]
  /** Biểu tượng cho tiêu đề nhóm menu (theo tên nhóm hoặc submenuTitle) */
  groupIcons?: Record<string, LucideIcon>
  /** Thành phần nổi ở mọi trang (ví dụ nút Hỏi đáp góc dưới phải) */
  floating?: ComponentType
}

/** Chuyển màn hình từ bất kỳ đâu */
export const go = (screenId: string) => { location.hash = screenId }
