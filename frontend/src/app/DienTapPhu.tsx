// Phần phụ của trang Diễn tập sự cố: ô chọn kịch bản có tìm và chia nhóm, thông tin bài,
// lần làm trước, tiến độ theo trường hợp và danh sách "Cần ôn lại" của người tập (lưu trên máy chủ, F37).
import { useState } from "react"
import { Check, ChevronsUpDown, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { TEN_CAP, type Cap, type KichBan } from "./moPhongLogic"
import { boDau } from "./TimChung"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3 }
export type LichOn = { kichBan: string; han: string; denHan: boolean; lanDat: number }
export type ThongTinNguoi = {
  lichOn: LichOn[]
  /** kịch bản → các trường hợp đã đạt ở cấp Luyện */
  tienDo: Record<string, string[]>
  lanTruoc: Record<string, { tong: number; dat: boolean; luc: string; ghiChu: string; cap: Cap }>
  /** sát hạch thực hành: số lần, điểm cao nhất, lần gần nhất */
  satHach?: { soLan: number; caoNhat: number | null; ganNhat: { luc: string; tong: number; dat: boolean } | null }
}
export const THONG_TIN_TRONG: ThongTinNguoi = { lichOn: [], tienDo: {}, lanTruoc: {}, satHach: { soLan: 0, caoNhat: null, ganNhat: null } }
const ngay = (iso: string) => new Date(iso).toLocaleDateString("vi-VN")

function NhanOn({ x }: { x?: LichOn }) {
  if (!x) return null
  return x.denHan
    ? <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100">Đến hạn ôn</Badge>
    : <Badge variant="secondary">Ôn ngày {ngay(x.han)}</Badge>
}

/** Cần ôn lại: gom theo mốc ngày, bài đến hạn lên đầu */
function nhomTheoNgay(lich: LichOn[], kho: MucKB[]): [string, MucKB[], boolean][] {
  const m = new Map<string, [MucKB[], boolean]>()
  for (const x of lich) {
    const k = kho.find((y) => y.id === x.kichBan)
    if (!k) continue
    const t = x.denHan ? "Đến hạn ôn" : `Lịch ôn ngày ${ngay(x.han)}`
    if (!m.has(t)) m.set(t, [[], x.denHan])
    m.get(t)![0].push(k)
  }
  return [...m].map(([t, [ds, gap]]) => [t, ds, gap] as [string, MucKB[], boolean]).sort((a, b) => Number(b[2]) - Number(a[2]))
}

/** Ô chọn kịch bản: bấm mở danh sách chia theo nhóm, có ô tìm (có dấu hay không dấu), đánh dấu bài cần ôn */
export function ChonKichBan({ kho, chon, onChon, nhomTen, disabled, lichOn, className }: {
  kho: MucKB[]; chon: string; onChon: (id: string) => void; nhomTen: Record<1 | 2 | 3, string>; disabled?: boolean; lichOn: LichOn[]; className?: string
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
                      <NhanOn x={lichOn.find((x) => x.kichBan === k.id)} />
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

/** Thông tin bài, tiến độ theo trường hợp, lần làm trước và danh sách Cần ôn lại của người tập (khi chưa bắt đầu) */
export function ThongTinVaOn({ kb, tt, kho, onChon, coNguoi, dat }: {
  kb: KichBan; tt: ThongTinNguoi; kho: MucKB[]; onChon: (id: string) => void; coNguoi: boolean; dat: number
}) {
  const x = tt.lanTruoc[kb.id]
  const daDat = tt.tienDo[kb.id] ?? []
  const chuaDat = kb.truongHop.filter((t) => !daDat.includes(t.id))
  const dong = (a: string, b: React.ReactNode) => <p className="flex justify-between gap-3"><span className="whitespace-nowrap">{a}</span><span className="text-right font-semibold text-[#0F172A]">{b}</span></p>
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
      <Card className="gap-3">
        <CardHeader><CardTitle className="t-the">Thông tin bài</CardTitle></CardHeader>
        <CardContent className="space-y-1 text-[14px] leading-[1.6] text-[#334155]">
          {dong("Số trường hợp nguyên nhân", kb.truongHop.length)}
          {dong("Số mục kiểm tra", kb.mucKiemTra?.length ? kb.mucKiemTra.length : "Chưa có")}
          {dong("Thời gian chuẩn", `${kb.thoiGianChuan} phút`)}
          {dong("Điểm đạt", `≥ ${dat} điểm, không lỗi nghiêm trọng`)}
          {coNguoi && <>
            {dong("Tiến độ (cấp Luyện)", `Đã đạt ${daDat.length}/${kb.truongHop.length} trường hợp`)}
            {!!chuaDat.length && !!daDat.length && <p className="t-phu font-medium">Chưa đạt: {chuaDat.map((t) => t.ten).join("; ")}</p>}
            {dong("Lần làm trước", x ? <>{x.tong} điểm · <span className={cn("rounded-full px-2 py-0.5 text-[13px]", x.dat ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")}>{x.dat ? "Đạt" : "Không đạt"}</span> · {TEN_CAP[x.cap]} · {ngay(x.luc)}</> : "Chưa làm")}
            {x?.ghiChu && <p className="rounded-md bg-[#F8FAFC] px-2 py-1 text-[13px]"><span className="font-semibold">Ghi chú lần trước:</span> {x.ghiChu}</p>}
          </>}
        </CardContent>
      </Card>
      {coNguoi && (
        <Card className="gap-3">
          <CardHeader><CardTitle className="t-the flex items-center gap-2"><RotateCcw className="size-4" />Cần ôn lại ({tt.lichOn.length})</CardTitle></CardHeader>
          <CardContent className="space-y-1 text-[14px] leading-[1.6] text-[#334155]">
            {!tt.lichOn.length ? <p className="t-phu font-medium">Chưa có bài nào. Bài Luyện không đạt sẽ vào đây, hỏi lại sau 1, 3, 7 ngày; đạt 3 lần liên tiếp thì tự gỡ.</p>
              : nhomTheoNgay(tt.lichOn, kho).map(([tieuDe, ds, gap]) => (
                <div key={tieuDe} className="space-y-0.5">
                  <p className={cn("pt-1 text-[13px] font-semibold", gap ? "text-amber-700" : "text-[#64748B]")}>{tieuDe}</p>
                  {ds.map((k) => (
                    <button key={k.id} type="button" onClick={() => onChon(k.id)} className="hover:bg-muted w-full rounded-md px-2 py-1.5 text-left">{k.ten}</button>
                  ))}
                </div>
              ))}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
