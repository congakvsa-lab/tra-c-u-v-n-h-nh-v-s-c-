import { useState, type ReactNode } from "react"
import { toast } from "sonner"
import { ArrowLeft, Check, CheckCheck, TriangleAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { go, type ScreenProps } from "@/shell/types"
import { cn } from "@/lib/utils"
import { TAI_LIEU } from "./data"
import { updateIncident, useStore } from "./store"
import { FLAG_LABEL, MUC_LABEL, type Buoc, type Flag, type Incident, type Muc } from "./types"
import { heThongTen, PdfPages, TrangThaiBadge } from "./common"
import { RowMenu } from "./Editor"

export function Review(_: ScreenProps) {
  const { dieu, incidents, unlocked } = useStore()
  const i = incidents.find((x) => x.dieu === dieu)
  const [approve, setApprove] = useState(false)
  if (!unlocked) return <div className="flex flex-col items-start gap-3"><p>Cần nhập mã PIN ở phần Biên soạn trước.</p><Button onClick={() => go("bien-soan")}>Đến Biên soạn</Button></div>
  if (!i) return <p>Không tìm thấy sự cố.</p>
  const d = i.detail
  const flags = i.flags ?? []
  const left = flags.filter((f) => !f.daSoat)
  const missing = !d || d.xuLyNgay.length === 0
  const soat = (f: Flag) => updateIncident(i.dieu, { flags: flags.map((x) => (x === f ? { ...x, daSoat: true } : x)) })
  const flagAt = (field: string, index?: number) => flags.filter((f) => f.field === field && f.index === index)
  const FlagBox = ({ field, index }: { field: string; index?: number }) => (
    <>
      {flagAt(field, index).map((f, k) => (
        <div key={k} className={cn("mt-1 flex flex-wrap items-center gap-2 rounded-md px-2 py-1.5 text-xs", f.daSoat ? "bg-muted text-muted-foreground" : "bg-amber-100 text-amber-900")}>
          <TriangleAlert className="size-3.5" />
          <span className="font-medium">{FLAG_LABEL[f.kind]}</span>
          <span>· {f.note}</span>
          {f.daSoat ? <span className="ml-auto flex items-center gap-1"><Check className="size-3" /> Đã soát</span> : <Button size="xs" variant="outline" className="ml-auto" onClick={() => soat(f)}>Đã soát</Button>}
        </div>
      ))}
    </>
  )
  const Lines = ({ field, items }: { field: string; items: string[] }) => (
    <div className="flex flex-col gap-2">
      {items.map((t, k) => (
        <div key={k}>
          <div className="flex gap-2"><span className="text-muted-foreground w-5 pt-2 text-right text-xs tabular-nums">{k + 1}.</span><Textarea rows={2} defaultValue={t} className={cn("min-h-0 text-sm", flagAt(field, k).some((f) => !f.daSoat) && "border-amber-500")} /></div>
          <div className="pl-7"><FlagBox field={field} index={k} /></div>
        </div>
      ))}
      {items.length === 0 && <p className="text-muted-foreground text-sm">Bản gốc không có mục này.</p>}
    </div>
  )
  const StepsEdit = ({ field, steps, cond }: { field: string; steps: Buoc[]; cond?: boolean }) => (
    <div className="flex flex-col gap-3">
      <FlagBox field={field} />
      {steps.map((b, k) => (
        <div key={b.so} className="flex gap-2">
          <span className="bg-primary text-primary-foreground mt-1 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">{b.so}</span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {cond && <Input defaultValue={b.dieuKien ?? ""} placeholder="Điều kiện, ví dụ Nguyên nhân 1 (để trống nếu làm cho mọi trường hợp)" className="h-8 text-xs" />}
            <Textarea rows={3} defaultValue={b.text} className={cn("text-sm", flagAt(field, k).some((f) => !f.daSoat) && "border-amber-500")} />
            <FlagBox field={field} index={k} />
          </div>
        </div>
      ))}
    </div>
  )
  const Block = ({ title, children }: { title: string; children: ReactNode }) => (
    <Card className="gap-3 py-4">
      <CardHeader className="px-4"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  )

  const doApprove = (name: string) => {
    updateIncident(i.dieu, { trangThai: "da-duyet", nguoiDuyet: name, ngayDuyet: "10/12/2026" })
    toast.success(`Đã duyệt Điều ${i.dieu}. Anh em tra cứu thấy ngay khi điện thoại cập nhật.`)
    setApprove(false)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => go("bien-soan")}><ArrowLeft /> Biên soạn</Button>
        <div className="min-w-0 flex-1">
          <div className="text-muted-foreground text-sm">Điều {i.dieu} · {heThongTen(i.heThong)}</div>
          <h1 className="text-xl font-semibold leading-tight">{i.ten}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <TrangThaiBadge tt={i.trangThai} />
            {i.nguoiDuyet && <span className="text-muted-foreground">Duyệt: {i.nguoiDuyet}, {i.ngayDuyet}</span>}
            {left.length > 0 && <Badge className="bg-amber-100 text-amber-900"><TriangleAlert /> {left.length} dòng cần soát</Badge>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => toast.success("Đã lưu nháp")}>Lưu nháp</Button>
          {i.trangThai !== "da-duyet" && i.trangThai !== "het-hieu-luc" && <Button onClick={() => setApprove(true)}><CheckCheck /> Duyệt</Button>}
          <RowMenu i={i} />
        </div>
      </div>

      <div className={"grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"}>
        <div className="flex min-w-0 flex-col gap-4">
          {!d ? (
            <Card className="py-4"><CardContent className="px-4 text-sm">Bản mẫu chỉ minh họa đủ biểu mẫu cho các Điều 89, 98, 112, 121, 133, 169, 187, 188, 197. Mở Điều 188 để xem bản nháp có dòng cần soát.</CardContent></Card>
          ) : (
            <>
              <Block title="Thông tin chung">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field className="sm:col-span-2"><FieldLabel>Tên sự cố</FieldLabel><Input defaultValue={i.ten} /></Field>
                  <Field><FieldLabel>Mức</FieldLabel>
                    <Select defaultValue={i.muc}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>{(Object.keys(MUC_LABEL) as Muc[]).map((m) => <SelectItem key={m} value={m}>{MUC_LABEL[m]}</SelectItem>)}</SelectContent></Select>
                  </Field>
                  <Field><FieldLabel>Hệ thống</FieldLabel><div className="flex flex-wrap gap-1.5 pt-1">{[i.heThong, ...(i.heThongPhu ?? [])].map((h) => <Badge key={h} variant="secondary">{heThongTen(h)}</Badge>)}</div></Field>
                  <Field><FieldLabel>Trang bản gốc</FieldLabel><div className="flex items-center gap-2"><Input defaultValue={i.tu} className="w-20" /> – <Input defaultValue={i.den} className="w-20" /></div></Field>
                  <Field><FieldLabel>Nhóm theo quy trình</FieldLabel><Input defaultValue={i.nhom} /></Field>
                </div>
              </Block>
              <Block title="Tín hiệu báo động"><Textarea rows={3} defaultValue={d.tinHieu.join("\n")} className="font-mono text-xs" /><p className="text-muted-foreground mt-1 text-xs">Mỗi tín hiệu một dòng</p></Block>
              <Block title="Hiện tượng"><Lines field="hienTuong" items={d.hienTuong} /></Block>
              <Block title="Nguyên nhân có thể"><Lines field="nguyenNhan" items={d.nguyenNhan} /></Block>
              <Block title={d.khongTach ? "Xử lý (không chia, giữ thứ tự gốc)" : "Xử lý ngay"}>
                <label className="mb-3 flex items-center gap-2 text-sm"><Checkbox defaultChecked={!!d.khongTach} onCheckedChange={() => toast.info("Minh họa: bật thì gộp mọi bước vào một mục Xử lý")} /> Không chia Xử lý ngay / Xử lý tiếp theo</label>
                <StepsEdit field="xuLyNgay" steps={d.xuLyNgay} cond={d.khongTach} />
              </Block>
              {!d.khongTach && <Block title="Xử lý tiếp theo và kiểm tra"><StepsEdit field="xuLyTiep" steps={d.xuLyTiep} cond /></Block>}
              <Block title="Lưu ý an toàn"><Lines field="luuY" items={d.luuY ?? []} /></Block>
              <Block title="Báo cáo cho"><Textarea rows={3} defaultValue={d.baoCao.join("\n")} className="text-sm" /></Block>
              <Block title="Từ khóa tìm kiếm"><Input defaultValue={(d.tuKhoa ?? []).join(", ")} placeholder="Ví dụ: mất kích từ, loss of excitation" /></Block>
            </>
          )}
        </div>
        <div className="min-w-0 lg:sticky lg:top-4 lg:self-start">
          <div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium">Bản gốc {TAI_LIEU.maHieu} lần {TAI_LIEU.lan}</span><span className="text-muted-foreground text-xs">Minh họa trang PDF</span></div>
          <PdfPages from={i.tu} to={i.den} className="h-[70svh] lg:h-[calc(100svh-120px)]" highlight={i.dieu === 188 ? ["850 mm", "4. Báo Phân xưởng"] : undefined} />
        </div>
      </div>

      <ApproveDialog i={i} open={approve} onOpenChange={setApprove} left={left.length} missing={missing} onApprove={doApprove} />
    </div>
  )
}

function ApproveDialog({ i, open, onOpenChange, left, missing, onApprove }: { i: Incident; open: boolean; onOpenChange: (o: boolean) => void; left: number; missing: boolean; onApprove: (name: string) => void }) {
  const [name, setName] = useState("")
  const blocked = left > 0 || missing
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Duyệt Điều {i.dieu}</DialogTitle>
          <DialogDescription>Sau khi duyệt, sự cố hiện ở phần tra cứu cho mọi người. Có thể thu hồi về nháp bất cứ lúc nào.</DialogDescription>
        </DialogHeader>
        {blocked ? (
          <div className="rounded-md bg-amber-100 p-3 text-sm text-amber-900">
            {left > 0 && <p>Còn {left} dòng cần soát. Hãy đối chiếu với bản gốc và bấm "Đã soát" ở từng dòng.</p>}
            {missing && <p>Thiếu bước xử lý ngay.</p>}
          </div>
        ) : (
          <Field><FieldLabel htmlFor="nguoi">Tên người duyệt *</FieldLabel><Input id="nguoi" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ Trần Văn Bình" /></Field>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>{blocked ? "Đóng" : "Hủy"}</Button>
          {!blocked && <Button disabled={!name.trim()} onClick={() => onApprove(name.trim())}><CheckCheck /> Duyệt</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
