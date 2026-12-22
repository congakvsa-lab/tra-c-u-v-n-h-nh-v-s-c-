import { useEffect, useRef, useState, type ReactNode } from "react"
import { BookOpen, ChevronRight, FileText, Megaphone, RefreshCw, ShieldAlert } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { PdfViewer } from "./PdfViewer"
import { loadTraCuu, useStore } from "./store"
import { MUC_LABEL, TT_LABEL, type Buoc, type HeThong, type Incident, type Muc, type TaiLieu, type TrangThai } from "./types"

const MUC_TONE: Record<Muc, string> = {
  // bảng màu Công nghiệp – Năng lượng: đỏ cảnh báo HMI, vàng hổ phách
  "khan-cap": "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]",
  "dung-may": "border-[#FCA5A5] bg-[#FEE2E2] text-[#B91C1C]",
  "khong-tai": "border-[#FCD34D] bg-[#FEF3C7] text-[#B45309]",
  "bao-dong": "border-[#93C5FD] bg-[#DBEAFE] text-[#1D4ED8]",
}
export function MucBadge({ muc, className }: { muc: Muc | null; className?: string }) {
  if (!muc) return null
  return <Badge className={cn(MUC_TONE[muc], "font-medium", className)}>{MUC_LABEL[muc]}</Badge>
}

const TT_TONE: Record<TrangThai, string> = { nhap: "bg-amber-100 text-amber-900", "da-duyet": "bg-green-100 text-green-800", "het-hieu-luc": "" }
export function TrangThaiBadge({ tt }: { tt: TrangThai }) {
  return <Badge variant={tt === "het-hieu-luc" ? "outline" : "default"} className={cn(TT_TONE[tt], "font-medium")}>{TT_LABEL[tt]}</Badge>
}

/** yyyy-mm-dd -> dd/mm/yyyy */
export const fmtNgay = (iso: string | null | undefined) => {
  if (!iso) return ""
  const [y, m, d] = iso.slice(0, 10).split("-")
  return `${d}/${m}/${y}`
}
/** yyyy-mm-ddTHH:MM:SS -> HH:MM dd/mm/yyyy */
export const fmtLuc = (iso: string | null | undefined) => (iso ? `${iso.slice(11, 16)} ${fmtNgay(iso)}` : "")

export const heThongTen = (ds: HeThong[], ids: number[]) => ids.map((id) => ds.find((h) => h.id === id)?.ten).filter(Boolean).join(", ")
export const trangText = (i: Incident) => (i.tu ? (i.den && i.den !== i.tu ? `${i.tu}–${i.den}` : `${i.tu}`) : "")
export const trichDan = (i: Incident, t?: TaiLieu, coDieu = true) =>
  [t && `${t.maHieu} lần ${t.lan}`, coDieu && `Điều ${i.dieu}`, i.tu && `trang ${trangText(i)}`].filter(Boolean).join(" · ")

/** Dòng trạng thái dữ liệu: thời điểm cập nhật và nhãn mất mạng */
/** Trạng thái mạng và thời điểm dữ liệu, chữ nhỏ trên thanh tiêu đề xanh */
export function SyncStatus() {
  const { data, online, loading } = useStore()
  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-end gap-x-2 gap-y-1 text-[12px] font-normal">
      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-medium", online ? "bg-[#DCFCE7] text-[#15803D]" : "bg-[#FEE2E2] text-[#B91C1C]")}>
        <span className={cn("size-2 rounded-full", online ? "bg-[#16A34A]" : "bg-[#DC2626]")} />
        {online ? "Có kết nối" : "Không có mạng"}
      </span>
      {data && <span>Dữ liệu cập nhật lúc {fmtLuc(data.capNhat)} · {data.suCo.length} sự cố đã duyệt</span>}
      <button type="button" onClick={() => { if (!loading) void loadTraCuu() }} disabled={loading}
        title={loading ? "Đang tải dữ liệu…" : "Tải lại dữ liệu"} aria-label="Tải lại dữ liệu"
        className="hover:bg-muted inline-flex size-6 cursor-pointer items-center justify-center rounded-md text-[#64748B] hover:text-[#1D5FBF] disabled:cursor-default">
        <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
      </button>
    </div>
  )
}

/** Báo lỗi tải dữ liệu (trạng thái mạng nằm trên thanh tiêu đề) */
export function SyncBar({ className }: { className?: string }) {
  const { loading, error } = useStore()
  if (!error || loading) return null
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {error && !loading && (
        <Alert>
          <AlertTitle>Chưa tải được dữ liệu</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">
            {error}
            <Button size="sm" variant="outline" onClick={() => void loadTraCuu()}><RefreshCw /> Thử lại</Button>
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}

/** Nút "Xem bản gốc": mở file PDF ngay đúng trang của điều đó */
export function SourceButton({ i, size = "default", variant = "outline", className }: { i: Incident; size?: "sm" | "default" | "lg"; variant?: "outline" | "secondary" | "default"; className?: string }) {
  const [open, setOpen] = useState(false)
  const t = useStore().data?.taiLieu.find((x) => x.id === i.taiLieuId)
  if (!i.tu) return null
  return (
    <>
      <Button size={size} variant={variant} className={className} onClick={() => setOpen(true)}><BookOpen /> Xem bản gốc</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-2 sm:max-w-2xl">
          <SheetHeader className="pb-0">
            <SheetTitle>{t ? `${t.maHieu} lần ${t.lan}` : "Bản gốc"} · Điều {i.dieu}</SheetTitle>
            <SheetDescription>Trang {trangText(i)} trong quy trình gốc</SheetDescription>
          </SheetHeader>
          {open && <PdfViewer taiLieuId={i.taiLieuId} page={i.tu} className="mx-4 mb-4 min-h-0 flex-1" />}
        </SheetContent>
      </Sheet>
    </>
  )
}

/** Chỉ khi hiển thị (dữ liệu lưu giữ nguyên như quy trình gốc):
 *  bỏ dấu ";" ở cuối mỗi dòng, và đổi ngoặc đơn ‘…’ thành ngoặc kép “…” cho thống nhất */
export const boChamPhay = (t: string) => t.replace(/[ \t]*;[ \t]*$/gm, "").replace(/‘([^‘’\n]*)’/g, "“$1”")

export function Steps({ steps, big, soClass }: { steps: Buoc[]; big?: boolean; soClass?: string }) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((b, k) => (
        <li key={k} className="flex gap-3">
          <span className={cn("bg-primary text-primary-foreground flex size-7 shrink-0 items-center justify-center rounded-full text-[14px] font-semibold tabular-nums", soClass)}>{b.so}</span>
          <div className={cn("min-w-0", "text-[15px] leading-[1.6] font-normal text-foreground")}>
            {b.dieuKien && <Badge variant="secondary" className={cn("mb-1", big && "h-auto text-[13px] text-foreground")}>{b.dieuKien}</Badge>}
            <p className="whitespace-pre-line">{boChamPhay(b.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function NumList({ items }: { items: string[] }) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed marker:text-muted-foreground">
      {items.map((t, k) => <li key={k} className="whitespace-pre-line">{boChamPhay(t)}</li>)}
    </ol>
  )
}

/** Các mục của trang sự cố, theo thứ tự trong đặc tả */
export type Section = { id: string; title: string; short?: string; icon?: ReactNode; body: ReactNode }
export function sections(i: Incident, t?: TaiLieu): Section[] {
  const s: Section[] = []
  if (i.tinHieu.length || i.hienTuong.length)
    s.push({
      id: "hien-tuong",
      title: "Tín hiệu và hiện tượng", short: "Tín hiệu",
      body: (
        <div className="flex flex-col gap-3">
          {i.tinHieu.length > 0 && (
            <div className="flex flex-wrap gap-1.5">{i.tinHieu.map((x, k) => <code key={k} className="rounded-[6px] border border-[#CBD5E1] bg-[#F1F5F9] px-1.5 py-0.5 font-[family-name:var(--app-font-mono)] text-[12.5px] leading-[1.4] font-medium">{x}</code>)}</div>
          )}
          {i.hienTuong.length > 0 && <NumList items={i.hienTuong} />}
        </div>
      ),
    })
  if (i.nguyenNhan.length) s.push({ id: "nguyen-nhan", title: "Nguyên nhân có thể", short: "Nguyên nhân", body: <NumList items={i.nguyenNhan} /> })
  if (!i.khongTach && i.xuLyTiep.length) s.push({ id: "tiep-theo", title: "Xử lý tiếp theo", body: <Steps steps={i.xuLyTiep} /> })
  if (i.dienBienNhom.length)
    s.push({ id: "dien-bien", title: "Diễn biến tự động của nhóm", short: "Diễn biến", body: <>{i.nhom && <p className="text-muted-foreground mb-2 text-[13px]">{i.nhom}</p>}<ul className="flex list-disc flex-col gap-1 pl-5 text-[15px]">{i.dienBienNhom.map((x, k) => <li key={k}>{boChamPhay(x)}</li>)}</ul></> })
  if (i.luuY.length)
    s.push({
      id: "luu-y", title: "Lưu ý an toàn", icon: <ShieldAlert className="size-4" />,
      body: (
        <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[15px] leading-relaxed marker:text-muted-foreground">
          {i.luuY.map((l, k) => <li key={k}>{boChamPhay(l.text)}{l.boSung && <span className="text-muted-foreground block text-[13px]">Bổ sung, không có trong quy trình gốc</span>}</li>)}
        </ol>
      ),
    })
  if (i.baoCao.length)
    s.push({ id: "bao-cao", title: "Báo cáo cho", icon: <Megaphone className="size-4" />, body: <ol className="flex flex-wrap gap-1.5">{i.baoCao.map((b, k) => <li key={k}><Badge variant="outline" className="h-auto py-1">{k + 1}. {b}</Badge></li>)}</ol> })
  s.push({
    id: "trich-dan",
    title: "Trích dẫn quy trình gốc", short: "Trích dẫn",
    icon: <FileText className="size-4" />,
    body: (
      <div className="flex flex-col gap-2 text-[13px]">
        <p className="font-medium">{trichDan(i, t)}</p>
        {t && <p className="text-foreground">{t.ten}, hiệu lực {fmtNgay(t.hieuLuc)}</p>}
        {i.nguoiDuyet && <p className="text-foreground">Đã duyệt: {i.nguoiDuyet}, {fmtNgay(i.ngayDuyet)}</p>}
        <SourceButton i={i} size="sm" className="self-start" />
      </div>
    ),
  })
  return s
}

/** Một dòng sự cố trong danh sách */
export function IncidentRow({ i, onClick, active, phu }: { i: Incident; onClick: () => void; active?: boolean; phu?: string }) {
  // sự cố đang xem: tô nền xanh nhạt, vạch xanh bên trái, và cuộn tới nếu đang khuất
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (active) ref.current?.scrollIntoView({ block: "nearest" }) }, [active])
  return (
    <button ref={ref} type="button" onClick={onClick} aria-current={active ? "true" : undefined}
      className={cn("flex w-full items-center gap-2 px-3 py-2 text-left", active ? "bg-[#EFF6FF] shadow-[inset_3px_0_0_#1D5FBF]" : "hover:bg-muted/60")}>
      {/* số điều chữ nhỏ màu xám nằm trên tên, để tên dùng hết chiều ngang */}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[12px] leading-tight text-[#64748B] tabular-nums">Điều {i.dieu}</span>
          <MucBadge muc={i.muc} className="px-1.5 py-0 text-[11px] leading-4" />
        </span>
        <span className="mt-0.5 block text-[15px] leading-snug font-medium">{i.ten}</span>
        {phu && <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-[#64748B]">{phu}</span>}
      </span>
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </button>
  )
}
