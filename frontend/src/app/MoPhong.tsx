// M7. Diễn tập sự cố 6 bước: Tình trạng → Hiện tượng → Kiểm tra thiết bị → Nguyên nhân → Xử lý sự cố → Rút kinh nghiệm (bỏ xử lý ban đầu, báo cáo sơ bộ, báo cáo kết luận theo người dùng 27/12/2026).
// Sơ đồ ĐN4, tủ rơ-le, cảnh báo như cũ. Liên động (R11) và chấm điểm (R16) do máy chủ tính; lượt lưu theo người tập (F37).
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ArrowDown, ArrowRight, ArrowUp, BellOff, BellRing, Check, Dices, Lightbulb, OctagonAlert, Play, Printer, RotateCcw, Search, Shuffle, Square, TriangleAlert, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { api } from "./api"
import { ThiLyThuyet } from "./ThiLyThuyet"
import { ChonHinhThuc, PhieuDuThi, type HinhThuc } from "./PhieuDuThi"
import { ChonKichBan, THONG_TIN_TRONG, type ThongTinNguoi } from "./DienTapPhu"
import {
  BAO_CAO_TRONG, NHOM_KB, TEN_CAP,
  dayDaLam, dienBienDayDu, fmtGiay, khoaBuoc,
  type BaoCao, type CaiDat, type Cap, type CoRele, type KetQua, type KichBan, type NhatKy, type TT, type TTMayPhat, type TruongHop,
} from "./moPhongLogic"
import { CHINH_LUU, DAY, KHOI, KHUNG, NHAN, THANH_CAI, THIET_BI, nutCoDien, tenTB, type TBSoDo } from "./soDoDN4"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: string; nguon: string }
type NguoiTap = { id: number; hoTen: string; chucDanh: string }
const KHOA_NGUOI = "dien-tap-nguoi"
const TU_RELE: { ten: string; co: string[] }[] = [
  { ten: "REC670", co: ["Trip", "Trip L1", "Trip L2", "Trip L3", "Retrip", "BFP TRBU", "TCS TC1 OP", "TCS TC2 OP", "SF6 cấp 1", "SF6 cấp 2"] },
  { ten: "RED670", co: ["Start", "Trip", "87L"] },
  { ten: "REL670", co: ["Start", "Trip", "21 Z1"] },
  { ten: "REG670", co: ["Start", "Trip", "87G"] },
]
/** cảnh báo mức nặng (tác động, cắt, sự cố): biểu tượng đỏ; còn lại biểu tượng vàng */
const MUC_NANG = /trip|cắt|tác động|sự cố|dừng/i
const MAU_TT: Record<TT, string> = { dong: "#dc2626", mo: "#16a34a" }
/** màu khung dùng chung của màn hình diễn tập (bảng màu ở theme.css): viền, thanh tiêu đề, chữ tiêu đề */
const VIEN_KHUNG = "[--vien-the:var(--khung-vien)]"
const DAU_KHUNG = "border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-2.5"
const TEN_KHUNG = "t-the text-(--khung-chu)"
/** đồng hồ đếm ngược từ thời gian chuẩn; quá giờ thì ghi dấu trừ. Không có chuẩn thì đếm lên */
const demNguoc = (chuan: number | null | undefined, s: number) => {
  if (!chuan) return fmtGiay(s)
  const con = chuan * 60 - s
  return (con < 0 ? "−" : "") + fmtGiay(Math.abs(con))
}
const MAU_MAT_DIEN = "#94a3b8"
/** chiều cao chung của hàng ba cột: vừa màn hình nhưng không cao hơn sơ đồ (rộng 1000 × cao 810) cần, để khỏi thừa khoảng trống */
const CAO_KHUNG = "h-[min(clamp(540px,calc(100vh_-_240px),800px),calc(100cqw_*_0.851_+_64px))] @min-[760px]:h-[max(480px,min(clamp(540px,calc(100vh_-_240px),800px),calc((100cqw_-_292px)_*_0.851_+_64px)))] @min-[1080px]:h-[var(--h)]"
/** tên ngắn cho ô thông số: công suất tổ máy ghi P1, P2 (Q1, Q2) */
const tenNganTS = (ma: string, ten: string) => { const m = /^H(\d)\.([PQ])$/.exec(ma); return m ? `${m[2]}${m[1]}` : ten }
/** công suất tổ máy (H1.P, H2.Q…) vẽ trên sơ đồ; thông số khác hiện ở khung Thông số cột trái */
const laCongSuat = (ma: string) => /^H\d\.[PQ]$/.test(ma)
const CAC_BUOC = ["Hiện tượng", "Kiểm tra thiết bị", "Xác định nguyên nhân", "Xử lý sự cố", "Rút kinh nghiệm"]
const LOAI_SU_KIEN: Record<string, { ten: string; mau: string }> = {
  cb: { ten: "Cảnh báo", mau: "bg-red-100 text-red-800" },
  tt: { ten: "Thao tác", mau: "bg-blue-100 text-blue-800" },
  kt: { ten: "Kiểm tra", mau: "bg-amber-100 text-amber-800" },
  nn: { ten: "Nguyên nhân", mau: "bg-violet-100 text-violet-800" },
  hd: { ten: "Xử lý", mau: "bg-green-100 text-green-800" },
  bo: { ten: "Bỏ xử lý", mau: "bg-slate-100 text-slate-700" },
  bc: { ten: "Báo cáo", mau: "bg-slate-100 text-slate-700" },
  "goi-y": { ten: "Gợi ý", mau: "bg-slate-100 text-slate-700" },
}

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

/** M9. Sát hạch: cùng màn hình, nhưng bốc đề ngẫu nhiên, che tên kịch bản, không báo đúng sai đến bước 6 */
/** F138: Sát hạch hai thẻ: Thực hành (diễn tập như cũ) và Lý thuyết (trắc nghiệm, GĐ29). Nhớ thẻ đang mở trên máy này */
export function SatHach() {
  const [the, setThe] = useState<HinhThuc>(() => (localStorage.getItem("sat-hach-the") === "ly-thuyet" ? "ly-thuyet" : "thuc-hanh"))
  return (
    <div className="space-y-4">
      <ChonHinhThuc value={the} onChange={(v) => { setThe(v); localStorage.setItem("sat-hach-the", v) }} />
      <div className={cn(the !== "thuc-hanh" && "hidden")}><ManMoPhong satHach /></div>
      <div className={cn(the !== "ly-thuyet" && "hidden")}><ThiLyThuyet /></div>
    </div>
  )
}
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
    setKq(null); setBay(0)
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
  const chonKB = (id: string) => { setP(null); setKq(null); setBay(0); setChon(id) }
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
    if (viPham) {
      // sai liên động: không cho thao tác, thiết bị giữ nguyên trạng thái; ghi nhật ký để rút kinh nghiệm
      toast.error(`Sai liên động – không cho phép ${moi === "dong" ? "đóng" : "mở"} ${tenTB(t.id)}`, { description: `Điều kiện thao tác từ xa: ${viPham}` })
      setP((x) => x && { ...x, log: [...x.log, { s, loai: "tt", tb: t.id, tt: moi, text: `${text} (bị chặn)`, viPham, chan: true }] })
      return
    }
    setP((x) => x && { ...x, tt: { ...x.tt, [t.id]: moi }, doiLuc: { ...x.doiLuc, [t.id]: Date.now() }, log: [...x.log, { s, loai: "tt", tb: t.id, tt: moi, text }] })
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
  /** Học: gợi ý mục kiểm tra (bước 3) hoặc bước chuẩn kế tiếp chưa làm (bước 5), kèm nguồn */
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
      const bd = new Set(p.kb.hanhDong.filter((h) => h.banDau).map((h) => h.id))
      const b = p.th.buoc.find((x) => !lam.includes(khoaBuoc(x)) && !("hd" in x && bd.has(x.hd)))
      t = b ? `Bước tiếp theo: ${"tb" in b ? `${b.tt === "dong" ? "Đóng" : "Mở"} ${tenTB(b.tb)} trên sơ đồ` : tenHD(p.kb, b.hd)}${b.nguon ? ` · Nguồn: ${b.nguon}` : ""}` : "Đã làm đủ các bước chuẩn. Bấm Kết thúc."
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
  const soKB = (kho ?? []).filter((k) => !nhomBoc || String(k.nhom) === nhomBoc).length
  const lanSH = tt.satHach?.ganNhat
  const ganNhatTH = lanSH ? { ngay: new Date(lanSH.luc).toLocaleDateString("vi-VN"), diem: `${lanSH.tong} điểm`, dat: lanSH.dat } : null
  const kbXem = p?.kb ?? kb
  const chuan = kbXem?.thoiGianChuan
  const dongHo = bay + (p?.phutKT ?? 0) * 60
  const quaGio = !!(p && !kq && chuan && dongHo > chuan * 60)
  const capHien = p?.cap ?? cap

  return (
    <div className="space-y-4">
      {/* thanh trên cùng */}
      <Card className={cn(VIEN_KHUNG, "py-3")}>
        <CardContent className="flex flex-wrap items-center gap-3 px-4">
          <div className="flex items-center gap-1.5">
            <UserRound className="text-muted-foreground size-4" aria-hidden />
            <NativeSelect aria-label="Người tập" value={nv} onChange={(e) => setNv(e.target.value)} disabled={dangLam} className="min-w-44">
              <NativeSelectOption value="">{satHach ? "Chọn người thi…" : "Chọn tên người tập…"}</NativeSelectOption>
              {nguoiDS.map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.hoTen}{n.chucDanh ? ` – ${n.chucDanh}` : ""}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          {satHach ? <>
            <NativeSelect aria-label="Nhóm" value={nhomBoc} onChange={(e) => setNhomBoc(e.target.value)} disabled={dangLam} className="min-w-64">
              <NativeSelectOption value="">Cả kho kịch bản</NativeSelectOption>
              {([1, 2, 3] as const).map((n) => <NativeSelectOption key={n} value={String(n)}>{NHOM_KB[n]}</NativeSelectOption>)}
            </NativeSelect>
            {!dangLam && kb && <Button variant="outline" disabled={!nv || dangBoc} onClick={() => void bocDe()}>{dangBoc ? <Spinner className="size-4" /> : <Shuffle className="size-4" />}Bốc lại</Button>}
          </> : <>
            <div className="inline-flex rounded-md border p-0.5" role="group" aria-label="Cấp">
              {(["hoc", "luyen"] as const).map((c) => (
                <Button key={c} size="sm" variant={cap === c ? "default" : "ghost"} disabled={dangLam} onClick={() => { setCap(c); setP(null); setKq(null) }}>{TEN_CAP[c]}</Button>
              ))}
            </div>
            <ChonKichBan kho={kho} chon={chon} onChon={chonKB} nhomTen={NHOM_KB} disabled={dangLam} lichOn={tt.lichOn} className="h-9 min-w-40 flex-1" />
            {(!p || kq) && <Button variant="outline" title="Chọn ngẫu nhiên một kịch bản (chưa chạy)" onClick={ngauNhien}><Dices className="size-4" /><span className="hidden 2xl:inline">Ngẫu nhiên</span></Button>}
            {cap === "hoc" && kb && !dangLam && (
              <NativeSelect aria-label="Trường hợp nguyên nhân" value={thHoc} onChange={(e) => setThHoc(e.target.value)} className="min-w-56">
                {kb.truongHop.map((t, i) => <NativeSelectOption key={t.id} value={t.id}>Trường hợp {i + 1}: {t.ten}</NativeSelectOption>)}
              </NativeSelect>
            )}
          </>}
          <div className="ml-auto flex items-center gap-3">
            {p && !kq ? <>
              <span className={cn("font-mono text-[20px] font-semibold tabular-nums", quaGio && "text-red-600")} aria-label="Thời gian còn lại">{demNguoc(chuan, dongHo)}</span>
            </> : kb && chuan ? <span className="font-mono text-[20px] font-semibold tabular-nums" aria-label="Thời gian còn lại">{demNguoc(chuan, 0)}</span> : null}
            {dangLam && <HuyLuot onHuy={() => { setP(null); setKq(null) }} />}
            {/* nút chính duy nhất: ở bước 1 */}
            {!p && kb && <Button disabled={!nv || dang} onClick={() => void batDau(kb)}>{dang ? <Spinner className="size-4" /> : <Play className="size-4" />}Bắt đầu</Button>}
          </div>
        </CardContent>
      </Card>

      {!nv && !satHach && <Alert><UserRound className="size-4" /><AlertDescription>Chọn tên của bạn ở ô đầu thanh trên cùng. Kết quả mọi lượt được lưu theo người tập; ứng dụng nhớ tên trên máy này.</AlertDescription></Alert>}

      {!p && !kb && (satHach
        ? <PhieuDuThi nguoi={nguoi} ganNhat={ganNhatTH} soLan={tt.satHach?.soLan ?? 0} caoNhat={tt.satHach?.caoNhat != null ? `${tt.satHach.caoNhat} điểm` : null} coThe={!!nv && soKB > 0} dangBoc={dangBoc} onBoc={() => void bocDe()}
            deThi={[
              { nhan: "Kho kịch bản", giaTri: <>{kho?.length ?? 0} kịch bản <span className="text-muted-foreground font-normal">({([1, 2, 3] as const).map((n) => `Nhóm ${n}: ${kho?.filter((k) => k.nhom === n).length ?? 0}`).join(" · ")})</span></> },
              { nhan: "Bốc từ", giaTri: nhomBoc ? `${NHOM_KB[Number(nhomBoc) as 1 | 2 | 3]} (${soKB} kịch bản)` : "Cả kho" },
              { nhan: "Cách chấm", giaTri: cd ? `Nguyên nhân ${cd.nguyenNhan} · Xử lý ${cd.hanhDong}` : "—" },
              { nhan: "Mức đạt", giaTri: cd ? `Từ ${cd.dat} điểm` : "—" },
            ]}
            ghiChu="Ứng dụng bốc ngẫu nhiên một kịch bản và một nguyên nhân, không cho biết tên sự cố. Đúng sai chỉ hiện ở bước Rút kinh nghiệm; kết quả được lưu."
            canhBao={soKB === 0 && kho ? <p className="text-[13px] text-amber-700">Nhóm này chưa có kịch bản. Chọn nhóm khác hoặc Cả kho.</p> : undefined} />
        : <div className="flex justify-center p-6"><Spinner className="size-6" /></div>)}

      {(p || kb) && (() => {
        const k = p?.kb ?? kb!
        const so = p?.so ?? k.banDau.so
        const canhBao = p?.canhBao ?? []
        const co = p?.co ?? []
        // ô thông số vẽ giữa sơ đồ; sự cố làm thông số tụt về 0 (ví dụ công suất tổ máy bị cắt): nền vàng nhấp nháy, số đỏ
        const oTS = k.thongSo.map((t) => ({ ma: t.ma, ten: tenNganTS(t.ma, t.ten), tenDu: t.ten, giaTri: so[t.ma] ?? "—", donVi: t.donVi, bao: !!p && so[t.ma] === 0 && (k.banDau.so[t.ma] ?? 0) !== 0 })).sort((m, n) => (n.ma.startsWith("H2") ? 1 : 0) - (m.ma.startsWith("H2") ? 1 : 0)) // H2 bên trái, H1 bên phải như trên sơ đồ
        const tsKhac = k.thongSo.filter((t) => !laCongSuat(t.ma)).map((t) => {
          const gt = so[t.ma], goc = k.banDau.so[t.ma]
          return { ...t, gt, doi: !!p && typeof gt === "number" && typeof goc === "number" && gt !== goc ? (gt > goc ? 1 : -1) : 0 }
        })
        const coGoiY = !!p && p.cap === "hoc" && ((p.buoc === 3 && !!(p.kb.mucKiemTra ?? []).length) || p.buoc === 5)
        const suKien = p ? [
          ...p.canhBao.map((c) => ({ s: c.s, loai: "cb", text: c.t, viPham: undefined as string | undefined, kqHD: "" })),
          ...p.log.map((x) => ({ s: x.s, loai: x.loai as string, text: x.text, viPham: x.loai === "tt" ? x.viPham : undefined, kqHD: x.loai === "hd" ? ketQuaHD(x.hd) ?? "" : "" })),
        ].sort((m, n) => n.s - m.s) : []
        return <>
          <div className="@container">
            <div className="grid gap-3 [grid-template-areas:'sodo'_'buoc'_'trai'] @min-[760px]:grid-cols-[minmax(0,1fr)_280px] @min-[760px]:[grid-template-areas:'sodo_buoc'_'trai_trai'] @min-[1080px]:[--h:max(480px,min(clamp(540px,calc(100vh_-_240px),800px),calc((100cqw_-_544px)_*_0.851_+_64px)))] @min-[1080px]:grid-cols-[minmax(240px,1fr)_minmax(0,calc((var(--h)_-_64px)_*_1.175_+_16px))_minmax(300px,1fr)] @min-[1080px]:[grid-template-areas:'trai_sodo_buoc']">
              {/* giữa: sơ đồ nhất thứ, thu vừa khung */}
              <Card className={cn(VIEN_KHUNG, "gap-0 py-0 [grid-area:sodo]", CAO_KHUNG)}>
                <div className={cn(DAU_KHUNG, "flex flex-wrap items-center justify-between gap-2")}>
                  <p className={TEN_KHUNG}>Sơ đồ nhất thứ</p>
                  <div className="t-ghichu flex items-center gap-3 text-(--khung-chu)">
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{ background: MAU_TT.dong }} />Đóng</span>
                    <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{ background: MAU_TT.mo }} />Mở</span>
                    <span className="flex items-center gap-1"><span className="box-content h-1 w-3.5 rounded-sm border-2 border-white" style={{ background: MAU_MAT_DIEN }} />Thanh cái mất điện</span>
                  </div>
                </div>
                <div className="min-h-0 flex-1 p-2">
                  {p ? <SoDo className="h-full" thongSo={oTS.filter((o) => laCongSuat(o.ma))} tt={p.tt} mf={p.mf} doiLuc={p.doiLuc} onBam={(t) => kq ? toast.info("Lượt đã kết thúc. Bấm Làm lại để tập tiếp.") : void bamTB(t)} />
                    : <SoDo className="h-full" thongSo={oTS.filter((o) => laCongSuat(o.ma))} tt={k.banDau.tt} mf={mayPhatBanDau(k)} doiLuc={{}} onBam={() => toast.info("Bấm Bắt đầu để thao tác trên sơ đồ")} />}
                </div>
              </Card>

              {/* phải: các bước thực hiện */}
              <Card className={cn(VIEN_KHUNG, "gap-0 overflow-hidden py-0 [grid-area:buoc]", CAO_KHUNG)}>
                <div className={cn(DAU_KHUNG, "flex items-center justify-between gap-2")}>
                  <p className={TEN_KHUNG}>Các bước thực hiện</p>
                  {coGoiY && <NutGoiY onGoiY={xinGoiY} />}
                </div>
                <div className="min-h-0 flex-1 space-y-3 overflow-auto p-3">
                  {goiY && p && <Alert className="border-[#1D5FBF] bg-[#EFF6FF] text-[#1E3A8A]"><Lightbulb className="size-4" /><AlertDescription className="text-[#1E3A8A]">{goiY}</AlertDescription></Alert>}
                  <ol className="space-y-1">
                    {CAC_BUOC.map((ten, i) => {
                      const hien = !p ? -1 : kq ? 4 : p.buoc <= 2 ? 0 : p.buoc - 2
                      const xong = i < hien, dangO = i === hien
                      const tom = !p || !xong ? "" : i === 0 ? "Đã nắm hiện tượng"
                        : i === 1 ? `Đã kiểm tra ${new Set(p.log.flatMap((x) => (x.loai === "kt" ? [x.muc] : []))).size} mục`
                        : i === 2 ? `Đã chọn: ${p.kb.truongHop.find((t) => t.id === p.nnChot)?.ten ?? "—"}` : i === 3 ? `Đã làm ${dayDaLam(p.log).length} bước` : ""
                      return (
                        <li key={ten} className={cn("rounded-lg", dangO ? "border-primary/40 bg-primary/5 border p-3" : "px-3 py-2")}>
                          <div className="flex items-center gap-2.5">
                            <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold",
                              xong ? "border border-slate-300 text-slate-500" : dangO ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                              {xong ? <Check className="size-3.5" /> : i + 1}
                            </span>
                            <span className={cn("text-[13px]", dangO ? "font-semibold" : xong ? "font-medium text-[#334155]" : "font-medium text-muted-foreground")}>{ten}</span>
                          </div>
                          {tom && <p className="t-phu mt-0.5 pl-[34px]">{tom}</p>}
                          {dangO && p && <div className="mt-3 space-y-3">
                            {i === 0 && <BuocHienTuong />}
                            {i === 1 && <BuocKiemTra p={p} onKT={kiemTra} />}
                            {i === 2 && <BuocNguyenNhan p={p} onChot={chotNN} />}
                            {i === 4 && kq && <p className="text-[13px]"><b className="tabular-nums">{kq.ketQua.tong}</b>/100 điểm{" "}
                              <Badge className={kq.ketQua.dat ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{kq.ketQua.dat ? "Đạt" : "Không đạt"}</Badge>
                              <span className="t-phu mt-1 block">Xem chi tiết ở khung Kết quả và rút kinh nghiệm bên dưới.</span></p>}
                            {i === 3 && <BuocHanhDong p={p} onHD={bamHD} dang={dang} onKetThuc={() => void ketThuc()} />}
                            {i === 0 && <NutTiep ten="Sang kiểm tra thiết bị" onTiep={() => setP({ ...p, buoc: 3 })} />}
                            {i === 1 && <NutTiep ten="Sang xác định nguyên nhân" onTiep={() => setP({ ...p, buoc: 4 })} />}
                            {i === 2 && p.nnChot && <NutTiep ten="Sang xử lý sự cố" onTiep={() => setP({ ...p, buoc: 5 })} />}
                          </div>}
                        </li>
                      )
                    })}
                  </ol>
                  {!p && (satHach ? (
                    <div className="rounded-lg border p-3">
                      <p className="mb-1 text-[13px] font-semibold">Quy định</p>
                      <ul className="list-disc space-y-1 pl-5 text-[13px] leading-[1.55] text-[#334155]">
                        <li>Người thi: <b>{nguoi?.hoTen ?? "chưa chọn"}</b>. Phạm vi đề: {nhomBoc ? NHOM_KB[Number(nhomBoc) as 1 | 2 | 3] : "cả kho kịch bản"}.</li>
                        <li>Đồng hồ chạy từ lúc bấm Bắt đầu; mỗi mục kiểm tra cộng thêm thời gian ghi trên mục.</li>
                        <li>Tên kịch bản, đúng sai và đáp án chỉ hiện ở bước 5.</li>
                        <li>Đạt từ {cd.dat}/100 điểm và không có lỗi nghiêm trọng (vi phạm liên động, thao tác nguy hiểm).</li>
                        <li>Kết quả được lưu; người có mã PIN xem ở Biên soạn → Sát hạch.</li>
                      </ul>
                    </div>
                  ) : <p className="t-phu px-3">{nv ? "Xem sơ đồ và thông số, rồi bấm Bắt đầu ở thanh trên cùng." : "Chọn tên người tập ở thanh trên cùng, rồi bấm Bắt đầu."}</p>)}
                </div>
              </Card>

              {/* trái: thông số (nếu có), cảnh báo, mặt tủ rơ le */}
              <div className="grid content-start gap-3 [grid-area:trai] @min-[760px]:grid-cols-2 @min-[1080px]:flex @min-[1080px]:h-[var(--h)] @min-[1080px]:flex-col">
                {tsKhac.length > 0 && <Card className={cn(VIEN_KHUNG, "shrink-0 gap-0 py-0")}>
                  <div className={DAU_KHUNG}><p className={TEN_KHUNG}>Thông số</p></div>
                  <div className="grid max-h-36 gap-0.5 overflow-auto bg-(--khung-nen) px-2 py-1.5">
                    {tsKhac.map((t) => (
                      <div key={t.ma} title={t.ten} className={cn("flex items-center gap-1.5 rounded-sm border px-1.5 py-[3px] text-[11px] leading-none",
                        t.doi ? "border-amber-400 bg-amber-50 font-semibold text-[#0F172A]" : "border-slate-200 bg-white text-[#475569]")}>
                        <span className="min-w-0 flex-1 truncate">{t.ten}</span>
                        {t.doi > 0 && <ArrowUp className="size-3 shrink-0 text-amber-600" aria-label="tăng" />}
                        {t.doi < 0 && <ArrowDown className="size-3 shrink-0 text-amber-600" aria-label="giảm" />}
                        <span className={cn("shrink-0 font-mono font-semibold tabular-nums", t.doi ? "text-red-700" : "text-[#0F172A]")}>{typeof t.gt === "number" ? t.gt.toLocaleString("vi-VN") : "—"}</span>
                        <span className="w-10 shrink-0 truncate font-normal text-[#64748B]">{t.donVi}</span>
                      </div>
                    ))}
                  </div>
                </Card>}
                <Card className={cn(VIEN_KHUNG, "gap-0 py-0 @min-[1080px]:min-h-0 @min-[1080px]:flex-1")}>
                  <div className={cn(DAU_KHUNG, "flex items-center justify-between gap-2")}>
                    <p className={cn(TEN_KHUNG, "flex items-center gap-2")}>Cảnh báo{!!canhBao.length && <Badge className="bg-red-100 text-red-800">{canhBao.length}</Badge>}</p>
                    {p && <button type="button" disabled={!p.coi} onClick={() => setP({ ...p, coi: false })} title={p.coi ? "Bấm để giải trừ còi" : undefined}
                      className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold", p.coi ? "animate-pulse bg-red-600 text-white" : "bg-muted text-muted-foreground")}>
                      {p.coi ? <BellRing className="size-3.5" /> : <BellOff className="size-3.5" />}{p.coi ? "Giải trừ còi" : "Còi tắt"}
                    </button>}
                  </div>
                  <div className="max-h-32 space-y-1 overflow-auto px-4 py-2.5 text-[13px] @min-[1080px]:max-h-none @min-[1080px]:min-h-0 @min-[1080px]:flex-1">
                    {!canhBao.length && <p className="text-muted-foreground">Chưa có cảnh báo.</p>}
                    {canhBao.map((c, i) => {
                      const nang = MUC_NANG.test(c.t)
                      return <p key={i} className="flex items-start gap-1.5 text-[#0F172A]">
                        {nang ? <OctagonAlert className="mt-0.5 size-3.5 shrink-0 text-red-600" aria-label="Tác động, cắt" /> : <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-amber-500" aria-label="Báo động" />}
                        <span className="text-muted-foreground shrink-0 font-mono">{fmtGiay(c.s)}</span><span className={cn(i === 0 && "font-semibold")}>{c.t}</span></p>
                    })}
                  </div>
                </Card>
                <Card className={cn(VIEN_KHUNG, "shrink-0 gap-0 py-0")}>
                  <div className={DAU_KHUNG}><p className={TEN_KHUNG}>Mặt tủ rơ le</p></div>
                  <div className="divide-y divide-(--khung-vien) bg-(--khung-nen) px-2 py-0.5">
                    {TU_RELE.map((tu) => {
                      const them = co.filter((c) => c.tu === tu.ten && !tu.co.includes(c.co)).map((c) => c.co)
                      const den = [...tu.co, ...them]
                      return (
                        <div key={tu.ten} className="grid grid-cols-[3.6rem_repeat(3,minmax(0,1fr))] items-center gap-0.5 py-1">
                          <p className="self-start pt-[3px] text-[11px] font-semibold text-[#0F172A]" style={{ gridRow: `span ${Math.ceil(den.length / 3)}` }}>{tu.ten}</p>
                          {den.map((c) => {
                            const sang = co.some((x) => x.tu === tu.ten && x.co === c)
                            return <span key={c} title={c} className={cn("flex min-w-0 items-center gap-1 rounded-sm border px-1 py-[3px] text-[11px] leading-none",
                              sang ? "border-amber-400 bg-amber-50 font-semibold text-[#0F172A]" : "border-slate-200 bg-white text-[#475569]")}>
                              <span className={cn("size-1.5 shrink-0 rounded-full", sang ? "bg-red-500 shadow-[0_0_5px_#ef4444]" : "bg-slate-300")} /><span className="truncate">{c}</span></span>
                          })}
                        </div>
                      )
                    })}
                  </div>
                </Card>
              </div>
            </div>
          </div>

          {/* dưới: nhật ký sự kiện hết chiều ngang; kết thúc rồi thì chia đôi với Rút kinh nghiệm */}
          <div className="@container">
          <div className={cn("grid items-start gap-3", p && kq && "@min-[1080px]:grid-cols-2")}>
          {p && kq && <KetQuaView p={p} kq={kq.ketQua} onLai={p.cap === "sat-hach" ? undefined : lamLai} />}
          <Card className={cn(VIEN_KHUNG, "gap-0 py-0", kq && "flex h-[680px] flex-col")}>
            <div className={cn(DAU_KHUNG, "flex items-center justify-between")}>
              <p className={TEN_KHUNG}>Nhật ký sự kiện</p>
              {!!suKien.length && <span className="t-ghichu text-(--khung-chu)">{suKien.length} sự kiện · mới nhất ở trên</span>}
            </div>
            <div className={cn("overflow-auto", kq ? "min-h-0 flex-1" : "max-h-56")}>
              {!suKien.length ? <p className="text-muted-foreground px-4 py-3 text-[13px]">{p ? "Chưa có sự kiện." : "Chưa có sự kiện. Bấm Bắt đầu để chạy kịch bản."}</p> : (
                <table className="w-full text-[13px]">
                  <thead className="bg-muted/60 sticky top-0 text-left">
                    <tr><th className="w-24 px-4 py-1.5 font-medium">Thời gian</th><th className="w-32 px-2 py-1.5 font-medium">Loại</th><th className="px-2 py-1.5 font-medium">Nội dung</th></tr>
                  </thead>
                  <tbody>
                    {suKien.map((x, i) => {
                      const l = LOAI_SU_KIEN[x.loai] ?? LOAI_SU_KIEN["goi-y"]
                      return (
                        <tr key={i} className="border-t align-top">
                          <td className="text-muted-foreground px-4 py-1.5 font-mono tabular-nums">{fmtGiay(x.s)}</td>
                          <td className="px-2 py-1.5"><Badge className={l.mau}>{l.ten}</Badge></td>
                          <td className={cn("px-2 py-1.5", x.viPham ? "font-medium text-red-700" : x.loai === "cb" && "font-medium text-[#0F172A]")}>
                            {x.text}{x.viPham && ` – sai liên động (${x.viPham})`}
                            {x.kqHD && <span className="text-primary block">→ {x.kqHD}</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </Card>
          </div>
          </div>
        </>
      })()}
      {!dangLam && !p && capHien === "hoc" && <p className="t-phu font-medium">Cấp Học: bạn tự chọn trường hợp nguyên nhân, có nút Gợi ý; lượt Học không tính vào Cần ôn lại và tiến độ.</p>}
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

/** Nút hành động có số thứ tự trong dãy đang làm; bấm lại là bỏ */
function NutHD({ p, id, onHD }: { p: Phien; id: string; onHD: (id: string) => void }) {
  const so = dayDaLam(p.log).indexOf(`hd:${id}`) + 1
  return (
    <Button variant="outline" aria-pressed={!!so} onClick={() => onHD(id)}
      className={cn("h-auto w-full items-start justify-start gap-2 bg-white px-2.5 py-1.5 text-left text-[13px] font-normal whitespace-normal",
        so && "border-primary bg-primary/10 font-medium text-primary hover:bg-primary/15")}>
      <SoTT so={so || null} on={!!so} />
      <span>{tenHD(p.kb, id)}</span>
    </Button>
  )
}

function NutGoiY({ onGoiY }: { onGoiY?: () => void }) {
  return onGoiY ? <Button variant="outline" size="sm" onClick={onGoiY}><Lightbulb className="size-4" />Gợi ý</Button> : null
}

/** Ô số thứ tự nhỏ (thay nút tròn): chọn thì nền xanh */
function SoTT({ so, on }: { so: number | null; on: boolean }) {
  return <span className={cn("mt-px flex size-[18px] shrink-0 items-center justify-center rounded text-[11px] font-semibold",
    on ? "bg-primary text-primary-foreground" : "border border-slate-300 text-slate-500")}>{so ?? ""}</span>
}

/** Nút sang bước tiếp: chỉ biểu tượng mũi tên, rê chuột hiện tên */
function NutTiep({ ten, onTiep }: { ten: string; onTiep: () => void }) {
  return (
    <div className="flex justify-end">
      <Button variant="outline" size="sm" title={ten} aria-label={ten} onClick={onTiep}
        className="border-primary/30 text-primary hover:bg-primary/10 hover:text-primary h-7 gap-1 rounded-full bg-white px-3 text-[12px] font-medium">
        Tiếp<ArrowRight className="size-3.5" />
      </Button>
    </div>
  )
}

/** Bước 1 – Hiện tượng */
function BuocHienTuong() {
  return <p className="t-phu">Theo dõi cảnh báo, rơ le, trạng thái sơ đồ nhất thứ.</p>
}

/** Bước 2 – Kiểm tra thiết bị: kiểm tra gì · thông số · vị trí; mỗi mục cộng thời gian vào đồng hồ (F32) */
function BuocKiemTra({ p, onKT }: { p: Phien; onKT: (id: string) => void }) {
  const ds = p.kb.mucKiemTra ?? []
  const da = new Set(p.log.flatMap((x) => (x.loai === "kt" ? [x.muc] : [])))
  return <>
    {!ds.length ? <p className="t-phu">Kịch bản này chưa có mục kiểm tra.</p> : <>
      <p className="t-phu">Chọn những mục cần kiểm tra để tìm nguyên nhân.</p>
      <div className="grid gap-2">
        {ds.map((m) => (
          <div key={m.id} className="rounded-lg border bg-white p-2.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[13px] font-semibold text-[#0F172A]">{m.gi}</p>
              <Badge variant="outline" className="shrink-0">+{m.phut} phút</Badge>
            </div>
            {m.thongSo && <p className="t-phu"><span className="font-medium text-[#0F172A]">Thông số:</span> {m.thongSo}</p>}
            {m.viTri && <p className="t-phu"><span className="font-medium text-[#0F172A]">Vị trí:</span> {m.viTri}</p>}
            {da.has(m.id)
              ? <p className="bg-muted mt-2 rounded-md px-2 py-1.5 text-[13px]"><span className="font-semibold">Kết quả:</span> {m.ketQua[p.th.id] ?? "Bình thường."}</p>
              : <Button size="sm" variant="outline" className="mt-2" onClick={() => onKT(m.id)}><Search className="size-4" />Kiểm tra</Button>}
          </div>
        ))}
      </div>
    </>}
  </>
}

/** Bước 3 – Xác định nguyên nhân. Học, Luyện: báo đúng sai ngay; Sát hạch: không báo (F32a) */
function BuocNguyenNhan({ p, onChot }: { p: Phien; onChot: (id: string, lyDo: string) => void }) {
  const [chon, setChon] = useState("")
  const [lyDo, setLyDo] = useState("")
  const chot = p.nnChot
  const dung = nnDung(p.kb, p.th, chot)
  const pb = mucPhanBiet(p.kb, p.th.id)
  return <>
    <div role="radiogroup" aria-label="Nguyên nhân" className="flex flex-col gap-1.5">
      {p.kb.truongHop.map((t) => {
        const on = (chot ?? chon) === t.id
        return (
          <button key={t.id} type="button" role="radio" aria-checked={on} disabled={!!chot && !on} onClick={() => !chot && setChon(t.id)}
            className={cn("flex items-start gap-2 rounded-md border bg-white px-2.5 py-1.5 text-left text-[13px] transition-colors",
              on ? "border-primary bg-primary/10 text-primary font-medium" : "hover:bg-muted/60", chot && !on && "opacity-50")}>
            <span className={cn("mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border", on ? "border-primary" : "border-slate-400")}>
              {on && <span className="bg-primary size-2 rounded-full" />}
            </span>{t.ten}
          </button>
        )
      })}
    </div>
    <Textarea rows={2} placeholder="Lý do (không bắt buộc)" value={lyDo} onChange={(e) => setLyDo(e.target.value)} disabled={!!chot} className="min-h-0 bg-white text-[13px]" />
    {!chot ? <Button size="sm" disabled={!chon} onClick={() => onChot(chon, lyDo)}>Chốt nguyên nhân</Button> : (
      <div className="space-y-3">
        {p.cap === "sat-hach"
          ? <p className="t-phu">Đã ghi nguyên nhân. Đúng sai hiện ở bước 5.</p>
          : dung
            ? <p className="flex items-center gap-2 text-[13px]"><Badge className="bg-green-100 text-green-800">Đúng</Badge>Nguyên nhân bạn chọn đúng.</p>
            : <div className="space-y-1 text-[13px]">
                <p><Badge className="mr-2 bg-red-100 text-red-800">Chưa đúng</Badge>Nguyên nhân đúng là: <b>{p.th.ten}</b>.</p>
                {!!pb.length && <p className="text-[#475569]">Kết quả kiểm tra giúp phân biệt: {pb.map((m) => `${m.gi}: ${m.ketQua[p.th.id]}`).join(" · ")}</p>}
                <p className="text-[#475569]">Bạn làm tiếp bước 4 theo nguyên nhân đúng.</p>
              </div>}
      </div>
    )}
  </>
}

/** Bước 4 – Xử lý sự cố: mọi hành động của mọi trường hợp, xếp lẫn, không có bước bẫy (F33) */
function BuocHanhDong({ p, onHD, dang, onKetThuc }: { p: Phien; onHD: (id: string) => void; dang: boolean; onKetThuc: () => void }) {
  const ds = p.thuTuHD
  return <>
    <p className="t-phu">Bấm hành động theo thứ tự bạn cho là đúng, bấm lại để bỏ. Đóng/mở thiết bị thì bấm thẳng trên sơ đồ.</p>
    <div className="flex flex-col gap-1.5">
      {ds.map((id) => <NutHD key={id} p={p} id={id} onHD={onHD} />)}
      {!ds.length && <p className="t-phu">Không có hành động phù hợp.</p>}
    </div>
    <Button className="w-full" variant="destructive" disabled={dang} onClick={onKetThuc}>{dang ? <Spinner className="size-4" /> : <Square className="size-4" />}Kết thúc</Button>
  </>
}

type OThongSo = { ma: string; ten: string; tenDu: string; giaTri: number | string; donVi: string; bao: boolean }
export function SoDo({ tt, mf = {}, doiLuc, onBam, className, thongSo = [] }: { tt: Record<string, TT>; mf?: Record<string, TTMayPhat>; doiLuc: Record<string, number>; onBam: (t: TBSoDo) => void; className?: string; thongSo?: OThongSo[] }) {
  const mauDay = { cao: "#1e40af", ha: "#2563eb", td: "#d97706" }
  const coDien = nutCoDien(tt, mf)
  return (
    <svg viewBox={`${KHUNG.x} ${KHUNG.y} ${KHUNG.w} ${KHUNG.h}`} className={cn("w-full select-none", className)} role="img" aria-label="Sơ đồ một sợi Nhà máy Đồng Nai 4">
      {DAY.map((d, i) => <path key={i} d={d.d} fill="none" stroke={mauDay[d.mau ?? "cao"]} strokeWidth={2} />)}
      {THANH_CAI.map((b) => {
        const doc = b.y2 != null
        // thanh cái mất điện: xám
        const mau = !coDien.has(b.ten) ? MAU_MAT_DIEN : b.mau === "td" ? "#b45309" : "#1e3a8a"
        const [tx, ty, neo] = doc ? [b.x1, b.y - 10, "middle"] : b.nhan === "tren" ? [b.x1 - 4, b.y - 8, "end"] : b.nhanPhai ? [b.x2 + 6, b.y + 4, "start"] : [b.x1 - 6, b.y + 4, "end"]
        return (
          <g key={b.ten}>
            <line x1={b.x1} x2={doc ? b.x1 : b.x2} y1={b.y} y2={doc ? b.y2 : b.y} stroke={mau} strokeWidth={6} strokeLinecap="round" />
            <text x={tx} y={ty} textAnchor={neo as "start" | "middle" | "end"} fontSize={14} fontWeight={700} fill={mau}>{b.ten}</text>
          </g>
        )
      })}
      {KHOI.map((k) => <KhoiSvg key={k.ten} k={k} mf={mf[k.ten]} />)}
      {CHINH_LUU.map((c) => <polygon key={c.x} points={`${c.x - 6},${c.y - 5} ${c.x + 6},${c.y - 5} ${c.x},${c.y + 5}`} fill="white" stroke="#0f172a" strokeWidth={1.3}><title>Bộ chỉnh lưu kích từ</title></polygon>)}
      {NHAN.map((n) => <text key={n.t} x={n.x} y={n.y} textAnchor={n.neo ?? "start"} fontSize={n.nho ? 13 : 14} fontWeight={600} fill="#334155">{n.t}</text>)}
      {thongSo.slice(0, 4).map((o, i) => {
        // khoảng trống giữa hai máy biến áp: tối đa 2 ô mỗi hàng, 2 hàng
        const w = 150, h = 42, hang = Math.floor(i / 2), soO = Math.min(2, thongSo.length - hang * 2)
        const x = 500 - (soO * w + (soO - 1) * 20) / 2 + (i % 2) * (w + 20)
        const y = (thongSo.length > 2 ? 330 : 360) + hang * (h + 14)
        return (
          <g key={o.ma} className={cn(o.bao && "animate-pulse")}>
            <title>{o.tenDu}</title>
            <rect x={x} y={y} width={w} height={h} rx={6} fill={o.bao ? "#fef3c7" : "#F8FAFC"} stroke={o.bao ? "#f59e0b" : "#8FADD6"} strokeWidth={1.3} />
            <text x={x + 12} y={y + h / 2 + 5} fontSize={14} fill="#475569">{o.ten}</text>
            <text x={x + w - 40} y={y + h / 2 + 7} textAnchor="end" fontSize={20} fontWeight={700} fill={o.bao ? "#b91c1c" : "#0f172a"} className="font-mono tabular-nums">{o.giaTri}</text>
            <text x={x + w - 10} y={y + h / 2 + 6} textAnchor="end" fontSize={12} fill="#64748b">{o.donVi}</text>
          </g>
        )
      })}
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
            <text x={k.loai === "mf" ? k.x : k.nhanTrai ? k.x - 12 : k.x + (k.loai === "mba" ? 18 : 12)} y={k.loai === "mf" ? k.y + 36 : k.y + 4} textAnchor={k.loai === "mf" ? "middle" : k.nhanTrai ? "end" : "start"} fontSize={k.loai === "mf" || k.loai === "mba" ? 16 : 14} fontWeight={700} fill="#0f172a">{k.ten}</text>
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
    // dao cách ly: vòng tròn trên dây; đóng = vạch dọc theo dây (đỏ), mở = vạch vuông góc với dây (xanh)
    const r = 8
    const theoDay = t.ngang ? [1, 0] : [0, 1]
    const v = dong ? theoDay : [theoDay[1], theoDay[0]]
    hinh = <>
      <circle cx={t.x} cy={t.y} r={r} fill="white" stroke={mau} strokeWidth={2} />
      <line x1={t.x - v[0] * r} y1={t.y - v[1] * r} x2={t.x + v[0] * r} y2={t.y + v[1] * r} stroke={mau} strokeWidth={2.2} />
    </>
  } else {
    // dao tiếp địa: nhánh ra một bên, vòng tròn như dao cách ly, ký hiệu đất
    const r = 7
    const dx = t.huong === "t" ? -1 : t.huong === "p" ? 1 : 0
    const dy = t.huong === "d" ? 1 : 0
    const c0 = [t.x + dx * 16, t.y + dy * 16]
    const g = [t.x + dx * 30, t.y + dy * 30]
    const v = dong ? [dx, dy] : [dy, dx]
    cx = c0[0]; cy = c0[1]
    hinh = <>
      <line x1={t.x} y1={t.y} x2={c0[0] - dx * r} y2={c0[1] - dy * r} stroke="#475569" strokeWidth={1.3} />
      <line x1={c0[0] + dx * r} y1={c0[1] + dy * r} x2={g[0]} y2={g[1]} stroke="#475569" strokeWidth={1.3} />
      <circle cx={c0[0]} cy={c0[1]} r={r} fill="white" stroke={mau} strokeWidth={2} />
      <line x1={c0[0] - v[0] * r} y1={c0[1] - v[1] * r} x2={c0[0] + v[0] * r} y2={c0[1] + v[1] * r} stroke={mau} strokeWidth={2} />
      {dy
        ? <><line x1={g[0] - 6} x2={g[0] + 6} y1={g[1]} y2={g[1]} stroke="#475569" strokeWidth={1.5} /><line x1={g[0] - 3.5} x2={g[0] + 3.5} y1={g[1] + 3} y2={g[1] + 3} stroke="#475569" strokeWidth={1.5} /></>
        : <><line y1={g[1] - 6} y2={g[1] + 6} x1={g[0]} x2={g[0]} stroke="#475569" strokeWidth={1.5} /><line y1={g[1] - 3.5} y2={g[1] + 3.5} x1={g[0] + dx * 3} x2={g[0] + dx * 3} stroke="#475569" strokeWidth={1.5} /></>}
    </>
  }
  // dao tiếp địa thả xuống: tên dưới ký hiệu đất; thiết bị nằm ngang: tên ở giữa phía trên
  // dao tiếp địa nhánh ngang: tên ở ngoài ký hiệu đất, không đè lên đường dây
  const ra = t.huong === "t" ? -1 : 1
  const nx = t.loai === "dtd" ? (t.huong === "d" ? t.x : t.x + ra * 38) : t.ngang ? t.x : t.x + lx
  const ny = t.loai === "dtd" ? (t.huong === "d" ? t.y + 51 : t.y + 5) : t.ngang ? t.y - (t.loai === "mc" ? 16 : 14) : t.y + 5
  const na = t.loai === "dtd" ? (t.huong === "d" ? "middle" : t.huong === "t" ? "end" : "start") : t.ngang ? "middle" : anchor
  return (
    <g className={cn("cursor-pointer", moi && "animate-pulse")} onClick={onBam}>
      <title>{`${tenTB(t.id)} – đang ${dong ? "đóng" : "mở"}. Bấm để ${dong ? "mở" : "đóng"} từ xa`}</title>
      {hinh}
      <text x={nx} y={ny} textAnchor={na} fontSize={t.loai === "mc" ? 16 : 14} fontWeight={t.loai === "mc" ? 700 : 600} fill="#1e293b">{ten}</text>
      <circle cx={cx} cy={cy} r={12} fill="#fff" fillOpacity={0} />
    </g>
  )
}

const DANH_GIA: Record<string, { chu: string; mau: string }> = {
  dung: { chu: "Đúng", mau: "bg-green-100 text-green-800" },
  "sai-thu-tu": { chu: "Sai thứ tự", mau: "bg-amber-100 text-amber-900" },
  thieu: { chu: "Thiếu", mau: "bg-red-100 text-red-800" },
  "khong-thuoc": { chu: "Thừa", mau: "bg-amber-100 text-amber-900" },
}

/** Bước 6 – Rút kinh nghiệm (F35) */
function KetQuaView({ p, kq, onLai }: { p: Phien; kq: KetQua; onLai?: (khac: boolean) => void }) {
  const lam = useMemo(() => dayDaLam(p.log), [p.log])
  const chuan = kq.doiChieu.filter((x) => x.danhGia !== "khong-thuoc")
  const dg = new Map(kq.doiChieu.map((x) => [x.khoa, x.danhGia]))
  const tenKhoa = (k: string) => kq.doiChieu.find((x) => x.khoa === k)?.ten ?? (k.startsWith("tb:") ? `${k.split(":")[1] === "dong" ? "Đóng" : "Mở"} ${tenTB(k.split(":")[2])}` : tenHD(p.kb, k.slice(3)))
  return (
    <Card className={cn(VIEN_KHUNG, "flex h-[680px] flex-col gap-0 py-0")}>
      <div className={cn(DAU_KHUNG, "flex flex-wrap items-center justify-between gap-2")}>
        <p className={TEN_KHUNG}>Kết quả và rút kinh nghiệm</p>
        <span className="flex items-center gap-2 text-[13px] text-(--khung-chu)">
          <b className="tabular-nums">{kq.tong}</b>/100 điểm
          <Badge className={kq.dat ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{kq.dat ? "Đạt" : "Không đạt"} (từ {kq.datTu})</Badge>
        </span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="space-y-2 px-4 py-3">
          {!!kq.nghiemTrong.length && <div className="flex flex-wrap gap-1.5">{kq.nghiemTrong.map((n) => <Badge key={n} className="bg-red-100 whitespace-normal text-red-800">Lỗi nghiêm trọng: {n}</Badge>)}</div>}
          {p.bc.lyDo && <p className="text-[13px] text-[#334155]">Lý do bạn chọn: {p.bc.lyDo}</p>}
          {p.th.baiHoc && <p className="rounded-md bg-[#EFF6FF] px-3 py-2 text-[13px] text-[#1E3A8A]"><b>Bài học chính:</b> {p.th.baiHoc}</p>}
          <div className="flex flex-wrap gap-2 print:hidden">
            {onLai && p.kb.truongHop.length > 1 && <Button size="sm" onClick={() => onLai(true)}><Shuffle className="size-4" />Làm lại với nguyên nhân khác</Button>}
            {onLai && <Button size="sm" variant="outline" onClick={() => onLai(false)}><RotateCcw className="size-4" />Làm lại</Button>}
            <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="size-4" />In</Button>
          </div>
        </div>
        <table className="w-full table-fixed text-[13px]">
          <thead className="bg-muted/60 sticky top-0 text-left">
            <tr><th className="px-4 py-1.5 font-medium">Bước chuẩn</th><th className="px-2 py-1.5 font-medium">Bạn làm</th><th className="w-28 px-2 py-1.5 font-medium">Đánh giá</th></tr>
          </thead>
          <tbody>
            {Array.from({ length: Math.max(chuan.length, lam.length) }, (_, i) => {
              const x = chuan[i], k = lam[i]
              const thieu = x?.danhGia === "thieu"
              const d = k ? DANH_GIA[dg.get(k) ?? "khong-thuoc"] : null
              return (
                <tr key={i} className="border-t align-top">
                  <td className={cn("px-4 py-1.5", thieu && "bg-red-50 text-red-800")}>
                    {x && <span className="flex gap-1.5"><span className={cn("w-5 shrink-0 text-right", thieu ? "text-red-700" : "text-[#64748B]")}>{i + 1}.</span>
                      <span>{x.khoa.startsWith("tb:") ? <b>{x.ten}</b> : x.ten}{thieu && <span className="font-semibold"> (thiếu)</span>}
                        <span className="block text-[12px] text-[#64748B]">{x.nguon}</span>
                        {x.danhGia !== "dung" && x.khoa.startsWith("tb:") && <a href="#lien-dong" className="text-primary block text-[12px] underline print:hidden">Xem bảng liên động</a>}
                      </span></span>}
                  </td>
                  <td className="px-2 py-1.5">{k && <span className="flex gap-1.5"><span className="w-5 shrink-0 text-right text-[#64748B]">{i + 1}.</span><span>{tenKhoa(k)}</span></span>}</td>
                  <td className="px-2 py-1.5">{d && <Badge className={d.mau}>{d.chu}</Badge>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!lam.length && <p className="text-muted-foreground px-4 py-3 text-[13px]">Bạn chưa làm hành động hay thao tác nào.</p>}
      </div>
    </Card>
  )
}
