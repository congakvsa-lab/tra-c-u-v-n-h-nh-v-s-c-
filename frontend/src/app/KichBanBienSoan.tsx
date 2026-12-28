// Thẻ "Kịch bản" trong Biên soạn (cần PIN): kho kịch bản mô phỏng (thêm, sửa, nhân bản, ẩn, xóa, xem thử,
// xuất và nhập file .json) và cài đặt chấm điểm.
import { useCallback, useEffect, useRef, useState } from "react"
import { Copy, Download, Eye, EyeOff, FileDown, FileText, MoreHorizontal, Pencil, Play, Plus, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "./api"
import { NHOM_KB, type CaiDat, type KichBan } from "./moPhongLogic"
import { SoanKichBan, kichBanTrong, sangKichBan, tuKichBan, type ChuY, type Nhap } from "./SoanKichBan"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: string; nguon: string; an: boolean; soTruongHop: number }
const O: { k: keyof CaiDat; t: string }[] = [
  { k: "nguyenNhan", t: "Nguyên nhân" }, { k: "hanhDong", t: "Hành động" },
  { k: "dat", t: "Mức đạt" }, { k: "truKhongThuoc", t: "Trừ mỗi hành động không thuộc nguyên nhân" }, { k: "truSaiTB", t: "Trừ mỗi thao tác sơ đồ sai" },
]
/** Mở màn hình Mô phỏng với kịch bản này (kể cả kịch bản đang ẩn) */
export const KHOA_XEM_THU = "mo-phong-xem-thu"
const xemThu = (ma: string) => { sessionStorage.setItem(KHOA_XEM_THU, ma); location.hash = "mo-phong" }

type Soan = { ma: string | null; tieuDe: string; dau: Nhap; chuY?: ChuY; tuWord?: boolean }
type TuPdf = { kichBan: KichBan; chuY: ChuY; ghiChuKhac: string[]; loi: string[] }

export function KichBanBienSoan() {
  const [kho, setKho] = useState<MucKB[] | null>(null)
  const [cd, setCd] = useState<Record<keyof CaiDat, string> | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [loiLuu, setLoiLuu] = useState<string | null>(null)
  const [dang, setDang] = useState(false)
  const [chon, setChon] = useState<Set<string>>(new Set())
  const [soan, setSoan] = useState<Soan | null>(null)
  const [loiSoan, setLoiSoan] = useState<string[]>([])
  const [dangSoan, setDangSoan] = useState(false)
  const [xoa, setXoa] = useState<MucKB | null>(null)
  const [hoiNhap, setHoiNhap] = useState<{ duLieu: unknown; trung: string[] } | null>(null)
  const [loiNhap, setLoiNhap] = useState<string[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const [docPdf, setDocPdf] = useState<string | null>(null)
  const pdfRef = useRef<HTMLInputElement>(null)

  const tai = useCallback(async () => {
    setLoi(null)
    try {
      const [ds, c] = await Promise.all([api<{ kichBan: MucKB[] }>("/bien-soan/kich-ban"), api<CaiDat>("/mo-phong/cai-dat")])
      setKho(ds.kichBan)
      setCd((x) => x ?? (Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)])) as Record<keyof CaiDat, string>))
    } catch (e) { setLoi((e as Error).message) }
  }, [])
  useEffect(() => { void tai() }, [tai])

  if (loi) return <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription></Alert>
  if (!kho || !cd) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>

  const loiThanhDs = (e: unknown) => (e as Error).message.split("\n").filter(Boolean)

  const moSua = async (m: MucKB) => {
    try {
      const kb = await api<KichBan>(`/mo-phong/kich-ban/${encodeURIComponent(m.id)}`)
      setLoiSoan([]); setSoan({ ma: m.id, tieuDe: `Sửa kịch bản: ${m.ten}`, dau: tuKichBan(kb) })
      window.scrollTo({ top: 0 })
    } catch (e) { toast.error((e as Error).message) }
  }
  const luuSoan = async (n: Nhap) => {
    if (!soan) return
    const { kb, loi: loiChu } = sangKichBan(n)
    if (loiChu.length) { setLoiSoan(loiChu); window.scrollTo({ top: 0 }); return }
    setDangSoan(true); setLoiSoan([])
    try {
      const r = soan.ma
        ? await api<KichBan & { canhBao?: string[] }>(`/bien-soan/kich-ban/${encodeURIComponent(soan.ma)}`, { method: "PUT", body: { kichBan: kb } })
        : await api<KichBan & { canhBao?: string[] }>("/bien-soan/kich-ban", { body: { kichBan: kb } })
      toast.success(`Đã lưu kịch bản «${r.ten}»`)
      if (r.canhBao?.length) toast.warning(`Cần xem lại: ${r.canhBao.join("; ")}`, { duration: 12000 })
      setSoan(null); await tai()
    } catch (e) { setLoiSoan(loiThanhDs(e)); window.scrollTo({ top: 0 }) } finally { setDangSoan(false) }
  }
  const phanBiet = async (n: Nhap): Promise<string[] | null> => {
    const { kb, loi: loiChu } = sangKichBan(n)
    if (loiChu.length) { setLoiSoan(loiChu); window.scrollTo({ top: 0 }); return null }
    try {
      setLoiSoan([])
      return (await api<{ canhBao: string[] }>("/bien-soan/kich-ban-phan-biet", { body: { kichBan: kb } })).canhBao
    } catch (e) { setLoiSoan(loiThanhDs(e)); window.scrollTo({ top: 0 }); return null }
  }
  const nhanBan = async (m: MucKB) => {
    try {
      const kb = await api<KichBan>(`/bien-soan/kich-ban/${encodeURIComponent(m.id)}/nhan-ban`, { method: "POST" })
      toast.success(`Đã tạo «${kb.ten}». Sửa lại cho kịch bản mới.`)
      await tai()
      setLoiSoan([]); setSoan({ ma: kb.id, tieuDe: `Sửa kịch bản: ${kb.ten}`, dau: tuKichBan(kb) })
      window.scrollTo({ top: 0 })
    } catch (e) { toast.error((e as Error).message) }
  }
  const doiAn = async (m: MucKB) => {
    try {
      await api(`/bien-soan/kich-ban/${encodeURIComponent(m.id)}/an`, { method: "PUT", body: { an: !m.an } })
      toast.success(m.an ? `Đã hiện lại «${m.ten}»` : `Đã ẩn «${m.ten}» khỏi Mô phỏng`)
      await tai()
    } catch (e) { toast.error((e as Error).message) }
  }
  const xoaKB = async () => {
    if (!xoa) return
    try {
      await api(`/bien-soan/kich-ban/${encodeURIComponent(xoa.id)}`, { method: "DELETE" })
      toast.success(`Đã xóa «${xoa.ten}»`)
      setChon((s) => { const n = new Set(s); n.delete(xoa.id); return n })
      setXoa(null); await tai()
    } catch (e) { toast.error((e as Error).message) }
  }
  const xuat = async () => {
    const ma = chon.size ? [...chon] : kho.map((k) => k.id)
    if (!ma.length) return
    try {
      const file = await api<unknown>("/bien-soan/kich-ban/xuat", { body: { ma } })
      const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: "application/json" }))
      const a = document.createElement("a")
      const d = new Date()
      a.href = url
      a.download = `kich-ban-mo-phong-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.json`
      a.click(); URL.revokeObjectURL(url)
      toast.success(`Đã xuất ${ma.length} kịch bản`)
    } catch (e) { toast.error((e as Error).message) }
  }
  const nhap = async (duLieu: unknown, trung?: "ghi-de" | "ban-moi" | "bo-qua") => {
    setLoiNhap([])
    try {
      const r = await api<{ canHoi: boolean; trung?: string[]; them?: number; ghiDe?: number; boQua?: number }>("/bien-soan/kich-ban/nhap", { body: { duLieu, trung: trung ?? null } })
      if (r.canHoi) { setHoiNhap({ duLieu, trung: r.trung ?? [] }); return }
      setHoiNhap(null)
      toast.success(`Đã nhập: thêm ${r.them}, ghi đè ${r.ghiDe}, bỏ qua ${r.boQua}`)
      await tai()
    } catch (e) { setHoiNhap(null); setLoiNhap(loiThanhDs(e)) }
  }
  /** F25: AI đọc biên bản PDF, mở biểu mẫu đã điền sẵn; chưa lưu gì */
  const nhapPdf = async (f: File) => {
    setLoiNhap([]); setDocPdf(f.name)
    try {
      const form = new FormData()
      form.append("file", f)
      const r = await api<TuPdf>("/bien-soan/kich-ban/tu-pdf", { form })
      const chuY: ChuY = { ...r.chuY }
      r.ghiChuKhac.forEach((g, i) => { chuY[`khac:${i}`] = g })
      setLoiSoan(r.loi)
      setSoan({ ma: null, tieuDe: `Kịch bản mới từ ${f.name}`, dau: tuKichBan({ ...r.kichBan, id: "" }), chuY })
      window.scrollTo({ top: 0 })
    } catch (e) { setLoiNhap(loiThanhDs(e)) } finally { setDocPdf(null) }
  }
  /** F135: đọc file Word mẫu soạn kịch bản (không dùng AI), mở biểu mẫu đã điền sẵn; chưa lưu gì */
  const nhapWord = async (f: File) => {
    setLoiNhap([])
    try {
      const form = new FormData()
      form.append("file", f)
      const r = await api<TuPdf>("/bien-soan/kich-ban/tu-word", { form })
      const chuY: ChuY = {}
      r.ghiChuKhac.forEach((g, i) => { chuY[`khac:${i}`] = g })
      setLoiSoan(r.loi)
      setSoan({ ma: null, tieuDe: `Kịch bản mới từ ${f.name}`, dau: tuKichBan({ ...r.kichBan, id: "" }), chuY, tuWord: true })
      window.scrollTo({ top: 0 })
    } catch (e) { setLoiNhap(loiThanhDs(e)) }
  }
  const chonFile = async (f: File | undefined) => {
    if (!f) return
    if (/\.doc$/i.test(f.name)) { setLoiNhap([`File «${f.name}» là dạng Word cũ (.doc). Hãy mở bằng Word và lưu lại dạng .docx`]); return }
    if (/\.docx$/i.test(f.name)) { await nhapWord(f); return }
    if (/\.pdf$/i.test(f.name) || f.type === "application/pdf") { await nhapPdf(f); return }
    let duLieu: unknown
    try { duLieu = JSON.parse(await f.text()) } catch { setLoiNhap([`File «${f.name}» không đọc được: không phải file .json xuất từ ứng dụng này`]); return }
    await nhap(duLieu)
  }
  const luuCaiDat = async () => {
    setLoiLuu(null)
    const body = Object.fromEntries(O.map((o) => [o.k, Number(cd[o.k].replace(",", "."))]))
    if (Object.values(body).some((v) => Number.isNaN(v))) { setLoiLuu("Mỗi ô phải là một con số"); return }
    setDang(true)
    try {
      await api("/bien-soan/cai-dat-cham-diem", { method: "PUT", body })
      toast.success("Đã lưu cài đặt chấm điểm")
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDang(false) }
  }

  if (soan) {
    return <SoanKichBan key={soan.ma ?? "moi"} dau={soan.dau} tieuDe={soan.tieuDe} dang={dangSoan} loiMayChu={loiSoan} chuY={soan.chuY} tuWord={soan.tuWord}
      onLuu={(n) => void luuSoan(n)} onHuy={() => { setSoan(null); setLoiSoan([]) }} onXemThu={soan.ma ? () => xemThu(soan.ma!) : undefined} onPhanBiet={phanBiet} />
  }

  const tatCa = kho.length > 0 && chon.size === kho.length
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="t-the">Kho kịch bản mô phỏng ({kho.length})</CardTitle>
            <CardDescription>Dùng ở Đào tạo và diễn tập → Diễn tập sự cố. Kịch bản đang ẩn không hiện khi tập, vẫn xem thử được. Nhập file nhận file .json xuất từ ứng dụng, file Word soạn theo file mẫu (ứng dụng đọc các bảng và điền sẵn biểu mẫu), hoặc file PDF biên bản diễn tập (AI đọc và điền sẵn). Bạn kiểm tra rồi mới Lưu.</CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { setLoiSoan([]); setSoan({ ma: null, tieuDe: "Thêm kịch bản", dau: kichBanTrong() }) }}><Plus className="size-4" />Thêm kịch bản</Button>
            <Button variant="outline" onClick={() => pdfRef.current?.click()}><FileText className="size-4" />Tạo từ biên bản PDF</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="size-4" />Nhập file</Button>
            <Button variant="outline" asChild><a href="/api/mau-soan-kich-ban.docx" download><FileDown className="size-4" />Tải file mẫu Word</a></Button>
            <Button variant="outline" disabled={!kho.length} onClick={() => void xuat()}><Download className="size-4" />{chon.size ? `Xuất file (${chon.size})` : "Xuất file (tất cả)"}</Button>
            <input ref={pdfRef} type="file" accept=".pdf,application/pdf" className="hidden" onChange={(e) => { void chonFile(e.target.files?.[0]); e.target.value = "" }} />
            <input ref={fileRef} type="file" accept=".json,.pdf,.docx,.doc,application/json,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={(e) => { void chonFile(e.target.files?.[0]); e.target.value = "" }} />
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {loiNhap.length > 0 && (
            <Alert variant="destructive">
              <AlertTitle>Không nhập được file</AlertTitle>
              <AlertDescription><ul className="list-disc pl-5">{loiNhap.map((l, i) => <li key={i}>{l}</li>)}</ul></AlertDescription>
            </Alert>
          )}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8"><Checkbox aria-label="Chọn tất cả" checked={tatCa} onCheckedChange={(v) => setChon(v ? new Set(kho.map((k) => k.id)) : new Set())} /></TableHead>
                <TableHead>Tên</TableHead><TableHead>Nhóm</TableHead><TableHead>Trường hợp</TableHead><TableHead>Nguồn</TableHead><TableHead>Trạng thái</TableHead><TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {kho.map((k) => (
                <TableRow key={k.id} className={k.an ? "opacity-60" : undefined}>
                  <TableCell><Checkbox aria-label={`Chọn ${k.ten}`} checked={chon.has(k.id)} onCheckedChange={(v) => setChon((s) => { const n = new Set(s); if (v) n.add(k.id); else n.delete(k.id); return n })} /></TableCell>
                  <TableCell className="font-medium whitespace-normal"><button type="button" className="text-left hover:underline" onClick={() => void moSua(k)}>{k.ten}</button></TableCell>
                  <TableCell className="whitespace-normal text-[13px]">{NHOM_KB[k.nhom]}</TableCell>
                  <TableCell>{k.soTruongHop}</TableCell>
                  <TableCell className="whitespace-normal text-[13px]">{k.nguon}</TableCell>
                  <TableCell>{k.an ? <Badge variant="secondary">Đang ẩn</Badge> : <Badge className="bg-green-100 text-green-800">Đang dùng</Badge>}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button size="icon" variant="ghost" aria-label="Thao tác"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => void moSua(k)}><Pencil className="size-4" />Sửa</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => xemThu(k.id)}><Play className="size-4" />Xem thử</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void nhanBan(k)}><Copy className="size-4" />Nhân bản</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => void doiAn(k)}>{k.an ? <><Eye className="size-4" />Hiện lại</> : <><EyeOff className="size-4" />Ẩn</>}</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-destructive" onClick={() => setXoa(k)}><Trash2 className="size-4" />Xóa</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="t-the">Cài đặt chấm điểm</CardTitle>
          <CardDescription>Áp dụng cho mọi kịch bản. Nguyên nhân + Hành động phải bằng 100; bước Kiểm tra và thời gian làm không tính điểm. Đạt khi tổng điểm từ Mức đạt trở lên và không có lỗi nghiêm trọng (vi phạm liên động, thao tác nguy hiểm).</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          {O.map((x) => (
            <label key={x.k} className="space-y-1"><span className="block text-[13px]">{x.t}</span>
              <Input inputMode="decimal" value={cd[x.k]} onChange={(e) => setCd({ ...cd, [x.k]: e.target.value })} /></label>
          ))}
          {loiLuu && <p className="text-destructive text-[13px] sm:col-span-4">{loiLuu}</p>}
          <div className="sm:col-span-4"><Button disabled={dang} onClick={() => void luuCaiDat()}>{dang && <Spinner className="size-4" />}Lưu cài đặt</Button></div>
        </CardContent>
      </Card>

      <AlertDialog open={!!xoa} onOpenChange={(o) => !o && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa kịch bản này?</AlertDialogTitle>
            <AlertDialogDescription>«{xoa?.ten}» sẽ bị xóa hẳn khỏi kho. Nếu chỉ muốn tạm không dùng, hãy chọn Ẩn. Nên Xuất file trước khi xóa để còn bản lưu.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white hover:bg-destructive/90" onClick={() => void xoaKB()}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={!!hoiNhap} onOpenChange={(o) => !o && setHoiNhap(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Kịch bản trùng tên</DialogTitle>
            <DialogDescription>Trong kho đã có kịch bản cùng tên với kịch bản trong file:</DialogDescription>
          </DialogHeader>
          <ul className="list-disc pl-5 text-[14px]">{hoiNhap?.trung.map((t) => <li key={t}>{t}</li>)}</ul>
          <p className="text-muted-foreground text-[13px]">Các kịch bản khác trong file vẫn được thêm như thường.</p>
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => hoiNhap && void nhap(hoiNhap.duLieu, "bo-qua")}>Bỏ qua kịch bản trùng</Button>
            <Button variant="outline" onClick={() => hoiNhap && void nhap(hoiNhap.duLieu, "ban-moi")}>Lưu thành bản mới</Button>
            <Button onClick={() => hoiNhap && void nhap(hoiNhap.duLieu, "ghi-de")}>Ghi đè</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {docPdf && (
        <Dialog open>
          <DialogContent showCloseButton={false} onInteractOutside={(e) => e.preventDefault()}>
            <DialogHeader>
              <DialogTitle>AI đang đọc biên bản</DialogTitle>
              <DialogDescription>{docPdf} · thường mất khoảng nửa phút đến một phút. Đọc xong, biểu mẫu kịch bản hiện ra để bạn kiểm tra; chưa có gì được lưu.</DialogDescription>
            </DialogHeader>
            <div className="flex justify-center py-2"><Spinner className="size-6" /></div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
