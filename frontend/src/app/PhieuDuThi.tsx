// Sát hạch: chọn hình thức (Thực hành | Lý thuyết) và phiếu dự thi dùng chung cho cả hai thẻ
import type { ReactNode } from "react"
import { ChevronRight, ClipboardCheck, ListChecks, Shuffle, UserRound } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

export type HinhThuc = "thuc-hanh" | "ly-thuyet"
const HINH_THUC: { id: HinhThuc; ten: string; mo: string; icon: typeof ClipboardCheck }[] = [
  { id: "thuc-hanh", ten: "Thực hành", mo: "Diễn tập xử lý sự cố trên sơ đồ", icon: ClipboardCheck },
  { id: "ly-thuyet", ten: "Lý thuyết", mo: "Thi trắc nghiệm theo ngân hàng câu hỏi", icon: ListChecks },
]

/** hai ô chọn hình thức sát hạch, ô đang chọn viền xanh */
export function ChonHinhThuc({ value, onChange }: { value: HinhThuc; onChange: (v: HinhThuc) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3" role="tablist" aria-label="Hình thức sát hạch">
      {HINH_THUC.map(({ id, ten, mo, icon: Icon }) => {
        const on = value === id
        return (
          <button key={id} type="button" role="tab" aria-selected={on} onClick={() => onChange(id)}
            className={cn("flex items-center gap-3 rounded-xl border bg-card px-4 py-3 text-left transition-colors",
              on ? "border-primary ring-primary/15 ring-4" : "hover:border-primary/40 hover:bg-muted/40")}>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", on ? "bg-primary text-white" : "bg-muted text-muted-foreground")}>
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className={cn("block text-[15px] leading-5 font-semibold", on ? "text-primary" : "text-foreground")}>{ten}</span>
              <span className="t-phu hidden sm:block">{mo}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

export type DongPhieu = { nhan: string; giaTri: ReactNode }

/** phiếu dự thi: người thi | đề thi, ba bước, nút Bốc đề lớn */
export function PhieuDuThi({ nguoi, soLan, caoNhat, ganNhat, deThi, ghiChu, coThe, dangBoc, onBoc, canhBao }: {
  nguoi?: { hoTen: string; chucDanh: string }
  soLan: number
  /** điểm cao nhất đã ghi sẵn đơn vị, null là chưa thi */
  caoNhat: string | null
  /** lần thi gần nhất: null là chưa thi lần nào */
  ganNhat: { ngay: string; diem: string; dat: boolean } | null
  deThi: DongPhieu[]
  ghiChu?: ReactNode
  coThe: boolean
  dangBoc: boolean
  onBoc: () => void
  canhBao?: ReactNode
}) {
  const buoc = ["Chọn người thi", "Bốc đề", "Làm bài, nộp"]
  const daXong = nguoi ? 1 : 0
  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="space-y-2 border-b px-5 py-4 md:border-r md:border-b-0">
          <p className="t-ghichu font-semibold tracking-wide uppercase">Người thi</p>
          {nguoi ? <>
            <p className="flex items-center gap-2 text-[17px] font-semibold"><UserRound className="text-muted-foreground size-4.5" aria-hidden />{nguoi.hoTen}</p>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 pt-1 text-[14px]">
              {nguoi.chucDanh && <><dt className="text-muted-foreground">Chức danh</dt><dd className="font-medium">{nguoi.chucDanh}</dd></>}
              <dt className="text-muted-foreground">Đã thi</dt><dd className="font-medium tabular-nums">{soLan ? `${soLan} lần` : "Chưa thi lần nào"}</dd>
              {caoNhat && <><dt className="text-muted-foreground">Cao nhất</dt><dd className="font-medium tabular-nums">{caoNhat}</dd></>}
              {ganNhat && <><dt className="text-muted-foreground">Gần nhất</dt>
                <dd className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium tabular-nums">{ganNhat.ngay} · {ganNhat.diem}
                  {ganNhat.dat ? <Badge className="bg-green-100 text-green-700">Đạt</Badge> : <Badge className="bg-red-100 text-red-700">Không đạt</Badge>}</dd></>}
            </dl>
          </> : <p className="t-phu">Chưa chọn. Chọn tên ở ô đầu thanh phía trên.</p>}
        </section>
        <section className="space-y-2 px-5 py-4">
          <p className="t-ghichu font-semibold tracking-wide uppercase">Đề thi</p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-[14px]">
            {deThi.map((d) => <div key={d.nhan} className="contents"><dt className="text-muted-foreground">{d.nhan}</dt><dd className="font-medium">{d.giaTri}</dd></div>)}
          </dl>
          {ghiChu && <p className="t-phu pt-1">{ghiChu}</p>}
        </section>
      </div>
      <div className="flex flex-col items-center gap-4 border-t bg-(--khung-dau)/40 px-5 py-5">
        <ol className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[13px]">
          {buoc.map((b, i) => (
            <li key={b} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="text-muted-foreground size-4" aria-hidden />}
              <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-semibold", i < daXong ? "bg-primary text-white" : "border text-muted-foreground")}>{i + 1}</span>
              <span className={i < daXong ? "font-medium" : "text-muted-foreground"}>{b}</span>
            </li>
          ))}
        </ol>
        {canhBao}
        <Button size="lg" className="h-11 min-w-48 px-6 text-[15px]" disabled={!coThe || dangBoc} onClick={onBoc}>
          {dangBoc ? <Spinner className="size-4" /> : <Shuffle className="size-4" />}Bốc đề
        </Button>
      </div>
    </Card>
  )
}
