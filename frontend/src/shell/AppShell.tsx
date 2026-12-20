import { useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { ChevronRight, type LucideIcon } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Toaster } from "sonner"
import { Button } from "@/components/ui/button"
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TooltipProvider } from "@/components/ui/tooltip"
import { go, type AppConfig, type Screen } from "./types"
import logo from "@/assets/logo.png"
import truDien from "@/assets/tru-dien.png"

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

function NhomMenu({ ten, icon: Icon, dangMo, children }: { ten: string; icon?: LucideIcon; dangMo: boolean; children: ReactNode }) {
  void ten
  const [mo, setMo] = useState(dangMo)
  useEffect(() => { setMo(dangMo) }, [dangMo])
  const doi = (v: boolean) => setMo(v)
  return (
    <Collapsible open={mo} onOpenChange={doi} asChild>
      <SidebarGroup className="py-1">
        <SidebarGroupLabel asChild className="h-8 text-[14px] font-semibold text-white hover:bg-white/10 hover:text-white">
          <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-2">
            {Icon && <Icon className="size-4" />}
            <span className="flex-1 text-left">{ten.charAt(0) + ten.slice(1).toLowerCase()}</span>
            <ChevronRight className={"size-4 transition-transform duration-200" + (mo ? " rotate-90" : "")} />
          </CollapsibleTrigger>
        </SidebarGroupLabel>
        <CollapsibleContent>
          <SidebarGroupContent className="ml-3 mt-0.5 border-l border-white/20 pl-2">{children}</SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  )
}

// Khung trang dùng chung: không chứa nghiệp vụ. Nội dung khai báo trong src/app/config.tsx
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
    <div className="flex flex-col gap-3">
      <img src={logo} alt="Logo đơn vị" className="mx-auto h-24 w-auto object-contain" />
      <div className="px-1 text-center">
        {/* dưới logo ghi tên đơn vị (subtitle) nếu có, không thì ghi tên ứng dụng; dòng phụ nhỏ màu xanh nhạt */}
        <div className="text-[14px] leading-[1.3] font-bold">{config.subtitle ?? config.name}</div>
        {config.subnote && <div className="mt-0.5 text-[12px] leading-[1.3] text-[#93C5FD]">{config.subnote}</div>}
      </div>
    </div>
  )
  // Trang trí thanh bên: hình trụ điện mờ và các dải màu xanh, đỏ, vàng ở góc dưới.
  // Lấn ra 0,5rem mỗi bên và phía dưới (phần đệm của khung menu) để sát mép màn hình và sát khung nội dung trắng
  const deco = (
    <div aria-hidden className="pointer-events-none absolute -inset-x-2 top-0 -bottom-2 overflow-hidden select-none">
      {/* Khung giữ trụ điện ở giữa (tỉ lệ ảnh gốc 360x553), xoay 4,4 độ cho trụ thẳng đứng.
          Ảnh đã thêm 700 điểm ảnh bên trái, 700 phía trên và 400 bên phải để dây điện kéo dài ra tới mép thanh menu;
          canh theo góc dưới trái: lùi sang trái 700/360 bề ngang khung, cao (553+700)/553 khung. */}
      <div className="absolute bottom-8 left-1/2 aspect-[360/553] h-[51%] -translate-x-1/2 -rotate-[4.4deg] opacity-20">
        <img src={truDien} alt="" className="absolute bottom-0 left-[-194.44%] h-[226.58%] w-auto max-w-none" />
      </div>
      <svg viewBox="0 0 260 160" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-36 w-full opacity-75">
        {/* mỗi dải: [màu, mép trên bên trái, mép trên bên phải, mép dưới bên trái, mép dưới bên phải]; to ở dưới trái (phần dưới khung bị cắt), nhỏ dần về phải, sát đáy */}
        {([["#2F6BE8", 124, 100, 158, 106], ["#E83034", 158, 106, 194, 112], ["#FFC20E", 194, 112, 234, 118]] as const).map(([c, tl, tr, bl, br]) => (
          <path key={c} fill={c} d={`M0 ${tl} Q 90 ${tr + (tl - tr) * 0.2} 260 ${tr} L260 ${br} Q 90 ${br + (bl - br) * 0.2} 0 ${bl} Z`} />
        ))}
        <path fill="#0A2F85" d="M0 234 Q 90 141 260 118 L260 160 L0 160 Z" />
      </svg>
    </div>
  )
  const body = <main className="@container/main flex min-w-0 flex-1 flex-col gap-6 p-4 pb-[104px] lg:p-6 lg:pb-[104px]"><screen.component variant={variant} /></main>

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
        <SidebarProvider style={{ "--sidebar-width": "240px" } as CSSProperties}>
          <Sidebar variant="inset">
            <SidebarHeader className="relative z-10 p-3">{brand}</SidebarHeader>
            {deco}
            <SidebarContent className="relative z-10 pb-28">
              {/* Nhóm 1: chức năng */}
              <SidebarGroup><SidebarGroupContent><SidebarMenu>
                {menu.filter((s) => !s.menuBottom).map((s) => s.menuItem ? <s.menuItem key={s.id} /> : (
                  <SidebarMenuItem key={s.id}><SidebarMenuButton isActive={s.id === activeId && !s.submenu} onClick={() => go(s.id)}><s.icon /><span>{s.label}</span></SidebarMenuButton></SidebarMenuItem>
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
              {/* Cuối cùng: các mục đặt dưới cùng menu (ví dụ Biên soạn quy trình) */}
              {menu.some((s) => s.menuBottom) && (
                <SidebarGroup><SidebarGroupContent><SidebarMenu>
                  {menu.filter((s) => s.menuBottom).map((s) => (
                    <SidebarMenuItem key={s.id}><SidebarMenuButton isActive={s.id === activeId} onClick={() => go(s.id)}><s.icon /><span>{s.label}</span></SidebarMenuButton></SidebarMenuItem>
                  ))}
                </SidebarMenu></SidebarGroupContent></SidebarGroup>
              )}
            </SidebarContent>
          </Sidebar>
          <SidebarInset className="min-w-0">
            <header className="flex min-h-14 flex-wrap items-center gap-3 border-b px-4 py-1.5 lg:px-6"><SidebarTrigger /><h1 className="text-[16px] leading-[1.4] font-semibold text-[#0F172A]">{config.name}</h1>{switcher}{screen.headerExtra && <div className="ml-auto"><screen.headerExtra /></div>}</header>
            {body}
          </SidebarInset>
        </SidebarProvider>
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
      {config.floating && !["bien-soan", "hoc-ro-le"].includes(activeId) && <config.floating />}
      <Toaster richColors position="top-center" />
    </TooltipProvider>
  )
}
