// F142 (GĐ29). Biên soạn → Sát hạch → Lý thuyết: nhập file Excel ngân hàng câu hỏi (đọc thẳng, không dùng AI), cài đặt bộ đề, kết quả thi
import { useCallback, useEffect, useRef, useState } from "react"
import { Download, Eye, FileSpreadsheet, TriangleAlert } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { api, getPhien } from "./api"
import { handleErr } from "./bienSoan"
import { TongHopSatHach } from "./SatHachBienSoan"
import { KetQuaView, type BoDe, type KetQuaThi } from "./ThiLyThuyet"

type XemTruoc = { tong: number; theoChuyenMon: Record<string, number>; theoDoKho: Record<string, number>; ghiChu: string[] }
const ngayGio = (s: string | null) => (s ? new Date(s).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "")

/** Biên soạn → Sát hạch: hai thẻ Thực hành (tổng hợp diễn tập như cũ) và Lý thuyết */
export function SatHachBS() {
  return (
    <Tabs defaultValue="thuc-hanh" className="gap-3">
      <TabsList>
        <TabsTrigger value="thuc-hanh">Thực hành</TabsTrigger>
        <TabsTrigger value="ly-thuyet">Lý thuyết</TabsTrigger>
      </TabsList>
      <TabsContent value="thuc-hanh"><TongHopSatHach /></TabsContent>
      <TabsContent value="ly-thuyet"><LyThuyetBienSoan /></TabsContent>
    </Tabs>
  )
}

function LyThuyetBienSoan() {
  const [ds, setDs] = useState<BoDe[] | null>(null)
  const [luot, setLuot] = useState(0)
  const tai = useCallback(async () => {
    try { setDs(await api<BoDe[]>("/bien-soan/trac-nghiem")) } catch (e) { handleErr(e) }
  }, [])
  useEffect(() => { void tai() }, [tai])
  if (!ds) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-2">
        {ds.map((b) => <TheBoDe key={b.ma} b={b} onDoi={() => { void tai(); setLuot((x) => x + 1) }} />)}
      </div>
      <KetQuaLyThuyet ds={ds} lamMoi={luot} />
    </div>
  )
}

function TheBoDe({ b, onDoi }: { b: BoDe; onDoi: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [xem, setXem] = useState<XemTruoc | null>(null)
  const [dang, setDang] = useState(false)
  const [cd, setCd] = useState({ soCau: String(b.soCau), phut: String(b.phut), mucDat: String(b.mucDat), kyHieu: b.kyHieu })
  useEffect(() => { setCd({ soCau: String(b.soCau), phut: String(b.phut), mucDat: String(b.mucDat), kyHieu: b.kyHieu }) }, [b])

  const chonFile = async (f?: File) => {
    if (!f) return
    if (/\.xls$/i.test(f.name)) { toast.error("File .xls là dạng Excel cũ. Hãy mở bằng Excel và lưu lại dạng .xlsx"); return }
    setDang(true)
    try {
      const fd = new FormData(); fd.append("file", f)
      setXem(await api<XemTruoc>(`/bien-soan/trac-nghiem/${b.ma}/xem-truoc`, { form: fd }))
      setFile(f)
    } catch (e) { handleErr(e) } finally { setDang(false) }
  }
  const luu = async () => {
    if (!file) return
    setDang(true)
    try {
      const fd = new FormData(); fd.append("file", file)
      const r = await api<BoDe>(`/bien-soan/trac-nghiem/${b.ma}/luu`, { form: fd })
      toast.success(`Đã lưu bộ đề ${b.ten}: ${r.tongCau} câu`)
      setXem(null); setFile(null); onDoi()
    } catch (e) { handleErr(e) } finally { setDang(false) }
  }
  const luuCaiDat = async () => {
    const so = { soCau: Number(cd.soCau), phut: Number(cd.phut), mucDat: Number(cd.mucDat) }
    if (!Number.isInteger(so.soCau) || so.soCau < 1 || !Number.isInteger(so.phut) || so.phut < 1 || !Number.isInteger(so.mucDat) || so.mucDat < 1 || so.mucDat > 100) {
      toast.error("Số câu, thời gian là số nguyên từ 1; mức đạt từ 1 đến 100 %"); return
    }
    try {
      await api(`/bien-soan/trac-nghiem/${b.ma}/cai-dat`, { method: "PUT", body: { ...so, kyHieu: cd.kyHieu } })
      toast.success(`Đã lưu cài đặt bộ đề ${b.ten}`); onDoi()
    } catch (e) { handleErr(e) }
  }
  const taiFile = async () => {
    try {
      const r = await fetch(`/api/bien-soan/trac-nghiem/${b.ma}/file`, { headers: { "X-Phien": getPhien() ?? "" } })
      if (!r.ok) throw new Error("Không tải được file")
      const url = URL.createObjectURL(await r.blob())
      const a = document.createElement("a"); a.href = url; a.download = b.tenFile ?? "ngan-hang.xlsx"; a.click()
      URL.revokeObjectURL(url)
    } catch (e) { handleErr(e) }
  }
  const doi = cd.soCau !== String(b.soCau) || cd.phut !== String(b.phut) || cd.mucDat !== String(b.mucDat) || cd.kyHieu !== b.kyHieu

  return (
    <Card>
      <CardHeader>
        <CardTitle className="t-the">Bộ đề {b.ten}</CardTitle>
        <CardDescription>
          {b.tongCau ? <><b className="text-foreground">{b.tongCau} câu</b> · {b.tenFile} · nhập {ngayGio(b.lucNhap)}</> : "Chưa có câu hỏi. Bấm Nhập file Excel."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button disabled={dang} onClick={() => fileRef.current?.click()}>{dang ? <Spinner className="size-4" /> : <FileSpreadsheet className="size-4" />}Nhập file Excel</Button>
          <Button variant="outline" disabled={!b.tenFile} onClick={() => void taiFile()}><Download className="size-4" />Tải file đã nhập</Button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" className="hidden"
            onChange={(e) => { void chonFile(e.target.files?.[0]); e.target.value = "" }} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Field><FieldLabel htmlFor={`so-${b.ma}`}>Số câu mỗi đề</FieldLabel><Input id={`so-${b.ma}`} inputMode="numeric" value={cd.soCau} onChange={(e) => setCd({ ...cd, soCau: e.target.value })} /></Field>
          <Field><FieldLabel htmlFor={`ph-${b.ma}`}>Thời gian (phút)</FieldLabel><Input id={`ph-${b.ma}`} inputMode="numeric" value={cd.phut} onChange={(e) => setCd({ ...cd, phut: e.target.value })} /></Field>
          <Field><FieldLabel htmlFor={`md-${b.ma}`}>Mức đạt (%)</FieldLabel><Input id={`md-${b.ma}`} inputMode="numeric" value={cd.mucDat} onChange={(e) => setCd({ ...cd, mucDat: e.target.value })} /></Field>
          <Field><FieldLabel htmlFor={`kh-${b.ma}`}>Ký hiệu phương án</FieldLabel>
            <NativeSelect id={`kh-${b.ma}`} value={cd.kyHieu} onChange={(e) => setCd({ ...cd, kyHieu: e.target.value })} className="w-full">
              <NativeSelectOption value="ABC">A B C D</NativeSelectOption>
              <NativeSelectOption value="123">1 2 3 4</NativeSelectOption>
            </NativeSelect>
          </Field>
        </div>
        <Button variant="outline" size="sm" disabled={!doi} onClick={() => void luuCaiDat()}>Lưu cài đặt</Button>
      </CardContent>

      <Dialog open={!!xem} onOpenChange={(o) => { if (!o && !dang) { setXem(null); setFile(null) } }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Xem trước: bộ đề {b.ten}</DialogTitle>
            <DialogDescription>{file?.name}. Bấm Lưu để thay toàn bộ {b.tongCau ? `${b.tongCau} câu hiện có` : "bộ đề"} bằng nội dung file này. Chưa bấm thì không đổi gì.</DialogDescription>
          </DialogHeader>
          {xem && <div className="space-y-4 text-[14px]">
            <p className="text-[15px]">Sẽ lưu <b className="text-[18px]">{xem.tong}</b> câu</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <BangDem ten="Theo chuyên môn" dem={xem.theoChuyenMon} />
              <BangDem ten="Theo độ khó" dem={xem.theoDoKho} />
            </div>
            {xem.ghiChu.length > 0 && (
              <Alert className="border-amber-300 bg-amber-50 text-amber-900">
                <TriangleAlert className="size-4" />
                <AlertTitle>Ghi chú ({xem.ghiChu.length})</AlertTitle>
                <AlertDescription className="text-amber-900"><ul className="list-disc space-y-1 pl-4">{xem.ghiChu.map((g, i) => <li key={i}>{g}</li>)}</ul></AlertDescription>
              </Alert>
            )}
          </div>}
          <DialogFooter>
            <Button variant="outline" disabled={dang} onClick={() => { setXem(null); setFile(null) }}>Hủy</Button>
            <Button disabled={dang} onClick={() => void luu()}>{dang && <Spinner className="size-4" />}Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function BangDem({ ten, dem }: { ten: string; dem: Record<string, number> }) {
  return (
    <div className="rounded-lg border">
      <p className="t-muc border-b px-3 py-2">{ten}</p>
      {Object.entries(dem).map(([k, v]) => (
        <div key={k} className="flex justify-between px-3 py-1.5 tabular-nums"><span>{k}</span><b>{v}</b></div>
      ))}
    </div>
  )
}

function KetQuaLyThuyet({ ds, lamMoi }: { ds: BoDe[]; lamMoi: number }) {
  const [loc, setLoc] = useState("")
  const [rows, setRows] = useState<KetQuaThi[] | null>(null)
  const [xem, setXem] = useState<KetQuaThi | null>(null)
  useEffect(() => {
    let bo = false
    setRows(null)
    api<KetQuaThi[]>(`/bien-soan/trac-nghiem/bai-thi${loc ? `?boDe=${loc}` : ""}`).then((r) => { if (!bo) setRows(r) }).catch(handleErr)
    return () => { bo = true }
  }, [loc, lamMoi])
  const mo = async (id: number) => {
    try { setXem(await api<KetQuaThi>(`/bien-soan/trac-nghiem/bai-thi/${id}`)) } catch (e) { handleErr(e) }
  }
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center gap-3">
        <CardTitle className="t-the">Kết quả thi lý thuyết</CardTitle>
        <NativeSelect aria-label="Lọc bộ đề" value={loc} onChange={(e) => setLoc(e.target.value)} className="ml-auto min-w-44">
          <NativeSelectOption value="">Cả hai bộ đề</NativeSelectOption>
          {ds.map((b) => <NativeSelectOption key={b.ma} value={b.ma}>Bộ đề {b.ten}</NativeSelectOption>)}
        </NativeSelect>
      </CardHeader>
      <CardContent>
        {!rows ? <div className="flex justify-center p-4"><Spinner className="size-5" /></div>
          : !rows.length ? <p className="t-phu">Chưa có lượt thi nào.</p>
          : <div className="overflow-x-auto"><Table>
            <TableHeader><TableRow>
              <TableHead>Người thi</TableHead><TableHead>Bộ đề</TableHead><TableHead>Ngày giờ nộp</TableHead>
              <TableHead className="text-right">Đúng</TableHead><TableHead className="text-right">Tỷ lệ</TableHead><TableHead>Kết quả</TableHead><TableHead />
            </TableRow></TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{r.hoTen}{r.chucDanh ? <span className="text-muted-foreground"> – {r.chucDanh}</span> : null}</TableCell>
                  <TableCell>{r.tenBoDe}</TableCell>
                  <TableCell className="tabular-nums">{ngayGio(r.nop)}{r.hetGio && <span className="t-ghichu ml-1">(hết giờ)</span>}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.dung}/{r.soCau}</TableCell>
                  <TableCell className="text-right tabular-nums">{r.phanTram.toLocaleString("vi-VN")} %</TableCell>
                  <TableCell>{r.dat ? <Badge className="bg-green-100 text-green-700">Đạt</Badge> : <Badge className="bg-red-100 text-red-700">Không đạt</Badge>}</TableCell>
                  <TableCell><Button size="sm" variant="ghost" onClick={() => void mo(r.id)}><Eye className="size-4" />Xem</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table></div>}
      </CardContent>
      <Dialog open={!!xem} onOpenChange={(o) => { if (!o) setXem(null) }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{xem?.hoTen}{xem?.chucDanh ? ` – ${xem.chucDanh}` : ""}</DialogTitle>
            <DialogDescription>Bắt đầu {ngayGio(xem?.batDau ?? null)}, nộp {ngayGio(xem?.nop ?? null)}</DialogDescription>
          </DialogHeader>
          {xem && <KetQuaView kq={xem} tatCa />}
        </DialogContent>
      </Dialog>
    </Card>
  )
}
