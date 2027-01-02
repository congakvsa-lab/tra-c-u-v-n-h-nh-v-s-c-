// GĐ32 – các khung của đợt 3 (bộ giới hạn): ô chọn sự kiện, khung Bộ giới hạn. Mọi tính toán ở kichTuMoHinh.ts.
import { useState } from "react"
import { Play, Square } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { bangGioiHan, type SuKien as LoaiSK, type ThaoTac, type TrangThaiGH, type TrangThaiKT, type TriSoKT } from "./kichTuMoHinh"

type Lam = (t: ThaoTac) => void

// tên ngắn cho ô chọn (nhật ký vẫn ghi tên đầy đủ)
const NGAN: Record<LoaiSK, string> = {
  sut: "Sụt áp lưới 60 % – 30 s (thử giới hạn quá kích từ)", cao: "Áp lưới 250 kV – 60 s (thử giới hạn thiếu kích từ)",
  tan: "Tần số thấp (không tải) (thử giới hạn V/Hz)",
  xung: "Xung áp +5 %/100 ms (thử PSS)", buoc: "Bước áp ±3 % (thử PSS)", thoang: "Sự cố lưới thoáng qua (thử PSS)",
  kenh1: "Hỏng kênh 1 (lỗi 120) (thử chuyển kênh)", cau1: "Hỏng một cầu chỉnh lưu (thử dự phòng cầu)",
  cau2: "Hỏng nốt cầu 2 (lỗi 43) (thử TRIP)", apCao40: "Áp lưới 280 kV – 40 cắt 901 (thử bảo vệ 40)",
  loi106: "Lỗi nặng kích từ (lỗi 106) (thử TRIP)", nm78: "Ngắn mạch gần cắt chậm – 78 cắt 901 (thử dập từ)",
}

// ô gọn: lúc đầu ghi "Sự kiện: chọn"; chọn xong bấm Bắt đầu; đang chạy thì có nút dừng
export function SuKien({ s, lam }: { s: TrangThaiKT; lam: Lam }) {
  const [chon, setChon] = useState<LoaiSK | "">("")
  const dang = s.suKien != null
  const gt = dang ? s.suKien!.loai : chon
  return (
    <div className="flex items-center gap-1.5">
      <NativeSelect value={gt} disabled={dang} onChange={(e) => setChon(e.target.value as LoaiSK)} size="sm" className="w-36" aria-label="Sự kiện" title={gt ? NGAN[gt] : "Chọn sự kiện"}>
        <NativeSelectOption value="" disabled hidden>Sự kiện: chọn</NativeSelectOption>
        {(Object.keys(NGAN) as LoaiSK[]).map((k) => <NativeSelectOption key={k} value={k} disabled={k === "cau2" && !(s.cauHong === 1 && !s.daSua)}>{NGAN[k]}</NativeSelectOption>)}
      </NativeSelect>
      {dang
        ? <Button size="sm" variant="default" onClick={() => lam({ loai: "dungSuKien" })}><Square /> Dừng sự kiện</Button>
        : <Button size="sm" variant="outline" disabled={!chon} onClick={() => chon && lam({ loai: "suKien", ten: chon })}><Play /> Bắt đầu</Button>}
    </div>
  )
}

const NHAN: Record<TrangThaiGH, [string, string]> = {
  cho: ["Chờ", "bg-slate-100 text-slate-600"],
  tich: ["Đang tích nhiệt", "bg-amber-100 text-amber-900"],
  gh: ["Đang giới hạn", "bg-orange-500 text-white"],
  nguoi: ["Đang nguội", "bg-sky-100 text-sky-800"],
  tat: ["Tắt", "bg-card text-slate-400 border border-slate-200"],
}

export function BoGioiHan({ s, ts, lam }: { s: TrangThaiKT; ts: TriSoKT; lam: Lam }) {
  const ds = bangGioiHan(s, ts)
  return (
    <div className="divide-y divide-(--khung-vien) px-4 py-1">
      {ds.map((r) => {
        const pt = Math.round((r.nhiet ?? 0) * 100)
        return (
          <div key={r.k} className="space-y-1 py-1.5">
            <div className="flex items-center gap-2">
              <Switch checked={s.ghBat[r.k]} onCheckedChange={(v) => lam({ loai: "ghBat", k: r.k, bat: v })} aria-label={`Bật/tắt ${r.ten}`} />
              <span className="min-w-0 flex-1 text-[13px] font-medium text-(--chu)">{r.ten} <span className="font-normal text-(--chu-nhat)">{r.so}</span></span>
              <span className={cn("h-5 shrink-0 rounded-full px-2 text-[11px] leading-5", NHAN[r.tt][1])}>{NHAN[r.tt][0]}</span>
            </div>
            <div className="flex items-center gap-2 pl-11 text-[12.5px]">
              <span className="font-mono tabular-nums text-(--chu-phu)">{r.gt}</span>
              {r.nhiet != null && (
                <span className="ml-auto flex items-center gap-1.5">
                  <span className="text-[11px] text-(--chu-nhat)">nhiệt</span>
                  <span className="h-2 w-24 overflow-hidden rounded-full bg-slate-100">
                    <span className={cn("block h-full rounded-full", pt >= 100 ? "bg-orange-500" : "bg-amber-400")} style={{ width: `${Math.min(100, pt)}%` }} />
                  </span>
                  <span className="w-9 text-right font-mono tabular-nums text-(--chu-phu)">{pt} %</span>
                </span>
              )}
            </div>
          </div>
        )
      })}
      <div className="t-ghichu py-1.5">Theo sổ setting 2025. Chỉ tác động ở AUTO; ở MANUAL chỉ còn cảnh báo. Công tắc dùng để học, tải lại trang thì bật lại.</div>
    </div>
  )
}
