import { useEffect, useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { ArrowDown, ArrowLeft, ArrowUp, Check, CheckCheck, Plus, Save, Trash2, TriangleAlert } from "lucide-react"
import { createContext, useContext } from "react"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { go, type ScreenProps } from "@/shell/types"
import { api, ApiError } from "./api"
import { doiTrangThai, handleErr, replaceSuCo, useBienSoan } from "./bienSoan"
import { PdfViewer } from "./PdfViewer"
import { useStore } from "./store"
import { FLAG_LABEL, MUC_LABEL, MUC_ORDER, type Buoc, type Flag, type HeThong, type Incident, type LuuY, type Muc, type SuCoNhap } from "./types"
import { fmtNgay, TrangThaiBadge } from "./common"
import { RowMenu } from "./Editor"

/** Dấu cần soát của sự cố đang mở (đã lưu) và thao tác "Đã soát" */
const FlagCtx = createContext<{ flags: Flag[]; soat: (f: Flag) => void; stale: boolean }>({ flags: [], soat: () => undefined, stale: false })
const flagsAt = (flags: Flag[], field: string, index: number | null) => flags.filter((f) => f.field === field && f.index === index)
const coDau = (flags: Flag[], field: string, index: number | null) => flagsAt(flags, field, index).some((f) => !f.daSoat)

function FlagBox({ field, index }: { field: string; index: number | null }) {
  const { flags, soat, stale } = useContext(FlagCtx)
  return (
    <>
      {flagsAt(flags, field, index).map((f) => (
        <div key={f.key} className={cn("mt-1 flex flex-wrap items-center gap-2 rounded-md px-2 py-1.5 text-xs", f.daSoat ? "bg-muted text-muted-foreground" : "bg-amber-100 text-amber-900")}>
          <TriangleAlert className="size-3.5" />
          <span className="font-medium">{FLAG_LABEL[f.kind]}</span>
          <span>· {f.note}</span>
          {f.daSoat ? <span className="ml-auto flex items-center gap-1"><Check className="size-3" /> Đã soát</span> : <Button size="xs" variant="outline" className="ml-auto" disabled={stale} title={stale ? "Lưu nháp trước" : undefined} onClick={() => soat(f)}>Đã soát</Button>}
        </div>
      ))}
    </>
  )
}

/** Bản đang soạn: mọi bước trong một danh sách, chia Xử lý ngay / tiếp theo bằng số bước đầu */
type Draft = Omit<SuCoNhap, "xuLyNgay" | "xuLyTiep" | "khongTach"> & {
  buoc: Buoc[]
  soNgayTay: number | null // null: tự tính theo quy tắc
  khongTachTay: boolean | null // null: tự tính
}

/** Xử lý ngay = các bước đứng trước bước có điều kiện đầu tiên */
const soNgayTuTinh = (b: Buoc[]) => {
  const k = b.findIndex((x) => x.dieuKien?.trim())
  return k < 0 ? b.length : k
}
/** Không chia khi sau bước có điều kiện đầu tiên còn bước làm chung */
const khongTachTuTinh = (b: Buoc[]) => {
  const k = b.findIndex((x) => x.dieuKien?.trim())
  return k >= 0 && b.slice(k + 1).some((x) => !x.dieuKien?.trim())
}

function toDraft(i: Incident): Draft {
  const buoc = [...i.xuLyNgay, ...i.xuLyTiep]
  const { xuLyNgay, xuLyTiep, khongTach, ...rest } = i
  const soNgay = khongTach ? buoc.length : xuLyNgay.length
  void xuLyTiep
  return {
    ...rest,
    buoc,
    soNgayTay: khongTach || soNgay === soNgayTuTinh(buoc) ? null : soNgay,
    khongTachTay: khongTach === khongTachTuTinh(buoc) ? null : khongTach,
  }
}
const khongTachCua = (d: Draft) => d.khongTachTay ?? khongTachTuTinh(d.buoc)
const soNgayCua = (d: Draft) => Math.min(d.soNgayTay ?? soNgayTuTinh(d.buoc), d.buoc.length)

function toBody(d: Draft): SuCoNhap {
  const { buoc, soNgayTay, khongTachTay, ...rest } = d
  void soNgayTay
  void khongTachTay
  const khongTach = khongTachCua(d)
  const n = soNgayCua(d)
  const b = buoc.filter((x) => x.text.trim())
  const nn = buoc.slice(0, n).filter((x) => x.text.trim()).length
  return { ...rest, khongTach, xuLyNgay: khongTach ? b : b.slice(0, nn), xuLyTiep: khongTach ? [] : b.slice(nn) }
}

/** Thiếu gì thì chưa duyệt được (R4) */
function conThieu(b: SuCoNhap) {
  return [
    !b.ten.trim() && "tên sự cố",
    !b.dieu && "số điều",
    !b.heThong.length && "hệ thống",
    !b.muc && "mức",
    !b.xuLyNgay.some((x) => x.text.trim()) && "bước xử lý ngay",
    !b.tu && "trang bản gốc",
  ].filter(Boolean) as string[]
}

export function Review(_: ScreenProps) {
  const { id, unlocked } = useStore()
  if (!unlocked) return <div className="flex flex-col items-start gap-3"><p>Cần nhập mã PIN ở phần Biên soạn trước.</p><Button onClick={() => go("bien-soan")}>Đến Biên soạn</Button></div>
  return <ReviewBody id={id} />
}

function ReviewBody({ id }: { id: number | null }) {
  const { suCo, heThong, taiLieu, loading } = useBienSoan()
  const i = suCo?.find((x) => x.id === id)
  if (!suCo) return loading ? <Skeleton className="h-96" /> : <p>Chưa tải được dữ liệu.</p>
  if (!i) return <div className="flex flex-col items-start gap-3"><p>Không tìm thấy sự cố.</p><Button variant="outline" onClick={() => go("bien-soan")}><ArrowLeft /> Biên soạn</Button></div>
  return <Form key={`${i.id}-${i.suaLuc}-${i.trangThai}`} i={i} heThong={heThong} soTrang={taiLieu.find((t) => t.id === i.taiLieuId)?.soTrang} taiLieu={taiLieu} />
}

function Form({ i, heThong, taiLieu, soTrang }: { i: Incident; heThong: HeThong[]; taiLieu: { id: number; maHieu: string; lan: string }[]; soTrang?: number }) {
  const [d, setD] = useState<Draft>(() => toDraft(i))
  const [busy, setBusy] = useState(false)
  const [approve, setApprove] = useState(false)
  const up = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }))
  const body = useMemo(() => toBody(d), [d])
  const dirty = useMemo(() => JSON.stringify(body) !== JSON.stringify(toBody(toDraft(i))), [body, i])
  const daDuyet = i.trangThai === "da-duyet"
  const tl = taiLieu.find((t) => t.id === d.taiLieuId)

  useEffect(() => {
    if (!dirty) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", h)
    return () => window.removeEventListener("beforeunload", h)
  }, [dirty])

  const save = async (duyetLaiBoi?: string) => {
    setBusy(true)
    try {
      const x = await api<Incident>(`/bien-soan/su-co/${i.id}`, { method: "PUT", body: { ...body, duyetLaiBoi } })
      replaceSuCo(x)
      return x
    } catch (e) {
      handleErr(e)
      return null
    } finally {
      setBusy(false)
    }
  }
  const doApprove = async (name: string) => {
    if (daDuyet) {
      if (await save(name)) { toast.success(`Đã lưu và duyệt lại Điều ${d.dieu}`); setApprove(false) }
      return
    }
    if (dirty && !(await save())) return
    setBusy(true)
    try {
      await doiTrangThai(i.id, "duyet", name)
      toast.success(`Đã duyệt Điều ${d.dieu}. Sự cố đã hiện ở phần Tra cứu.`)
      setApprove(false)
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) toast.error(e.message)
      else handleErr(e)
    } finally {
      setBusy(false)
    }
  }

  const n = soNgayCua(d)
  const khongTach = khongTachCua(d)
  const conSoat = (i.dau ?? []).filter((f) => !f.daSoat).length
  const soat = async (f: Flag) => {
    try {
      replaceSuCo(await api<Incident>(`/bien-soan/su-co/${i.id}/da-soat`, { body: { key: f.key } }))
    } catch (e) {
      handleErr(e)
    }
  }
  const thieu = [...conThieu(body), ...(conSoat ? [`${conSoat} dòng cần soát chưa bấm "Đã soát"`] : [])]

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => go("bien-soan")}><ArrowLeft /> Biên soạn</Button>
        <div className="min-w-0 flex-1">
          <div className="text-muted-foreground text-sm">Điều {i.dieu}{tl && ` · ${tl.maHieu} lần ${tl.lan}`}</div>
          <h1 className="text-xl font-semibold leading-tight text-foreground">{i.ten || "(chưa có tên)"}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <TrangThaiBadge tt={i.trangThai} />
            {i.nguoiDuyet && <span className="text-muted-foreground">Duyệt: {i.nguoiDuyet}, {fmtNgay(i.ngayDuyet)}</span>}
            {dirty && <Badge className="bg-amber-100 text-amber-900">Chưa lưu</Badge>}
            {i.doAi && <Badge variant="secondary">AI soạn</Badge>}
            {conSoat > 0 && <Badge className="bg-amber-100 text-amber-900"><TriangleAlert /> {conSoat} dòng cần soát</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {daDuyet ? (
            <Button disabled={!dirty || busy} onClick={() => setApprove(true)}><CheckCheck /> Lưu và duyệt lại</Button>
          ) : (
            <>
              <Button variant="outline" disabled={!dirty || busy} onClick={() => void save().then((x) => x && toast.success("Đã lưu nháp"))}>{busy ? <Spinner /> : <Save />} Lưu nháp</Button>
              {i.trangThai === "nhap" && <Button disabled={busy} onClick={() => setApprove(true)}><CheckCheck /> Duyệt</Button>}
            </>
          )}
          <RowMenu i={i} />
        </div>
      </div>

      {dirty && i.doAi && <p className="text-muted-foreground text-sm">Có thay đổi chưa lưu. Dấu cần soát được kiểm lại sau khi bấm "Lưu nháp".</p>}
      <FlagCtx.Provider value={{ flags: i.dau ?? [], soat: (f) => void soat(f), stale: dirty }}>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-4">
          <Block title="Thông tin chung">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field className="sm:col-span-2"><FieldLabel htmlFor="r-ten">Tên sự cố *</FieldLabel><Input id="r-ten" value={d.ten} onChange={(e) => up({ ten: e.target.value })} /></Field>
              <Field><FieldLabel htmlFor="r-dieu">Số điều *</FieldLabel><Input id="r-dieu" type="number" min={1} value={d.dieu || ""} onChange={(e) => up({ dieu: Number(e.target.value) })} className="w-28" /></Field>
              <Field><FieldLabel>Mức *</FieldLabel>
                <Select value={d.muc ?? ""} onValueChange={(v) => up({ muc: v as Muc })}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Chọn mức" /></SelectTrigger>
                  <SelectContent>{MUC_ORDER.map((m) => <SelectItem key={m} value={m}>{MUC_LABEL[m]}</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel>Trang bản gốc *</FieldLabel>
                <div className="flex items-center gap-2">
                  <Input type="number" min={1} max={soTrang} aria-label="Từ trang" value={d.tu ?? ""} onChange={(e) => up({ tu: e.target.value ? Number(e.target.value) : null })} className="w-24" />
                  –
                  <Input type="number" min={1} max={soTrang} aria-label="Đến trang" value={d.den ?? ""} onChange={(e) => up({ den: e.target.value ? Number(e.target.value) : null })} className="w-24" />
                </div>
              </Field>
              <Field><FieldLabel htmlFor="r-nhom">Nhóm theo quy trình</FieldLabel><Input id="r-nhom" value={d.nhom} onChange={(e) => up({ nhom: e.target.value })} placeholder="Ví dụ III. Nhóm sự cố nặng phần cơ tổ máy" /></Field>
              <Field className="sm:col-span-2">
                <FieldLabel>Hệ thống * (chọn một hoặc nhiều)</FieldLabel>
                <div className="grid gap-x-4 gap-y-1.5 pt-1 sm:grid-cols-2">
                  {heThong.map((h) => (
                    <label key={h.id} className="flex items-center gap-2 text-sm">
                      <Checkbox checked={d.heThong.includes(h.id)} onCheckedChange={(v) => up({ heThong: v ? [...d.heThong, h.id] : d.heThong.filter((x) => x !== h.id) })} />
                      {h.ten}{h.thuoc !== "to-may" && <span className="text-muted-foreground text-xs">({h.thuoc === "chung" ? "Chung" : "Trạm"})</span>}
                    </label>
                  ))}
                </div>
              </Field>
            </div>
          </Block>
          <Block title="Tín hiệu báo động">
            <Textarea rows={4} value={d.tinHieu.join("\n")} onChange={(e) => up({ tinHieu: e.target.value.split("\n") })} className="font-mono text-xs" />
            <p className="text-muted-foreground mt-1 text-xs">Mỗi tín hiệu một dòng, giữ nguyên chữ trên màn hình. Mã bảo vệ (ví dụ 87G) cũng ghi ở đây.</p>
            {i.tinHieu.map((t, k) => flagsAt(i.dau ?? [], "tinHieu", k).length > 0 && <div key={k} className="mt-2"><p className="text-xs font-medium">Dòng {k + 1}: <code>{t}</code></p><FlagBox field="tinHieu" index={k} /></div>)}
          </Block>
          <Block title="Hiện tượng"><Lines field="hienTuong" items={d.hienTuong} onChange={(hienTuong) => up({ hienTuong })} /></Block>
          <Block title="Nguyên nhân có thể"><Lines field="nguyenNhan" items={d.nguyenNhan} onChange={(nguyenNhan) => up({ nguyenNhan })} /></Block>
          <Block title={khongTach ? "Xử lý (không chia, giữ thứ tự gốc)" : "Xử lý ngay và Xử lý tiếp theo"}>
            <div className="mb-4 flex flex-col gap-3 rounded-md border p-3">
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={khongTach} onCheckedChange={(v) => up({ khongTachTay: !!v === khongTachTuTinh(d.buoc) ? null : !!v })} />
                Không chia Xử lý ngay / Xử lý tiếp theo
                {d.khongTachTay === null && <span className="text-muted-foreground text-xs">(tự tính)</span>}
              </label>
              {!khongTach && (
                <Field>
                  <FieldLabel>Xử lý ngay gồm</FieldLabel>
                  <Select value={d.soNgayTay === null ? "auto" : String(d.soNgayTay)} onValueChange={(v) => up({ soNgayTay: v === "auto" ? null : Number(v) })}>
                    <SelectTrigger className="w-full sm:w-80"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Tự tính: {soNgayTuTinh(d.buoc)} bước đầu (trước bước có điều kiện)</SelectItem>
                      {d.buoc.map((_, k) => <SelectItem key={k} value={String(k + 1)}>{k + 1} bước đầu</SelectItem>)}
                    </SelectContent>
                  </Select>
                </Field>
              )}
              <FieldDescription>Bước chỉ áp dụng cho một nguyên nhân thì ghi điều kiện, ví dụ "Nguyên nhân 1" hoặc "Nghẹt van".</FieldDescription>
            </div>
            <StepsEdit steps={d.buoc} split={khongTach ? null : n} onChange={(buoc) => up({ buoc })} />
          </Block>
          <Block title="Diễn biến tự động của nhóm"><Lines field="dienBienNhom" items={d.dienBienNhom} onChange={(dienBienNhom) => up({ dienBienNhom })} /></Block>
          <Block title="Lưu ý an toàn"><LuuYEdit items={d.luuY} onChange={(luuY) => up({ luuY })} /></Block>
          <Block title="Báo cáo cho"><Lines field="baoCao" items={d.baoCao} onChange={(baoCao) => up({ baoCao })} placeholder="Ví dụ Điều độ viên Quốc gia (A0)" /></Block>
          <Block title="Từ khóa tìm kiếm">
            <Input value={d.tuKhoa.join(", ")} onChange={(e) => up({ tuKhoa: e.target.value.split(",") })} placeholder="Ví dụ: mất kích từ, loss of excitation" />
            <p className="text-muted-foreground mt-1 text-xs">Cách nhau bằng dấu phẩy. Sự cố khớp từ khóa xếp lên đầu kết quả tìm.</p>
          </Block>
        </div>
        <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <div className="mb-2 text-sm font-medium">Bản gốc{tl && ` ${tl.maHieu} lần ${tl.lan}`}</div>
          <PdfViewer taiLieuId={d.taiLieuId} page={d.tu || 1} className="h-[70svh] lg:h-[calc(100svh-120px)]" />
        </div>
      </div>
      </FlagCtx.Provider>

      {approve && <ApproveDialog dieu={d.dieu} lai={daDuyet} thieu={thieu} busy={busy} onClose={() => setApprove(false)} onApprove={(n) => void doApprove(n)} />}
    </div>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  )
}

const move = <T,>(a: T[], k: number, by: number) => {
  const b = [...a]
  const [x] = b.splice(k, 1)
  b.splice(k + by, 0, x)
  return b
}

/** Danh sách đánh số: mỗi dòng một ô */
function Lines({ field, items, onChange, placeholder }: { field: string; items: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const { flags } = useContext(FlagCtx)
  return (
    <div className="flex flex-col gap-2">
      {items.map((t, k) => (
        <div key={k}>
          <div className="flex gap-2">
            <span className="text-muted-foreground w-5 pt-2 text-right text-xs tabular-nums">{k + 1}.</span>
            <Textarea rows={2} value={t} placeholder={placeholder} onChange={(e) => onChange(items.map((x, j) => (j === k ? e.target.value : x)))} className={cn("min-h-0 text-sm", coDau(flags, field, k) && "border-amber-500")} />
            <Button variant="ghost" size="icon-sm" aria-label="Xóa dòng" onClick={() => onChange(items.filter((_, j) => j !== k))}><Trash2 /></Button>
          </div>
          <div className="pr-9 pl-7"><FlagBox field={field} index={k} /></div>
        </div>
      ))}
      {items.length === 0 && <p className="text-muted-foreground text-sm">Chưa có. Bản gốc không có mục này thì để trống.</p>}
      <Button variant="outline" size="sm" className="self-start" onClick={() => onChange([...items, ""])}><Plus /> Thêm dòng</Button>
    </div>
  )
}

function LuuYEdit({ items, onChange }: { items: LuuY[]; onChange: (v: LuuY[]) => void }) {
  const { flags } = useContext(FlagCtx)
  const set = (k: number, p: Partial<LuuY>) => onChange(items.map((x, j) => (j === k ? { ...x, ...p } : x)))
  return (
    <div className="flex flex-col gap-3">
      {items.map((l, k) => (
        <div key={k} className="flex gap-2">
          <span className="text-muted-foreground w-5 pt-2 text-right text-xs tabular-nums">{k + 1}.</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Textarea rows={2} value={l.text} onChange={(e) => set(k, { text: e.target.value })} className={cn("min-h-0 text-sm", coDau(flags, "luuY", k) && "border-amber-500")} />
            <FlagBox field="luuY" index={k} />
            <label className="flex items-center gap-2 text-xs"><Checkbox checked={!!l.boSung} onCheckedChange={(v) => set(k, { boSung: !!v })} /> Bổ sung, không có trong quy trình gốc</label>
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Xóa dòng" onClick={() => onChange(items.filter((_, j) => j !== k))}><Trash2 /></Button>
        </div>
      ))}
      {items.length === 0 && <p className="text-muted-foreground text-sm">Chỉ ghi khi quy trình có, hoặc khi người biên soạn bổ sung.</p>}
      <Button variant="outline" size="sm" className="self-start" onClick={() => onChange([...items, { text: "", boSung: true }])}><Plus /> Thêm lưu ý</Button>
    </div>
  )
}

/** Các bước xử lý theo thứ tự gốc; `split` là số bước thuộc Xử lý ngay (null: không chia) */
function StepsEdit({ steps, split, onChange }: { steps: Buoc[]; split: number | null; onChange: (v: Buoc[]) => void }) {
  const { flags } = useContext(FlagCtx)
  const set = (k: number, p: Partial<Buoc>) => onChange(steps.map((x, j) => (j === k ? { ...x, ...p } : x)))
  return (
    <div className="flex flex-col gap-3">
      <FlagBox field="buoc" index={null} />
      {split !== null && <h3 className="text-primary text-sm font-semibold">Xử lý ngay ({split} bước)</h3>}
      {steps.map((b, k) => (
        <div key={k} className="flex flex-col gap-3">
          {split !== null && k === split && <h3 className="text-muted-foreground border-t pt-3 text-sm font-semibold">Xử lý tiếp theo ({steps.length - split} bước)</h3>}
          <div className="flex gap-2">
            <Input type="number" aria-label="Số bước" value={b.so} onChange={(e) => set(k, { so: Number(e.target.value) })} className="h-8 w-14 px-2 text-center text-xs" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <Input value={b.dieuKien ?? ""} onChange={(e) => set(k, { dieuKien: e.target.value })} placeholder="Điều kiện, ví dụ Nguyên nhân 1 (để trống nếu làm cho mọi trường hợp)" className="h-8 text-xs" />
              <Textarea rows={3} value={b.text} onChange={(e) => set(k, { text: e.target.value })} className={cn("text-sm", coDau(flags, "buoc", k) && "border-amber-500")} />
              <FlagBox field="buoc" index={k} />
            </div>
            <div className="flex flex-col">
              <Button variant="ghost" size="icon-sm" aria-label="Lên" disabled={k === 0} onClick={() => onChange(move(steps, k, -1))}><ArrowUp /></Button>
              <Button variant="ghost" size="icon-sm" aria-label="Xuống" disabled={k === steps.length - 1} onClick={() => onChange(move(steps, k, 1))}><ArrowDown /></Button>
              <Button variant="ghost" size="icon-sm" aria-label="Xóa bước" onClick={() => onChange(steps.filter((_, j) => j !== k))}><Trash2 /></Button>
            </div>
          </div>
        </div>
      ))}
      {steps.length === 0 && <p className="text-muted-foreground text-sm">Chưa có bước nào.</p>}
      <Button variant="outline" size="sm" className="self-start" onClick={() => onChange([...steps, { so: (steps.at(-1)?.so ?? 0) + 1, text: "" }])}><Plus /> Thêm bước</Button>
    </div>
  )
}

function ApproveDialog({ dieu, lai, thieu, busy, onClose, onApprove }: { dieu: number; lai: boolean; thieu: string[]; busy: boolean; onClose: () => void; onApprove: (name: string) => void }) {
  const [name, setName] = useState("")
  const blocked = thieu.length > 0
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{lai ? `Lưu và duyệt lại Điều ${dieu}` : `Duyệt Điều ${dieu}`}</DialogTitle>
          <DialogDescription>Sau khi duyệt, sự cố hiện ở phần tra cứu cho mọi người. Có thể thu hồi về nháp bất cứ lúc nào.</DialogDescription>
        </DialogHeader>
        {blocked ? (
          <div className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">Chưa duyệt được, còn thiếu: {thieu.join(", ")}.</div>
        ) : (
          <Field><FieldLabel htmlFor="nguoi">Tên người duyệt *</FieldLabel><Input id="nguoi" autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ Trần Văn Bình" /></Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{blocked ? "Đóng" : "Hủy"}</Button>
          {!blocked && <Button disabled={!name.trim() || busy} onClick={() => onApprove(name.trim())}>{busy ? <Spinner /> : <CheckCheck />} Duyệt</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
