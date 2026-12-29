import { useMemo, useState } from "react"
import { toast } from "sonner"
import { FileUp, KeyRound, Lock, LogOut, MoreHorizontal, Pencil, Plus, RefreshCw, Search, Sparkles, TriangleAlert } from "lucide-react"
import { AiDialog } from "./AiDialog"
import { LienDongBienSoan } from "./LienDongBienSoan"
import { TinHieuBienSoan } from "./TinHieuBienSoan"
import { KichBanBienSoan } from "./KichBanBienSoan"
import { RoLeBienSoan } from "./RoLeBienSoan"
import { KichTuBienSoan } from "./KichTuBienSoan"
import { NhanVienBienSoan } from "./SatHachBienSoan"
import { SatHachBS } from "./LyThuyetBienSoan"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { api, ApiError, setPhien } from "./api"
import { doiTrangThai, handleErr, loadBS, refreshAfterChange, replaceSuCo, useBienSoan, useBS } from "./bienSoan"
import { bo_dau } from "./text"
import { openReview, set, useStore } from "./store"
import { TT_LABEL, type HeThong, type Incident, type TaiLieu, type TrangThai } from "./types"
import { fmtNgay, heThongTen, MucBadge, TrangThaiBadge } from "./common"

function PinGate() {
  const [pin, setPin] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    setBusy(true)
    try {
      const { token } = await api<{ token: string }>("/pin", { body: { pin } })
      setPhien(token)
      set({ unlocked: true })
    } catch (e) {
      setErr((e as Error).message)
      setPin("")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Card className="mx-auto mt-8 w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Lock className="size-5" /> Phần biên soạn</CardTitle>
        <CardDescription>Nhập mã PIN của người biên soạn.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); void submit() }}>
          <Field data-invalid={!!err}>
            <FieldLabel htmlFor="pin">Mã PIN</FieldLabel>
            <Input id="pin" type="password" inputMode="numeric" autoFocus value={pin} onChange={(e) => { setPin(e.target.value); setErr("") }} aria-invalid={!!err} />
            {err && <FieldError>{err}</FieldError>}
          </Field>
          <Button type="submit" disabled={!pin || busy}>{busy && <Spinner />} Vào biên soạn</Button>
        </form>
      </CardContent>
    </Card>
  )
}

export function Editor(_: ScreenProps) {
  const { unlocked } = useStore()
  if (!unlocked) return <PinGate />
  return <EditorBody />
}

function EditorBody() {
  const s = useBienSoan()
  const thoat = () => { setPhien(null); set({ unlocked: false }) }
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" onClick={thoat}><LogOut /> Thoát biên soạn</Button>
      </div>
      {s.error && (
        <Alert>
          <AlertTitle>Chưa tải được dữ liệu</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center gap-2">{s.error}<Button size="sm" variant="outline" onClick={() => void loadBS()}><RefreshCw /> Thử lại</Button></AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="su-co">
        <TabsList>
          <TabsTrigger value="su-co">Sự cố</TabsTrigger>
          <TabsTrigger value="tai-lieu">Tài liệu gốc</TabsTrigger>
          <TabsTrigger value="cai-dat">Hệ thống và cài đặt</TabsTrigger>
          <TabsTrigger value="lien-dong">Liên động</TabsTrigger>
          <TabsTrigger value="tin-hieu">Tín hiệu</TabsTrigger>
          <TabsTrigger value="kich-ban">Kịch bản</TabsTrigger>
          <TabsTrigger value="nhan-vien">Nhân viên</TabsTrigger>
          <TabsTrigger value="sat-hach">Sát hạch</TabsTrigger>
          <TabsTrigger value="ro-le">Rơ le</TabsTrigger>
          <TabsTrigger value="kich-tu">Kích từ</TabsTrigger>
        </TabsList>
        <TabsContent value="su-co" className="pt-2"><IncidentsTab /></TabsContent>
        <TabsContent value="tai-lieu" className="pt-2"><DocsTab /></TabsContent>
        <TabsContent value="cai-dat" className="pt-2"><SettingsTab /></TabsContent>
        <TabsContent value="lien-dong" className="pt-2"><LienDongBienSoan /></TabsContent>
        <TabsContent value="tin-hieu" className="pt-2"><TinHieuBienSoan /></TabsContent>
        <TabsContent value="kich-ban" className="pt-2"><KichBanBienSoan /></TabsContent>
        <TabsContent value="nhan-vien" className="pt-2"><NhanVienBienSoan /></TabsContent>
        <TabsContent value="sat-hach" className="pt-2"><SatHachBS /></TabsContent>
        <TabsContent value="ro-le" className="pt-2"><RoLeBienSoan /></TabsContent>
        <TabsContent value="kich-tu" className="pt-2"><KichTuBienSoan /></TabsContent>
      </Tabs>
    </div>
  )
}

const THUOC_TEN = { "to-may": "Theo từng tổ máy", chung: "Chung toàn nhà máy", tram: "Trạm phân phối", "dap-tran": "Đập tràn" } as const
const ALL = "__all"
const canSoat = (i: Incident) => (i.dau ?? []).filter((d) => !d.daSoat).length
function IncidentsTab() {
  const { suCo, heThong, taiLieu, loading } = useBS()
  const [q, setQ] = useState("")
  const [tt, setTt] = useState<string>(ALL)
  const [ht, setHt] = useState<string>(ALL)
  const [add, setAdd] = useState(false)
  const [ai, setAi] = useState(false)
  const incidents = useMemo(() => suCo ?? [], [suCo])
  const rows = useMemo(() => {
    const nq = bo_dau(q.trim())
    return incidents
      .filter((i) =>
        (tt === ALL || (tt === "chu-y" ? canSoat(i) > 0 : i.trangThai === tt)) &&
        (ht === ALL || i.heThong.includes(Number(ht))) &&
        (!nq || bo_dau(`dieu ${i.dieu} ${i.ten}`).includes(nq)))
      .sort((a, b) => a.taiLieuId - b.taiLieuId || a.dieu - b.dieu)
  }, [incidents, q, tt, ht])
  const count = (t: TrangThai) => incidents.filter((i) => i.trangThai === t).length
  const tl = (id: number) => taiLieu.find((t) => t.id === id)
  const chuY = incidents.filter((i) => canSoat(i) > 0).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {count("da-duyet")} đã duyệt · {count("nhap")} nháp · {count("het-hieu-luc")} hết hiệu lực
          {chuY > 0 && <> · <button type="button" className="font-medium text-amber-700 underline-offset-2 hover:underline" onClick={() => setTt("chu-y")}>{chuY} sự cố có dòng cần soát</button></>}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setAdd(true)}><Plus /> Thêm sự cố</Button>
          <Button onClick={() => setAi(true)}><Sparkles /> AI soạn từ PDF</Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <InputGroup className="w-full min-w-48 flex-1 sm:max-w-sm">
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput placeholder="Tìm số điều hoặc tên sự cố" value={q} onChange={(e) => setQ(e.target.value)} />
        </InputGroup>
        <Select value={tt} onValueChange={setTt}>
          <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi trạng thái</SelectItem>
            {(Object.keys(TT_LABEL) as TrangThai[]).map((t) => <SelectItem key={t} value={t}>{TT_LABEL[t]}</SelectItem>)}
            <SelectItem value="chu-y">Có dòng cần soát</SelectItem>
          </SelectContent>
        </Select>
        <Select value={ht} onValueChange={setHt}>
          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi hệ thống</SelectItem>
            {heThong.map((h) => <SelectItem key={h.id} value={String(h.id)}>{h.ten}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {!suCo && loading ? (
        <Skeleton className="h-64" />
      ) : incidents.length === 0 ? (
        <Empty className="border">
          <EmptyHeader><EmptyTitle>Chưa có sự cố nào</EmptyTitle><EmptyDescription>Bấm "AI soạn từ PDF" để AI soạn nháp từ quy trình, hoặc "Thêm sự cố" để nhập tay.</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <div className="bg-card rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Điều</TableHead>
                <TableHead>Sự cố</TableHead>
                <TableHead>Mức</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((i) => (
                <TableRow key={i.id} className="cursor-pointer" onClick={() => openReview(i.id)}>
                  <TableCell className="tabular-nums">{i.dieu}</TableCell>
                  <TableCell className="whitespace-normal">
                    <div className="font-medium leading-snug">{i.ten}</div>
                    <div className="text-muted-foreground text-xs">
                      {[taiLieu.length > 1 && tl(i.taiLieuId) && `${tl(i.taiLieuId)!.maHieu} lần ${tl(i.taiLieuId)!.lan}`, heThongTen(heThong, i.heThong), i.nguoiDuyet && `Duyệt: ${i.nguoiDuyet}, ${fmtNgay(i.ngayDuyet)}`].filter(Boolean).join(" · ")}
                    </div>
                  </TableCell>
                  <TableCell><MucBadge muc={i.muc} /></TableCell>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <TrangThaiBadge tt={i.trangThai} />
                      {canSoat(i) > 0 && <span className="flex items-center gap-1 text-xs text-amber-700"><TriangleAlert className="size-3" />{canSoat(i)} dòng cần soát</span>}
                    </div>
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}><RowMenu i={i} /></TableCell>
                </TableRow>
              ))}
              {rows.length === 0 && <TableRow><TableCell colSpan={5} className="text-muted-foreground py-6 text-center">Không có sự cố phù hợp bộ lọc</TableCell></TableRow>}
            </TableBody>
          </Table>
        </div>
      )}
      <AddDialog open={add} onOpenChange={setAdd} />
      <AiDialog open={ai} onOpenChange={setAi} />
    </div>
  )
}

const HOI: Record<"thu-hoi" | "het-hieu-luc" | "dung-lai", { title: string; desc: string; ok: string; done: string }> = {
  "thu-hoi": { title: "Thu hồi về nháp?", desc: "Sự cố sẽ không còn hiện ở phần Tra cứu cho đến khi được duyệt lại.", ok: "Thu hồi", done: "đã thu hồi về nháp" },
  "het-hieu-luc": { title: "Chuyển sang Hết hiệu lực?", desc: "Sự cố sẽ không còn hiện ở phần Tra cứu, nhưng vẫn giữ trong Biên soạn và có thể cho dùng lại.", ok: "Chuyển sang Hết hiệu lực", done: "đã chuyển sang Hết hiệu lực" },
  "dung-lai": { title: "Cho dùng lại?", desc: "Sự cố trở về bản nháp; cần duyệt lại để hiện ở phần Tra cứu.", ok: "Dùng lại", done: "được dùng lại, đang ở bản nháp" },
}

/** Các thao tác đổi trạng thái, có hỏi lại */
export function RowMenu({ i, onDone }: { i: Incident; onDone?: (x: Incident) => void }) {
  const [ask, setAsk] = useState<keyof typeof HOI | null>(null)
  const run = async () => {
    if (!ask) return
    try {
      const x = await doiTrangThai(i.id, ask)
      toast.success(`Điều ${i.dieu} ${HOI[ask].done}`)
      onDone?.(x)
    } catch (e) {
      handleErr(e)
    }
    setAsk(null)
  }
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Thao tác khác"><MoreHorizontal /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => openReview(i.id)}><Pencil /> Soát và sửa</DropdownMenuItem>
          {i.trangThai === "da-duyet" && <DropdownMenuItem onSelect={() => setAsk("thu-hoi")}>Thu hồi về nháp</DropdownMenuItem>}
          {i.trangThai !== "het-hieu-luc" ? (
            <DropdownMenuItem onSelect={() => setAsk("het-hieu-luc")}>Chuyển sang Hết hiệu lực</DropdownMenuItem>
          ) : (
            <DropdownMenuItem onSelect={() => setAsk("dung-lai")}>Dùng lại (về nháp)</DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog open={!!ask} onOpenChange={(o) => !o && setAsk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Điều {i.dieu}: {ask && HOI[ask].title}</AlertDialogTitle>
            <AlertDialogDescription>{ask && HOI[ask].desc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => void run()}>{ask && HOI[ask].ok}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

function AddDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { taiLieu } = useBS()
  const [tlId, setTlId] = useState<string>("")
  const [dieu, setDieu] = useState("")
  const [ten, setTen] = useState("")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const chon = tlId || (taiLieu.length ? String(taiLieu[taiLieu.length - 1].id) : "")
  const reset = (o: boolean) => { onOpenChange(o); setErr(""); setDieu(""); setTen("") }
  const save = async () => {
    const n = Number(dieu)
    if (!Number.isInteger(n) || n <= 0) return setErr("Cần nhập số điều")
    if (!ten.trim()) return setErr("Cần nhập tên sự cố")
    setBusy(true)
    try {
      const x = await api<Incident>("/bien-soan/su-co", { body: { taiLieuId: Number(chon), dieu: n, ten: ten.trim() } })
      replaceSuCo(x)
      reset(false)
      openReview(x.id)
    } catch (e) {
      if (e instanceof ApiError && e.status !== 401) setErr(e.message)
      else handleErr(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thêm sự cố nhập tay</DialogTitle>
          <DialogDescription>Sự cố mới bắt đầu ở bản nháp. Sau khi tạo, bạn nhập tiếp các mục ở màn hình soát.</DialogDescription>
        </DialogHeader>
        {taiLieu.length === 0 ? (
          <p className="text-sm">Chưa có tài liệu gốc. Hãy tải file PDF quy trình lên ở thẻ "Tài liệu gốc" trước.</p>
        ) : (
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel>Tài liệu gốc</FieldLabel>
              <Select value={chon} onValueChange={setTlId}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{taiLieu.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.maHieu} lần {t.lan}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field data-invalid={!!err}>
              <FieldLabel htmlFor="dieu">Số điều *</FieldLabel>
              <Input id="dieu" inputMode="numeric" placeholder="Ví dụ 205" value={dieu} aria-invalid={!!err} onChange={(e) => { setDieu(e.target.value); setErr("") }} />
            </Field>
            <Field data-invalid={!!err}>
              <FieldLabel htmlFor="ten">Tên sự cố *</FieldLabel>
              <Input id="ten" value={ten} onChange={(e) => { setTen(e.target.value); setErr("") }} />
              {err && <FieldError>{err}</FieldError>}
            </Field>
          </FieldGroup>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => reset(false)}>Hủy</Button>
          {taiLieu.length > 0 && <Button disabled={busy} onClick={() => void save()}>{busy && <Spinner />} Tạo bản nháp</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DocsTab() {
  const { taiLieu, loading } = useBS()
  const [edit, setEdit] = useState<TaiLieu | "new" | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end"><Button onClick={() => setEdit("new")}><FileUp /> Tải quy trình PDF lên</Button></div>
      {loading && !taiLieu.length ? (
        <Skeleton className="h-32" />
      ) : taiLieu.length === 0 ? (
        <Empty className="border"><EmptyHeader><EmptyTitle>Chưa có tài liệu gốc</EmptyTitle><EmptyDescription>Tải file PDF quy trình lên để bắt đầu nhập sự cố.</EmptyDescription></EmptyHeader></Empty>
      ) : (
        <div className="bg-card rounded-xl border">
          <Table>
            <TableHeader><TableRow><TableHead>Tài liệu</TableHead><TableHead>Lần ban hành</TableHead><TableHead>Hiệu lực</TableHead><TableHead className="text-right">Số trang</TableHead><TableHead className="text-right">Sự cố</TableHead><TableHead className="w-10" /></TableRow></TableHeader>
            <TableBody>
              {taiLieu.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-normal"><div className="font-medium">{t.maHieu} · {t.ten}</div><div className="text-muted-foreground text-xs">{t.tenFile}</div></TableCell>
                  <TableCell>{t.lan}</TableCell>
                  <TableCell>{fmtNgay(t.hieuLuc)}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.soTrang}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.soSuCo ?? 0}</TableCell>
                  <TableCell><Button variant="ghost" size="icon-sm" aria-label="Sửa thông tin" onClick={() => setEdit(t)}><Pencil /></Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      {edit && <DocDialog doc={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  )
}

function DocDialog({ doc, onClose }: { doc: TaiLieu | null; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null)
  const [ten, setTen] = useState(doc?.ten ?? "")
  const [maHieu, setMaHieu] = useState(doc?.maHieu ?? "")
  const [lan, setLan] = useState(doc?.lan ?? "")
  const [hieuLuc, setHieuLuc] = useState(doc?.hieuLuc ?? "")
  const [err, setErr] = useState("")
  const [busy, setBusy] = useState(false)
  const save = async () => {
    const thieu = [!doc && !file && "file PDF", !ten.trim() && "tên tài liệu", !maHieu.trim() && "mã hiệu", !lan.trim() && "lần ban hành", !hieuLuc && "ngày hiệu lực"].filter(Boolean)
    if (thieu.length) return setErr(`Còn thiếu: ${thieu.join(", ")}`)
    setBusy(true)
    try {
      if (doc) {
        await api(`/bien-soan/tai-lieu/${doc.id}`, { method: "PUT", body: { ten, maHieu, lan, hieuLuc } })
        toast.success("Đã lưu thông tin tài liệu")
      } else {
        const f = new FormData()
        f.append("file", file!)
        f.append("ten", ten)
        f.append("ma_hieu", maHieu)
        f.append("lan", lan)
        f.append("hieu_luc", hieuLuc)
        const t = await api<TaiLieu>("/bien-soan/tai-lieu", { form: f })
        toast.success(`Đã tải lên ${t.maHieu} lần ${t.lan} (${t.soTrang} trang)`)
      }
      refreshAfterChange()
      onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status !== 401) setErr(e.message)
      else handleErr(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{doc ? "Sửa thông tin tài liệu gốc" : "Tải quy trình PDF lên"}</DialogTitle>
          <DialogDescription>{doc ? doc.tenFile : "Chọn file PDF quy trình (bản có lớp chữ) và ghi thông tin ban hành."}</DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          {!doc && <Field><FieldLabel htmlFor="f">File PDF *</FieldLabel><Input id="f" type="file" accept="application/pdf,.pdf" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setErr("") }} /></Field>}
          <Field><FieldLabel htmlFor="ten-tl">Tên tài liệu *</FieldLabel><Input id="ten-tl" value={ten} onChange={(e) => setTen(e.target.value)} placeholder="Quy trình vận hành và xử lý sự cố tổ máy" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field><FieldLabel htmlFor="mh">Mã hiệu *</FieldLabel><Input id="mh" value={maHieu} onChange={(e) => setMaHieu(e.target.value)} placeholder="QT-VH-09" /></Field>
            <Field><FieldLabel htmlFor="lan">Lần ban hành *</FieldLabel><Input id="lan" value={lan} onChange={(e) => setLan(e.target.value)} placeholder="04" /></Field>
          </div>
          <Field data-invalid={!!err}>
            <FieldLabel htmlFor="hl">Ngày hiệu lực *</FieldLabel>
            <Input id="hl" type="date" value={hieuLuc} onChange={(e) => setHieuLuc(e.target.value)} className="w-48" />
            {err && <FieldError>{err}</FieldError>}
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Hủy</Button>
          <Button disabled={busy} onClick={() => void save()}>{busy && <Spinner />} {doc ? "Lưu" : "Tải lên"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function SettingsTab() {
  const { heThong, soNgayNhac, hoiDapToiDa, suCo } = useBS()
  const [edit, setEdit] = useState<HeThong | "new" | null>(null)
  const [pinOpen, setPinOpen] = useState(false)
  const [ngay, setNgay] = useState<string | null>(null)
  const [cau, setCau] = useState<string | null>(null)
  const luuCau = async () => {
    const n = Number(cau)
    if (!Number.isInteger(n) || n < 0 || n > 10000) return toast.error("Số câu hỏi phải từ 0 đến 10000")
    try {
      await api("/bien-soan/cai-dat", { method: "PUT", body: { hoiDapToiDa: n } })
      toast.success("Đã lưu số câu hỏi tối đa mỗi ngày")
      setCau(null)
      refreshAfterChange()
    } catch (e) {
      handleErr(e)
    }
  }
  const dem = (id: number) => (suCo ?? []).filter((i) => i.heThong.includes(id)).length
  const luuNgay = async () => {
    const n = Number(ngay)
    if (!Number.isInteger(n) || n < 1 || n > 365) return toast.error("Số ngày phải từ 1 đến 365")
    try {
      await api("/bien-soan/cai-dat", { method: "PUT", body: { soNgayNhac: n } })
      toast.success("Đã lưu số ngày nhắc cập nhật")
      setNgay(null)
      refreshAfterChange()
    } catch (e) {
      handleErr(e)
    }
  }
  const nhom = (thuoc: HeThong["thuoc"]) => heThong.filter((h) => h.thuoc === thuoc)
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <Card className="gap-3">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div><CardTitle>Danh mục hệ thống</CardTitle><CardDescription>Hệ thống theo từng tổ máy hiện ở cả H1 và H2</CardDescription></div>
          <Button variant="outline" size="sm" onClick={() => setEdit("new")}><Plus /> Thêm hệ thống</Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          {(["to-may", "chung", "tram", "dap-tran"] as const).map((t) => (
            <div key={t}>
              <h3 className="t-muc mb-1">{THUOC_TEN[t]}</h3>
              <div className="divide-y rounded-lg border">
                {nhom(t).map((h) => (
                  <div key={h.id} className="flex items-center justify-between gap-2 px-3 py-2">
                    <span>{h.ten}</span>
                    <span className="flex items-center gap-2"><span className="text-muted-foreground text-xs">{dem(h.id)} sự cố</span><Button variant="ghost" size="icon-sm" aria-label={`Sửa ${h.ten}`} onClick={() => setEdit(h)}><Pencil /></Button></span>
                  </div>
                ))}
                {nhom(t).length === 0 && <p className="text-muted-foreground px-3 py-2">Chưa có hệ thống</p>}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card className="gap-3 self-start">
        <CardHeader><CardTitle className="t-the">Cài đặt</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          <Field>
            <FieldLabel htmlFor="ngay">Nhắc cập nhật dữ liệu trên điện thoại sau (ngày)</FieldLabel>
            <div className="flex items-center gap-2">
              <Input id="ngay" type="number" min={1} max={365} value={ngay ?? soNgayNhac} onChange={(e) => setNgay(e.target.value)} className="w-24" />
              {ngay !== null && <Button size="sm" onClick={() => void luuNgay()}>Lưu</Button>}
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="cau">Hỏi đáp: số câu hỏi tối đa mỗi ngày (cả ứng dụng)</FieldLabel>
            <div className="flex items-center gap-2">
              <Input id="cau" type="number" min={0} max={10000} value={cau ?? hoiDapToiDa} onChange={(e) => setCau(e.target.value)} className="w-24" />
              {cau !== null && <Button size="sm" onClick={() => void luuCau()}>Lưu</Button>}
            </div>
          </Field>
          <Button variant="outline" size="sm" className="self-start" onClick={() => setPinOpen(true)}><KeyRound /> Đổi mã PIN</Button>
        </CardContent>
      </Card>
      {edit && <SystemDialog h={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
      {pinOpen && <PinDialog onClose={() => setPinOpen(false)} />}
    </div>
  )
}

function SystemDialog({ h, onClose }: { h: HeThong | null; onClose: () => void }) {
  const [ten, setTen] = useState(h?.ten ?? "")
  const [thuoc, setThuoc] = useState<HeThong["thuoc"]>(h?.thuoc ?? "to-may")
  const [thuTu, setThuTu] = useState(h ? String(h.thuTu) : "")
  const [err, setErr] = useState("")
  const save = async () => {
    if (!ten.trim()) return setErr("Cần nhập tên hệ thống")
    try {
      const body = { ten: ten.trim(), thuoc, thuTu: thuTu ? Number(thuTu) : null }
      await api(h ? `/bien-soan/he-thong/${h.id}` : "/bien-soan/he-thong", { method: h ? "PUT" : "POST", body })
      toast.success(h ? "Đã lưu hệ thống" : "Đã thêm hệ thống")
      refreshAfterChange()
      onClose()
    } catch (e) {
      handleErr(e)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{h ? "Sửa hệ thống" : "Thêm hệ thống"}</DialogTitle></DialogHeader>
        <FieldGroup className="gap-4">
          <Field data-invalid={!!err}><FieldLabel htmlFor="ht-ten">Tên hệ thống *</FieldLabel><Input id="ht-ten" value={ten} onChange={(e) => { setTen(e.target.value); setErr("") }} />{err && <FieldError>{err}</FieldError>}</Field>
          <Field>
            <FieldLabel>Thuộc</FieldLabel>
            <Select value={thuoc} onValueChange={(v) => setThuoc(v as HeThong["thuoc"])}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="to-may">Từng tổ máy (H1, H2)</SelectItem><SelectItem value="chung">Chung toàn nhà máy</SelectItem><SelectItem value="tram">Trạm phân phối</SelectItem><SelectItem value="dap-tran">Đập tràn</SelectItem></SelectContent>
            </Select>
          </Field>
          <Field><FieldLabel htmlFor="ht-tt">Thứ tự hiện</FieldLabel><Input id="ht-tt" type="number" value={thuTu} onChange={(e) => setThuTu(e.target.value)} className="w-24" /><FieldDescription>Số nhỏ hiện trước. Để trống thì xếp cuối.</FieldDescription></Field>
        </FieldGroup>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button onClick={() => void save()}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PinDialog({ onClose }: { onClose: () => void }) {
  const [cu, setCu] = useState("")
  const [moi, setMoi] = useState("")
  const [err, setErr] = useState("")
  const save = async () => {
    try {
      await api("/bien-soan/doi-pin", { body: { pinCu: cu, pinMoi: moi } })
      toast.success("Đã đổi mã PIN")
      onClose()
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setErr(e.message)
      else handleErr(e)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader><DialogTitle>Đổi mã PIN biên soạn</DialogTitle><DialogDescription>Mã PIN dùng chung cho mọi người biên soạn.</DialogDescription></DialogHeader>
        <FieldGroup className="gap-3">
          <Field><FieldLabel htmlFor="p1">Mã PIN hiện tại</FieldLabel><Input id="p1" type="password" value={cu} onChange={(e) => { setCu(e.target.value); setErr("") }} /></Field>
          <Field data-invalid={!!err}><FieldLabel htmlFor="p2">Mã PIN mới (ít nhất 4 ký tự)</FieldLabel><Input id="p2" type="password" value={moi} onChange={(e) => { setMoi(e.target.value); setErr("") }} />{err && <FieldError>{err}</FieldError>}</Field>
        </FieldGroup>
        <DialogFooter><Button variant="outline" onClick={onClose}>Hủy</Button><Button disabled={!cu || !moi} onClick={() => void save()}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

