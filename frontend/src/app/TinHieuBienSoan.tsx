// Thẻ "Tín hiệu" trong Biên soạn (cần PIN): chọn nhà máy và loại tín hiệu; thêm, sửa, xóa từng dòng; nạp cả bảng từ file PDF
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { FileUp, Pencil, Plus, Search, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { HangNhom, Hl, LOAI_TH, MaChip, NHA_MAY, TrangThai, ViTri, bo } from "./TinHieu"

type Dong = { id: number; nhaMay: string; loai: string; tt: number | null; nhom: string; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma: string }
type Bang = { nhaMay: string; loai: string; nguon: string | null; dong: Dong[] }
type Ngan = { tt: number | null; nhom?: string; tinHieu: string; ma: string }
type XemTruoc = { soDong: number; them: Ngan[]; sua: (Ngan & { cot: string[] })[]; xoa: Ngan[]; giuNguyen: number }
const TEN_COT: Record<string, string> = { tinHieu: "tên", trangThai: "trạng thái", chuThich: "chú thích", viTri: "vị trí", ma: "mã" }
const tenDong = (d: Ngan) => `${d.ma ? d.ma : d.tt != null ? `TT ${d.tt}` : (d.nhom || "dòng")} – ${d.tinHieu}`

function DanhSach({ tieuDe, mau, ds }: { tieuDe: string; mau: string; ds: (Ngan & { cot?: string[] })[] }) {
  if (!ds.length) return null
  return (
    <details className="rounded-md border px-3 py-2">
      <summary className="cursor-pointer font-medium"><span className={mau}>{tieuDe}: {ds.length}</span></summary>
      <ul className="mt-1 max-h-40 space-y-0.5 overflow-y-auto text-[13px]">
        {ds.map((d, i) => <li key={i}>{d.nhom && <span className="text-muted-foreground">{d.nhom} · </span>}TT {d.tt ?? "—"} · {d.tinHieu}{d.ma && ` (${d.ma})`}{d.cot && <span className="text-muted-foreground"> – đổi {d.cot.map((c) => TEN_COT[c] ?? c).join(", ")}</span>}</li>)}
      </ul>
    </details>
  )
}

type Nhap = { id: number | null; nhom: string; tt: string; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma: string }

const tuDong = (d: Dong): Nhap => ({ id: d.id, nhom: d.nhom, tt: d.tt == null ? "" : String(d.tt), tinHieu: d.tinHieu, trangThai: d.trangThai, chuThich: d.chuThich, viTri: d.viTri, ma: d.ma })

export function TinHieuBienSoan() {
  const [nm, setNm] = useState("dn3")
  const [loai, setLoai] = useState("ready")
  const [bang, setBang] = useState<Bang | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [lan, setLan] = useState(0)
  const [sua, setSua] = useState<Nhap | null>(null)
  const [xoa, setXoa] = useState<Dong | null>(null)
  const [nap, setNap] = useState<File | null>(null)
  const [nhomNap, setNhomNap] = useState("")
  const [hoiNhom, setHoiNhom] = useState(false)
  const [xem, setXem] = useState<XemTruoc | null>(null)
  const [loiNap, setLoiNap] = useState<string | null>(null)
  const [nguon, setNguon] = useState("")
  const [dang, setDang] = useState(false)
  const [loiLuu, setLoiLuu] = useState<string | null>(null)
  const chonFile = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState("")
  const thanh = useRef<HTMLDivElement>(null)
  const khung = useRef<HTMLDivElement>(null)
  const [cao, setCao] = useState(56)
  useEffect(() => {
    const el = thanh.current
    if (!el) return
    const ro = new ResizeObserver(() => setCao(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [bang])
  useEffect(() => { if (sua) khung.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }) }, [sua?.id, sua === null])
  const k = bo(q.trim())
  const khop = useMemo(() => {
    if (!bang) return []
    if (!k) return bang.dong
    return bang.dong.filter((d) => bo(`${d.tt ?? ""} ${d.nhom} ${d.tinHieu} ${d.trangThai} ${d.chuThich} ${d.viTri} ${d.ma}`).includes(k))
  }, [bang, k])

  useEffect(() => {
    let song = true
    setBang(null); setLoi(null); setSua(null); setQ("")
    api<Bang>(`/tin-hieu?nhaMay=${nm}&loai=${loai}`).then((b) => { if (song) { setBang(b); setNguon(b.nguon ?? "") } }, (e: Error) => { if (song) setLoi(e.message) })
    return () => { song = false }
  }, [nm, loai, lan])

  const tenBang = `${LOAI_TH.find((x) => x.id === loai)?.ten} – ${NHA_MAY.find((x) => x.id === nm)?.ten}`
  const ttMoi = (nhom = "") => String((bang?.dong.filter((d) => d.nhom === nhom).reduce((m, d) => Math.max(m, d.tt ?? 0), 0) ?? 0) + 1)
  const cacNhom = useMemo(() => [...new Set((bang?.dong ?? []).map((d) => d.nhom).filter(Boolean))], [bang])
  const coNhom = cacNhom.length > 0

  const luu = async () => {
    if (!sua || !bang) return
    setDang(true); setLoiLuu(null)
    const body = { nhaMay: nm, loai, nhom: sua.nhom.trim(), tt: sua.tt ? Number(sua.tt) : null, tinHieu: sua.tinHieu, trangThai: sua.trangThai, chuThich: sua.chuThich, viTri: sua.viTri, ma: sua.ma }
    try {
      const d = sua.id
        ? await api<Dong>(`/bien-soan/tin-hieu/${sua.id}`, { method: "PUT", body })
        : await api<Dong>("/bien-soan/tin-hieu", { body })
      setSua(null)
      setLan((x) => x + 1)  // tải lại để dòng đứng đúng chỗ trong nhóm
      toast.success(`Đã lưu ${tenDong(d)}`)
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDang(false) }
  }
  const xoaHan = async () => {
    if (!xoa || !bang) return
    setDang(true)
    try {
      await api(`/bien-soan/tin-hieu/${xoa.id}`, { method: "DELETE" })
      const da = xoa
      setBang((b) => b && { ...b, dong: b.dong.filter((x) => x.id !== da.id) })
      setXoa(null)
      toast.success(`Đã xóa ${tenDong(da)}`, {
        duration: 8000,
        action: { label: "Hoàn tác", onClick: () => {
          api<Dong>("/bien-soan/tin-hieu", { body: { nhaMay: da.nhaMay, loai: da.loai, nhom: da.nhom, tt: da.tt, tinHieu: da.tinHieu, trangThai: da.trangThai, chuThich: da.chuThich, viTri: da.viTri, ma: da.ma } })
            .then(() => { toast.success(`Đã lấy lại ${tenDong(da)}`); setLan((x) => x + 1) }, (e: Error) => toast.error(e.message))
        } },
      })
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }
  const luuNguon = async () => {
    try {
      await api("/bien-soan/tin-hieu-nguon", { method: "PUT", body: { nhaMay: nm, loai, nguon } })
      if (bang) setBang({ ...bang, nguon: nguon.trim() || null })
      toast.success("Đã lưu tên tài liệu")
    } catch (e) { toast.error((e as Error).message) }
  }
  const chon = async (f: File) => {
    setNap(f); setXem(null); setLoiNap(null); setDang(true)
    const form = new FormData()
    form.append("nhaMay", nm); form.append("loai", loai); form.append("nhom", nhomNap.trim()); form.append("file", f)
    try { setXem(await api<XemTruoc>("/bien-soan/tin-hieu-nap-xem", { form })) }
    catch (e) { setLoiNap((e as Error).message) } finally { setDang(false) }
  }
  const napHan = async () => {
    if (!nap) return
    setDang(true)
    const form = new FormData()
    form.append("nhaMay", nm); form.append("loai", loai); form.append("nhom", nhomNap.trim()); form.append("file", nap)
    try {
      const r = await api<{ soDong: number }>("/bien-soan/tin-hieu-nap", { form })
      toast.success(`Đã nạp ${r.soDong} tín hiệu từ ${nap.name}`)
      setNap(null); setXem(null)
      setLan((x) => x + 1)
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }

  return (
    <Card className="overflow-visible">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <CardTitle className="text-base">Bảng tín hiệu tổ máy</CardTitle>
          <CardDescription>Sửa ở đây thì trang Tài liệu thiết bị → Tín hiệu tổ máy đổi theo ngay.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <NativeSelect aria-label="Nhà máy" value={nm} onChange={(e) => setNm(e.target.value)}>
            {NHA_MAY.map((x) => <NativeSelectOption key={x.id} value={x.id}>{x.ten}</NativeSelectOption>)}
          </NativeSelect>
          <NativeSelect aria-label="Loại tín hiệu" value={loai} onChange={(e) => setLoai(e.target.value)}>
            {LOAI_TH.map((x) => <NativeSelectOption key={x.id} value={x.id}>{x.ten}</NativeSelectOption>)}
          </NativeSelect>
          <Button disabled={!bang} onClick={() => { setLoiLuu(null); setSua({ id: null, nhom: "", tt: ttMoi(), tinHieu: "", trangThai: "Not", chuThich: "", viTri: "", ma: "" }) }}><Plus className="size-4" />Thêm dòng</Button>
          <Button variant="outline" disabled={!bang} onClick={() => { setNhomNap(""); setHoiNhom(true) }}><FileUp className="size-4" />Nạp từ file PDF</Button>
          <input ref={chonFile} type="file" accept="application/pdf,.pdf" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void chon(f) }} />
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
              {nguon.trim() === (bang.nguon ?? "")
                ? <span className="text-muted-foreground pb-2.5 text-[13px]">Đã lưu</span>
                : <Button onClick={() => void luuNguon()}>Lưu tên tài liệu</Button>}
            </div>

            {sua && (
              <div ref={khung} className="bg-muted/40 grid scroll-mt-4 gap-3 rounded-md border p-3 sm:grid-cols-[100px_1fr_140px]">
                <p className="font-semibold sm:col-span-3">{sua.id ? `Sửa tín hiệu ${sua.tt ? `TT ${sua.tt}` : sua.tinHieu}` : "Thêm tín hiệu mới"} · {tenBang}</p>
                <label className="space-y-1 sm:col-span-3"><span className="block text-[13px]">Nhóm (để trống nếu bảng không chia nhóm; chọn nhóm có sẵn hoặc gõ tên nhóm mới)</span>
                  <Input list="ds-nhom-th" value={sua.nhom} onChange={(e) => setSua({ ...sua, nhom: e.target.value, ...(sua.id ? {} : { tt: ttMoi(e.target.value.trim()) }) })} placeholder="Ví dụ Kích từ" />
                  <datalist id="ds-nhom-th">{cacNhom.map((n) => <option key={n} value={n} />)}</datalist></label>
                <label className="space-y-1"><span className="block text-[13px]">TT</span><Input inputMode="numeric" placeholder="Để trống được" value={sua.tt} onChange={(e) => setSua({ ...sua, tt: e.target.value.replace(/\D/g, "") })} /></label>
                <label className="space-y-1"><span className="block text-[13px]">Tín hiệu đáp ứng</span><Input value={sua.tinHieu} onChange={(e) => setSua({ ...sua, tinHieu: e.target.value })} placeholder="Ví dụ GCB open" /></label>
                <label className="space-y-1"><span className="block text-[13px]">Trạng thái</span><Input value={sua.trangThai} onChange={(e) => setSua({ ...sua, trangThai: e.target.value })} placeholder="Ví dụ Not" /></label>
                <label className="space-y-1 sm:col-span-3"><span className="block text-[13px]">Chú thích</span><Input value={sua.chuThich} onChange={(e) => setSua({ ...sua, chuThich: e.target.value })} /></label>
                <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Vị trí làm: dòng đầu là tủ và terminal, mỗi chi tiết một dòng (ví dụ "TỦ LCU1(2)-2 terminal TB-C9" rồi xuống dòng "tách chân 2")</span>
                  <Textarea rows={3} value={sua.viTri} onChange={(e) => setSua({ ...sua, viTri: e.target.value })} /></label>
                <label className="space-y-1"><span className="block text-[13px]">Mã</span><Input value={sua.ma} onChange={(e) => setSua({ ...sua, ma: e.target.value })} placeholder="Ví dụ X051" /></label>
                {loiLuu && <Alert variant="destructive" className="sm:col-span-3"><AlertDescription>{loiLuu}</AlertDescription></Alert>}
                <div className="flex gap-2 sm:col-span-3">
                  <Button onClick={() => void luu()} disabled={dang || !sua.tinHieu.trim()}>{dang && <Spinner />}Lưu</Button>
                  <Button variant="ghost" onClick={() => setSua(null)} disabled={dang}>Hủy</Button>
                </div>
              </div>
            )}

            <div ref={thanh} className="bg-card sticky top-0 z-20 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2">
              <p className="text-[15px] font-semibold">{tenBang} <span className={cn("font-normal", k ? "text-[#0369A1]" : "text-muted-foreground")}>· {k ? `${khop.length} / ${bang.dong.length}` : bang.dong.length} tín hiệu</span></p>
              <InputGroup className="ml-auto h-9 max-w-sm min-w-[240px] flex-1 bg-white">
                <InputGroupAddon><Search /></InputGroupAddon>
                <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm dòng cần sửa: TT, tên, mã, TB-C9…" />
                {q && <InputGroupAddon align="inline-end"><InputGroupButton size="icon-xs" onClick={() => setQ("")} aria-label="Xóa ô tìm"><X /></InputGroupButton></InputGroupAddon>}
              </InputGroup>
            </div>
            {bang.dong.length === 0
              ? <p className="text-muted-foreground py-6 text-center">Bảng này chưa có tín hiệu. Bấm "Thêm dòng" hoặc "Nạp từ file PDF".</p>
              : (
                <table className="w-full table-fixed text-left text-[15px] leading-[1.45]">
                  <thead className="sticky z-10 text-[13px] text-[#1E3A8A] [&_th]:bg-[#EFF6FF] [&_th]:py-2 [&_th]:font-semibold [&_th]:shadow-[inset_0_-1px_0_#BFDBFE]" style={{ top: cao }}>
                    <tr><th className="w-11 pr-2 text-right">TT</th><th className="w-[22%] px-3">Tín hiệu đáp ứng</th><th className="w-[84px] px-2 text-center">Trạng thái</th><th className="w-[22%] px-3">Chú thích</th><th className="px-3">Vị trí làm</th><th className="w-[84px] px-2 text-center">Mã</th><th className="w-[84px]" /></tr>
                  </thead>
                  <tbody className="text-[#334155]">
                    {khop.map((d, i) => (
                      <Fragment key={d.id}>
                      {d.nhom && d.nhom !== khop[i - 1]?.nhom && <HangNhom ten={d.nhom} so={khop.filter((x) => x.nhom === d.nhom).length} cot={7} k={k} />}
                      <tr className={cn("border-b align-top transition-colors last:border-0 hover:bg-[#F0F9FF]", sua?.id === d.id && "bg-[#E0F2FE]")}>
                        <td className="py-1.5 pr-2 text-right text-[#64748B] tabular-nums">{d.tt == null ? <span className="text-[#CBD5E1]">—</span> : <Hl t={String(d.tt)} k={k} />}</td>
                        <td className="px-3 py-1.5 font-semibold break-words text-[#0F172A]"><Hl t={d.tinHieu} k={k} /></td>
                        <td className="px-2 py-1.5 text-center"><TrangThai t={d.trangThai} k={k} /></td>
                        <td className="px-3 py-1.5 break-words"><Hl t={d.chuThich} k={k} /></td>
                        <td className="px-3 py-1.5 break-words"><ViTri s={d.viTri} k={k} /></td>
                        <td className="px-2 py-1.5 text-center">{d.ma ? <MaChip ma={d.ma} k={k} className="text-[14px]" /> : <span className="text-[#94A3B8]">—</span>}</td>
                        <td className="py-0.5 text-right whitespace-nowrap">
                          <Button variant="ghost" size="icon" className="size-8" aria-label="Sửa" title="Sửa dòng này" onClick={() => { setLoiLuu(null); setSua(tuDong(d)) }}><Pencil className="size-4" /></Button>
                          <Button variant="ghost" size="icon" className="text-muted-foreground/60 ml-1 size-8 hover:bg-[#FEE2E2] hover:text-[#B91C1C]" aria-label={`Xóa ${tenDong(d)}`} title="Xóa dòng này" onClick={() => setXoa(d)}><Trash2 className="size-4" /></Button>
                        </td>
                      </tr>
                      </Fragment>
                    ))}
                    {khop.length === 0 && <tr><td colSpan={7} className="text-muted-foreground px-3 py-8 text-center">Không có dòng nào khớp "{q}".</td></tr>}
                  </tbody>
                </table>
              )}
          </>
        )}
      </CardContent>

      <AlertDialog open={!!xoa} onOpenChange={(v) => !v && setXoa(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa {xoa && tenDong(xoa)}?</AlertDialogTitle>
            <AlertDialogDescription>{xoa?.nhom && <>Nhóm {xoa.nhom}, </>}TT {xoa?.tt ?? "—"} trong bảng {tenBang}. Sau khi xóa, bấm "Hoàn tác" trên thông báo (trong 8 giây) để lấy lại.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang}>Không xóa</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-white" disabled={dang} onClick={(e) => { e.preventDefault(); void xoaHan() }}>{dang && <Spinner />}Xóa hẳn</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={hoiNhom} onOpenChange={setHoiNhom}>
        <AlertDialogContent className="sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Nạp từ file PDF vào đâu?</AlertDialogTitle>
            <AlertDialogDescription>
              {coNhom ? "Bảng này chia nhóm. Chọn nhóm mà file thuộc về để chỉ thay nhóm đó; để trống thì file thay cả bảng." : "Để trống thì file thay cả bảng. Gõ tên nhóm nếu muốn file thành một nhóm riêng (ví dụ Kích từ)."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="space-y-1"><span className="block text-[13px]">Nhóm</span>
            <Input list="ds-nhom-nap" value={nhomNap} onChange={(e) => setNhomNap(e.target.value)} placeholder="Để trống: thay cả bảng" autoFocus />
            <datalist id="ds-nhom-nap">{[...new Set(cacNhom.map((n) => n.split(" – ")[0]))].map((n) => <option key={n} value={n} />)}</datalist></label>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setHoiNhom(false); chonFile.current?.click() }}><FileUp className="size-4" />Chọn file PDF</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!nap} onOpenChange={(v) => !v && !dang && (setNap(null), setXem(null))}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Nạp bảng từ {nap?.name}?</AlertDialogTitle>
            <AlertDialogDescription>{nhomNap.trim() ? <>Chỉ thay nhóm <b>{nhomNap.trim()}</b> của bảng {tenBang}, các nhóm khác giữ nguyên.</> : <>Thay cả bảng {tenBang}.</>} So khớp theo số TT. Chưa có gì thay đổi cho đến khi bạn bấm Nạp.</AlertDialogDescription>
          </AlertDialogHeader>
          {dang && !xem && !loiNap && <div className="flex items-center gap-2 py-2"><Spinner />Đang đọc file…</div>}
          {loiNap && <Alert variant="destructive"><AlertDescription>{loiNap} Bảng hiện có giữ nguyên.</AlertDescription></Alert>}
          {xem && (
            <div className="space-y-2 text-[14px]">
              <p>File có <b>{xem.soDong}</b> tín hiệu: thêm <b className="text-[#15803D]">{xem.them.length}</b>, đổi nội dung <b className="text-[#B45309]">{xem.sua.length}</b>, mất <b className="text-[#B91C1C]">{xem.xoa.length}</b>, giữ nguyên {xem.giuNguyen}.</p>
              <DanhSach tieuDe="Dòng thêm mới" mau="text-[#15803D]" ds={xem.them} />
              <DanhSach tieuDe="Dòng đổi nội dung (bản sửa tay sẽ bị thay)" mau="text-[#B45309]" ds={xem.sua} />
              <DanhSach tieuDe="Dòng sẽ mất (không có trong file)" mau="text-[#B91C1C]" ds={xem.xoa} />
              {!xem.them.length && !xem.sua.length && !xem.xoa.length && <p className="text-muted-foreground">Nội dung giống hệt bảng hiện có.</p>}
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={dang}>Không nạp</AlertDialogCancel>
            <AlertDialogAction disabled={dang || !xem} className={cn(xem?.xoa.length && "bg-destructive text-white")} onClick={(e) => { e.preventDefault(); void napHan() }}>{dang && xem && <Spinner />}{nhomNap.trim() ? "Nạp và thay nhóm" : "Nạp và thay bảng"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  )
}
