import { useEffect, useRef, useState } from "react"
import { ChevronDown, Zap } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Variant } from "@/shell/types"
import { cn } from "@/lib/utils"
import { useStore } from "./store"
import type { Incident } from "./types"
import { heThongTen, MucBadge, sections, SourceButton, Steps, trichDan } from "./common"

/** Màu khung Xử lý ngay theo mức sự cố, cùng tông với nhãn mức: đỏ cho dừng máy / khẩn cấp, vàng cho về không tải / báo động */
const KHUNG: Record<string, { box: string; title: string; so: string }> = {
  do: { box: "border-l-[#B91C1C] bg-[#FEF2F2]", title: "text-[#B91C1C]", so: "bg-[#B91C1C]" },
  vang: { box: "border-l-[#D97706] bg-[#FFFBEB]", title: "text-[#B45309]", so: "bg-[#D97706]" },
  xanh: { box: "border-l-[#1D56B8] bg-[#EFF6FF]", title: "text-[#1E3A8A]", so: "" },
}
const toneKhung = (muc: Incident["muc"]) =>
  KHUNG[muc === "dung-may" || muc === "khan-cap" ? "do" : muc === "khong-tai" || muc === "bao-dong" ? "vang" : "xanh"]

function Header({ i }: { i: Incident }) {
  const { data } = useStore()
  const t = data?.taiLieu.find((x) => x.id === i.taiLieuId)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-[13px] leading-[1.4] font-medium text-[#64748B]">
        <span className="tabular-nums">Điều {i.dieu}</span>
        <span>·</span>
        <span>{heThongTen(data?.heThong ?? [], i.heThong)}</span>
      </div>
      <h1 className="text-left text-[22px] leading-[1.35] font-bold text-foreground">{i.ten}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <MucBadge muc={i.muc} />
        <span className="text-muted-foreground text-[13px]">{trichDan(i, t, false)}</span>
        <SourceButton i={i} size="sm" className="ml-auto" />
      </div>
    </div>
  )
}

/** Nội dung một sự cố: Xử lý ngay nổi bật, các mục xếp chồng, thanh nhảy nhanh tới từng mục */
export function IncidentView({ i }: { i: Incident; variant?: Variant }) {
  const t = useStore().data?.taiLieu.find((x) => x.id === i.taiLieuId)
  const secs = sections(i, t)
  const tenXuLy = i.khongTach ? "Xử lý" : "Xử lý ngay"
  const tabs = [{ id: "xu-ly-ngay", label: tenXuLy }, ...secs.filter((s) => s.id !== "trich-dan").map((s) => ({ id: s.id, label: s.short ?? s.title }))]
  // Nút đang sáng đổi theo vị trí cuộn: là mục cuối cùng đã cuộn tới mép dưới thanh nút
  const [active, setActive] = useState("xu-ly-ngay")
  const khoa = useRef(0) // tạm không theo dõi cuộn ngay sau khi bấm, để nút vừa bấm giữ sáng trong lúc trang trượt tới
  const navRef = useRef<HTMLElement>(null)
  const ids = tabs.map((x) => x.id).join(",")
  useEffect(() => {
    setActive("xu-ly-ngay")
    const ds = ids.split(",")
    const capNhat = (e?: Event) => {
      if (Date.now() < khoa.current) return
      const nguong = (navRef.current?.getBoundingClientRect().bottom ?? 0) + 12
      let cur = ds[0]
      for (const id of ds) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= nguong) cur = id
      }
      // cuộn hết trang mà mục cuối chưa lên tới thanh nút: chọn mục cuối nếu đã hiện trên màn hình
      // chỉ xét vùng cuộn chứa trang sự cố (bỏ qua khi cuộn danh sách bên trái)
      const t = e?.target instanceof HTMLElement && navRef.current && e.target.contains(navRef.current) ? e.target : null
      const kc = t ?? document.scrollingElement
      const cuoi = document.getElementById(ds[ds.length - 1])
      if (kc && kc.scrollHeight - kc.scrollTop - kc.clientHeight < 2 && cuoi && cuoi.getBoundingClientRect().top < window.innerHeight) cur = ds[ds.length - 1]
      setActive(cur)
    }
    window.addEventListener("scroll", capNhat, { capture: true, passive: true })
    capNhat()
    return () => window.removeEventListener("scroll", capNhat, { capture: true })
  }, [i.id, ids])
  const bam = (e: React.MouseEvent, id: string) => {
    khoa.current = Date.now() + 900
    setActive(id)
    jump(e, id)
  }
  return (
    <div className="flex flex-col gap-4">
      <Header i={i} />
      <nav ref={navRef} className="bg-background/95 sticky top-0 z-10 -mx-1 flex gap-1.5 overflow-x-auto px-1 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((x) => (
          <a key={x.id} href={`#${x.id}`} onClick={(e) => bam(e, x.id)} aria-current={active === x.id ? "true" : undefined}
            className={cn("shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium transition-colors",
              active === x.id ? "bg-primary text-primary-foreground border-primary" : "bg-card text-primary hover:bg-accent")}>
            {x.label}
          </a>
        ))}
      </nav>
      <section id="xu-ly-ngay" className={cn("scroll-mt-16 rounded-l-none rounded-r-xl border-l-4 p-4", toneKhung(i.muc).box)}>
        <h2 className={cn("mb-3 flex items-center gap-2 text-[16px] leading-[1.4] font-bold", toneKhung(i.muc).title)}><Zap className="size-5" /> {tenXuLy}</h2>
        {i.khongTach && <p className="-mt-2 mb-3 text-[13px] text-foreground">Giữ nguyên thứ tự các bước như quy trình gốc</p>}
        <Steps steps={i.xuLyNgay} big soClass={toneKhung(i.muc).so} />
      </section>
      {secs.map((s) => (
        <Collapsible key={s.id} defaultOpen asChild>
          <Card id={s.id} className="group/muc scroll-mt-16 gap-3 py-4">
            <CardHeader className="px-4">
              <CollapsibleTrigger className="flex w-full items-center gap-2 text-left">
                <CardTitle className="flex flex-1 items-center gap-2 text-[16px] leading-[1.4] font-bold text-[#1E3A8A]">{s.icon}{s.title}</CardTitle>
                <ChevronDown className="size-4 text-[#1E3A8A] transition-transform group-data-[state=closed]/muc:-rotate-90" />
              </CollapsibleTrigger>
            </CardHeader>
            <CollapsibleContent><CardContent className="px-4">{s.body}</CardContent></CollapsibleContent>
          </Card>
        </Collapsible>
      ))}
    </div>
  )
}

// Cuộn tới mục mà không đổi địa chỉ (địa chỉ dùng để chuyển màn hình)
function jump(e: React.MouseEvent, id: string) {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
}
