// GIAO DIỆN MẪU – Liên động thiết bị (M6) và thẻ sửa bảng trong Biên soạn (minh họa). Dữ liệu thử trong lienDongMock.ts.
import { useMemo, useState } from "react"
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
import { LIEN_DONG_MAU, NGUON_LD, type DongLD } from "./lienDongMock"

const THAO_TAC = ["Đóng – từ xa", "Đóng – tại chỗ", "Mở", "Đóng/ mở"]
const chuan = (s: string) => s.toLowerCase().replace(/\s+/g, "")

/** "271-1, 271-4: đóng" -> { ds: ["271-1","271-4"], tt: "đóng" }; câu lời (không có ":") -> null */
function tach(dk: string) {
  const i = dk.lastIndexOf(":")
  if (i < 0) return null
  return { ds: dk.slice(0, i).split(",").map((x) => x.trim()).filter(Boolean), tt: dk.slice(i + 1).trim() }
}

/** Loại thiết bị theo cách đánh số: không có gạch nối là máy cắt; sau gạch nối 1 chữ số là dao cách ly; 2 chữ số là dao tiếp địa */
type Loai = "may-cat" | "dcl" | "dtd"
const LOAI: Record<Loai, { nhom: string; ngan: string }> = {
  "may-cat": { nhom: "Máy cắt", ngan: "Máy cắt" },
  dcl: { nhom: "Dao cách ly", ngan: "DCL" },
  dtd: { nhom: "Dao tiếp địa", ngan: "DTĐ" },
}
const loaiCua = (tb: string): Loai => { const m = tb.match(/-(\d+)$/); return !m ? "may-cat" : m[1].length === 1 ? "dcl" : "dtd" }
const OP_MC = ["Đóng – từ xa", "Đóng – tại chỗ", "Mở"]

export function LienDong() {
  const [bang, setBang] = useState<DongLD[]>(LIEN_DONG_MAU)
  const [q, setQ] = useState("")
  const [dong, setDong] = useState<Record<string, boolean>>({})
  const tatCa = useMemo(() => [...new Set(bang.map((d) => d.thietBi))], [bang])
  const k = chuan(q)
  const khop = useMemo(() => {
    if (!k) return tatCa
    const dung = tatCa.filter((t) => chuan(t) === k)
    const dau = tatCa.filter((t) => chuan(t) !== k && chuan(t).startsWith(k))
    const giua = tatCa.filter((t) => !chuan(t).startsWith(k) && chuan(t).includes(k))
    return [...dung, ...dau, ...giua]
  }, [k, tatCa])
  const co = (x: string) => tatCa.includes(x)
  const mo = (tb: string) => { setQ(tb); window.scrollTo({ top: 0, behavior: "smooth" }) }

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-4">
      <InputGroup className="h-12">
        <InputGroupAddon><Search /></InputGroupAddon>
        <InputGroupInput className="text-base" placeholder="Gõ tên thiết bị, ví dụ 271, 271-14" value={q} onChange={(e) => setQ(e.target.value)} />
        {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
      </InputGroup>
      <div>
        <h2 className="text-[20px] leading-tight font-semibold">Liên động thiết bị</h2>
        <p className="text-muted-foreground mt-1 text-[13px]">{NGUON_LD}</p>
      </div>
      {q && <p className="text-[14px]">{khop.length ? `${khop.length} thiết bị khớp "${q}"` : `Không có thiết bị nào khớp "${q}".`}</p>}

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
              <table className="w-full border-t text-[14px]">
                <thead className="bg-muted/60 text-left text-[13px]">
                  <tr>
                    <th className="w-36 px-4 py-2 font-semibold">Thiết bị</th>
                    {l === "may-cat" ? OP_MC.map((o) => <th key={o} className="px-3 py-2 font-semibold">{o}</th>) : <th className="px-3 py-2 font-semibold">Điều kiện để đóng/ mở</th>}
                  </tr>
                </thead>
                <tbody>
                  {ds.map((tb) => {
                    const rows = bang.filter((d) => d.thietBi === tb)
                    const o = (op: string) => rows.find((d) => d.thaoTac === op)
                    return (
                      <tr key={tb} className={cn("border-t align-top", k && chuan(tb) === k && "bg-primary/5")}>
                        <td className="px-4 py-2 whitespace-nowrap"><span className="text-muted-foreground text-[12px]">{LOAI[l].ngan}</span> <span className="font-semibold">{tb}</span></td>
                        {l === "may-cat"
                          ? OP_MC.map((op) => <td key={op} className="px-3 py-2"><DieuKienO d={o(op)} co={co} onMo={mo} /></td>)
                          : <td className="px-3 py-2">{rows.map((d) => <DieuKienO key={d.stt} d={d} co={co} onMo={mo} nhan={rows.length > 1 ? d.thaoTac : undefined} />)}</td>}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </Card>
        )
      })}

      <SuaBang bang={bang} setBang={setBang} />
    </div>
  )
}

const TT_MAU: Record<string, string> = { "đóng": "bg-red-100 text-red-800", "mở": "bg-green-100 text-green-800" }

function DieuKienO({ d, co, onMo, nhan }: { d?: DongLD; co: (x: string) => boolean; onMo: (x: string) => void; nhan?: string }) {
  if (!d || d.dieuKien.length === 0) return <span className="text-muted-foreground">—</span>
  return (
    <div className="space-y-1.5">
      {nhan && <p className="text-[12px] font-semibold">{nhan}</p>}
      {d.dieuKien.map((dk) => {
        const t = tach(dk)
        if (!t) return <p key={dk}>{dk}</p>
        return (
          <div key={dk} className="flex flex-wrap items-center gap-1">
            {t.ds.map((x) => co(x)
              ? <button key={x} onClick={() => onMo(x)} className="bg-muted hover:bg-primary/15 hover:text-primary rounded-full px-2 py-0.5 text-[13px] font-medium transition-colors">{x}</button>
              : <span key={x} className="rounded-full border px-2 py-0.5 text-[13px] font-medium">{x}</span>)}
            <span className="text-muted-foreground px-0.5 text-[13px]">phải</span>
            <Badge className={cn("font-medium", TT_MAU[t.tt] ?? "")}>{t.tt}</Badge>
          </div>
        )
      })}
      {d.ghiChu && <p className="text-[12px]">Ghi chú: {d.ghiChu}</p>}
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
        <Button variant="outline" onClick={() => setSua({ stt: Math.max(...bang.map((d) => d.stt)) + 1, thietBi: "", thaoTac: "Đóng/ mở", dieuKien: [] })}><Plus className="size-4" />Thêm dòng</Button>
      </CardHeader>
      <CardContent>
        {sua && (
          <div className="bg-muted/40 mb-4 grid gap-3 rounded-md border p-3 sm:grid-cols-2">
            <label className="space-y-1"><span className="block text-[13px]">Thiết bị</span><Input value={sua.thietBi} onChange={(e) => setSua({ ...sua, thietBi: e.target.value })} /></label>
            <label className="space-y-1"><span className="block text-[13px]">Thao tác</span>
              <NativeSelect className="w-full" value={sua.thaoTac} onChange={(e) => setSua({ ...sua, thaoTac: e.target.value })}>{THAO_TAC.map((t) => <NativeSelectOption key={t} value={t}>{t}</NativeSelectOption>)}</NativeSelect></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Điều kiện liên động (mỗi điều kiện một dòng, ví dụ "271-1, 271-4: đóng"; để trống nếu không có)</span>
              <Textarea rows={3} value={sua.dieuKien.join("\n")} onChange={(e) => setSua({ ...sua, dieuKien: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })} /></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Ghi chú</span><Input value={sua.ghiChu ?? ""} onChange={(e) => setSua({ ...sua, ghiChu: e.target.value })} /></label>
            <div className="flex gap-2 sm:col-span-2"><Button onClick={luu} disabled={!sua.thietBi.trim()}>Lưu</Button><Button variant="ghost" onClick={() => setSua(null)}>Hủy</Button></div>
          </div>
        )}
        <Table>
          <TableHeader><TableRow><TableHead className="w-12">STT</TableHead><TableHead>Thiết bị</TableHead><TableHead>Thao tác</TableHead><TableHead>Điều kiện liên động</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {bang.map((d) => (
              <TableRow key={d.stt} className={cn(sua?.stt === d.stt && "bg-muted")}>
                <TableCell>{d.stt}</TableCell><TableCell className="font-medium">{d.thietBi}</TableCell><TableCell>{d.thaoTac}</TableCell>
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
