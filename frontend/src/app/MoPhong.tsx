// M7. Mô phỏng sự cố (Đào tạo vận hành): sơ đồ ĐN4, tủ rơ-le, cảnh báo, hành động, chấm điểm.
// Kịch bản, cài đặt chấm điểm lấy từ máy chủ; liên động (R11) và chấm điểm (R12) do máy chủ tính.
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BellOff, BellRing, CheckCircle2, Dices, Lightbulb, Play, Printer, RotateCcw, Shuffle, Square } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { ChonKichBan, ThongTinVaOn, docLichSu, ghiLanTap } from "./DienTapPhu"
import { NHOM_KB, dienBienDayDu, fmtGiay, laTT, type CaiDat, type CoRele, type TTMayPhat, type KetQua, type KichBan, type NhatKy, type TT, type TruongHop } from "./moPhongLogic"
import { CHINH_LUU, DAY, KHOI, NHAN, THANH_CAI, THIET_BI, tenTB, type TBSoDo } from "./soDoDN4"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: string; nguon: string }
type NguoiThi = { id: number; hoTen: string; chucDanh: string }
const TU_RELE: { ten: string; co: string[] }[] = [
  { ten: "REC670", co: ["Trip", "Trip L1", "Trip L2", "Trip L3", "Retrip", "BFP TRBU", "TCS TC1 OP", "TCS TC2 OP", "SF6 cấp 1", "SF6 cấp 2"] },
  { ten: "RED670", co: ["Start", "Trip", "87L"] },
  { ten: "REL670", co: ["Start", "Trip", "21 Z1"] },
  { ten: "REG670", co: ["Start", "Trip", "87G"] },
]
const MAU_TT: Record<TT, string> = { dong: "#dc2626", mo: "#16a34a" }

type Phien = {
  kb: KichBan; th: TruongHop; batDau: number
  tt: Record<string, TT>; so: Record<string, number>; mf: Record<string, TTMayPhat>
  co: CoRele[]; canhBao: { s: number; t: string }[]; coi: boolean; coiLuc: number | null
  daPhat: number; log: NhatKy[]; doiLuc: Record<string, number>; thuTuHD: string[]
}

/** Trạng thái máy phát lúc bắt đầu: kịch bản ghi thì theo kịch bản, không ghi thì có công suất là đang phát */
const mayPhatBanDau = (k: KichBan): Record<string, TTMayPhat> => {
  const mf: Record<string, TTMayPhat> = {}
  for (const h of ["H1", "H2"]) mf[h] = (k.banDau.so[`${h}.P`] ?? 0) > 0 ? "chay" : "dung"
  return { ...mf, ...(k.banDau.mayPhat ?? {}) }
}
const MAU_MF: Record<TTMayPhat, { nen: string; chu: string; ten: string }> = {
  chay: { nen: "#dc2626", chu: "#fff", ten: "đang phát" },
  dung: { nen: "#16a34a", chu: "#fff", ten: "không chạy" },
  "su-co": { nen: "#facc15", chu: "#0f172a", ten: "dừng sự cố" },
}

const tron = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** M9. Sát hạch: cùng màn hình mô phỏng, nhưng bốc đề ngẫu nhiên, che tên kịch bản và lưu kết quả */
export function SatHach() { return <ManMoPhong satHach /> }
export function MoPhong() { return <ManMoPhong /> }

function ManMoPhong({ satHach = false }: { satHach?: boolean }) {
  const [kho, setKho] = useState<MucKB[] | null>(null)
  const [nguoiThi, setNguoiThi] = useState<NguoiThi[] | null>(null)
  const [nv, setNv] = useState("")
  const [nhomBoc, setNhomBoc] = useState("")
  const [dangBoc, setDangBoc] = useState(false)
  const [cd, setCd] = useState<CaiDat | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [chon, setChon] = useState("")
  const [kb, setKb] = useState<KichBan | null>(null)
  const [p, setP] = useState<Phien | null>(null)
  const [kq, setKq] = useState<KetQua | null>(null)
  const [bay, setBay] = useState(0)
  const [dangCham, setDangCham] = useState(false)
  const pRef = useRef(p); pRef.current = p
  const [ls, setLs] = useState(docLichSu)

  const tai = useCallback(async () => {
    setLoi(null)
    try {
      const [ds, c, ng] = await Promise.all([
        api<{ kichBan: MucKB[] }>("/mo-phong/kich-ban"), api<CaiDat>("/mo-phong/cai-dat"),
        satHach ? api<NguoiThi[]>("/sat-hach/nhan-vien") : Promise.resolve(null),
      ])
      setNguoiThi(ng)
      if (satHach) { setKho(ds.kichBan); setCd(c); return }
      // "Xem thử" từ Biên soạn: mở đúng kịch bản đó, kể cả kịch bản đang ẩn
      const xem = sessionStorage.getItem("mo-phong-xem-thu")
      sessionStorage.removeItem("mo-phong-xem-thu")
      let ds2 = ds.kichBan
      if (xem && !ds2.some((k) => k.id === xem)) {
        try {
          const k = await api<KichBan>(`/mo-phong/kich-ban/${encodeURIComponent(xem)}`)
          ds2 = [...ds2, { id: k.id, ten: `${k.ten} (đang ẩn – xem thử)`, nhom: k.nhom, nhaMay: k.nhaMay, nguon: k.nguon }]
        } catch { /* kịch bản đã bị xóa */ }
      }
      setKho(ds2); setCd(c)
      setChon((x) => (xem && ds2.some((k) => k.id === xem) ? xem : x || ds2[0]?.id || ""))
    } catch (e) { setLoi((e as Error).message) }
  }, [satHach])
  useEffect(() => { void tai() }, [tai])
  // tải đủ kịch bản đang chọn
  useEffect(() => {
    if (!chon) return
    let bo = false
    setKb(null)
    api<KichBan>(`/mo-phong/kich-ban/${encodeURIComponent(chon)}`).then((k) => { if (!bo) setKb(k) }, (e) => { if (!bo) setLoi((e as Error).message) })
    return () => { bo = true }
  }, [chon])

  // đồng hồ: phát diễn biến theo thời gian
  useEffect(() => {
    if (!p || kq) return
    const id = setInterval(() => {
      const cur = pRef.current
      if (!cur) return
      const s = (Date.now() - cur.batDau) / 1000
      setBay(s)
      const ds = dienBienDayDu(cur.kb, cur.th)
      if (cur.daPhat >= ds.length || ds[cur.daPhat].t > s) return
      setP((x) => {
        if (!x) return x
        const n = { ...x, tt: { ...x.tt }, so: { ...x.so }, co: [...x.co], canhBao: [...x.canhBao], doiLuc: { ...x.doiLuc } }
        while (n.daPhat < ds.length && ds[n.daPhat].t <= s) {
          const m = ds[n.daPhat++]
          m.co?.forEach((c) => { if (!n.co.some((y) => y.tu === c.tu && y.co === c.co)) n.co.push(c) })
          m.canhBao?.forEach((t) => n.canhBao.unshift({ s: m.t, t }))
          if (m.coi) { n.coi = true; n.coiLuc ??= m.t }
          Object.entries(m.doi ?? {}).forEach(([k, v]) => { n.tt[k] = v; n.doiLuc[k] = Date.now() })
          Object.assign(n.so, m.so ?? {})
          n.mf = { ...n.mf, ...(m.mayPhat ?? {}) }
        }
        return n
      })
    }, 250)
    return () => clearInterval(id)
  }, [p, kq])

  const batDau = (k: KichBan) => {
    const th = k.truongHop[Math.floor(Math.random() * k.truongHop.length)]
    setKq(null); setBay(0)
    setP({
      kb: k, th, batDau: Date.now(), tt: { ...k.banDau.tt }, so: { ...k.banDau.so }, mf: mayPhatBanDau(k), co: [], canhBao: [], coi: false, coiLuc: null,
      daPhat: 0, log: [], doiLuc: {}, thuTuHD: tron(k.hanhDong.map((h) => h.id)),
    })
  }
  /** đổi kịch bản: bỏ lượt tập và kết quả cũ, chỉ hiện tình huống; chỉ chạy khi bấm Bắt đầu */
  const chonKB = (id: string) => { setP(null); setKq(null); setBay(0); setChon(id) }
  /** chọn ngẫu nhiên một kịch bản (khác kịch bản đang chọn nếu kho có từ 2 kịch bản), không chạy */
  const ngauNhien = () => {
    if (!kho?.length) return
    const ds = kho.length > 1 ? kho.filter((k) => k.id !== chon) : kho
    chonKB(ds[Math.floor(Math.random() * ds.length)].id)
  }
  const bocDe = async () => {
    setDangBoc(true)
    try {
      const k = await api<KichBan>("/sat-hach/boc-de", { body: { nhom: nhomBoc ? Number(nhomBoc) : null } })
      setP(null); setKq(null); setBay(0); setKb(k)
    } catch (e) { toast.error((e as Error).message) } finally { setDangBoc(false) }
  }
  const giay = () => (p ? (Date.now() - p.batDau) / 1000 : 0)

  const bamHD = (id: string) => {
    if (!p) return
    const h = p.kb.hanhDong.find((x) => x.id === id)!
    const s = giay()
    // kết quả của bước hiện trong Nhật ký thao tác (không bật ô nổi che sơ đồ)
    setP({ ...p, coi: id === "xac-nhan" ? false : p.coi, log: [...p.log, { s, loai: "hd", hd: id, text: h.ten }] })
  }
  const ketQuaHD = (id: string) => p && (p.th.ketQua?.[id] ?? p.kb.hanhDong.find((x) => x.id === id)?.ketQua)
  const dangKT = useRef(false)
  const bamTB = async (t: TBSoDo) => {
    const cur = pRef.current
    if (!cur || kq || dangKT.current) return
    const moi: TT = cur.tt[t.id] === "dong" ? "mo" : "dong"
    const s = giay()
    dangKT.current = true
    let viPham: string | null
    try {
      viPham = (await api<{ viPham: string | null }>("/mo-phong/lien-dong", { body: { kichBan: cur.kb.id, truongHop: cur.th.id, tb: t.id, tt: moi, trangThai: cur.tt } })).viPham
    } catch (e) {
      toast.error((e as Error).message, { description: "Chưa đổi trạng thái thiết bị. Bấm lại." })
      return
    } finally { dangKT.current = false }
    const text = `${moi === "dong" ? "Đóng" : "Mở"} ${tenTB(t.id)}`
    if (viPham) toast.error(`Vi phạm liên động: ${viPham}`, { description: text })
    setP((x) => x && { ...x, tt: { ...x.tt, [t.id]: moi }, doiLuc: { ...x.doiLuc, [t.id]: Date.now() }, log: [...x.log, { s, loai: "tt", tb: t.id, tt: moi, text, viPham: viPham ?? undefined }] })
  }
  const chonNN = (id: string) => {
    if (!p) return
    const th = p.kb.truongHop.find((x) => x.id === id)!
    setP({ ...p, log: [...p.log, { s: giay(), loai: "nn", th: id, text: `Phán đoán nguyên nhân: ${th.ten}` }] })
  }
  const ketThuc = async () => {
    if (!p) return
    const tongGiay = giay()
    setDangCham(true)
    try {
      const body = { kichBan: p.kb.id, truongHop: p.th.id, nhatKy: p.log, tongGiay, coiLuc: p.coiLuc }
      if (satHach) {
        // nộp bài: máy chủ chấm, lưu kết quả, trả lại kịch bản đầy đủ (tên, nguồn) để đối chiếu
        const r = await api<{ ketQua: KetQua; kichBan: KichBan }>("/sat-hach/nop-bai", { body: { ...body, nhanVien: Number(nv) } })
        setP({ ...p, kb: r.kichBan, th: r.kichBan.truongHop.find((t) => t.id === p.th.id) ?? p.th })
        setKq(r.ketQua)
        toast.success("Đã lưu kết quả sát hạch")
      } else {
        const k = await api<KetQua>("/mo-phong/cham-diem", { body })
        setKq(k)
        ghiLanTap(p.kb.id, k.tong, k.dat); setLs(docLichSu())
      }
    } catch (e) { toast.error((e as Error).message, { description: "Chưa chấm được. Bấm Kết thúc lần nữa." }) } finally { setDangCham(false) }
  }

  const nnChon = p ? [...p.log].reverse().find((x) => x.loai === "nn") : undefined
  /** thứ tự lần bấm đầu tiên của mỗi nút hành động: 1, 2, 3… */
  const daBam = useMemo(() => {
    const m = new Map<string, number>()
    for (const x of p?.log ?? []) if (x.loai === "hd" && !m.has((x as { hd: string }).hd)) m.set((x as { hd: string }).hd, m.size + 1)
    return m
  }, [p])

  if (loi && !kho) return <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription></Alert>
  if (!kho || !cd) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  if (!kho.length) return <Alert><AlertDescription>Chưa có kịch bản nào. Người có mã PIN thêm kịch bản trong Biên soạn.</AlertDescription></Alert>
  if (satHach && nguoiThi && !nguoiThi.length) return <Alert><AlertDescription>Chưa có nhân viên nào trong danh sách. Người có mã PIN thêm nhân viên trong Biên soạn → Nhân viên.</AlertDescription></Alert>
  const dangLam = !!p && !kq

  const chuan = (p?.kb ?? kb)?.thoiGianChuan
  const quaGio = !!(p && !kq && chuan && bay > chuan * 60)
  const batDauBtn = (dk: boolean, f: () => void) => <Button disabled={!dk} onClick={f} className="h-11 rounded-lg px-5 text-[15px]"><Play className="size-4" />{satHach ? "Bắt đầu" : "Bắt đầu diễn tập"}</Button>
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[24px] leading-tight font-bold text-[#0F172A]">{satHach ? "Sát hạch" : "Diễn tập sự cố"}</h2>
        <p className="mt-1 text-[12.5px] font-medium text-[#64748B]">{satHach ? "Bốc ngẫu nhiên một đề trong kho kịch bản, người thi không biết trước sự cố" : "Chọn kịch bản rồi bấm Bắt đầu để tập xử lý trên sơ đồ Nhà máy Đồng Nai 4"}</p>
      </div>
      {/* thanh trên cùng */}
      <Card className="py-3">
        <CardContent className="flex flex-wrap items-center gap-3 px-4">
          {satHach ? <>
            <NativeSelect aria-label="Người thi" value={nv} onChange={(e) => setNv(e.target.value)} disabled={dangLam} className="min-w-56">
              <NativeSelectOption value="">Chọn người thi…</NativeSelectOption>
              {nguoiThi?.map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.hoTen}{n.chucDanh ? ` – ${n.chucDanh}` : ""}</NativeSelectOption>)}
            </NativeSelect>
            <NativeSelect aria-label="Nhóm" value={nhomBoc} onChange={(e) => setNhomBoc(e.target.value)} disabled={dangLam} className="min-w-64">
              <NativeSelectOption value="">Cả kho kịch bản</NativeSelectOption>
              {([1, 2, 3] as const).map((n) => <NativeSelectOption key={n} value={String(n)}>{NHOM_KB[n]}</NativeSelectOption>)}
            </NativeSelect>
            {!dangLam && <Button variant={kb && !p ? "outline" : "default"} disabled={!nv || dangBoc} onClick={() => void bocDe()}>{dangBoc ? <Spinner className="size-4" /> : <Shuffle className="size-4" />}Bốc đề</Button>}
          </> : <>
          <ChonKichBan kho={kho} chon={chon} onChon={chonKB} nhomTen={NHOM_KB} disabled={dangLam} ls={ls} className="w-full md:w-[60%]" />
          {(!p || kq) && (
            <Button variant="outline" title="Chọn ngẫu nhiên một kịch bản (chưa chạy)" onClick={ngauNhien} className="h-11 border-dashed border-[#0284C7] bg-[#EFF6FF] text-[#0369A1] hover:bg-[#DBEAFE] hover:text-[#0369A1]"><Dices className="size-4" />Ngẫu nhiên</Button>
          )}
          </>}
          {p && !kq && <Button variant="destructive" disabled={dangCham} onClick={() => void ketThuc()}>{dangCham ? <Spinner className="size-4" /> : <Square className="size-4" />}{satHach ? "Nộp bài" : "Kết thúc"}</Button>}
          <div className="ml-auto flex items-center gap-3">
            {p && !kq && (
              <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold", p.coi ? "animate-pulse bg-red-600 text-white" : "bg-muted text-muted-foreground")}>
                {p.coi ? <BellRing className="size-4" /> : <BellOff className="size-4" />}{p.coi ? "Còi đang kêu" : "Còi tắt"}
              </span>
            )}
            {p ? <>
              <span className={cn("font-mono text-2xl font-semibold tabular-nums", quaGio && "text-red-600")} aria-label="Đồng hồ">{fmtGiay(kq ? kq.tongGiay : bay)}</span>
              {chuan && <span className={cn("text-[13px]", quaGio ? "font-semibold text-red-600" : "text-muted-foreground")}>{quaGio ? `quá ${chuan} phút chuẩn` : `chuẩn ${chuan} phút`}</span>}
            </> : chuan ? <span className="text-[12.5px] font-medium text-[#64748B]">Thời gian chuẩn: {chuan} phút</span> : null}
            {/* nút chính duy nhất, cuối hàng */}
            {satHach ? (kb && !p && batDauBtn(!!nv, () => batDau(kb))) : ((!p || kq) && batDauBtn(!!kb, () => kb && batDau(kb)))}
          </div>
        </CardContent>
      </Card>

      {!p && (kb ? <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
          <TinhHuong kb={kb} satHach={satHach} />
          {satHach && (() => {
            const ng = nguoiThi?.find((n) => String(n.id) === nv)
            const dong = (a: string, b: string) => <p className="flex justify-between gap-3"><span className="whitespace-nowrap">{a}</span><span className="text-right font-semibold text-[#0F172A]">{b}</span></p>
            return (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
                <Card className="gap-3">
                  <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Thông tin bài thi</CardTitle></CardHeader>
                  <CardContent className="space-y-1 text-[14.5px] leading-[1.6] text-[#334155]">
                    {dong("Người thi", ng ? `${ng.hoTen}${ng.chucDanh ? ` – ${ng.chucDanh}` : ""}` : "Chưa chọn")}
                    {dong("Phạm vi đề", nhomBoc ? NHOM_KB[Number(nhomBoc) as 1 | 2 | 3] : "Cả kho kịch bản")}
                    {dong("Thời gian chuẩn", `${kb.thoiGianChuan} phút`)}
                    {dong("Số trường hợp nguyên nhân", String(kb.truongHop.length))}
                  </CardContent>
                </Card>
                <Card className="gap-3">
                  <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Quy định</CardTitle></CardHeader>
                  <CardContent>
                    <ul className="list-disc space-y-1 pl-5 text-[14.5px] leading-[1.6] text-[#334155]">
                      <li>Đồng hồ chạy ngay khi bấm Bắt đầu.</li>
                      <li>Tên kịch bản và đáp án chỉ hiện sau khi nộp bài.</li>
                      <li>Đạt từ {cd?.dat ?? 80}/100 điểm; thao tác sai liên động hoặc bấm bước bẫy bị trừ điểm.</li>
                      <li>Kết quả được lưu; người có mã PIN xem ở Biên soạn → Sát hạch.</li>
                    </ul>
                  </CardContent>
                </Card>
              </div>
            )
          })()}
          {!satHach && <ThongTinVaOn soTH={kb.truongHop.length} chuan={kb.thoiGianChuan} x={ls[kb.id]} kho={kho} ls={ls} onChon={chonKB} />}
        </div> : satHach
        ? <Card><CardContent className="space-y-2 pt-6 text-[15px]">
            <p>Chọn người thi và nhóm kịch bản, rồi bấm <b>Bốc đề</b>. Ứng dụng bốc ngẫu nhiên một kịch bản, không cho biết tên. Người thi tự đọc tín hiệu, xử lý, rồi bấm <b>Nộp bài</b>.</p>
            <p className="text-muted-foreground text-[13px]">Kết quả được lưu lại; người có mã PIN xem ở Biên soạn → Sát hạch.</p>
          </CardContent></Card>
        : <div className="flex justify-center p-6"><Spinner className="size-6" /></div>)}
      {p && kq && satHach && (
        <Alert className="border-green-300 bg-green-50 text-green-900">
          <CheckCircle2 className="size-4" />
          <AlertDescription className="text-green-900">
            Đã lưu kết quả của {nguoiThi?.find((n) => String(n.id) === nv)?.hoTen ?? "người thi"} lúc {new Date().toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" })}.
            Người có mã PIN xem lại, lọc và xuất Excel ở Biên soạn → Sát hạch.
          </AlertDescription>
        </Alert>
      )}
      {p && kq && <KetQuaView p={p} kq={kq} cd={cd} onLai={satHach ? undefined : () => batDau(p.kb)} />}
      {p && !kq && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card className="py-2"><CardContent className="px-2"><SoDo tt={p.tt} mf={p.mf} doiLuc={p.doiLuc} onBam={(t) => void bamTB(t)} /></CardContent></Card>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="gap-3">
                <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Hành động</CardTitle></CardHeader>
                <CardContent className="flex flex-col gap-1.5">
                  {p.thuTuHD.map((id) => {
                    const h = p.kb.hanhDong.find((x) => x.id === id)!
                    const so = daBam.get(id)
                    return (
                      <Button key={id} variant="outline" aria-pressed={!!so}
                        className={cn("h-auto justify-start gap-2 py-1.5 text-left text-[14px] font-normal whitespace-normal",
                          so && "border-primary bg-primary/15 font-medium text-primary ring-1 ring-primary hover:bg-primary/20")}
                        onClick={() => bamHD(id)}>
                        {so ? <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold">{so}</span>
                          : <span className="border-muted-foreground/40 size-6 shrink-0 rounded-full border" />}
                        <span>{h.ten}</span>
                      </Button>
                    )
                  })}
                </CardContent>
              </Card>
              <div className="space-y-4">
                <Card className="gap-3">
                  <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Nguyên nhân phán đoán</CardTitle></CardHeader>
                  <CardContent>
                    <RadioGroup value={nnChon ? (nnChon as { th: string }).th : ""} onValueChange={chonNN}>
                      {p.kb.truongHop.map((t) => (
                        <label key={t.id} className="flex items-start gap-2 text-[14px]"><RadioGroupItem value={t.id} className="mt-0.5" />{t.ten}</label>
                      ))}
                    </RadioGroup>
                  </CardContent>
                </Card>
                <Card className="gap-3">
                  <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Nhật ký thao tác</CardTitle></CardHeader>
                  <CardContent className="max-h-64 space-y-1 overflow-auto text-[13px]">
                    {!p.log.length && <p className="text-muted-foreground">Chưa có thao tác.</p>}
                    {[...p.log].reverse().map((x, i) => (
                      <p key={i} className={cn(x.loai === "tt" && x.viPham && "text-red-700")}>
                        <span className="text-muted-foreground font-mono">{fmtGiay(x.s)}</span> {x.text}{x.loai === "tt" && x.viPham && ` – vi phạm liên động (${x.viPham})`}
                        {x.loai === "hd" && ketQuaHD(x.hd) && <span className="text-primary block pl-10">→ {ketQuaHD(x.hd)}</span>}
                      </p>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
          <div className="space-y-4">
            <Card className="gap-3">
              <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Thông số</CardTitle></CardHeader>
              <CardContent className="space-y-1 text-[14px]">
                {p.kb.thongSo.map((t) => {
                  // sự cố làm thông số tụt về 0 (ví dụ công suất tổ máy bị cắt): chữ đỏ, nền nhấp nháy
                  const ve0 = p.so[t.ma] === 0 && (p.kb.banDau.so[t.ma] ?? 0) !== 0
                  return (
                    <p key={t.ma} className={cn("-mx-2 flex justify-between rounded-md px-2 py-0.5", ve0 && "animate-pulse bg-[#facc15] font-semibold text-red-800")}>
                      <span>{t.ten}</span><span className="font-mono font-semibold tabular-nums">{p.so[t.ma] ?? "—"} {t.donVi}</span>
                    </p>
                  )
                })}
              </CardContent>
            </Card>
            <Card className="gap-3">
              <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Cảnh báo</CardTitle></CardHeader>
              <CardContent className="max-h-56 space-y-1 overflow-auto text-[13px]">
                {!p.canhBao.length && <p className="text-muted-foreground">Chưa có cảnh báo.</p>}
                {p.canhBao.map((c, i) => <p key={i} className="font-medium text-red-700"><span className="text-muted-foreground font-mono font-normal">{fmtGiay(c.s)}</span> {c.t}</p>)}
              </CardContent>
            </Card>
            <Card className="gap-3">
              <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Mặt tủ rơ-le</CardTitle></CardHeader>
              <CardContent className="grid grid-cols-2 gap-2">
                {TU_RELE.map((tu) => {
                  const them = p.co.filter((c) => c.tu === tu.ten && !tu.co.includes(c.co)).map((c) => c.co)
                  return (
                    <div key={tu.ten} className="rounded-md border bg-slate-900 p-2 text-slate-200">
                      <p className="mb-1 text-[12px] font-semibold">{tu.ten}</p>
                      {[...tu.co, ...them].map((c) => {
                        const sang = p.co.some((x) => x.tu === tu.ten && x.co === c)
                        return <p key={c} className="flex items-center gap-1.5 text-[11px]"><span className={cn("size-2 rounded-full", sang ? "bg-red-500 shadow-[0_0_6px_#ef4444]" : "bg-slate-600")} />{c}</p>
                      })}
                    </div>
                  )
                })}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}

/** Dòng "Áp dụng cho H1 (tương tự H2)" thành nhãn nhỏ; bỏ dòng nhân sự (trên web không có mục Ca trình bày) */
const AP_DUNG = /^Áp dụng cho (H\d)\s*\(tương tự (H\d)\)\.?$/i
function tachTinhHuong(ds: string[]) {
  let nhan: string | null = null
  const con = ds.filter((g) => {
    const m = g.trim().match(AP_DUNG)
    if (m) { nhan = `${m[1]} · tương tự ${m[2]}`; return false }
    return !/ca trình bày|nhân sự trong ca/i.test(g)
  })
  return { nhan, con }
}

/** Chấm màu cho trạng thái ban đầu (kèm chữ, không chỉ dựa vào màu): đỏ = mất/sự cố, xám = dừng/dự phòng, xanh = đang chạy/cấp điện */
function mauTrangThai(t: string) {
  const x = t.toLowerCase()
  if (/mất|sự cố|hỏng|cắt|lỗi/.test(x)) return "bg-red-500"
  if (/dừng|dự phòng|nghỉ/.test(x)) return "bg-slate-400"
  return "bg-green-500"
}

function TinhHuong({ kb, satHach }: { kb: KichBan; satHach?: boolean }) {
  const { nhan, con } = tachTinhHuong(kb.banDau.ghiChu)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[20px] leading-[1.35] font-bold text-[#0F172A]">{kb.ten}</CardTitle>
        <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-[#64748B]">
          {satHach ? "Tên kịch bản được che đến khi nộp bài" : `${NHOM_KB[kb.nhom]} · Nhà máy Đồng Nai 4 · Nguồn: ${kb.nguon}`}
          {nhan && <span className="bg-muted text-foreground rounded-full border px-2 py-0.5 text-[12px] font-medium">{nhan}</span>}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {!!con.length && <div>
          <p className="mb-1 text-[15px] font-semibold text-[#1E293B]">Tình huống trước khi xảy ra sự cố</p>
          <ul className="flex flex-wrap gap-2" aria-label="Trạng thái ban đầu">{con.flatMap((g) => g.split(";")).map((g) => g.trim().replace(/\.$/, "")).filter(Boolean).map((g) => (
            <li key={g} className="flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[14px] text-[#334155]">
              <span className={cn("size-2.5 shrink-0 rounded-full", mauTrangThai(g))} aria-hidden />{g}
            </li>
          ))}</ul>
        </div>}
        <div className="rounded-r-lg border-l-4 border-l-[#0284C7] bg-[#EFF6FF] px-4 py-3 text-[14px] leading-[1.5] text-[#1E3A8A]">
          <p className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold"><Lightbulb className="size-4 text-[#0284C7]" />Cách làm – đọc kỹ trước khi bấm Bắt đầu</p>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              satHach ? "Bấm Bắt đầu: đồng hồ chạy, ứng dụng chọn ngẫu nhiên một nguyên nhân" : "Bấm Bắt đầu: ứng dụng chọn ngẫu nhiên một nguyên nhân",
              "Xử lý bằng nút Hành động, theo thứ tự bạn cho là đúng",
              "Bấm thiết bị trên sơ đồ để đóng/mở",
              `Chọn nguyên nhân phán đoán rồi bấm ${satHach ? "Nộp bài" : "Kết thúc"}`,
            ].map((t, i) => (
              <li key={i} className="relative flex flex-col gap-1.5">
                <span className="flex items-center gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0284C7] text-[12px] font-semibold text-white">{i + 1}</span>
                  {i < 3 && <span className="hidden h-0.5 flex-1 bg-[#0284C7]/30 lg:block" aria-hidden />}
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </div>
      </CardContent>
    </Card>
  )
}

export function SoDo({ tt, mf = {}, doiLuc, onBam }: { tt: Record<string, TT>; mf?: Record<string, TTMayPhat>; doiLuc: Record<string, number>; onBam: (t: TBSoDo) => void }) {
  const mauDay = { cao: "#1e40af", ha: "#2563eb", td: "#d97706" }
  return (
    <svg viewBox="0 0 1000 780" className="w-full select-none" role="img" aria-label="Sơ đồ một sợi Nhà máy Đồng Nai 4">
      {DAY.map((d, i) => <path key={i} d={d.d} fill="none" stroke={mauDay[d.mau ?? "cao"]} strokeWidth={2} />)}
      {THANH_CAI.map((b) => (
        <g key={b.ten}>
          <line x1={b.x1} x2={b.x2} y1={b.y} y2={b.y} stroke={b.mau === "td" ? "#b45309" : "#1e3a8a"} strokeWidth={6} strokeLinecap="round" />
          <text x={b.nhanPhai ? b.x2 + 6 : b.x1 - 6} y={b.y + 4} textAnchor={b.nhanPhai ? "start" : "end"} fontSize={12} fontWeight={700} fill="#1e3a8a">{b.ten}</text>
        </g>
      ))}
      {KHOI.map((k) => <KhoiSvg key={k.ten} k={k} mf={mf[k.ten]} />)}
      {CHINH_LUU.map((c) => <polygon key={c.x} points={`${c.x - 6},${c.y - 5} ${c.x + 6},${c.y - 5} ${c.x},${c.y + 5}`} fill="white" stroke="#0f172a" strokeWidth={1.3}><title>Bộ chỉnh lưu kích từ</title></polygon>)}
      {NHAN.map((n) => <text key={n.t} x={n.x} y={n.y} textAnchor={n.neo ?? "start"} fontSize={n.nho ? 11 : 12} fontWeight={600} fill="#334155">{n.t}</text>)}
      {THIET_BI.map((t) => <TBSvg key={t.id} t={t} tt={tt[t.id] ?? "mo"} moi={Date.now() - (doiLuc[t.id] ?? 0) < 4000} onBam={() => onBam(t)} />)}
    </svg>
  )
}

function KhoiSvg({ k, mf }: { k: (typeof KHOI)[number]; mf?: TTMayPhat }) {
  const c = "#1e293b"
  return (
    <g>
      {k.loai === "mba" && <><circle cx={k.x} cy={k.y - 9} r={12} fill="white" stroke={c} strokeWidth={1.5} /><circle cx={k.x} cy={k.y + 9} r={12} fill="none" stroke={c} strokeWidth={1.5} /></>}
      {k.loai === "td" && <><circle cx={k.x} cy={k.y - 6} r={8} fill="white" stroke={c} strokeWidth={1.3} /><circle cx={k.x} cy={k.y + 6} r={8} fill="none" stroke={c} strokeWidth={1.3} /></>}
      {k.loai === "mf" && (
        <g>
          <title>{`${k.ten} – ${MAU_MF[mf ?? "dung"].ten}`}</title>
          <circle cx={k.x} cy={k.y} r={18} fill={mf ? MAU_MF[mf].nen : "white"} stroke={c} strokeWidth={1.8} className={cn(mf === "su-co" && "animate-pulse")} />
          <text x={k.x} y={k.y + 6} textAnchor="middle" fontSize={18} fill={mf ? MAU_MF[mf].chu : c}>~</text>
        </g>
      )}
      {k.loai === "diesel" && <><circle cx={k.x} cy={k.y} r={10} fill="white" stroke={c} strokeWidth={1.5} /><text x={k.x} y={k.y + 4} textAnchor="middle" fontSize={11} fontWeight={700}>D</text></>}
      {/* H2 ghi tên bên trái để chừa chỗ cho cuộn dây rô to bên phải */}
      <text x={k.loai === "mf" ? (k.x > 500 ? k.x - 24 : k.x + 24) : k.x + (k.loai === "mba" ? 18 : 12)} y={k.y + 4} textAnchor={k.loai === "mf" && k.x > 500 ? "end" : "start"} fontSize={k.loai === "mf" || k.loai === "mba" ? 14 : 10} fontWeight={700} fill="#0f172a">{k.ten}</text>
      {k.phu && <text x={k.x + 18} y={k.y + 17} fontSize={9} fill="#64748b">{k.phu}</text>}
    </g>
  )
}

function TBSvg({ t, tt, moi, onBam }: { t: TBSoDo; tt: TT; moi: boolean; onBam: () => void }) {
  const mau = MAU_TT[tt]
  const dong = tt === "dong"
  const ten = t.ten ?? t.id
  const lx = t.nhan === "p" ? 14 : -14
  const anchor = t.nhan === "p" ? "start" : "end"
  let hinh: React.ReactNode
  let cx = t.x, cy = t.y
  if (t.loai === "mc") {
    hinh = <rect x={t.x - 9} y={t.y - 9} width={18} height={18} rx={2} fill={mau} stroke="#0f172a" strokeWidth={1} />
  } else if (t.loai === "dcl") {
    const [a, b] = t.ngang ? [[t.x - 9, t.y], [t.x + 9, t.y]] : [[t.x, t.y + 9], [t.x, t.y - 9]]
    const mo = t.ngang ? [t.x + 7, t.y - 9] : [t.x + 9, t.y - 7]
    hinh = <>
      <rect x={t.ngang ? t.x - 9 : t.x - 4} y={t.ngang ? t.y - 4 : t.y - 9} width={t.ngang ? 18 : 8} height={t.ngang ? 8 : 18} fill="white" />
      <circle cx={a[0]} cy={a[1]} r={2} fill={mau} />
      <line x1={a[0]} y1={a[1]} x2={dong ? b[0] : mo[0]} y2={dong ? b[1] : mo[1]} stroke={mau} strokeWidth={3} strokeLinecap="round" />
    </>
  } else {
    // dao tiếp địa: nhánh ra một bên, lưỡi dao, ký hiệu đất
    const dx = t.huong === "t" ? -1 : t.huong === "p" ? 1 : 0
    const dy = t.huong === "d" ? 1 : 0
    const p0 = [t.x + dx * 8, t.y + dy * 8], p1 = [t.x + dx * 24, t.y + dy * 24]
    const g = [t.x + dx * 28, t.y + dy * 28]
    const lMo = dy ? [p1[0] + 8, p1[1] - 4] : [p1[0] - dx * 4, p1[1] - 8]
    cx = (p0[0] + p1[0]) / 2; cy = (p0[1] + p1[1]) / 2
    hinh = <>
      <line x1={t.x} y1={t.y} x2={p0[0]} y2={p0[1]} stroke="#475569" strokeWidth={1.3} />
      <line x1={p0[0]} y1={p0[1]} x2={dong ? p1[0] : lMo[0]} y2={dong ? p1[1] : lMo[1]} stroke={mau} strokeWidth={2.5} strokeLinecap="round" />
      {dy
        ? <><line x1={g[0] - 6} x2={g[0] + 6} y1={g[1]} y2={g[1]} stroke="#475569" strokeWidth={1.5} /><line x1={g[0] - 3.5} x2={g[0] + 3.5} y1={g[1] + 3} y2={g[1] + 3} stroke="#475569" strokeWidth={1.5} /></>
        : <><line y1={g[1] - 6} y2={g[1] + 6} x1={g[0]} x2={g[0]} stroke="#475569" strokeWidth={1.5} /><line y1={g[1] - 3.5} y2={g[1] + 3.5} x1={g[0] + dx * 3} x2={g[0] + dx * 3} stroke="#475569" strokeWidth={1.5} /></>}
    </>
  }
  const nx = t.loai === "dtd" ? (t.huong === "d" ? cx + 10 : cx) : t.x + (t.ngang ? (t.nhan === "p" ? -4 : 4) : lx)
  const ny = t.loai === "dtd" ? (t.huong === "d" ? cy + 4 : cy - 9) : t.ngang ? t.y - 12 : t.y + 4
  const na = t.loai === "dtd" ? (t.huong === "d" ? "start" : "middle") : t.ngang ? (t.nhan === "p" ? "start" : "end") : anchor
  return (
    <g className={cn("cursor-pointer", moi && "animate-pulse")} onClick={onBam}>
      <title>{`${tenTB(t.id)} – đang ${dong ? "đóng" : "mở"}. Bấm để ${dong ? "mở" : "đóng"}`}</title>
      {hinh}
      <text x={nx} y={ny} textAnchor={na} fontSize={t.loai === "mc" ? 12 : 10} fontWeight={t.loai === "mc" ? 700 : 500} fill="#1e293b">{ten}</text>
      <circle cx={cx} cy={cy} r={12} fill="#fff" fillOpacity={0} />
    </g>
  )
}

function KetQuaView({ p, kq, cd, onLai }: { p: Phien; kq: KetQua; cd: CaiDat; onLai?: () => void }) {
  const khoaSai = new Set(kq.saiTB.map((x) => `${x.s}|${x.tb}|${x.tt}`))
  const hdTen = (id: string) => p.kb.hanhDong.find((h) => h.id === id)?.ten ?? id
  const lam = p.log.filter((x) => x.loai !== "nn")
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle>{p.kb.ten}</CardTitle>
            <p className="text-muted-foreground text-[13px]">Trường hợp: {p.th.ten} · Nguồn: {p.th.nguon}</p>
          </div>
          <div className="flex gap-2 print:hidden">
            <Button variant="outline" onClick={() => window.print()}><Printer className="size-4" />In</Button>
            {onLai && <Button onClick={onLai}><RotateCcw className="size-4" />Làm lại</Button>}
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className={cn("rounded-lg p-3 text-center", kq.dat ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
            <p className="text-[13px]">Tổng điểm</p><p className="text-3xl font-bold">{kq.tong}</p><p className="font-semibold">{kq.dat ? "Đạt" : "Không đạt"} (từ {kq.datTu})</p>
          </div>
          <Diem ten="Trình tự bước" d={kq.trinhTu} max={cd.trinhTu} chu={`${kq.buocDung}/${kq.buocChuan} bước đúng thứ tự${kq.bay.length ? ` · ${kq.bay.length} bước bẫy` : ""}${kq.nguyenNhanDung ? "" : " · sai nguyên nhân"}`} />
          <Diem ten="Thao tác sơ đồ" d={kq.thaoTac} max={cd.thaoTac} chu={`${kq.ttDung}/${kq.ttChuan} thao tác đúng thứ tự${kq.saiTB.length ? ` · ${kq.saiTB.length} thao tác sai` : ""}`} />
          <Diem ten="Thời gian" d={kq.thoiGian} max={cd.thoiGian} chu={`Tổng ${fmtGiay(kq.tongGiay)} · chuẩn ${p.kb.thoiGianChuan} phút`} />
          <div className="rounded-lg border p-3 text-[13px]">
            <p>Phản hồi: <b>{kq.phanHoi === null ? "—" : `${Math.round(kq.phanHoi)} giây`}</b></p>
            <p className="mt-1">Nguyên nhân chọn: <b>{kq.nguyenNhanChon ?? "Chưa chọn"}</b></p>
            <Badge className={cn("mt-1", kq.nguyenNhanDung ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>{kq.nguyenNhanDung ? "Đúng nhóm tín hiệu" : "Sai"}</Badge>
          </div>
        </CardContent>
      </Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Quy trình chuẩn</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead className="w-8">#</TableHead><TableHead>Bước</TableHead><TableHead>Nguồn</TableHead><TableHead className="w-16">Bạn</TableHead></TableRow></TableHeader>
              <TableBody>
                {p.th.buoc.map((b, i) => {
                  const coLam = laTT(b) ? lam.some((x) => x.loai === "tt" && x.tb === b.tb && x.tt === b.tt) : lam.some((x) => x.loai === "hd" && x.hd === b.hd)
                  return (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell className="whitespace-normal">{laTT(b) ? <b>{`${b.tt === "dong" ? "Đóng" : "Mở"} ${tenTB(b.tb)}`}</b> : hdTen(b.hd)}</TableCell>
                      <TableCell className="text-muted-foreground text-[12px] whitespace-normal">{b.nguon}</TableCell>
                      <TableCell>{coLam ? <Badge className="bg-green-100 text-green-700">Có</Badge> : <Badge className="bg-red-100 text-red-700">Thiếu</Badge>}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle className="text-[15px] font-semibold text-[#1E293B]">Thao tác của bạn</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead className="w-16">Giờ</TableHead><TableHead>Thao tác</TableHead><TableHead className="w-24">Đánh giá</TableHead></TableRow></TableHeader>
              <TableBody>
                {p.log.map((x, i) => {
                  const laBay = x.loai === "hd" && p.kb.hanhDong.find((h) => h.id === x.hd)?.bay
                  const sai = x.loai === "tt" && khoaSai.has(`${x.s}|${x.tb}|${x.tt}`)
                  return (
                    <TableRow key={i} className={cn((laBay || sai) && "bg-red-50")}>
                      <TableCell className="font-mono">{fmtGiay(x.s)}</TableCell>
                      <TableCell className="whitespace-normal">{x.text}{x.loai === "tt" && x.viPham && <span className="block text-[12px] text-red-700">Vi phạm liên động: {x.viPham}</span>}</TableCell>
                      <TableCell>{laBay ? <Badge className="bg-red-100 text-red-700">Bước bẫy</Badge> : sai ? <Badge className="bg-red-100 text-red-700">Sai</Badge> : null}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Diem({ ten, d, max, chu }: { ten: string; d: number; max: number; chu: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-[13px]">{ten}</p>
      <p className="text-2xl font-bold">{d}<span className="text-muted-foreground text-base font-normal">/{max}</span></p>
      <p className="text-muted-foreground text-[12px]">{chu}</p>
    </div>
  )
}
