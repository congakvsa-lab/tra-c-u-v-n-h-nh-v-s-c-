import { useEffect, useRef, useState } from "react"
import { ChevronDown, ChevronRight, Radio, Zap } from "lucide-react"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Variant } from "@/shell/types"
import { cn } from "@/lib/utils"
import { useStore, type TinHieuKQ } from "./store"
import { api } from "./api"
import { moBangTinHieu } from "./TimChung"
import type { Incident } from "./types"
import { heThongTen, MucBadge, sections, SourceButton, Steps, trichDan } from "./common"

/** Màu khung Xử lý ngay theo mức sự cố, cùng tông với nhãn mức: đỏ cho dừng máy / khẩn cấp, vàng cho về không tải / báo động */
const KHUNG: Record<string, { box: string; title: string; so: string }> = {
  do: { box: "border-l-[#B91C1C] bg-[#FEF2F2]", title: "text-[#B91C1C]", so: "bg-[#B91C1C]" },
  vang: { box: "border-l-[#D97706] bg-[#FFFBEB]", title: "text-[#B45309]", so: "bg-[#D97706]" },
  lam: { box: "border-l-[#3B82F6] bg-[#EFF6FF]", title: "text-[#1D4ED8]", so: "bg-[#3B82F6]" },
  xanh: { box: "border-l-[#0284C7] bg-[#EFF6FF]", title: "text-[#1E3A8A]", so: "" },
}
const toneKhung = (muc: Incident["muc"]) =>
  KHUNG[muc === "dung-may" || muc === "khan-cap" ? "do" : muc === "khong-tai" ? "vang" : muc === "bao-dong" ? "lam" : "xanh"]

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
  const lq = useTinHieuLienQuan(i.id)
  const secs = themLienQuan(sections(i, t), lq)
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

/** Tín hiệu trong các bảng tín hiệu mà sự cố nhắc tới (tên hoặc mã) */
function useTinHieuLienQuan(id: number) {
  const [ds, setDs] = useState<TinHieuKQ[]>([])
  useEffect(() => {
    let con = true
    setDs([])
    api<{ ketQua: TinHieuKQ[] }>(`/su-co/${id}/tin-hieu`).then((r) => { if (con) setDs(r.ketQua) }).catch(() => { /* không có mạng: bỏ qua mục này */ })
    return () => { con = false }
  }, [id])
  return ds
}

/** Gắn "Tín hiệu liên quan" vào cuối mục Tín hiệu và hiện tượng (không thêm nút mới trên thanh nhảy nhanh) */
function themLienQuan(secs: ReturnType<typeof sections>, lq: TinHieuKQ[]) {
  if (!lq.length) return secs
  const khoi = (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1E293B]"><Radio className="size-4 text-[#0284C7]" />Tín hiệu liên quan trong bảng tín hiệu</p>
      <div className="divide-y rounded-lg border">
        {lq.map((d) => (
          <button key={d.id} type="button" onClick={() => moBangTinHieu(d)} title="Mở bảng tín hiệu"
            className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left hover:bg-[#F0F9FF]">
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[14px] font-semibold text-[#0F172A]">{d.tinHieu}</span>
              <span className="text-[12.5px] text-[#64748B]">{d.tenBang}{d.viTri ? ` · ${d.viTri.replace(/\n/g, " · ")}` : ""}</span>
            </span>
            {d.ma && <code className="rounded-[6px] border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-[family-name:var(--app-font-mono)] text-[12.5px] font-medium">{d.ma}</code>}
            <ChevronRight className="size-4 shrink-0 text-[#94A3B8]" />
          </button>
        ))}
      </div>
    </div>
  )
  const k = secs.findIndex((s) => s.id === "hien-tuong")
  if (k < 0) return [{ id: "hien-tuong", title: "Tín hiệu liên quan", short: "Tín hiệu", body: khoi }, ...secs]
  return secs.map((s, j) => (j === k ? { ...s, body: <div className="flex flex-col gap-4">{s.body}{khoi}</div> } : s))
}
