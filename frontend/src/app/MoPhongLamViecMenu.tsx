// Menu ĐÀO TẠO → "Mô phỏng" (mở ra các mục con). Hiện có: Rơ le, Kích từ, Thao tác nhất thứ.
import { useEffect, useState } from "react"
import { ChevronRight } from "lucide-react"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { go } from "@/shell/types"

/** Mục con: thêm mô phỏng mới thì thêm một dòng (id màn hình, tên trên menu) */
const MUC_CON: { id: string; ten: string }[] = [
  { id: "hoc-ro-le", ten: "Rơ le bảo vệ" },
  { id: "kich-tu", ten: "Hệ thống kích từ" },
  { id: "nhat-thu", ten: "Thao tác nhất thứ" },
]

export function MoPhongLamViecMenu() {
  const dangXem = MUC_CON.some((m) => location.hash.slice(1) === m.id)
  const [mo, setMo] = useState(dangXem)
  useEffect(() => { setMo(dangXem) }, [dangXem])
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="cursor-pointer" data-cha={dangXem || undefined} onClick={() => setMo((v) => !v)} aria-expanded={mo}>
        <span className="flex-1">Mô phỏng</span>
        <ChevronRight className={cn("chev transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="nhanh mt-0.5 ml-[18px] w-auto">
          {MUC_CON.map((m) => (
            <SidebarMenuItem key={m.id}>
              <SidebarMenuButton className="cursor-pointer" isActive={location.hash.slice(1) === m.id} onClick={() => go(m.id)}>
                <span>{m.ten}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      )}
    </SidebarMenuItem>
  )
}
