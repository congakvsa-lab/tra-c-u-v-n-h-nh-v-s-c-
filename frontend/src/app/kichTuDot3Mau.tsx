// GĐ32 – XEM THỬ (dữ liệu mẫu): khung Bộ giới hạn, ô chọn Sự kiện, đường giới hạn trên P–Q.
// Khi xây GĐ32 sẽ thay bằng trạng thái thật trong kichTuMoHinh.ts.
import { useState } from "react"
import { Play, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"

/** trị số đợt 3 theo sổ setting 2025 (xem thử) */
export const GH3 = {
  ieTh: 110, ieMax: 200, iTh: 105,
  qp: [[0, -40], [25, -40], [50, -36], [75, -28], [100, -20]] as [number, number][],
}

export function SuKienMau() {
  return (
    <div className="flex items-center gap-1.5">
      <NativeSelect defaultValue="sut" className="w-72" aria-label="Sự kiện">
        <NativeSelectOption value="sut">Sự kiện: Sụt áp lưới còn 60 % trong 30 s</NativeSelectOption>
        <NativeSelectOption value="cao">Sự kiện: Áp lưới lên 250 kV trong 60 s</NativeSelectOption>
        <NativeSelectOption value="tan">Sự kiện: Tần số thấp khi không tải</NativeSelectOption>
      </NativeSelect>
      <Button variant="outline" disabled title="Xem thử – làm ở GĐ32"><Play /> Bắt đầu</Button>
      <Button variant="outline" disabled title="Xem thử – làm ở GĐ32"><Square /> Dừng sự kiện</Button>
    </div>
  )
}

type TT = "cho" | "tich" | "gh" | "nguoi" | "tat"
const NHAN: Record<TT, [string, string]> = {
  cho: ["Chờ", "bg-slate-100 text-slate-600"],
  tich: ["Đang tích nhiệt", "bg-amber-100 text-amber-900"],
  gh: ["Đang giới hạn", "bg-orange-500 text-white"],
  nguoi: ["Đang nguội", "bg-sky-100 text-sky-800"],
  tat: ["Tắt", "bg-white text-slate-400 border border-slate-200"],
}

function Dong({ ten, ts, tt, so, nhiet, bat, doi }: { ten: string; ts: string; tt: TT; so: string; nhiet?: number; bat: boolean; doi: (v: boolean) => void }) {
  const t = bat ? tt : "tat"
  return (
    <div className="space-y-1 py-1.5">
      <div className="flex items-center gap-2">
        <Switch checked={bat} onCheckedChange={doi} aria-label={`Bật/tắt ${ten}`} />
        <span className="min-w-0 flex-1 text-[13px] font-medium text-(--chu)">{ten} <span className="font-normal text-(--chu-nhat)">{ts}</span></span>
        <span className={cn("h-5 shrink-0 rounded-full px-2 text-[11px] leading-5", NHAN[t][1])}>{NHAN[t][0]}</span>
      </div>
      <div className="flex items-center gap-2 pl-11 text-[12.5px]">
        <span className="font-mono tabular-nums text-(--chu-phu)">{so}</span>
        {nhiet != null && (
          <span className="ml-auto flex items-center gap-1.5">
            <span className="text-[11px] text-(--chu-nhat)">nhiệt</span>
            <span className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
              <span className={cn("block h-full rounded-full", nhiet >= 100 ? "bg-orange-500" : "bg-amber-400")} style={{ width: `${Math.min(100, nhiet)}%` }} />
            </span>
            <span className="w-9 text-right font-mono tabular-nums text-(--chu-phu)">{nhiet} %</span>
          </span>
        )}
      </div>
    </div>
  )
}

/** khung Bộ giới hạn – số mẫu lúc giống C176 (sụt áp 60 %, đã tắt bộ stator, dòng kích từ vừa bị kéo về) */
export function BoGioiHanMau() {
  const [bat, setBat] = useState({ r: true, s: false, u: true, m: true, v: true })
  const doi = (k: keyof typeof bat) => (v: boolean) => setBat((b) => ({ ...b, [k]: v }))
  return (
    <div className="divide-y divide-(--khung-vien) px-4 py-1">
      <Dong ten="Dòng kích từ lớn nhất" ts="1301/1303" tt="gh" so="Ie 1 575 A / mức 1 573 A" nhiet={100} bat={bat.r} doi={doi("r")} />
      <Dong ten="Dòng stator" ts="1401/1403" tt="tich" so="I 10 664 A / mức 7 698 A" nhiet={100} bat={bat.s} doi={doi("s")} />
      <Dong ten="Thiếu kích từ Q(P)" ts="1501–1505" tt="cho" so="Q 116 MVAr / ≥ −25 MVAr" bat={bat.u} doi={doi("u")} />
      <Dong ten="Dòng kích từ nhỏ nhất" ts="1507" tt="cho" so="0 A – không tác dụng" bat={bat.m} doi={doi("m")} />
      <Dong ten="V/Hz" ts="1911–1914" tt="cho" so="50,00 Hz / điện áp tối đa 105 %" bat={bat.v} doi={doi("v")} />
      <div className="t-ghichu py-1.5">Xem thử – số liệu mẫu, chưa chạy theo mô phỏng (làm ở GĐ32).</div>
    </div>
  )
}
