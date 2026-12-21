import { ChiTietTinHieu, KetQuaKhacView } from "./TimChung"
import { CHAM, TrangDau } from "./TrangDau"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ChevronRight, Info, Search, X, TriangleAlert } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { go, type ScreenProps } from "@/shell/types"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { getState, loadTraCuu, openIncident, pick, set, unpick, useStore, useTraCuu, veTongQuan } from "./store"
import { MUC_LABEL, MUC_ORDER, type Incident, type Muc, type ToMay } from "./types"
import { IncidentRow, SyncBar } from "./common"
import { IncidentView } from "./IncidentView"

const TO_MAY: { id: ToMay; label: string }[] = [
  { id: "to-may", label: "Tổ máy" },
  { id: "chung", label: "Hệ thống chung" },
  { id: "tram", label: "Trạm phân phối" },
  { id: "dap-tran", label: "Đập tràn" },
]

/** Nút lọc danh sách theo mức sự cố, cạnh tên nhóm */
const LOC: { id: Muc | "tat-ca"; label: string }[] = [
  { id: "tat-ca", label: "Tất cả" },
  { id: "khan-cap", label: "Khẩn cấp" },
  { id: "dung-may", label: "Dừng máy" },
  { id: "khong-tai", label: "Không tải" },
  { id: "bao-dong", label: "Báo động" },
]

/** Đổi phân hệ hoặc mức lọc ở cột giữa mà vẫn giữ cột giữa và cột phải cùng ngữ cảnh:
 *  sự cố đang xem còn nằm trong danh sách mới thì mở sẵn nhóm hệ thống chứa nó, không thì bỏ chọn */
function doiNguCanh(toMay: ToMay, loc: Muc | "tat-ca") {
  const { data, id } = getState()
  const cur = data?.suCo.find((x) => x.id === id)
  const he = cur && (loc === "tat-ca" || cur.muc === loc) ? data?.heThong.find((h) => h.thuoc === toMay && cur.heThong.includes(h.id)) : undefined
  if (cur && !he) unpick()
  set({ toMay, loc, heThong: he?.id ?? null, query: "", tongQuan: false })
}

/** Ba mục con của "Tra cứu" trên menu trái: bấm mục nào thì danh sách hệ thống của nhóm đó hiện ở trang Tra cứu */
export function LookupSubmenu() {
  const s = useStore()
  // chỉ tô sáng khi đang ở trang Tra cứu hoặc trang xem sự cố (không tô khi đang ở Biên soạn)
  const dangTraCuu = ["", "tra-cuu", "su-co"].includes(location.hash.slice(1))
  return (
    <SidebarMenu>
      {TO_MAY.map((t) => (
        <SidebarMenuItem key={t.id}>
          <SidebarMenuButton isActive={dangTraCuu && !s.tongQuan && s.toMay === t.id} className="cursor-pointer" onClick={() => { doiNguCanh(t.id, s.loc); go("tra-cuu"); void loadTraCuu() }}>
            <span>{t.label}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

/** Mục "Tra cứu" trên menu: sáng khi trang Tra cứu đang ở dạng tổng quan; bấm thì về tổng quan */
/** Nhóm "PHÂN HỆ THIẾT BỊ" trên menu chỉ tự mở khi đang ở một phân hệ, không mở ở trang tổng quan */
export const useSubmenuMoTraCuu = () => !useStore().tongQuan
/** Tiêu đề đầu trang khi đang ở một phân hệ: Phân hệ thiết bị › Tổ máy */
export const useTieuDeTraCuu = () => {
  const s = useStore()
  const ten = TO_MAY.find((t) => t.id === s.toMay)?.label
  return !s.tongQuan && ten ? ["Phân hệ thiết bị", ten] : null
}

export function TraCuuMenuItem() {
  const s = useStore()
  const dangTraCuu = ["", "tra-cuu", "su-co"].includes(location.hash.slice(1))
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="cap1" isActive={dangTraCuu && s.tongQuan} onClick={veTongQuan}><Search /><span>Tra cứu</span></SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/** Cột trái ở dạng tổng quan: 4 ô phân hệ có số sự cố, bấm để vào phân hệ */
function TongQuanPhanHe({ pub, motHang }: { pub: Incident[]; motHang?: boolean }) {
  const s = useStore()
  const so = TO_MAY.map((t) => {
    const he = new Set((s.data?.heThong ?? []).filter((h) => h.thuoc === t.id).map((h) => h.id))
    return pub.filter((i) => i.heThong.some((h) => he.has(h))).length
  })
  const tong = so.reduce((a, b) => a + b, 0)
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="flex items-center gap-1.5 px-1 text-[15px] font-semibold text-[#1E293B]">
        Phân hệ thiết bị
        {tong !== pub.length && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" aria-label="Vì sao tổng các ô lớn hơn" className="cursor-help text-[#94A3B8] hover:text-[#0284C7]"><Info className="size-4" /></button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs">Một số sự cố thuộc hai phân hệ nên tổng các ô ({tong}) lớn hơn số sự cố đã duyệt ({pub.length}).</TooltipContent>
          </Tooltip>
        )}
      </h3>
      <div className={cn("grid gap-2", motHang ? "grid-cols-2 md:grid-cols-4" : "grid-cols-2")}>
        {TO_MAY.map((t, k) => (
          <button key={t.id} type="button" onClick={() => { doiNguCanh(t.id, "tat-ca"); go("tra-cuu") }}
            className="bg-card group flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition-all hover:-translate-y-0.5 hover:border-[#0284C7] hover:shadow-md">
            <span className="text-[14.5px] font-semibold text-[#0F172A]">{t.label}</span>
            <span className="flex items-center gap-1.5 text-[13px] text-[#64748B]">
              <span><b className="text-[17px] font-bold text-[#0284C7] tabular-nums">{so[k]}</b> sự cố</span>
              <ChevronRight className="size-4 text-[#94A3B8] group-hover:text-[#0284C7]" />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Kết quả tìm từ máy chủ (đợi người dùng ngừng gõ một chút) */
function useSearch(query: string, list: Incident[]) {
  const [ids, setIds] = useState<number[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    const q = query.trim()
    if (!q) { setIds(null); setErr(null); return }
    let alive = true
    setBusy(true)
    const t = setTimeout(() => {
      api<{ ketQua: number[] }>(`/tra-cuu/tim?q=${encodeURIComponent(q)}`).then(
        (r) => { if (alive) { setIds(r.ketQua); setErr(null); setBusy(false) } },
        (e: Error) => { if (alive) { setErr(e.message); setBusy(false) } },
      )
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [query])
  const results = useMemo(() => (ids ? ids.map((id) => list.find((i) => i.id === id)).filter((x): x is Incident => !!x) : null), [ids, list])
  return { results, err, busy }
}

function SearchBox() {
  // ở trang tổng quan, gõ chữ đầu tiên thì bố cục đổi sang hai cột: ô tìm vẽ lại nên tự giữ con trỏ
  const { query, tongQuan, toMay } = useStore()
  // trong một phân hệ thì chỉ tìm trong phân hệ đó; tìm cả nhà máy ở trang tổng quan (bấm "Tra cứu")
  const goi = tongQuan ? "Gõ cảnh báo, mã tín hiệu… (vd: GCB trip, X065)" : `Tìm trong ${(TO_MAY.find((t) => t.id === toMay)?.label ?? "").toLowerCase()}…`
  return (
    <div className="flex flex-col gap-2">
      <InputGroup className="h-12 bg-white focus-within:border-[#0284C7]! focus-within:ring-0! focus-within:shadow-[0_0_0_1px_#0284C7]">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput id="o-tim-tra-cuu" autoFocus={tongQuan && !!query}
          onFocus={(e) => { const n = e.currentTarget.value.length; e.currentTarget.setSelectionRange(n, n) }} className="text-base" placeholder={goi} value={query} onChange={(e) => set({ query: e.target.value })} />
        {query && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => set({ query: "" })}><X /></InputGroupButton></InputGroupAddon>}
      </InputGroup>
    </div>
  )
}

/** Danh sách sự cố nhóm theo mức */
function Grouped({ list, onPick, activeId }: { list: Incident[]; onPick: (i: Incident) => void; activeId?: number | null }) {
  if (!list.length) return <p className="text-muted-foreground px-3 pb-2 text-sm">Hệ thống này chưa có sự cố đã duyệt.</p>
  return (
    <div className="flex flex-col gap-4">
      {MUC_ORDER.map((m) => {
        const items = list.filter((i) => i.muc === m).sort((a, b) => a.dieu - b.dieu)
        if (!items.length) return null
        return (
          <div key={m}>
            <h3 className="text-muted-foreground mb-1 px-1 text-[13px] font-semibold uppercase tracking-wide">{MUC_LABEL[m]} ({items.length})</h3>
            <div className="bg-card divide-y rounded-xl border">{items.map((i) => <IncidentRow key={i.id} i={i} active={i.id === activeId} onClick={() => onPick(i)} />)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Results({ list, onPick, activeId }: { list: Incident[]; onPick: (i: Incident) => void; activeId?: number | null }) {
  if (!list.length) return <p className="text-muted-foreground px-1 text-[13px]">Không có sự cố nào khớp. Xem tín hiệu, báo cáo, liên động, kịch bản bên dưới.</p>
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-muted-foreground flex items-center gap-1.5 px-1 text-[13px] font-semibold uppercase tracking-wide"><TriangleAlert className="size-3.5" />Sự cố ({list.length})</h3>
      <div className="bg-card divide-y rounded-xl border">{list.map((i) => <IncidentRow key={i.id} i={i} active={i.id === activeId} onClick={() => onPick(i)} phu={i.xuLyNgay[0] && `Bước đầu: ${i.xuLyNgay[0].text}`} />)}</div>
    </div>
  )
}

/** Mở sẵn phân hệ và nhóm hệ thống chứa sự cố đang xem (bỏ lọc mức nếu cần), chỉ khi đổi sự cố:
 *  dùng cho cả trang Tra cứu và trang một sự cố, để menu trái và cột giữa cùng ngữ cảnh với sự cố đang mở */
function useDongBoNhom(current: Incident | undefined) {
  const s = useStore()
  useEffect(() => {
    if (!current || !s.data) return
    const hs = s.data.heThong.filter((h) => current.heThong.includes(h.id))
    const trong = hs.filter((h) => h.thuoc === s.toMay)
    const dich = trong.find((h) => h.id === s.heThong) ?? trong[0] ?? hs[0]
    if (!dich) return
    const patch: Partial<typeof s> = {}
    if (dich.thuoc !== s.toMay) patch.toMay = dich.thuoc
    if (dich.id !== s.heThong) patch.heThong = dich.id
    if (s.loc !== "tat-ca" && current.muc !== s.loc) patch.loc = "tat-ca"
    if (Object.keys(patch).length) set(patch)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, !!s.data])
}

/** M1: tìm kiếm và cây tổ máy → hệ thống → sự cố; màn hình rộng hiện nội dung sự cố bên phải */
export function Lookup({ variant }: ScreenProps) {
  const s = useTraCuu()
  const pub = s.data?.suCo ?? []
  const { results, err, busy } = useSearch(s.query, pub)
  const systems = (s.data?.heThong ?? [])
    .filter((h) => h.thuoc === s.toMay)
    .map((h) => ({ ...h, list: pub.filter((i) => i.heThong.includes(h.id) && (s.loc === "tat-ca" || i.muc === s.loc)) }))
    .filter((h) => s.loc === "tat-ca" || h.list.length)
  const current = pub.find((i) => i.id === s.id)
  // sự cố của phân hệ đang mở (khung phải chỉ nói về phân hệ này)
  const heCuaNhom = new Set((s.data?.heThong ?? []).filter((h) => h.thuoc === s.toMay).map((h) => h.id))
  const dsNhom = pub.filter((i) => i.heThong.some((h) => heCuaNhom.has(h)))
  const idNhom = new Set(dsNhom.map((i) => i.id))
  const tongCacHe = [...heCuaNhom].reduce((n, h) => n + dsNhom.filter((i) => i.heThong.includes(h)).length, 0)
  const tenNhom = TO_MAY.find((t) => t.id === s.toMay)?.label ?? ""
  useDongBoNhom(current)
  const onPick = (i: Incident) => (window.innerWidth >= 1024 ? pick(i.id) : openIncident(i.id))

  let left
  if (!s.data) left = s.loading || !s.error ? <div className="flex flex-col gap-2"><Skeleton className="h-9" /><Skeleton className="h-64" /></div> : null
  else if (s.query.trim())
    left = (
      <div className="flex flex-col gap-5">
        {!s.tongQuan && (
          <p className="text-[13px] text-[#64748B]">Đang tìm trong {tenNhom.toLowerCase()}.{" "}
            <button type="button" className="cursor-pointer font-medium text-[#0284C7] hover:underline" onClick={() => set({ tongQuan: true, id: null, th: null })}>Tìm cả nhà máy →</button></p>
        )}
        {err ? <p className="text-sm text-red-800">{err}</p> : !results || busy ? <div className="flex justify-center py-6"><Spinner /></div>
          : <Results list={s.tongQuan ? results : results.filter((i) => idNhom.has(i.id))} onPick={onPick} activeId={s.id} />}
        {s.tongQuan && <KetQuaKhacView q={s.query} />}
      </div>
    )
  else if (s.tongQuan) left = <TongQuanPhanHe pub={pub} />
  else
    left = (
      <>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc theo mức sự cố">
            {LOC.map((l) => (
              <Button key={l.id} size="sm" variant={s.loc === l.id ? "default" : "outline"} aria-pressed={s.loc === l.id}
                className={cn("h-auto gap-1 rounded-full px-2 py-1 text-[12px]", s.loc !== l.id && "text-foreground")} onClick={() => doiNguCanh(s.toMay, l.id)}>
                {l.id !== "tat-ca" && <span className={cn("size-2 rounded-full", CHAM[l.id], s.loc === l.id && "ring-2 ring-white/70")} />}
                {l.label}
                {l.id !== "tat-ca" && <span className={cn("tabular-nums", s.loc === l.id ? "opacity-90" : "text-[#64748B]")}>{dsNhom.filter((i) => i.muc === l.id).length}</span>}
              </Button>
            ))}
          </div>
        </div>
        {systems.length ? (
          <Accordion type="single" collapsible value={s.heThong ? String(s.heThong) : ""} onValueChange={(v) => set({ heThong: v ? Number(v) : null })} className="bg-card rounded-xl border">
            {systems.map((h) => (
              <AccordionItem key={h.id} value={String(h.id)} className="px-3">
                <AccordionTrigger className="text-[15px] text-foreground [&_svg]:text-foreground"><span className="flex flex-1 items-center justify-between pr-2">{h.ten}<Badge variant="secondary" className="text-foreground min-w-9 justify-center tabular-nums">{h.list.length}</Badge></span></AccordionTrigger>
                <AccordionContent><Grouped list={h.list} onPick={onPick} activeId={s.id} /></AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        ) : (
          <p className="text-muted-foreground text-sm">{s.loc === "tat-ca" ? "Chưa có hệ thống nào trong nhóm này." : `Nhóm này không có sự cố mức “${MUC_LABEL[s.loc]}”.`}</p>
        )}
      </>
    )

  // Tổng quan (bấm "Tra cứu"), chưa gõ, chưa chọn gì: một cột từ trên xuống, ô tìm kéo hết bề ngang
  if (s.data && s.tongQuan && !s.query.trim() && !current && !s.th)
    return (
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-5">
        <SyncBar />
        <div className="flex flex-col gap-3">
          <h2 className="text-[22px] font-bold text-[#0F172A]">Tra cứu nhanh</h2>
          <SearchBox />
        </div>
        <TrangDau ds={pub} onPick={onPick} dayDu phanHe={<TongQuanPhanHe pub={pub} motHang />} />
      </div>
    )

  return (
    <div className="flex flex-col gap-3">
      <SyncBar />
      <div className="grid gap-6 lg:grid-cols-[470px_minmax(0,960px)]">
        <div className="flex flex-col gap-3">
          {s.data && !s.tongQuan && (
            <h2 className="flex items-center gap-1.5 text-[14px] font-normal text-[#64748B]">
              {/* tên phân hệ đã có trên đầu trang: ở đây chỉ ghi số sự cố */}
              {dsNhom.length} sự cố
              {tongCacHe > dsNhom.length && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button type="button" aria-label="Vì sao tổng các hệ thống lớn hơn" className="cursor-help text-[#94A3B8] hover:text-[#0284C7]"><Info className="size-4" /></button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs">Một số sự cố thuộc hai hệ thống (ví dụ vừa Máy phát vừa Kích từ) nên được đếm ở cả hai: tổng các hệ thống ({tongCacHe}) lớn hơn số sự cố của {tenNhom.toLowerCase()} ({dsNhom.length}).</TooltipContent>
                </Tooltip>
              )}
            </h2>
          )}
          <SearchBox />
          {left}
        </div>
        <div className="hidden min-w-0 lg:block">
          {s.th ? (
            <div className="flex flex-col gap-3">
              <Button variant="ghost" size="sm" className="self-start" onClick={unpick}><ArrowLeft />Trang đầu</Button>
              <ChiTietTinHieu d={s.th} />
            </div>
          ) : current ? (
            <div className="flex flex-col gap-2">
              <Button variant="ghost" size="sm" className="self-start" onClick={unpick}><ArrowLeft />Trang đầu</Button>
              <IncidentView i={current} variant={variant} />
            </div>
          ) : s.data && <TrangDau ds={s.tongQuan ? pub : dsNhom} onPick={onPick} ten={s.tongQuan ? undefined : tenNhom} />}
        </div>
      </div>
    </div>
  )
}

/** M2: trang một sự cố */
export function IncidentPage({ variant }: ScreenProps) {
  const s = useTraCuu()
  const i = s.data?.suCo.find((x) => x.id === s.id)
  useDongBoNhom(i)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => (history.length > 1 ? history.back() : (location.hash = "tra-cuu"))}><ArrowLeft /> Quay lại</Button>
      <SyncBar />
      {i ? <IncidentView i={i} variant={variant} /> : s.data ? <p>Không tìm thấy sự cố, hoặc sự cố này chưa được duyệt.</p> : s.loading && <Skeleton className="h-64" />}
    </div>
  )
}
