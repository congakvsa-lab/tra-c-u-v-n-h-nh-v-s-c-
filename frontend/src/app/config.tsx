import { NutAmVaSangToiTieuDe, NutSangToiTieuDe } from "./mpGiaoDien"
import { Activity, Factory, FilePenLine, FolderOpen, GraduationCap, ListChecks, FileText, Link2, Search, Siren, TriangleAlert, PenLine, Radio, Zap } from "lucide-react"
import type { AppConfig } from "@/shell/types"
import { IncidentPage, Lookup, LookupSubmenu, TraCuuMenuItem, useSubmenuMoTraCuu, useTieuDeTraCuu } from "./Lookup"
import { SyncStatus } from "./common"
import { Editor } from "./Editor"
import { Review } from "./Review"
import { BaoCao } from "./BaoCao"
import { LienDong } from "./LienDong"
import { TinHieu, TinHieuMenu } from "./TinHieu"
import { MoPhong, SatHach } from "./MoPhong"
import { KichBanMau } from "./KichBanMau"
import { DienTap7Mau } from "./DienTap7Mau"
import { HoiDapMau } from "./HoiDapMau"
import { HoiDap } from "./HoiDap"
import { HocRoLe } from "./HocRoLe"
import { useTieuDeRoLe } from "./tenBV"
import { MoPhongLamViecMenu } from "./MoPhongLamViecMenu"
import { KichTu } from "./KichTu"
import { ThaoTacNhatThu } from "./ThaoTacNhatThu"

const MAU = import.meta.env.MODE === "mockup"

// Soạn kịch bản (GĐ6) mới là giao diện mẫu, chỉ có trong bản mẫu `npm run mockup`.

export const config: AppConfig = {
  name: "Vận hành và Xử lý sự cố",
  subtitle: "Phân xưởng vận hành",
  icon: Siren,
  screens: [
    { id: "tra-cuu", label: "Tra cứu", icon: Search, component: Lookup, menuItem: TraCuuMenuItem, submenu: LookupSubmenu, useSubmenuMo: useSubmenuMoTraCuu, useTieuDe: useTieuDeTraCuu, submenuTitle: "PHÂN HỆ THIẾT BỊ", headerExtra: SyncStatus },
    { id: "su-co", label: "Xử lý sự cố", icon: TriangleAlert, component: IncidentPage, parent: "tra-cuu", headerExtra: SyncStatus },
    { id: "bien-soan", label: "Biên soạn", icon: FilePenLine, component: Editor, menuBottom: true },
    { id: "soat", label: "Soát và duyệt", icon: PenLine, component: Review, parent: "bien-soan" },
    { id: "bao-cao", label: "Báo cáo sự cố", icon: FileText, component: BaoCao, menuGroup: "TÀI LIỆU THIẾT BỊ", headerExtra: SyncStatus },
    { id: "lien-dong", label: "Liên động thiết bị", icon: Link2, component: LienDong, menuGroup: "TÀI LIỆU THIẾT BỊ" },
    { id: "tin-hieu", label: "Tín hiệu tổ máy", icon: Radio, component: TinHieu, menuGroup: "TÀI LIỆU THIẾT BỊ", menuItem: TinHieuMenu },
    { id: "mo-phong", label: "Diễn tập sự cố", icon: Activity, component: MoPhong, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP" },
    { id: "sat-hach", label: "Sát hạch", icon: GraduationCap, component: SatHach, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP" },
    { id: "hoc-ro-le", label: "Mô phỏng – Rơ le bảo vệ", icon: Zap, component: HocRoLe, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP", menuItem: MoPhongLamViecMenu, useTieuDe: useTieuDeRoLe, headerExtra: NutAmVaSangToiTieuDe, sat: true },
    { id: "kich-tu", label: "Mô phỏng – Hệ thống kích từ", icon: Zap, component: KichTu, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP", hidden: true, headerExtra: NutSangToiTieuDe, sat: true },
    { id: "nhat-thu", label: "Mô phỏng – Thao tác nhất thứ", icon: Factory, component: ThaoTacNhatThu, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP", hidden: true, headerExtra: NutAmVaSangToiTieuDe, sat: true },
    ...(MAU ? [
      { id: "dien-tap-7", label: "Diễn tập 7 bước (mẫu)", icon: Activity, component: DienTap7Mau, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP" },
      { id: "kich-ban", label: "Soạn kịch bản (mẫu)", icon: ListChecks, component: KichBanMau, menuGroup: "ĐÀO TẠO VÀ DIỄN TẬP" },
    ] : []),
  ],
  variants: [{ id: "a", label: "Chia đôi danh sách", layout: "sidebar" }],
  floating: MAU ? HoiDapMau : HoiDap,
  groupIcons: { "PHÂN HỆ THIẾT BỊ": Factory, "TÀI LIỆU THIẾT BỊ": FolderOpen, "ĐÀO TẠO VÀ DIỄN TẬP": GraduationCap },
}
