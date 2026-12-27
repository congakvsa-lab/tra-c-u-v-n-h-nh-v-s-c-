// BẢN XEM THỬ – Diễn tập sự cố bố cục mới (ba cột kiểu phòng điều khiển, nền sáng).
// Trình tự: ① Hiện tượng → ② Phán đoán nguyên nhân → ③ Kiểm tra → ④ Xử lý → Rút kinh nghiệm.
// Dữ liệu mẫu: kịch bản 50BF MC 271 (biên bản 82/DN4_CA5). Chưa lưu kết quả, chưa kiểm tra liên động, điểm tính tạm.
import { useEffect, useMemo, useRef, useState } from "react"
import { BellOff, BellRing, Check, CircleCheck, Flag, MapPin, Play, RotateCcw, Search, Square, UserRound } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { fmtGiay, laTT, type CoRele, type Moc, type TT, type TTMayPhat } from "./moPhongLogic"
import { KB_50BF_271 as KB } from "./moPhongMau"
import { CHINH_LUU, DAY, KHOI, NHAN, THANH_CAI, THIET_BI, tenTB, type TBSoDo } from "./soDoDN4"

type ThId = "th1" | "th2" | "th3-1"
type Cap = "hoc" | "luyen" | "sat-hach"
const BUOC = ["Hiện tượng", "Phán đoán nguyên nhân", "Kiểm tra", "Xử lý", "Rút kinh nghiệm"]

/* ---------- dữ liệu mẫu bổ sung cho bản xem thử ---------- */
/** Nơi kiểm tra: thiết bị trên sơ đồ hoặc khối (tủ rơ le, tủ DC). Người soạn chọn từ danh sách. */
type NoiKT = "TU_RL" | "TU_DC" | "271"
const TEN_NOI: Record<NoiKT, string> = { TU_RL: "Tủ bảo vệ rơ le", TU_DC: "Tủ DC 220 V", "271": "MC 271 – trạm 220 kV" }
type MucKT = { id: string; gi: string; thongSo: string; noi: NoiKT; phut: number; kq: Record<ThId, string>; can: ThId[] }
const MUC_KT: MucKT[] = [
  { id: "bao-ve", gi: "Loại bảo vệ gửi lệnh cắt MC 271", thongSo: "Đèn, bản ghi sự kiện RED670, REL670, REG670", noi: "TU_RL", phut: 2,
    kq: { th1: "RED670 tác động Trip, gửi lệnh cắt MC 271.", th2: "RED670 tác động Trip, gửi lệnh cắt MC 271.", "th3-1": "RED670 tác động Trip, gửi lệnh cắt MC 271." }, can: [] },
  { id: "rec670", gi: "Rơ le REC670 ngăn 271", thongSo: "Trip, Retrip, BFP TRBU, TCS TC1/TC2, SF6", noi: "TU_RL", phut: 2,
    kq: { th1: "Trip, Retrip, BFP TRBU, TCS TC1 OP, TCS TC2 OP.", th2: "Trip, Retrip, BFP TRBU. Không có TCS.", "th3-1": "SF6 cấp 1, SF6 cấp 2 (khóa mạch đóng/cắt), Trip, Retrip, BFP TRBU." }, can: ["th1", "th2", "th3-1"] },
  { id: "trip-coil", gi: "Mạch cuộn cắt Trip 1, Trip 2", thongSo: "Điện trở cuộn cắt (Ω)", noi: "271", phut: 5,
    kq: { th1: "Cả hai cuộn Trip đứt mạch.", th2: "Bình thường.", "th3-1": "Bình thường." }, can: ["th1"] },
  { id: "co-cau", gi: "Cơ cấu truyền động, tiếp điểm phụ", thongSo: "Chỉ thị vị trí, tiếp điểm phụ", noi: "271", phut: 5,
    kq: { th1: "Bình thường.", th2: "Cơ cấu kẹt, tiếp điểm phụ không chuyển.", "th3-1": "Bình thường." }, can: ["th2"] },
  { id: "sf6", gi: "Áp suất khí SF6", thongSo: "Đồng hồ áp lực SF6 (MPa)", noi: "271", phut: 5,
    kq: { th1: "0,60 MPa – bình thường, kim ở vùng xanh.", th2: "0,60 MPa – bình thường, kim ở vùng xanh.", "th3-1": "0,45 MPa – giảm mạnh, khí xì qua khớp nối và gioăng." }, can: ["th3-1"] },
  { id: "dc", gi: "Nguồn DC điều khiển MC 271", thongSo: "Điện áp DC (V), aptomat", noi: "TU_DC", phut: 3,
    kq: { th1: "220 V – bình thường.", th2: "220 V – bình thường.", "th3-1": "220 V – bình thường." }, can: [] },
]
/** Hành động bước Xử lý (ngoài thao tác trên sơ đồ): nhóm và nơi làm do người soạn chọn */
const NHOM_HD: Record<string, { nhom: "Phối hợp" | "Báo cáo"; noi: string }> = {
  "xac-nhan-loai-tru": { nhom: "Phối hợp", noi: "PXSC" },
  "xin-co-lap": { nhom: "Phối hợp", noi: "A2" },
  "tai-lap": { nhom: "Phối hợp", noi: "A2" },
  "tt-thi-truong": { nhom: "Báo cáo", noi: "Thị trường điện" },
  "bao-a0-san-sang": { nhom: "Báo cáo", noi: "A0" },
  "bao-cao-sau": { nhom: "Báo cáo", noi: "Lãnh đạo, PMIS" },
}
const BO_KHOI_BUOC = new Set(["xac-nhan", "theo-doi-dung", "bao-cao-dau", "kt-bao-ve", "kt-rec670", "cu-dhv"])
const HINH_THUC = ["Báo cáo nhanh sự cố cho A0", "Báo cáo nhanh sự cố cho A2", "Báo cáo sự cố", "Nhắn tin báo cáo LĐ EVNGENCO1"]
const TU_RELE: { ten: string; co: string[] }[] = [
  { ten: "REC670", co: ["Trip", "Trip L1", "Trip L2", "Trip L3", "Retrip", "BFP TRBU", "TCS TC1 OP", "TCS TC2 OP", "SF6 cấp 1", "SF6 cấp 2"] },
  { ten: "RED670", co: ["Start", "Trip", "87L"] },
  { ten: "REL670", co: ["Start", "Trip", "21 Z1"] },
  { ten: "REG670", co: ["Start", "Trip", "87G"] },
]
const NGUOI = ["Nguyễn Văn A – Trưởng ca", "Trần Văn B – Trực chính", "Lê Văn C – Trực phụ"]

/** Mức cảnh báo: tự đoán theo chữ, người soạn sửa được */
type Muc = "cat" | "baodong" | "tin"
const mucCB = (t: string): Muc => (/cắt|trip|tác động|bfr/i.test(t) && !/không cắt/i.test(t) ? "cat" : /giảm thấp|retrip|không cắt|tự dừng/i.test(t) ? "baodong" : "tin")
const NHAN_MUC: Record<Muc, { chu: string; cls: string }> = {
  cat: { chu: "Cắt", cls: "bg-red-600 text-white" },
  baodong: { chu: "Báo động", cls: "bg-amber-400 text-amber-950" },
  tin: { chu: "Thông tin", cls: "bg-slate-100 text-slate-700" },
}

type CanhBao = { s: number; t: string; muc: Muc; ack: boolean }
type Log = { s: number; t: string; loai?: "sc" | "kt" | "tt" | "hd" | "nn" }

const thuTuChuan = (th: ThId) =>
  KB.truongHop.find((x) => x.id === th)!.buoc
    .filter((b) => laTT(b) || !BO_KHOI_BUOC.has(b.hd))
    .map((b) => (laTT(b) ? `tb:${b.tt}:${b.tb}` : `hd:${b.hd}`))
const tenHD = (id: string) => KB.hanhDong.find((h) => h.id === id)?.ten ?? id
const tenKhoa = (k: string) => {
  if (k.startsWith("tb:")) { const [, tt, tb] = k.split(":"); return `${tt === "mo" ? "Mở" : "Đóng"} ${tenTB(tb)}` }
  return tenHD(k.slice(3))
}
const tenTH = (id: string) => KB.truongHop.find((t) => t.id === id)?.ten ?? id
const soTH = (id: string) => String(KB.truongHop.findIndex((t) => t.id === id) + 1)

function lcs(a: string[], b: string[]) {
  const d = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  return d[a.length][b.length]
}

/* ---------- trang ---------- */
export function DienTapMoi() {
  const [nguoi, setNguoi] = useState(NGUOI[0])
  const [cap, setCap] = useState<Cap>("luyen")
  const [thHoc, setThHoc] = useState<ThId>("th1")
  const [th, setTh] = useState<ThId>("th1")
  const [chay, setChay] = useState(false)
  const [buoc, setBuoc] = useState(0)
  const [giay, setGiay] = useState(0)
  const [phutKT, setPhutKT] = useState(0)
  const [tt, setTT] = useState<Record<string, TT>>(KB.banDau.tt)
  const [mf, setMf] = useState<Record<string, TTMayPhat>>(KB.banDau.mayPhat ?? {})
  const [so, setSo] = useState<Record<string, number>>(KB.banDau.so)
  const [co, setCo] = useState<CoRele[]>([])
  const [cb, setCb] = useState<CanhBao[]>([])
  const [coi, setCoi] = useState(false)
  const [log, setLog] = useState<Log[]>([])
  const [doiLuc, setDoiLuc] = useState<Record<string, number>>({})
  const [phanDoan, setPhanDoan] = useState<ThId[]>([])
  const [themSau, setThemSau] = useState<ThId[]>([])
  const [loai, setLoai] = useState<ThId[]>([])
  const [daKT, setDaKT] = useState<string[]>([])
  const [noiChon, setNoiChon] = useState<NoiKT | null>(null)
  const [nnChot, setNnChot] = useState<ThId | null>(null)
  const [lam, setLam] = useState<string[]>([])
  const [bao, setBao] = useState<string[]>([])
  const [xemTu, setXemTu] = useState(false)
  const [xemKT, setXemKT] = useState<"H1" | "H2" | null>(null)
  const batDauLuc = useRef(0)
  const daPhat = useRef(0)

  const dienBien = useMemo<Moc[]>(() => {
    const t = KB.truongHop.find((x) => x.id === th)
    return [...KB.dienBien, ...(t?.dienBien ?? [])].sort((a, b) => a.t - b.t)
  }, [th])
  const dongHo = giay + phutKT * 60
  const ghi = (t: string, loai?: Log["loai"]) => setLog((l) => [...l, { s: Math.floor((Date.now() - batDauLuc.current) / 1000) + phutKT * 60, t, loai }])

  // chạy diễn biến theo thời gian
  useEffect(() => {
    if (!chay) return
    const id = setInterval(() => {
      const s = (Date.now() - batDauLuc.current) / 1000
      setGiay(Math.floor(s))
      while (daPhat.current < dienBien.length && dienBien[daPhat.current].t <= s) {
        const m = dienBien[daPhat.current++]
        if (m.co) setCo((c) => [...c, ...m.co!])
        if (m.canhBao) setCb((c) => [...m.canhBao!.map((x) => ({ s: m.t, t: x, muc: mucCB(x), ack: false })), ...c])
        if (m.coi) setCoi(true)
        if (m.doi) { setTT((x) => ({ ...x, ...m.doi })); setDoiLuc((d) => ({ ...d, ...Object.fromEntries(Object.keys(m.doi!).map((k) => [k, Date.now()])) })) }
        if (m.so) setSo((x) => ({ ...x, ...m.so }))
        if (m.mayPhat) setMf((x) => ({ ...x, ...m.mayPhat }))
        m.canhBao?.forEach((x) => setLog((l) => [...l, { s: m.t, t: x, loai: "sc" }]))
      }
    }, 250)
    return () => clearInterval(id)
  }, [chay, dienBien])

  const datLai = () => {
    setChay(false); setBuoc(0); setGiay(0); setPhutKT(0); setTT(KB.banDau.tt); setMf(KB.banDau.mayPhat ?? {}); setSo(KB.banDau.so)
    setCo([]); setCb([]); setCoi(false); setLog([]); setDoiLuc({}); setPhanDoan([]); setThemSau([]); setLoai([]); setDaKT([]); setNoiChon(null)
    setNnChot(null); setLam([]); setBao([]); daPhat.current = 0
  }
  const batDau = () => {
    datLai()
    const ds = KB.truongHop.map((t) => t.id as ThId)
    setTh(cap === "hoc" ? thHoc : ds[Math.floor(Math.random() * ds.length)])
    batDauLuc.current = Date.now(); setChay(true)
  }
  const ketThuc = () => { setChay(false); setBuoc(4); ghi("Kết thúc lượt diễn tập") }

  const giaiTruCoi = () => { setCoi(false); ghi("Giải trừ còi") }
  const xacNhan = (i: number) => setCb((c) => c.map((x, j) => (j === i ? { ...x, ack: true } : x)))
  const xacNhanHet = () => { setCb((c) => c.map((x) => ({ ...x, ack: true }))); ghi("Xác nhận tất cả cảnh báo") }

  const kiemTra = (m: MucKT) => {
    if (daKT.includes(m.id)) return
    setDaKT((d) => [...d, m.id]); setPhutKT((p) => p + m.phut)
    ghi(`Kiểm tra ${m.gi} (+${m.phut} phút): ${m.kq[th]}`, "kt")
  }
  const bamTB = (t: TBSoDo) => {
    if (!chay) return
    if (buoc === 2) { if (MUC_KT.some((m) => m.noi === t.id)) setNoiChon(t.id as NoiKT); return }
    if (buoc !== 3) return
    const moi: TT = tt[t.id] === "dong" ? "mo" : "dong"
    setTT((x) => ({ ...x, [t.id]: moi })); setDoiLuc((d) => ({ ...d, [t.id]: Date.now() }))
    setLam((l) => [...l, `tb:${moi}:${t.id}`]); ghi(`${moi === "mo" ? "Mở" : "Đóng"} ${tenTB(t.id)}`, "tt")
  }
  const bamKhoi = (k: "TU_RL" | "TU_DC" | "KT_H1" | "KT_H2") => {
    if (k === "KT_H1" || k === "KT_H2") { setXemKT(k === "KT_H1" ? "H1" : "H2"); return }
    if (buoc === 2 && chay) setNoiChon(k)
    else if (k === "TU_RL") setXemTu(true)
  }
  const bamHD = (id: string) => {
    const k = `hd:${id}`
    if (lam.includes(k)) { setLam((l) => l.filter((x) => x !== k)); ghi(`Bỏ: ${tenHD(id)}`, "hd"); return }
    setLam((l) => [...l, k]); ghi(tenHD(id), "hd")
  }

  const choChon = useMemo(() => [...phanDoan, ...themSau], [phanDoan, themSau])
  const conLai = choChon.filter((x) => !loai.includes(x))
  const coKiemTra = new Set(MUC_KT.map((m) => m.noi))
  const choKT = buoc === 2 && chay

  return (
    <div className="space-y-3">
      <p className="t-phu">Bản xem thử bố cục mới · dữ liệu mẫu kịch bản 50BF MC 271 · chưa lưu kết quả, chưa kiểm tra liên động, điểm tính tạm.</p>

      {/* thanh trên cùng */}
      <Card className="py-3">
        <CardContent className="flex flex-wrap items-center gap-2 px-4">
          <div className="flex items-center gap-1.5">
            <UserRound className="text-muted-foreground size-4" aria-hidden />
            <NativeSelect aria-label="Người tập" value={nguoi} onChange={(e) => setNguoi(e.target.value)} disabled={chay} className="w-56">
              {NGUOI.map((n) => <NativeSelectOption key={n} value={n}>{n}</NativeSelectOption>)}
            </NativeSelect>
          </div>
          <div className="inline-flex rounded-lg border bg-muted/40 p-0.5" role="group" aria-label="Cấp">
            {(["hoc", "luyen", "sat-hach"] as const).map((c) => (
              <button key={c} type="button" disabled={chay} onClick={() => setCap(c)}
                className={cn("h-8 rounded-md px-3 text-[13px] font-medium", cap === c ? "bg-white text-[#1D5FBF] shadow-sm ring-1 ring-blue-200" : "text-muted-foreground")}>
                {c === "hoc" ? "Học" : c === "luyen" ? "Luyện" : "Sát hạch"}
              </button>
            ))}
          </div>
          <NativeSelect aria-label="Kịch bản" value={KB.id} disabled className="w-72"><NativeSelectOption value={KB.id}>{KB.ten}</NativeSelectOption></NativeSelect>
          {cap === "hoc" && !chay && (
            <NativeSelect aria-label="Trường hợp" value={thHoc} onChange={(e) => setThHoc(e.target.value as ThId)} className="w-40">
              {KB.truongHop.map((t, i) => <NativeSelectOption key={t.id} value={t.id}>Trường hợp {i + 1}</NativeSelectOption>)}
            </NativeSelect>
          )}
          <div className="ml-auto flex items-center gap-3">
            {chay && (
              <button type="button" onClick={coi ? giaiTruCoi : undefined}
                className={cn("flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold", coi ? "animate-pulse bg-red-600 text-white" : "bg-muted text-muted-foreground")}>
                {coi ? <BellRing className="size-4" /> : <BellOff className="size-4" />}{coi ? "Còi đang kêu – bấm để giải trừ" : "Còi tắt"}
              </button>
            )}
            <span className="flex items-baseline gap-1.5 rounded-lg border bg-slate-50 px-3 py-0.5"><span className="font-mono text-[20px] font-semibold tabular-nums text-slate-900" aria-label="Đồng hồ">{fmtGiay(dongHo)}</span><span className="t-ghichu">/ {KB.thoiGianChuan} phút</span></span>
            {!chay && buoc < 4 && <Button onClick={batDau} className="h-9 px-4"><Play className="size-4" />Bắt đầu</Button>}
            {(chay || buoc === 4) && <Button variant="outline" onClick={datLai} className="h-9"><RotateCcw className="size-4" />Làm lại</Button>}
          </div>
        </CardContent>
      </Card>

      {/* thanh bước */}
      <ThanhBuoc buoc={buoc} chay={chay} onChon={(i) => chay && i < 4 && setBuoc(i)} />

      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[280px_minmax(0,1fr)_360px]">
        {/* cột trái: cảnh báo + thông số (màn hình vừa: nằm ngang trên sơ đồ) */}
        <div className="grid gap-3 sm:grid-cols-2 lg:col-start-1 lg:row-start-1 2xl:col-start-1 2xl:grid-cols-1">
          <Card className="gap-0 py-0">
            <TieuDeKhoi ten="Cảnh báo" phu={cb.filter((x) => !x.ack).length ? `${cb.filter((x) => !x.ack).length} chưa xác nhận` : undefined}>
              <Button size="sm" variant="outline" className="h-7 text-[12px]" disabled={!cb.some((x) => !x.ack)} onClick={xacNhanHet}>Xác nhận hết</Button>
            </TieuDeKhoi>
            <div className="max-h-[230px] space-y-2 overflow-auto p-3 2xl:max-h-[420px]">
              {!cb.length && <p className="t-phu py-6 text-center">{chay ? "Chưa có cảnh báo." : "Bấm Bắt đầu để chạy sự cố."}</p>}
              {cb.map((c, i) => (
                <div key={i} className={cn("rounded-lg border bg-white p-2.5", !c.ack && "border-slate-300 shadow-sm")}>
                  <div className="flex items-center gap-2">
                    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", NHAN_MUC[c.muc].cls, !c.ack && c.muc !== "tin" && "animate-pulse")}>{NHAN_MUC[c.muc].chu}</span>
                    <span className="t-ghichu font-mono">{fmtGiay(c.s)}</span>
                    {c.ack
                      ? <span className="ml-auto flex items-center gap-1 text-[11px] text-green-700"><Check className="size-3.5" />Đã xác nhận</span>
                      : <button type="button" className="ml-auto text-[12px] font-medium text-[#1D5FBF] hover:underline" onClick={() => xacNhan(i)}>Xác nhận</button>}
                  </div>
                  <p className={cn("mt-1 text-[13px] leading-[18px]", c.ack ? "text-slate-600" : "font-medium text-slate-900")}>{c.t}</p>
                </div>
              ))}
            </div>
          </Card>
          <Card className="gap-0 py-0">
            <TieuDeKhoi ten="Thông số" />
            <div className="grid grid-cols-3 gap-2 p-3 2xl:grid-cols-2">
              {[...KB.thongSo, { ma: "TONG", ten: "Nhà máy – P", donVi: "MW" }].map((t) => {
                const v = t.ma === "TONG" ? (so["H1.P"] ?? 0) + (so["H2.P"] ?? 0) : so[t.ma] ?? 0
                const goc = t.ma === "TONG" ? (KB.banDau.so["H1.P"] ?? 0) + (KB.banDau.so["H2.P"] ?? 0) : KB.banDau.so[t.ma] ?? 0
                const la = v !== goc
                return (
                  <div key={t.ma} className="rounded-lg border bg-white px-3 py-2">
                    <div className="flex items-center justify-between gap-1">
                      <span className="t-phu">{t.ten}</span>
                      {la && <span className="rounded-full bg-red-100 px-1.5 text-[10px] font-semibold text-red-800">giảm</span>}
                    </div>
                    <p className={cn("font-mono text-[22px] leading-7 font-semibold tabular-nums", la ? "text-red-700" : "text-slate-900")}>{v}<span className="t-ghichu ml-1 font-sans">{t.donVi}</span></p>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        {/* cột giữa: sơ đồ */}
        <Card className="gap-0 py-0 lg:col-start-1 lg:row-start-2 2xl:col-start-2 2xl:row-start-1">
          <TieuDeKhoi ten="Sơ đồ nhất thứ ĐN4" phu={choKT ? "Bấm thiết bị có dấu kính lúp để kiểm tra" : buoc === 3 && chay ? "Bấm thiết bị để đóng / mở" : undefined}>
            <ChuGiai />
          </TieuDeKhoi>
          <div className="p-2">
            <SoDoMoi tt={tt} mf={mf} so={so} doiLuc={doiLuc} soCo={co.length} coKT={choKT ? coKiemTra : null} noiChon={noiChon} onBam={bamTB} onKhoi={bamKhoi} />
          </div>
        </Card>

        {/* cột phải: theo bước + nhật ký */}
        <div className="space-y-3 lg:col-start-2 lg:row-span-2 lg:row-start-1 2xl:col-start-3 2xl:row-span-1">
          <Card className="gap-0 py-0">
            {!chay && buoc < 4 && (
              <div className="space-y-3 p-4">
                <p className="t-the">Tình trạng trước sự cố</p>
                <ul className="t-than list-disc space-y-1 pl-5">{KB.banDau.ghiChu.map((g) => <li key={g}>{g}</li>)}</ul>
                <p className="t-phu">Xem sơ đồ và thông số, rồi bấm <b>Bắt đầu</b>.</p>
              </div>
            )}
            {chay && buoc === 0 && (
              <BuocVung ten="① Hiện tượng" phu="Quan sát cảnh báo, cờ rơ le và thiết bị đổi trạng thái trên sơ đồ.">
                <div className="grid grid-cols-3 gap-2">
                  <OSo nhan="Cảnh báo" so={cb.length} />
                  <OSo nhan="Cờ rơ le" so={co.length} />
                  <OSo nhan="Thiết bị đổi" so={Object.keys(doiLuc).length} />
                </div>
                <Button variant="outline" className="w-full" onClick={() => setXemTu(true)}><Flag className="size-4" />Xem mặt tủ rơ le</Button>
                <Button className="w-full" onClick={() => { setBuoc(1); ghi("Sang phán đoán nguyên nhân") }}>Sang phán đoán nguyên nhân</Button>
              </BuocVung>
            )}
            {chay && buoc === 1 && (
              <BuocVung ten="② Phán đoán nguyên nhân" phu="Với hiện tượng đã thấy, chọn mọi nguyên nhân có thể xảy ra.">
                <div className="space-y-2">
                  {KB.truongHop.map((t) => {
                    const on = phanDoan.includes(t.id as ThId)
                    return (
                      <button key={t.id} type="button" onClick={() => setPhanDoan((p) => (on ? p.filter((x) => x !== t.id) : [...p, t.id as ThId]))}
                        className={cn("flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors", on ? "border-[#1D5FBF] bg-[#EFF6FF]" : "bg-white hover:bg-slate-50")}>
                        <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border", on ? "border-[#1D5FBF] bg-[#1D5FBF] text-white" : "border-slate-300")}>{on && <Check className="size-3.5" />}</span>
                        <span className="t-than">{t.ten}</span>
                      </button>
                    )
                  })}
                </div>
                <Button className="w-full" disabled={!phanDoan.length} onClick={() => { setBuoc(2); ghi(`Phán đoán: ${phanDoan.map(soTH).map((x) => `NN ${x}`).join(", ")}`, "nn") }}>
                  Chốt phán đoán ({phanDoan.length}) – sang kiểm tra
                </Button>
              </BuocVung>
            )}
            {chay && buoc === 2 && (
              <BuocVung ten="③ Kiểm tra" phu="Bấm thiết bị có dấu kính lúp trên sơ đồ, hoặc chọn nơi bên dưới. Gạch bỏ nguyên nhân bị loại.">
                <div className="space-y-1.5">
                  <p className="t-muc">Nguyên nhân đang xét</p>
                  {choChon.map((id) => {
                    const bo = loai.includes(id)
                    return (
                      <div key={id} className="flex items-start gap-2 rounded-lg border bg-white p-2">
                        <span className={cn("t-than flex-1", bo && "text-slate-400 line-through")}>{tenTH(id)}{themSau.includes(id) && <span className="ml-1 rounded-full bg-amber-100 px-1.5 text-[11px] text-amber-900">thêm sau</span>}</span>
                        <button type="button" className={cn("shrink-0 rounded-md border px-2 py-0.5 text-[12px]", bo ? "text-[#1D5FBF]" : "text-red-700")}
                          onClick={() => { setLoai((l) => (bo ? l.filter((x) => x !== id) : [...l, id])); ghi(`${bo ? "Xét lại" : "Loại"} nguyên nhân ${soTH(id)}`, "nn") }}>
                          {bo ? "Xét lại" : "Loại"}
                        </button>
                      </div>
                    )
                  })}
                  {KB.truongHop.some((t) => !choChon.includes(t.id as ThId)) && (
                    <details className="t-phu">
                      <summary className="cursor-pointer text-[#1D5FBF]">Thêm nguyên nhân chưa phán đoán (trừ điểm phán đoán)</summary>
                      <div className="mt-1 space-y-1">
                        {KB.truongHop.filter((t) => !choChon.includes(t.id as ThId)).map((t) => (
                          <button key={t.id} type="button" className="block w-full rounded-md border bg-white p-2 text-left hover:bg-slate-50"
                            onClick={() => { setThemSau((s) => [...s, t.id as ThId]); ghi(`Thêm nguyên nhân ${soTH(t.id)}`, "nn") }}>+ {t.ten}</button>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(TEN_NOI) as NoiKT[]).map((n) => (
                    <button key={n} type="button" onClick={() => setNoiChon(noiChon === n ? null : n)}
                      className={cn("flex h-7 items-center gap-1 rounded-full border px-2.5 text-[12px]", noiChon === n ? "border-[#1D5FBF] bg-[#EFF6FF] text-[#1D5FBF]" : "bg-white text-slate-700")}>
                      <MapPin className="size-3.5" />{TEN_NOI[n]}
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  {MUC_KT.filter((m) => !noiChon || m.noi === noiChon).map((m) => {
                    const da = daKT.includes(m.id)
                    return (
                      <div key={m.id} className="rounded-lg border bg-white p-2.5">
                        <div className="flex items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="t-than font-medium">{m.gi}</p>
                            <p className="t-ghichu">{m.thongSo} · {TEN_NOI[m.noi]}</p>
                          </div>
                          {da ? <span className="flex items-center gap-1 text-[12px] text-green-700"><CircleCheck className="size-4" />Đã xem</span>
                            : <Button size="sm" variant="outline" className="h-7 shrink-0 text-[12px]" onClick={() => kiemTra(m)}><Search className="size-3.5" />+{m.phut} phút</Button>}
                        </div>
                        {da && <p className="mt-1.5 rounded-md bg-slate-50 px-2 py-1 text-[13px] font-medium text-slate-900">→ {m.kq[th]}</p>}
                      </div>
                    )
                  })}
                </div>
                <Button className="w-full" disabled={conLai.length !== 1} onClick={() => {
                  const n = conLai[0]; setNnChot(n); setBuoc(3); ghi(`Chốt nguyên nhân ${soTH(n)}: ${tenTH(n)}`, "nn")
                }}>{conLai.length === 1 ? "Chốt nguyên nhân – sang xử lý" : `Còn ${conLai.length} nguyên nhân – loại bớt để chốt`}</Button>
                {cap !== "sat-hach" && nnChot === null && <p className="t-ghichu">Cấp Học và Luyện: chốt xong ứng dụng báo ngay đúng hay sai.</p>}
              </BuocVung>
            )}
            {chay && buoc === 3 && (
              <BuocVung ten="④ Xử lý" phu="Thao tác đóng / mở trên sơ đồ; chọn việc phối hợp, báo cáo theo thứ tự.">
                {nnChot && cap !== "sat-hach" && (
                  <p className={cn("rounded-lg px-3 py-2 text-[13px]", nnChot === th ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800")}>
                    {nnChot === th ? "Đúng nguyên nhân." : `Chưa đúng – nguyên nhân đúng là: ${tenTH(th)}. Xử lý theo nguyên nhân đúng.`}
                  </p>
                )}
                {(["Phối hợp", "Báo cáo"] as const).map((g) => (
                  <div key={g} className="space-y-1.5">
                    <p className="t-muc">{g}</p>
                    {Object.entries(NHOM_HD).filter(([, v]) => v.nhom === g).map(([id, v]) => {
                      const i = lam.indexOf(`hd:${id}`)
                      return (
                        <button key={id} type="button" onClick={() => bamHD(id)}
                          className={cn("flex w-full items-start gap-2 rounded-lg border p-2 text-left", i >= 0 ? "border-[#1D5FBF] bg-[#EFF6FF]" : "bg-white hover:bg-slate-50")}>
                          <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold", i >= 0 ? "bg-[#1D5FBF] text-white" : "border border-slate-300 text-transparent")}>{i >= 0 ? i + 1 : "·"}</span>
                          <span className="t-than flex-1">{tenHD(id)}</span>
                          <span className="shrink-0 rounded-full bg-slate-100 px-2 text-[11px] text-slate-600">{v.noi}</span>
                        </button>
                      )
                    })}
                  </div>
                ))}
                <div className="space-y-1.5">
                  <p className="t-muc">Thao tác đã làm trên sơ đồ</p>
                  {!lam.some((k) => k.startsWith("tb:")) && <p className="t-phu">Chưa có – bấm thiết bị trên sơ đồ.</p>}
                  <div className="flex flex-wrap gap-1.5">
                    {lam.map((k, i) => k.startsWith("tb:") && <span key={k + i} className="rounded-full border bg-white px-2 py-0.5 text-[12px]">{i + 1}. {tenKhoa(k)}</span>)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="t-muc">Hình thức báo cáo kết luận</p>
                  <div className="flex flex-wrap gap-1.5">
                    {HINH_THUC.map((h) => {
                      const on = bao.includes(h)
                      return <button key={h} type="button" onClick={() => setBao((b) => (on ? b.filter((x) => x !== h) : [...b, h]))}
                        className={cn("rounded-full border px-2.5 py-1 text-[12px]", on ? "border-[#1D5FBF] bg-[#EFF6FF] text-[#1D5FBF]" : "bg-white text-slate-700")}>{h}</button>
                    })}
                  </div>
                </div>
                <Button className="w-full" onClick={ketThuc}><Square className="size-4" />Kết thúc</Button>
              </BuocVung>
            )}
            {buoc === 4 && <TomTat th={th} phanDoan={phanDoan} themSau={themSau} nnChot={nnChot} daKT={daKT} lam={lam} giay={dongHo} />}
          </Card>

          <Card className="gap-0 py-0">
            <TieuDeKhoi ten="Nhật ký ca" />
            <div className="max-h-64 space-y-1 overflow-auto p-3 text-[13px]">
              {!log.length && <p className="t-phu">Chưa có.</p>}
              {[...log].reverse().map((x, i) => (
                <p key={i} className="flex gap-2">
                  <span className="t-ghichu shrink-0 font-mono">{fmtGiay(x.s)}</span>
                  <span className={cn(x.loai === "sc" && "text-red-700", x.loai === "nn" && "font-medium text-[#1D5FBF]")}>{x.t}</span>
                </p>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {buoc === 4 && <RutKinhNghiem th={th} daKT={daKT} lam={lam} />}

      <Dialog open={xemTu} onOpenChange={setXemTu}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader><DialogTitle>Mặt tủ bảo vệ rơ le</DialogTitle><DialogDescription>Đèn đỏ là cờ đang sáng.</DialogDescription></DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            {TU_RELE.map((tu) => (
              <div key={tu.ten} className="rounded-lg border bg-slate-50 p-3">
                <p className="t-muc mb-1.5">{tu.ten}</p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {tu.co.map((c) => {
                    const sang = co.some((x) => x.tu === tu.ten && x.co === c)
                    return <p key={c} className="flex items-center gap-1.5 text-[12px]"><span className={cn("size-2.5 rounded-full border", sang ? "border-red-600 bg-red-500 shadow-[0_0_6px_#ef4444]" : "border-slate-300 bg-white")} /><span className={sang ? "font-semibold text-slate-900" : "text-slate-500"}>{c}</span></p>
                  })}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!xemKT} onOpenChange={(o) => !o && setXemKT(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>Kích từ {xemKT}</DialogTitle><DialogDescription>Trạng thái máy cắt kích từ và tổ máy.</DialogDescription></DialogHeader>
          {xemKT && <div className="t-than space-y-1">
            <p>FCB {xemKT}: <b>{tt[xemKT === "H1" ? "FCB1" : "FCB2"] === "dong" ? "Đóng" : "Cắt"}</b></p>
            <p>Tổ máy: <b>{mf[xemKT] === "chay" ? "Đang phát" : mf[xemKT] === "su-co" ? "Dừng sự cố" : "Dừng"}</b></p>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  )
}

/* ---------- các khối nhỏ ---------- */
function TieuDeKhoi({ ten, phu, children }: { ten: string; phu?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
      <p className="t-muc">{ten}</p>
      {phu && <span className="t-ghichu">{phu}</span>}
      {children && <div className="ml-auto">{children}</div>}
    </div>
  )
}
function BuocVung({ ten, phu, children }: { ten: string; phu: string; children: React.ReactNode }) {
  return <div className="space-y-3 p-4"><div><p className="t-the">{ten}</p><p className="t-phu">{phu}</p></div>{children}</div>
}
function OSo({ nhan, so }: { nhan: string; so: number }) {
  return <div className="rounded-lg border bg-white px-2 py-1.5 text-center"><p className="font-mono text-[20px] font-semibold tabular-nums">{so}</p><p className="t-ghichu">{nhan}</p></div>
}
function ThanhBuoc({ buoc, chay, onChon }: { buoc: number; chay: boolean; onChon: (i: number) => void }) {
  return (
    <Card className="py-2">
      <CardContent className="flex flex-wrap items-center gap-1 px-3">
        {BUOC.map((b, i) => {
          const xong = i < buoc, dang = i === buoc && (chay || buoc === 4)
          return (
            <div key={b} className="flex items-center gap-1">
              {i > 0 && <span className={cn("h-px w-6 sm:w-10", xong || dang ? "bg-[#1D5FBF]" : "bg-slate-300")} />}
              <button type="button" onClick={() => onChon(i)} className={cn("flex h-8 items-center gap-2 rounded-full px-3 text-[13px]", dang ? "bg-[#1D5FBF] font-semibold text-white" : xong ? "text-[#1D5FBF]" : "text-slate-500")}>
                <span className={cn("flex size-5 items-center justify-center rounded-full text-[11px] font-semibold", dang ? "bg-white text-[#1D5FBF]" : xong ? "bg-[#1D5FBF] text-white" : "border border-slate-300")}>{xong ? <Check className="size-3" /> : i < 4 ? i + 1 : "★"}</span>
                {b}
              </button>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
function ChuGiai() {
  const o = (c: string, t: string) => <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{ background: c }} />{t}</span>
  return (
    <div className="t-ghichu flex flex-wrap items-center gap-3">
      {o("#DC2626", "Đóng")}{o("#16A34A", "Mở / cắt")}
      <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-[#B91C1C]" />220 kV</span>
      <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-[#1D4ED8]" />15,75 kV</span>
      <span className="flex items-center gap-1"><span className="h-0.5 w-4 bg-[#B45309]" />Tự dùng</span>
    </div>
  )
}

/* ---------- sơ đồ nhất thứ, kiểu mới ---------- */
const MAU_DAY = { cao: "#B91C1C", ha: "#1D4ED8", td: "#B45309" }
const MAU_TT2: Record<TT, string> = { dong: "#DC2626", mo: "#16A34A" }

function SoDoMoi({ tt, mf, so, doiLuc, soCo, coKT, noiChon, onBam, onKhoi }: {
  tt: Record<string, TT>; mf: Record<string, TTMayPhat>; so: Record<string, number>; doiLuc: Record<string, number>; soCo: number
  coKT: Set<string> | null; noiChon: string | null; onBam: (t: TBSoDo) => void; onKhoi: (k: "TU_RL" | "TU_DC" | "KT_H1" | "KT_H2") => void
}) {
  const now = Date.now()
  return (
    <svg viewBox="0 0 1000 790" className="w-full rounded-lg bg-[#F8FAFC] select-none" role="img" aria-label="Sơ đồ nhất thứ Nhà máy Đồng Nai 4">
      <defs>
        <pattern id="luoi" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#E2E8F0" strokeWidth="0.6" /></pattern>
      </defs>
      <rect width="1000" height="790" fill="url(#luoi)" />
      {DAY.map((d, i) => <path key={i} d={d.d} fill="none" stroke={MAU_DAY[d.mau ?? "cao"]} strokeWidth={d.mau === "td" ? 1.6 : 2.2} />)}
      {THANH_CAI.map((b) => {
        const td = b.mau === "td"
        const nhan = td ? b.ten : `${b.ten} · 220 kV`
        const vt = b.ten === "C23" ? { x: b.x2 + 8, y: b.y + 4, a: "start" } : b.ten === "C22" ? { x: b.x2 - 95, y: b.y + 19, a: "start" } : b.ten === "C21" ? { x: b.x1, y: b.y + 19, a: "start" }
          : td ? { x: b.nhanPhai ? b.x2 + 6 : b.x1 - 6, y: b.y + 4, a: b.nhanPhai ? "start" : "end" } : { x: b.x1, y: b.y - 9, a: "start" }
        return (
          <g key={b.ten}>
            <line x1={b.x1} x2={b.x2} y1={b.y} y2={b.y} stroke={td ? "#B45309" : "#B91C1C"} strokeWidth={td ? 4 : 6} strokeLinecap="round" />
            <text x={vt.x} y={vt.y} textAnchor={vt.a as "start" | "end"} fontSize={td ? 12 : 13} fontWeight={600} fill={td ? "#92400E" : "#991B1B"} letterSpacing={0.3}>{nhan}</text>
          </g>
        )
      })}
      {KHOI.map((k) => <KhoiMoi key={k.ten} k={k} mf={mf[k.ten]} p={so[`${k.ten}.P`]} />)}
      {CHINH_LUU.map((c) => <polygon key={c.x} points={`${c.x - 6},${c.y - 5} ${c.x + 6},${c.y - 5} ${c.x},${c.y + 5}`} fill="white" stroke="#334155" strokeWidth={1.2} />)}
      {NHAN.map((n) => <text key={n.t} x={n.x} y={n.y} textAnchor={n.neo ?? "start"} fontSize={n.nho ? 12 : 14} fontWeight={600} fill="#334155">{n.t}</text>)}
      {THIET_BI.map((t) => <TBMoi key={t.id} t={t} tt={tt[t.id] ?? "mo"} moi={now - (doiLuc[t.id] ?? 0) < 4000} kt={!!coKT?.has(t.id)} chon={noiChon === t.id} onBam={() => onBam(t)} />)}

      {/* khối tủ bảo vệ rơ le, tủ DC, kích từ */}
      <KhoiHop x={14} y={200} w={150} h={74} ten="TỦ BẢO VỆ RƠ LE" dong2="REC/RED/REL/REG670" dong3={soCo ? `${soCo} cờ sáng – bấm xem` : "Bấm để đọc cờ"}
        canh={soCo > 0} kt={!!coKT?.has("TU_RL")} chon={noiChon === "TU_RL"} onClick={() => onKhoi("TU_RL")} />
      <KhoiHop x={14} y={282} w={150} h={52} ten="TỦ DC 220 V" dong2="Nguồn điều khiển" kt={!!coKT?.has("TU_DC")} chon={noiChon === "TU_DC"} onClick={() => onKhoi("TU_DC")} />
      <KhoiHop x={40} y={600} w={130} h={50} ten="KÍCH TỪ H1" dong2={`FCB H1: ${tt.FCB1 === "dong" ? "ĐÓNG" : "CẮT"}`} mauDong2={tt.FCB1 === "dong" ? "#B91C1C" : "#15803D"} onClick={() => onKhoi("KT_H1")} />
      <KhoiHop x={830} y={600} w={130} h={50} ten="KÍCH TỪ H2" dong2={`FCB H2: ${tt.FCB2 === "dong" ? "ĐÓNG" : "CẮT"}`} mauDong2={tt.FCB2 === "dong" ? "#B91C1C" : "#15803D"} onClick={() => onKhoi("KT_H2")} />
      <path d="M170 625 H205 V680 H222" fill="none" stroke="#94A3B8" strokeDasharray="4 3" />
      <path d="M830 625 H795 V680 H778" fill="none" stroke="#94A3B8" strokeDasharray="4 3" />
    </svg>
  )
}

function KhoiHop({ x, y, w, h, ten, dong2, dong3, mauDong2, canh, kt, chon, onClick }: {
  x: number; y: number; w: number; h: number; ten: string; dong2: string; dong3?: string; mauDong2?: string; canh?: boolean; kt?: boolean; chon?: boolean; onClick: () => void
}) {
  return (
    <g className="cursor-pointer" onClick={onClick}>
      <rect x={x} y={y} width={w} height={h} rx={8} fill="white" stroke={chon ? "#1D5FBF" : canh ? "#D97706" : "#CBD5E1"} strokeWidth={chon || canh ? 2 : 1.2} className={cn(canh && !chon && "animate-pulse")} />
      <text x={x + 10} y={y + 18} fontSize={13} fontWeight={700} fill="#0F172A" letterSpacing={0.3}>{ten}</text>
      <text x={x + 10} y={y + 35} fontSize={11.5} fill={mauDong2 ?? "#475569"} fontWeight={mauDong2 ? 600 : 400}>{dong2}</text>
      {dong3 && <text x={x + 10} y={y + 54} fontSize={11.5} fill={canh ? "#B45309" : "#1D5FBF"} fontWeight={500}>{dong3}</text>}
      {kt && <KinhLup x={x + w - 2} y={y + 2} />}
    </g>
  )
}
function KinhLup({ x, y }: { x: number; y: number }) {
  return (
    <g className="animate-pulse" pointerEvents="none">
      <circle cx={x} cy={y} r={9} fill="#1D5FBF" />
      <circle cx={x - 1.5} cy={y - 1.5} r={3.6} fill="none" stroke="white" strokeWidth={1.6} />
      <line x1={x + 1.2} y1={y + 1.2} x2={x + 4} y2={y + 4} stroke="white" strokeWidth={1.8} strokeLinecap="round" />
    </g>
  )
}

function KhoiMoi({ k, mf, p }: { k: (typeof KHOI)[number]; mf?: TTMayPhat; p?: number }) {
  const c = "#334155"
  if (k.loai === "mba") {
    const phai = true
    return (
      <g>
        <circle cx={k.x} cy={k.y - 9} r={13} fill="white" stroke="#B91C1C" strokeWidth={1.8} />
        <circle cx={k.x} cy={k.y + 9} r={13} fill="none" stroke="#1D4ED8" strokeWidth={1.8} />
        <text x={k.x + (phai ? 20 : -20)} y={k.y + 1} textAnchor={phai ? "start" : "end"} fontSize={15.5} fontWeight={700} fill="#0F172A">MBA {k.ten}</text>
        <text x={k.x + 20} y={k.y + 14} fontSize={11.5} fill="#64748B">200 MVA · 230/15,75 kV</text>
      </g>
    )
  }
  if (k.loai === "mf") {
    const phai = k.x < 500
    const trang = mf === "chay" ? { nen: "#DC2626", chu: "white", ten: "Đang phát", mau: "#B91C1C" } : mf === "su-co" ? { nen: "#FBBF24", chu: "#451A03", ten: "Dừng sự cố", mau: "#B45309" } : { nen: "white", chu: c, ten: "Dừng", mau: "#475569" }
    const tx = phai ? k.x + 30 : k.x - 30
    return (
      <g>
        <circle cx={k.x} cy={k.y} r={22} fill={trang.nen} stroke="#0F172A" strokeWidth={1.8} className={cn(mf === "su-co" && "animate-pulse")} />
        <text x={k.x} y={k.y + 5} textAnchor="middle" fontSize={17} fontWeight={700} fill={trang.chu}>{k.ten}</text>
        <text x={tx} y={k.y - 2} textAnchor={phai ? "start" : "end"} fontSize={15} fontWeight={700} fill="#0F172A">TỔ MÁY {k.ten}</text>
        <text x={tx} y={k.y + 12} textAnchor={phai ? "start" : "end"} fontSize={12} fontWeight={600} fill={trang.mau}>{trang.ten}{p != null ? ` · ${p} MW` : ""}</text>
      </g>
    )
  }
  if (k.loai === "td") return (
    <g>
      <circle cx={k.x} cy={k.y - 6} r={8} fill="white" stroke={c} strokeWidth={1.3} />
      <circle cx={k.x} cy={k.y + 6} r={8} fill="none" stroke={c} strokeWidth={1.3} />
      <text x={k.x + 12} y={k.y + 4} fontSize={12} fontWeight={600} fill="#0F172A">{k.ten}</text>
    </g>
  )
  return (
    <g>
      <circle cx={k.x} cy={k.y} r={10} fill="white" stroke={c} strokeWidth={1.4} />
      <text x={k.x} y={k.y + 4} textAnchor="middle" fontSize={12} fontWeight={700}>D</text>
      <text x={k.x - 14} y={k.y + 4} textAnchor="end" fontSize={12} fontWeight={600} fill="#0F172A">{k.ten}</text>
    </g>
  )
}

function TBMoi({ t, tt, moi, kt, chon, onBam }: { t: TBSoDo; tt: TT; moi: boolean; kt: boolean; chon: boolean; onBam: () => void }) {
  const mau = MAU_TT2[tt]
  const dong = tt === "dong"
  const ten = t.ten ?? t.id
  const lon = t.loai === "mc" && !t.id.startsWith("QFB") && t.id !== "485"
  const phai = t.nhan === "p"
  let hinh: React.ReactNode
  let cx = t.x, cy = t.y
  if (t.loai === "mc") {
    const s = lon ? 20 : 14
    hinh = <rect x={t.x - s / 2} y={t.y - s / 2} width={s} height={s} rx={3} fill={mau} stroke={chon ? "#1D5FBF" : "#0F172A"} strokeWidth={chon ? 2.5 : 1} />
  } else if (t.loai === "dcl") {
    const [a, b] = t.ngang ? [[t.x - 9, t.y], [t.x + 9, t.y]] : [[t.x, t.y + 9], [t.x, t.y - 9]]
    const mo = t.ngang ? [t.x + 7, t.y - 9] : [t.x + 9, t.y - 7]
    hinh = <>
      <rect x={t.ngang ? t.x - 9 : t.x - 4} y={t.ngang ? t.y - 4 : t.y - 9} width={t.ngang ? 18 : 8} height={t.ngang ? 8 : 18} fill="#F8FAFC" />
      <circle cx={a[0]} cy={a[1]} r={2.2} fill={mau} />
      <line x1={a[0]} y1={a[1]} x2={dong ? b[0] : mo[0]} y2={dong ? b[1] : mo[1]} stroke={mau} strokeWidth={3} strokeLinecap="round" />
    </>
  } else {
    const dx = t.huong === "t" ? -1 : t.huong === "p" ? 1 : 0
    const dy = t.huong === "d" ? 1 : 0
    const p0 = [t.x + dx * 8, t.y + dy * 8], p1 = [t.x + dx * 24, t.y + dy * 24]
    const g = [t.x + dx * 28, t.y + dy * 28]
    const lMo = dy ? [p1[0] + 8, p1[1] - 4] : [p1[0] - dx * 4, p1[1] - 8]
    cx = (p0[0] + p1[0]) / 2; cy = (p0[1] + p1[1]) / 2
    hinh = <>
      <line x1={t.x} y1={t.y} x2={p0[0]} y2={p0[1]} stroke="#64748B" strokeWidth={1.2} />
      <line x1={p0[0]} y1={p0[1]} x2={dong ? p1[0] : lMo[0]} y2={dong ? p1[1] : lMo[1]} stroke={mau} strokeWidth={2.4} strokeLinecap="round" />
      {dy
        ? <><line x1={g[0] - 6} x2={g[0] + 6} y1={g[1]} y2={g[1]} stroke="#64748B" strokeWidth={1.4} /><line x1={g[0] - 3.5} x2={g[0] + 3.5} y1={g[1] + 3} y2={g[1] + 3} stroke="#64748B" strokeWidth={1.4} /></>
        : <><line y1={g[1] - 6} y2={g[1] + 6} x1={g[0]} x2={g[0]} stroke="#64748B" strokeWidth={1.4} /><line y1={g[1] - 3.5} y2={g[1] + 3.5} x1={g[0] + dx * 3} x2={g[0] + dx * 3} stroke="#64748B" strokeWidth={1.4} /></>}
    </>
  }
  const lx = t.x + (phai ? 16 : -16)
  const anchor = phai ? "start" : "end"
  return (
    <g className={cn("cursor-pointer", moi && "animate-pulse")} onClick={onBam}>
      <title>{`${tenTB(t.id)} – đang ${dong ? "đóng" : "mở"}`}</title>
      {hinh}
      {t.loai === "mc" && lon && !t.ngang ? <>
        <text x={lx} y={t.y - 1} textAnchor={anchor} fontSize={15} fontWeight={700} fill="#0F172A">{t.ten ?? `MC ${ten}`}</text>
        <text x={lx} y={t.y + 11} textAnchor={anchor} fontSize={11.5} fontWeight={600} fill={dong ? "#B91C1C" : "#15803D"}>{dong ? "ĐÓNG" : "CẮT"}</text>
      </> : t.loai === "dtd"
        ? <text x={t.huong === "d" ? cx + 10 : cx} y={t.huong === "d" ? cy + 4 : cy - 9} textAnchor={t.huong === "d" ? "start" : "middle"} fontSize={11} fill="#475569">{ten}</text>
        : <text x={t.ngang ? t.x + (phai ? -4 : 4) : t.x + (phai ? 13 : -13)} y={t.ngang ? t.y - 12 : t.y + 4} textAnchor={t.ngang ? (phai ? "start" : "end") : anchor}
          fontSize={t.loai === "mc" ? 13 : 12} fontWeight={t.loai === "mc" ? 600 : 500} fill="#1E293B">{ten}</text>}
      <circle cx={cx} cy={cy} r={12} fill="#fff" fillOpacity={0} />
      {kt && <KinhLup x={t.x + 14} y={t.y - 14} />}
    </g>
  )
}

/* ---------- kết quả ---------- */
function diem(th: ThId, phanDoan: ThId[], themSau: ThId[], nnChot: ThId | null, daKT: string[], lam: string[]) {
  const tong = KB.truongHop.length
  const pd = Math.round((25 * phanDoan.length) / tong)
  const can = MUC_KT.filter((m) => m.can.includes(th)).map((m) => m.id)
  const kt = Math.round(15 * (can.length ? can.filter((x) => daKT.includes(x)).length / can.length : 1)) + (nnChot === th ? 20 : 0)
  const chuan = thuTuChuan(th)
  const xl = Math.round((40 * lcs(lam, chuan)) / chuan.length)
  return { pd, kt, xl, tong: pd + kt + xl, themSau: themSau.length }
}

function TomTat({ th, phanDoan, themSau, nnChot, daKT, lam, giay }: { th: ThId; phanDoan: ThId[]; themSau: ThId[]; nnChot: ThId | null; daKT: string[]; lam: string[]; giay: number }) {
  const d = diem(th, phanDoan, themSau, nnChot, daKT, lam)
  const thanh = (ten: string, v: number, max: number) => (
    <div className="space-y-1">
      <div className="flex justify-between text-[13px]"><span>{ten}</span><span className="font-mono font-semibold tabular-nums">{v}/{max}</span></div>
      <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-[#1D5FBF]" style={{ width: `${(100 * v) / max}%` }} /></div>
    </div>
  )
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3">
        <div className={cn("flex size-16 items-center justify-center rounded-full border-4 font-mono text-[20px] font-semibold", d.tong >= 80 ? "border-green-500 text-green-700" : "border-red-500 text-red-700")}>{d.tong}</div>
        <div>
          <Badge className={d.tong >= 80 ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{d.tong >= 80 ? "Đạt" : "Không đạt"}</Badge>
          <p className="t-phu mt-1">Thời gian {fmtGiay(giay)} · chuẩn {KB.thoiGianChuan} phút</p>
        </div>
      </div>
      {thanh("Phán đoán nguyên nhân", d.pd, 25)}
      {thanh("Kiểm tra và chốt nguyên nhân", d.kt, 35)}
      {thanh("Xử lý", d.xl, 40)}
      <p className="t-phu">Nguyên nhân đúng: <b>{tenTH(th)}</b>. Bạn chốt: {nnChot ? <b className={nnChot === th ? "text-green-700" : "text-red-700"}>{tenTH(nnChot)}</b> : "chưa chốt"}.</p>
    </div>
  )
}

function RutKinhNghiem({ th, daKT, lam }: { th: ThId; daKT: string[]; lam: string[] }) {
  const chuan = thuTuChuan(th)
  const mauLam = (k: string, i: number) => {
    const j = chuan.indexOf(k)
    if (j < 0) return "border-amber-300 bg-amber-50 text-amber-900"
    const truoc = lam.slice(0, i).filter((x) => chuan.includes(x)).map((x) => chuan.indexOf(x))
    return truoc.some((x) => x > j) ? "border-amber-300 bg-amber-50 text-amber-900" : "border-green-300 bg-green-50 text-green-800"
  }
  return (
    <div className="grid gap-3 xl:grid-cols-2">
      <Card className="gap-0 py-0">
        <TieuDeKhoi ten="Dòng thời gian: bạn đã làm và trình tự chuẩn" />
        <div className="space-y-4 p-4">
          {[["Bạn đã làm", lam], ["Chuẩn", chuan]].map(([ten, ds]) => (
            <div key={ten as string}>
              <p className="t-muc mb-2">{ten as string}</p>
              <div className="relative flex flex-wrap gap-2">
                {(ds as string[]).map((k, i) => {
                  const cls = ten === "Chuẩn" ? (lam.includes(k) ? "border-green-300 bg-green-50 text-green-800" : "border-slate-300 bg-slate-50 text-slate-500 border-dashed") : mauLam(k, i)
                  return <span key={k + i} className={cn("flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px]", cls)}><b className="tabular-nums">{i + 1}</b>{tenKhoa(k)}</span>
                })}
                {!(ds as string[]).length && <span className="t-phu">Chưa làm gì.</span>}
              </div>
            </div>
          ))}
          <div className="t-ghichu flex flex-wrap gap-3">
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-green-400" />Đúng</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-full bg-amber-400" />Sai thứ tự / không thuộc</span>
            <span className="flex items-center gap-1"><span className="size-2.5 rounded-full border border-dashed border-slate-400" />Thiếu</span>
          </div>
        </div>
      </Card>
      <Card className="gap-0 py-0">
        <TieuDeKhoi ten="Bảng phân biệt nguyên nhân" phu="ô đậm: kết quả giúp nhận ra nguyên nhân" />
        <div className="overflow-auto p-3">
          <table className="w-full text-[12.5px]">
            <thead><tr className="text-left text-slate-500"><th className="p-1.5 font-medium">Mục kiểm tra</th>{KB.truongHop.map((t) => <th key={t.id} className={cn("p-1.5 font-medium", t.id === th && "text-[#1D5FBF]")}>NN {soTH(t.id)}</th>)}</tr></thead>
            <tbody>
              {MUC_KT.map((m) => (
                <tr key={m.id} className="border-t align-top">
                  <td className="p-1.5">{daKT.includes(m.id) && <Check className="mr-1 inline size-3.5 text-green-700" />}{m.gi}</td>
                  {KB.truongHop.map((t) => <td key={t.id} className={cn("p-1.5", m.can.includes(t.id as ThId) && "font-semibold text-slate-900", !m.can.includes(t.id as ThId) && "text-slate-500")}>{m.kq[t.id as ThId]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="t-ghichu mt-2 space-y-0.5">{KB.truongHop.map((t) => <p key={t.id}>NN {soTH(t.id)}: {t.ten}</p>)}</div>
        </div>
      </Card>
    </div>
  )
}
