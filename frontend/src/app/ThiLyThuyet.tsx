// M13. Sát hạch → Lý thuyết (GĐ29): thi trắc nghiệm. Luyện tập biết ngay đúng sai, không lưu; Thi có đồng hồ, máy chủ chấm và lưu.
import { useCallback, useEffect, useRef, useState } from "react"
import { BookOpenCheck, Check, ChevronLeft, ChevronRight, Flag, RotateCcw, Send, UserRound, X } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { PhieuDuThi } from "./PhieuDuThi"

type NguoiThi = { id: number; hoTen: string; chucDanh: string }
export type BoDe = { ma: string; ten: string; soCau: number; phut: number; mucDat: number; kyHieu: string; tongCau: number; tenFile: string | null; lucNhap: string | null }
export type CauThi = { noiDung: string; phuongAn: string[]; dapAn?: number; chon?: number | null }
type De = { boDe: string; tenBoDe: string; kyHieu: string; mucDat: number; phut: number; cheDo: "luyen" | "thi"; id?: number; cau: CauThi[] }
export type KetQuaThi = { id: number; hoTen: string; chucDanh: string; tenBoDe: string; kyHieu: string; mucDat: number; batDau: string; nop: string | null; soCau: number; dung: number; phanTram: number; dat: boolean; hetGio: boolean; cau?: CauThi[] }

const KHOA_NGUOI = "dien-tap-nguoi"
const VIEN = "[--vien-the:var(--khung-vien)]"
/** ký hiệu đứng trước phương án: chỉ là nhãn, nội dung phương án giữ nguyên như file */
export const nhan = (kyHieu: string, i: number) => (kyHieu === "123" ? String(i + 1) : String.fromCharCode(65 + i))
/** bộ đề theo chức danh: ĐHV / Điều hành viên → dhv; TC / Trưởng ca → tc; khác thì phải chọn */
const boDeTheoChucDanh = (cd: string) => {
  const c = cd.trim().toLowerCase()
  if (c === "đhv" || c === "dhv" || c.includes("điều hành viên")) return "dhv"
  if (c === "tc" || c.includes("trưởng ca")) return "tc"
  return ""
}
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`

export function ThiLyThuyet() {
  const [nguoiDS, setNguoiDS] = useState<NguoiThi[] | null>(null)
  const [boDeDS, setBoDeDS] = useState<BoDe[]>([])
  const [nv, setNv] = useState(() => localStorage.getItem(KHOA_NGUOI) ?? "")
  const [boDe, setBoDe] = useState("")
  const [cheDo, setCheDo] = useState<"luyen" | "thi">("thi")
  const [loi, setLoi] = useState<string | null>(null)
  const [dangBoc, setDangBoc] = useState(false)
  const [de, setDe] = useState<De | null>(null)
  const [chon, setChon] = useState<(number | null)[]>([])
  const [danhDau, setDanhDau] = useState<boolean[]>([])
  const [so, setSo] = useState(0)
  const [conLai, setConLai] = useState(0)
  const [kq, setKq] = useState<KetQuaThi | null>(null)
  const [dangNop, setDangNop] = useState(false)
  const [hoiNop, setHoiNop] = useState(false)
  const [tk, setTk] = useState<{ soLan: number; caoNhat: KetQuaThi | null; ganNhat: KetQuaThi | null }>({ soLan: 0, caoNhat: null, ganNhat: null })
  const ganNhat = tk.ganNhat
  const hanRef = useRef(0)
  const nopRef = useRef(false)

  useEffect(() => {
    let bo = false
    void (async () => {
      try {
        const [ng, bd] = await Promise.all([api<NguoiThi[]>("/sat-hach/nhan-vien"), api<BoDe[]>("/trac-nghiem")])
        if (bo) return
        setNguoiDS(ng)
        setBoDeDS(bd)
        setNv((x) => (ng.some((n) => String(n.id) === x) ? x : ""))
      } catch (e) { if (!bo) setLoi((e as Error).message) }
    })()
    return () => { bo = true }
  }, [])

  const nguoi = nguoiDS?.find((n) => String(n.id) === nv)
  useEffect(() => { if (nguoi) setBoDe(boDeTheoChucDanh(nguoi.chucDanh)) }, [nguoi])
  useEffect(() => { if (nv) localStorage.setItem(KHOA_NGUOI, nv) }, [nv])
  // lần thi gần nhất của người đang chọn; nộp bài xong thì lấy lại
  useEffect(() => {
    let bo = false
    const trong = { soLan: 0, caoNhat: null, ganNhat: null }
    if (!nv) { setTk(trong); return }
    api<typeof tk>(`/trac-nghiem/nguoi/${nv}`).then((r) => { if (!bo) setTk(r ?? trong) }).catch(() => { if (!bo) setTk(trong) })
    return () => { bo = true }
  }, [nv, kq])

  const dangLam = !!de && !kq
  const thi = de?.cheDo === "thi"

  const nop = useCallback(async (hetGio: boolean) => {
    if (!de?.id || nopRef.current) return
    nopRef.current = true
    setDangNop(true)
    setHoiNop(false)
    try {
      setKq(await api<KetQuaThi>(`/trac-nghiem/nop/${de.id}`, { body: { chon, hetGio } }))
    } catch (e) {
      nopRef.current = false
      setLoi((e as Error).message)
    } finally { setDangNop(false) }
  }, [de, chon])
  const nopMoi = useRef(nop); nopMoi.current = nop

  // đồng hồ đếm ngược (chỉ chế độ Thi); hết giờ tự nộp
  useEffect(() => {
    if (!thi || kq) return
    const dem = () => {
      const s = Math.max(0, Math.ceil((hanRef.current - Date.now()) / 1000))
      setConLai(s)
      if (s === 0) void nopMoi.current(true)
    }
    dem()
    const id = setInterval(dem, 500)
    return () => clearInterval(id)
  }, [thi, kq, de])

  const bocDe = async () => {
    setLoi(null)
    setDangBoc(true)
    try {
      const d = await api<De>("/trac-nghiem/boc-de", { body: { boDe, nhanVien: Number(nv), cheDo } })
      nopRef.current = false
      hanRef.current = Date.now() + d.phut * 60_000
      setDe(d)
      setChon(d.cau.map(() => null))
      setDanhDau(d.cau.map(() => false))
      setSo(0)
      setKq(null)
    } catch (e) { setLoi((e as Error).message) } finally { setDangBoc(false) }
  }

  const chonPA = (i: number) => {
    if (!de || kq) return
    if (de.cheDo === "luyen" && chon[so] != null) return // luyện tập: chọn rồi thì khóa, đã biết đúng sai
    setChon((c) => c.map((x, k) => (k === so ? i : x)))
  }
  const ketThucLuyen = () => {
    if (!de) return
    const cau = de.cau.map((c, i) => ({ ...c, chon: chon[i] }))
    const dung = cau.filter((c) => c.chon === c.dapAn).length
    setKq({ id: 0, hoTen: nguoi?.hoTen ?? "", chucDanh: nguoi?.chucDanh ?? "", tenBoDe: de.tenBoDe, kyHieu: de.kyHieu, mucDat: de.mucDat,
      batDau: "", nop: null, soCau: cau.length, dung, phanTram: Math.round((1000 * dung) / cau.length) / 10, dat: false, hetGio: false, cau })
  }
  const chuaLam = chon.filter((x) => x == null).length
  const bd = boDeDS.find((b) => b.ma === boDe)

  if (!nguoiDS) return loi ? <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert> : <div className="flex justify-center p-6"><Spinner className="size-6" /></div>

  const c = de?.cau[so]
  return (
    <div className="space-y-4">
      <Card className={cn(VIEN, "py-3")}>
        <CardContent className="flex flex-wrap items-center gap-3 px-4">
          <div className="flex min-w-0 items-center gap-1.5">
            <UserRound className="text-muted-foreground size-4 shrink-0" aria-hidden />
            <NativeSelect aria-label="Người thi" value={nv} onChange={(e) => setNv(e.target.value)} disabled={dangLam} className="min-w-44">
              <NativeSelectOption value="">Chọn người thi…</NativeSelectOption>
              {nguoiDS.map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.hoTen}{n.chucDanh ? ` – ${n.chucDanh}` : ""}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          <NativeSelect aria-label="Bộ đề" value={boDe} onChange={(e) => setBoDe(e.target.value)} disabled={dangLam} className="min-w-44">
            <NativeSelectOption value="">Chọn bộ đề…</NativeSelectOption>
            {boDeDS.map((b) => <NativeSelectOption key={b.ma} value={b.ma}>Bộ đề {b.ten}</NativeSelectOption>)}
          </NativeSelect>
          <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Chế độ">
            {(["luyen", "thi"] as const).map((m) => (
              <Button key={m} size="sm" variant={cheDo === m ? "default" : "ghost"} disabled={dangLam} onClick={() => setCheDo(m)}>{m === "luyen" ? "Luyện tập" : "Thi"}</Button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {dangLam && thi && <span className={cn("font-mono text-[20px] font-semibold tabular-nums", conLai <= 60 && "text-red-600")} aria-label="Thời gian còn lại">{mmss(conLai)}</span>}
            {dangLam && !thi && <Button variant="outline" size="sm" onClick={() => { setDe(null); setKq(null) }}><X className="size-4" />Bỏ</Button>}
          </div>
        </CardContent>
      </Card>

      {loi && <Alert variant="destructive"><AlertDescription>{loi}</AlertDescription></Alert>}

      {!de && (
        <PhieuDuThi nguoi={nguoi} soLan={tk.soLan} caoNhat={tk.caoNhat ? `${tk.caoNhat.dung}/${tk.caoNhat.soCau} câu (${tk.caoNhat.phanTram.toLocaleString("vi-VN")} %)` : null} coThe={!!nv && !!bd && bd.tongCau > 0} dangBoc={dangBoc} onBoc={() => void bocDe()}
          ganNhat={ganNhat ? { ngay: new Date(ganNhat.nop ?? ganNhat.batDau).toLocaleDateString("vi-VN"), diem: `${ganNhat.dung}/${ganNhat.soCau} câu (${ganNhat.phanTram.toLocaleString("vi-VN")} %)`, dat: ganNhat.dat } : null}
          deThi={bd ? [
            { nhan: "Bộ đề", giaTri: bd.ten },
            { nhan: "Ngân hàng", giaTri: `${bd.tongCau} câu` },
            { nhan: "Mỗi đề", giaTri: cheDo === "thi" ? `${Math.min(bd.soCau, bd.tongCau)} câu · ${bd.phut} phút` : `${Math.min(bd.soCau, bd.tongCau)} câu · không tính giờ` },
            { nhan: "Mức đạt", giaTri: cheDo === "thi" ? `Từ ${bd.mucDat} %` : "Luyện tập không chấm đạt" },
          ] : [{ nhan: "Bộ đề", giaTri: <span className="text-amber-700">Chưa chọn. Chọn bộ đề ở thanh phía trên.</span> }]}
          ghiChu={cheDo === "thi"
            ? "Thi: có đồng hồ, chưa cho biết đúng sai, hết giờ tự nộp. Kết quả được lưu; người có mã PIN xem ở Biên soạn → Sát hạch → Lý thuyết."
            : "Luyện tập: chọn phương án là biết ngay đúng sai, không lưu kết quả."}
          canhBao={bd && bd.tongCau === 0 ? <p className="text-[13px] text-amber-700">Bộ đề {bd.ten} chưa có câu hỏi.</p> : undefined} />
      )}

      {de && kq && <KetQuaView kq={kq} luyen={de.cheDo === "luyen"} onLai={() => { setDe(null); setKq(null) }} />}

      {dangLam && c && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
          <Card className={cn(VIEN, "gap-0 py-0")}>
            <div className="flex items-center gap-2 border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-2.5">
              <span className="t-the text-(--khung-chu)">Câu {so + 1}/{de.cau.length}</span>
              {danhDau[so] && <Badge className="bg-amber-100 text-amber-800">Xem lại</Badge>}
            </div>
            <CardContent className="space-y-4 px-4 py-4">
              <p className="text-[15px] leading-6 font-medium whitespace-pre-line">{c.noiDung}</p>
              <div className="space-y-2">
                {c.phuongAn.map((t, i) => {
                  const da = chon[so] === i
                  const biet = !thi && chon[so] != null
                  const dung = biet && i === c.dapAn
                  const sai = biet && da && i !== c.dapAn
                  return (
                    <button key={i} type="button" onClick={() => chonPA(i)} aria-pressed={da}
                      className={cn("flex min-h-12 w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left text-[14px] leading-5 transition-colors",
                        !biet && "hover:bg-muted/60", !biet && da && "border-primary bg-primary/10",
                        dung && "border-green-600 bg-green-50", sai && "border-red-600 bg-red-50")}>
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-[12px] font-semibold",
                        !biet && da && "border-primary bg-primary text-white", dung && "border-green-600 bg-green-600 text-white", sai && "border-red-600 bg-red-600 text-white")}>
                        {nhan(de.kyHieu, i)}
                      </span>
                      <span className="min-w-0 flex-1 pt-0.5 whitespace-pre-line">{t}</span>
                      {dung && <Check className="mt-0.5 size-4 shrink-0 text-green-700" aria-label="Đúng" />}
                      {sai && <X className="mt-0.5 size-4 shrink-0 text-red-700" aria-label="Sai" />}
                    </button>
                  )
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                <Button variant="outline" size="sm" disabled={so === 0} onClick={() => setSo(so - 1)}><ChevronLeft className="size-4" />Câu trước</Button>
                <Button variant="outline" size="sm" className={cn(danhDau[so] && "border-amber-500 text-amber-800")} onClick={() => setDanhDau((d) => d.map((x, k) => (k === so ? !x : x)))}>
                  <Flag className="size-4" />{danhDau[so] ? "Bỏ đánh dấu" : "Đánh dấu xem lại"}
                </Button>
                <Button variant="outline" size="sm" className="ml-auto" disabled={so === de.cau.length - 1} onClick={() => setSo(so + 1)}>Câu sau<ChevronRight className="size-4" /></Button>
              </div>
            </CardContent>
          </Card>

          <Card className={cn(VIEN, "gap-0 self-start py-0")}>
            <div className="flex items-center border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-2.5">
              <span className="t-the text-(--khung-chu)">Bài làm</span>
              <span className="t-phu ml-auto">Đã làm {de.cau.length - chuaLam}/{de.cau.length}</span>
            </div>
            <CardContent className="space-y-3 px-4 py-3">
              <div className="grid grid-cols-10 gap-1 lg:grid-cols-8">
                {de.cau.map((q, i) => {
                  const x = chon[i]
                  const mau = x == null ? "bg-background" : thi ? "border-primary bg-primary text-white"
                    : x === q.dapAn ? "border-green-600 bg-green-600 text-white" : "border-red-600 bg-red-600 text-white"
                  return (
                    <button key={i} type="button" onClick={() => setSo(i)} aria-label={`Câu ${i + 1}`}
                      className={cn("relative h-8 rounded border text-[12px] font-medium tabular-nums", mau, i === so && "ring-2 ring-offset-1 ring-(--khung-chu)")}>
                      {i + 1}
                      {danhDau[i] && <span className="absolute -top-1 -right-1 size-2.5 rounded-full border border-white bg-amber-500" />}
                    </button>
                  )
                })}
              </div>
              <div className="t-ghichu flex flex-wrap gap-x-3 gap-y-1">
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm border" />Chưa làm</span>
                {thi ? <span className="flex items-center gap-1"><span className="bg-primary size-2.5 rounded-sm" />Đã làm</span> : <>
                  <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-green-600" />Đúng</span>
                  <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-red-600" />Sai</span>
                </>}
                <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-amber-500" />Xem lại</span>
              </div>
              {thi
                ? <Button className="w-full" disabled={dangNop} onClick={() => (chuaLam ? setHoiNop(true) : void nop(false))}>{dangNop ? <Spinner className="size-4" /> : <Send className="size-4" />}Nộp bài</Button>
                : <Button className="w-full" variant="outline" onClick={ketThucLuyen}><BookOpenCheck className="size-4" />Kết thúc luyện tập</Button>}
            </CardContent>
          </Card>
        </div>
      )}

      <AlertDialog open={hoiNop} onOpenChange={setHoiNop}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Còn {chuaLam} câu chưa làm</AlertDialogTitle>
            <AlertDialogDescription>Câu chưa làm tính là sai. Vẫn nộp bài?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Làm tiếp</AlertDialogCancel>
            <AlertDialogAction onClick={() => void nop(false)}>Nộp bài</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** khung kết quả và các câu sai; dùng cả ở Biên soạn khi mở lại một lượt thi */
export function KetQuaView({ kq, luyen = false, onLai, tatCa = false }: { kq: KetQuaThi; luyen?: boolean; onLai?: () => void; tatCa?: boolean }) {
  const cau = kq.cau ?? []
  const hien = tatCa ? cau : cau.filter((c) => c.chon !== c.dapAn)
  return (
    <Card className={cn(VIEN, "gap-0 py-0")}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-3">
        <span className="t-the text-(--khung-chu)">Kết quả{luyen ? " luyện tập" : ""} – Bộ đề {kq.tenBoDe}</span>
        <span className="text-[20px] font-semibold tabular-nums">{kq.dung}/{kq.soCau}</span>
        <span className="text-[15px] font-medium tabular-nums">{kq.phanTram.toLocaleString("vi-VN")} %</span>
        {!luyen && (kq.dat ? <Badge className="bg-green-100 text-green-700">Đạt</Badge> : <Badge className="bg-red-100 text-red-700">Không đạt</Badge>)}
        {!luyen && <span className="t-phu">Mức đạt {kq.mucDat} %{kq.hetGio ? " · Hết giờ, tự nộp" : ""}</span>}
        {luyen && <span className="t-phu">Luyện tập không lưu kết quả</span>}
        {onLai && <Button size="sm" variant="outline" className="ml-auto" onClick={onLai}><RotateCcw className="size-4" />Làm đề khác</Button>}
      </div>
      <CardContent className="space-y-3 px-4 py-4">
        <p className="t-muc">{tatCa ? `Tất cả ${cau.length} câu` : hien.length ? `Các câu sai hoặc chưa làm (${hien.length})` : "Làm đúng tất cả các câu."}</p>
        {hien.map((c) => {
          const i = cau.indexOf(c)
          const dung = c.chon === c.dapAn
          return (
            <div key={i} className="space-y-1.5 rounded-lg border px-3 py-2.5 text-[14px]">
              <p className="font-medium"><span className="text-muted-foreground mr-1 tabular-nums">Câu {i + 1}.</span>{c.noiDung}</p>
              {c.chon == null
                ? <p className="text-red-700">Chưa chọn</p>
                : <p className={cn("flex items-start gap-1.5", dung ? "text-green-700" : "text-red-700")}>{dung ? <Check className="mt-0.5 size-4 shrink-0" /> : <X className="mt-0.5 size-4 shrink-0" />}<span>Đã chọn {nhan(kq.kyHieu, c.chon)}. {c.phuongAn[c.chon]}</span></p>}
              {!dung && c.dapAn != null && <p className="flex items-start gap-1.5 text-green-700"><Check className="mt-0.5 size-4 shrink-0" /><span>Đúng là {nhan(kq.kyHieu, c.dapAn)}. {c.phuongAn[c.dapAn]}</span></p>}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
