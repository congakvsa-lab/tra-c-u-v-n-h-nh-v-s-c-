import { FilePenLine, Search, Siren, TriangleAlert, PenLine } from "lucide-react"
import type { AppConfig } from "@/shell/types"
import { IncidentPage, Lookup, LookupSubmenu } from "./Lookup"
import { SyncStatus } from "./common"
import { Editor } from "./Editor"
import { Review } from "./Review"

export const config: AppConfig = {
  name: "Tra cứu vận hành và sự cố",
  subtitle: "Phân xưởng vận hành",
  subnote: "Nhà máy Thủy điện Đồng Nai 3, 4",
  icon: Siren,
  screens: [
    { id: "tra-cuu", label: "Tra cứu sự cố", icon: Search, component: Lookup, submenu: LookupSubmenu, submenuTitle: "PHÂN HỆ", headerExtra: SyncStatus },
    { id: "su-co", label: "Xử lý sự cố", icon: TriangleAlert, component: IncidentPage, parent: "tra-cuu", headerExtra: SyncStatus },
    { id: "bien-soan", label: "Biên soạn quy trình", icon: FilePenLine, component: Editor },
    { id: "soat", label: "Soát và duyệt", icon: PenLine, component: Review, parent: "bien-soan" },
  ],
  variants: [{ id: "a", label: "Chia đôi danh sách", layout: "sidebar" }],
}
