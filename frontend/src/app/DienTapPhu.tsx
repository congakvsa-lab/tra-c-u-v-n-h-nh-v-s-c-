// Phần phụ của trang Diễn tập sự cố: ô chọn kịch bản có tìm và chia nhóm, thông tin bài,
// điểm lần trước và danh sách "Cần ôn lại". Lịch sử lưu trên máy này (chế độ diễn tập không chọn người tập).
import { useState } from "react"
import { Check, ChevronsUpDown, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { boDau } from "./TimChung"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3 }
export type LanTap = { tong: number; dat: boolean; luc: number; canOn: boolean; lanDat: number; han: number }
const KHOA = "dien-tap-lich-su"
const NGAY = 86400000
const GIAN = [1, 3, 7] // hỏi lại sau 1 – 3 – 7 ngày; đạt 3 lần liên tiếp thì gỡ khỏi Cần ôn lại

export function docLichSu(): Record<string, LanTap> {
  try { return JSON.parse(localStorage.getItem(KHOA) ?? "{}") } catch { return {} }
}
/** ghi kết quả một lượt tập: không đạt → vào Cần ôn lại, hỏi lại sau 1 ngày; đạt khi đang ôn → giãn 3, 7 ngày */
export function ghiLanTap(id: string, tong: number, dat: boolean) {
  const ls = docLichSu()
  const cu = ls[id]
  const now = Date.now()
  let x: LanTap
  if (!dat) x = { tong, dat, luc: now, canOn: true, lanDat: 0, han: now + GIAN[0] * NGAY }
  else if (cu?.canOn) {
    const lanDat = cu.lanDat + 1
    x = lanDat >= GIAN.length ? { tong, dat, luc: now, canOn: false, lanDat: 0, han: 0 } : { tong, dat, luc: now, canOn: true, lanDat, han: now + GIAN[lanDat] * NGAY }
  } else x = { tong, dat, luc: now, canOn: false, lanDat: 0, han: 0 }
  ls[id] = x
  localStorage.setItem(KHOA, JSON.stringify(ls))
}
export const denHan = (x?: LanTap) => !!x?.canOn && Date.now() >= x.han
const ngay = (ms: number) => new Date(ms).toLocaleDateString("vi-VN")

function NhanOn({ x }: { x?: LanTap }) {
  if (!x?.canOn) return null
  return denHan(x)
    ? <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">Đến hạn ôn</Badge>
    : <Badge variant="secondary">Ôn ngày {ngay(x.han)}</Badge>
}

/** Cần ôn lại: gom theo mốc ngày, bài đến hạn lên đầu */
function nhomTheoNgay(on: MucKB[], ls: Record<string, LanTap>): [string, MucKB[], boolean][] {
  const m = new Map<string, [MucKB[], boolean]>()
  for (const k of on) {
    const gap = denHan(ls[k.id])
    const t = gap ? "Đến hạn ôn" : `Lịch ôn ngày ${ngay(ls[k.id].han)}`
    if (!m.has(t)) m.set(t, [[], gap])
    m.get(t)![0].push(k)
  }
  return [...m].map(([t, [ds, gap]]) => [t, ds, gap])
}

/** Ô chọn kịch bản: bấm mở danh sách chia theo nhóm, có ô tìm (có dấu hay không dấu), đánh dấu bài cần ôn */
export function ChonKichBan({ kho, chon, onChon, nhomTen, disabled, ls, className }: {
  kho: MucKB[]; chon: string; onChon: (id: string) => void; nhomTen: Record<1 | 2 | 3, string>; disabled?: boolean; ls: Record<string, LanTap>; className?: string
}) {
  const [mo, setMo] = useState(false)
  const cur = kho.find((k) => k.id === chon)
  return (
    <Popover open={mo} onOpenChange={setMo}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={mo} aria-label="Kịch bản" disabled={disabled} className={cn("h-11 w-80 max-w-full justify-between font-normal", className)}>
          <span className="truncate">{cur?.ten ?? "Chọn kịch bản…"}</span><ChevronsUpDown className="size-4 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(36rem,90vw)] p-0" align="start">
        <Command filter={(v, q) => (boDau(v).includes(boDau(q)) ? 1 : 0)}>
          <CommandInput placeholder="Tìm kịch bản, ví dụ 271, van chính…" />
          <CommandList className="max-h-96">
            <CommandEmpty>Không có kịch bản phù hợp.</CommandEmpty>
            {([1, 2, 3] as const).map((n) => {
              const ds = kho.filter((k) => k.nhom === n)
              if (!ds.length) return null
              return (
                <CommandGroup key={n} heading={nhomTen[n]}>
                  {ds.map((k) => (
                    <CommandItem key={k.id} value={`${k.ten} ${k.id}`} onSelect={() => { onChon(k.id); setMo(false) }} className="gap-2">
                      <Check className={cn("size-4", k.id === chon ? "opacity-100" : "opacity-0")} />
                      <span className="flex-1">{k.ten}</span>
                      <NhanOn x={ls[k.id]} />
                    </CommandItem>
                  ))}
                </CommandGroup>
              )
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** Thông tin bài và danh sách Cần ôn lại, hiện dưới thẻ tình huống khi chưa bắt đầu */
export function ThongTinVaOn({ soTH, chuan, x, kho, ls, onChon }: {
  soTH: number; chuan: number; x?: LanTap; kho: MucKB[]; ls: Record<string, LanTap>; onChon: (id: string) => void
}) {
  const on = kho.filter((k) => ls[k.id]?.canOn).sort((a, b) => ls[a.id].han - ls[b.id].han)
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
      <Card className="gap-3">
        <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Thông tin bài</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-[14.5px] leading-[1.6] text-[#334155]">
          <p className="flex justify-between"><span>Số trường hợp nguyên nhân</span><span className="font-semibold text-[#0F172A]">{soTH}</span></p>
          <p className="flex justify-between"><span>Thời gian chuẩn</span><span className="font-semibold text-[#0F172A]">{chuan} phút</span></p>
          <p className="flex justify-between gap-3"><span className="whitespace-nowrap">Lần làm trước (máy này)</span>
            <span className="font-semibold text-[#0F172A]">{x ? <>{x.tong} điểm · <span className={cn("rounded-full px-2 py-0.5 text-[13px]", x.dat ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>{x.dat ? "Đạt" : "Không đạt"}</span> · {ngay(x.luc)}</> : "Chưa làm"}</span></p>
        </CardContent>
      </Card>
      <Card className="gap-3">
        <CardHeader><CardTitle className="flex items-center gap-2 text-[15px] font-semibold text-[#1E293B]"><RotateCcw className="size-4" />Cần ôn lại ({on.length})</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-[14.5px] leading-[1.6] text-[#334155]">
          {!on.length ? <p className="text-[12.5px] font-medium text-[#64748B]">Chưa có bài nào. Bài làm Không đạt sẽ vào đây, hỏi lại sau 1, 3, 7 ngày; đạt 3 lần liên tiếp thì tự gỡ.</p>
            : nhomTheoNgay(on, ls).map(([tieuDe, ds, gap]) => (
              <div key={tieuDe} className="space-y-0.5">
                <p className={cn("pt-1 text-[12.5px] font-semibold", gap ? "text-amber-700" : "text-[#64748B]")}>{tieuDe}</p>
                {ds.map((k) => (
                  <button key={k.id} type="button" onClick={() => onChon(k.id)} className="hover:bg-muted w-full rounded-md px-2 py-1.5 text-left">{k.ten}</button>
                ))}
              </div>
            ))}
          {!!on.length && <p className="pt-1 text-[12.5px] font-medium text-[#64748B]">Lưu trên máy này.</p>}
        </CardContent>
      </Card>
    </div>
  )
}
