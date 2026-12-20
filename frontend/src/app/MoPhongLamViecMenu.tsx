// Menu ĐÀO TẠO → "Mô phỏng làm việc" (mở ra các mục con). Hiện có: Rơ le.
import { useEffect, useState } from "react"
import { ChevronRight } from "lucide-react"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { go } from "@/shell/types"

/** Mục con: thêm mô phỏng mới thì thêm một dòng (id màn hình, tên trên menu) */
const MUC_CON: { id: string; ten: string }[] = [
  { id: "hoc-ro-le", ten: "Rơ le" },
]

export function MoPhongLamViecMenu() {
  const dangXem = MUC_CON.some((m) => location.hash.slice(1) === m.id)
  const [mo, setMo] = useState(dangXem)
  useEffect(() => { setMo(dangXem) }, [dangXem])
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="cursor-pointer" onClick={() => setMo((v) => !v)} aria-expanded={mo}>
        <span className="flex-1">Mô phỏng làm việc</span>
        <ChevronRight className={cn("size-4 transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="ml-3 mt-0.5 border-l border-white/20 pl-2">
          {MUC_CON.map((m) => (
            <SidebarMenuItem key={m.id}>
              <SidebarMenuButton size="sm" className="cursor-pointer text-[13px]" isActive={location.hash.slice(1) === m.id} onClick={() => go(m.id)}>
                <span>{m.ten}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      )}
    </SidebarMenuItem>
  )
}
