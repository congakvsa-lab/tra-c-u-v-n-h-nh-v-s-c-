// GĐ7. Trong Biên soạn (cần PIN): danh sách nhân viên (F24) và tổng hợp kết quả sát hạch, lọc, xuất Excel (M9)
import { useCallback, useEffect, useMemo, useState } from "react"
import { Download, Eye, EyeOff, Pencil, Plus } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { ApiError, api, getPhien } from "./api"
import { handleErr } from "./bienSoan"
import { NHOM_KB, TEN_CAP, fmtGiay, type Cap } from "./moPhongLogic"

type NV = { id: number; hoTen: string; chucDanh: string; an: boolean; soLuot: number }
type Luot = {
  id: number; nhanVienId: number; hoTen: string; luc: string; kichBan: string; kichBanTen: string; nhom: 1 | 2 | 3; truongHop: string
  cap: Cap; cachCham: "moi" | "cu"; banDau: number | null; kiemTra: number | null; nguyenNhan: number | null; hanhDong: number | null; nguyenNhanChon: string | null; nguyenNhanDung: boolean
  trinhTu: number | null; thaoTac: number | null; thoiGian: number; tong: number; dat: boolean; phanHoi: number | null; tongGiay: number; buocSai: string[]
  loiNghiemTrong: string[] | null; soPhanDoan: number; ghiChu: string
}

function useNhanVien() {
  const [ds, setDs] = useState<NV[] | null>(null)
  const tai = useCallback(async () => {
    try { setDs(await api<NV[]>("/bien-soan/nhan-vien")) } catch (e) { handleErr(e) }
  }, [])
  useEffect(() => { void tai() }, [tai])
  return { ds, tai }
}

// ---------- Nhân viên ----------

export function NhanVienBienSoan() {
  const { ds, tai } = useNhanVien()
  const [sua, setSua] = useState<NV | "moi" | null>(null)
  const doiAn = async (n: NV) => {
    try {
      await api(`/bien-soan/nhan-vien/${n.id}`, { method: "PUT", body: { hoTen: n.hoTen, chucDanh: n.chucDanh, an: !n.an } })
      toast.success(n.an ? `Đã hiện lại ${n.hoTen}` : `Đã ẩn ${n.hoTen}. Kết quả cũ vẫn giữ.`)
      void tai()
    } catch (e) { handleErr(e) }
  }
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="t-the">Nhân viên dự sát hạch</CardTitle>
          <CardDescription>Người thi chọn tên mình trong danh sách này. Người nghỉ việc hay chuyển đi thì ẩn: tên không còn để chọn, kết quả cũ vẫn giữ.</CardDescription>
        </div>
        <Button onClick={() => setSua("moi")}><Plus className="size-4" />Thêm nhân viên</Button>
      </CardHeader>
      <CardContent>
        {!ds ? <div className="flex justify-center p-6"><Spinner className="size-6" /></div> : !ds.length ? (
          <p className="text-muted-foreground">Chưa có nhân viên nào. Bấm Thêm nhân viên.</p>
        ) : (
          <Table>
            <TableHeader><TableRow><TableHead>Họ tên</TableHead><TableHead>Chức danh</TableHead><TableHead className="w-28">Số lượt thi</TableHead><TableHead className="w-28">Trạng thái</TableHead><TableHead className="w-56" /></TableRow></TableHeader>
            <TableBody>
              {ds.map((n) => (
                <TableRow key={n.id} className={cn(n.an && "text-muted-foreground")}>
                  <TableCell className="font-medium">{n.hoTen}</TableCell>
                  <TableCell>{n.chucDanh || "—"}</TableCell>
                  <TableCell>{n.soLuot}</TableCell>
                  <TableCell>{n.an ? <Badge variant="outline">Đã ẩn</Badge> : <Badge className="bg-green-100 text-green-700">Đang làm</Badge>}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setSua(n)}><Pencil className="size-4" />Sửa</Button>
                    <Button variant="ghost" size="sm" onClick={() => void doiAn(n)}>{n.an ? <><Eye className="size-4" />Hiện lại</> : <><EyeOff className="size-4" />Ẩn</>}</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      {sua && <SuaNhanVien nv={sua === "moi" ? null : sua} onClose={() => setSua(null)} onDone={() => { setSua(null); void tai() }} />}
    </Card>
  )
}

function SuaNhanVien({ nv, onClose, onDone }: { nv: NV | null; onClose: () => void; onDone: () => void }) {
  const [ten, setTen] = useState(nv?.hoTen ?? "")
  const [chuc, setChuc] = useState(nv?.chucDanh ?? "")
  const [loi, setLoi] = useState("")
  const [busy, setBusy] = useState(false)
  const luu = async () => {
    setBusy(true)
    try {
      const body = { hoTen: ten, chucDanh: chuc, an: nv?.an ?? false }
      await (nv ? api(`/bien-soan/nhan-vien/${nv.id}`, { method: "PUT", body }) : api("/bien-soan/nhan-vien", { body }))
      toast.success(nv ? "Đã lưu" : `Đã thêm ${ten.trim()}`)
      onDone()
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setLoi(e.message); else handleErr(e)
    } finally { setBusy(false) }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{nv ? "Sửa nhân viên" : "Thêm nhân viên"}</DialogTitle><DialogDescription>Họ tên hiện trong danh sách chọn người thi.</DialogDescription></DialogHeader>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void luu() }}>
          <Field data-invalid={!!loi}><FieldLabel htmlFor="nv-ten">Họ tên</FieldLabel><Input id="nv-ten" autoFocus value={ten} onChange={(e) => { setTen(e.target.value); setLoi("") }} aria-invalid={!!loi} />{loi && <FieldError>{loi}</FieldError>}</Field>
          <Field><FieldLabel htmlFor="nv-chuc">Chức danh</FieldLabel><Input id="nv-chuc" placeholder="Ví dụ: ĐHV, Trưởng ca" value={chuc} onChange={(e) => setChuc(e.target.value)} /></Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
            <Button type="submit" disabled={busy}>{busy && <Spinner />}Lưu</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ---------- Tổng hợp sát hạch ----------

const ngayGio = (s: string) => { const d = new Date(s); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` }

export function TongHopSatHach() {
  const { ds: nvs } = useNhanVien()
  const [nguoi, setNguoi] = useState("")
  const [tu, setTu] = useState("")
  const [den, setDen] = useState("")
  const [nhom, setNhom] = useState("")
  const [cap, setCap] = useState("")
  const [luot, setLuot] = useState<Luot[] | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [xem, setXem] = useState<Luot | null>(null)
  const [dangXuat, setDangXuat] = useState(false)
  const qs = useMemo(() => {
    const q = new URLSearchParams()
    if (nguoi) q.set("nhanVien", nguoi)
    if (tu) q.set("tu", tu)
    if (den) q.set("den", den)
    if (nhom) q.set("nhom", nhom)
    if (cap) q.set("cap", cap)
    return q.toString()
  }, [nguoi, tu, den, nhom, cap])
  useEffect(() => {
    let bo = false
    setLoi(null)
    api<Luot[]>(`/bien-soan/sat-hach${qs ? `?${qs}` : ""}`).then((x) => { if (!bo) setLuot(x) }, (e) => { if (!bo) { setLoi((e as Error).message); handleErr(e) } })
    return () => { bo = true }
  }, [qs])

  const xuat = async () => {
    setDangXuat(true)
    try {
      const res = await fetch(`/api/bien-soan/sat-hach/xuat${qs ? `?${qs}` : ""}`, { headers: { "X-Phien": getPhien() ?? "" } })
      if (!res.ok) throw new ApiError(res.status === 401 ? "Phiên biên soạn đã hết. Nhập lại mã PIN." : `Máy chủ báo lỗi (${res.status}). Thử lại sau.`, res.status)
      const url = URL.createObjectURL(await res.blob())
      const a = document.createElement("a")
      const d = new Date()
      a.href = url; a.download = `dien-tap-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}.xlsx`
      a.click(); URL.revokeObjectURL(url)
    } catch (e) { handleErr(e) } finally { setDangXuat(false) }
  }

  const soDat = luot?.filter((x) => x.dat).length ?? 0
  const tb = luot?.length ? Math.round((luot.reduce((a, x) => a + x.tong, 0) / luot.length) * 10) / 10 : null
  const coLoc = !!(nguoi || tu || den || nhom || cap)

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle className="t-the">Tổng hợp diễn tập và sát hạch</CardTitle>
          <CardDescription>Mỗi dòng là một lượt Học, Luyện hoặc Sát hạch ở Đào tạo và diễn tập. Xuất Excel lấy đúng các lượt đang hiện.</CardDescription>
        </div>
        <Button variant="outline" disabled={!luot?.length || dangXuat} onClick={() => void xuat()}>{dangXuat ? <Spinner className="size-4" /> : <Download className="size-4" />}Xuất Excel</Button>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field><FieldLabel htmlFor="th-nguoi">Người tập</FieldLabel>
            <NativeSelect id="th-nguoi" value={nguoi} onChange={(e) => setNguoi(e.target.value)} className="w-full">
              <NativeSelectOption value="">Mọi người</NativeSelectOption>
              {nvs?.map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.hoTen}{n.an ? " (đã ẩn)" : ""}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field><FieldLabel htmlFor="th-tu">Từ ngày</FieldLabel><Input id="th-tu" type="date" value={tu} onChange={(e) => setTu(e.target.value)} /></Field>
          <Field><FieldLabel htmlFor="th-den">Đến ngày</FieldLabel><Input id="th-den" type="date" value={den} onChange={(e) => setDen(e.target.value)} /></Field>
          <Field><FieldLabel htmlFor="th-nhom">Nhóm</FieldLabel>
            <NativeSelect id="th-nhom" value={nhom} onChange={(e) => setNhom(e.target.value)} className="w-full">
              <NativeSelectOption value="">Mọi nhóm</NativeSelectOption>
              {([1, 2, 3] as const).map((n) => <NativeSelectOption key={n} value={String(n)}>{NHOM_KB[n]}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
          <Field><FieldLabel htmlFor="th-cap">Cấp</FieldLabel>
            <NativeSelect id="th-cap" value={cap} onChange={(e) => setCap(e.target.value)} className="w-full">
              <NativeSelectOption value="">Mọi cấp</NativeSelectOption>
              {(["hoc", "luyen", "sat-hach"] as const).map((c) => <NativeSelectOption key={c} value={c}>{TEN_CAP[c]}</NativeSelectOption>)}
            </NativeSelect>
          </Field>
        </div>
        {loi && !luot && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}
        {!luot ? !loi && <div className="flex justify-center p-6"><Spinner className="size-6" /></div> : !luot.length ? (
          <p className="text-muted-foreground">{coLoc ? "Không có lượt nào khớp bộ lọc." : "Chưa có lượt diễn tập hay sát hạch nào."}</p>
        ) : <>
          <p className="text-[14px]"><b>{luot.length}</b> lượt · <b>{soDat}</b> đạt · <b>{luot.length - soDat}</b> không đạt · điểm trung bình <b>{tb}</b></p>
          <Table>
            <TableHeader><TableRow>
              <TableHead className="w-36">Ngày giờ</TableHead><TableHead className="w-36">Người tập</TableHead><TableHead className="w-20">Cấp</TableHead><TableHead className="min-w-[260px]">Kịch bản</TableHead>
              <TableHead className="w-14 text-right">Tổng</TableHead><TableHead className="w-24">Kết quả</TableHead><TableHead className="w-20">Thời gian</TableHead>
              <TableHead className="w-24 whitespace-normal">Nguyên nhân</TableHead><TableHead className="w-20 whitespace-normal text-right leading-tight">Số lần phán đoán</TableHead><TableHead className="w-20 whitespace-normal leading-tight">Lỗi nghiêm trọng</TableHead><TableHead className="w-16">Bước sai</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {luot.map((x) => (
                <TableRow key={x.id} className="cursor-pointer" onClick={() => setXem(x)}>
                  <TableCell className="font-mono text-[13px]">{ngayGio(x.luc)}</TableCell>
                  <TableCell className="font-medium whitespace-normal">{x.hoTen}</TableCell>
                  <TableCell>{TEN_CAP[x.cap]}{x.cachCham === "cu" && <Badge variant="secondary" className="mt-0.5 block w-fit">Chấm theo cách cũ</Badge>}</TableCell>
                  <TableCell className="min-w-[260px] whitespace-normal">{x.kichBanTen}<span className="text-muted-foreground block text-[12px]">{x.truongHop}</span></TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{x.tong}</TableCell>
                  <TableCell>{x.dat ? <Badge className="bg-green-100 text-green-700">Đạt</Badge> : <Badge className="bg-red-100 text-red-700">Không đạt</Badge>}</TableCell>
                  <TableCell className="font-mono text-[13px]">{fmtGiay(x.tongGiay)}</TableCell>
                  <TableCell>{x.cachCham === "moi" ? (x.nguyenNhanDung ? <Badge className="bg-green-100 text-green-800">Đúng</Badge> : <Badge className="bg-red-100 text-red-800">Sai</Badge>) : ""}</TableCell>
                  <TableCell className="text-right tabular-nums">{x.cachCham === "moi" ? x.soPhanDoan : ""}</TableCell>
                  <TableCell>{x.loiNghiemTrong?.length ? <Badge className="bg-red-100 text-red-800">{x.loiNghiemTrong.length} lỗi</Badge> : ""}</TableCell>
                  <TableCell>{x.buocSai.length ? <span className="text-red-700">{x.buocSai.length} lỗi</span> : <span className="text-muted-foreground">—</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>}
      </CardContent>
      {xem && (
        <Dialog open onOpenChange={(o) => !o && setXem(null)}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{xem.hoTen} · {ngayGio(xem.luc)}</DialogTitle>
              <DialogDescription>{xem.kichBanTen} · {xem.truongHop}</DialogDescription>
            </DialogHeader>
            {xem.cachCham === "cu" ? (
              <div className="grid grid-cols-2 gap-2 text-[14px] sm:grid-cols-4">
                <p className="col-span-full"><Badge variant="secondary">Chấm theo cách cũ</Badge></p>
                <p>Trình tự: <b>{xem.trinhTu}</b></p><p>Thao tác: <b>{xem.thaoTac}</b></p><p>Thời gian: <b>{xem.thoiGian}</b></p>
                <p>Tổng: <b>{xem.tong}</b> {xem.dat ? "(Đạt)" : "(Không đạt)"}</p>
                {xem.phanHoi !== null && <p>Phản hồi: <b>{Math.round(xem.phanHoi)} giây</b></p>}<p>Thời gian làm: <b>{fmtGiay(xem.tongGiay)}</b></p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-[14px] sm:grid-cols-4">
                <p className="col-span-full">Cấp: <b>{TEN_CAP[xem.cap]}</b> · Nguyên nhân chọn: <b>{xem.nguyenNhanChon ?? "chưa chọn"}</b> {xem.nguyenNhanDung ? "(đúng)" : "(sai)"}</p>
                {xem.banDau !== null && <p>Xử lý ban đầu: <b>{xem.banDau}</b></p>}{xem.kiemTra !== null && <p>Kiểm tra: <b>{xem.kiemTra}</b></p>}<p>Nguyên nhân: <b>{xem.nguyenNhan}</b></p><p>Hành động: <b>{xem.hanhDong}</b></p>{(xem.kiemTra !== null || xem.thoiGian > 0) && <p>Thời gian (điểm): <b>{xem.thoiGian}</b></p>}
                <p>Tổng: <b>{xem.tong}</b> {xem.dat ? "(Đạt)" : "(Không đạt)"}</p><p>Thời gian làm: <b>{fmtGiay(xem.tongGiay)}</b></p>
                {xem.ghiChu && <p className="col-span-full">Ghi chú của người tập: {xem.ghiChu}</p>}
              </div>
            )}
            <div>
              <p className="mb-1 font-semibold">Bước sai</p>
              {xem.buocSai.length ? <ul className="list-disc space-y-0.5 pl-5 text-[14px]">{xem.buocSai.map((s, i) => <li key={i}>{s}</li>)}</ul> : <p className="text-muted-foreground text-[14px]">Không có lỗi.</p>}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Card>
  )
}
