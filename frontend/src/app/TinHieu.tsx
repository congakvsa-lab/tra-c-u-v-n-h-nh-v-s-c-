// Trang Tín hiệu tổ máy (M11): bảng tín hiệu chép từ tài liệu, theo nhà máy và loại tín hiệu.
// Mục đang chọn (nhà máy, loại) giữ trong sessionStorage để menu và trang cùng biết.
import { Fragment, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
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
export const LOAI_TH = [{ id: "ready", ten: "Ready tổ máy" }, { id: "trip", ten: "TRIP tổ máy" }, { id: "phu-dich", ten: "HT Phụ dịch" }, { id: "mbt-tram", ten: "MBT và trạm" }] as const

type Chon = { nhaMay: string; loai: string }
const KHOA = "tin-hieu-chon"
const SU_KIEN = "tin-hieu-doi"

function docChon(): string { return sessionStorage.getItem(KHOA) ?? "dn3/ready" }
function useChon(): Chon {
  const s = useSyncExternalStore((cb) => { window.addEventListener(SU_KIEN, cb); return () => window.removeEventListener(SU_KIEN, cb) }, docChon)
  const [nhaMay, loai] = s.split("/")
  return { nhaMay, loai }
}
export function chon(nhaMay: string, loai: string) {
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
      <SidebarMenuButton className="cursor-pointer" data-cha={(dangXem && c.nhaMay === nm.id) || undefined} onClick={doi} aria-expanded={mo}>
        <span className="flex-1">{nm.ten.replace(/^Nhà máy /, "")}</span>
        <ChevronRight className={cn("chev transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="nhanh mt-0.5 ml-[18px] w-auto">
          {LOAI_TH.map((l) => (
            <SidebarMenuItem key={l.id}>
              <SidebarMenuButton className="cursor-pointer" isActive={dangXem && c.nhaMay === nm.id && c.loai === l.id} onClick={() => chon(nm.id, l.id)}>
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
      <SidebarMenuButton className="cursor-pointer" data-cha={dangXem || undefined} onClick={doi} aria-expanded={mo}>
        <span className="flex-1">Tín hiệu tổ máy</span>
        <ChevronRight className={cn("chev transition-transform", mo && "rotate-90")} />
      </SidebarMenuButton>
      {mo && (
        <SidebarMenu className="nhanh mt-0.5 ml-[18px] w-auto">
          {NHA_MAY.map((nm) => <NhanhNhaMay key={nm.id} nm={nm} dangXem={dangXem} c={c} />)}
        </SidebarMenu>
      )}
    </SidebarMenuItem>
  )
}

type DongTH = { id: number; tt: number | null; nhom?: string; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma?: string }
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

/** Nhóm lớn của một dòng: phần trước " – " (ví dụ "Điều tốc – MODBUS" thuộc "Điều tốc") */
export const nhomLon = (n?: string) => (n ?? "").split(" – ")[0]

/** Hàng tên nhóm chạy hết bề ngang bảng */
export function HangNhom({ ten, so, cot, k }: { ten: string; so: number; cot: number; k: string }) {
  const [lon, ...con] = ten.split(" – ")
  return (
    <tr className="border-b bg-[#F8FAFC]">
      <td colSpan={cot} className="px-3 pt-3 pb-1.5 text-[14px] font-semibold text-[#0F172A]">
        <span className="mr-2 inline-block h-3.5 w-1 rounded-full bg-[#0284C7] align-[-1px]" />
        <Hl t={lon} k={k} />{con.length > 0 && <span className="font-medium text-[#475569]"> – <Hl t={con.join(" – ")} k={k} /></span>}
        <span className="ml-2 text-[12.5px] font-normal text-[#64748B]">{so} tín hiệu</span>
      </td>
    </tr>
  )
}

export function TinHieu() {
  const c = useChon()
  const [bang, setBang] = useState<BangTH | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [nhomChon, setNhomChon] = useState("")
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
    setBang(null); setLoi(null); setNhomChon("")
    setQ(sessionStorage.getItem("tin-hieu-tim") ?? ""); sessionStorage.removeItem("tin-hieu-tim")
    api<BangTH>(`/tin-hieu?nhaMay=${c.nhaMay}&loai=${c.loai}`).then((b) => { if (song) setBang(b) }, (e: Error) => { if (song) setLoi(e.message) })
    return () => { song = false }
  }, [c.nhaMay, c.loai, lan])

  const k = bo(q.trim())
  const khop = useMemo(() => {
    if (!bang) return []
    const ds = nhomChon ? bang.dong.filter((d) => nhomLon(d.nhom) === nhomChon) : bang.dong
    if (!k) return ds
    return ds.filter((d) => bo(`${d.tt ?? ""} ${d.nhom ?? ""} ${d.tinHieu} ${d.trangThai} ${d.chuThich} ${d.viTri} ${d.ma ?? ""}`).includes(k))
  }, [bang, k, nhomChon])

  const cacNhom = useMemo(() => {
    const m = new Map<string, number>()
    for (const d of bang?.dong ?? []) if (d.nhom) m.set(nhomLon(d.nhom), (m.get(nhomLon(d.nhom)) ?? 0) + 1)
    return [...m.entries()]
  }, [bang])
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
      <div ref={thanh} className="bg-background top-0 z-20 md:sticky -mx-1 flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-2">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <h2 className="text-[18px] leading-tight font-semibold sm:text-[20px]">{bang.loai} – {bang.nhaMay}</h2>
          <p className="text-muted-foreground mt-0.5 text-[12.5px]">
            {bang.nguon ? <>Theo tài liệu {bang.nguon} · {k || nhomChon ? <span className="font-semibold text-[#0369A1]">{khop.length} / {bang.dong.length} tín hiệu</span> : <>{bang.dong.length} tín hiệu</>}</> : "Chưa có tài liệu"}
          </p>
        </div>
        {bang.dong.length > 0 && (
          <InputGroup className="h-10 w-full bg-white sm:w-auto sm:max-w-md sm:min-w-[260px] sm:flex-1">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tín hiệu, ví dụ 87G, nhiệt độ, TB-C9, X051" />
            {q && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" onClick={() => setQ("")} aria-label="Xóa ô tìm"><X /></InputGroupButton></InputGroupAddon>}
          </InputGroup>
        )}
        {cacNhom.length > 1 && (
          <div className="flex w-full flex-wrap gap-1.5">
            {[["", bang.dong.length] as [string, number], ...cacNhom].map(([n, so]) => (
              <button key={n || "tat-ca"} type="button" onClick={() => setNhomChon(n)}
                className={cn("cursor-pointer rounded-full border px-3 py-1 text-[13px] transition-colors",
                  nhomChon === n ? "border-[#0284C7] bg-[#0284C7] font-medium text-white" : "border-[#CBD5E1] bg-white text-[#334155] hover:border-[#7DD3FC] hover:bg-[#F0F9FF]")}>
                {n || "Tất cả"} <span className={nhomChon === n ? "text-white/80" : "text-[#64748B]"}>{so}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {bang.dong.length === 0 ? (
        <Card className="text-muted-foreground items-center px-6 py-12 text-center text-[14.5px]">
          Chưa có dữ liệu. Mục này sẽ có khi tài liệu "{bang.loai}" của {bang.nhaMay} được chép vào ứng dụng.
        </Card>
      ) : (
        <>
        {/* Điện thoại: mỗi tín hiệu một thẻ, không cần kéo ngang */}
        <div className="space-y-2 md:hidden">
          {khop.map((d, i) => (
            <Fragment key={d.id}>
              {d.nhom && d.nhom !== khop[i - 1]?.nhom && (
                <p className="px-1 pt-2 text-[14px] font-semibold text-[#0F172A]">
                  <span className="mr-2 inline-block h-3.5 w-1 rounded-full bg-[#0284C7] align-[-1px]" /><Hl t={d.nhom} k={k} />
                  <span className="ml-2 text-[12.5px] font-normal text-[#64748B]">{khop.filter((x) => x.nhom === d.nhom).length} tín hiệu</span>
                </p>
              )}
              <Card className="gap-1.5 px-3 py-2.5 text-[14px] leading-[1.45]">
                <div className="flex items-start gap-2">
                  <span className="min-w-6 pt-px text-right text-[13px] text-[#64748B] tabular-nums">{d.tt == null ? "—" : <Hl t={String(d.tt)} k={k} />}</span>
                  <span className="min-w-0 flex-1 font-semibold break-words text-[#0F172A]"><Hl t={d.tinHieu} k={k} /></span>
                  {d.trangThai && <TrangThai t={d.trangThai} k={k} />}
                  {d.ma && <MaChip ma={d.ma} k={k} />}
                </div>
                {d.chuThich && <p className="pl-8 text-[#334155]"><Hl t={d.chuThich} k={k} /></p>}
                {d.viTri && <div className="pl-8 text-[13px] text-[#334155]"><ViTri s={d.viTri} k={k} /></div>}
              </Card>
            </Fragment>
          ))}
          {khop.length === 0 && <p className="text-muted-foreground py-8 text-center">Không có tín hiệu nào khớp{q ? ` "${q}"` : ""}.</p>}
        </div>
        <Card className="hidden gap-0 overflow-visible py-0 md:flex">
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
              {khop.map((d, i) => (
                <Fragment key={d.id}>
                {(d.nhom ?? "") !== (khop[i - 1]?.nhom ?? "") && d.nhom && <HangNhom ten={d.nhom} so={khop.filter((x) => x.nhom === d.nhom).length} cot={coMa ? 6 : 5} k={k} />}
                <tr className="border-b align-top transition-colors last:border-0 hover:bg-[#F0F9FF]">
                  <td className="py-1.5 pr-2 pl-2 text-right text-[#64748B] tabular-nums">{d.tt == null ? <span className="text-[#CBD5E1]">—</span> : <Hl t={String(d.tt)} k={k} />}</td>
                  <td className="px-3 py-1.5 font-semibold text-[#0F172A]"><Hl t={d.tinHieu} k={k} /></td>
                  <td className="px-2 py-1.5 text-center"><TrangThai t={d.trangThai} k={k} /></td>
                  <td className="px-3 py-1.5"><Hl t={d.chuThich} k={k} /></td>
                  <td className="px-3 py-1.5"><ViTri s={d.viTri} k={k} /></td>
                  {coMa && <td className="px-2 py-1.5 text-center">{d.ma && <MaChip ma={d.ma} k={k} />}</td>}
                </tr>
                </Fragment>
              ))}
              {khop.length === 0 && <tr><td colSpan={coMa ? 6 : 5} className="text-muted-foreground px-3 py-8 text-center">Không có tín hiệu nào khớp{q ? ` "${q}"` : ""}.</td></tr>}
            </tbody>
          </table>
        </Card>
        </>
      )}
    </div>
  )
}
