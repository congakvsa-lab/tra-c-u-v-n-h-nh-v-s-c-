import { useMemo, useState } from "react"
import { ChevronRight, Download, FileText, FileType2, Search, Trash2, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { bo_dau } from "./text"
import { BAO_CAO, TO_MAY_BC, canBoSung, type BaoCaoSuCo, type ToMayBC } from "./mockBaoCao"

const nam = (d: string | null) => d?.slice(6) ?? ""
const thang = (d: string | null) => (d ? String(Number(d.slice(3, 5))) : "")
const nhanToMay = (ids: ToMayBC[]) => ids.map((id) => TO_MAY_BC.find((t) => t.id === id)?.label).join(", ")

function khop(b: BaoCaoSuCo, q: string) {
  const chu = [b.ten, b.soVanBan, b.thietBi, ...b.noiDung.flatMap((n) => [n.tieuDe ?? "", ...n.doan])].join(" ")
  return bo_dau(chu).includes(bo_dau(q.trim()))
}

/** Báo cáo sự cố: GIAO DIỆN MẪU, dữ liệu giả trong mockBaoCao.ts (chưa nối máy chủ) */
export function BaoCao() {
  const [ds, setDs] = useState<BaoCaoSuCo[]>(BAO_CAO)
  const [q, setQ] = useState("")
  const [locNam, setLocNam] = useState("")
  const [locThang, setLocThang] = useState("")
  const [locToMay, setLocToMay] = useState("")
  const [chiCanBoSung, setChiCanBoSung] = useState(false)
  const [id, setId] = useState<number | null>(1)
  const [taiLen, setTaiLen] = useState(false)

  const cacNam = [...new Set(ds.map((b) => nam(b.ngayXayRa)).filter(Boolean))].sort().reverse()
  const list = useMemo(() => ds.filter((b) =>
    (!q.trim() || khop(b, q)) &&
    (!locNam || nam(b.ngayXayRa) === locNam) &&
    (!locThang || thang(b.ngayXayRa) === locThang) &&
    (!locToMay || b.toMay.includes(locToMay as ToMayBC)) &&
    (!chiCanBoSung || canBoSung(b))), [ds, q, locNam, locThang, locToMay, chiCanBoSung])
  const soCanBoSung = ds.filter(canBoSung).length
  const cur = ds.find((b) => b.id === id) ?? null
  const sua = (b: BaoCaoSuCo) => setDs((xs) => xs.map((x) => (x.id === b.id ? b : x)))

  return (
    <div className="flex flex-col gap-4">
      <Alert><AlertTitle>Giao diện mẫu</AlertTitle><AlertDescription>Trang này đang dùng dữ liệu thử để bạn duyệt cách trình bày. Tải lên, đọc file và tải bản gốc là minh họa, sẽ làm thật sau khi đặc tả được duyệt.</AlertDescription></Alert>
      <div className="grid gap-6 lg:grid-cols-[370px_minmax(0,960px)]">
        <div className="flex min-w-0 flex-col gap-3">
          <InputGroup className="h-12">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput className="text-base" placeholder="Tìm tên, thiết bị, nội dung…" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
          </InputGroup>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[20px] leading-tight font-semibold">Báo cáo sự cố</h2>
            <Button onClick={() => setTaiLen(true)}><Upload /> Tải báo cáo lên</Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <NativeSelect aria-label="Năm" value={locNam} onChange={(e) => setLocNam(e.target.value)}>
              <NativeSelectOption value="">Mọi năm</NativeSelectOption>
              {cacNam.map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect aria-label="Tháng" value={locThang} onChange={(e) => setLocThang(e.target.value)}>
              <NativeSelectOption value="">Mọi tháng</NativeSelectOption>
              {Array.from({ length: 12 }, (_, i) => <NativeSelectOption key={i} value={String(i + 1)}>Tháng {i + 1}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect aria-label="Tổ máy" value={locToMay} onChange={(e) => setLocToMay(e.target.value)}>
              <NativeSelectOption value="">Mọi tổ máy</NativeSelectOption>
              {TO_MAY_BC.map((t) => <NativeSelectOption key={t.id} value={t.id}>{t.label}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          <div className="flex items-center gap-2 text-[13px]">
            <Button size="sm" variant={chiCanBoSung ? "default" : "outline"} className="h-auto rounded-full px-2.5 py-1" onClick={() => setChiCanBoSung((v) => !v)}>Cần bổ sung ({soCanBoSung})</Button>
            <span className="text-muted-foreground ml-auto">{list.length} báo cáo</span>
          </div>
          <Card className="gap-0 overflow-hidden py-0">
            {list.length === 0 && <p className="text-muted-foreground p-4 text-[15px]">Không có báo cáo nào khớp.</p>}
            {list.map((b) => (
              <button key={b.id} type="button" onClick={() => setId(b.id)}
                className={cn("flex w-full items-center gap-2 border-b px-3 py-2 text-left last:border-b-0", b.id === id ? "bg-[#EFF6FF] shadow-[inset_3px_0_0_#1D56B8]" : "hover:bg-muted/60")}>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] text-[#64748B]">
                    <span>{b.ngayXayRa ?? "Chưa có ngày"}</span>
                    {b.soVanBan && <span>· {b.soVanBan}</span>}
                    <span className="uppercase">· {b.loai === "pdf" ? "PDF" : "Word"}</span>
                    {canBoSung(b) && <Badge className="border-[#FCD34D] bg-[#FEF3C7] px-1.5 py-0 text-[11px] leading-4 text-[#B45309]">Cần bổ sung</Badge>}
                  </span>
                  <span className="mt-0.5 block text-[15px] leading-snug font-medium">{b.ten}</span>
                  {(b.thietBi || b.toMay.length > 0) && <span className="block text-[13px] text-[#475569]">{[b.thietBi, nhanToMay(b.toMay)].filter(Boolean).join(" · ")}</span>}
                </span>
                <ChevronRight className="text-muted-foreground size-4 shrink-0" />
              </button>
            ))}
          </Card>
        </div>
        <div className="min-w-0">
          {cur ? <ChiTiet key={cur.id} b={cur} onSua={sua} onXoa={() => { setDs((xs) => xs.filter((x) => x.id !== cur.id)); setId(null); toast.success("Đã xóa báo cáo") }} />
            : <p className="text-muted-foreground">Chọn báo cáo</p>}
        </div>
      </div>
      <TaiLenMinhHoa open={taiLen} onOpenChange={setTaiLen} />
    </div>
  )
}

function ChiTiet({ b, onSua, onXoa }: { b: BaoCaoSuCo; onSua: (b: BaoCaoSuCo) => void; onXoa: () => void }) {
  const [f, setF] = useState(b)
  const [hoiXoa, setHoiXoa] = useState(false)
  const doi = f !== b
  const bat = (t: ToMayBC) => setF({ ...f, toMay: f.toMay.includes(t) ? f.toMay.filter((x) => x !== t) : [...f.toMay, t] })
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[#64748B]">
        <span>{b.loai === "pdf" ? `PDF · ${b.soTrang} trang` : "Word (.docx)"}</span><span>· tải lên {b.ngayTai}{b.nguoiTai ? ` bởi ${b.nguoiTai}` : ""}</span>
      </div>
      <h1 className="text-[22px] leading-[1.35] font-bold">{b.ten}</h1>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => toast.info(`Minh họa: tải về "${b.tenFile}"`)}><Download /> Tải bản gốc</Button>
        <Button variant="outline" className="text-destructive" onClick={() => setHoiXoa(true)}><Trash2 /> Xóa</Button>
      </div>
      {canBoSung(b) && <Alert className="border-[#FCD34D] bg-[#FFFBEB]"><AlertTitle>Cần bổ sung</AlertTitle><AlertDescription>{[!b.ngayXayRa && "chưa có ngày xảy ra sự cố", b.toMay.length === 0 && "chưa chọn tổ máy"].filter(Boolean).join(", ")}. Điền ở phần Thông tin bên dưới rồi bấm Lưu.</AlertDescription></Alert>}
      {!b.coChu && <Alert><AlertTitle>Không tìm được theo nội dung</AlertTitle><AlertDescription>File này là bản scan hoặc bản chụp, ứng dụng không đọc được chữ. Vẫn xem và tải được; các thông tin bên dưới cần tự nhập.</AlertDescription></Alert>}

      <Card>
        <CardHeader><CardTitle className="text-[16px] font-bold text-[#1E3A8A]">Thông tin</CardTitle></CardHeader>
        <CardContent>
          <FieldGroup className="gap-3">
            <Field><FieldLabel>Tên báo cáo</FieldLabel><Input value={f.ten} onChange={(e) => setF({ ...f, ten: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field><FieldLabel>Ngày xảy ra sự cố</FieldLabel><Input placeholder="dd/mm/yyyy" value={f.ngayXayRa ?? ""} onChange={(e) => setF({ ...f, ngayXayRa: e.target.value || null })} /></Field>
              <Field><FieldLabel>Số văn bản</FieldLabel><Input value={f.soVanBan ?? ""} onChange={(e) => setF({ ...f, soVanBan: e.target.value || null })} /></Field>
              <Field><FieldLabel>Ngày báo cáo</FieldLabel><Input placeholder="dd/mm/yyyy" value={f.ngayBaoCao ?? ""} onChange={(e) => setF({ ...f, ngayBaoCao: e.target.value || null })} /></Field>
            </div>
            <Field><FieldLabel>Thiết bị (phần tử bị sự cố)</FieldLabel><Input value={f.thietBi ?? ""} onChange={(e) => setF({ ...f, thietBi: e.target.value || null })} /></Field>
            <Field>
              <FieldLabel>Tổ máy</FieldLabel>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {TO_MAY_BC.map((t) => (
                  <label key={t.id} className="flex items-center gap-2 text-[15px]"><Checkbox checked={f.toMay.includes(t.id)} onCheckedChange={() => bat(t.id)} />{t.label}</label>
                ))}
              </div>
              {b.nhaMay && b.toMay.length === 0 && <p className="text-[13px] text-[#475569]">Ứng dụng đọc được nhà máy {b.nhaMay}, chưa rõ tổ máy nào.</p>}
            </Field>
            <div><Button disabled={!doi} onClick={() => { onSua(f); toast.success("Đã lưu thông tin") }}>Lưu</Button></div>
          </FieldGroup>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-[16px] font-bold text-[#1E3A8A]">{b.loai === "pdf" ? <FileText className="size-4" /> : <FileType2 className="size-4" />} Nội dung báo cáo</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3 text-[15px] leading-[1.6]">
          {b.loai === "pdf" && <p className="rounded-md border border-dashed p-3 text-[13px] text-[#475569]">Minh họa: bản thật hiện trang PDF y như bản in ({b.soTrang} trang, kể cả ảnh và chữ ký). Dưới đây là phần chữ đọc được.</p>}
          {b.loai === "docx" && <p className="rounded-md border border-dashed p-3 text-[13px] text-[#475569]">File Word: hiện phần chữ và bảng; ảnh trong file không hiện. Muốn xem đúng bản in thì bấm "Tải bản gốc".</p>}
          {b.noiDung.length === 0 && <p className="text-muted-foreground">Không có chữ để hiện.</p>}
          {b.noiDung.map((n, i) => (
            <div key={i}>
              {n.tieuDe && <p className="font-semibold">{n.tieuDe}</p>}
              {n.doan.map((d, j) => <p key={j}>{d}</p>)}
            </div>
          ))}
        </CardContent>
      </Card>

      <AlertDialog open={hoiXoa} onOpenChange={setHoiXoa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa báo cáo này?</AlertDialogTitle>
            <AlertDialogDescription>"{b.ten}" và file gốc sẽ bị xóa hẳn, không lấy lại được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" onClick={onXoa}>Xóa hẳn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** Minh họa kết quả một lượt tải lên nhiều file */
function TaiLenMinhHoa({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const kq = [
    { file: "Bao cao su co MBA T1.pdf", tt: "Đã lưu", ghi: "Đọc được tên, ngày xảy ra 03/02/2026, thiết bị MBA T1", tone: "text-[#15803D]" },
    { file: "20251007_KT_Bao cao su co … 232M Dong Nai 4.pdf", tt: "Trùng", ghi: "File này đã có: Báo cáo sự cố đo đếm điện năng điểm đo 232M – NMTĐ Đồng Nai 4", tone: "text-[#B45309]" },
    { file: "Bao cao cu.doc", tt: "Không nhận", ghi: "File .doc đời cũ. Mở bằng Word, chọn Lưu thành .docx rồi tải lại", tone: "text-[#B91C1C]" },
  ]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tải báo cáo lên</DialogTitle>
          <DialogDescription>Chọn một hoặc nhiều file PDF hoặc Word (.docx), mỗi file tối đa 30 MB. Ứng dụng tự đọc thông tin và lưu ngay; sửa lại được sau.</DialogDescription>
        </DialogHeader>
        <div className="rounded-md border border-dashed p-6 text-center text-[15px] text-[#475569]"><Upload className="mx-auto mb-2 size-6" />Kéo file vào đây hoặc bấm để chọn (minh họa)</div>
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-[#64748B]">Ví dụ kết quả sau khi tải 3 file:</p>
          {kq.map((k) => (
            <div key={k.file} className="rounded-md border p-2 text-[13px]">
              <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium">{k.file}</span><span className={cn("shrink-0 font-semibold", k.tone)}>{k.tt}</span></div>
              <div className="text-[#475569]">{k.ghi}</div>
            </div>
          ))}
        </div>
        <DialogFooter><Button onClick={() => onOpenChange(false)}>Đóng</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
