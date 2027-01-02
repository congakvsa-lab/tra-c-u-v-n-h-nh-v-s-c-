import { cn } from "@/lib/utils"
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { ChevronRight, type LucideIcon } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Toaster } from "sonner"
import { Button } from "@/components/ui/button"
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TooltipProvider } from "@/components/ui/tooltip"
import { go, type AppConfig, type Screen } from "./types"
import logo from "@/assets/logo.png"

/** Nhóm menu dạng cây: bấm tiêu đề để mở/thu gọn. Nhóm chứa trang đang mở tự mở ra;
 *  chuyển sang trang thuộc nhóm khác thì nhóm này tự thu lại, chỉ còn tiêu đề. */
/** Nhóm mục con của một màn hình; màn hình có thể quyết định nhóm có tự mở hay không */
function NhomSubmenu({ s, dangO, icon }: { s: Screen; dangO: boolean; icon?: LucideIcon }) {
  const mo = (s.useSubmenuMo ?? luonMo)()
  const Sub = s.submenu!
  return (
    <div>
      <NhomMenu ten={s.submenuTitle ?? s.label} icon={icon} dangMo={dangO && mo}><Sub /></NhomMenu>
    </div>
  )
}
const luonMo = () => true

/** Kiểu accordion: mỗi lúc chỉ một nhóm cấp 1 mở; nhóm chứa trang đang xem tự mở khi chuyển trang */
const NhomMoCtx = createContext<{ mo: string | null; datMo: (k: string | null) => void }>({ mo: null, datMo: () => {} })

function NhomMenu({ ten, icon: Icon, dangMo, children }: { ten: string; icon?: LucideIcon; dangMo: boolean; children: ReactNode }) {
  const { mo: nhomMo, datMo } = useContext(NhomMoCtx)
  useEffect(() => { if (dangMo) datMo(ten) }, [dangMo, ten, datMo])
  const mo = nhomMo === ten
  const doi = (v: boolean) => datMo(v ? ten : null)
  return (
    <Collapsible open={mo} onOpenChange={doi} asChild>
      <SidebarGroup>
        <SidebarGroupLabel asChild data-cha={dangMo || undefined} className="cap1 h-9 text-[14px] text-white hover:bg-white/10 hover:text-white">
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-2">
            {Icon && <Icon />}
            <span className="flex-1 text-left">{ten.charAt(0) + ten.slice(1).toLowerCase()}</span>
            <ChevronRight className={"chev transition-transform duration-200" + (mo ? " rotate-90" : "")} />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        <CollapsibleContent>
          <SidebarGroupContent className="nhanh mt-0.5 ml-[44px] w-auto">{children}</SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}

/** Tiêu đề đầu trang: Nhóm › Mục › Mục con; màn hình có thể tự cho tiêu đề riêng (useTieuDe) */
function TieuDe({ s }: { s: Screen }) {
  const rieng = (s.useTieuDe ?? khongRieng)()
  const td = rieng ?? [...(s.menuGroup ? [s.menuGroup.charAt(0) + s.menuGroup.slice(1).toLowerCase()] : []), ...s.label.split(" – ")]
  return (
    <h1 className="flex flex-wrap items-center gap-x-1.5 text-[18px] leading-[1.4] text-[#0F172A]">
      {td.map((t, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight className="size-4 text-[#94A3B8]" aria-hidden />}
          <span className={i === td.length - 1 ? "font-semibold" : "text-[#64748B]"}>{t}</span>
        </span>
      ))}
    </h1>
  )
}
const khongRieng = () => null

// Khung trang dùng chung: không chứa nghiệp vụ. Nội dung khai báo trong src/app/config.tsx
/** màn hình nhỏ (menu trượt ra): chọn trang xong thì tự đóng menu */
function DongMenuKhiChuyen({ hash }: { hash: string }) {
  const { setOpenMobile } = useSidebar()
  useEffect(() => { setOpenMobile(false) }, [hash, setOpenMobile])
  return null
}

export function AppShell({ config }: { config: AppConfig }) {
  const asked = new URLSearchParams(location.search).get("v")
  const [variantId, setVariantId] = useState(asked ?? config.variants[0].id)
  const [hash, setHash] = useState(location.hash.slice(1))
  const variant = config.variants.find((v) => v.id === variantId) ?? config.variants[0]
  const screen = config.screens.find((s) => s.id === hash) ?? config.screens[0]

  const menu = config.screens.filter((s) => !s.hidden && !s.parent && !s.menuGroup)
  // các nhóm menu riêng (ví dụ TÀI LIỆU → Báo cáo sự cố), theo thứ tự khai báo
  const groups = [...new Set(config.screens.filter((s) => !s.hidden && !s.parent && s.menuGroup).map((s) => s.menuGroup as string))]
  const activeId = screen.parent ?? screen.id
  const [nhomMo, datNhomMo] = useState<string | null>(null)
  // Tiêu đề đầu trang chạy theo menu (tên màn hình viết "A – B" thì tách thành hai cấp)
  const goc = config.screens.find((s) => s.id === activeId) ?? screen

  useEffect(() => {
    const onHash = () => setHash(location.hash.slice(1))
    window.addEventListener("hashchange", onHash)
    return () => window.removeEventListener("hashchange", onHash)
  }, [])
  useEffect(() => {
    document.body.dataset.style = variant.id
    document.body.classList.toggle("dark", getComputedStyle(document.body).colorScheme === "dark")
    document.title = config.name
  }, [variant.id, config.name])

  const brand = (
    <div className="flex flex-col gap-1.5">
      <img src={logo} alt="Logo đơn vị" className="mx-auto h-[72px] w-auto object-contain" />
      <div className="px-1 text-center">
        {/* dưới logo ghi tên đơn vị (subtitle) nếu có, không thì ghi tên ứng dụng; dòng phụ nhỏ màu xanh nhạt */}
        <div className="text-[13px] leading-[1.3] font-normal text-white/60">{config.subtitle ?? config.name}</div>
        {config.subnote && <div className="mt-0.5 text-[12px] leading-[1.3] text-[#93C5FD]">{config.subnote}</div>}
      </div>
    </div>
  )
  const body = <main className={cn("@container/main flex min-w-0 flex-1 flex-col gap-6", screen.sat ? "p-2 pb-[104px]" : "p-4 pb-[104px] lg:p-6 lg:pb-[104px]")}><screen.component variant={variant} /></main>

  // Nút đổi phong cách nằm trên đầu trang để không che nội dung
  const switcher = config.variants.length > 1 && (
    <div className="ml-auto flex flex-wrap items-center gap-1 rounded-lg border border-dashed px-2 py-1 text-xs">
      <span className="text-muted-foreground">Chọn phong cách:</span>
      {config.variants.map((v) => (
        <Button key={v.id} size="sm" variant={v.id === variant.id ? "default" : "ghost"} onClick={() => setVariantId(v.id)}>{v.label}</Button>
      ))}
    </div>
  )

  return (
    <TooltipProvider>
      {variant.layout === "sidebar" ? (
        <NhomMoCtx.Provider value={{ mo: nhomMo, datMo: datNhomMo }}>
        <SidebarProvider style={{ "--sidebar-width": "264px" } as CSSProperties}>
          <DongMenuKhiChuyen hash={hash} />
          <Sidebar variant="inset">
            <SidebarHeader className="relative z-10 p-3 pb-0">{brand}<div className="-mx-0.5 mt-1 border-t border-white/15" /></SidebarHeader>
            <SidebarContent className="relative z-10 pb-3">
              {/* Nhóm 1: chức năng */}
              <SidebarGroup><SidebarGroupContent><SidebarMenu>
                {menu.filter((s) => !s.menuBottom).map((s) => s.menuItem ? <s.menuItem key={s.id} /> : (
                  <SidebarMenuItem key={s.id}><SidebarMenuButton className="cap1" isActive={s.id === activeId && !s.submenu} onClick={() => go(s.id)}><s.icon /><span>{s.label}</span></SidebarMenuButton></SidebarMenuItem>
                ))}
              </SidebarMenu></SidebarGroupContent></SidebarGroup>
              {/* Nhóm 2: mục con của màn hình (ví dụ các phân hệ thiết bị), có tiêu đề nhóm nhỏ */}
              {menu.filter((s) => s.submenu).map((s) => s.submenu && (
                <NhomSubmenu key={s.id} s={s} dangO={s.id === activeId} icon={config.groupIcons?.[s.submenuTitle ?? ""]} />
              ))}
              {/* Nhóm 3 trở đi: các nhóm menu riêng, cùng kiểu với PHÂN HỆ THIẾT BỊ */}
              {groups.map((g) => (
                <NhomMenu key={g} ten={g} icon={config.groupIcons?.[g]} dangMo={config.screens.some((s) => s.menuGroup === g && s.id === activeId)}>
                  <SidebarMenu>
                    {config.screens.filter((s) => s.menuGroup === g && !s.hidden && !s.parent).map((s) => s.menuItem ? <s.menuItem key={s.id} /> : (
                      <SidebarMenuItem key={s.id}><SidebarMenuButton isActive={s.id === activeId} className="cursor-pointer" onClick={() => go(s.id)}><span>{s.label}</span></SidebarMenuButton></SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </NhomMenu>
              ))}
            </SidebarContent>
            {/* Ghim ở đáy thanh menu, có đường kẻ ngăn phía trên: các mục đặt dưới cùng (ví dụ Biên soạn) */}
            {menu.some((s) => s.menuBottom) && (
              <SidebarFooter className="relative z-10 px-[10px] pt-0 pb-3">
                <div className="border-t border-white/25 pt-2">
                  <SidebarMenu>
                    {menu.filter((s) => s.menuBottom).map((s) => (
                      <SidebarMenuItem key={s.id}><SidebarMenuButton className="cap1" isActive={s.id === activeId} onClick={() => go(s.id)}><s.icon /><span>{s.label}</span></SidebarMenuButton></SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </div>
              </SidebarFooter>
            )}
          </Sidebar>
          <SidebarInset className="min-w-0">
            <header className="flex min-h-14 flex-wrap items-center gap-3 border-b px-4 py-1.5 lg:px-6"><SidebarTrigger /><TieuDe key={goc.id} s={goc} />{switcher}{screen.headerExtra && <div className="ml-auto"><screen.headerExtra /></div>}</header>
            {body}
          </SidebarInset>
        </SidebarProvider>
        </NhomMoCtx.Provider>
      ) : (
        <div className="bg-background min-h-svh">
          <header className="bg-card flex flex-wrap items-center gap-x-8 gap-y-3 border-b px-4 py-3 lg:px-8">
            {brand}
            {variant.layout === "topbar" && (
              <nav className="flex flex-wrap gap-1">
                {menu.map((s) => (
                  <Button key={s.id} variant={s.id === activeId ? "default" : "ghost"} onClick={() => go(s.id)}><s.icon /> {s.label}</Button>
                ))}
              </nav>
            )}
            {switcher}
          </header>
          <div className="mx-auto flex max-w-7xl flex-col">
            {variant.layout === "tabs" && (
              <Tabs value={activeId} onValueChange={go} className="bg-card border-b px-4 py-2 lg:px-6">
                <TabsList variant="line">{menu.map((s) => <TabsTrigger key={s.id} value={s.id}><s.icon /> {s.label}</TabsTrigger>)}</TabsList>
              </Tabs>
            )}
            {body}
          </div>
        </div>
      )}
      {config.floating && !["bien-soan", "hoc-ro-le", "kich-tu", "nhat-thu"].includes(activeId) && <config.floating />}
      <Toaster richColors position="top-center" />
    </TooltipProvider>
  )
}
