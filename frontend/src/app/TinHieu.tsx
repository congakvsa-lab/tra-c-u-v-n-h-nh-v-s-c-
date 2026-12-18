// Trang Tín hiệu tổ máy (M11): bảng tín hiệu chép từ tài liệu, theo nhà máy và loại tín hiệu.
// Mục đang chọn (nhà máy, loại) giữ trong sessionStorage để menu và trang cùng biết.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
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
export const LOAI_TH = [{ id: "ready", ten: "Tín hiệu ready" }, { id: "trip", ten: "Tín hiệu TRIP" }, { id: "phu-dich", ten: "Tín hiệu HT phụ dịch" }] as const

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
function useMo(khoa: string, buocMo: boolean) {
  const [mo, setMo] = useState(() => buocMo || localStorage.getItem(khoa) === "1")
  useEffect(() => { if (buocMo) setMo(true) }, [buocMo])
  return [mo, () => setMo((v) => { localStorage.setItem(khoa, v ? "0" : "1"); return !v })] as const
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

const bo = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase()

function ViTri({ s }: { s: string }) {
  if (!s) return null
  const [dau, ...con] = s.split("\n")
  const tu = dau.startsWith("TỦ")
  return (
    <div>
      <div className={cn(tu && "font-semibold text-[#0F172A]")}>{dau}</div>
      {con.map((x, i) => <div key={i}>{x}</div>)}
    </div>
  )
}

export function TinHieu() {
  const c = useChon()
  const [bang, setBang] = useState<BangTH | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [lan, setLan] = useState(0)
  useEffect(() => {
    let song = true
    setBang(null); setLoi(null); setQ("")
    api<BangTH>(`/tin-hieu?nhaMay=${c.nhaMay}&loai=${c.loai}`).then((b) => { if (song) setBang(b) }, (e: Error) => { if (song) setLoi(e.message) })
    return () => { song = false }
  }, [c.nhaMay, c.loai, lan])

  const khop = useMemo(() => {
    if (!bang) return []
    const k = bo(q.trim())
    if (!k) return bang.dong
    return bang.dong.filter((d) => bo(`${d.tt} ${d.tinHieu} ${d.trangThai} ${d.chuThich} ${d.viTri} ${d.ma ?? ""}`).includes(k))
  }, [bang, q])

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
      <div className="bg-background sticky top-0 z-20 -mx-1 flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-[20px] leading-tight font-semibold">{bang.loai} – {bang.nhaMay}</h2>
          <p className="text-muted-foreground mt-0.5 text-[12.5px]">
            {bang.nguon ? <>Theo tài liệu {bang.nguon} · {bang.dong.length} tín hiệu</> : "Chưa có tài liệu"}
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
        <Card className="gap-0 py-0">
          <table className="w-full text-left text-[14px] leading-[1.5]">
            <thead className="bg-muted text-[13px] text-[#1E293B]">
              <tr className="border-b">
                <th className="w-12 rounded-tl-xl px-3 py-2 text-center font-semibold">TT</th>
                <th className="w-[24%] px-3 py-2 font-semibold">Tín hiệu đáp ứng</th>
                <th className="w-24 px-3 py-2 text-center font-semibold whitespace-nowrap">Trạng thái</th>
                <th className="w-[30%] px-3 py-2 font-semibold">Chú thích</th>
                <th className={cn("px-3 py-2 font-semibold", !coMa && "rounded-tr-xl")}>Vị trí làm</th>
                {coMa && <th className="w-20 rounded-tr-xl px-3 py-2 text-center font-semibold">Mã</th>}
              </tr>
            </thead>
            <tbody className="text-[#334155]">
              {khop.map((d) => (
                <tr key={d.tt} className="border-b align-top last:border-0">
                  <td className="px-3 py-2 text-center text-[#64748B]">{d.tt}</td>
                  <td className="px-3 py-2 font-medium text-[#0F172A]">{d.tinHieu}</td>
                  <td className="px-3 py-2 text-center">{d.trangThai}</td>
                  <td className="px-3 py-2">{d.chuThich}</td>
                  <td className="px-3 py-2"><ViTri s={d.viTri} /></td>
                  {coMa && <td className="px-3 py-2 text-center font-medium text-[#0F172A]">{d.ma}</td>}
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
