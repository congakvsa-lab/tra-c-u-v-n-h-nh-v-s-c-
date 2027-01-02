// ĐÀO TẠO → Học rơ le 87G (GĐ14, F39–F46). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useCallback, useEffect, useReducer, useRef, useState } from "react"
import { useTenBV } from "./tenBV"
import { ChevronRight, RotateCcw } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { NutBom } from "./nutBom"
import { KhungMoPhong, useCheDoMP } from "./mpGiaoDien"
import { api } from "./api"
import {
  BV, CAT, FAULTS, LAMPS, NHAN_SO, TENMC, TMO, T_RELAY, T_UNR, donVi, fmt, judge, tinhSuCo, dongSuCo,
  type DV, type DonVi, type Fault, type KQ3, type RL, type SoBV, type TriSo,
} from "./roLe87"
import { DoThi, ROA, SoDo, ThuTuNghich, VecTo, type DongCT } from "./HocRoLeHinh"
import { NutCheDo, Trang21 } from "./HocRoLe21"
import { layS21, T_XOA_DZ, Z_SC, vung21 } from "./roLe21"
import { layS40 } from "./roLe40"
import { Trang40 } from "./HocRoLe40"
import { layS78 } from "./roLe78"
import { Trang78 } from "./HocRoLe78"
import { Trang32 } from "./HocRoLe32"
import { layS32 } from "./roLe32"
import { Trang46 } from "./HocRoLe46"
import { layS46 } from "./roLe46"
import { Trang59 } from "./HocRoLe59"
import { layS59 } from "./roLe59"
import { Trang27 } from "./HocRoLe27"
import { layS27 } from "./roLe27"
import { Trang81 } from "./HocRoLe81"
import { layS81 } from "./roLe81"
import { Trang24 } from "./HocRoLe24"
import { layS24 } from "./roLe24"
import { Trang64R } from "./HocRoLe64R"
import { layS64R } from "./roLe64R"
import { Trang50 } from "./HocRoLe50"
import { layS50 } from "./roLe50"
import { Trang51 } from "./HocRoLe51"
import { layS51 } from "./roLe51gn"
import { layS64 } from "./roLe64"
import { Trang64 } from "./HocRoLe64"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

/** Giao diện mẫu (mở bằng bấm đúp, không có máy chủ): dùng trị số nạp sẵn */
const MAU_TS: TriSo = { g: { idmin: 0.2, e1: 0.5, e2: 3, s2: 0.3, s3: 0.8, unr: 10 }, t: { idmin: 0.5, e1: 1.25, e2: 3, s2: 0.5, s3: 0.8, unr: 6 }, ben15: { inPrim: 7331.4, ct: 10000 }, ben220: { inPrim: 502, ct: 1200 }, nguon: "mẫu" }

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi) => string); act?: () => void }
type Diem = { ib: number; id: number; bom?: boolean; a?: number; b?: number; rl?: RL; huong?: number }

type M = {
  S: { g: SoBV; t: SoBV }; fault: Fault | null; k: number; diem: Diem | null
  ack: boolean; lampTest: boolean; lock86: boolean; mo: Set<string>; kq: KQ3 | null; rl: RL; dv: DV
  events: Ev[]; lampsOn: Set<string>; dangBom: boolean; cheDo: "sc" | "bom"; locLog: string; a: number; b: number; huong: number
}

const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm dòng"], ["bv", "Bảo vệ"], ["mc", "86 và máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : ["KHỞI ĐỘNG", "CẮT", "KHÔNG TÁC ĐỘNG"].includes(e.ev) ? "bv" : "mc"
const chep = (s: { g: SoBV; t: SoBV }) => ({ g: { ...s.g }, t: { ...s.t } })
/** Nhãn vùng: cắt không hãm đỏ đậm, cắt có hãm đỏ nhạt, hãm xanh lá */
function NhanVung({ j }: { j: { trip: boolean; kind: string } }) {
  return j.kind === "unr" ? <Badge className={cn("text-[13px]", MAU.redsolid)}>Cắt không hãm</Badge>
    : j.trip ? <Badge className={cn("text-[13px]", MAU.red)}>Vùng cắt có hãm</Badge>
    : <Badge className={cn("text-[13px]", MAU.green)}>Vùng hãm</Badge>
}
const Z_MAU = { g: "var(--kt-2563eb)", t: "var(--kt-0d9488)", gt: "var(--kt-9333ea)" }
const NHAN_SO_GON: [keyof SoBV, string][] = [["idmin", "IdMin"], ["e1", "Hết đoạn 1"], ["e2", "Hết đoạn 2"], ["s2", "Độ dốc 2"], ["s3", "Độ dốc 3"], ["unr", "Cắt không hãm"]]

/** Trang Rơ le: nội dung theo bảo vệ đang chọn, kèm nút Tạm dừng / Chạy tiếp dùng chung */
export function HocRoLe() {
  const [cd] = useCheDoMP()
  return <KhungMoPhong cd={cd} className="min-w-0 rounded-xl bg-background p-2 text-foreground"><HocRoLeTrang /><DH.NutTamDung /></KhungMoPhong>
}

function HocRoLeTrang() {
  const [ts, setTs] = useState<TriSo | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [bv, setBv] = useState("g")
  const [tatCa, setTatCa] = useState(false)
  const tai = useCallback(() => {
    setLoi(null)
    if (import.meta.env.MODE === "mockup") { setTs(MAU_TS); return }
    api<TriSo>("/hoc-ro-le/tri-so").then(setTs).catch((e: Error) => setLoi(e.message))
  }, [])
  useEffect(tai, [tai])
  if (loi) return (
    <Alert variant="destructive" className="mx-auto max-w-4xl">
      <AlertTitle>Không tải được trị số chỉnh định</AlertTitle>
      <AlertDescription className="flex items-center gap-3">{loi}<Button size="sm" variant="outline" onClick={tai}>Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (!ts) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  if (bv === "64S") return <Trang64 ts={ts} s64={layS64(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "50") return <Trang50 ts={ts} s21={layS21(ts)} s50={layS50(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "51GN") return <Trang51 ts={ts} s21={layS21(ts)} s51={layS51(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "64R") return <Trang64R ts={ts} s21={layS21(ts)} s64r={layS64R(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "24") return <Trang24 ts={ts} s21={layS21(ts)} s24={layS24(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "81") return <Trang81 ts={ts} s21={layS21(ts)} s81={layS81(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "27") return <Trang27 ts={ts} s21={layS21(ts)} s27={layS27(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "59") return <Trang59 ts={ts} s21={layS21(ts)} s59={layS59(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "46") return <Trang46 ts={ts} s21={layS21(ts)} s46={layS46(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "32") return <Trang32 ts={ts} s21={layS21(ts)} s32={layS32(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "78") return <Trang78 ts={ts} s21={layS21(ts)} s40={layS40(ts)} s78={layS78(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "40") return <Trang40 ts={ts} s21={layS21(ts)} s40={layS40(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  if (bv === "21") return <Trang21 ts={ts} s21={layS21(ts)} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
  return <TrangHoc key={bv} ts={ts} rl0={bv as RL} onDoiBV={setBv} tatCa={tatCa} onTatCa={setTatCa} />
}

function TrangHoc({ ts, rl0, onDoiBV, tatCa, onTatCa }: { ts: TriSo; rl0: RL; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void }) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ so lệch")
  const ref = useRef<M>({
    S: chep(ts), fault: null, k: 1, diem: null, ack: false, lampTest: false, lock86: false, mo: new Set(), kq: null,
    rl: rl0, dv: "so", events: [], lampsOn: new Set(), dangBom: false, cheDo: "sc", locLog: "all", a: 1, b: 1, huong: 180,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  useEffect(() => () => hen.current.forEach(DH.huy), [])

  const dv = donVi(m.dv, ts)
  const thuCap = donVi("th", ts)
  const SR = () => m.S[m.rl]
  const tenRL = () => (m.rl === "g" ? "87G" : "87T")
  const tenNhom = () => (m.rl === "g" ? "87G" : "87T / 87GT")
  const r = m.fault ? tinhSuCo(m.S, m.fault, m.k) : null
  const lastT = () => (m.events.length ? m.events[m.events.length - 1].t + 1 : 0)
  const ghi = (src: string, ev: string, cls: Cls, det: string) => { m.events.push({ t: lastT(), src, ev, cls, det }); ve() }

  /* ---------- Diễn biến ---------- */
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = [] }
  const moi = () => { dungPhat(); m.lock86 = false; m.mo = new Set(); m.ack = false; m.events = []; m.lampsOn = new Set(); m.kq = null }
  const lenhCat = (ds: Ev[], k: KQ3, t0: number, khongCat = "Không bảo vệ so lệch nào tác động, các máy cắt vẫn đóng") => {
    const cat: string[] = []; let dau: number | null = null
    ;([[k.g, "g"], [k.tr, "t"], [k.gt, "t"]] as const).forEach(([j, l]) => {
      if (j.trip) { dau = dau == null ? j.t : Math.min(dau, j.t); CAT[l].forEach((b) => { if (!cat.includes(b)) cat.push(b) }) }
    })
    if (dau == null) { ds.push({ t: t0 + 40, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: khongCat }); return }
    const t1: number = dau
    ds.push({ t: t1 + 2, src: "86", ev: "KHÓA", cls: "red", det: "Rơ le khóa 86 tác động, phát lệnh cắt: " + cat.map((b) => TENMC[b]).join(", "),
      act: () => { m.lock86 = true; LAMPS.forEach((L) => { if (L.on(k)) m.lampsOn.add(L.k) }) } })
    cat.forEach((b) => ds.push({ t: t1 + TMO[b], src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (thời gian minh họa)", act: () => m.mo.add(b) }))
    ds.push({ t: t1 + 100, src: "LCU", ev: "SHUT DOWN", cls: "amber", det: "Lệnh dừng tổ máy" })
  }
  /** Phát lần lượt theo thời gian, chậm lại 14 lần để nhìn thấy máy cắt mở */
  const phat = (ds: Ev[]) => {
    ds.sort((a, b) => a.t - b.t); const t0 = ds[0].t; ve()
    ds.forEach((e, i) => hen.current.push(DH.hen(() => {
      m.events.push(e); e.act?.(); if (i === ds.length - 1) hen.current = []; ve()
    }, (e.t - t0) * 14)))
  }
  const chonSuCo = (f: Fault) => {
    moi(); m.fault = f; m.diem = null; m.dangBom = false; m.cheDo = "sc"
    const kq0 = tinhSuCo(m.S, f, m.k)
    // Chỉ bảo vệ đang chọn: các bảo vệ khác coi như không có
    const tat = <T extends { trip: boolean }>(j: T): T => ({ ...j, trip: false })
    const kq = tatCa ? kq0 : m.rl === "g" ? { ...kq0, tr: tat(kq0.tr), gt: tat(kq0.gt) } : { ...kq0, g: tat(kq0.g) }
    m.kq = kq
    // Tất cả bảo vệ: hiện đặc tính của bảo vệ tác động (87G cắt thì xem 87G, chỉ 87T/87GT cắt thì xem 87T/87GT)
    if (tatCa) m.rl = kq.g.trip ? "g" : kq.tr.trip || kq.gt.trip ? "t" : "g"
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: `${f.ten} (mức dòng ${fmt(m.k, 1)}×)${tatCa ? "" : " · chỉ xét " + tenNhom()}` }]
    ;([["87G", kq.g], ["87T", kq.tr], ["87GT", kq.gt]] as const).filter(([n]) => tatCa || (m.rl === "g") === (n === "87G")).forEach(([n, j]) => {
      if (j.trip) {
        ds.push({ t: 5, src: n, ev: "KHỞI ĐỘNG", cls: "amber", det: (d) => `Id = ${d.D(j.id)} > ngưỡng ${d.D(j.lim)}` })
        ds.push({ t: j.t, src: n, ev: "CẮT", cls: "red", det: j.kind === "unr" ? "Cắt không hãm (Id ≥ ngưỡng cắt nhanh)" : "Cắt có hãm (điểm làm việc trong vùng cắt)" })
      } else ds.push({ t: 5, src: n, ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: (d) => `Id = ${d.D(j.id)} ≤ ngưỡng ${d.D(j.lim)}` })
    })
    if (tatCa) {
      // Các bảo vệ khác cùng làm việc: bảo vệ đường dây (sự cố 5) và 21 dự phòng
      const catDau = ([kq.g, kq.tr, kq.gt].filter((j) => j.trip).map((j) => j.t))
      if (f.id === "5") {
        // Sự cố trên đường dây ngăn 271: cắt MC 271 và MC 273, tổ máy tách khỏi lưới 220 kV (người dùng xác nhận 20/12/2026)
        ds.push({ t: T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["271"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở", act: () => m.mo.add("271") })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["273"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới 220 kV", act: () => m.mo.add("273") })
      }
      const xoa = catDau.length ? Math.min(...catDau) + 80 : f.id === "5" ? T_XOA_DZ + 65 : null
      const z = Z_SC[f.id], v = vung21(layS21(ts), z.m)
      if (v.v2) {
        ds.push({ t: 6, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: `|Z| = ${fmt(z.m, 3)} Ω sơ cấp, trong ${v.v1 ? "vùng 1 và vùng 2" : "vùng 2"}` })
        if (xoa != null) ds.push({ t: xoa + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: "Sự cố đã được bảo vệ chính cắt trước khi hết thời gian trễ; 21 là bảo vệ dự phòng" })
      }
    }
    lenhCat(ds, kq, 0, tatCa ? undefined : tenNhom() + " không tác động, các máy cắt vẫn đóng (chỉ xét " + tenNhom() + ")"); phat(ds)
  }

  /* ---------- Bơm dòng thử ---------- */
  const giaTriBom = () => { const { a, b, huong } = m; return { a, b, huong, id: huong === 180 ? Math.abs(a - b) : a + b, ib: Math.max(a, b) } }
  const chayBom = (moiLan: boolean) => {
    const v = giaTriBom(), j = judge(SR(), v.id, v.ib)
    if (moiLan) { moi(); m.fault = null }
    const t0 = moiLan ? 0 : lastT(), n = tenRL(), tt = j.kind === "unr" ? T_UNR : T_RELAY
    const ds: Ev[] = [{ t: t0, src: "Bơm dòng", ev: "BƠM", cls: "blue", det: (d) => `${n}: Id ${d.D(v.id)}, Ibias ${d.D(v.ib)}, ngưỡng ${d.D(j.lim)}` }]
    if (j.trip) {
      ds.push({ t: t0 + 5, src: n, ev: "KHỞI ĐỘNG", cls: "amber", det: "Dòng so lệch vượt ngưỡng" })
      ds.push({ t: t0 + tt, src: n, ev: "CẮT", cls: "red", det: j.kind === "unr" ? "Cắt không hãm" : "Cắt có hãm (điểm làm việc trong vùng cắt)" })
      const k: KQ3 = { g: { trip: false, t: 0 }, tr: { trip: false, t: 0 }, gt: { trip: false, t: 0 } }
      if (m.rl === "g") k.g = { trip: true, t: t0 + tt }; else k.tr = { trip: true, t: t0 + tt }
      m.kq = k; lenhCat(ds, k, t0)
    } else ds.push({ t: t0 + 5, src: n, ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Điểm làm việc trong vùng hãm, rơ le không cắt" })
    phat(ds)
  }
  const bom = () => {
    const v = giaTriBom(), j = judge(SR(), v.id, v.ib)
    m.diem = { ib: v.ib, id: v.id, bom: true, a: v.a, b: v.b, rl: m.rl, huong: v.huong }
    // đang bơm mà điểm làm việc đi vào vùng cắt: rơ le tác động ngay
    if (m.dangBom && j.trip && !m.lock86 && !m.mo.size && !hen.current.length) chayBom(false)
    ve()
  }
  const doiBom = (p: Partial<Pick<M, "a" | "b" | "huong">>) => { Object.assign(m, p); if (m.dangBom) bom(); else ve() }
  const nhapBom = (k: "a" | "b", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) doiBom({ [k]: Math.min(m.rl === "g" ? 12 : 8, Math.max(0, Math.round(x * 100) / 100)) }); else ve()
  }
  const chonRL = (id: RL) => { if (m.rl === id) return; m.rl = id; m.fault = null; m.diem = null; m.dangBom = false; moi(); ve() }
  const doiSo = (k: keyof SoBV, chu: string) => {
    const v0 = Number(chu.replace("%", "").replace(",", ".").trim())
    if (Number.isNaN(v0) || v0 < 0) { ve(); return }
    const v = k === "s2" || k === "s3" ? v0 / 100 : v0
    const s = SR(); s[k] = v; if (s.e2 < s.e1) s.e2 = s.e1
    if (m.dangBom) bom(); else ve()
  }
  const veSoThat = () => { m.S[m.rl] = { ...ts[m.rl] }; if (m.dangBom) bom(); else ve() }
  const lamLai = () => { moi(); m.fault = null; m.diem = null; m.dangBom = false; ve() }

  /* ---------- Số liệu để vẽ ---------- */
  const k3 = m.kq ?? r
  const vung = { g: !!k3?.g.trip, t: !!k3?.tr.trip, gt: !!k3?.gt.trip }
  // Bơm thử: "ngược chiều" là dòng xuyên qua (vào một đầu, ra đầu kia), "cùng chiều" là hai dòng cùng chảy vào vùng
  const dong: DongCT = m.diem?.bom
    ? (m.diem.rl === "g"
      ? { tt: { v: m.diem.a!, len: true }, dc87g: { v: m.diem.b!, len: m.diem.huong === 180 }, bom: true }
      : { h271: { v: m.diem.a! / 2, len: m.diem.huong === 180 }, h273: { v: m.diem.a! / 2, len: m.diem.huong === 180 }, dc87t: { v: m.diem.b!, len: true }, bom: true })
    : m.fault ? { ...dongSuCo(m.fault, m.k), bom: false } : null
  const diem = m.cheDo === "bom" && !m.dangBom ? { ib: giaTriBom().ib, id: giaTriBom().id }
    : m.diem ?? (!r ? null : m.rl === "g" ? { ib: r.ib, id: r.id }
      : r.tr.trip || !r.gt.trip ? { ib: r.tr.ib, id: r.tr.id } : { ib: r.gt.ib, id: r.gt.id })
  const jDiem = diem ? judge(SR(), diem.id, diem.ib) : null
  const tim = (f: (e: Ev) => boolean) => m.events.find(f)?.t ?? null
  const bd = m.events.filter((e) => e.ev === "SỰ CỐ" || e.ev === "BƠM").map((e) => e.t)
  const t0 = bd.length ? Math.max(...bd) : 0
  // Dải diễn biến thời gian: rơ le cắt → 86 khóa → từng máy cắt mở (gộp máy cắt mở cùng lúc)
  const dbt: [number, string][] = []
  const cat = tim((e) => e.ev === "CẮT"); if (cat != null) dbt.push([cat - t0, "Rơ le 87 cắt"])
  const khoa = tim((e) => e.ev === "KHÓA"); if (khoa != null) dbt.push([khoa - t0, "86 khóa"])
  m.events.filter((e) => e.ev === "MỞ").forEach((e) => {
    const x = dbt.find(([t, n]) => t === e.t - t0 && n.startsWith("MC")); const ten = e.src.replace(" (FCB)", "").replace(" (400 V)", "")
    if (x) x[1] += ", " + ten.replace(/^MC /, ""); else dbt.push([e.t - t0, ten])
  })
  const coDen = m.lampsOn.size > 0
  const gioiHan = m.rl === "g" ? 12 : 8
  if (m.a > gioiHan) m.a = gioiHan
  if (m.b > gioiHan) m.b = gioiHan
  const xemTruoc = m.cheDo === "bom" && !m.dangBom
  const benA = m.rl === "g" ? "15" : "220"

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      {/* Thanh chọn bảo vệ, đơn vị và dải diễn biến thời gian */}
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={m.rl === b.id ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => (b.id === "g" || b.id === "t" ? chonRL(b.id) : onDoiBV(b.id))}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
            {BV.some((b) => !b.co) && <span className="text-[12px] text-muted-foreground" title="Chừa chỗ sẵn, sẽ thêm khi có phiếu chỉnh định">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "A sơ cấp"], ["th", "A thứ cấp"]] as const).map(([k, t]) => (
                <button key={k} type="button" onClick={() => { m.dv = k; ve() }}
                  className={cn("rounded-full px-2.5 text-[12.5px] leading-none transition-colors", m.dv === k ? "bg-card font-semibold text-blue-800 shadow-sm ring-1 ring-blue-200" : "text-muted-foreground hover:text-foreground")}>{t}</button>
              ))}
            </div>
          </div>
          <Button size="sm" variant="outline" className="h-7 shrink-0" onClick={lamLai} title="Đưa sơ đồ, máy cắt, đồ thị và nhật ký về ban đầu"><RotateCcw className="size-4" />Làm lại</Button>
        </CardContent>
        {dbt.length > 0 && (
          <CardContent className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t px-4 py-2 text-[13px]">
            <span className="text-muted-foreground">Diễn biến (ms):</span>
            <span className="font-mono">0</span><span>sự cố</span>
            {dbt.map(([t, n]) => (
              <span key={t + n} className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">→</span>
                <b className="font-mono text-primary">{fmt(t, 0)}</b><span>{n}</span></span>
            ))}
          </CardContent>
        )}
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        {/* Cột trái: sơ đồ và chọn điểm sự cố (giữ cố định khi cuộn) */}
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={vung} dong={dong} dv={dv} suCo={m.fault?.id ?? null} onSuCo={chonSuCo} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten={tenNhom()} />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => {
                const kq = tinhSuCo(m.S, f, m.k)
                const cat = ([["87G", kq.g.trip, Z_MAU.g], ["87T", kq.tr.trip, Z_MAU.t], ["87GT", kq.gt.trip, Z_MAU.gt]] as const)
                  .filter((x) => x[1] && (tatCa || (m.rl === "g") === (x[0] === "87G")))
                return (
                  <button key={f.id} type="button" onClick={() => chonSuCo(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.fault?.id === f.id && "o-chon border-red-600 bg-red-50")}>
                    <span className="flex size-6 shrink-0 items-center justify-center so-sc rounded-full border-2 border-red-600 text-[12px] font-bold text-red-600">{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    {cat.length ? cat.map(([t, , c]) => <span key={t} className="rounded px-1.5 py-0.5 text-[12px] font-semibold" style={{ color: c, background: `color-mix(in srgb, ${c} 10%, transparent)` }}>{t}</span>)
                      : <span className="text-[12px] text-muted-foreground">{tatCa ? "không bảo vệ so lệch nào cắt" : tenNhom() + " không cắt"}</span>}
                  </button>
                )
              })}
            </div>
            <div className="flex items-center gap-3 pt-1">
              <span className="text-[14px]">Mức dòng</span>
              <Slider className="flex-1" min={0.5} max={2} step={0.1} value={[m.k]} onValueChange={([x]) => { m.k = x; if (m.fault) chonSuCo(m.fault); else ve() }} />
              <span className="w-10 font-mono text-[14px] tabular-nums">{fmt(m.k, 1)}×</span>
              <Button variant="outline" size="sm" disabled={!m.fault && !m.diem} onClick={() => {
                const coDenTruoc = m.lampsOn.size > 0
                m.fault = null; m.diem = null
                if (coDenTruoc) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định sự cố đã được xử lý"); else ve()
              }}>Xóa</Button>
            </div>
          </CardContent>
        </Card>

        {/* Cột phải */}
        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="overflow-x-auto overflow-y-hidden border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="vec">Véc tơ</TabsTrigger>
                <TabsTrigger value="neg">Thứ tự nghịch</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className={"flex flex-wrap items-center gap-2 text-[14px]" + (diem && jDiem ? "" : " hidden")}>
                {diem && jDiem ? <NhanVung j={jDiem} />
                  : null}
                {diem && jDiem && <span className="tabular-nums">Id {dv.D(diem.id)} · Ibias {dv.D(diem.ib)} · ngưỡng {dv.D(jDiem.lim)}</span>}
              </div>
              <DoThi s={SR()} diem={diem} mo={xemTruoc} dv={dv} onKeo={(p) => { m.diem = p; ve() }} />

              {/* Tạo điểm làm việc: sự cố trên sơ đồ hoặc bơm dòng thử */}
              <section className="space-y-3 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[16px] font-semibold">Tạo điểm làm việc</h3>
                  <div className="flex-1" />
                  <div className="inline-flex overflow-hidden rounded-lg border">
                    {([["sc", "Sự cố trên sơ đồ"], ["bom", "Bơm dòng thử " + tenRL()]] as const).map(([k, t]) => (
                      <button key={k} type="button" onClick={() => { m.cheDo = k; ve() }}
                        className={cn("px-3 py-1.5 text-[14px] not-first:border-l", m.cheDo === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                </div>
                {m.cheDo === "sc" ? (
                  m.fault
                    ? <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{m.fault.id}. {m.fault.ten}.</b> {m.fault.why}</p>
                    : <p className="text-[12px] text-muted-foreground">Bấm một điểm sự cố trên sơ đồ hoặc trong danh sách bên trái.</p>
                ) : (
                  <>
                    {([["a", m.rl === "g" ? "Trung tính" : "Phía 220 kV", benA], ["b", m.rl === "g" ? "Đầu cực" : "Phía 15,75 kV", "15"]] as const).map(([k, t, ben]) => (
                      <div key={k} className="flex items-start gap-3 text-[14px]">
                        <span className="flex w-28 shrink-0 items-center gap-1.5 pt-1.5"><span className="size-2.5 shrink-0 rounded-full" style={{ background: k === "a" ? "var(--kt-2563eb)" : "var(--kt-ea580c)" }} />{t}</span>
                        <div className="min-w-0 flex-1 pt-2.5">
                          <Slider min={0} max={gioiHan} step={0.01} value={[m[k]]} onValueChange={([x]) => doiBom({ [k]: x })} />
                          <div className="mt-1 flex justify-between text-[12px] text-slate-400"><span>0</span><span>{gioiHan} × In</span></div>
                        </div>
                        <div className="flex shrink-0 items-center justify-end gap-2">
                          <InputGroup className="h-8 w-[90px]">
                            <InputGroupInput key={k + m[k]} inputMode="decimal" aria-label={t} defaultValue={fmt(m[k], 2)} className="text-right font-mono tabular-nums"
                              onBlur={(e) => nhapBom(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhapBom(k, (e.target as HTMLInputElement).value) }} />
                            <InputGroupAddon align="inline-end" className="text-[12px]">× In</InputGroupAddon>
                          </InputGroup>
                          <span className="w-[60px] text-right font-mono tabular-nums text-muted-foreground">{thuCap.so(m[k], ben)} A</span>
                        </div>
                      </div>
                    ))}
                    <div className="flex items-center gap-3 text-[14px]">
                      <span className="w-28 shrink-0">Chiều dòng</span>
                      <div className="inline-flex overflow-hidden rounded-lg border">
                        {([[180, "⇄ Ngược chiều", "Dòng xuyên qua vùng – vận hành bình thường"], [0, "⇉ Cùng chiều", "Sự cố trong vùng"]] as const).map(([h, t, g]) => (
                          <button key={h} type="button" title={g} onClick={() => doiBom({ huong: h })}
                            className={cn("whitespace-nowrap px-3 py-1.5 text-[13px] not-first:border-l", m.huong === h ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                        ))}
                      </div>
                      <div className="ml-auto flex shrink-0 gap-2">
                        <NutBom size="sm" nhan="Bơm dòng" dang={m.dangBom} onBom={() => { m.dangBom = true; chayBom(true); bom() }} onDung={() => { m.dangBom = false; m.diem = null; ve() }} />
                      </div>
                    </div>
                  </>
                )}
              </section>

              {/* Trị số chỉnh định: mặc định đóng, mở ra khi muốn tìm hiểu sâu */}
              <Collapsible className="rounded-lg border">
                <div className="flex items-center gap-2 p-3">
                  <CollapsibleTrigger className="group flex flex-1 items-center gap-1.5 text-left text-[16px] font-semibold">
                    <ChevronRight className="size-4 transition-transform group-data-[state=open]:rotate-90" />
                    Trị số chỉnh định {m.rl === "g" ? "87G" : "87T / 87GT"}
                    {NHAN_SO.some(([k]) => SR()[k] !== ts[m.rl][k]) && <span className="ml-1 text-[12px] font-normal text-amber-700">· đang xem số thử</span>}
                  </CollapsibleTrigger>
                  {NHAN_SO.some(([k]) => SR()[k] !== ts[m.rl][k]) && <Button size="sm" variant="outline" onClick={veSoThat}><RotateCcw className="size-4" />Về số thật</Button>}
                </div>
                <CollapsibleContent>
                  <div className="grid grid-cols-2 gap-3 border-t p-3 sm:grid-cols-3">
                    {NHAN_SO_GON.map(([k, t]) => {
                      const doc = k === "s2" || k === "s3", gt = doc ? Math.round(SR()[k] * 1000) / 10 : SR()[k], sua = SR()[k] !== ts[m.rl][k]
                      return (
                        <label key={m.rl + k} className="space-y-1">
                          <span className="flex items-center gap-1.5 text-[14px]">{t}{sua && <span className="size-2 rounded-full bg-amber-400" title="Khác số chỉnh định thật" />}</span>
                          <InputGroup className="h-9">
                            <InputGroupInput key={m.rl + k + gt} inputMode="decimal" defaultValue={String(gt).replace(".", ",")} className="text-right font-mono tabular-nums"
                              onBlur={(e) => doiSo(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") doiSo(k, (e.target as HTMLInputElement).value) }} />
                            <InputGroupAddon align="inline-end" className="text-[12px]">{doc ? "%" : "× In"}</InputGroupAddon>
                          </InputGroup>
                        </label>
                      )
                    })}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </TabsContent>

            <TabsContent value="vec" className="p-4">
              <div className="grid items-start gap-4 md:grid-cols-[340px_1fr]">
                <VecTo r={r} />
                <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                  {!r || !m.fault ? <>Chọn một điểm sự cố. Hai mũi tên là dòng pha A đo ở <b>phía trung tính</b> và <b>phía đầu cực</b> máy phát, cả hai quy ước hướng <b>vào</b> máy phát. Dòng so lệch là tổng của hai mũi tên.</>
                    : m.fault.neg === 0
                      ? <><b>Hai véc tơ gần như cùng chiều.</b> {m.fault.why}<br /><br />Dòng so lệch Id = {dv.D(r.id)} {r.g.trip ? <>vượt ngưỡng, <b>87G cắt</b>.</> : "chưa vượt ngưỡng."}</>
                      : <><b>Hai véc tơ ngược chiều.</b> {m.fault.why}<br /><br />Dòng so lệch chỉ còn {dv.D(r.id)}, {r.g.trip ? <>vượt ngưỡng {dv.D(r.g.lim)}, <b>87G cắt</b>.</> : <>nhỏ hơn ngưỡng {dv.D(r.g.lim)}, nên <b>87G không tác động</b>.</>}</>}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="neg" className="p-4">
              <div className="grid items-start gap-4 md:grid-cols-[340px_1fr]">
                <ThuTuNghich goc={m.fault ? m.fault.neg : null} />
                <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                  {!m.fault ? <>Rơ le so sánh <b>góc lệch</b> giữa dòng thứ tự nghịch ở hai đầu cuộn stato. Sự cố <b>trong vùng</b>: hai dòng cùng chiều, góc gần 0°. Sự cố <b>ngoài vùng</b>: ngược chiều, góc gần 180°. Đây là tiêu chí phụ giúp 87G cắt rất nhanh và không cắt nhầm khi CT bão hòa.</>
                    : Math.abs(m.fault.neg) <= ROA
                      ? <>Góc lệch <b>{m.fault.neg}°</b>, nằm trong ±{ROA}°, nên rơ le kết luận <b>sự cố trong vùng</b>. Khi đó các tín hiệu chặn (nếu có) bị bỏ qua và 87G cắt ngay.</>
                      : <>Góc lệch <b>{m.fault.neg}°</b>, nằm ngoài ±{ROA}°, nên rơ le kết luận <b>sự cố ngoài vùng</b> và chặn lệnh cắt, kể cả khi CT bão hòa làm xuất hiện dòng so lệch giả.</>}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LAMPS.map((L) => {
                  const on = m.lampTest || m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && !m.lampTest && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; ghi("Người học", "XÁC NHẬN", "grey", "Đèn chuyển sáng cố định") }}>Xác nhận</Button>
                <Button size="sm" variant="outline" onClick={() => { m.lampTest = true; ve(); window.setTimeout(() => { m.lampTest = false; ve() }, 1500) }}>Thử đèn</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.fault != null} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu") }}>Giải trừ đèn</Button>
                <Button size="sm" variant="outline" disabled={!m.lock86 || m.fault != null} onClick={() => { m.lock86 = false; ghi("Người học", "GIẢI TRỪ 86", "green", "Rơ le 86 trở về") }}>Giải trừ 86</Button>
                <Button size="sm" disabled={!m.mo.size || m.lock86} onClick={() => {
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.kq = null
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                {!coDen && !m.mo.size ? "Chưa có tín hiệu. Tạo sự cố trên sơ đồ hoặc bơm dòng để xem đèn nào sáng."
                  : coDen && !m.ack ? <>Đèn đang <b>nhấp nháy</b>: bấm <b>Xác nhận</b> để chuyển sang sáng cố định (đã ghi nhận).</>
                  : coDen && m.fault ? <>Đã xác nhận. Trong thực tế phải kiểm tra, tìm và xử lý nguyên nhân trước. Ở đây bấm <b>Xóa sự cố</b> (dưới sơ đồ) để giả định đã xử lý xong.</>
                  : coDen ? <>Sự cố đã xử lý. Bấm <b>Giải trừ đèn</b>, sau đó <b>Giải trừ 86</b>.</>
                  : m.lock86 ? <>Đèn đã tắt nhưng <b>rơ le 86 vẫn khóa</b>: chưa đóng lại được máy cắt. Bấm <b>Giải trừ 86</b>.</>
                  : "86 đã giải trừ. Bây giờ mới đóng lại được các máy cắt."}
                <br /><span className="text-[12px] text-muted-foreground">Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</span>
              </div>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>87G (RJ1A)</TableHead><TableHead>87T (RJ1A)</TableHead><TableHead>87GT (RJ1B)</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  {([["Ngưỡng cắt nhạy (IdMin)", "idmin"], ["Hết đoạn 1 (EndSection1)", "e1"], ["Hết đoạn 2 (EndSection2)", "e2"], ["Cắt không hãm", "unr"]] as const).map(([t, k]) => (
                    <TableRow key={k}><TableCell>{t}</TableCell><TableCell>{fmt(ts.g[k], 2)} × In</TableCell><TableCell>{fmt(ts.t[k], 2)} × In</TableCell><TableCell>{fmt(ts.t[k], 2)} × In</TableCell></TableRow>
                  ))}
                  <TableRow><TableCell>Độ dốc đoạn 2 / đoạn 3</TableCell>
                    <TableCell>{Math.round(ts.g.s2 * 100)}% / {Math.round(ts.g.s3 * 100)}%</TableCell>
                    <TableCell>{Math.round(ts.t.s2 * 100)}% / {Math.round(ts.t.s3 * 100)}%</TableCell>
                    <TableCell>{Math.round(ts.t.s2 * 100)}% / {Math.round(ts.t.s3 * 100)}%</TableCell></TableRow>
                  <TableRow><TableCell>Chặn hài bậc 2 / bậc 5</TableCell><TableCell /><TableCell>15% / 25%</TableCell><TableCell>15% / 25%</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian cắt đo được (T&gt; / T&gt;&gt;)</TableCell><TableCell>30 / 20 ms</TableCell><TableCell>30 / 20 ms</TableCell><TableCell>30 / 20 ms</TableCell></TableRow>
                  <TableRow><TableCell>CT</TableCell><TableCell className="font-mono whitespace-normal">TT 10000/1 · đầu cực 10000/1</TableCell>
                    <TableCell className="font-mono whitespace-normal">TI 271 + TI 273 (1200/1) · đầu cực 10000/1 · TD 500/1</TableCell>
                    <TableCell className="font-mono whitespace-normal">TI 271 + TI 273 (1200/1) · TT 10000/1 · TD 500/1</TableCell></TableRow>
                  <TableRow><TableCell>Cắt</TableCell><TableCell className="whitespace-normal">901 + MC FCB + Shut down</TableCell>
                    <TableCell colSpan={2} className="whitespace-normal">271 + 273 + 901 + QFB1 (phía 400 V) + MC FCB + Shut down</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Quy đổi: 1 × In phía 15,75 kV ≈ {fmt(ts.ben15.inPrim, 0)} A sơ cấp = {fmt(ts.ben15.inPrim / ts.ben15.ct, 2)} A thứ cấp CT {fmt(ts.ben15.ct, 0)}/1.
                1 × In phía 220 kV ≈ {fmt(ts.ben220.inPrim, 0)} A sơ cấp = {fmt(ts.ben220.inPrim / ts.ben220.ct, 2)} A thứ cấp CT {fmt(ts.ben220.ct, 0)}/1.
                Dòng phía 220 kV vào rơ le 87T, 87GT là tổng dòng của TI 271 và TI 273 (đặt giữa dao cách ly 271-1, 273-1 và máy cắt), nên vùng 87T, 87GT bao cả thanh cái C21. TI231 ở ngăn T1 chỉ dùng cho đo đếm.
                Khi sự cố, mỗi TI được ghi một nửa tổng dòng (giả thiết hai mạch chia đều). Dòng sự cố của 5 điểm và thời gian máy cắt mở là số ước lượng để thấy nguyên lý.
                Ranh giới thứ tự nghịch dùng mặc định hãng ±{ROA}°. Sửa trị số thật trong Biên soạn → Rơ le. Đây là công cụ học nguyên lý, không thay phiếu chỉnh định chính thức.
              </p>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Nhật ký */}
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center gap-2 border-b py-3">
          <CardTitle className="t-the">Nhật ký sự kiện</CardTitle>
          <Badge className={MAU.grey}>{m.locLog === "all" ? m.events.length : `${m.events.filter((e) => nhomEv(e) === m.locLog).length} / ${m.events.length}`}</Badge>
          <div className="ml-2 flex flex-wrap gap-1.5">
            {NHOM_LOG.map(([k, t]) => {
              const n = k === "all" ? m.events.length : m.events.filter((e) => nhomEv(e) === k).length
              return <Button key={k} size="sm" variant={m.locLog === k ? "default" : "outline"} className="h-7 rounded-full" onClick={() => { m.locLog = k; ve() }}>
                {t}<span className="ml-1 rounded-full bg-black/10 px-1.5 text-[12px]">{n}</span></Button>
            })}
          </div>
          
        </CardHeader>
        <CardContent className="px-0">
          <Table className="table-fixed">
            <TableHeader><TableRow><TableHead className="w-28 text-center">Thời gian (ms)</TableHead><TableHead className="w-32">Nguồn</TableHead><TableHead className="w-38">Sự kiện</TableHead><TableHead>Chi tiết</TableHead></TableRow></TableHeader>
            <TableBody>
              {(() => {
                const ds = m.events.filter((e) => m.locLog === "all" || nhomEv(e) === m.locLog)
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Bấm một điểm sự cố hoặc bơm dòng thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i} className={hangSuKien(e.ev)}>
                    <TableCell className="text-center font-mono tabular-nums text-(--chu-phu)"><span className="inline-block w-14 text-right">{fmt(e.t, 1)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
                    <TableCell><NhanSuKien ev={e.ev} /></TableCell>
                    <TableCell className="whitespace-normal text-(--chu-phu)">{typeof e.det === "function" ? e.det(dv) : e.det}</TableCell>
                  </TableRow>
                ))
              })()}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
