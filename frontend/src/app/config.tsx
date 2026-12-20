import { Activity, Factory, FilePenLine, FolderOpen, GraduationCap, ListChecks, FileText, Link2, Search, Siren, TriangleAlert, PenLine, Radio, Zap } from "lucide-react"
import type { AppConfig } from "@/shell/types"
import { IncidentPage, Lookup, LookupSubmenu, TraCuuMenuItem, useSubmenuMoTraCuu } from "./Lookup"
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
import { MoPhongLamViecMenu } from "./MoPhongLamViecMenu"

const MAU = import.meta.env.MODE === "mockup"

// Soạn kịch bản (GĐ6) mới là giao diện mẫu, chỉ có trong bản mẫu `npm run mockup`.

export const config: AppConfig = {
  name: "Vận hành và Xử lý sự cố",
  subtitle: "Phân xưởng vận hành",
  icon: Siren,
  screens: [
    { id: "tra-cuu", label: "Tra cứu", icon: Search, component: Lookup, menuItem: TraCuuMenuItem, submenu: LookupSubmenu, useSubmenuMo: useSubmenuMoTraCuu, submenuTitle: "PHÂN HỆ THIẾT BỊ", headerExtra: SyncStatus },
    { id: "su-co", label: "Xử lý sự cố", icon: TriangleAlert, component: IncidentPage, parent: "tra-cuu", headerExtra: SyncStatus },
    { id: "bien-soan", label: "Biên soạn", icon: FilePenLine, component: Editor, menuBottom: true },
    { id: "soat", label: "Soát và duyệt", icon: PenLine, component: Review, parent: "bien-soan" },
    { id: "bao-cao", label: "Báo cáo sự cố", icon: FileText, component: BaoCao, menuGroup: "TÀI LIỆU", headerExtra: SyncStatus },
    { id: "lien-dong", label: "Liên động thiết bị", icon: Link2, component: LienDong, menuGroup: "TÀI LIỆU" },
    { id: "tin-hieu", label: "Tín hiệu tổ máy", icon: Radio, component: TinHieu, menuGroup: "TÀI LIỆU", menuItem: TinHieuMenu },
    { id: "mo-phong", label: "Diễn tập sự cố", icon: Activity, component: MoPhong, menuGroup: "ĐÀO TẠO" },
    { id: "sat-hach", label: "Sát hạch", icon: GraduationCap, component: SatHach, menuGroup: "ĐÀO TẠO" },
    { id: "hoc-ro-le", label: "Mô phỏng nguyên lý – Rơ le", icon: Zap, component: HocRoLe, menuGroup: "ĐÀO TẠO", menuItem: MoPhongLamViecMenu },
    ...(MAU ? [
      { id: "dien-tap-7", label: "Diễn tập 7 bước (mẫu)", icon: Activity, component: DienTap7Mau, menuGroup: "ĐÀO TẠO" },
      { id: "kich-ban", label: "Soạn kịch bản (mẫu)", icon: ListChecks, component: KichBanMau, menuGroup: "ĐÀO TẠO" },
    ] : []),
  ],
  variants: [{ id: "a", label: "Chia đôi danh sách", layout: "sidebar" }],
  floating: MAU ? HoiDapMau : HoiDap,
  groupIcons: { "PHÂN HỆ THIẾT BỊ": Factory, "TÀI LIỆU": FolderOpen, "ĐÀO TẠO": GraduationCap },
}
