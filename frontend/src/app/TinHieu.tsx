// Trang Tín hiệu tổ máy (M11): bảng tín hiệu chép từ tài liệu, theo nhà máy và loại tín hiệu.
// Mục đang chọn (nhà máy, loại) giữ trong sessionStorage để menu và trang cùng biết.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"
import { ChevronRight, Search, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { go } from "@/shell/types"
import { api } from "./api"

export const NHA_MAY = [{ id: "dn3", ten: "Nhà máy Đồng Nai 3" }, { id: "dn4", ten: "Nhà máy Đồng Nai 4" }] as const
export const LOAI_TH = [{ id: "ready", ten: "Tín hiệu ready" }, { id: "trip", ten: "Tín hiệu TRIP" }, { id: "phu-dich", ten: "Tín hiệu HT phụ dịch" }, { id: "mbt-tram", ten: "Tín hiệu MBT và trạm" }] as const

type Chon = { nhaMay: string; loai: string }
const KHOA = "tin-hieu-chon"
const SU_KIEN = "tin-hieu-doi"

function docChon(): string { return sessionStorage.getItem(KHOA) ?? "dn3/ready" }
function useChon(): Chon {
  const s = useSyncExternalStore((cb) => { window.addEventListener(SU_KIEN, cb); return () => window.removeEventListener(SU_KIEN, cb) }, docChon)
  const [nhaMay, loai] = s.split("/")
  return { nhaMay, loai }
}
function chon(nhaMay: string, loai: string) {
  sessionStorage.setItem(KHOA, `${nhaMay}/${loai}`)
  window.dispatchEvent(new Event(SU_KIEN))
  go("tin-hieu")
}

/** Nhánh mở ra, đóng lại trên menu; nhớ trạng thái trên máy này */
/** Mở khi đang xem mục bên trong, tự thu lại khi chuyển sang chỗ khác; bấm tiêu đề vẫn mở/thu tay được */
function useMo(_khoa: string, buocMo: boolean) {
  const [mo, setMo] = useState(buocMo)
  useEffect(() => { setMo(buocMo) }, [buocMo])
  return [mo, () => setMo((v) => !v)] as const
}

function NhanhNhaMay({ nm, dangXem, c }: { nm: (typeof NHA_MAY)[number]; dangXem: boolean; c: Chon }) {
  const [mo, doi] = useMo(`menu-mo:tin-hieu:${nm.id}`, dangXem && c.nhaMay === nm.id)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="cursor-pointer" onClick={doi} aria-expanded={mo}>
        <span className="flex-1">{nm.ten}</span>
        <ChevronRight className={cn("size-4 transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="mt-0.5 pl-3">
          {LOAI_TH.map((l) => (
            <SidebarMenuItem key={l.id}>
              <SidebarMenuButton size="sm" className="cursor-pointer text-[13px]" isActive={dangXem && c.nhaMay === nm.id && c.loai === l.id} onClick={() => chon(nm.id, l.id)}>
                <span>{l.ten}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      )}
    </SidebarMenuItem>
  )
}

/** Mục menu "Tín hiệu tổ máy" trong nhóm TÀI LIỆU: mở ra hai nhà máy, mỗi nhà máy ba loại tín hiệu */
export function TinHieuMenu() {
  const c = useChon()
  const dangXem = location.hash.slice(1) === "tin-hieu"
  const [mo, doi] = useMo("menu-mo:tin-hieu", dangXem)
  return (
    <SidebarMenuItem>
      <SidebarMenuButton className="cursor-pointer" onClick={doi} aria-expanded={mo}>
        <span className="flex-1">Tín hiệu tổ máy</span>
        <ChevronRight className={cn("size-4 transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="mt-0.5 pl-3">
          {NHA_MAY.map((nm) => <NhanhNhaMay key={nm.id} nm={nm} dangXem={dangXem} c={c} />)}
        </SidebarMenu>
      )}
    </SidebarMenuItem>
  )
}

type DongTH = { tt: number; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma?: string }
type BangTH = { nhaMay: string; loai: string; nguon: string | null; dong: DongTH[] }

export const bo = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase()

/** Tô sáng chỗ khớp ô tìm (gõ có dấu hay không dấu đều được) */
export function Hl({ t, k }: { t: string; k: string }) {
  if (!k || !t) return <>{t}</>
  const f = [...t].map((c) => bo(c).charAt(0) || c).join("")
  const out: React.ReactNode[] = []
  let i = 0, j = f.indexOf(k)
  while (j >= 0) {
    if (j > i) out.push(t.slice(i, j))
    out.push(<mark key={j} className="rounded-[3px] bg-[#FDE68A] text-inherit">{t.slice(j, j + k.length)}</mark>)
    i = j + k.length; j = f.indexOf(k, i)
  }
  out.push(t.slice(i))
  return <>{out}</>
}

/** Vị trí làm: phần tủ (lặp lại nhiều) màu xám, phần thay đổi giữa các dòng (terminal, chân) màu đậm */
export function ViTri({ s, k }: { s: string; k: string }) {
  if (!s) return null
  const [dau, ...con] = s.split("\n")
  const m = dau.match(/^(TỦ\s+\S+)\s+te?rminal\s+(\S+)\s*$/)
  const tu = m ? <span className="whitespace-nowrap"><span className="text-[#94A3B8]"><Hl t={`${m[1]} terminal `} k={k} /></span><span className="font-medium text-[#0369A1]"><Hl t={m[2]} k={k} /></span></span> : dau.startsWith("TỦ") ? <span className="text-[#94A3B8]"><Hl t={dau} k={k} /></span> : <span className="text-[#0F172A]"><Hl t={dau} k={k} /></span>
  // "Alarm thì tách chân số 4-5 ở đồng hồ" + "Trip thì tách chân số 6-7 ở đồng hồ" → gọn một dòng
  const dh = con.map((x) => x.match(/^(Alarm|Trip) thì tách chân số (\S+) ở đồng hồ/))
  const chiTiet = con.length && dh.every(Boolean)
    ? <>tách chân ở đồng hồ: {dh.map((m, i) => <span key={i} className="whitespace-nowrap">{i > 0 && <span className="text-[#94A3B8]"> · </span>}<span className="font-medium">{m![1]}</span> <Hl t={m![2]} k={k} /></span>)}</>
    : con.map((x, i) => <span key={i} className={cn(x.length <= 25 && "whitespace-nowrap")}>{i > 0 && <span className="text-[#94A3B8]"> · </span>}<Hl t={x} k={k} /></span>)
  return <div>{tu}{con.length > 0 && <><span className="text-[#94A3B8]"> · </span><span className="text-[#0F172A]">{chiTiet}</span></>}</div>
}

/** Chép chữ vào bộ nhớ tạm; trang mở qua địa chỉ mạng nội bộ (http) không dùng được cách mới thì dùng cách cũ */
export async function chep(x: string) {
  try { await navigator.clipboard.writeText(x) } catch {
    const t = document.createElement("textarea"); t.value = x; t.style.position = "fixed"; t.style.opacity = "0"
    document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove()
  }
  toast.success(`Đã chép mã ${x}`)
}

/** Trạng thái dạng nhãn; ô trống ghi "—" để biết là cố ý để trống */
export function TrangThai({ t, k }: { t: string; k: string }) {
  if (!t) return <span className="text-[#94A3B8]" title="Tài liệu gốc để trống">—</span>
  return <span title={t === "Not" ? "Not: tín hiệu tác động ngược (báo khi mất tiếp điểm)" : undefined} className="rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[12px] font-medium text-[#0369A1]"><Hl t={t} k={k} /></span>
}

/** Mã dạng ô nền nhạt, bấm để chép */
export function MaChip({ ma, k, className }: { ma: string; k: string; className?: string }) {
  return <button type="button" title="Bấm để chép mã" onClick={() => void chep(ma)} className={`cursor-pointer rounded-md bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[#334155] ring-1 ring-[#E2E8F0] hover:bg-[#E0F2FE] hover:text-[#0369A1] hover:ring-[#7DD3FC] ${className ?? "text-[12.5px]"}`}><Hl t={ma} k={k} /></button>
}

export function TinHieu() {
  const c = useChon()
  const [bang, setBang] = useState<BangTH | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [lan, setLan] = useState(0)
  const thanh = useRef<HTMLDivElement>(null)
  const [cao, setCao] = useState(64)
  useEffect(() => {
    const el = thanh.current
    if (!el) return
    const ro = new ResizeObserver(() => setCao(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [bang])
  useEffect(() => {
    let song = true
    setBang(null); setLoi(null); setQ("")
    api<BangTH>(`/tin-hieu?nhaMay=${c.nhaMay}&loai=${c.loai}`).then((b) => { if (song) setBang(b) }, (e: Error) => { if (song) setLoi(e.message) })
    return () => { song = false }
  }, [c.nhaMay, c.loai, lan])

  const k = bo(q.trim())
  const khop = useMemo(() => {
    if (!bang) return []
    if (!k) return bang.dong
    return bang.dong.filter((d) => bo(`${d.tt} ${d.tinHieu} ${d.trangThai} ${d.chuThich} ${d.viTri} ${d.ma ?? ""}`).includes(k))
  }, [bang, k])

  const coMa = !!bang?.dong.some((d) => d.ma)

  if (loi) return (
    <Alert variant="destructive" className="mx-auto max-w-4xl">
      <AlertTitle>Chưa tải được bảng tín hiệu</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => setLan((x) => x + 1)}>Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (!bang) return <div className="text-muted-foreground flex items-center gap-2 p-6"><Spinner /> Đang tải bảng tín hiệu…</div>

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-4">
      <div ref={thanh} className="bg-background sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] leading-tight font-semibold">{bang.loai} – {bang.nhaMay}</h2>
          <p className="text-muted-foreground mt-0.5 text-[12.5px]">
            {bang.nguon ? <>Theo tài liệu {bang.nguon} · {k ? <span className="font-semibold text-[#0369A1]">{khop.length} / {bang.dong.length} tín hiệu</span> : <>{bang.dong.length} tín hiệu</>}</> : "Chưa có tài liệu"}
          </p>
        </div>
        {bang.dong.length > 0 && (
          <InputGroup className="h-10 max-w-md min-w-[260px] flex-1 bg-white">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tín hiệu, ví dụ 87G, nhiệt độ, TB-C9, X051" />
            {q && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" onClick={() => setQ("")} aria-label="Xóa ô tìm"><X /></InputGroupButton></InputGroupAddon>}
          </InputGroup>
        )}
      </div>

      {bang.dong.length === 0 ? (
        <Card className="text-muted-foreground items-center px-6 py-12 text-center text-[14.5px]">
          Chưa có dữ liệu. Mục này sẽ có khi tài liệu "{bang.loai}" của {bang.nhaMay} được chép vào ứng dụng.
        </Card>
      ) : (
        <Card className="gap-0 overflow-visible py-0">
          <table className="w-full text-left text-[13.5px] leading-[1.45]">
            <thead className="sticky z-10 text-[12.5px] [&_th]:bg-[#EFF6FF] [&_th]:shadow-[inset_0_-1px_0_#BFDBFE] text-[#1E3A8A]" style={{ top: cao }}>
              <tr>
                <th className="w-9 rounded-tl-xl py-1.5 pr-2 pl-2 text-right font-semibold">TT</th>
                <th className="w-[24%] px-3 py-1.5 font-semibold">Tín hiệu đáp ứng</th>
                <th className="w-[84px] px-2 py-1.5 text-center font-semibold whitespace-nowrap">Trạng thái</th>
                <th className="w-[30%] px-3 py-1.5 font-semibold">Chú thích</th>
                <th className={cn("px-3 py-1.5 font-semibold", !coMa && "rounded-tr-xl")}>Vị trí làm</th>
                {coMa && <th className="w-[68px] rounded-tr-xl px-2 py-1.5 text-center font-semibold">Mã</th>}
              </tr>
            </thead>
            <tbody className="text-[#334155]">
              {khop.map((d) => (
                <tr key={d.tt} className="border-b align-top transition-colors last:border-0 hover:bg-[#F0F9FF]">
                  <td className="py-1.5 pr-2 pl-2 text-right text-[#64748B] tabular-nums"><Hl t={String(d.tt)} k={k} /></td>
                  <td className="px-3 py-1.5 font-semibold text-[#0F172A]"><Hl t={d.tinHieu} k={k} /></td>
                  <td className="px-2 py-1.5 text-center"><TrangThai t={d.trangThai} k={k} /></td>
                  <td className="px-3 py-1.5"><Hl t={d.chuThich} k={k} /></td>
                  <td className="px-3 py-1.5"><ViTri s={d.viTri} k={k} /></td>
                  {coMa && <td className="px-2 py-1.5 text-center">{d.ma && <MaChip ma={d.ma} k={k} />}</td>}
                </tr>
              ))}
              {khop.length === 0 && <tr><td colSpan={coMa ? 6 : 5} className="text-muted-foreground px-3 py-8 text-center">Không có tín hiệu nào khớp "{q}".</td></tr>}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  )
}
