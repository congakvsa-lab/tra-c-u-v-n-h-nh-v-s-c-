import { useState, type ReactNode } from "react"
import { BookOpen, ChevronRight, CloudOff, FileText, Megaphone, ShieldAlert, Wifi } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"
import { CAP_NHAT, HE_THONG, TAI_LIEU } from "./data"
import { PAGES } from "./pages"
import { set, useStore } from "./store"
import { MUC_LABEL, TT_LABEL, type Buoc, type Incident, type Muc, type TrangThai } from "./types"

const MUC_TONE: Record<Muc, string> = {
  "khan-cap": "bg-red-100 text-red-800",
  "dung-may": "bg-red-100 text-red-800",
  "khong-tai": "bg-amber-100 text-amber-900",
  "bao-dong": "bg-amber-100 text-amber-900",
}
export function MucBadge({ muc }: { muc: Muc }) {
  return <Badge className={cn(MUC_TONE[muc], "font-medium")}>{MUC_LABEL[muc]}</Badge>
}

const TT_TONE: Record<TrangThai, string> = { nhap: "bg-amber-100 text-amber-900", "da-duyet": "bg-green-100 text-green-800", "het-hieu-luc": "" }
export function TrangThaiBadge({ tt }: { tt: TrangThai }) {
  return <Badge variant={tt === "het-hieu-luc" ? "outline" : "default"} className={cn(TT_TONE[tt], "font-medium")}>{TT_LABEL[tt]}</Badge>
}

export const heThongTen = (id: string) => HE_THONG.find((h) => h.id === id)?.ten ?? id
export const trichDan = (i: Incident) => `${TAI_LIEU.maHieu} lần ${TAI_LIEU.lan} · Điều ${i.dieu} · trang ${i.tu === i.den ? i.tu : `${i.tu}–${i.den}`}`

/** Dòng trạng thái dữ liệu trên máy; công tắc "Thử mất mạng" chỉ có ở bản mẫu */
export function SyncBar({ className }: { className?: string }) {
  const { offline, incidents } = useStore()
  const n = incidents.filter((i) => i.trangThai === "da-duyet").length
  return (
    <div className={cn("text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs", className)}>
      {offline ? (
        <Badge variant="outline" className="gap-1"><CloudOff /> Không có mạng</Badge>
      ) : (
        <Badge variant="secondary" className="gap-1"><Wifi /> Đã kết nối wifi nội bộ</Badge>
      )}
      <span>Đã lưu trên máy {n} sự cố · cập nhật {CAP_NHAT}</span>
      <span className="ml-auto flex items-center gap-1.5">
        <Switch id="offline" size="sm" checked={offline} onCheckedChange={(v) => set({ offline: v })} />
        <Label htmlFor="offline" className="text-xs font-normal">Thử mất mạng (minh họa)</Label>
      </span>
    </div>
  )
}

/** Ô xem bản gốc: bản thật mở file PDF đúng trang bằng PDF.js */
export function SourceButton({ i, size = "default", variant = "outline", className }: { i: Incident; size?: "sm" | "default" | "lg"; variant?: "outline" | "secondary" | "default"; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size={size} variant={variant} className={className} onClick={() => setOpen(true)}><BookOpen /> Xem bản gốc</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full sm:max-w-xl">
          <SheetHeader>
            <SheetTitle>{TAI_LIEU.maHieu} lần {TAI_LIEU.lan} · trang {i.tu}</SheetTitle>
            <SheetDescription>Minh họa: bản thật mở file PDF gốc ở đúng trang {i.tu}, kể cả khi không có mạng.</SheetDescription>
          </SheetHeader>
          <PdfPages from={i.tu} to={i.den} className="mx-4 mb-4" />
        </SheetContent>
      </Sheet>
    </>
  )
}

export function PdfPages({ from, to, className, highlight }: { from: number; to: number; className?: string; highlight?: string[] }) {
  const pages = Array.from({ length: to - from + 1 }, (_, k) => from + k)
  return (
    <ScrollArea className={cn("bg-muted h-[calc(100svh-140px)] rounded-lg border", className)}>
      <div className="flex flex-col gap-4 p-4">
        {pages.map((p) => (
          <div key={p} className="bg-white text-neutral-900 rounded-sm p-5 text-[13px] leading-relaxed shadow-sm">
            <div className="mb-3 flex justify-between border-b pb-2 text-[11px] text-neutral-500"><span>{TAI_LIEU.maHieu} · Lần ban hành {TAI_LIEU.lan}</span><span>Trang {p}/{TAI_LIEU.soTrang}</span></div>
            {(PAGES[p] ?? "(Bản mẫu không có chữ của trang này)").split("\n").map((l, k) => (
              <p key={k} className={cn(highlight?.some((h) => l.includes(h)) && "bg-amber-200")}>{l}</p>
            ))}
          </div>
        ))}
      </div>
    </ScrollArea>
  )
}

export function Steps({ steps, big }: { steps: Buoc[]; big?: boolean }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((b) => (
        <li key={b.so} className="flex gap-3">
          <span className={cn("bg-primary text-primary-foreground flex shrink-0 items-center justify-center rounded-full font-semibold tabular-nums", big ? "size-8 text-base" : "size-6 text-xs")}>{b.so}</span>
          <div className={cn("min-w-0", big ? "text-base leading-relaxed" : "text-sm leading-relaxed")}>
            {b.dieuKien && <Badge variant="secondary" className="mb-1">{b.dieuKien}</Badge>}
            <p>{b.text}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function NumList({ items }: { items: string[] }) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-sm leading-relaxed marker:text-muted-foreground">
      {items.map((t, k) => <li key={k}>{t}</li>)}
    </ol>
  )
}

/** Các mục của trang sự cố, theo thứ tự trong đặc tả; mỗi phương án tự trình bày */
export type Section = { id: string; title: string; icon?: ReactNode; body: ReactNode }
export function sections(i: Incident): Section[] {
  const d = i.detail
  if (!d) return []
  const s: Section[] = []
  if (d.tinHieu.length || d.hienTuong.length)
    s.push({
      id: "hien-tuong",
      title: "Tín hiệu và hiện tượng",
      body: (
        <div className="flex flex-col gap-3">
          {d.tinHieu.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{d.tinHieu.map((t) => <code key={t} className="bg-muted rounded px-1.5 py-0.5 text-xs">{t}</code>)}</div>
          )}
          {d.hienTuong.length > 0 && <NumList items={d.hienTuong} />}
        </div>
      ),
    })
  if (d.nguyenNhan.length) s.push({ id: "nguyen-nhan", title: "Nguyên nhân có thể", body: <NumList items={d.nguyenNhan} /> })
  if (d.xuLyTiep.length) s.push({ id: "tiep-theo", title: "Xử lý tiếp theo và kiểm tra", body: <Steps steps={d.xuLyTiep} /> })
  if (d.dienBienNhom?.length)
    s.push({ id: "dien-bien", title: "Diễn biến tự động của nhóm", body: <><p className="text-muted-foreground mb-2 text-sm">{i.nhom}</p><ul className="flex list-disc flex-col gap-1 pl-5 text-sm">{d.dienBienNhom.map((t) => <li key={t}>{t}</li>)}</ul></> })
  if (d.luuY?.length) s.push({ id: "luu-y", title: "Lưu ý an toàn", icon: <ShieldAlert className="size-4" />, body: <NumList items={d.luuY} /> })
  if (d.baoCao.length)
    s.push({ id: "bao-cao", title: "Báo cáo cho", icon: <Megaphone className="size-4" />, body: <ol className="flex flex-wrap gap-1.5">{d.baoCao.map((b, k) => <li key={b}><Badge variant="outline" className="h-auto py-1">{k + 1}. {b}</Badge></li>)}</ol> })
  s.push({
    id: "trich-dan",
    title: "Trích dẫn quy trình gốc",
    icon: <FileText className="size-4" />,
    body: (
      <div className="flex flex-col gap-2 text-sm">
        <p className="font-medium">{trichDan(i)}</p>
        <p className="text-muted-foreground">{TAI_LIEU.ten}, hiệu lực {TAI_LIEU.hieuLuc}</p>
        {i.nguoiDuyet && <p className="text-muted-foreground">Đã duyệt: {i.nguoiDuyet}, {i.ngayDuyet}</p>}
        <SourceButton i={i} size="sm" className="self-start" />
      </div>
    ),
  })
  return s
}

/** Một dòng sự cố trong danh sách */
export function IncidentRow({ i, onClick, active }: { i: Incident; onClick: () => void; active?: boolean }) {
  return (
    <button type="button" onClick={onClick} className={cn("hover:bg-muted/60 flex w-full items-center gap-3 px-3 py-3 text-left", active && "bg-muted")}>
      <span className="text-muted-foreground w-12 shrink-0 text-xs tabular-nums">Điều {i.dieu}</span>
      <span className="min-w-0 flex-1 text-sm leading-snug font-medium">{i.ten}</span>
      <MucBadge muc={i.muc} />
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </button>
  )
}
