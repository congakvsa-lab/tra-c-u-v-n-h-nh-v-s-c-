// Trang đầu của trang Tra cứu (khi chưa chọn sự cố hay tín hiệu):
// thẻ theo mức có số, "Xem gần đây" (nhớ trên máy này), "Mới duyệt"; mỗi danh sách có "Xem tất cả".
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ChevronRight, CircleStop, Clock, Flame, MousePointerClick, OctagonAlert, PauseCircle, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { IncidentRow } from "./common"
import { docXem } from "./store"
import { api } from "./api"
import { MUC_LABEL, type Incident, type Muc } from "./types"

/** Màu ba thẻ mức: đỏ, cam, vàng (chấm màu trước mỗi sự cố trong danh sách dùng cùng màu) */
const THE: { muc: Muc; icon: typeof OctagonAlert; mau: string }[] = [
  { muc: "khan-cap", icon: OctagonAlert, mau: "border-[#FCA5A5] bg-[#FEF2F2] text-[#B91C1C] hover:border-[#EF4444]" },
  { muc: "dung-may", icon: CircleStop, mau: "border-[#F5A524] bg-[#FFF4E5] text-[#C2410C] hover:border-[#EA580C]" },
  { muc: "khong-tai", icon: PauseCircle, mau: "border-[#FCD34D] bg-[#FFFBEB] text-[#B45309] hover:border-[#F59E0B]" },
]
export const CHAM: Record<Muc, string> = { "khan-cap": "bg-[#DC2626]", "dung-may": "bg-[#EA580C]", "khong-tai": "bg-[#EAB308]", "bao-dong": "bg-[#60A5FA]" }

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
/** giờ duyệt (giờ lưu lần cuối) dạng 11:03 */
const gio = (i: Incident) => (i.suaLuc ? i.suaLuc.slice(11, 16) : "")

export function Khoi({ icon, tieuDe, phu, xemHet, children }: { icon: React.ReactNode; tieuDe: string; phu?: string; xemHet?: () => void; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline gap-2 px-1">
        <h3 className="flex shrink-0 items-center gap-1.5 self-center text-[15px] font-semibold whitespace-nowrap text-[#1E293B]">{icon}{tieuDe}</h3>
        {phu && <span className="min-w-0 truncate text-[12.5px] text-[#64748B]">{phu}</span>}
        {xemHet && <button type="button" onClick={xemHet} className="ml-auto shrink-0 cursor-pointer text-[13px] font-medium whitespace-nowrap text-[#0284C7] hover:underline">Xem tất cả →</button>}
      </div>
      {children}
    </div>
  )
}

export const dongNho = "hover:bg-[#F0F9FF] flex w-full cursor-pointer items-baseline gap-2 px-3 py-2 text-left text-[14px] first:rounded-t-xl last:rounded-b-xl"

/** Một dòng sự cố trong hai danh sách: chấm màu mức, tên, thông tin phụ bên phải */
function Dong({ i, phai, onPick }: { i: Incident; phai: string; onPick: (i: Incident) => void }) {
  return (
    <button type="button" className={dongNho} onClick={() => onPick(i)} title={i.muc ? MUC_LABEL[i.muc] : undefined}>
      <span className={cn("size-2 shrink-0 translate-y-[-1px] rounded-full", i.muc ? CHAM[i.muc] : "bg-[#CBD5E1]")} />
      <span className="min-w-0 flex-1 font-medium">{i.ten}</span>
      <span className="shrink-0 text-[12.5px] text-[#64748B] tabular-nums">{phai}</span>
    </button>
  )
}

type CheDo = Muc | "gan-day" | "moi"

/** Trang đầu. dayDu: dạng tổng quan chiếm cả bề ngang (tiêu đề và ô tìm do trang ngoài vẽ); phanHe: hàng ô phân hệ chen sau các thẻ mức */
/** ten: đang ở trong một phân hệ (khung phải hẹp): chỉ nói về phân hệ đó, không có thẻ mức (cột trái đã có nút lọc), hai danh sách xếp dọc */
export function TrangDau({ ds, onPick, dayDu, phanHe, ten }: { ds: Incident[]; onPick: (i: Incident) => void; dayDu?: boolean; phanHe?: React.ReactNode; ten?: string }) {
  const [cheDo, setCheDo] = useState<CheDo | null>(null)
  const xemHet = useMemo(() => docXem().map((x) => ({ ...x, i: ds.find((d) => d.id === x.id)! })).filter((x) => x.i), [ds])
  const moiHet = useMemo(() => [...ds].filter((d) => d.ngayDuyet).sort((a, b) => (b.ngayDuyet! + (b.suaLuc ?? "")).localeCompare(a.ngayDuyet! + (a.suaLuc ?? ""))).slice(0, 30), [ds])
  const xem = xemHet.slice(0, 5), moi = moiHet.slice(0, 5)
  // cùng một ngày duyệt thì ghi ngày một lần ở tiêu đề, mỗi dòng chỉ ghi giờ
  const cungNgay = moi.length > 0 && moi.every((i) => i.ngayDuyet === moi[0].ngayDuyet)

  if (ten && !cheDo) return <TrangPhanHe ten={ten} ds={ds} onPick={onPick} />

  if (cheDo) {
    const veDau = <Button variant="ghost" size="sm" className="self-start" onClick={() => setCheDo(null)}><ArrowLeft />Trang đầu</Button>
    if (cheDo === "gan-day" || cheDo === "moi")
      return (
        <div className={cn("flex flex-col gap-3")}>
          {veDau}
          <h2 className="text-[20px] font-bold text-[#0F172A]">{cheDo === "gan-day" ? `Xem gần đây · ${xemHet.length} sự cố` : `Mới duyệt · ${moiHet.length} sự cố gần nhất`}</h2>
          <div className="bg-card flex-1 divide-y rounded-xl border">
            {cheDo === "gan-day"
              ? xemHet.map(({ i, luc: t }) => <Dong key={i.id} i={i} phai={luc(t)} onPick={onPick} />)
              : moiHet.map((i) => <Dong key={i.id} i={i} phai={`${gio(i)} · ${ngay(i.ngayDuyet)}`} onPick={onPick} />)}
          </div>
          {cheDo === "gan-day" && <p className="px-1 text-[12.5px] text-[#64748B]">Ứng dụng nhớ 8 sự cố mở gần nhất trên máy này.</p>}
        </div>
      )
    const list = ds.filter((d) => d.muc === cheDo).sort((a, b) => a.taiLieuId - b.taiLieuId || a.dieu - b.dieu)
    return (
      <div className={cn("flex flex-col gap-3")}>
        {veDau}
        <h2 className="text-[20px] font-bold text-[#0F172A]">{MUC_LABEL[cheDo]} <span className="text-[15px] font-normal text-[#64748B]">· {list.length} sự cố, mọi phân hệ</span></h2>
        <div className="bg-card flex-1 divide-y rounded-xl border">{list.map((i) => <IncidentRow key={i.id} i={i} onClick={() => onPick(i)} />)}</div>
      </div>
    )
  }

  return (
    // chừa chỗ dưới cùng để nút Hỏi đáp không che dòng cuối
    <div className={cn("flex flex-col gap-6")}>
      {ten ? (
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[20px] font-bold text-[#0F172A]">{ten} <span className="text-[15px] font-normal text-[#64748B]">· {ds.length} sự cố</span></h2>
          <p className="text-[13.5px] text-[#64748B]">Chọn một sự cố ở danh sách bên trái để xem cách xử lý.</p>
        </div>
      ) : !dayDu && <h2 className="text-[20px] font-bold text-[#0F172A]">Tra cứu nhanh</h2>}
      {!ten && <div className="grid gap-3 sm:grid-cols-3">
        {THE.map(({ muc: m, icon: Icon, mau }) => (
          <button key={m} type="button" onClick={() => setCheDo(m)}
            className={cn("group flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md", mau)}>
            <Icon className="size-7 shrink-0" />
            <span className="flex flex-1 flex-col">
              <span className="leading-none"><b className="text-[26px] font-bold tabular-nums">{ds.filter((d) => d.muc === m).length}</b> <span className="text-[14px] font-medium">sự cố</span></span>
              <span className="mt-1 text-[14px] font-semibold whitespace-nowrap">{MUC_LABEL[m]}</span>
            </span>
            <ChevronRight className="size-5 shrink-0 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
          </button>
        ))}
      </div>}
      {phanHe}
      <div className={cn("grid gap-6", dayDu ? "md:grid-cols-2" : !ten && "2xl:grid-cols-2")}>
        <Khoi icon={<Clock className="size-4 text-[#0284C7]" />} tieuDe={`Xem gần đây${xem.length ? ` (${xem.length})` : ""}`}
          xemHet={xemHet.length > xem.length ? () => setCheDo("gan-day") : undefined}>
          {xem.length ? (
            <div className="bg-card flex-1 divide-y rounded-xl border">{xem.map(({ i, luc: t }) => <Dong key={i.id} i={i} phai={luc(t)} onPick={onPick} />)}</div>
          ) : <p className={cn("bg-card rounded-xl border px-3 py-2.5 text-[13.5px] text-[#64748B]", dayDu && "flex-1")}>{ten ? `Chưa xem sự cố nào của ${ten.toLowerCase()} trên máy này.` : "Chưa xem sự cố nào trên máy này."}</p>}
        </Khoi>
        <Khoi icon={<ShieldCheck className="size-4 text-[#15803D]" />} tieuDe={`Mới duyệt (${moi.length})`}
          phu={cungNgay ? `ngày ${ngay(moi[0].ngayDuyet)}` : undefined} xemHet={() => setCheDo("moi")}>
          <div className="bg-card flex-1 divide-y rounded-xl border">
            {moi.map((i) => <Dong key={i.id} i={i} phai={cungNgay ? gio(i) : `${gio(i)} · ${ngay(i.ngayDuyet)}`} onPick={onPick} />)}
          </div>
        </Khoi>
      </div>
    </div>
  )
}

/** Khung phải của một phân hệ khi chưa chọn sự cố: câu hướng dẫn và 5 sự cố hay xem nhất của phân hệ (đếm chung mọi người dùng);
 * chưa có lượt xem nào thì hiện các sự cố Khẩn cấp của phân hệ */
function TrangPhanHe({ ten, ds, onPick }: { ten: string; ds: Incident[]; onPick: (i: Incident) => void }) {
  const [dem, setDem] = useState<Record<string, number> | null>(null)
  useEffect(() => { api<Record<string, number>>("/luot-xem").then(setDem).catch(() => setDem({})) }, [])
  const hay = useMemo(() => !dem ? [] : ds.filter((i) => dem[i.id]).map((i) => ({ i, n: dem[i.id] })).sort((a, b) => b.n - a.n).slice(0, 5), [ds, dem])
  const khanCap = ds.filter((i) => i.muc === "khan-cap").sort((a, b) => a.taiLieuId - b.taiLieuId || a.dieu - b.dieu)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-3">
        <MousePointerClick className="mt-0.5 size-5 shrink-0 text-[#0284C7]" />
        <div className="flex flex-col gap-0.5">
          <p className="text-[15px] font-semibold text-[#0F172A]">Chọn một sự cố ở danh sách bên trái</p>
          <p className="text-[13.5px] text-[#334155]">Chi tiết hiện ở đây: Hiện tượng, nguyên nhân và xử lý sự cố</p>
        </div>
      </div>
      {!dem ? null : hay.length ? (
        <Khoi icon={<Flame className="size-4 text-[#EA580C]" />} tieuDe={`Hay xem nhất trong ${ten.toLowerCase()}`} phu="mọi người dùng">
          <div className="bg-card divide-y rounded-xl border">
            {hay.map(({ i, n }) => <Dong key={i.id} i={i} phai={n >= 5 ? `${n} lượt xem` : `Điều ${i.dieu}`} onPick={onPick} />)}
            {/* chưa đủ 5 sự cố hay xem: thêm sự cố Khẩn cấp của phân hệ cho đủ */}
            {khanCap.filter((i) => !hay.some((h) => h.i.id === i.id)).slice(0, 5 - hay.length).map((i) => <Dong key={i.id} i={i} phai={`Khẩn cấp · Điều ${i.dieu}`} onPick={onPick} />)}
          </div>
        </Khoi>
      ) : khanCap.length ? (
        <Khoi icon={<OctagonAlert className="size-4 text-[#DC2626]" />} tieuDe={`Sự cố khẩn cấp của ${ten.toLowerCase()} (${khanCap.length})`}>
          <div className="bg-card divide-y rounded-xl border">{khanCap.map((i) => <Dong key={i.id} i={i} phai={`Điều ${i.dieu}`} onPick={onPick} />)}</div>
        </Khoi>
      ) : null}
    </div>
  )
}
