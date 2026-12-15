// Trang Liên động thiết bị (M6): tra cứu điều kiện liên động của hai bảng Trạm 220kV và Tự dùng
import { Fragment, useMemo, useState } from "react"
import { ChevronDown, Search, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { CAC_BANG, LOAI, chuan, locKhop, tach, useLienDong, type BangLD, type DongLD, type DuLieuLD, type Loai } from "./lienDongData"

export function LienDong() {
  const { data, loi, tai } = useLienDong()
  if (loi) return (
    <Alert variant="destructive" className="mx-auto max-w-4xl">
      <AlertTitle>Chưa tải được bảng liên động</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (!data) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  return <TraLienDong data={data} />
}

function TraLienDong({ data }: { data: DuLieuLD }) {
  const bang = data.dong
  const BANG_LD = data.bang
  // mở từ Tra cứu chung: điền sẵn thiết bị đã bấm
  const [q, setQ] = useState(() => { const x = sessionStorage.getItem("lien-dong-tim") ?? ""; sessionStorage.removeItem("lien-dong-tim"); return x })
  const [the, setThe] = useState<BangLD>("tram-220")
  const k = chuan(q)
  const tatCa = useMemo(() => new Set(bang.map((d) => d.thietBi)), [bang])
  const co = (x: string) => tatCa.has(x)
  const mo = (tb: string) => { setQ(tb); window.scrollTo({ top: 0, behavior: "smooth" }) }
  const soTB = (b: BangLD) => new Set(bang.filter((d) => d.bang === b).map((d) => d.thietBi)).size
  // Đang tìm: tìm trong cả hai bảng. Không tìm: chỉ bảng của thẻ đang chọn
  const hien = k ? CAC_BANG : [the]
  const soKhop = (b: BangLD) => locKhop([...new Set(bang.filter((d) => d.bang === b).map((d) => d.thietBi))], k).length
  const tong = k ? CAC_BANG.reduce((n, b) => n + soKhop(b), 0) : 0
  // Nút bảng sáng nền: khi không tìm là bảng đang chọn; khi đang tìm là các bảng có thiết bị khớp
  const sang = (b: BangLD) => (k ? soKhop(b) > 0 : the === b)

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-4">
      {/* Một hàng: tên trang + nguồn bên trái, chọn bảng + ô tìm bên phải; cả hàng dính ở trên khi cuộn */}
      <div className="bg-background sticky top-0 z-10 -mx-1 flex flex-wrap items-center gap-x-6 gap-y-3 px-1 py-2">
        <div className="min-w-0 flex-1 basis-[380px]">
          <h2 className="text-[20px] leading-tight font-semibold">Liên động thiết bị</h2>
          <p className="text-muted-foreground mt-1 text-[13px]">{BANG_LD[the].nguon}</p>
        </div>
        <div className="flex min-w-0 flex-[1.3] basis-[560px] flex-wrap items-center gap-3">
          <div className="flex gap-2" role="tablist">
            {CAC_BANG.map((b) => (
              <Button key={b} role="tab" aria-selected={the === b} variant={sang(b) ? "default" : "outline"} size="sm" className="h-10" onClick={() => { setThe(b); setQ("") }}>
                {BANG_LD[b].ten} ({soTB(b)})
              </Button>
            ))}
          </div>
          <InputGroup className="h-12 min-w-[260px] flex-1 bg-card">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput className="text-base" placeholder="Gõ tên thiết bị, ví dụ 271, 941-3, QFB5" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
          </InputGroup>
        </div>
      </div>
      {q && <p className="text-[14px]">{tong ? `${tong} kết quả khớp "${q}" trong cả hai bảng` : `Không có thiết bị nào khớp "${q}".`}</p>}

      {hien.map((b) => <BangThietBi key={b} b={b} ten={BANG_LD[b].ten} bang={bang} k={k} co={co} onMo={mo} coTieuDe={!!k} />)}

    </div>
  )
}

function BangThietBi({ b, ten, bang, k, co, onMo, coTieuDe }: { b: BangLD; ten: string; bang: DongLD[]; k: string; co: (x: string) => boolean; onMo: (x: string) => void; coTieuDe: boolean }) {
  const [dong, setDong] = useState<Record<string, boolean>>({})
  const rowsB = bang.filter((d) => d.bang === b)
  const khop = locKhop([...new Set(rowsB.map((d) => d.thietBi))], k)
  // Loại lấy theo dữ liệu (người biên soạn sửa được), mặc định xếp theo cách đánh số
  const loaiCua = (tb: string): Loai => rowsB.find((d) => d.thietBi === tb)?.loai ?? "may-cat"
  if (!khop.length) return null
  const duBa = (Object.keys(LOAI) as Loai[]).every((l) => khop.some((t) => loaiCua(t) === l))
  // Chữ loại (Máy cắt, DCL, DTĐ) chỉ hiện khi kết quả tìm có lẫn nhiều loại
  const hienLoai = !!k && new Set(khop.map(loaiCua)).size > 1
  // Cột thao tác của máy cắt lấy theo bảng; cột "Mở" bỏ nếu không máy cắt nào có điều kiện mở, thay bằng ghi chú dưới bảng
  const mcRows = rowsB.filter((d) => loaiCua(d.thietBi) === "may-cat")
  const moTrong = mcRows.filter((d) => d.thaoTac === "Mở").every((d) => d.dieuKien.length === 0)
  const opMC = [...new Set(mcRows.map((d) => d.thaoTac))].filter((o) => !(moTrong && o === "Mở"))
  return (
    <section className="space-y-3">
      {coTieuDe && <h3 className="pt-2 text-[16px] font-semibold">Bảng {ten}</h3>}
      {/* Màn hình rộng: hai cột cho đỡ trống. Đủ ba nhóm thì cột trái Máy cắt + Dao cách ly, cột phải Dao tiếp địa (nhóm dài nhất) */}
      <div className={cn("grid items-start gap-4 xl:grid-cols-2", duBa && "xl:grid-rows-[auto_1fr]")}>
      {(Object.keys(LOAI) as Loai[]).map((l) => {
        const ds = khop.filter((t) => loaiCua(t) === l)
        if (!ds.length) return null
        const thu = !k && dong[l]
        return (
          <Card key={l} className={cn("gap-0 overflow-hidden py-0", duBa && l === "dtd" && "xl:col-start-2 xl:row-span-2 xl:row-start-1")}>
            <button className="hover:bg-muted/60 flex w-full items-center gap-2 px-4 py-3 text-left" onClick={() => setDong((x) => ({ ...x, [l]: !x[l] }))} aria-expanded={!thu}>
              <ChevronDown className={cn("size-4 transition-transform", thu && "-rotate-90")} />
              <span className="text-[16px] font-semibold">{LOAI[l].nhom}</span>
              <span className="text-muted-foreground text-[13px]">({ds.length})</span>
            </button>
            {!thu && (
              <div className="overflow-x-auto border-t">
                <table className="w-full text-[14px]">
                  <thead className="bg-muted/60 text-left text-[13px]">
                    <tr>
                      <th className="w-px py-2 pr-6 pl-4 font-semibold whitespace-nowrap">Thiết bị</th>
                      {l === "may-cat" ? <>{opMC.map((o) => <th key={o} className="w-px py-2 pr-6 pl-0 font-semibold whitespace-nowrap">{o}</th>)}<th /></> : <th className="py-2 pr-4 pl-0 font-semibold">Điều kiện để đóng/ mở</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ds.map((tb) => {
                      const rows = rowsB.filter((d) => d.thietBi === tb)
                      const o = (op: string) => rows.find((d) => d.thaoTac === op)
                      const ghi = rows.map((d) => d.ghiChu).filter(Boolean)
                      return (
                        <tr key={tb} className={cn("border-t align-top", k && chuan(tb) === k && "bg-primary/5")}>
                          <td className="py-2 pr-6 pl-4 whitespace-nowrap">
                            {hienLoai && <span className="text-muted-foreground text-[12px]">{LOAI[l].ngan} </span>}<span className="font-semibold">{tb}</span>
                            {[...new Set(ghi)].map((g) => <span key={g} className="font-semibold"> ({g})</span>)}
                          </td>
                          {l === "may-cat"
                            ? <>{opMC.map((op) => <td key={op} className="w-px py-2 pr-6 pl-0 whitespace-nowrap"><DieuKienO d={o(op)} co={co} onMo={onMo} motHang /></td>)}<td /></>
                            : <td className="py-2 pr-4 pl-0">{rows.map((d) => <DieuKienO key={d.id} d={d} co={co} onMo={onMo} nhan={rows.length > 1 ? d.thaoTac : undefined} />)}</td>}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {!thu && l === "may-cat" && moTrong && <p className="text-muted-foreground border-t px-4 py-2 text-[13px]">Mở máy cắt: không có điều kiện liên động.</p>}
          </Card>
        )
      })}
      </div>
    </section>
  )
}

const TT_MAU: Record<string, string> = { "đóng": "bg-red-100 text-red-800", "mở": "bg-green-100 text-green-800" }
const chip = "bg-muted rounded-full px-2 py-0.5 text-[13px] font-medium"

function MotDieuKien({ dk, co, onMo }: { dk: string; co: (x: string) => boolean; onMo: (x: string) => void }) {
  const t = tach(dk)
  if (!t) return <span>{dk}</span>
  return (
    <>
      {t.nm && <span className="pr-1 text-[13px] font-semibold">{t.nm}:</span>}
      {t.ds.map((x, i) => x === "hoặc" ? <span key={i} className="px-0.5 text-[13px]">hoặc</span>
        : co(x) ? <button key={i} onClick={() => onMo(x)} className={cn(chip, "hover:bg-primary/15 hover:text-primary transition-colors")}>{x}</button>
        : <span key={i} className={chip}>{x}</span>)}
      <span className="text-muted-foreground px-0.5 text-[13px]">phải</span>
      <Badge className={cn("font-medium", TT_MAU[t.tt] ?? "")}>{t.tt}</Badge>
    </>
  )
}

function DieuKienO({ d, co, onMo, nhan, motHang }: { d?: DongLD; co: (x: string) => boolean; onMo: (x: string) => void; nhan?: string; motHang?: boolean }) {
  if (!d || d.dieuKien.length === 0) return <span className="text-muted-foreground">—</span>
  // Điều kiện riêng từng nhà máy ("[Đồng Nai 3] …") mỗi cái một dòng; còn lại nối trên một dòng bằng "và" hoặc "hoặc"
  const theoNM = d.dieuKien.some((x) => x.startsWith("["))
  const dongs = theoNM ? d.dieuKien.map((x) => [x]) : [d.dieuKien]
  return (
    <div className="space-y-1.5">
      {nhan && <p className="text-[12px] font-semibold">{nhan}</p>}
      {dongs.map((ds, n) => (
        <div key={n} className={cn("flex items-center gap-1", motHang ? "flex-nowrap" : "flex-wrap")}>
          {ds.map((dk, i) => dk === "hoặc" ? null : (
            <Fragment key={i}>
              {i > 0 && <span className="px-1 text-[13px] font-semibold">{ds[i - 1] === "hoặc" ? "hoặc" : "và"}</span>}
              <MotDieuKien dk={dk} co={co} onMo={onMo} />
            </Fragment>
          ))}
        </div>
      ))}
    </div>
  )
}
