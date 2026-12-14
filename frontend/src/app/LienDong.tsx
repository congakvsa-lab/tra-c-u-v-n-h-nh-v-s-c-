// GIAO DIỆN MẪU – Liên động thiết bị (M6) và thẻ sửa bảng trong Biên soạn (minh họa). Dữ liệu thử trong lienDongMock.ts.
import { Fragment, useMemo, useState } from "react"
import { ChevronDown, Pencil, Plus, Search, Trash2, X } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { BANG_LD, LIEN_DONG_MAU, type BangLD, type DongLD } from "./lienDongMock"

const THAO_TAC = ["Đóng – từ xa", "Đóng – tại chỗ", "Đóng – từ xa/ tại chỗ", "Mở", "Đóng/ mở"]
const chuan = (s: string) => s.toLowerCase().replace(/\s+/g, "")

/** "271-1, 271-4: đóng" -> { nm, ds: ["271-1","271-4"], tt: "đóng" }; "QFB7 hoặc QFB8: đóng" -> ds có "hoặc";
 *  "[Đồng Nai 3] 483, 483-38: mở" -> nm "Đồng Nai 3"; câu lời (không có ":") -> null */
function tach(dk: string) {
  let nm: string | undefined
  const m = dk.match(/^\[(.+?)\]\s*(.*)$/)
  if (m) { nm = m[1]; dk = m[2] }
  const i = dk.lastIndexOf(":")
  if (i < 0) return null
  const ds = dk.slice(0, i).split(/,|(\s+hoặc\s+)/).map((x) => x?.trim()).filter(Boolean) as string[]
  return { nm, ds, tt: dk.slice(i + 1).trim() }
}

/** Loại thiết bị theo cách đánh số: không có gạch nối là máy cắt; sau gạch nối 1 chữ số là dao cách ly; 2 chữ số là dao tiếp địa */
type Loai = "may-cat" | "dcl" | "dtd"
const LOAI: Record<Loai, { nhom: string; ngan: string }> = {
  "may-cat": { nhom: "Máy cắt", ngan: "Máy cắt" },
  dcl: { nhom: "Dao cách ly", ngan: "DCL" },
  dtd: { nhom: "Dao tiếp địa", ngan: "DTĐ" },
}
const loaiCua = (tb: string): Loai => { const m = tb.match(/-(\d+)$/); return !m ? "may-cat" : m[1].length === 1 ? "dcl" : "dtd" }
const CAC_BANG = Object.keys(BANG_LD) as BangLD[]

function locKhop(ds: string[], k: string) {
  if (!k) return ds
  const dung = ds.filter((t) => chuan(t) === k)
  const dau = ds.filter((t) => chuan(t) !== k && chuan(t).startsWith(k))
  const giua = ds.filter((t) => !chuan(t).startsWith(k) && chuan(t).includes(k))
  return [...dung, ...dau, ...giua]
}

export function LienDong() {
  const [bang, setBang] = useState<DongLD[]>(LIEN_DONG_MAU)
  const [q, setQ] = useState("")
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
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <div>
        <h2 className="text-[20px] leading-tight font-semibold">Liên động thiết bị</h2>
        <p className="text-muted-foreground mt-1 text-[13px]">{BANG_LD[the].nguon}</p>
      </div>
      <div className="flex gap-2" role="tablist">
        {CAC_BANG.map((b) => (
          <Button key={b} role="tab" aria-selected={the === b} variant={sang(b) ? "default" : "outline"} size="sm" onClick={() => { setThe(b); setQ("") }}>
            {BANG_LD[b].ten} ({soTB(b)})
          </Button>
        ))}
      </div>
      {/* Ô tìm dính ở trên khi cuộn */}
      <div className="bg-background sticky top-0 z-10 -mx-1 px-1 py-2">
        <InputGroup className="h-12 bg-card">
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput className="text-base" placeholder="Gõ tên thiết bị, ví dụ 271, 941-3, QFB5" value={q} onChange={(e) => setQ(e.target.value)} />
          {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
        </InputGroup>
      </div>
      {q && <p className="text-[14px]">{tong ? `${tong} kết quả khớp "${q}" trong cả hai bảng` : `Không có thiết bị nào khớp "${q}".`}</p>}

      {hien.map((b) => <BangThietBi key={b} b={b} bang={bang} k={k} co={co} onMo={mo} coTieuDe={!!k} />)}

      <SuaBang bang={bang} setBang={setBang} />
    </div>
  )
}

function BangThietBi({ b, bang, k, co, onMo, coTieuDe }: { b: BangLD; bang: DongLD[]; k: string; co: (x: string) => boolean; onMo: (x: string) => void; coTieuDe: boolean }) {
  const [dong, setDong] = useState<Record<string, boolean>>({})
  const rowsB = bang.filter((d) => d.bang === b)
  const khop = locKhop([...new Set(rowsB.map((d) => d.thietBi))], k)
  if (!khop.length) return null
  // Chữ loại (Máy cắt, DCL, DTĐ) chỉ hiện khi kết quả tìm có lẫn nhiều loại
  const hienLoai = !!k && new Set(khop.map(loaiCua)).size > 1
  // Cột thao tác của máy cắt lấy theo bảng; cột "Mở" bỏ nếu không máy cắt nào có điều kiện mở, thay bằng ghi chú dưới bảng
  const mcRows = rowsB.filter((d) => loaiCua(d.thietBi) === "may-cat")
  const moTrong = mcRows.filter((d) => d.thaoTac === "Mở").every((d) => d.dieuKien.length === 0)
  const opMC = [...new Set(mcRows.map((d) => d.thaoTac))].filter((o) => !(moTrong && o === "Mở"))
  return (
    <section className="space-y-3">
      {coTieuDe && <h3 className="pt-2 text-[16px] font-semibold">Bảng {BANG_LD[b].ten}</h3>}
      {(Object.keys(LOAI) as Loai[]).map((l) => {
        const ds = khop.filter((t) => loaiCua(t) === l)
        if (!ds.length) return null
        const thu = !k && dong[l]
        return (
          <Card key={l} className="gap-0 overflow-hidden py-0">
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
                      <th className="w-px px-4 py-2 font-semibold whitespace-nowrap">Thiết bị</th>
                      {l === "may-cat" ? <>{opMC.map((o) => <th key={o} className="w-px py-2 pr-8 pl-3 font-semibold whitespace-nowrap">{o}</th>)}<th /></> : <th className="px-3 py-2 font-semibold">Điều kiện để đóng/ mở</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {ds.map((tb) => {
                      const rows = rowsB.filter((d) => d.thietBi === tb)
                      const o = (op: string) => rows.find((d) => d.thaoTac === op)
                      const ghi = rows.map((d) => d.ghiChu).filter(Boolean)
                      return (
                        <tr key={tb} className={cn("border-t align-top", k && chuan(tb) === k && "bg-primary/5")}>
                          <td className="py-2 pr-3 pl-4 whitespace-nowrap">
                            {hienLoai && <span className="text-muted-foreground text-[12px]">{LOAI[l].ngan} </span>}<span className="font-semibold">{tb}</span>
                            {ghi.map((g) => <span key={g} className="text-muted-foreground block text-[12px]">{g}</span>)}
                          </td>
                          {l === "may-cat"
                            ? <>{opMC.map((op) => <td key={op} className="w-px py-2 pr-8 pl-3 whitespace-nowrap"><DieuKienO d={o(op)} co={co} onMo={onMo} motHang /></td>)}<td /></>
                            : <td className="px-3 py-2">{rows.map((d) => <DieuKienO key={d.stt} d={d} co={co} onMo={onMo} nhan={rows.length > 1 ? d.thaoTac : undefined} />)}</td>}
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

/** Minh họa thẻ "Liên động" trong Biên soạn (bản thật cần PIN) */
function SuaBang({ bang, setBang }: { bang: DongLD[]; setBang: (f: (b: DongLD[]) => DongLD[]) => void }) {
  const [sua, setSua] = useState<DongLD | null>(null)
  const [xoa, setXoa] = useState<DongLD | null>(null)
  const luu = () => {
    if (!sua) return
    setBang((b) => b.some((d) => d.stt === sua.stt) ? b.map((d) => d.stt === sua.stt ? sua : d) : [...b, sua])
    setSua(null)
  }
  return (
    <Card className="mt-6">
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">Thẻ "Liên động" trong Biên soạn (minh họa)</CardTitle>
          <CardDescription>Bản thật nằm trong trang Biên soạn, cần PIN. Ở bản mẫu đặt tạm tại đây; sửa ở đây thì phần tra cứu bên trên đổi theo ngay.</CardDescription>
        </div>
        <Button variant="outline" onClick={() => setSua({ stt: Math.max(...bang.map((d) => d.stt)) + 1, bang: "tram-220", thietBi: "", thaoTac: "Đóng/ mở", dieuKien: [] })}><Plus className="size-4" />Thêm dòng</Button>
      </CardHeader>
      <CardContent>
        {sua && (
          <div className="bg-muted/40 mb-4 grid gap-3 rounded-md border p-3 sm:grid-cols-2">
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Bảng</span>
              <NativeSelect className="w-full" value={sua.bang} onChange={(e) => setSua({ ...sua, bang: e.target.value as BangLD })}>{CAC_BANG.map((b) => <NativeSelectOption key={b} value={b}>{BANG_LD[b].ten}</NativeSelectOption>)}</NativeSelect></label>
            <label className="space-y-1"><span className="block text-[13px]">Thiết bị</span><Input value={sua.thietBi} onChange={(e) => setSua({ ...sua, thietBi: e.target.value })} /></label>
            <label className="space-y-1"><span className="block text-[13px]">Thao tác</span>
              <NativeSelect className="w-full" value={sua.thaoTac} onChange={(e) => setSua({ ...sua, thaoTac: e.target.value })}>{THAO_TAC.map((t) => <NativeSelectOption key={t} value={t}>{t}</NativeSelectOption>)}</NativeSelect></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Điều kiện liên động (mỗi điều kiện một dòng, ví dụ "271-1, 271-4: đóng" hoặc "QFB7 hoặc QFB8: đóng"; dòng chỉ ghi "hoặc" = chỉ cần một trong hai nhóm; "[Đồng Nai 3] …" = riêng nhà máy đó; để trống nếu không có)</span>
              <Textarea rows={3} value={sua.dieuKien.join("\n")} onChange={(e) => setSua({ ...sua, dieuKien: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} /></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Ghi chú</span><Input value={sua.ghiChu ?? ""} onChange={(e) => setSua({ ...sua, ghiChu: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><Button onClick={luu} disabled={!sua.thietBi.trim()}>Lưu</Button><Button variant="ghost" onClick={() => setSua(null)}>Hủy</Button></div>
          </div>
        )}
        <Table>
          <TableHeader><TableRow><TableHead className="w-12">STT</TableHead><TableHead>Bảng</TableHead><TableHead>Thiết bị</TableHead><TableHead>Thao tác</TableHead><TableHead>Điều kiện liên động</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {bang.map((d) => (
              <TableRow key={d.stt} className={cn(sua?.stt === d.stt && "bg-muted")}>
                <TableCell>{d.stt}</TableCell><TableCell className="whitespace-nowrap">{BANG_LD[d.bang].ten}</TableCell><TableCell className="font-medium">{d.thietBi}</TableCell><TableCell>{d.thaoTac}</TableCell>
                <TableCell className="whitespace-normal">{d.dieuKien.length ? d.dieuKien.join("; ") : "Không"}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Sửa" onClick={() => setSua(d)}><Pencil className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Xóa" onClick={() => setXoa(d)}><Trash2 className="size-4" /></Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
      <AlertDialog open={!!xoa} onOpenChange={(v) => !v && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa dòng này?</AlertDialogTitle>
            <AlertDialogDescription>{xoa?.thietBi} · {xoa?.thaoTac}. Dòng sẽ bị xóa khỏi bảng liên động.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" onClick={() => { const x = xoa; setBang((b) => b.filter((d) => d !== x)); setXoa(null) }}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
