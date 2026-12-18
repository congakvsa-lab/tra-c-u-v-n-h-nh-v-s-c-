// Thẻ "Tín hiệu" trong Biên soạn (cần PIN): chọn nhà máy và loại tín hiệu; thêm, sửa, xóa từng dòng; nạp cả bảng từ file PDF
import { useEffect, useRef, useState } from "react"
import { FileUp, Pencil, Plus, Trash2 } from "lucide-react"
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
import { LOAI_TH, NHA_MAY } from "./TinHieu"

type Dong = { id: number; nhaMay: string; loai: string; tt: number; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma: string }
type Bang = { nhaMay: string; loai: string; nguon: string | null; dong: Dong[] }
type Nhap = { id: number | null; tt: string; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma: string }

const tuDong = (d: Dong): Nhap => ({ id: d.id, tt: String(d.tt), tinHieu: d.tinHieu, trangThai: d.trangThai, chuThich: d.chuThich, viTri: d.viTri, ma: d.ma })

export function TinHieuBienSoan() {
  const [nm, setNm] = useState("dn3")
  const [loai, setLoai] = useState("ready")
  const [bang, setBang] = useState<Bang | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [lan, setLan] = useState(0)
  const [sua, setSua] = useState<Nhap | null>(null)
  const [xoa, setXoa] = useState<Dong | null>(null)
  const [nap, setNap] = useState<File | null>(null)
  const [nguon, setNguon] = useState("")
  const [dang, setDang] = useState(false)
  const [loiLuu, setLoiLuu] = useState<string | null>(null)
  const chonFile = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let song = true
    setBang(null); setLoi(null); setSua(null)
    api<Bang>(`/tin-hieu?nhaMay=${nm}&loai=${loai}`).then((b) => { if (song) { setBang(b); setNguon(b.nguon ?? "") } }, (e: Error) => { if (song) setLoi(e.message) })
    return () => { song = false }
  }, [nm, loai, lan])

  const tenBang = `${LOAI_TH.find((x) => x.id === loai)?.ten} – ${NHA_MAY.find((x) => x.id === nm)?.ten}`
  const ttMoi = () => String((bang?.dong.reduce((m, d) => Math.max(m, d.tt), 0) ?? 0) + 1)

  const luu = async () => {
    if (!sua || !bang) return
    setDang(true); setLoiLuu(null)
    const body = { nhaMay: nm, loai, tt: Number(sua.tt), tinHieu: sua.tinHieu, trangThai: sua.trangThai, chuThich: sua.chuThich, viTri: sua.viTri, ma: sua.ma }
    try {
      const d = sua.id
        ? await api<Dong>(`/bien-soan/tin-hieu/${sua.id}`, { method: "PUT", body })
        : await api<Dong>("/bien-soan/tin-hieu", { body })
      const ds = sua.id ? bang.dong.map((x) => (x.id === d.id ? d : x)) : [...bang.dong, d]
      setBang({ ...bang, dong: ds.sort((a, b) => a.tt - b.tt || a.id - b.id) })
      setSua(null)
      toast.success(`Đã lưu tín hiệu TT ${d.tt}`)
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDang(false) }
  }
  const xoaHan = async () => {
    if (!xoa || !bang) return
    setDang(true)
    try {
      await api(`/bien-soan/tin-hieu/${xoa.id}`, { method: "DELETE" })
      setBang({ ...bang, dong: bang.dong.filter((x) => x.id !== xoa.id) })
      toast.success(`Đã xóa tín hiệu TT ${xoa.tt}`)
      setXoa(null)
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }
  const luuNguon = async () => {
    try {
      await api("/bien-soan/tin-hieu-nguon", { method: "PUT", body: { nhaMay: nm, loai, nguon } })
      if (bang) setBang({ ...bang, nguon: nguon.trim() || null })
      toast.success("Đã lưu tên tài liệu")
    } catch (e) { toast.error((e as Error).message) }
  }
  const napHan = async () => {
    if (!nap) return
    setDang(true)
    const form = new FormData()
    form.append("nhaMay", nm); form.append("loai", loai); form.append("file", nap)
    try {
      const r = await api<{ soDong: number }>("/bien-soan/tin-hieu-nap", { form })
      toast.success(`Đã nạp ${r.soDong} tín hiệu từ ${nap.name}`)
      setNap(null)
      setLan((x) => x + 1)
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">Bảng tín hiệu tổ máy</CardTitle>
          <CardDescription>Sửa ở đây thì trang TÀI LIỆU → Tín hiệu tổ máy đổi theo ngay.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <NativeSelect aria-label="Nhà máy" value={nm} onChange={(e) => setNm(e.target.value)}>
            {NHA_MAY.map((x) => <NativeSelectOption key={x.id} value={x.id}>{x.ten}</NativeSelectOption>)}
          </NativeSelect>
          <NativeSelect aria-label="Loại tín hiệu" value={loai} onChange={(e) => setLoai(e.target.value)}>
            {LOAI_TH.map((x) => <NativeSelectOption key={x.id} value={x.id}>{x.ten}</NativeSelectOption>)}
          </NativeSelect>
          <Button variant="outline" disabled={!bang} onClick={() => { setLoiLuu(null); setSua({ id: null, tt: ttMoi(), tinHieu: "", trangThai: "Not", chuThich: "", viTri: "", ma: "" }) }}><Plus className="size-4" />Thêm dòng</Button>
          <Button variant="outline" disabled={!bang} onClick={() => chonFile.current?.click()}><FileUp className="size-4" />Nạp từ file PDF</Button>
          <input ref={chonFile} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) setNap(f) }} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loi && <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => setLan((x) => x + 1)}>Thử lại</Button></AlertDescription></Alert>}
        {!bang && !loi && <div className="flex justify-center p-6"><Spinner className="size-6" /></div>}
        {bang && (
          <>
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[280px] flex-1 space-y-1"><span className="block text-[13px]">Tài liệu nguồn (hiện dưới tiêu đề trang tra cứu)</span>
                <Input value={nguon} onChange={(e) => setNguon(e.target.value)} placeholder="Ví dụ Nhà máy Đồng Nai 3. Ready.pdf" /></label>
              <Button variant="outline" onClick={() => void luuNguon()} disabled={nguon.trim() === (bang.nguon ?? "")}>Lưu tên tài liệu</Button>
            </div>

            {sua && (
              <div className="bg-muted/40 grid gap-3 rounded-md border p-3 sm:grid-cols-[100px_1fr_140px]">
                <p className="font-semibold sm:col-span-3">{sua.id ? `Sửa tín hiệu TT ${sua.tt}` : "Thêm tín hiệu mới"} · {tenBang}</p>
                <label className="space-y-1"><span className="block text-[13px]">TT</span><Input inputMode="numeric" value={sua.tt} onChange={(e) => setSua({ ...sua, tt: e.target.value.replace(/\D/g, "") })} /></label>
                <label className="space-y-1"><span className="block text-[13px]">Tín hiệu đáp ứng</span><Input value={sua.tinHieu} onChange={(e) => setSua({ ...sua, tinHieu: e.target.value })} placeholder="Ví dụ GCB open" /></label>
                <label className="space-y-1"><span className="block text-[13px]">Trạng thái</span><Input value={sua.trangThai} onChange={(e) => setSua({ ...sua, trangThai: e.target.value })} placeholder="Ví dụ Not" /></label>
                <label className="space-y-1 sm:col-span-3"><span className="block text-[13px]">Chú thích</span><Input value={sua.chuThich} onChange={(e) => setSua({ ...sua, chuThich: e.target.value })} /></label>
                <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Vị trí làm: dòng đầu là tủ và terminal, mỗi chi tiết một dòng (ví dụ "TỦ LCU1(2)-2 teminal TB-C9" rồi xuống dòng "tách chân 2")</span>
                  <Textarea rows={3} value={sua.viTri} onChange={(e) => setSua({ ...sua, viTri: e.target.value })} /></label>
                <label className="space-y-1"><span className="block text-[13px]">Mã</span><Input value={sua.ma} onChange={(e) => setSua({ ...sua, ma: e.target.value })} placeholder="Ví dụ X051" /></label>
                {loiLuu && <Alert variant="destructive" className="sm:col-span-3"><AlertDescription>{loiLuu}</AlertDescription></Alert>}
                <div className="flex gap-2 sm:col-span-3">
                  <Button onClick={() => void luu()} disabled={dang || !sua.tinHieu.trim() || !sua.tt}>{dang && <Spinner />}Lưu</Button>
                  <Button variant="ghost" onClick={() => setSua(null)} disabled={dang}>Hủy</Button>
                </div>
              </div>
            )}

            <p className="text-[15px] font-semibold">{tenBang} <span className="text-muted-foreground font-normal">· {bang.dong.length} tín hiệu</span></p>
            {bang.dong.length === 0
              ? <p className="text-muted-foreground py-6 text-center">Bảng này chưa có tín hiệu. Bấm "Nạp từ file PDF" hoặc "Thêm dòng".</p>
              : (
                <Table className="table-fixed">
                  <TableHeader><TableRow><TableHead className="w-10 text-right">TT</TableHead><TableHead className="w-[22%]">Tín hiệu đáp ứng</TableHead><TableHead className="w-[76px]">Trạng thái</TableHead><TableHead className="w-[22%]">Chú thích</TableHead><TableHead>Vị trí làm</TableHead><TableHead className="w-20">Mã</TableHead><TableHead className="w-[88px]" /></TableRow></TableHeader>
                  <TableBody>
                    {bang.dong.map((d) => (
                      <TableRow key={d.id} className={cn("[&>td]:align-top", sua?.id === d.id && "bg-muted")}>
                        <TableCell className="text-muted-foreground text-right">{d.tt}</TableCell>
                        <TableCell className="font-medium whitespace-normal break-words">{d.tinHieu}</TableCell>
                        <TableCell>{d.trangThai}</TableCell>
                        <TableCell className="whitespace-normal break-words">{d.chuThich}</TableCell>
                        <TableCell className="whitespace-pre-line break-words">{d.viTri}</TableCell>
                        <TableCell className="font-mono text-[12.5px]">{d.ma}</TableCell>
                        <TableCell className="py-1 text-right whitespace-nowrap">
                          <Button variant="ghost" size="icon" className="size-8" aria-label="Sửa" onClick={() => { setLoiLuu(null); setSua(tuDong(d)) }}><Pencil className="size-4" /></Button>
                          <Button variant="ghost" size="icon" className="size-8" aria-label="Xóa" onClick={() => setXoa(d)}><Trash2 className="size-4" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
          </>
        )}
      </CardContent>

      <AlertDialog open={!!xoa} onOpenChange={(v) => !v && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa tín hiệu này?</AlertDialogTitle>
            <AlertDialogDescription>TT {xoa?.tt} · {xoa?.tinHieu} ({tenBang}). Dòng sẽ bị xóa hẳn khỏi bảng.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang}>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" disabled={dang} onClick={(e) => { e.preventDefault(); void xoaHan() }}>{dang && <Spinner />}Xóa hẳn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!nap} onOpenChange={(v) => !v && !dang && setNap(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Nạp bảng từ {nap?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ứng dụng đọc bảng trong file (cần hàng tiêu đề có cột TT và Tín hiệu đáp ứng) và <b>thay toàn bộ</b> bảng {tenBang}
              {bang && bang.dong.length > 0 ? ` (hiện có ${bang.dong.length} tín hiệu, các dòng đã sửa tay sẽ mất)` : ""}. Các bảng khác không đổi.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang}>Không nạp</AlertDialogCancel>
            <AlertDialogAction disabled={dang} onClick={(e) => { e.preventDefault(); void napHan() }}>{dang && <Spinner />}Nạp và thay bảng</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
