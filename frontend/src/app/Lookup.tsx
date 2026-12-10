import { ArrowLeft, Search, X } from "lucide-react"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { cn } from "@/lib/utils"
import { HE_THONG } from "./data"
import { search } from "./search"
import { openIncident, set, usePublished, useStore } from "./store"
import { MUC_LABEL, MUC_ORDER, type Incident, type ToMay } from "./types"
import { IncidentRow, SyncBar } from "./common"
import { IncidentView } from "./IncidentView"

const TO_MAY: { id: ToMay; label: string }[] = [
  { id: "H1", label: "Tổ máy H1" },
  { id: "H2", label: "Tổ máy H2" },
  { id: "chung", label: "Chung toàn nhà máy" },
]
const VI_DU = ["nhiệt độ ổ", "mất kích từ", "áp lực dầu thấp", "87G"]

const thuoc = (i: Incident, id: string) => i.heThong === id || !!i.heThongPhu?.includes(id)

function useLookup() {
  const s = useStore()
  const pub = usePublished()
  const systems = HE_THONG.filter((h) => (s.toMay === "chung" ? h.thuoc === "chung" : h.thuoc === "to-may")).map((h) => ({ ...h, n: pub.filter((i) => thuoc(i, h.id)).length }))
  const results = s.query.trim() ? search(pub, s.query) : null
  const inSystem = s.heThong ? pub.filter((i) => thuoc(i, s.heThong!)) : []
  return { ...s, pub, systems, results, inSystem }
}

function SearchBox({ big }: { big?: boolean }) {
  const { query } = useStore()
  return (
    <div className="flex flex-col gap-2">
      <InputGroup className={cn(big && "h-12")}>
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput className={cn(big && "text-base")} placeholder="Gõ tín hiệu báo động: nhiệt độ ổ, mất kích từ, 87G…" value={query} onChange={(e) => set({ query: e.target.value })} />
        {query && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => set({ query: "" })}><X /></InputGroupButton></InputGroupAddon>}
      </InputGroup>
      {!query && (
        <div className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-xs">
          Thử:
          {VI_DU.map((v) => <button key={v} type="button" onClick={() => set({ query: v })} className="bg-muted hover:bg-accent rounded-full px-2.5 py-1">{v}</button>)}
        </div>
      )}
    </div>
  )
}

/** Danh sách sự cố nhóm theo mức */
function Grouped({ list, onPick, activeDieu }: { list: Incident[]; onPick: (i: Incident) => void; activeDieu?: number }) {
  return (
    <div className="flex flex-col gap-4">
      {MUC_ORDER.map((m) => {
        const items = list.filter((i) => i.muc === m)
        if (!items.length) return null
        return (
          <div key={m}>
            <h3 className="text-muted-foreground mb-1 px-1 text-xs font-semibold uppercase tracking-wide">{MUC_LABEL[m]} ({items.length})</h3>
            <div className="bg-card divide-y rounded-xl border">{items.map((i) => <IncidentRow key={i.dieu} i={i} active={i.dieu === activeDieu} onClick={() => onPick(i)} />)}</div>
          </div>
        )
      })}
    </div>
  )
}

function Results({ list, onPick, activeDieu }: { list: Incident[]; onPick: (i: Incident) => void; activeDieu?: number }) {
  if (!list.length)
    return (
      <Empty className="border">
        <EmptyHeader><EmptyTitle>Không tìm thấy sự cố</EmptyTitle><EmptyDescription>Thử gõ ít chữ hơn, hoặc tìm theo tổ máy và hệ thống.</EmptyDescription></EmptyHeader>
      </Empty>
    )
  return (
    <div className="flex flex-col gap-2">
      <p className="text-muted-foreground px-1 text-sm">{list.length} sự cố phù hợp</p>
      <div className="bg-card divide-y rounded-xl border">{list.map((i) => <IncidentRow key={i.dieu} i={i} active={i.dieu === activeDieu} onClick={() => onPick(i)} />)}</div>
    </div>
  )
}


export function Lookup({ variant }: ScreenProps) {
  const L = useLookup()

  // C: chia đôi, danh sách bên trái, nội dung sự cố bên phải (màn hình rộng)
  // Chia đôi: danh sách bên trái, nội dung sự cố bên phải (màn hình rộng); điện thoại mở trang riêng
    const current = L.pub.find((i) => i.dieu === L.dieu)
    const pickC = (i: Incident) => (window.innerWidth >= 1024 ? set({ dieu: i.dieu }) : openIncident(i.dieu))
    return (
      <div className="flex flex-col gap-3">
        <SyncBar />
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <div className="flex flex-col gap-3">
            <SearchBox />
            {L.results ? (
              <Results list={L.results} onPick={pickC} activeDieu={L.dieu} />
            ) : (
              <>
                <Tabs value={L.toMay} onValueChange={(v) => set({ toMay: v as ToMay, heThong: null })}>
                  <TabsList className="w-full">{TO_MAY.map((t) => <TabsTrigger key={t.id} value={t.id}>{t.id === "chung" ? "Chung" : t.id}</TabsTrigger>)}</TabsList>
                </Tabs>
                <Accordion type="single" collapsible value={L.heThong ?? ""} onValueChange={(v) => set({ heThong: v || null })} className="bg-card rounded-xl border">
                  {L.systems.map((h) => (
                    <AccordionItem key={h.id} value={h.id} className="px-3">
                      <AccordionTrigger><span className="flex flex-1 items-center justify-between pr-2">{h.ten}<Badge variant="secondary">{h.n}</Badge></span></AccordionTrigger>
                      <AccordionContent className="-mx-3">
                        <Grouped list={L.pub.filter((i) => thuoc(i, h.id))} onPick={pickC} activeDieu={L.dieu} />
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </>
            )}
          </div>
          <div className="hidden min-w-0 lg:block">
            {current ? <IncidentView i={current} variant={variant} /> : <p className="text-muted-foreground">Chọn một sự cố bên trái.</p>}
          </div>
        </div>
      </div>
    )
}

/** M2: trang một sự cố */
export function IncidentPage({ variant }: ScreenProps) {
  const { dieu, incidents } = useStore()
  const i = incidents.find((x) => x.dieu === dieu)
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <Button variant="ghost" size="sm" className="self-start" onClick={() => (history.length > 1 ? history.back() : (location.hash = "tra-cuu"))}><ArrowLeft /> Quay lại</Button>
      <SyncBar />
      {i ? <IncidentView i={i} variant={variant} /> : <p>Không tìm thấy sự cố.</p>}
    </div>
  )
}

