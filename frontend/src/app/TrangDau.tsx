// Trang đầu ở khung phải của trang Tra cứu (khi chưa chọn sự cố hay tín hiệu):
// thẻ theo mức có số, "Xem gần đây" (nhớ trên máy này), "Mới duyệt".
import { useMemo, useState } from "react"
import { ArrowLeft, CircleStop, Clock, OctagonAlert, PauseCircle, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { IncidentRow } from "./common"
import { docXem } from "./store"
import { MUC_LABEL, type Incident, type Muc } from "./types"

const THE: { muc: Muc; icon: typeof OctagonAlert; mau: string }[] = [
  { muc: "khan-cap", icon: OctagonAlert, mau: "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]" },
  { muc: "dung-may", icon: CircleStop, mau: "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] hover:bg-[#FEE2E2]" },
  { muc: "khong-tai", icon: PauseCircle, mau: "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]" },
]

/** "2 giờ trước", "hôm qua", hoặc ngày */
function luc(t: number) {
  const phut = Math.round((Date.now() - t) / 60000)
  if (phut < 1) return "vừa xong"
  if (phut < 60) return `${phut} phút trước`
  if (phut < 24 * 60) return `${Math.round(phut / 60)} giờ trước`
  if (phut < 48 * 60) return "hôm qua"
  return new Date(t).toLocaleDateString("vi-VN")
}
const ngay = (iso: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "")

function Khoi({ icon, tieuDe, children }: { icon: React.ReactNode; tieuDe: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <h3 className="flex items-center gap-1.5 px-1 text-[15px] font-semibold text-[#1E293B]">{icon}{tieuDe}</h3>
      {children}
    </div>
  )
}

const dongNho = "hover:bg-muted/60 flex w-full items-baseline gap-2 px-3 py-2 text-left text-[14px] first:rounded-t-xl last:rounded-b-xl"

/** Trang đầu. dayDu: dạng tổng quan chiếm cả bề ngang (tiêu đề và ô tìm do trang ngoài vẽ); phanHe: hàng ô phân hệ chen sau các thẻ mức */
export function TrangDau({ ds, onPick, dayDu, phanHe }: { ds: Incident[]; onPick: (i: Incident) => void; dayDu?: boolean; phanHe?: React.ReactNode }) {
  const [muc, setMuc] = useState<Muc | null>(null)
  const xem = useMemo(() => docXem().map((x) => ({ ...x, i: ds.find((d) => d.id === x.id) })).filter((x) => x.i).slice(0, 5), [ds])
  const moi = useMemo(() => [...ds].filter((d) => d.ngayDuyet).sort((a, b) => (b.ngayDuyet! + (b.suaLuc ?? "")).localeCompare(a.ngayDuyet! + (a.suaLuc ?? ""))).slice(0, 5), [ds])

  if (muc) {
    const list = ds.filter((d) => d.muc === muc).sort((a, b) => a.taiLieuId - b.taiLieuId || a.dieu - b.dieu)
    return (
      <div className="flex flex-col gap-3">
        <Button variant="ghost" size="sm" className="self-start" onClick={() => setMuc(null)}><ArrowLeft />Trang đầu</Button>
        <h2 className="text-[20px] font-bold text-[#0F172A]">{MUC_LABEL[muc]} <span className="text-[15px] font-normal text-[#64748B]">· {list.length} sự cố, mọi phân hệ</span></h2>
        <div className="bg-card divide-y rounded-xl border">{list.map((i) => <IncidentRow key={i.id} i={i} onClick={() => onPick(i)} />)}</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {!dayDu && <h2 className="text-[20px] font-bold text-[#0F172A]">Tra cứu nhanh</h2>}
      <div className="grid gap-3 sm:grid-cols-3">
        {THE.map(({ muc: m, icon: Icon, mau }) => (
          <button key={m} type="button" onClick={() => setMuc(m)}
            className={cn("flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-4 text-left transition-colors", mau)}>
            <Icon className="size-7 shrink-0" />
            <span className="flex flex-col">
              <span className="text-[26px] leading-none font-bold tabular-nums">{ds.filter((d) => d.muc === m).length}</span>
              <span className="mt-1 text-[14px] font-semibold">{MUC_LABEL[m]}</span>
            </span>
          </button>
        ))}
      </div>
      {phanHe}
      <div className={cn("grid gap-6", dayDu ? "md:grid-cols-2" : "xl:grid-cols-2")}>
        <Khoi icon={<Clock className="size-4 text-[#0284C7]" />} tieuDe={`Xem gần đây${xem.length ? ` (${xem.length})` : ""}`}>
          {xem.length ? (
            <div className="bg-card divide-y rounded-xl border">
              {xem.map(({ i, luc: t }) => (
                <button key={i!.id} type="button" className={dongNho} onClick={() => onPick(i!)}>
                  <span className="min-w-0 flex-1 font-medium">{i!.ten}</span>
                  <span className="shrink-0 text-[12.5px] text-[#64748B]">{luc(t)}</span>
                </button>
              ))}
            </div>
          ) : <p className="bg-card rounded-xl border px-3 py-4 text-[13.5px] text-[#64748B]">Chưa xem sự cố nào trên máy này.</p>}
        </Khoi>
        <Khoi icon={<ShieldCheck className="size-4 text-[#15803D]" />} tieuDe={`Mới duyệt (${moi.length})`}>
          <div className="bg-card divide-y rounded-xl border">
            {moi.map((i) => (
              <button key={i.id} type="button" className={dongNho} onClick={() => onPick(i)}>
                <span className="min-w-0 flex-1 font-medium">{i.ten}</span>
                <span className="shrink-0 text-[12.5px] text-[#64748B]">{ngay(i.ngayDuyet)}</span>
              </button>
            ))}
          </div>
        </Khoi>
      </div>
    </div>
  )
}
