import { useMemo, useState } from "react"
import { toast } from "sonner"
import { FileUp, KeyRound, Lock, MoreHorizontal, Pencil, Plus, Printer, QrCode, Search, Sparkles, TriangleAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { ScreenProps } from "@/shell/types"
import { HE_THONG, TAI_LIEU } from "./data"
import { norm } from "./search"
import { openReview, set, updateIncident, useStore } from "./store"
import { TT_LABEL, type Incident, type TrangThai } from "./types"
import { heThongTen, MucBadge, TrangThaiBadge } from "./common"

const PIN = "1234"

function PinGate() {
  const [pin, setPin] = useState("")
  const [err, setErr] = useState("")
  const [sai, setSai] = useState(0)
  const submit = () => {
    if (pin === PIN) return set({ unlocked: true })
    const n = sai + 1
    setSai(n)
    setErr(n >= 5 ? "Sai 5 lần liền. Khóa 5 phút." : `Mã PIN không đúng (còn ${5 - n} lần thử)`)
    setPin("")
  }
  return (
    <Card className="mx-auto mt-8 w-full max-w-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Lock className="size-5" /> Phần biên soạn</CardTitle>
        <CardDescription>Nhập mã PIN của người biên soạn. Bản mẫu dùng mã 1234.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); submit() }}>
          <Field data-invalid={!!err}>
            <FieldLabel htmlFor="pin">Mã PIN</FieldLabel>
            <Input id="pin" type="password" inputMode="numeric" autoFocus value={pin} disabled={sai >= 5} onChange={(e) => setPin(e.target.value)} aria-invalid={!!err} />
            {err && <FieldError>{err}</FieldError>}
          </Field>
          <Button type="submit" disabled={!pin || sai >= 5}>Vào biên soạn</Button>
        </form>
      </CardContent>
    </Card>
  )
}

const flagsLeft = (i: Incident) => (i.flags ?? []).filter((f) => !f.daSoat).length

export function Editor(_: ScreenProps) {
  const { unlocked } = useStore()
  if (!unlocked) return <PinGate />
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Biên soạn</h1>
      <Tabs defaultValue="su-co">
        <TabsList>
          <TabsTrigger value="su-co">Sự cố</TabsTrigger>
          <TabsTrigger value="tai-lieu">Tài liệu gốc</TabsTrigger>
          <TabsTrigger value="qr">Mã QR và cài đặt</TabsTrigger>
        </TabsList>
        <TabsContent value="su-co" className="pt-2"><IncidentsTab /></TabsContent>
        <TabsContent value="tai-lieu" className="pt-2"><DocsTab /></TabsContent>
        <TabsContent value="qr" className="pt-2"><QrTab /></TabsContent>
      </Tabs>
    </div>
  )
}

const ALL = "__all"
function IncidentsTab() {
  const { incidents } = useStore()
  const [q, setQ] = useState("")
  const [tt, setTt] = useState<string>(ALL)
  const [ht, setHt] = useState<string>(ALL)
  const [ai, setAi] = useState(false)
  const [add, setAdd] = useState(false)
  const rows = useMemo(() => {
    const nq = norm(q.trim())
    return incidents.filter((i) =>
      (tt === ALL || (tt === "chu-y" ? flagsLeft(i) > 0 : i.trangThai === tt)) &&
      (ht === ALL || i.heThong === ht) &&
      (!nq || norm(`dieu ${i.dieu} ${i.ten}`).includes(nq)))
  }, [incidents, q, tt, ht])
  const count = (t: TrangThai) => incidents.filter((i) => i.trangThai === t).length
  const chuY = incidents.filter((i) => flagsLeft(i) > 0).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {count("da-duyet")} đã duyệt · {count("nhap")} nháp · {count("het-hieu-luc")} hết hiệu lực
          {chuY > 0 && <> · <button type="button" className="text-amber-700 font-medium underline-offset-2 hover:underline" onClick={() => setTt("chu-y")}>{chuY} sự cố có dòng cần soát</button></>}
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
          <SelectTrigger className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>Mọi hệ thống</SelectItem>
            {HE_THONG.map((h) => <SelectItem key={h.id} value={h.id}>{h.ten}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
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
            {rows.slice(0, 40).map((i) => (
              <TableRow key={i.dieu} className="cursor-pointer" onClick={() => openReview(i.dieu)}>
                <TableCell className="tabular-nums">{i.dieu}</TableCell>
                <TableCell className="whitespace-normal">
                  <div className="font-medium leading-snug">{i.ten}</div>
                  <div className="text-muted-foreground text-xs">{heThongTen(i.heThong)}{i.nguoiDuyet && ` · Duyệt: ${i.nguoiDuyet}, ${i.ngayDuyet}`}</div>
                </TableCell>
                <TableCell><MucBadge muc={i.muc} /></TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <TrangThaiBadge tt={i.trangThai} />
                    {flagsLeft(i) > 0 && <span className="flex items-center gap-1 text-xs text-amber-700"><TriangleAlert className="size-3" />{flagsLeft(i)} dòng cần soát</span>}
                  </div>
                </TableCell>
                <TableCell onClick={(e) => e.stopPropagation()}><RowMenu i={i} /></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {rows.length > 40 && <p className="text-muted-foreground border-t p-3 text-center text-sm">Đang hiện 40 / {rows.length} sự cố. Bản thật có chia trang.</p>}
      </div>
      <AiDialog open={ai} onOpenChange={setAi} />
      <AddDialog open={add} onOpenChange={setAdd} />
    </div>
  )
}

export function RowMenu({ i }: { i: Incident }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Thao tác khác"><MoreHorizontal /></Button></DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => openReview(i.dieu)}><Pencil /> Soát và sửa</DropdownMenuItem>
        {i.trangThai === "da-duyet" && <DropdownMenuItem onSelect={() => { updateIncident(i.dieu, { trangThai: "nhap", nguoiDuyet: undefined, ngayDuyet: undefined }); toast.success(`Đã thu hồi Điều ${i.dieu} về nháp`) }}>Thu hồi về nháp</DropdownMenuItem>}
        {i.trangThai !== "het-hieu-luc" ? (
          <DropdownMenuItem onSelect={() => { updateIncident(i.dieu, { trangThai: "het-hieu-luc" }); toast.success(`Điều ${i.dieu} đã chuyển sang Hết hiệu lực`) }}>Chuyển sang Hết hiệu lực</DropdownMenuItem>
        ) : (
          <DropdownMenuItem onSelect={() => { updateIncident(i.dieu, { trangThai: "nhap" }); toast.success(`Điều ${i.dieu} được dùng lại, đang ở bản nháp`) }}>Dùng lại (về nháp)</DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AiDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [step, setStep] = useState<"chon" | "dang" | "xong">("chon")
  const close = (o: boolean) => { onOpenChange(o); if (!o) setStep("chon") }
  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">AI soạn nháp từ PDF <Badge variant="secondary">Minh họa</Badge></DialogTitle>
          <DialogDescription>AI chỉ chép và sắp xếp lại nội dung có trong quy trình. Bản nháp chưa hiện cho anh em tra cứu cho đến khi được duyệt.</DialogDescription>
        </DialogHeader>
        {step === "chon" && (
          <FieldGroup className="gap-4">
            <Field>
              <FieldLabel>Tài liệu gốc</FieldLabel>
              <Select defaultValue="qt"><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="qt">{TAI_LIEU.maHieu} lần {TAI_LIEU.lan} ({TAI_LIEU.soTrang} trang)</SelectItem></SelectContent></Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field><FieldLabel htmlFor="tu">Từ trang</FieldLabel><Input id="tu" type="number" defaultValue={83} /></Field>
              <Field><FieldLabel htmlFor="den">Đến trang</FieldLabel><Input id="den" type="number" defaultValue={162} /></Field>
            </div>
            <FieldDescription>Chương VII và VIII: xử lý sự cố và tình huống khẩn cấp. Sự cố đã có (cùng số điều) sẽ được bỏ qua.</FieldDescription>
          </FieldGroup>
        )}
        {step === "dang" && (
          <div className="flex flex-col gap-2 py-4">
            <p className="text-sm">Đang đọc trang 118 / 162 · đã soạn 46 sự cố…</p>
            <Progress value={56} />
          </div>
        )}
        {step === "xong" && (
          <div className="flex flex-col gap-2 text-sm">
            <p className="font-medium">Đã soạn 115 bản nháp (Điều 89–195 và 197–204). Không bỏ sót điều nào.</p>
            <p className="text-muted-foreground">Điều 196 là định nghĩa nên không tạo sự cố. 12 bản nháp có dòng cần soát (không thấy trong bản gốc, số liệu không khớp, có thể thiếu bước).</p>
          </div>
        )}
        <DialogFooter>
          {step === "chon" && <><Button variant="outline" onClick={() => close(false)}>Hủy</Button><Button onClick={() => setStep("dang")}><Sparkles /> Bắt đầu soạn</Button></>}
          {step === "dang" && <Button onClick={() => setStep("xong")}>Xem kết quả (minh họa)</Button>}
          {step === "xong" && <Button onClick={() => close(false)}>Xong</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function AddDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { incidents } = useStore()
  const [dieu, setDieu] = useState("")
  const [err, setErr] = useState("")
  const save = () => {
    const n = Number(dieu)
    if (!Number.isInteger(n) || n <= 0) return setErr("Cần nhập số điều")
    if (incidents.some((i) => i.dieu === n)) return setErr(`Điều ${n} của ${TAI_LIEU.maHieu} lần ${TAI_LIEU.lan} đã có`)
    toast.info("Minh họa: bản thật mở trang soạn với bản nháp trống")
    onOpenChange(false)
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); setErr(""); setDieu("") }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thêm sự cố nhập tay</DialogTitle>
          <DialogDescription>Sự cố mới bắt đầu ở bản nháp.</DialogDescription>
        </DialogHeader>
        <FieldGroup className="gap-4">
          <Field><FieldLabel>Tài liệu gốc</FieldLabel><Input disabled value={`${TAI_LIEU.maHieu} lần ${TAI_LIEU.lan}`} /></Field>
          <Field data-invalid={!!err}>
            <FieldLabel htmlFor="dieu">Số điều *</FieldLabel>
            <Input id="dieu" inputMode="numeric" placeholder="Ví dụ 205" value={dieu} aria-invalid={!!err} onChange={(e) => { setDieu(e.target.value); setErr("") }} />
            {err && <FieldError>{err}</FieldError>}
          </Field>
          <Field><FieldLabel htmlFor="ten">Tên sự cố *</FieldLabel><Input id="ten" /></Field>
        </FieldGroup>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button onClick={save}>Tạo bản nháp</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function DocsTab() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end"><Button onClick={() => toast.info("Minh họa: chọn file PDF, nhập mã hiệu, lần ban hành, ngày hiệu lực")}><FileUp /> Tải quy trình PDF lên</Button></div>
      <div className="bg-card rounded-xl border">
        <Table>
          <TableHeader><TableRow><TableHead>Tài liệu</TableHead><TableHead>Lần ban hành</TableHead><TableHead>Hiệu lực</TableHead><TableHead>Số trang</TableHead><TableHead>Sự cố</TableHead></TableRow></TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="whitespace-normal"><div className="font-medium">{TAI_LIEU.maHieu} · {TAI_LIEU.ten}</div><div className="text-muted-foreground text-xs">{TAI_LIEU.file}</div></TableCell>
              <TableCell>{TAI_LIEU.lan}</TableCell>
              <TableCell>{TAI_LIEU.hieuLuc}</TableCell>
              <TableCell>{TAI_LIEU.soTrang}</TableCell>
              <TableCell>115</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function QrTab() {
  const [pinOpen, setPinOpen] = useState(false)
  const units = HE_THONG.filter((h) => h.thuoc === "to-may")
  const chung = HE_THONG.filter((h) => h.thuoc === "chung")
  const labels = [...["H1", "H2"].flatMap((u) => units.map((h) => `${u} – ${h.ten}`)), ...chung.map((h) => `Chung – ${h.ten}`)]
  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
      <Card className="gap-4">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div><CardTitle>Mã QR dán tại thiết bị</CardTitle><CardDescription>{labels.length} mã: mỗi hệ thống của H1, H2 và của nhóm Chung</CardDescription></div>
          <Button onClick={() => toast.info("Minh họa: bản thật mở trang in khổ A4, mỗi trang 12 mã")}><Printer /> In mã QR</Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {labels.slice(0, 8).map((l) => (
            <div key={l} className="flex flex-col items-center gap-2 rounded-lg border p-3 text-center">
              <QrCode className="size-16" strokeWidth={1.2} />
              <span className="text-xs font-medium leading-tight">{l}</span>
            </div>
          ))}
          <div className="text-muted-foreground flex items-center justify-center rounded-lg border border-dashed p-3 text-center text-xs">và {labels.length - 8} mã khác</div>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-4">
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-base">Danh mục hệ thống</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-1 text-sm">
            {HE_THONG.map((h) => (
              <div key={h.id} className="flex items-center justify-between gap-2 py-1">
                <span>{h.ten}</span>
                <span className="flex items-center gap-1"><Badge variant="outline">{h.thuoc === "chung" ? "Chung" : "Từng tổ máy"}</Badge><Button variant="ghost" size="icon-sm" aria-label="Sửa" onClick={() => toast.info("Minh họa: sửa tên, thuộc tổ máy hay nhóm Chung")}><Pencil /></Button></span>
              </div>
            ))}
            <Button variant="outline" size="sm" className="mt-2 self-start" onClick={() => toast.info("Minh họa: thêm hệ thống")}><Plus /> Thêm hệ thống</Button>
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-base">Cài đặt</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-3 text-sm">
            <Field><FieldLabel htmlFor="ngay">Nhắc cập nhật dữ liệu trên điện thoại sau (ngày)</FieldLabel><Input id="ngay" type="number" defaultValue={7} className="w-24" /></Field>
            <Button variant="outline" size="sm" className="self-start" onClick={() => setPinOpen(true)}><KeyRound /> Đổi mã PIN</Button>
          </CardContent>
        </Card>
      </div>
      <Dialog open={pinOpen} onOpenChange={setPinOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Đổi mã PIN biên soạn</DialogTitle></DialogHeader>
          <FieldGroup className="gap-3">
            <Field><FieldLabel htmlFor="p1">Mã PIN hiện tại</FieldLabel><Input id="p1" type="password" /></Field>
            <Field><FieldLabel htmlFor="p2">Mã PIN mới</FieldLabel><Input id="p2" type="password" /></Field>
          </FieldGroup>
          <DialogFooter><Button variant="outline" onClick={() => setPinOpen(false)}>Hủy</Button><Button onClick={() => { setPinOpen(false); toast.success("Đã đổi mã PIN (minh họa)") }}>Lưu</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
