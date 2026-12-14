// Thẻ "Liên động" trong Biên soạn (cần PIN): thêm, sửa, xóa từng dòng của bảng liên động
import { useState } from "react"
import { Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { CAC_BANG, LOAI, THAO_TAC, loaiTheoTen, useLienDong, type BangLD, type DongLD, type Loai } from "./lienDongData"

type Nhap = { id: number | null; bang: BangLD; thietBi: string; loai: Loai | ""; thaoTac: string; dieuKien: string; ghiChu: string }
const moi = (bang: BangLD): Nhap => ({ id: null, bang, thietBi: "", loai: "", thaoTac: "Đóng/ mở", dieuKien: "", ghiChu: "" })
const tuDong = (d: DongLD): Nhap => ({ id: d.id, bang: d.bang, thietBi: d.thietBi, loai: d.loai, thaoTac: d.thaoTac, dieuKien: d.dieuKien.join("\n"), ghiChu: d.ghiChu ?? "" })

export function LienDongBienSoan() {
  const { data, setData, loi, tai } = useLienDong()
  const [loc, setLoc] = useState<BangLD>("tram-220")
  const [sua, setSua] = useState<Nhap | null>(null)
  const [xoa, setXoa] = useState<DongLD | null>(null)
  const [dang, setDang] = useState(false)
  const [loiLuu, setLoiLuu] = useState<string | null>(null)

  if (loi) return <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription></Alert>
  if (!data) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  const dong = data.dong.filter((d) => d.bang === loc)

  const luu = async () => {
    if (!sua) return
    setDang(true); setLoiLuu(null)
    const body = { bang: sua.bang, thietBi: sua.thietBi, thaoTac: sua.thaoTac, dieuKien: sua.dieuKien.split("\n"), ghiChu: sua.ghiChu, loai: sua.loai || null }
    try {
      const d = sua.id
        ? await api<DongLD>(`/bien-soan/lien-dong/${sua.id}`, { method: "PUT", body })
        : await api<DongLD>("/bien-soan/lien-dong", { body })
      setData({ ...data, dong: sua.id ? data.dong.map((x) => (x.id === d.id ? d : x)) : [...data.dong, d] })
      setLoc(d.bang)
      setSua(null)
      toast.success(`Đã lưu ${d.thietBi} · ${d.thaoTac}`)
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDang(false) }
  }
  const xoaHan = async () => {
    if (!xoa) return
    setDang(true)
    try {
      await api(`/bien-soan/lien-dong/${xoa.id}`, { method: "DELETE" })
      setData({ ...data, dong: data.dong.filter((x) => x.id !== xoa.id) })
      toast.success(`Đã xóa ${xoa.thietBi} · ${xoa.thaoTac}`)
      setXoa(null)
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">Bảng liên động thiết bị</CardTitle>
          <CardDescription>Sửa ở đây thì trang Liên động thiết bị đổi theo ngay.</CardDescription>
        </div>
        <div className="flex gap-2">
          <NativeSelect aria-label="Bảng" value={loc} onChange={(e) => setLoc(e.target.value as BangLD)}>
            {CAC_BANG.map((b) => <NativeSelectOption key={b} value={b}>{data.bang[b].ten} ({data.dong.filter((d) => d.bang === b).length} dòng)</NativeSelectOption>)}
          </NativeSelect>
          <Button variant="outline" onClick={() => { setLoiLuu(null); setSua(moi(loc)) }}><Plus className="size-4" />Thêm dòng</Button>
        </div>
      </CardHeader>
      <CardContent>
        {sua && (
          <div className="bg-muted/40 mb-4 grid gap-3 rounded-md border p-3 sm:grid-cols-2">
            <p className="font-semibold sm:col-span-2">{sua.id ? `Sửa dòng ${sua.thietBi} · ${sua.thaoTac}` : "Thêm dòng mới"}</p>
            <label className="space-y-1"><span className="block text-[13px]">Bảng</span>
              <NativeSelect className="w-full" value={sua.bang} onChange={(e) => setSua({ ...sua, bang: e.target.value as BangLD })}>{CAC_BANG.map((b) => <NativeSelectOption key={b} value={b}>{data.bang[b].ten}</NativeSelectOption>)}</NativeSelect></label>
            <label className="space-y-1"><span className="block text-[13px]">Thiết bị</span><Input value={sua.thietBi} onChange={(e) => setSua({ ...sua, thietBi: e.target.value })} placeholder="Ví dụ 271-14" /></label>
            <label className="space-y-1"><span className="block text-[13px]">Thao tác</span>
              <NativeSelect className="w-full" value={sua.thaoTac} onChange={(e) => setSua({ ...sua, thaoTac: e.target.value })}>{THAO_TAC.map((t) => <NativeSelectOption key={t} value={t}>{t}</NativeSelectOption>)}</NativeSelect></label>
            <label className="space-y-1"><span className="block text-[13px]">Loại thiết bị</span>
              <NativeSelect className="w-full" value={sua.loai} onChange={(e) => setSua({ ...sua, loai: e.target.value as Loai | "" })}>
                <NativeSelectOption value="">Tự xếp theo tên{sua.thietBi.trim() ? ` (${LOAI[loaiTheoTen(sua.thietBi)].nhom})` : ""}</NativeSelectOption>
                {(Object.keys(LOAI) as Loai[]).map((l) => <NativeSelectOption key={l} value={l}>{LOAI[l].nhom}</NativeSelectOption>)}
              </NativeSelect></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Điều kiện liên động: mỗi điều kiện một dòng, ví dụ "271-1, 271-4: đóng" hoặc "QFB7 hoặc QFB8: đóng". Dòng chỉ ghi "hoặc" nghĩa là chỉ cần một trong hai nhóm; "[Đồng Nai 3] …" là điều kiện riêng nhà máy đó. Để trống nếu không có điều kiện.</span>
              <Textarea rows={4} value={sua.dieuKien} onChange={(e) => setSua({ ...sua, dieuKien: e.target.value })} /></label>
            <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Ghi chú</span><Input value={sua.ghiChu} onChange={(e) => setSua({ ...sua, ghiChu: e.target.value })} /></label>
            {loiLuu && <Alert variant="destructive" className="sm:col-span-2"><AlertDescription>{loiLuu}</AlertDescription></Alert>}
            <div className="flex gap-2 sm:col-span-2">
              <Button onClick={() => void luu()} disabled={dang || !sua.thietBi.trim()}>{dang && <Spinner />}Lưu</Button>
              <Button variant="ghost" onClick={() => setSua(null)} disabled={dang}>Hủy</Button>
            </div>
          </div>
        )}
        <Table>
          <TableHeader><TableRow><TableHead className="w-12">STT</TableHead><TableHead>Thiết bị</TableHead><TableHead>Thao tác</TableHead><TableHead>Điều kiện liên động</TableHead><TableHead>Ghi chú</TableHead><TableHead className="w-24" /></TableRow></TableHeader>
          <TableBody>
            {dong.map((d, i) => (
              <TableRow key={d.id} className={cn(sua?.id === d.id && "bg-muted")}>
                <TableCell>{i + 1}</TableCell>
                <TableCell className="font-medium whitespace-nowrap">{d.thietBi} <span className="text-muted-foreground text-[12px] font-normal">{LOAI[d.loai].ngan}</span></TableCell>
                <TableCell className="whitespace-nowrap">{d.thaoTac}</TableCell>
                <TableCell className="whitespace-normal">{d.dieuKien.length ? d.dieuKien.join("; ") : <span className="text-muted-foreground">—</span>}</TableCell>
                <TableCell className="whitespace-normal">{d.ghiChu}</TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <Button variant="ghost" size="icon" className="size-8" aria-label="Sửa" onClick={() => { setLoiLuu(null); setSua(tuDong(d)) }}><Pencil className="size-4" /></Button>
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
            <AlertDialogDescription>{xoa?.thietBi} · {xoa?.thaoTac} ({xoa && data.bang[xoa.bang].ten}). Dòng sẽ bị xóa hẳn khỏi bảng liên động.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang}>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" disabled={dang} onClick={(e) => { e.preventDefault(); void xoaHan() }}>{dang && <Spinner />}Xóa hẳn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
