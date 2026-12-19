import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, ChevronRight, CloudUpload, Ellipsis, Download, FileText, FileType2, MousePointerClick, Search, Trash2, TriangleAlert, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { api, getPhien } from "./api"
import { PdfViewer } from "./PdfViewer"
import { Khoi, dongNho } from "./TrangDau"

type ToMayBC = "dn3-h1" | "dn3-h2" | "dn4-h1" | "dn4-h2" | "chung" | "khac"
const TO_MAY_BC: { id: ToMayBC; label: string }[] = [
  { id: "dn3-h1", label: "ĐN3 – H1" },
  { id: "dn3-h2", label: "ĐN3 – H2" },
  { id: "dn4-h1", label: "ĐN4 – H1" },
  { id: "dn4-h2", label: "ĐN4 – H2" },
  { id: "chung", label: "Trạm 220kV" },
  { id: "khac", label: "Khác" },
]

type PhanHeBC = "to-may" | "chung" | "tram" | "dap-tran"
const PHAN_HE_BC: { id: PhanHeBC; label: string }[] = [
  { id: "to-may", label: "Tổ máy" },
  { id: "chung", label: "Hệ thống chung" },
  { id: "tram", label: "Trạm phân phối" },
  { id: "dap-tran", label: "Đập tràn" },
]
const TO_MAY_CHON = TO_MAY_BC.slice(0, 4) // ĐN3 – H1 … ĐN4 – H2

type BaoCaoSuCo = {
  id: number
  ten: string
  soVanBan: string | null
  ngayBaoCao: string | null // dd/mm/yyyy
  ngayXayRa: string | null
  thietBi: string | null
  nhaMay: "ĐN3" | "ĐN4" | null
  toMay: ToMayBC[]
  phanHe: PhanHeBC[]
  loai: "pdf" | "docx"
  tenFile: string
  kichThuoc: number
  soTrang: number | null
  coChu: boolean
  nguoiTai: string | null
  ngayTai: string
  canBoSung: boolean
}
type ChiTietBC = BaoCaoSuCo & { html: string | null }
type KetQuaTai = { file: string; trangThai: "da-luu" | "trung" | "khong-nhan"; lyDo?: string; id?: number }

const nam = (d: string | null) => d?.slice(6) ?? ""
const thang = (d: string | null) => (d ? String(Number(d.slice(3, 5))) : "")
const nhanToMay = (ids: ToMayBC[]) => ids.filter((id) => TO_MAY_CHON.some((t) => t.id === id)).map((id) => TO_MAY_BC.find((t) => t.id === id)?.label).join(", ")
const nhanPhanHe = (ids: PhanHeBC[]) => ids.map((id) => PHAN_HE_BC.find((t) => t.id === id)?.label).join(", ")
/** dd/mm/yyyy -> yyyymmdd để xếp; chưa có ngày thì rỗng */
/** Thiếu gì: "Thiếu ngày", "Thiếu phân hệ", hoặc cả hai */
const thieuGi = (b: BaoCaoSuCo) => {
  const t = [!b.ngayXayRa && "ngày", b.phanHe.length === 0 && "phân hệ"].filter(Boolean)
  return t.length ? `Thiếu ${t.join(", ")}` : ""
}
const khoaNgay = (d: string | null) => (d ? d.slice(6) + d.slice(3, 5) + d.slice(0, 2) : "")
const fileUrl = (id: number, tai = false) => `/api/bao-cao/${id}/file${tai ? "?tai=1" : ""}`

/** Tìm theo nội dung trên máy chủ, đợi người dùng ngừng gõ một chút */
function useTim(q: string) {
  const [ids, setIds] = useState<number[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    const s = q.trim()
    if (!s) { setIds(null); setErr(null); return }
    let alive = true
    setBusy(true)
    const t = setTimeout(() => {
      api<{ ketQua: number[] }>(`/bao-cao/tim?q=${encodeURIComponent(s)}`).then(
        (r) => { if (alive) { setIds(r.ketQua); setErr(null) } },
        (e: Error) => alive && setErr(e.message),
      ).finally(() => alive && setBusy(false))
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [q])
  return { ids, busy, err }
}

export function BaoCao() {
  const [ds, setDs] = useState<BaoCaoSuCo[] | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [q, setQ] = useState("")
  const [locThoiGian, setLocThoiGian] = useState("") // "" | "2025" | "2025-9"
  const [locPhanHe, setLocPhanHe] = useState("") // "" | phân hệ | "tm:dn3-h1"
  const [chiCanBoSung, setChiCanBoSung] = useState(false)
  // mở từ Tra cứu chung: đúng báo cáo đã bấm
  const [id, setId] = useState<number | null>(() => { const x = sessionStorage.getItem("bao-cao-mo"); sessionStorage.removeItem("bao-cao-mo"); return x ? Number(x) : null })
  const [taiLen, setTaiLen] = useState(false)
  const tk = useTim(q)

  const tai = useCallback(() => {
    setLoi(null)
    api<BaoCaoSuCo[]>("/bao-cao").then(setDs, (e: Error) => setLoi(e.message))
  }, [])
  useEffect(() => { tai() }, [tai])

  // năm có báo cáo, mỗi năm kèm các tháng có báo cáo (mới nhất trước)
  const thoiGian = useMemo(() => {
    const m = new Map<string, Set<number>>()
    for (const b of ds ?? []) if (b.ngayXayRa) { const n = nam(b.ngayXayRa); if (!m.has(n)) m.set(n, new Set()); m.get(n)!.add(Number(thang(b.ngayXayRa))) }
    return [...m].sort((a, b) => b[0].localeCompare(a[0])).map(([n, t]) => ({ nam: n, thang: [...t].sort((a, b) => b - a) }))
  }, [ds])
  const list = useMemo(() => {
    let xs = ds ?? []
    if (tk.ids) {
      const thuTu = new Map(tk.ids.map((x, i) => [x, i]))
      xs = xs.filter((b) => thuTu.has(b.id)).sort((a, b) => thuTu.get(a.id)! - thuTu.get(b.id)!)
    } else {
      // mới nhất lên đầu, báo cáo chưa có ngày xuống cuối
      xs = [...xs].sort((a, b) => (!a.ngayXayRa ? 1 : 0) - (!b.ngayXayRa ? 1 : 0) || khoaNgay(b.ngayXayRa).localeCompare(khoaNgay(a.ngayXayRa)) || b.id - a.id)
    }
    const [lnNam, lnThang] = locThoiGian.split("-")
    return xs.filter((b) =>
      (!lnNam || nam(b.ngayXayRa) === lnNam) &&
      (!lnThang || thang(b.ngayXayRa) === lnThang) &&
      (!locPhanHe || (locPhanHe.startsWith("tm:") ? b.toMay.includes(locPhanHe.slice(3) as ToMayBC) : b.phanHe.includes(locPhanHe as PhanHeBC))) &&
      (!chiCanBoSung || b.canBoSung))
  }, [ds, tk.ids, locThoiGian, locPhanHe, chiCanBoSung])
  const soCanBoSung = (ds ?? []).filter((b) => b.canBoSung).length
  const cur = ds?.find((b) => b.id === id) ?? null

  const daSua = (b: BaoCaoSuCo) => setDs((xs) => xs?.map((x) => (x.id === b.id ? b : x)) ?? null)
  const daXoa = (bid: number) => { setDs((xs) => xs?.filter((x) => x.id !== bid) ?? null); setId(null) }

  return (
    <div className="grid gap-6 lg:grid-cols-[470px_minmax(0,960px)]">
      <div className={cn("flex min-w-0 flex-col gap-3", cur && "hidden lg:flex")}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[20px] leading-tight font-semibold">Báo cáo sự cố{ds && <span className="text-[15px] font-normal text-[#64748B]"> · {ds.length}</span>}</h2>
          <Button onClick={() => setTaiLen(true)}><Upload /> Tải báo cáo lên</Button>
        </div>
        <InputGroup className="h-12">
          <InputGroupAddon><Search /></InputGroupAddon>
          <InputGroupInput className="text-base" placeholder="Tìm tên, thiết bị, nội dung…" value={q} onChange={(e) => setQ(e.target.value)} />
          {tk.busy && <InputGroupAddon align="inline-end"><Spinner /></InputGroupAddon>}
          {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
        </InputGroup>
        <div className="grid grid-cols-2 gap-2">
          <NativeSelect className="w-full" aria-label="Năm" value={locThoiGian} onChange={(e) => setLocThoiGian(e.target.value)}>
            <NativeSelectOption value="">Mọi năm</NativeSelectOption>
            {thoiGian.map((n) => <NativeSelectOption key={n.nam} value={n.nam}>Năm {n.nam}</NativeSelectOption>)}
          </NativeSelect>
          <NativeSelect className="w-full" aria-label="Phân hệ" value={locPhanHe} onChange={(e) => setLocPhanHe(e.target.value)}>
            <NativeSelectOption value="">Mọi phân hệ</NativeSelectOption>
            <NativeSelectOption value="to-may">Tổ máy (tất cả)</NativeSelectOption>
            {TO_MAY_CHON.map((t) => <NativeSelectOption key={t.id} value={`tm:${t.id}`}>{"\u00A0\u00A0\u00A0"}{t.label}</NativeSelectOption>)}
            {PHAN_HE_BC.slice(1).map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.label}</NativeSelectOption>)}
          </NativeSelect>
        </div>
        {(soCanBoSung > 0 || chiCanBoSung) && (
          <div className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-[13px]", chiCanBoSung ? "border-[#F59E0B] bg-[#FFFBEB]" : "border-[#FDE68A] bg-[#FFFDF5]")}>
            <TriangleAlert className="size-4 shrink-0 text-[#D97706]" />
            <span className="min-w-0 flex-1 text-[#78350F]">{soCanBoSung} báo cáo chưa có ngày hoặc phân hệ</span>
            <button type="button" className="shrink-0 cursor-pointer font-medium whitespace-nowrap text-[#B45309] hover:underline" aria-pressed={chiCanBoSung} onClick={() => setChiCanBoSung((v) => !v)}>
              {chiCanBoSung ? "Xem tất cả" : "Bổ sung ngay →"}
            </button>
          </div>
        )}
        {ds && <div className="text-muted-foreground -mt-1 text-right text-[13px]">{list.length === ds.length ? `${list.length} báo cáo` : `${list.length} / ${ds.length} báo cáo`}</div>}
        {tk.err && <Alert variant="destructive"><AlertDescription>{tk.err}</AlertDescription></Alert>}
        {loi ? (
          <Alert variant="destructive">
            <AlertTitle>Chưa tải được danh sách báo cáo</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={tai}>Thử lại</Button></AlertDescription>
          </Alert>
        ) : !ds ? (
          <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
        ) : (
          <Card className="gap-0 overflow-hidden py-0">
            {list.length === 0 && (
              <p className="text-muted-foreground p-4 text-[15px]">
                {ds.length === 0 ? "Chưa có báo cáo nào. Bấm \"Tải báo cáo lên\" để thêm." : "Không có báo cáo nào khớp."}
              </p>
            )}
            {list.map((b) => (
              <button key={b.id} type="button" onClick={() => setId(b.id)} aria-current={b.id === id ? "true" : undefined}
                className={cn("flex w-full items-start gap-2.5 border-b px-3 py-2.5 text-left last:border-b-0", b.id === id ? "bg-[#EFF6FF] shadow-[inset_3px_0_0_#0284C7]" : "hover:bg-muted/60")}>
                <IconFile loai={b.loai} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] leading-snug font-medium">{b.ten}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-[#475569]">
                    {[nhanPhanHe(b.phanHe), nhanToMay(b.toMay), b.soVanBan].filter(Boolean).join(" · ")}
                    {chiCanBoSung && b.canBoSung && <Badge className="border-[#FCD34D] bg-[#FEF3C7] px-1.5 py-0 text-[11px] leading-4 text-[#B45309]">{thieuGi(b)}</Badge>}
                  </span>
                </span>
                <span className={cn("shrink-0 pt-0.5 text-[12.5px] tabular-nums", b.ngayXayRa ? "text-[#475569]" : "text-[#94A3B8] italic")}>{b.ngayXayRa ?? "Chưa có ngày"}</span>
                <ChevronRight className="text-muted-foreground mt-0.5 size-4 shrink-0" />
              </button>
            ))}
          </Card>
        )}
      </div>
      <div className={cn("min-w-0", !cur && "hidden lg:block")}>
        {cur ? <ChiTiet key={cur.id} b={cur} onBack={() => setId(null)} onSua={daSua} onXoa={() => daXoa(cur.id)} />
          : <TrangDauBaoCao ds={ds ?? []} onPick={setId} />}
      </div>
      <TaiLen open={taiLen} onOpenChange={setTaiLen}
        onXong={(kq) => { tai(); const luu = kq.find((k) => k.trangThai === "da-luu"); if (luu?.id) setId(luu.id) }}
        onMo={(bid) => { setTaiLen(false); setId(bid) }} />
    </div>
  )
}

/** Khung phải khi chưa chọn báo cáo: hướng dẫn và các báo cáo mới tải lên */
function TrangDauBaoCao({ ds, onPick }: { ds: BaoCaoSuCo[]; onPick: (id: number) => void }) {
  const moi = [...ds].sort((a, b) => b.id - a.id).slice(0, 6)
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3 rounded-xl border border-[#BAE6FD] bg-[#F0F9FF] px-4 py-3">
        <MousePointerClick className="mt-0.5 size-5 shrink-0 text-[#0284C7]" />
        <div className="flex flex-col gap-0.5">
          <p className="text-[15px] font-semibold text-[#0F172A]">Chọn một báo cáo ở danh sách bên trái</p>
          <p className="text-[13.5px] text-[#334155]">Nội dung báo cáo hiện ở đây: đọc ngay trên web, tải bản gốc</p>
        </div>
      </div>
      {moi.length > 0 && (
        <Khoi icon={<CloudUpload className="size-4 text-[#0284C7]" />} tieuDe="Mới tải lên">
          <div className="bg-card divide-y rounded-xl border">
            {moi.map((b) => (
              <button key={b.id} type="button" className={cn(dongNho, "items-center")} onClick={() => onPick(b.id)}>
                <IconFile loai={b.loai} nho />
                <span className="min-w-0 flex-1 font-medium">{b.ten}</span>
                <span className="shrink-0 text-[12.5px] text-[#64748B] tabular-nums">{b.ngayTai}</span>
              </button>
            ))}
          </div>
        </Khoi>
      )}
    </div>
  )
}

/** Biểu tượng loại file: PDF đỏ, Word xanh */
function IconFile({ loai, nho }: { loai: "pdf" | "docx"; nho?: boolean }) {
  const khung = cn("flex shrink-0 items-center justify-center rounded-md", nho ? "size-6" : "mt-0.5 size-7")
  return loai === "pdf"
    ? <span title="PDF" className={cn(khung, "bg-[#FEE2E2] text-[#DC2626]")}><FileText className={nho ? "size-3.5" : "size-4"} /></span>
    : <span title="Word" className={cn(khung, "bg-[#DBEAFE] text-[#2563EB]")}><FileType2 className={nho ? "size-3.5" : "size-4"} /></span>
}

function ChiTiet({ b, onBack, onSua, onXoa }: { b: BaoCaoSuCo; onBack: () => void; onSua: (b: BaoCaoSuCo) => void; onXoa: () => void }) {
  const [ct, setCt] = useState<ChiTietBC | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [f, setF] = useState(b)
  const [luu, setLuu] = useState(false)
  const [hoiXoa, setHoiXoa] = useState(false)
  const [xoa, setXoa] = useState(false)

  useEffect(() => {
    if (b.loai !== "docx") return
    api<ChiTietBC>(`/bao-cao/${b.id}`).then(setCt, (e: Error) => setLoi(e.message))
  }, [b.id, b.loai])

  const doi = JSON.stringify([f.ten, f.soVanBan, f.ngayBaoCao, f.ngayXayRa, f.thietBi, f.toMay, f.phanHe]) !==
    JSON.stringify([b.ten, b.soVanBan, b.ngayBaoCao, b.ngayXayRa, b.thietBi, b.toMay, b.phanHe])
  const bat = (t: ToMayBC) => setF({ ...f, toMay: f.toMay.includes(t) ? f.toMay.filter((x) => x !== t) : [...f.toMay, t] })
  const batPH = (p: PhanHeBC) => setF({ ...f, phanHe: f.phanHe.includes(p) ? f.phanHe.filter((x) => x !== p) : [...f.phanHe, p] })

  const luuLai = async () => {
    setLuu(true)
    try {
      const moi = await api<BaoCaoSuCo>(`/bao-cao/${b.id}`, { method: "PUT", body: { ten: f.ten, soVanBan: f.soVanBan, ngayBaoCao: f.ngayBaoCao, ngayXayRa: f.ngayXayRa, thietBi: f.thietBi, toMay: f.toMay, phanHe: f.phanHe } })
      onSua(moi)
      setF(moi)
      toast.success("Đã lưu thông tin")
    } catch (e) {
      toast.error((e as Error).message)
    } finally { setLuu(false) }
  }
  const xoaHan = async () => {
    setXoa(true)
    try {
      await api(`/bao-cao/${b.id}`, { method: "DELETE" })
      toast.success("Đã xóa báo cáo")
      onXoa()
    } catch (e) {
      toast.error((e as Error).message)
      setXoa(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Button variant="ghost" size="sm" className="self-start lg:hidden" onClick={onBack}><ArrowLeft /> Danh sách báo cáo</Button>
      <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[#64748B]">
        <span>{b.loai === "pdf" ? `PDF${b.soTrang ? ` · ${b.soTrang} trang` : ""}` : "Word (.docx)"}</span>
        <span>· tải lên {b.ngayTai}{b.nguoiTai ? ` bởi ${b.nguoiTai}` : ""}</span>
      </div>
      <h1 className="text-[22px] leading-[1.35] font-bold">{b.ten}</h1>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" asChild><a href={fileUrl(b.id, true)} download={b.tenFile}><Download /> Tải bản gốc</a></Button>
        {/* Xóa chỉ dành cho người đã nhập mã PIN biên soạn, để trong menu ⋯ cho khỏi bấm nhầm */}
        {getPhien() && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Thêm thao tác"><Ellipsis /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem variant="destructive" onSelect={() => setHoiXoa(true)}><Trash2 /> Xóa báo cáo…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {b.canBoSung && (
        <Alert className="border-[#FCD34D] bg-[#FFFBEB]">
          <AlertTitle>Thiếu thông tin</AlertTitle>
          <AlertDescription>{[!b.ngayXayRa && "chưa có ngày xảy ra sự cố", b.phanHe.length === 0 && "chưa chọn phân hệ"].filter(Boolean).join(", ")}. Điền ở phần Thông tin bên dưới rồi bấm Lưu.</AlertDescription>
        </Alert>
      )}
      {!b.coChu && (
        <Alert>
          <AlertTitle>Không tìm được theo nội dung</AlertTitle>
          <AlertDescription>File này là bản scan hoặc bản chụp, ứng dụng không đọc được chữ. Vẫn xem và tải được; các thông tin bên dưới cần tự nhập.</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2 text-[16px] font-bold text-[#1E3A8A]">{b.loai === "pdf" ? <FileText className="size-4" /> : <FileType2 className="size-4" />} Nội dung báo cáo</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3">
          {b.loai === "pdf" ? (
            <PdfViewer url={fileUrl(b.id)} page={1} className="h-[80vh]" />
          ) : (
            <>
              <p className="text-[13px] text-[#475569]">File Word: hiện phần chữ và bảng; ảnh trong file không hiện. Muốn xem đúng bản in thì bấm "Tải bản gốc".</p>
              {loi ? <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>
                : !ct ? <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
                : ct.html ? <div className="noi-dung-word text-[15px] leading-[1.6] [&_h1]:text-[18px] [&_h1]:font-bold [&_h2]:font-bold [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-[14px] [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_td]:align-top [&_th]:border [&_th]:px-2 [&_th]:py-1 [&_ul]:list-disc" dangerouslySetInnerHTML={{ __html: ct.html }} />
                : <p className="text-muted-foreground">Không có chữ để hiện.</p>}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-[16px] font-bold text-[#1E3A8A]">Thông tin</CardTitle></CardHeader>
        <CardContent>
          <FieldGroup className="gap-3">
            <Field><FieldLabel htmlFor="bc-ten">Tên báo cáo</FieldLabel><Input id="bc-ten" value={f.ten} onChange={(e) => setF({ ...f, ten: e.target.value })} /></Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field><FieldLabel htmlFor="bc-xr">Ngày xảy ra sự cố</FieldLabel><Input id="bc-xr" placeholder="dd/mm/yyyy" value={f.ngayXayRa ?? ""} onChange={(e) => setF({ ...f, ngayXayRa: e.target.value || null })} /></Field>
              <Field><FieldLabel htmlFor="bc-so">Số văn bản</FieldLabel><Input id="bc-so" value={f.soVanBan ?? ""} onChange={(e) => setF({ ...f, soVanBan: e.target.value || null })} /></Field>
              <Field><FieldLabel htmlFor="bc-nbc">Ngày báo cáo</FieldLabel><Input id="bc-nbc" placeholder="dd/mm/yyyy" value={f.ngayBaoCao ?? ""} onChange={(e) => setF({ ...f, ngayBaoCao: e.target.value || null })} /></Field>
            </div>
            <Field><FieldLabel htmlFor="bc-tb">Thiết bị (phần tử bị sự cố)</FieldLabel><Input id="bc-tb" value={f.thietBi ?? ""} onChange={(e) => setF({ ...f, thietBi: e.target.value || null })} /></Field>
            <Field>
              <FieldLabel>Phân hệ</FieldLabel>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {PHAN_HE_BC.map((p) => (
                  <label key={p.id} className="flex items-center gap-1.5 whitespace-nowrap text-[14px]"><Checkbox checked={f.phanHe.includes(p.id)} onCheckedChange={() => batPH(p.id)} />{p.label}</label>
                ))}
              </div>
            </Field>
            <Field>
              <FieldLabel>Tổ máy (nếu có)</FieldLabel>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {TO_MAY_CHON.map((t) => (
                  <label key={t.id} className="flex items-center gap-1 whitespace-nowrap text-[14px] tracking-[-0.01em]"><Checkbox checked={f.toMay.includes(t.id)} onCheckedChange={() => bat(t.id)} />{t.label}</label>
                ))}
              </div>
              {b.nhaMay && b.toMay.length === 0 && <p className="text-[13px] text-[#475569]">Ứng dụng đọc được nhà máy {b.nhaMay}, chưa rõ tổ máy nào.</p>}
            </Field>
            <div><Button disabled={!doi || luu || !f.ten.trim()} onClick={luuLai}>{luu && <Spinner />} Lưu</Button></div>
          </FieldGroup>
        </CardContent>
      </Card>

      <AlertDialog open={hoiXoa} onOpenChange={setHoiXoa}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa báo cáo này?</AlertDialogTitle>
            <AlertDialogDescription>"{b.ten}" và file gốc sẽ bị xóa hẳn, không lấy lại được.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={xoa}>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" disabled={xoa} onClick={(e) => { e.preventDefault(); void xoaHan() }}>{xoa && <Spinner />} Xóa hẳn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const TT: Record<KetQuaTai["trangThai"], { nhan: string; tone: string }> = {
  "da-luu": { nhan: "Đã lưu", tone: "text-[#15803D]" },
  trung: { nhan: "Trùng", tone: "text-[#B45309]" },
  "khong-nhan": { nhan: "Không nhận", tone: "text-[#B91C1C]" },
}

/** Tải lên một hoặc nhiều file; hiện kết quả từng file */
function TaiLen({ open, onOpenChange, onXong, onMo }: { open: boolean; onOpenChange: (v: boolean) => void; onXong: (kq: KetQuaTai[]) => void; onMo: (id: number) => void }) {
  const [nguoi, setNguoi] = useState(() => localStorage.getItem("nguoi-tai-bao-cao") ?? "")
  const [busy, setBusy] = useState(false)
  const [kq, setKq] = useState<KetQuaTai[] | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [keo, setKeo] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { if (open) { setKq(null); setLoi(null) } }, [open])

  const gui = async (files: FileList | File[]) => {
    const ds = Array.from(files)
    if (!ds.length) return
    const form = new FormData()
    ds.forEach((f) => form.append("files", f))
    form.append("nguoi", nguoi.trim())
    localStorage.setItem("nguoi-tai-bao-cao", nguoi.trim())
    setBusy(true)
    setLoi(null)
    try {
      const r = await api<{ ketQua: KetQuaTai[] }>("/bao-cao", { form })
      setKq(r.ketQua)
      onXong(r.ketQua)
      const n = r.ketQua.filter((k) => k.trangThai === "da-luu").length
      if (n) toast.success(`Đã lưu ${n} báo cáo`)
    } catch (e) {
      setLoi((e as Error).message)
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Tải báo cáo lên</DialogTitle>
          <DialogDescription>Chọn một hoặc nhiều file PDF hoặc Word (.docx), mỗi file tối đa 30 MB. Ứng dụng tự đọc thông tin và lưu ngay; sửa lại được sau.</DialogDescription>
        </DialogHeader>
        <Field><FieldLabel htmlFor="bc-nguoi">Người tải lên (không bắt buộc)</FieldLabel><Input id="bc-nguoi" value={nguoi} onChange={(e) => setNguoi(e.target.value)} /></Field>
        <input ref={input} type="file" multiple accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={(e) => e.target.files && void gui(e.target.files)} />
        <button type="button" disabled={busy}
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setKeo(true) }}
          onDragLeave={() => setKeo(false)}
          onDrop={(e) => { e.preventDefault(); setKeo(false); void gui(e.dataTransfer.files) }}
          className={cn("rounded-md border border-dashed p-6 text-center text-[15px] text-[#475569]", keo && "border-primary bg-[#EFF6FF]")}>
          {busy ? <><Spinner className="mx-auto mb-2 size-6" />Đang tải lên và đọc file…</> : <><Upload className="mx-auto mb-2 size-6" />Kéo file vào đây hoặc bấm để chọn</>}
        </button>
        {loi && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}
        {kq && (
          <div className="flex max-h-64 flex-col gap-2 overflow-auto">
            {kq.map((k, i) => (
              <div key={i} className="rounded-md border p-2 text-[13px]">
                <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate font-medium">{k.file}</span><span className={cn("shrink-0 font-semibold", TT[k.trangThai].tone)}>{TT[k.trangThai].nhan}</span></div>
                {k.lyDo && <div className="text-[#475569]">{k.lyDo}</div>}
                {k.id && k.trangThai !== "khong-nhan" && <Button size="sm" variant="link" className="h-auto p-0" onClick={() => onMo(k.id!)}>Mở báo cáo</Button>}
              </div>
            ))}
          </div>
        )}
        <DialogFooter><Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>Đóng</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
