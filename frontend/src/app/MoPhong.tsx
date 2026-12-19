// M7. Diễn tập sự cố 7 bước (GĐ12): Tình trạng → Hiện tượng → Xử lý ban đầu → Kiểm tra → Nguyên nhân → Hành động → Rút kinh nghiệm.
// Sơ đồ ĐN4, tủ rơ-le, cảnh báo như cũ. Liên động (R11) và chấm điểm (R16) do máy chủ tính; lượt lưu theo người tập (F37).
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { BellOff, BellRing, Check, CheckCircle2, CircleAlert, Dices, GraduationCap, Lightbulb, Play, Printer, RotateCcw, Search, Send, Shuffle, Square, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { ChonKichBan, THONG_TIN_TRONG, ThongTinVaOn, type ThongTinNguoi } from "./DienTapPhu"
import {
  BAO_CAO_TRONG, BUOC_7, HINH_THUC_BAO_CAO, KHA_NANG, NGUOI_SO_BO, NHOM_KB, TEN_CAP, THU_TUC, TINH_TRANG,
  dayDaLam, dienBienDayDu, fmtGiay, khoaBuoc,
  type BaoCao, type CaiDat, type Cap, type CoRele, type KetQua, type KichBan, type NhatKy, type TT, type TTMayPhat, type TruongHop,
} from "./moPhongLogic"
import { CHINH_LUU, DAY, KHOI, NHAN, THANH_CAI, THIET_BI, tenTB, type TBSoDo } from "./soDoDN4"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: string; nguon: string }
type NguoiTap = { id: number; hoTen: string; chucDanh: string }
const KHOA_NGUOI = "dien-tap-nguoi"
const TU_RELE: { ten: string; co: string[] }[] = [
  { ten: "REC670", co: ["Trip", "Trip L1", "Trip L2", "Trip L3", "Retrip", "BFP TRBU", "TCS TC1 OP", "TCS TC2 OP", "SF6 cấp 1", "SF6 cấp 2"] },
  { ten: "RED670", co: ["Start", "Trip", "87L"] },
  { ten: "REL670", co: ["Start", "Trip", "21 Z1"] },
  { ten: "REG670", co: ["Start", "Trip", "87G"] },
]
const MAU_TT: Record<TT, string> = { dong: "#dc2626", mo: "#16a34a" }
const TIEU_DE = "text-[15px] font-semibold text-[#1E293B]"

/** Một lượt đang làm. buoc: 1 Hiện tượng, 2 Xử lý ban đầu, 3 Kiểm tra, 4 Nguyên nhân, 5 Hành động (đếm từ 0 như BUOC_7) */
type Phien = {
  kb: KichBan; th: TruongHop; cap: Cap; buoc: number; batDau: number
  tt: Record<string, TT>; so: Record<string, number>; mf: Record<string, TTMayPhat>
  co: CoRele[]; canhBao: { s: number; t: string }[]; coi: boolean
  daPhat: number; log: NhatKy[]; doiLuc: Record<string, number>
  /** hành động bước 6, xếp lẫn */
  thuTuHD: string[]
  phutKT: number; nnChot: string | null; bc: BaoCao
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
/** Hai trường hợp có ít nhất một mục kiểm tra cho kết quả khác nhau (như máy chủ) */
const phanBiet = (kb: KichBan, a: string, b: string) => (kb.mucKiemTra ?? []).some((m) => (m.ketQua[a] ?? "") !== (m.ketQua[b] ?? ""))
const nnDung = (kb: KichBan, th: TruongHop, chon: string | null) => {
  if (!chon) return false
  if (chon === th.id) return true
  const t2 = kb.truongHop.find((t) => t.id === chon)
  return !!t2 && t2.nhomTH === th.nhomTH && !phanBiet(kb, chon, th.id)
}
/** Mục kiểm tra giúp nhận ra trường hợp: cần kiểm tra và kết quả khác nhau giữa các trường hợp */
const mucPhanBiet = (kb: KichBan, thId: string) =>
  (kb.mucKiemTra ?? []).filter((m) => m.can.includes(thId) && new Set(kb.truongHop.map((t) => m.ketQua[t.id] ?? "")).size > 1)
const tenHD = (kb: KichBan, id: string) => kb.hanhDong.find((h) => h.id === id)?.ten ?? id

/** M9. Sát hạch: cùng màn hình, nhưng bốc đề ngẫu nhiên, che tên kịch bản, không báo đúng sai đến bước 7 */
export function SatHach() { return <ManMoPhong satHach /> }
export function MoPhong() { return <ManMoPhong /> }

function ManMoPhong({ satHach = false }: { satHach?: boolean }) {
  const [kho, setKho] = useState<MucKB[] | null>(null)
  const [nguoiDS, setNguoiDS] = useState<NguoiTap[] | null>(null)
  const [nv, setNv] = useState(() => localStorage.getItem(KHOA_NGUOI) ?? "")
  const [tt, setTt] = useState<ThongTinNguoi>(THONG_TIN_TRONG)
  const [cap, setCap] = useState<Cap>(satHach ? "sat-hach" : "luyen")
  const [thHoc, setThHoc] = useState("")
  const [nhomBoc, setNhomBoc] = useState("")
  const [dangBoc, setDangBoc] = useState(false)
  const [cd, setCd] = useState<CaiDat | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [chon, setChon] = useState("")
  const [kb, setKb] = useState<KichBan | null>(null)
  const [p, setP] = useState<Phien | null>(null)
  const [kq, setKq] = useState<{ ketQua: KetQua; id: number } | null>(null)
  const [bay, setBay] = useState(0)
  const [dang, setDang] = useState(false)
  /** đã bấm "Bắt đầu diễn tập": đang ở bước 1, đồng hồ 00:00 đứng yên đến khi bấm "Đã nắm tình trạng – Bắt đầu" */
  const [buoc1, setBuoc1] = useState(false)
  const pRef = useRef(p); pRef.current = p

  const nguoi = nguoiDS?.find((n) => String(n.id) === nv)
  const taiTT = useCallback(async (id: string) => {
    if (!id) { setTt(THONG_TIN_TRONG); return }
    try { setTt(await api<ThongTinNguoi>(`/dien-tap/nguoi/${id}`)) } catch { setTt(THONG_TIN_TRONG) }
  }, [])
  const tai = useCallback(async () => {
    setLoi(null)
    try {
      const [ds, c, ng] = await Promise.all([
        api<{ kichBan: MucKB[] }>("/mo-phong/kich-ban"), api<CaiDat>("/mo-phong/cai-dat"), api<NguoiTap[]>("/sat-hach/nhan-vien"),
      ])
      setNguoiDS(ng)
      // người đã nhớ trên máy này mà bị ẩn hoặc xóa: bỏ nhớ
      setNv((x) => (ng.some((n) => String(n.id) === x) ? x : ""))
      setCd(c)
      if (satHach) { setKho(ds.kichBan); return }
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
      setKho(ds2)
      setChon((x) => (xem && ds2.some((k) => k.id === xem) ? xem : x || ds2[0]?.id || ""))
    } catch (e) { setLoi((e as Error).message) }
  }, [satHach])
  useEffect(() => { void tai() }, [tai])
  useEffect(() => { if (nv) localStorage.setItem(KHOA_NGUOI, nv); else localStorage.removeItem(KHOA_NGUOI); void taiTT(nv) }, [nv, taiTT])
  // tải đủ kịch bản đang chọn
  useEffect(() => {
    if (!chon || satHach) return
    let bo = false
    setKb(null)
    api<KichBan>(`/mo-phong/kich-ban/${encodeURIComponent(chon)}`).then((k) => { if (!bo) { setKb(k); setThHoc(k.truongHop[0]?.id ?? "") } }, (e) => { if (!bo) setLoi((e as Error).message) })
    return () => { bo = true }
  }, [chon, satHach])

  // đồng hồ: phát diễn biến theo thời gian (từ bước 2)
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
          if (m.coi) n.coi = true
          Object.entries(m.doi ?? {}).forEach(([k, v]) => { n.tt[k] = v; n.doiLuc[k] = Date.now() })
          Object.assign(n.so, m.so ?? {})
          n.mf = { ...n.mf, ...(m.mayPhat ?? {}) }
        }
        return n
      })
    }, 250)
    return () => clearInterval(id)
  }, [p, kq])

  const moPhien = (k: KichBan, thId: string, c: Cap) => {
    const th = k.truongHop.find((t) => t.id === thId) ?? k.truongHop[0]
    setKq(null); setBay(0); setBuoc1(false)
    setP({
      kb: k, th, cap: c, buoc: 1, batDau: Date.now(), tt: { ...k.banDau.tt }, so: { ...k.banDau.so }, mf: mayPhatBanDau(k), co: [], canhBao: [], coi: false,
      daPhat: 0, log: [], doiLuc: {}, thuTuHD: tron(k.hanhDong.filter((h) => !h.bay && !h.banDau).map((h) => h.id)),
      phutKT: 0, nnChot: null, bc: { ...BAO_CAO_TRONG },
    })
  }
  /** Bước 1 → 2: chọn trường hợp (Học: người tập chọn; Luyện: máy chủ bốc theo R18; Sát hạch: đề đã bốc) rồi chạy đồng hồ */
  const batDau = async (k: KichBan, thKhac?: string) => {
    if (!nv) { toast.error("Chọn tên người tập trước"); return }
    if (cap === "hoc") { moPhien(k, thKhac ?? thHoc, cap); return }
    if (cap === "sat-hach") { moPhien(k, k.truongHopBoc ?? k.truongHop[0].id, cap); return }
    setDang(true)
    try {
      const r = await api<{ truongHop: string }>("/dien-tap/boc", { body: { nhanVien: Number(nv), kichBan: k.id, cap } })
      moPhien(k, r.truongHop, cap)
    } catch (e) { toast.error((e as Error).message) } finally { setDang(false) }
  }
  /** đổi kịch bản: bỏ lượt và kết quả cũ, chỉ hiện tình trạng; chỉ chạy khi bấm Bắt đầu */
  const chonKB = (id: string) => { setP(null); setKq(null); setBay(0); setBuoc1(false); setChon(id) }
  const ngauNhien = () => {
    if (!kho?.length) return
    const ds = kho.length > 1 ? kho.filter((k) => k.id !== chon) : kho
    chonKB(ds[Math.floor(Math.random() * ds.length)].id)
  }
  const bocDe = async () => {
    setDangBoc(true)
    try {
      const k = await api<KichBan>("/sat-hach/boc-de", { body: { nhom: nhomBoc ? Number(nhomBoc) : null } })
      setP(null); setKq(null); setBay(0); setBuoc1(false); setKb(k)
    } catch (e) { toast.error((e as Error).message) } finally { setDangBoc(false) }
  }
  const giay = () => (p ? (Date.now() - p.batDau) / 1000 : 0)
  const ghi = (x: NhatKy, doi?: Partial<Phien>) => setP((c) => c && { ...c, ...doi, log: [...c.log, x] })

  /** bấm hành động: lần đầu là làm, bấm lại là bỏ. Hành động đầu tiên ở bước 2 thì sang bước 3 */
  const bamHD = (id: string) => {
    if (!p) return
    const da = dayDaLam(p.log).includes(`hd:${id}`)
    ghi({ s: giay(), loai: da ? "bo" : "hd", hd: id, text: `${da ? "Bỏ: " : ""}${tenHD(p.kb, id)}` },
      { buoc: p.buoc === 1 ? 2 : p.buoc, coi: !da && id === "xac-nhan" ? false : p.coi })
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
  const kiemTra = (id: string) => {
    if (!p) return
    const m = p.kb.mucKiemTra?.find((x) => x.id === id)
    if (!m || p.log.some((x) => x.loai === "kt" && x.muc === id)) return
    ghi({ s: giay(), loai: "kt", muc: id, text: `Kiểm tra: ${m.gi} → ${m.ketQua[p.th.id] ?? "Bình thường."}` }, { phutKT: p.phutKT + m.phut })
  }
  const chotNN = (id: string, lyDo: string) => {
    if (!p) return
    const t = p.kb.truongHop.find((x) => x.id === id)!
    ghi({ s: giay(), loai: "nn", th: id, text: `Chốt nguyên nhân: ${t.ten}${lyDo.trim() ? ` (lý do: ${lyDo.trim()})` : ""}` }, { nnChot: id, bc: { ...p.bc, lyDo: lyDo.trim() } })
  }
  const baoSoBo = (ds: string[]) => {
    if (!p || !ds.length) return
    ghi({ s: giay(), loai: "bc", text: `Báo cáo sơ bộ: ${ds.join(", ")}` }, { buoc: p.buoc === 1 ? 2 : p.buoc, bc: { ...p.bc, soBo: [...new Set([...p.bc.soBo, ...ds])] } })
  }
  /** Học: gợi ý mục kiểm tra (bước 4) hoặc bước chuẩn kế tiếp chưa làm (bước 3, 6), kèm nguồn */
  const [goiY, setGoiY] = useState<string | null>(null)
  const xinGoiY = () => {
    if (!p) return
    let t = ""
    if (p.buoc === 3) {
      const da = new Set(p.log.flatMap((x) => (x.loai === "kt" ? [x.muc] : [])))
      const m = (p.kb.mucKiemTra ?? []).find((x) => x.can.includes(p.th.id) && !da.has(x.id))
      t = m ? `Nên kiểm tra: ${m.gi} (${m.viTri})` : "Đã kiểm tra đủ các mục cần thiết. Bấm Đã kiểm tra xong."
    } else {
      const lam = dayDaLam(p.log)
      const b = p.th.buoc.find((x) => !lam.includes(khoaBuoc(x)))
      t = b ? `Bước tiếp theo: ${"tb" in b ? `${b.tt === "dong" ? "Đóng" : "Mở"} ${tenTB(b.tb)} trên sơ đồ` : tenHD(p.kb, b.hd)}${b.nguon ? ` · Nguồn: ${b.nguon}` : ""}` : "Đã làm đủ các bước chuẩn. Điền báo cáo kết luận rồi bấm Kết thúc."
    }
    setGoiY(t)
    ghi({ s: giay(), loai: "goi-y", text: `Gợi ý: ${t}` })
  }
  useEffect(() => { setGoiY(null) }, [p?.buoc])

  const ketThuc = async () => {
    if (!p) return
    setDang(true)
    try {
      const r = await api<{ ketQua: KetQua; kichBan: KichBan; id: number }>("/dien-tap/nop", {
        body: { nhanVien: Number(nv), cap: p.cap, kichBan: p.kb.id, truongHop: p.th.id, nhatKy: p.log, tongGiay: giay(), baoCao: p.bc },
      })
      // máy chủ trả lại kịch bản đầy đủ (Sát hạch: lộ tên, nguồn) để đối chiếu
      setP({ ...p, kb: r.kichBan, th: r.kichBan.truongHop.find((t) => t.id === p.th.id) ?? p.th, buoc: 6 })
      setKq({ ketQua: r.ketQua, id: r.id })
      toast.success("Đã lưu kết quả lượt diễn tập")
      void taiTT(nv)
    } catch (e) { toast.error((e as Error).message, { description: "Chưa chấm được. Bấm Kết thúc lần nữa." }) } finally { setDang(false) }
  }
  const lamLai = (khac: boolean) => {
    if (!p) return
    if (p.cap === "hoc") {
      const ds = p.kb.truongHop
      const th = khac ? ds[(ds.findIndex((t) => t.id === p.th.id) + 1) % ds.length].id : p.th.id
      setThHoc(th); moPhien(p.kb, th, "hoc")
    } else void batDau(p.kb)
  }

  if (loi && !kho) return <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription></Alert>
  if (!kho || !cd || !nguoiDS) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  if (!kho.length) return <Alert><AlertDescription>Chưa có kịch bản nào. Người có mã PIN thêm kịch bản trong Biên soạn.</AlertDescription></Alert>
  if (!nguoiDS.length) return <Alert><AlertDescription>Chưa có nhân viên nào trong danh sách. Người có mã PIN thêm nhân viên trong Biên soạn → Nhân viên.</AlertDescription></Alert>
  const dangLam = !!p && !kq
  const kbXem = p?.kb ?? kb
  const chuan = kbXem?.thoiGianChuan
  const dongHo = bay + (p?.phutKT ?? 0) * 60
  const quaGio = !!(p && !kq && chuan && dongHo > chuan * 60)
  const buocHien = !p ? (buoc1 ? 0 : -1) : kq ? 6 : p.buoc
  const capHien = p?.cap ?? cap

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[24px] leading-tight font-bold text-[#0F172A]">{satHach ? "Sát hạch" : "Diễn tập sự cố"}</h2>
        <p className="mt-1 text-[12.5px] font-medium text-[#64748B]">{satHach
          ? "Bốc ngẫu nhiên một đề trong kho kịch bản, người thi không biết trước sự cố; đúng sai chỉ hiện ở bước 7"
          : "Xử lý theo trình tự Hiện tượng → Kiểm tra → Nguyên nhân → Hành động trên sơ đồ Nhà máy Đồng Nai 4"}</p>
      </div>
      {/* thanh trên cùng */}
      <Card className="py-3">
        <CardContent className="flex flex-wrap items-center gap-3 px-4">
          <div className="flex items-center gap-1.5">
            <UserRound className="text-muted-foreground size-4" aria-hidden />
            <NativeSelect aria-label="Người tập" value={nv} onChange={(e) => setNv(e.target.value)} disabled={dangLam} className="min-w-52">
              <NativeSelectOption value="">{satHach ? "Chọn người thi…" : "Chọn tên người tập…"}</NativeSelectOption>
              {nguoiDS.map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.hoTen}{n.chucDanh ? ` – ${n.chucDanh}` : ""}</NativeSelectOption>)}
            </NativeSelect>
            {nv && !dangLam && <Button variant="ghost" size="sm" onClick={() => setNv("")}>Đổi người</Button>}
          </div>
          {satHach ? <>
            <NativeSelect aria-label="Nhóm" value={nhomBoc} onChange={(e) => setNhomBoc(e.target.value)} disabled={dangLam} className="min-w-64">
              <NativeSelectOption value="">Cả kho kịch bản</NativeSelectOption>
              {([1, 2, 3] as const).map((n) => <NativeSelectOption key={n} value={String(n)}>{NHOM_KB[n]}</NativeSelectOption>)}
            </NativeSelect>
            {!dangLam && <Button variant={kb && !p ? "outline" : "default"} disabled={!nv || dangBoc} onClick={() => void bocDe()}>{dangBoc ? <Spinner className="size-4" /> : <Shuffle className="size-4" />}Bốc đề</Button>}
          </> : <>
            <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Cấp">
              {(["hoc", "luyen"] as const).map((c) => (
                <Button key={c} size="sm" variant={cap === c ? "default" : "ghost"} disabled={dangLam} onClick={() => { setCap(c); setP(null); setKq(null); setBuoc1(false) }}>{TEN_CAP[c]}</Button>
              ))}
              <Button size="sm" variant="ghost" disabled={dangLam} onClick={() => { location.hash = "sat-hach" }}><GraduationCap className="size-4" />Sát hạch</Button>
            </div>
            <ChonKichBan kho={kho} chon={chon} onChon={chonKB} nhomTen={NHOM_KB} disabled={dangLam} lichOn={tt.lichOn} className="w-full md:w-[42%]" />
            {(!p || kq) && <Button variant="outline" title="Chọn ngẫu nhiên một kịch bản (chưa chạy)" onClick={ngauNhien} className="h-11 border-dashed border-[#0284C7] bg-[#EFF6FF] text-[#0369A1] hover:bg-[#DBEAFE] hover:text-[#0369A1]"><Dices className="size-4" />Ngẫu nhiên</Button>}
            {cap === "hoc" && kb && !dangLam && (
              <NativeSelect aria-label="Trường hợp nguyên nhân" value={thHoc} onChange={(e) => setThHoc(e.target.value)} className="min-w-56">
                {kb.truongHop.map((t, i) => <NativeSelectOption key={t.id} value={t.id}>Trường hợp {i + 1}: {t.ten}</NativeSelectOption>)}
              </NativeSelect>
            )}
          </>}
          <div className="ml-auto flex items-center gap-3">
            {dangLam && (
              <span className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold", p.coi ? "animate-pulse bg-red-600 text-white" : "bg-muted text-muted-foreground")}>
                {p.coi ? <BellRing className="size-4" /> : <BellOff className="size-4" />}{p.coi ? "Còi đang kêu" : "Còi tắt"}
              </span>
            )}
            {p ? <>
              <span className={cn("font-mono text-2xl font-semibold tabular-nums", quaGio && "text-red-600")} aria-label="Đồng hồ">{fmtGiay(kq ? kq.ketQua.tongGiay : dongHo)}</span>
              {chuan && <span className={cn("text-[13px]", quaGio ? "font-semibold text-red-600" : "text-muted-foreground")}>{quaGio ? `quá ${chuan} phút chuẩn` : `chuẩn ${chuan} phút`}</span>}
            </> : buoc1 && chuan ? <>
              <span className="font-mono text-2xl font-semibold tabular-nums" aria-label="Đồng hồ">00:00</span>
              <span className="text-muted-foreground text-[13px]">chuẩn {chuan} phút</span>
            </> : chuan ? <span className="text-[12.5px] font-medium text-[#64748B]">Thời gian chuẩn: {chuan} phút</span> : null}
            {dangLam && <HuyLuot onHuy={() => { setP(null); setKq(null) }} />}
            {/* nút chính duy nhất: ở bước 1 */}
            {buoc1 && !p && kb && <Button disabled={!nv || dang} onClick={() => void batDau(kb)} className="h-11 rounded-lg px-5 text-[15px]">{dang ? <Spinner className="size-4" /> : <Play className="size-4" />}Đã nắm tình trạng – Bắt đầu</Button>}
          </div>
        </CardContent>
      </Card>

      <ThanhBuoc hien={buocHien} />
      {!nv && <Alert><UserRound className="size-4" /><AlertDescription>Chọn tên của bạn ở ô đầu thanh trên cùng. Kết quả mọi lượt được lưu theo người tập; ứng dụng nhớ tên trên máy này.</AlertDescription></Alert>}

      {!p && (kb ? <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
          <div className="space-y-4">
            <TinhHuong kb={kb} satHach={satHach} cap={cap} buoc1={buoc1} coNguoi={!!nv} onBatDau={() => setBuoc1(true)} />
            {buoc1 && <Card className="py-2"><CardContent className="px-2"><SoDo tt={kb.banDau.tt} mf={mayPhatBanDau(kb)} doiLuc={{}} onBam={() => toast.info("Bấm Đã nắm tình trạng – Bắt đầu để thao tác trên sơ đồ")} /></CardContent></Card>}
          </div>
          {satHach ? (
            <Card className="gap-3">
              <CardHeader><CardTitle className={TIEU_DE}>Quy định</CardTitle></CardHeader>
              <CardContent>
                <ul className="list-disc space-y-1 pl-5 text-[14.5px] leading-[1.6] text-[#334155]">
                  <li>Người thi: <b>{nguoi?.hoTen ?? "chưa chọn"}</b>. Phạm vi đề: {nhomBoc ? NHOM_KB[Number(nhomBoc) as 1 | 2 | 3] : "cả kho kịch bản"}.</li>
                  <li>Đồng hồ chạy từ lúc bấm Bắt đầu; mỗi mục kiểm tra cộng thêm thời gian ghi trên mục.</li>
                  <li>Tên kịch bản, đúng sai và đáp án chỉ hiện ở bước 7.</li>
                  <li>Đạt từ {cd.dat}/100 điểm và không có lỗi nghiêm trọng (vi phạm liên động, thao tác nguy hiểm).</li>
                  <li>Kết quả được lưu; người có mã PIN xem ở Biên soạn → Sát hạch.</li>
                </ul>
              </CardContent>
            </Card>
          ) : <ThongTinVaOn kb={kb} tt={tt} kho={kho} onChon={chonKB} coNguoi={!!nv} dat={cd.dat} />}
        </div> : satHach
        ? <Card><CardContent className="space-y-2 pt-6 text-[15px]">
            <p>Chọn người thi và nhóm kịch bản, rồi bấm <b>Bốc đề</b>. Ứng dụng bốc ngẫu nhiên một kịch bản và một nguyên nhân, không cho biết tên. Người thi làm đủ 7 bước rồi bấm <b>Kết thúc</b>.</p>
            <p className="text-muted-foreground text-[13px]">Kết quả được lưu lại; người có mã PIN xem ở Biên soạn → Sát hạch.</p>
          </CardContent></Card>
        : <div className="flex justify-center p-6"><Spinner className="size-6" /></div>)}

      {p && kq && <KetQuaView p={p} kq={kq.ketQua} luotId={kq.id} ghiChuCu={tt.lanTruoc[p.kb.id]?.ghiChu} onLai={p.cap === "sat-hach" ? undefined : lamLai} />}
      {dangLam && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-4">
            <Card className="py-2"><CardContent className="px-2"><SoDo tt={p.tt} mf={p.mf} doiLuc={p.doiLuc} onBam={(t) => void bamTB(t)} /></CardContent></Card>
            {goiY && <Alert className="border-[#0284C7] bg-[#EFF6FF] text-[#1E3A8A]"><Lightbulb className="size-4" /><AlertDescription className="text-[#1E3A8A]">{goiY}</AlertDescription></Alert>}
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <div className="space-y-4">
                {(p.buoc === 1 || p.buoc === 2) && <BuocBanDau p={p} onHD={bamHD} onBao={baoSoBo} onTiep={() => setP({ ...p, buoc: 3 })} goiY={p.cap === "hoc" ? xinGoiY : undefined} />}
                {p.buoc === 3 && <BuocKiemTra p={p} onKT={kiemTra} onTiep={() => setP({ ...p, buoc: 4 })} goiY={p.cap === "hoc" ? xinGoiY : undefined} />}
                {p.buoc === 4 && <BuocNguyenNhan p={p} onChot={chotNN} onTiep={() => setP({ ...p, buoc: 5 })} />}
                {p.buoc === 5 && <BuocHanhDong p={p} onHD={bamHD} goiY={p.cap === "hoc" ? xinGoiY : undefined} />}
              </div>
              <div className="space-y-4">
                {p.buoc === 5 && <BaoCaoKetLuan p={p} onDoi={(bc) => setP({ ...p, bc })} dang={dang} onKetThuc={() => void ketThuc()} />}
                <Card className="gap-3">
                  <CardHeader><CardTitle className={TIEU_DE}>Nhật ký thao tác</CardTitle></CardHeader>
                  <CardContent className="max-h-72 space-y-1 overflow-auto text-[13px]">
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
              <CardHeader><CardTitle className={TIEU_DE}>Thông số</CardTitle></CardHeader>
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
              <CardHeader><CardTitle className={TIEU_DE}>Cảnh báo</CardTitle></CardHeader>
              <CardContent className="max-h-56 space-y-1 overflow-auto text-[13px]">
                {!p.canhBao.length && <p className="text-muted-foreground">Chưa có cảnh báo.</p>}
                {p.canhBao.map((c, i) => <p key={i} className="font-medium text-red-700"><span className="text-muted-foreground font-mono font-normal">{fmtGiay(c.s)}</span> {c.t}</p>)}
              </CardContent>
            </Card>
            <Card className="gap-3">
              <CardHeader><CardTitle className={TIEU_DE}>Mặt tủ rơ-le</CardTitle></CardHeader>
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
      {!dangLam && !p && capHien === "hoc" && <p className="text-[12.5px] font-medium text-[#64748B]">Cấp Học: bạn tự chọn trường hợp nguyên nhân, có nút Gợi ý; lượt Học không tính vào Cần ôn lại và tiến độ.</p>}
    </div>
  )
}

function HuyLuot({ onHuy }: { onHuy: () => void }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="ghost" size="sm"><X className="size-4" />Hủy lượt</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hủy lượt đang làm?</AlertDialogTitle>
          <AlertDialogDescription>Các thao tác của lượt này bị bỏ, không chấm điểm và không lưu.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Làm tiếp</AlertDialogCancel>
          <AlertDialogAction onClick={onHuy}>Hủy lượt</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Thanh 7 bước; bước đã qua không quay lại được */
function ThanhBuoc({ hien }: { hien: number }) {
  return (
    <ol className="grid grid-cols-4 gap-1 rounded-lg border bg-card p-2 sm:grid-cols-7" aria-label="Các bước diễn tập">
      {BUOC_7.map((b, i) => (
        <li key={b} aria-current={i === hien ? "step" : undefined} className={cn("flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12.5px] leading-tight",
          i === hien ? "bg-primary font-semibold text-primary-foreground" : i < hien ? "text-foreground" : "text-muted-foreground")}>
          <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border text-[11px]", i === hien ? "border-primary-foreground" : i < hien && "border-green-600 bg-green-600 text-white")}>
            {i < hien ? <Check className="size-3" /> : i + 1}
          </span>{b}
        </li>
      ))}
    </ol>
  )
}

/** Nút hành động có số thứ tự trong dãy đang làm; bấm lại là bỏ */
function NutHD({ p, id, onHD }: { p: Phien; id: string; onHD: (id: string) => void }) {
  const so = dayDaLam(p.log).indexOf(`hd:${id}`) + 1
  return (
    <Button variant="outline" aria-pressed={!!so} onClick={() => onHD(id)}
      className={cn("h-auto w-full justify-start gap-2 py-1.5 text-left text-[14px] font-normal whitespace-normal",
        so && "border-primary bg-primary/15 font-medium text-primary ring-1 ring-primary hover:bg-primary/20")}>
      {so ? <span className="bg-primary text-primary-foreground flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold">{so}</span>
        : <span className="border-muted-foreground/40 size-6 shrink-0 rounded-full border" />}
      <span>{tenHD(p.kb, id)}</span>
    </Button>
  )
}

function NutGoiY({ onGoiY }: { onGoiY?: () => void }) {
  return onGoiY ? <Button variant="outline" size="sm" onClick={onGoiY}><Lightbulb className="size-4" />Gợi ý</Button> : null
}

/** Bước 2 – 3: đọc hiện tượng, xử lý ban đầu, báo cáo sơ bộ (F30, F31) */
function BuocBanDau({ p, onHD, onBao, onTiep, goiY }: { p: Phien; onHD: (id: string) => void; onBao: (ds: string[]) => void; onTiep: () => void; goiY?: () => void }) {
  const [mo, setMo] = useState(false)
  const [chon, setChon] = useState<string[]>([])
  const ds = p.kb.hanhDong.filter((h) => h.banDau && !h.bay)
  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle className={TIEU_DE}>{p.buoc === 1 ? "Bước 2 – Hiện tượng" : "Bước 3 – Xử lý ban đầu và báo cáo sơ bộ"}</CardTitle>
        <NutGoiY onGoiY={goiY} />
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-[13.5px] text-[#475569]">{p.buoc === 1
          ? "Theo dõi cảnh báo, cờ rơ-le và còi bên phải. Bấm hành động xử lý ban đầu đầu tiên là sang bước 3."
          : "Bấm các hành động ban đầu theo thứ tự bạn cho là đúng (bấm lại để bỏ), báo cáo sơ bộ nếu cần, rồi sang kiểm tra."}</p>
        {ds.length ? <div className="flex flex-col gap-1.5">{ds.map((h) => <NutHD key={h.id} p={p} id={h.id} onHD={onHD} />)}</div>
          : <p className="text-muted-foreground text-[13.5px]">Kịch bản này không có hành động ban đầu riêng.</p>}
        {!!p.bc.soBo.length && <p className="text-[13.5px]"><span className="font-semibold">Đã báo sơ bộ:</span> {p.bc.soBo.join(", ")}</p>}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => { setChon([]); setMo(true) }}><Send className="size-4" />Báo cáo sơ bộ</Button>
          <Button onClick={onTiep}>Sang kiểm tra</Button>
        </div>
      </CardContent>
      <Dialog open={mo} onOpenChange={setMo}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Báo cáo sơ bộ</DialogTitle>
            <DialogDescription>Chọn những người được báo. Báo cáo sơ bộ không tính điểm, được đặt cạnh đáp án ở bước 7.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-2 sm:grid-cols-2">
            {NGUOI_SO_BO.map((n) => (
              <Label key={n} className="flex items-center gap-2 text-[14px] font-normal">
                <Checkbox checked={chon.includes(n)} onCheckedChange={(v) => setChon(v ? [...chon, n] : chon.filter((x) => x !== n))} />{n}
              </Label>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMo(false)}>Đóng</Button>
            <Button disabled={!chon.length} onClick={() => { onBao(chon); setMo(false) }}>Ghi báo cáo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

/** Bước 4 – Kiểm tra: kiểm tra gì · thông số · vị trí; mỗi mục cộng thời gian vào đồng hồ (F32) */
function BuocKiemTra({ p, onKT, onTiep, goiY }: { p: Phien; onKT: (id: string) => void; onTiep: () => void; goiY?: () => void }) {
  const ds = p.kb.mucKiemTra ?? []
  const da = new Set(p.log.flatMap((x) => (x.loai === "kt" ? [x.muc] : [])))
  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle className={TIEU_DE}>Bước 4 – Kiểm tra: kiểm tra gì, thông số nào, ở đâu</CardTitle>
        {!!ds.length && <NutGoiY onGoiY={goiY} />}
      </CardHeader>
      <CardContent className="space-y-3">
        {!ds.length ? <p className="text-[14px] text-[#475569]">Kịch bản này chưa có mục kiểm tra.</p> : <>
          <p className="text-[13.5px] text-[#475569]">Chọn những mục cần kiểm tra để tìm nguyên nhân. Mỗi lần kiểm tra cộng thêm thời gian ghi trên mục; vẫn thao tác được trên sơ đồ.</p>
          <div className="grid gap-2">
            {ds.map((m) => (
              <div key={m.id} className="rounded-lg border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[14.5px] font-semibold text-[#0F172A]">{m.gi}</p>
                  <Badge variant="outline" className="shrink-0">+{m.phut} phút</Badge>
                </div>
                {m.thongSo && <p className="text-[13.5px] text-[#475569]"><span className="font-medium text-[#0F172A]">Thông số:</span> {m.thongSo}</p>}
                {m.viTri && <p className="text-[13.5px] text-[#475569]"><span className="font-medium text-[#0F172A]">Vị trí:</span> {m.viTri}</p>}
                {da.has(m.id)
                  ? <p className="bg-muted mt-2 rounded-md px-2 py-1.5 text-[14px]"><span className="font-semibold">Kết quả:</span> {m.ketQua[p.th.id] ?? "Bình thường."}</p>
                  : <Button size="sm" variant="outline" className="mt-2" onClick={() => onKT(m.id)}><Search className="size-4" />Kiểm tra</Button>}
              </div>
            ))}
          </div>
        </>}
        <Button onClick={onTiep}>{ds.length ? "Đã kiểm tra xong" : "Sang xác định nguyên nhân"}</Button>
      </CardContent>
    </Card>
  )
}

/** Bước 5 – Xác định nguyên nhân. Học, Luyện: báo đúng sai ngay; Sát hạch: không báo (F32a) */
function BuocNguyenNhan({ p, onChot, onTiep }: { p: Phien; onChot: (id: string, lyDo: string) => void; onTiep: () => void }) {
  const [chon, setChon] = useState("")
  const [lyDo, setLyDo] = useState("")
  const chot = p.nnChot
  const dung = nnDung(p.kb, p.th, chot)
  const pb = mucPhanBiet(p.kb, p.th.id)
  return (
    <Card className="gap-3">
      <CardHeader><CardTitle className={TIEU_DE}>Bước 5 – Xác định nguyên nhân</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <RadioGroup value={chot ?? chon} onValueChange={(v) => !chot && setChon(v)} className="gap-2">
          {p.kb.truongHop.map((t, i) => (
            <Label key={t.id} className={cn("flex items-start gap-3 rounded-md border p-3 text-[14.5px] font-normal", (chot ?? chon) === t.id && "border-primary")}>
              <RadioGroupItem value={t.id} disabled={!!chot} className="mt-0.5" />Trường hợp {i + 1}: {t.ten}
            </Label>
          ))}
        </RadioGroup>
        <Textarea placeholder="Lý do (không bắt buộc), ví dụ: hai cuộn Trip đứt mạch, SF6 bình thường" value={lyDo} onChange={(e) => setLyDo(e.target.value)} disabled={!!chot} />
        {!chot ? <Button disabled={!chon} onClick={() => onChot(chon, lyDo)}>Chốt nguyên nhân</Button> : (
          <div className="space-y-3">
            {p.cap === "sat-hach"
              ? <p className="text-[14.5px] text-[#475569]">Đã ghi nguyên nhân. Đúng sai hiện ở bước 7.</p>
              : dung
                ? <p className="flex items-center gap-2 text-[14.5px]"><Badge className="bg-green-100 text-green-800">Đúng</Badge>Nguyên nhân bạn chọn đúng.</p>
                : <div className="space-y-1 text-[14.5px]">
                    <p><Badge className="mr-2 bg-red-100 text-red-800">Chưa đúng</Badge>Nguyên nhân đúng là: <b>{p.th.ten}</b>.</p>
                    {!!pb.length && <p className="text-[#475569]">Kết quả kiểm tra giúp phân biệt: {pb.map((m) => `${m.gi}: ${m.ketQua[p.th.id]}`).join(" · ")}</p>}
                    <p className="text-[#475569]">Bạn làm tiếp bước 6 theo nguyên nhân đúng.</p>
                  </div>}
            <Button onClick={onTiep}>Sang hành động</Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

/** Bước 6 – Hành động theo nguyên nhân: mọi hành động của mọi trường hợp, xếp lẫn, không có bước bẫy (F33) */
function BuocHanhDong({ p, onHD, goiY }: { p: Phien; onHD: (id: string) => void; goiY?: () => void }) {
  const [tim, setTim] = useState("")
  const ds = p.thuTuHD.filter((id) => tenHD(p.kb, id).toLowerCase().includes(tim.trim().toLowerCase()))
  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <CardTitle className={TIEU_DE}>Bước 6 – Hành động theo nguyên nhân</CardTitle>
        <NutGoiY onGoiY={goiY} />
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-[13.5px] text-[#475569]">Bấm hành động theo thứ tự bạn cho là đúng, bấm lại để bỏ. Đóng/mở thiết bị thì bấm thẳng trên sơ đồ. Danh sách gồm hành động của mọi nguyên nhân trong kịch bản.</p>
        <Input placeholder="Tìm hành động…" value={tim} onChange={(e) => setTim(e.target.value)} />
        <div className="flex flex-col gap-1.5">
          {ds.map((id) => <NutHD key={id} p={p} id={id} onHD={onHD} />)}
          {!ds.length && <p className="text-muted-foreground text-[13.5px]">Không có hành động phù hợp.</p>}
        </div>
      </CardContent>
    </Card>
  )
}

/** Báo cáo kết luận (F34): không tính điểm */
function BaoCaoKetLuan({ p, onDoi, dang, onKetThuc }: { p: Phien; onDoi: (bc: BaoCao) => void; dang: boolean; onKetThuc: () => void }) {
  const bc = p.bc
  const dat = (k: Partial<BaoCao>) => onDoi({ ...bc, ...k })
  const bat = (ds: string[], x: string, v: boolean) => (v ? [...ds, x] : ds.filter((y) => y !== x))
  const nn = p.kb.truongHop.find((t) => t.id === p.nnChot)
  const soTT = p.log.filter((x) => x.loai === "hd" || x.loai === "tt").length
  return (
    <Card className="gap-3">
      <CardHeader><CardTitle className={TIEU_DE}>Báo cáo kết luận</CardTitle></CardHeader>
      <CardContent className="space-y-3 text-[14px]">
        <p className="text-[12.5px] font-medium text-[#64748B]">Không tính điểm; được đặt cạnh đáp án tham khảo ở bước 7.</p>
        <div className="space-y-1.5">
          <p className="font-semibold">Hình thức báo cáo</p>
          {HINH_THUC_BAO_CAO.map((h) => <Label key={h} className="flex items-center gap-2 font-normal"><Checkbox checked={bc.hinhThuc.includes(h)} onCheckedChange={(v) => dat({ hinhThuc: bat(bc.hinhThuc, h, !!v) })} />{h}</Label>)}
        </div>
        <p><span className="font-semibold">Nguyên nhân:</span> {nn?.ten ?? "chưa chốt"}</p>
        <p><span className="font-semibold">Thao tác đã thực hiện:</span> {soTT} thao tác (theo nhật ký)</p>
        <div className="space-y-1.5">
          <p className="font-semibold">Tình trạng hiện tại</p>
          <RadioGroup value={bc.tinhTrang} onValueChange={(v) => dat({ tinhTrang: v })} className="gap-1.5">
            {TINH_TRANG.map((t) => <Label key={t} className="flex items-center gap-2 font-normal"><RadioGroupItem value={t} />{t}</Label>)}
          </RadioGroup>
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold">Khả năng vận hành</p>
          <RadioGroup value={bc.khaNang} onValueChange={(v) => dat({ khaNang: v })} className="gap-1.5">
            {KHA_NANG.map((t) => <Label key={t} className="flex items-center gap-2 font-normal"><RadioGroupItem value={t} />{t}</Label>)}
          </RadioGroup>
          {bc.khaNang === "Hạn chế công suất" && <Input inputMode="decimal" placeholder="Số MW" value={bc.mw} onChange={(e) => dat({ mw: e.target.value })} className="max-w-40" />}
        </div>
        <div className="space-y-1.5">
          <p className="font-semibold">Thủ tục sau sự cố</p>
          {THU_TUC.map((h) => <Label key={h} className="flex items-center gap-2 font-normal"><Checkbox checked={bc.thuTuc.includes(h)} onCheckedChange={(v) => dat({ thuTuc: bat(bc.thuTuc, h, !!v) })} />{h}</Label>)}
        </div>
        <Textarea placeholder="Kiến nghị (ghi tự do)" value={bc.kienNghi} onChange={(e) => dat({ kienNghi: e.target.value })} />
        <Button className="w-full" variant="destructive" disabled={dang} onClick={onKetThuc}>{dang ? <Spinner className="size-4" /> : <Square className="size-4" />}Kết thúc</Button>
      </CardContent>
    </Card>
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

/** Bước 1 – Tình trạng thiết bị trước sự cố, kèm cách làm 7 bước */
function TinhHuong({ kb, satHach, cap, buoc1, coNguoi, onBatDau }: { kb: KichBan; satHach?: boolean; cap: Cap; buoc1: boolean; coNguoi: boolean; onBatDau: () => void }) {
  const { nhan, con } = tachTinhHuong(kb.banDau.ghiChu)
  const cachLam = [
    "Đọc tình trạng thiết bị và sơ đồ, bấm Đã nắm tình trạng – Bắt đầu",
    "Theo dõi cảnh báo, cờ rơ-le; xử lý ban đầu, báo cáo sơ bộ",
    "Kiểm tra: chọn mục cần kiểm tra để tìm nguyên nhân",
    cap === "sat-hach" ? "Chốt nguyên nhân (đúng sai hiện ở bước 7)" : "Chốt nguyên nhân: ứng dụng báo đúng sai ngay",
    "Làm hành động theo nguyên nhân, điền báo cáo kết luận, bấm Kết thúc",
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-[20px] leading-[1.35] font-bold text-[#0F172A]">{kb.ten}</CardTitle>
        <p className="flex flex-wrap items-center gap-2 text-[12.5px] font-medium text-[#64748B]">
          {satHach ? "Tên kịch bản được che đến bước 7" : `${NHOM_KB[kb.nhom]} · Nhà máy Đồng Nai 4 · Nguồn: ${kb.nguon}`}
          {nhan && <span className="bg-muted text-foreground rounded-full border px-2 py-0.5 text-[12px] font-medium">{nhan}</span>}
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <p className="mb-1 text-[15px] font-semibold text-[#1E293B]">Bước 1 – Tình trạng thiết bị trước sự cố</p>
          {con.length ? <ul className="flex flex-wrap gap-2" aria-label="Trạng thái ban đầu">{con.flatMap((g) => g.split(";")).map((g) => g.trim().replace(/\.$/, "")).filter(Boolean).map((g) => (
            <li key={g} className="flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 text-[14px] text-[#334155]">
              <span className={cn("size-2.5 shrink-0 rounded-full", mauTrangThai(g))} aria-hidden />{g}
            </li>
          ))}</ul> : <p className="text-[14px] text-[#475569]">Xem trạng thái các thiết bị trên sơ đồ bên dưới.</p>}
        </div>
        <div className="rounded-r-lg border-l-4 border-l-[#0284C7] bg-[#EFF6FF] px-4 py-3 text-[14px] leading-[1.5] text-[#1E3A8A]">
          <p className="mb-2 flex items-center gap-1.5 text-[15px] font-semibold"><Lightbulb className="size-4 text-[#0284C7]" />Cách làm – đọc kỹ trước khi bắt đầu</p>
          <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {cachLam.map((t, i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <span className="flex items-center gap-2">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#0284C7] text-[12px] font-semibold text-white">{i + 1}</span>
                  {i < cachLam.length - 1 && <span className="hidden h-0.5 flex-1 bg-[#0284C7]/30 lg:block" aria-hidden />}
                </span>
                <span>{t}</span>
              </li>
            ))}
          </ol>
        </div>
        {!buoc1 && <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!coNguoi} onClick={onBatDau} className="h-11 rounded-lg px-5 text-[15px]"><Play className="size-4" />{satHach ? "Bắt đầu" : "Bắt đầu diễn tập"}</Button>
          {!coNguoi && <span className="text-[13px] text-[#64748B]">Chọn tên người tập ở thanh trên cùng trước.</span>}
        </div>}
        {buoc1 && <p className="text-[13.5px] text-[#475569]">Đồng hồ đứng ở 00:00. Đọc tình trạng và sơ đồ bên dưới, rồi bấm <b>Đã nắm tình trạng – Bắt đầu</b> ở thanh trên cùng.</p>}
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

const DANH_GIA: Record<string, { chu: string; mau: string }> = {
  dung: { chu: "Đúng", mau: "bg-green-100 text-green-800" },
  "sai-thu-tu": { chu: "Sai thứ tự", mau: "bg-amber-100 text-amber-900" },
  thieu: { chu: "Thiếu", mau: "bg-red-100 text-red-800" },
  "khong-thuoc": { chu: "Không thuộc nguyên nhân này", mau: "bg-amber-100 text-amber-900" },
}

/** Bước 7 – Rút kinh nghiệm (F35) */
function KetQuaView({ p, kq, luotId, ghiChuCu, onLai }: { p: Phien; kq: KetQua; luotId: number; ghiChuCu?: string; onLai?: (khac: boolean) => void }) {
  const [ghiChu, setGhiChu] = useState("")
  const [daLuu, setDaLuu] = useState(false)
  const [dangLuu, setDangLuu] = useState(false)
  useEffect(() => { setGhiChu(""); setDaLuu(false) }, [luotId])
  const luuGhiChu = async () => {
    setDangLuu(true)
    try { await api(`/dien-tap/luot/${luotId}/ghi-chu`, { method: "PUT", body: { ghiChu } }); setDaLuu(true); toast.success("Đã lưu ghi chú") }
    catch (e) { toast.error((e as Error).message) } finally { setDangLuu(false) }
  }
  const muc = p.kb.mucKiemTra ?? []
  const da = new Set(kq.daKiemTra), can = new Set(kq.canKiemTra)
  const lam = useMemo(() => dayDaLam(p.log), [p.log])
  const chuan = kq.doiChieu.filter((x) => x.danhGia !== "khong-thuoc")
  const dg = new Map(kq.doiChieu.map((x) => [x.khoa, x.danhGia]))
  const tenKhoa = (k: string) => kq.doiChieu.find((x) => x.khoa === k)?.ten ?? (k.startsWith("tb:") ? `${k.split(":")[1] === "dong" ? "Đóng" : "Mở"} ${tenTB(k.split(":")[2])}` : tenHD(p.kb, k.slice(3)))
  const dapAn = p.th.dapAnBaoCao ?? p.kb.dapAnBaoCao
  const diem: [string, number | null, number][] = [
    ...(kq.coKiemTra ? [["Kiểm tra", kq.kiemTra, kq.toiDa.kiemTra] as [string, number | null, number]] : []),
    ["Nguyên nhân", kq.nguyenNhan, kq.toiDa.nguyenNhan], ["Hành động", kq.hanhDong, kq.toiDa.hanhDong], ["Thời gian", kq.thoiGian, kq.toiDa.thoiGian],
  ]
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-[20px] font-bold text-[#0F172A]">Bước 7 – Rút kinh nghiệm: {p.kb.ten}</CardTitle>
            <p className="text-[12.5px] font-medium text-[#64748B]">{TEN_CAP[p.cap]} · Trường hợp: {p.th.ten}{p.th.nguon ? ` · Nguồn: ${p.th.nguon}` : ""}</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="outline" onClick={() => window.print()}><Printer className="size-4" />In</Button>
            {onLai && <Button variant="outline" onClick={() => onLai(false)}><RotateCcw className="size-4" />Làm lại</Button>}
            {onLai && p.kb.truongHop.length > 1 && <Button onClick={() => onLai(true)}><Shuffle className="size-4" />Làm lại với nguyên nhân khác</Button>}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-[32px] leading-none font-bold">{kq.tong}</span><span className="text-muted-foreground">/ 100 điểm</span>
            <Badge className={kq.dat ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{kq.dat ? "Đạt" : "Không đạt"} (từ {kq.datTu})</Badge>
            {kq.nghiemTrong.map((n) => <Badge key={n} className="bg-red-100 whitespace-normal text-red-800">Lỗi nghiêm trọng: {n}</Badge>)}
          </div>
          <div className={cn("grid gap-2", diem.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3")}>
            {diem.map(([t, d, m]) => (
              <div key={t} className="rounded-md border p-2"><p className="text-[13px] text-[#64748B]">{t}</p><p className="text-[20px] font-bold">{String(d ?? 0).replace(".", ",")}<span className="text-muted-foreground text-[14px] font-normal"> / {m}</span></p></div>
            ))}
          </div>
          <p className="text-[14.5px] text-[#334155]">
            Nguyên nhân bạn chọn: <b>{kq.nguyenNhanChon ?? "chưa chọn"}</b>{" "}
            <Badge className={kq.nguyenNhanDung ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{kq.nguyenNhanDung ? "Đúng" : "Sai"}</Badge>
            {!kq.nguyenNhanDung && <> · Nguyên nhân đúng: <b>{kq.truongHop}</b></>}
            {" "}· Thời gian {fmtGiay(kq.tongGiay)} / chuẩn {kq.chuanPhut} phút (đã cộng thời gian kiểm tra)
          </p>
          {p.th.baiHoc && <div className="rounded-r-lg border-l-4 border-l-[#0284C7] bg-[#EFF6FF] px-4 py-2 text-[14.5px] text-[#1E3A8A]"><b>Bài học chính:</b> {p.th.baiHoc}</div>}
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="gap-3">
          <CardHeader><CardTitle className={TIEU_DE}>Bạn đã làm</CardTitle></CardHeader>
          <CardContent>
            {!lam.length ? <p className="text-muted-foreground text-[14px]">Chưa làm hành động hay thao tác nào.</p> : (
              <ol className="space-y-1.5 text-[14px]">
                {lam.map((k, i) => {
                  const d = DANH_GIA[dg.get(k) ?? "khong-thuoc"]
                  return <li key={`${k}-${i}`} className="flex items-start gap-2"><span className="w-5 shrink-0 text-right text-[#64748B]">{i + 1}.</span><span className="flex-1">{tenKhoa(k)}</span><Badge className={cn("shrink-0", d.mau)}>{d.chu}</Badge></li>
                })}
              </ol>
            )}
          </CardContent>
        </Card>
        <Card className="gap-3">
          <CardHeader><CardTitle className={TIEU_DE}>Chuẩn ({kq.truongHop})</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead className="w-8">#</TableHead><TableHead>Bước</TableHead><TableHead>Nguồn</TableHead><TableHead className="w-28">Bạn</TableHead></TableRow></TableHeader>
              <TableBody>
                {chuan.map((x, i) => (
                  <TableRow key={x.khoa}>
                    <TableCell>{i + 1}</TableCell>
                    <TableCell className="whitespace-normal">{x.khoa.startsWith("tb:") ? <b>{x.ten}</b> : x.ten}
                      {x.danhGia !== "dung" && x.khoa.startsWith("tb:") && <a href="#lien-dong" className="text-primary block text-[12px] underline print:hidden">Xem bảng liên động</a>}</TableCell>
                    <TableCell className="text-[12px] whitespace-normal text-[#64748B]">{x.nguon}</TableCell>
                    <TableCell><Badge className={DANH_GIA[x.danhGia].mau}>{DANH_GIA[x.danhGia].chu}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {!!muc.length && (
        <Card className="gap-3">
          <CardHeader><CardTitle className={TIEU_DE}>Bảng phân biệt nguyên nhân</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Mục kiểm tra</TableHead>{p.kb.truongHop.map((t, i) => <TableHead key={t.id} className={cn("whitespace-normal", t.id === p.th.id && "text-[#0F172A]")}>Trường hợp {i + 1}{t.id === p.th.id ? " (lượt này)" : ""}</TableHead>)}</TableRow></TableHeader>
              <TableBody>
                {muc.map((m) => {
                  const khac = new Set(p.kb.truongHop.map((t) => m.ketQua[t.id] ?? "")).size > 1
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="align-top whitespace-normal">
                        <span className="flex items-start gap-1.5">
                          {da.has(m.id) ? <Check className="mt-0.5 size-4 shrink-0 text-green-700" aria-label="Đã kiểm tra" /> : can.has(m.id) ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-red-600" aria-label="Cần kiểm tra mà bỏ sót" /> : <span className="size-4 shrink-0" />}
                          {m.gi}
                        </span>
                        {m.viTri && <span className="block pl-5.5 text-[12.5px] text-[#64748B]">{m.viTri}</span>}
                      </TableCell>
                      {p.kb.truongHop.map((t) => <TableCell key={t.id} className={cn("align-top whitespace-normal", khac && "font-semibold")}>{m.ketQua[t.id] ?? ""}</TableCell>)}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <p className="mt-2 text-[12.5px] font-medium text-[#64748B]">Dấu tích: đã kiểm tra · dấu chấm than: cần kiểm tra mà bỏ sót · chữ đậm: kết quả khác nhau giữa các trường hợp.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card className="gap-3">
          <CardHeader><CardTitle className={TIEU_DE}>Báo cáo của bạn và đáp án tham khảo</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-[14px]">
            {!!p.bc.soBo.length && <p><span className="font-semibold">Báo cáo sơ bộ:</span> {p.bc.soBo.join(", ")}</p>}
            <div className="flex flex-wrap gap-1.5">
              {HINH_THUC_BAO_CAO.filter((h) => p.bc.hinhThuc.includes(h) || dapAn?.hinhThuc.includes(h)).map((h) => {
                const chon = p.bc.hinhThuc.includes(h), dung = !dapAn || dapAn.hinhThuc.includes(h)
                return <Badge key={h} className={cn("whitespace-normal", !dapAn ? "bg-muted text-foreground" : chon && dung ? "bg-green-100 text-green-800" : chon ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-800")}>
                  {h}{dapAn && (chon && dung ? "" : chon ? " (thừa)" : " (thiếu)")}
                </Badge>
              })}
              {!p.bc.hinhThuc.length && !dapAn && <span className="text-muted-foreground">Chưa chọn hình thức báo cáo.</span>}
            </div>
            <p><span className="font-semibold">Tình trạng:</span> {p.bc.tinhTrang || "chưa chọn"}{dapAn?.tinhTrang && dapAn.tinhTrang !== p.bc.tinhTrang && <span className="text-[#64748B]"> · đáp án: {dapAn.tinhTrang}</span>}</p>
            <p><span className="font-semibold">Khả năng vận hành:</span> {p.bc.khaNang ? `${p.bc.khaNang}${p.bc.khaNang === "Hạn chế công suất" && p.bc.mw ? ` (${p.bc.mw} MW)` : ""}` : "chưa chọn"}{dapAn?.khaNang && dapAn.khaNang !== p.bc.khaNang && <span className="text-[#64748B]"> · đáp án: {dapAn.khaNang}</span>}</p>
            {(!!p.bc.thuTuc.length || !!dapAn?.thuTuc.length) && <div>
              <p className="font-semibold">Thủ tục sau sự cố</p>
              <ul className="space-y-0.5">{THU_TUC.filter((t) => p.bc.thuTuc.includes(t) || dapAn?.thuTuc.includes(t)).map((t) => {
                const chon = p.bc.thuTuc.includes(t), dung = !dapAn || dapAn.thuTuc.includes(t)
                return <li key={t} className="flex items-center gap-1.5">{chon && dung ? <Check className="size-4 text-green-700" /> : chon ? <CircleAlert className="size-4 text-amber-700" /> : <X className="size-4 text-red-700" />}{t}{dapAn && !(chon && dung) && <span className="text-[#64748B]">{chon ? " (thừa)" : " (thiếu)"}</span>}</li>
              })}</ul>
            </div>}
            {p.bc.kienNghi && <p><span className="font-semibold">Kiến nghị:</span> {p.bc.kienNghi}</p>}
            {p.bc.lyDo && <p><span className="font-semibold">Lý do chọn nguyên nhân:</span> {p.bc.lyDo}</p>}
            <p className="text-[12.5px] font-medium text-[#64748B]">Báo cáo không tính điểm.{!dapAn && " Kịch bản này chưa có đáp án tham khảo."}</p>
          </CardContent>
        </Card>
        <Card className="gap-3 print:hidden">
          <CardHeader><CardTitle className={TIEU_DE}>Ghi chú của bạn</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {ghiChuCu && !daLuu && <p className="text-[13px] text-[#64748B]">Ghi chú lần trước: {ghiChuCu}</p>}
            <Textarea placeholder="Điều cần nhớ cho lần sau, ví dụ: kiểm tra mạch cuộn Trip trước khi kết luận" value={ghiChu} onChange={(e) => { setGhiChu(e.target.value); setDaLuu(false) }} />
            <div className="flex items-center gap-2">
              <Button variant="outline" disabled={dangLuu || !ghiChu.trim()} onClick={() => void luuGhiChu()}>{dangLuu && <Spinner className="size-4" />}Lưu ghi chú</Button>
              {daLuu && <span className="flex items-center gap-1 text-[13px] text-green-700"><CheckCircle2 className="size-4" />Đã lưu, hiện lại ở lần làm sau bài này</span>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
