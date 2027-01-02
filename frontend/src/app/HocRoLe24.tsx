// Mô phỏng nguyên lý → Rơ le bảo vệ → 24G · Quá kích từ (V/Hz) (GĐ24). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useEffect, useMemo, useReducer, useRef } from "react"
import { useTenBV } from "./tenBV"
import { RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { NutBom } from "./nutBom"
import { BV, FAULTS, TENMC, donVi, fmt, tinhSuCo, type Fault, type TriSo } from "./roLe87"
import { T_XOA_DZ, Z_SC, vung21, type TriSo21 } from "./roLe21"
import { apSuCo27 } from "./roLe27"
import { layS59 } from "./roLe59"
import { ketQua81, layS81 } from "./roLe81"
import { F_DM, LAMPS24, SC14, SC15, TU24, diem24, ghiTG, mauLuc, moPhong24, tCap2, tanSo15, uDm24, vhz, type Ev24, type KQ24, type TriSo24 } from "./roLe24"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = Ev24["cls"]
type DV = { U: (pct: number) => string; ten: string }
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DV) => string) }
type M = {
  dv: "so" | "th"; sc: string | null; xCuc: Record<"14" | "15", number>; avrTot: boolean; V: number; F: number; toc: number
  dangChay: boolean; t0: number; troi: number; kq: KQ24 | null; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>
  locLog: string; khongTD: boolean; uSc: number; tXoa: number | null; phucHoi: boolean
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const SU_CO_14 = "Kích từ tăng cao khi chạy không tải"
const SU_CO_15 = "Điện áp và tần số lưới dao động"

/* ---------- Đồ thị V/Hz theo thời gian + dải CẤP 1, CẤP 2 (START), TRIP ---------- */
type Lan = { c1: [number, number][]; al: [number, number][]; c2: [number, number][]; tr: [number, number][]; moc: number[] }
function DoThi24({ s, yLo, yHi, tMax, fn, fu, troi, xem, lan, onKeo }: {
  s: TriSo24; yLo: number; yHi: number; tMax: number; fn: ((t: number) => number) | null; fu: ((t: number) => number) | null
  troi: number | null; xem: boolean; lan: Lan | null; onKeo: (x: number) => void
}) {
  const W = 640, L = 64, R = 14, T = 14, PB = 270, LS = PB + 34, HL = 30, H = LS + 3 * HL + 30
  const px = (t: number) => L + (t / tMax) * (W - L - R)
  const py = (x: number) => T + ((yHi - Math.min(yHi, Math.max(yLo, x))) / (yHi - yLo)) * (PB - T)
  const keo = useRef(false)
  const toX = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(); const y = ((e.clientY - b.top) / b.height) * H
    if (y <= PB) onKeo(yHi - ((y - T) / (PB - T)) * (yHi - yLo))
  }
  const buocY = yHi - yLo > 80 ? 25 : 10
  const vY: number[] = []; for (let x = Math.ceil(yLo / buocY) * buocY; x <= yHi + 1e-9; x += buocY) vY.push(x)
  const buocT = tMax > 600 ? 100 : tMax > 200 ? 50 : tMax > 60 ? 20 : tMax > 30 ? 10 : tMax > 12 ? 2 : tMax > 5 ? 1 : 0.2
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const tCuoi = troi == null ? tMax : Math.min(troi, tMax)
  const duong = (f: (t: number) => number, den: number) => {
    const n = 700, ds: string[] = []
    for (let i = 0; i <= n; i++) { const t = (den * i) / n; ds.push(`${i ? "L" : "M"}${px(t).toFixed(1)} ${py(f(t)).toFixed(1)}`) }
    return ds.join(" ")
  }
  const bac = (ds: [number, number][], y: number) => {
    const lo = y + 20, hi = y, pts = [`M${px(0)} ${lo}`]
    ds.forEach(([a, b]) => { const xa = px(Math.min(a, tMax)), xb = px(Math.min(b, tMax)); pts.push(`L${xa} ${lo} L${xa} ${hi} L${xb} ${hi} L${xb} ${lo}`) })
    pts.push(`L${px(tCuoi)} ${lo}`)
    return pts.join(" ")
  }
  const DAI: [string, keyof Lan, string][] = [["CẤP 1", "c1", "var(--kt-d97706)"], ["CẤP 2", "c2", "var(--kt-d97706)"], ["TRIP", "tr", "var(--kt-dc2626)"]]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Tỉ số điện áp trên tần số theo thời gian, ngưỡng bảo vệ 24G và tín hiệu"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toX(e) }}
      onPointerMove={(e) => { if (keo.current) toX(e) }} onPointerUp={() => { keo.current = false }}>
      <rect x={L} y={T} width={W - L - R} height={Math.max(0, py(s.vLo) - T)} fill="var(--bd-vung-cat)" opacity={0.35} />
      <rect x={L} y={T} width={W - L - R} height={Math.max(0, py(s.vHi) - T)} fill="var(--bd-vung-cat)" opacity={0.8} />
      {vY.map((x) => <g key={x}>
        <line x1={L} y1={py(x)} x2={W - R} y2={py(x)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(x) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{x}</text>
      </g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T} x2={px(t)} y2={PB} stroke="var(--bd-luoi)" />
        <text x={px(t)} y={PB + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, buocT < 1 ? 1 : 0)}</text>
      </g>)}
      <line x1={L} y1={PB} x2={W - R} y2={PB} stroke="var(--kt-94a3b8)" />
      <line x1={L} y1={T} x2={L} y2={PB} stroke="var(--kt-94a3b8)" />
      <text x={W - R} y={PB + 28} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Thời gian (s)</text>
      <text transform={`translate(14 ${(T + PB) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">V/Hz (% UB/fđm)</text>
      {py(100) > T + 4 && py(100) < PB - 4 && <>
        <line x1={L} y1={py(100)} x2={W - R} y2={py(100)} stroke="var(--kt-cbd5e1)" strokeDasharray="4 4" />
        <text x={L + 8} y={py(100) - 5} fontSize={11} fill="var(--bd-chu-truc)">Định mức 100 %</text></>}
      <line x1={L} y1={py(s.vLo)} x2={W - R} y2={py(s.vLo)} stroke="var(--bd-duong)" strokeWidth={2.2} />
      <text x={W - R - 6} y={py(s.vLo) - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        {fmt(s.vLo, 0)} %: cấp 1 báo động sau {fmt(s.t1, 0)} s · cấp 2 bắt đầu đếm</text>
      <line x1={L} y1={py(s.vHi)} x2={W - R} y2={py(s.vHi)} stroke="var(--bd-duong)" strokeWidth={2.2} />
      <text x={W - R - 6} y={py(s.vHi) - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        Từ {fmt(s.vHi, 0)} %: cấp 2 cắt sau {fmt(s.tMin, 0)} s</text>
      <text x={L + 8} y={T + 16} fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)">Vùng tác động</text>

      {lan && lan.moc.filter((t) => t <= tCuoi).map((t, i) => <line key={i} x1={px(t)} y1={T} x2={px(t)} y2={LS + 2 * HL + 20} stroke="var(--kt-94a3b8)" strokeDasharray="3 3" />)}
      {fu && <path d={duong(fu, tCuoi)} fill="none" stroke="var(--kt-64748b)" strokeWidth={1.4} strokeDasharray="5 4" />}
      {fu && troi != null && tCuoi > 1 && <text x={px(Math.min(tCuoi, tMax * 0.97)) - 4} y={py(fu(Math.min(tCuoi, tMax * 0.97))) + 16} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">điện áp U (%)</text>}
      {fn && <path d={duong(fn, tCuoi)} fill="none" stroke="var(--kt-c2410c)" strokeWidth={2.5} opacity={xem ? 0.45 : 1} strokeDasharray={xem ? "5 4" : undefined} />}
      {fn && troi != null && (() => { const t = Math.min(troi, tMax); return <circle cx={px(t)} cy={py(fn(t))} r={6} fill="var(--bd-diem)" stroke="var(--bd-diem)" strokeWidth={2} /> })()}

      {DAI.map(([ten, k, mau], i) => <g key={k}>
        <text x={L - 6} y={LS + i * HL + 14} textAnchor="end" fontSize={10} fontWeight={600} fill={k === "tr" ? "var(--kt-b91c1c)" : "var(--kt-a16207)"}>{ten}</text>
        <line x1={L} y1={LS + i * HL + 20} x2={W - R} y2={LS + i * HL + 20} stroke="var(--bd-luoi)" />
        {lan && troi != null && <path d={bac(lan[k] as [number, number][], LS + i * HL)} fill="none" stroke={mau} strokeWidth={2} />}
        {k === "c1" && lan && troi != null && lan.al.map(([a, b], j) => (
          <rect key={j} x={px(Math.min(a, tMax))} y={LS + 1} width={Math.max(2, px(Math.min(b, tMax)) - px(Math.min(a, tMax)))} height={18} fill="var(--kt-fcd34d)" opacity={0.6} />))}
      </g>)}
      {lan && troi != null && lan.al.length > 0 && <text x={px(Math.min(lan.al[0][0], tMax)) + 4} y={LS + 13} fontSize={10} fontWeight={600} fill="var(--kt-92400e)">24G ALARM</text>}
    </svg>
  )
}

/* ---------- Đặc tuyến cấp 2: thời gian (thang log) theo V/Hz; nét đứt dóng điểm, đường đen gốc, đường đỏ đang dùng như hình của hãng ---------- */
function DacTuyen24({ s, xNay, acc }: { s: TriSo24; xNay: number | null; acc: number | null }) {
  const W = 640, L = 64, R = 14, T = 12, B = 190, H = B + 34, xLo = 100, xHi = 150, yLo = 0.1, yHi = 10000
  const px = (x: number) => L + ((Math.min(xHi, Math.max(xLo, x)) - xLo) / (xHi - xLo)) * (W - L - R)
  const py = (t: number) => T + ((Math.log10(yHi) - Math.log10(Math.min(yHi, Math.max(yLo, t)))) / (Math.log10(yHi) - Math.log10(yLo))) * (B - T)
  const d = diem24(s)
  const pts: string[] = []
  for (let x = s.vLo; x < s.vHi - 1e-6; x += 0.1) pts.push(`${pts.length ? "L" : "M"}${px(x).toFixed(1)} ${py(tCap2(s, x)!).toFixed(1)}`)
  pts.push(`L${px(s.vHi)} ${py(tCap2(s, s.vHi - 1e-6)!)} L${px(s.vHi)} ${py(s.tMin)} L${px(xHi)} ${py(s.tMin)}`)
  /* Đường đặc tuyến gốc qua 6 điểm (chưa cắt ở tMax), nét đen mảnh như hình của hãng */
  const goc: string[] = []
  for (let i = 0; i < 5; i++) for (let k = 0; k <= 20; k++) {
    const x = d[i][0] + ((d[i + 1][0] - d[i][0]) * k) / 20, t = d[i][1] + ((d[i + 1][1] - d[i][1]) * k) / 20
    goc.push(`${goc.length ? "L" : "M"}${px(x).toFixed(1)} ${py(t).toFixed(1)}`)
  }
  const tNay = xNay != null ? tCap2(s, xNay) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-lg border bg-card" role="img" aria-label="Đặc tuyến thời gian cấp 2 của 24G">
      {[0.1, 1, 10, 100, 1000, 10000].map((t) => <g key={t}>
        <line x1={L} y1={py(t)} x2={W - R} y2={py(t)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(t) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, t < 1 ? 1 : 0)}</text>
      </g>)}
      {[100, ...diem24(s).map(([x]) => x), 150].map((x) => <g key={x}>
        <line x1={px(x)} y1={T} x2={px(x)} y2={B} stroke="var(--bd-luoi)" />
        <text x={px(x)} y={B + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{x}</text>
      </g>)}
      <line x1={L} y1={B} x2={W - R} y2={B} stroke="var(--kt-94a3b8)" />
      <line x1={L} y1={T} x2={L} y2={B} stroke="var(--kt-94a3b8)" />
      <text x={W - R} y={B + 28} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">V/Hz (% UB/fđm)</text>
      <text transform={`translate(14 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">Thời gian cắt (s)</text>
      <line x1={L} y1={py(s.tMax)} x2={W - R} y2={py(s.tMax)} stroke="var(--kt-94a3b8)" strokeDasharray="4 4" />
      <text x={W - R - 4} y={py(s.tMax) - 5} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">tMax {fmt(s.tMax, 0)} s</text>
      <text x={W - R - 4} y={py(s.tMin) - 5} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">từ {fmt(s.vHi, 0)} %: {fmt(s.tMin, 0)} s</text>
      {d.map(([x, t], i) => <g key={i}>
        <line x1={L} y1={py(t)} x2={px(x)} y2={py(t)} stroke="var(--kt-64748b)" strokeWidth={0.8} strokeDasharray="5 4" />
        <line x1={px(x)} y1={py(t)} x2={px(x)} y2={B} stroke="var(--kt-64748b)" strokeWidth={0.8} strokeDasharray="5 4" />
      </g>)}
      <path d={goc.join(" ")} fill="none" stroke="var(--kt-0f172a)" strokeWidth={1.2} />
      <g fontSize={11} fill="var(--kt-475569)">
        <line x1={W - R - 150} y1={B - 34} x2={W - R - 128} y2={B - 34} stroke="var(--kt-0f172a)" strokeWidth={1.2} />
        <text x={W - R - 122} y={B - 30}>đặc tuyến theo điểm</text>
        <line x1={W - R - 150} y1={B - 18} x2={W - R - 128} y2={B - 18} stroke="var(--kt-dc2626)" strokeWidth={2.4} />
        <text x={W - R - 122} y={B - 14}>đường rơ le dùng</text>
      </g>
      <path d={pts.join(" ")} fill="none" stroke="var(--kt-dc2626)" strokeWidth={2.4} />
      {d.map(([x, t], i) => <g key={i}>
        <circle cx={px(x)} cy={py(t)} r={3} fill="var(--kt-fff)" stroke="var(--kt-0f172a)" strokeWidth={1.3} />
        <text x={px(x) + 5} y={py(t) - 5} fontSize={10} fill="var(--kt-334155)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{fmt(t, 0)}</text>
      </g>)}
      {xNay != null && <line x1={px(xNay)} y1={T} x2={px(xNay)} y2={B} stroke="var(--kt-c2410c)" strokeDasharray="3 3" />}
      {xNay != null && tNay != null && <>
        <circle cx={px(xNay)} cy={py(tNay)} r={6} fill="var(--bd-diem)" stroke="var(--bd-diem)" strokeWidth={2} />
        <text x={px(xNay) + (xNay > 135 ? -10 : 10)} y={py(tNay) + 18} textAnchor={xNay > 135 ? "end" : "start"} fontSize={12} fontWeight={600} fill="var(--kt-9a3412)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
          {fmt(xNay, 1)} %: {ghiTG(tNay)}{acc != null ? ` · đã đếm ${fmt(Math.min(100, acc * 100), 0)} %` : ""}</text></>}
      {xNay != null && tNay == null && <text x={px(xNay) + 6} y={B - 8} fontSize={12} fill="var(--bd-chu-truc)">{fmt(xNay, 1)} %: dưới {fmt(s.vLo, 0)} %, không đếm</text>}
    </svg>
  )
}

/* ---------- Trang 24G ---------- */
export function Trang24({ ts, s21, s24, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s24: TriSo24; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ quá kích từ")
  const uDm = uDm24(s24)
  const ref = useRef<M>({
    dv: "th", sc: null, xCuc: { "14": 130, "15": 145 }, avrTot: false, V: 69.86, F: 50, toc: 1,
    dangChay: false, t0: 0, troi: 0, kq: null, events: [], lampsOn: new Set(), ack: false, mo: new Set(),
    locLog: "all", khongTD: false, uSc: 100, tXoa: null, phucHoi: false,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dvU = (pct: number) => (m.dv === "so" ? fmt((s24.ub * pct) / 100 / 1000, 2) + " kV" : fmt((uDm * pct) / 100, 2) + " V")
  const dv: DV = { U: dvU, ten: m.dv === "so" ? "kV sơ cấp (dây)" : "V thứ cấp (pha)" }
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null
  const doiToc = (x: number) => { m.toc = x; DH.datTocDo(x); ve() }

  /* Chế độ Tất cả bảo vệ: 59 theo áp (đọc trị số trang 59), 81 tính trước theo tần số (trang 81) */
  const s59 = layS59(ts), s81 = layS81(ts)
  const khac = (kieu: "14" | "15", xc: number) => {
    if (!tatCa) return undefined
    const k81 = kieu === "15" ? ketQua81(s81, "L", (t) => tanSo15(t, xc), SC15.tg) : { tCat: null, nhom: null }
    return { s59: { pct: s59.pct, t: s59.t }, t81: k81.tCat != null ? { t: k81.tCat, ten: k81.nhom!.ten } : null }
  }
  const kq14 = useMemo(() => moPhong24(s24, "14", { xCuc: m.xCuc["14"], avrTot: m.avrTot, khac: khac("14", m.xCuc["14"]) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s24, m.xCuc["14"], m.avrTot, tatCa])
  const kq15 = useMemo(() => moPhong24(s24, "15", { xCuc: m.xCuc["15"], avrTot: true, khac: khac("15", m.xCuc["15"]) }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s24, m.xCuc["15"], tatCa])

  const moi = () => {
    dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.dangChay = false; m.kq = null
    m.troi = 0; m.khongTD = false; m.tXoa = null; m.phucHoi = false
  }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0
  const khongTD = (ds: string, ly: string, t: number) => { if (tatCa) ghi(ds, "KHÔNG TÁC ĐỘNG", "grey", ly, t) }

  /* Phát lại kết quả tính trước: mỗi sự kiện đúng lúc của nó, đồng hồ chạy theo tốc độ đang chọn */
  const phat = (kq: KQ24, cuoi: (() => void) | null, chayMai = false) => {
    m.kq = kq
    kq.ev.forEach((e) => henLuc(e.t, () => {
      ghi(e.src, e.ev, e.cls, e.det, e.t)
      e.den?.forEach((k) => m.lampsOn.add(k)); e.mo?.forEach((b) => m.mo.add(b))
    }))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = chayMai ? t : Math.min(t, kq.tHet)
      if (!chayMai && t >= kq.tHet) {
        cuoi?.(); if (m.sc) ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", Math.round(kq.tHet * 1000) + 1); dungPhat(); m.dangChay = false
      }
      ve()
    }, 40)
  }

  /* ⑭: MC 901 mở (chạy không tải), kích từ tăng, áp lên tới mức chọn, f = 50 Hz */
  const chon14 = () => {
    moi(); m.sc = "14"; m.mo = new Set(["901"]); m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_14}: MC 901 mở, tổ máy quay định mức (50 Hz), kích từ tăng, áp đầu cực lên tới ${fmt(m.xCuc["14"], 0)} %; AVR ${m.avrTot ? "đáp ứng tốt" : "không đáp ứng lệnh giảm kích từ"}` + (tatCa ? "" : " (chỉ xét 24G)"), 0)
    khongTD("87, 21, 40, 46, 32, 78, 64S, 27, 81", "Không có ngắn mạch, MC 901 mở, tần số giữ 50 Hz", 5)
    phat(kq14, () => { if (kq14.tCat == null) ghi("24G", "KHÔNG TÁC ĐỘNG", "grey", kq14.tAl != null ? "Đã báo động; AVR giảm kích từ, V/Hz về dưới ngưỡng nên cấp 2 không cắt" : "V/Hz chưa tới ngưỡng", Math.round(kq14.tHet * 1000)) })
  }
  /* ⑮: MC 271, 273, 901 đóng, tổ máy đang phát; áp lưới lên và tần số xuống cùng lúc */
  const chon15 = () => {
    moi(); m.sc = "15"; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_15}: điện áp lên và tần số xuống cùng lúc, ba đợt trong ${fmt(SC15.tg, 0)} s (đợt 1, 2 khoảng 120 %, đợt 3 ${fmt(m.xCuc["15"], 0)} %); tổ máy đang phát, MC 271, 273, 901 đều đóng` + (tatCa ? "" : " (chỉ xét 24G)"), 0)
    khongTD("87, 21, 40, 46, 32, 78, 64S, 27", "Không có ngắn mạch, không mất kích từ, không mất đồng bộ", 5)
    phat(kq15, () => {
      if (kq15.tCat == null) ghi("24G", "KHÔNG TÁC ĐỘNG", "grey", (kq15.tAl != null ? "Có báo động nhưng" : m.events.some((e) => e.ev === "KHỞI ĐỘNG") ? "Có khởi động nhưng" : "V/Hz chưa tới ngưỡng nên") +
        (kq15.tAl != null || m.events.some((e) => e.ev === "KHỞI ĐỘNG") ? " chưa đủ thời gian theo đặc tuyến; tổ máy vẫn phát, MC 901 vẫn đóng" : " không khởi động"), Math.round(kq15.tHet * 1000))
    })
  }

  /* Ngắn mạch ①–⑤: tần số giữ 50 Hz, áp đầu cực sụt (như trang 27), V/Hz giảm nên 24G không tác động */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; m.t0 = DH.bayGio(); m.dangChay = true; m.uSc = apSuCo27(f.id)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten}: tần số giữ 50 Hz, áp đầu cực tại TU901 còn khoảng ${fmt(m.uSc, 1)} %` + (tatCa ? "" : " (chỉ xét 24G, sự cố không được cắt)"), 0)
    let tHet = 2
    if (tatCa) {
      const z = Z_SC[f.id], k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
      const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
      let xoa: number | null = null
      if (v.v2) henLuc(6, () => ghi("21", "KHỞI ĐỘNG", "amber", "Trong vùng 21 (xem trang 21)", 6))
      if (cat87.length) {
        cat87.forEach(([n, j]) => henLuc(j.t, () => ghi(n, "CẮT", "red", "Bảo vệ chính cắt sự cố (xem trang 87)", j.t)))
        xoa = Math.min(...cat87.map(([, j]) => j.t))
        const mc = ["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])]
        mc.forEach((b) => { const tt = xoa! + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65); henLuc(tt, () => { m.mo.add(b); if (b === "FCB") m.tXoa = tt / 1000; ghi(TENMC[b], "MỞ", "green", "Máy cắt đã mở (do 87 cắt)", tt) }) })
        xoa += 80
      } else if (f.id === "5") {
        henLuc(T_XOA_DZ, () => ghi("BV đường dây", "CẮT", "red", "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)", T_XOA_DZ))
        henLuc(T_XOA_DZ + 65, () => {
          m.mo.add("271"); m.mo.add("273"); m.tXoa = (T_XOA_DZ + 65) / 1000; m.phucHoi = true
          ghi(TENMC["271"], "MỞ", "green", "Máy cắt đã mở", T_XOA_DZ + 65)
          ghi(TENMC["273"], "MỞ", "green", "Máy cắt đã mở; tổ máy tách khỏi lưới 220 kV, AVR đưa áp đầu cực về định mức", T_XOA_DZ + 65)
        })
        xoa = T_XOA_DZ + 65
      }
      if (v.v2 && xoa != null) henLuc(xoa + 5, () => ghi("21", "TRỞ VỀ", "green", "Sự cố đã được cắt trước khi hết thời gian trễ của 21", xoa! + 5))
      tHet = ((xoa ?? 0) + 1500) / 1000
    }
    henLuc(8, () => ghi("24G", "KHÔNG TÁC ĐỘNG", "grey", `Áp sụt còn ${fmt(m.uSc, 1)} %, tần số 50 Hz: V/Hz ${fmt(m.uSc, 1)} % < ${fmt(s24.vLo, 0)} %, 24G không khởi động`, 8))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = Math.min(t, tHet)
      if (t >= tHet) { ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", Math.round(tHet * 1000)); dungPhat(); m.dangChay = false }
      ve()
    }, 20)
  }
  const apNM = (t: number) => {
    if (t <= 0) return 100
    if (m.tXoa == null || t < m.tXoa) return m.uSc
    return m.phucHoi ? 100 - (100 - m.uSc) * Math.exp(-(t - m.tXoa) / 0.3) : m.uSc * Math.exp(-(t - m.tXoa) / 0.8)
  }

  /* Bơm thử kiểu hợp bộ: áp 3 pha và tần số không đổi; cắt thì hợp bộ tự ngừng bơm */
  const xBom = () => vhz(s24, m.V, m.F)
  const bom = () => {
    moi(); m.sc = null; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm 3 pha U = ${fmt(m.V, 2)} V (${fmt((m.V / uDm) * 100, 1)} % định mức), f = ${fmt(m.F, 2)} Hz: V/Hz = ${fmt(xBom(), 1)} %`, 0)
    const kq = moPhong24(s24, "bom", { V: m.V, F: m.F })
    if (kq.tCat == null && kq.ev.length === 0) {
      henLuc(1000, () => { m.khongTD = true; ghi("24G", "KHÔNG TÁC ĐỘNG", "grey", `V/Hz ${fmt(xBom(), 1)} % < ${fmt(s24.vLo, 0)} %: không khởi động; hợp bộ vẫn bơm đến khi bấm dừng`, 1000) })
      phat(kq, null, true)
    } else phat(kq, () => { m.dangChay = false })
  }
  const thoi = () => {
    const chuaCat = m.dangChay && m.kq?.tCat == null && m.events.some((e) => e.ev === "KHỞI ĐỘNG") && !m.events.some((e) => e.ev === "TRỞ VỀ" && e.t > Math.max(...m.events.filter((x) => x.ev === "KHỞI ĐỘNG").map((x) => x.t)))
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm áp và tần số", bayGio())
    if (chuaCat) ghi("24G", "TRỞ VỀ", "green", "Trở về trước khi đủ thời gian", bayGio())
  }
  const nhapSo = (t: string, k: "V" | "F") => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { if (k === "V") m.V = Math.max(0, Math.min(120, Math.round(x * 100) / 100)); else m.F = Math.max(40, Math.min(60, Math.round(x * 1000) / 1000)); m.sc = null }
    ve()
  }
  const vPct = (p: number) => Math.round(uDm * p) / 100
  const DIEM: { ten: string; F: number; V: number; g: string }[] = [
    { ten: `Cấp 1 · ${fmt(s24.a1, 0)} % · ${fmt(vPct(s24.a1), 2)} V`, F: 50, V: vPct(s24.a1), g: `Báo động sau ${fmt(s24.t1, 0)} s; cấp 2 cắt sau ${ghiTG(tCap2(s24, s24.a1)!)}` },
    { ten: `${fmt(s24.a1 - 1, 0)} % · ${fmt(vPct(s24.a1 - 1), 2)} V`, F: 50, V: vPct(s24.a1 - 1), g: "Dưới ngưỡng: không tác động" },
    { ten: `128 % · ${fmt(vPct(128), 2)} V`, F: 50, V: vPct(128), g: `Cấp 2 cắt sau ${ghiTG(tCap2(s24, 128)!)}` },
    { ten: "137 % · 87,00 V", F: 50, V: 87, g: `Cấp 2 cắt sau ${ghiTG(tCap2(s24, vhz(s24, 87, 50))!)} (biên bản cũ đo 340 s)` },
    { ten: `${fmt(s24.vHi, 0)} % · ${fmt(vPct(s24.vHi), 2)} V`, F: 50, V: vPct(s24.vHi), g: `Từ ${fmt(s24.vHi, 0)} %: cấp 2 cắt sau ${fmt(s24.tMin, 0)} s` },
    { ten: "141 % · 89,50 V", F: 50, V: 89.5, g: `Từ ${fmt(s24.vHi, 0)} %: cấp 2 cắt sau ${fmt(s24.tMin, 0)} s (biên bản đo 7,022 s)` },
    { ten: "Tần số thấp · 63,50 V · 45 Hz", F: 45, V: 63.5, g: "Áp định mức nhưng tần số 45 Hz: V/Hz 111,1 %, báo động và cấp 2 đếm" },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.F = d.F; m.V = d.V; m.sc = null; lamLai() }
  const lamLai = () => { moi(); m.sc = null; ve() }

  /* Hiển thị */
  const la14 = m.sc === "14", la15 = m.sc === "15"
  const kqVe = la14 ? kq14 : la15 ? kq15 : m.kq
  const xemTruoc = !m.dangChay && !m.sc && !m.events.length
  const xemKq = (la14 || la15) && !m.events.length ? (la14 ? kq14 : kq15) : null
  const tMax = fault ? 2.5 : kqVe && !(!m.sc && m.kq?.tCat == null && m.khongTD)
    ? (kqVe.tCat != null ? Math.max(5, kqVe.tCat * 1.12 + 1) : la15 ? SC15.tg + 2 : Math.max(5, kqVe.tHet))
    : !m.sc ? (tCap2(s24, xBom()) != null ? Math.max(6, tCap2(s24, xBom())! * 1.12 + 1) : Math.max(5, m.troi + 1)) : 10
  const yLo = fault ? 0 : 90, yHi = 150
  const fnKq = (k: KQ24) => (t: number) => mauLuc(k.mau, t)?.x ?? 100
  const fVe = fault ? apNM : kqVe ? fnKq(kqVe) : () => xBom()
  const fU = la15 && kqVe ? (t: number) => mauLuc(kqVe.mau, t)?.u ?? 100 : null
  const troi = m.sc || m.events.length ? m.troi : null
  const mNay = kqVe ? mauLuc(kqVe.mau, Math.min(troi ?? 0, kqVe.tHet)) : null
  const xNay = troi != null ? fVe(Math.min(troi, tMax)) : xBom()
  const uNay = fault ? apNM(troi ?? 0) : mNay ? mNay.u : (m.V / uDm) * 100
  const fNay = fault ? 50 : mNay ? mNay.f : m.F
  const coDen = m.lampsOn.size > 0
  const cat = m.events.some((e) => e.src === "24G cấp 2" && e.ev === "CẮT")
  const daBao = m.lampsOn.has("AL")
  const lan: Lan = (() => {
    const c1: [number, number][] = [], al: [number, number][] = [], c2: [number, number][] = [], tr: [number, number][] = [], moc: number[] = []
    let a1: number | null = null, aa: number | null = null, a2: number | null = null, b: number | null = null
    for (const e of [...m.events].sort((x, y) => x.t - y.t)) {
      const t = e.t / 1000
      if (e.src === "24G cấp 1") {
        if (e.ev === "KHỞI ĐỘNG") { a1 = t; moc.push(t) } else if (e.ev === "BÁO ALARM") { aa = t; moc.push(t) }
        else if (e.ev === "TRỞ VỀ") { if (a1 != null) c1.push([a1, t]); if (aa != null) al.push([aa, t]); a1 = aa = null }
      } else if (e.src === "24G cấp 2") {
        if (e.ev === "KHỞI ĐỘNG") a2 = t; else if (e.ev === "CẮT") { b = t; moc.push(t) }
        else if (e.ev === "TRỞ VỀ") { if (a2 != null) c2.push([a2, t]); if (b != null) tr.push([b, t]); a2 = b = null }
      } else if (e.src === "24G" && e.ev === "TRỞ VỀ") {
        if (a1 != null) c1.push([a1, t]); if (aa != null) al.push([aa, t]); if (a2 != null) c2.push([a2, t]); if (b != null) tr.push([b, t]); a1 = aa = a2 = b = null
      }
    }
    if (a1 != null) c1.push([a1, m.troi]); if (aa != null) al.push([aa, m.troi]); if (a2 != null) c2.push([a2, m.troi]); if (b != null) tr.push([b, m.troi])
    return { c1, al, c2, tr, moc }
  })()
  /* Thanh tiến độ: cấp 1 đếm 5 s, cấp 2 phần trăm thời gian đã đếm theo đặc tuyến */
  const st1 = (() => { const ds = lan.c1, cuoi = ds[ds.length - 1]; return cuoi && Math.abs(cuoi[1] - m.troi) < 1e-9 ? cuoi[0] : null })()
  const dem1 = daBao ? s24.t1 : st1 != null && m.dangChay ? Math.min(s24.t1, m.troi - st1) : null
  const acc = cat ? 1 : mNay && mNay.a > 0 ? mNay.a : null
  const tomTat = (k: KQ24) => k.tCat != null
    ? (k.boiAi === "24G" ? `24G cắt ~${ghiTG(k.tCat)}` : `${k.boiAi} cắt trước ~${ghiTG(k.tCat)}`)
    : k.tAl != null ? "chỉ báo động" : "24G không tác động"
  const mauNhan = (k: KQ24) => k.tCat != null ? "bg-red-100 text-red-800" : k.tAl != null ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-800"

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "24" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị áp:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "kV sơ cấp"], ["th", "V thứ cấp"]] as const).map(([k, t]) => (
                <button key={k} type="button" onClick={() => { m.dv = k; ve() }}
                  className={cn("rounded-full px-2.5 text-[12.5px] leading-none transition-colors", m.dv === k ? "bg-card font-semibold text-blue-800 shadow-sm ring-1 ring-blue-200" : "text-muted-foreground hover:text-foreground")}>{t}</button>
              ))}
            </div>
          </div>
          <Button size="sm" variant="outline" className="h-7 shrink-0" onClick={lamLai} title="Đưa sơ đồ, máy cắt, đồ thị và nhật ký về ban đầu"><RotateCcw className="size-4" />Làm lại</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={null} dv={dvA} suCo={la14 || la15 ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="24G"
              diem11={{ on: la15, bam: () => chon15(), so: "15", ten: "Điện áp và tần số lưới dao động (không ngắn mạch, các máy cắt đều đóng)" }}
              diem14={{ on: la14, bam: () => chon14() }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="24G" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="text-[12px] text-muted-foreground">24G không tác động</span>
                </button>
              ))}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la14 && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon14()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq14.tCat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>14</span>
                  <span className="min-w-0 flex-1">{SU_CO_14} (MC 901 mở)</span>
                  <span className={cn("nhan-kq rounded px-1.5 py-0.5 text-[12px] font-semibold", mauNhan(kq14))}>{tomTat(kq14)}</span>
                </button>
                <label className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">Áp lên tới</span>
                  <input type="range" min={105} max={150} step={1} value={m.xCuc["14"]} disabled={m.dangChay} className="min-w-0 flex-1 accent-primary"
                    onChange={(e) => { m.xCuc["14"] = Number(e.target.value); if (la14) lamLai(); ve() }} />
                  <span className="w-20 shrink-0 text-right font-mono tabular-nums">{fmt(m.xCuc["14"], 0)} %</span>
                </label>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">Lệnh giảm kích từ</span>
                  <div className="inline-flex overflow-hidden rounded-lg border">
                    {([[true, "AVR đáp ứng tốt"], [false, "AVR không đáp ứng"]] as const).map(([k, t]) => (
                      <button key={t} type="button" disabled={m.dangChay} onClick={() => { m.avrTot = k; if (la14) lamLai(); ve() }}
                        className={cn("px-2.5 py-1 text-[12px] not-first:border-l disabled:opacity-60", m.avrTot === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                </div>
                <p className="text-[12px] text-muted-foreground">
                  Với mức đang chọn: {kq14.tAl != null ? `báo động ~${ghiTG(kq14.tAl)}; ` : ""}{kq14.tCat != null ? (kq14.boiAi === "24G" ? `cấp 2 cắt ~${ghiTG(kq14.tCat)} (FCB mở, tổ máy không dừng).` : `${kq14.boiAi} cắt trước ~${ghiTG(kq14.tCat)}.`) : kq14.tAl != null ? "AVR giảm kích từ, V/Hz về dưới ngưỡng, cấp 2 không cắt." : "chưa tới ngưỡng, không tác động."}
                  {kq14.tCat != null && kq14.tCat > 60 ? " Thời gian dài: chọn tốc độ ×10 hoặc ×60." : ""}</p>
              </div>
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la15 && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon15()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq15.tCat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>15</span>
                  <span className="min-w-0 flex-1">{SU_CO_15} (không ngắn mạch, máy cắt đều đóng)</span>
                  <span className={cn("nhan-kq rounded px-1.5 py-0.5 text-[12px] font-semibold", mauNhan(kq15))}>{tomTat(kq15)}</span>
                </button>
                <label className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">V/Hz đợt 3</span>
                  <input type="range" min={120} max={155} step={1} value={m.xCuc["15"]} disabled={m.dangChay} className="min-w-0 flex-1 accent-primary"
                    onChange={(e) => { m.xCuc["15"] = Number(e.target.value); if (la15) lamLai(); ve() }} />
                  <span className="w-20 shrink-0 text-right font-mono tabular-nums">{fmt(m.xCuc["15"], 0)} %</span>
                </label>
                <p className="text-[12px] text-muted-foreground">
                  Đợt 1 và 2 lên khoảng 120 %: báo động rồi trở về. Đợt 3 lên {fmt(m.xCuc["15"], 0)} % (áp ~{fmt(100 + SC15.kU * (m.xCuc["15"] - 100), 0)} %, tần số ~{fmt(tanSo15(39, m.xCuc["15"]), 1)} Hz):{" "}
                  {kq15.tCat != null ? (kq15.boiAi === "24G" ? `vượt ${fmt(s24.vHi, 0)} %, cấp 2 cắt ~${ghiTG(kq15.tCat)}.` : `${kq15.boiAi} cắt trước ~${ghiTG(kq15.tCat)}.`) : `dưới ${fmt(s24.vHi, 0)} %, chỉ báo động, không cắt.`}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="flex items-center justify-between gap-2 overflow-x-auto overflow-y-hidden border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
              <div className="mb-1 inline-flex shrink-0 items-center gap-2">
                <span className="text-[12px] text-muted-foreground">Tốc độ</span>
                <div className="inline-flex overflow-hidden rounded-lg border">
                  {([[1, "Thời gian thật"], [10, "×10"], [60, "×60"]] as const).map(([k, t]) => (
                    <button key={k} type="button" onClick={() => doiToc(k)}
                      className={cn("px-2.5 py-1 text-[13px] not-first:border-l", m.toc === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                  ))}
                </div>
              </div>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2 text-[14px]">
                {(() => {
                  const [nhan, mau] = cat ? ["Đã cắt", "bg-red-600 text-white"] : daBao ? ["Báo động", "bg-amber-400 text-amber-950"]
                    : xNay >= s24.vLo ? ["Vượt ngưỡng", "bg-amber-200 text-amber-950"] : ["Bình thường", "bg-green-100 text-green-800"]
                  return <Badge className={cn("text-[13px]", mau)}>{nhan}</Badge>
                })()}
                <span className="tabular-nums">V/Hz <span className="font-mono">{fmt(xNay, 1)} %</span> · U <span className="font-mono">{fmt(uNay, 1)} %</span> · f <span className="font-mono">{fmt(fNay, 2)} Hz</span>
                  {troi != null && <> · <span className="font-mono">{fmt(m.troi, m.troi >= 100 ? 0 : 2)} s</span></>}
                  {m.toc > 1 && <span className="ml-1 text-[12px] text-blue-700">(chạy ×{m.toc})</span>}</span>
              </div>
              <DoThi24 s={s24} yLo={yLo} yHi={yHi} tMax={tMax} fn={xemKq ? fnKq(xemKq) : fVe} fu={fU} troi={troi} xem={xemTruoc || !!xemKq} lan={troi != null ? lan : null}
                onKeo={(x) => { if (m.dangChay || m.sc) return; m.V = Math.round(((x / 100) * uDm * (m.F / F_DM)) * 100) / 100; lamLai() }} />
              <DacTuyen24 s={s24} xNay={xNay} acc={acc} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, áp 3 pha phía thứ cấp và tần số)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm mẫu:</span>
                  {DIEM.map((d) => (
                    <button key={d.ten} type="button" disabled={m.dangChay} onClick={() => chonDiem(d)} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten}</button>
                  ))}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 text-[14px]">
                  <label className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Tần số bơm</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"F" + m.F} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.F, 2)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhapSo(e.target.value, "F")} onKeyDown={(e) => { if (e.key === "Enter") nhapSo((e.target as HTMLInputElement).value, "F") }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">Hz</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <label className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Áp pha bơm (3 pha)</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"V" + m.V} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.V, 2)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhapSo(e.target.value, "V")} onKeyDown={(e) => { if (e.key === "Enter") nhapSo((e.target as HTMLInputElement).value, "V") }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">V</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" className="h-9" onClick={thoi}>Dừng</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">{fmt(m.V, 2)} V ({fmt((m.V * TU24 * Math.sqrt(3)) / 1000, 2)} kV sơ cấp), {fmt(m.F, 2)} Hz: V/Hz = <span className="font-mono">{fmt(xBom(), 1)} %</span>
                  {tCap2(s24, xBom()) != null ? ` · báo động sau ${fmt(s24.t1, 0)} s, cấp 2 cắt sau ${ghiTG(tCap2(s24, xBom())!)}` : " · dưới ngưỡng, không tác động"}</p>
                {dem1 != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-28 shrink-0">24G cấp 1</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", daBao ? "bg-amber-500" : "bg-amber-300")} style={{ width: `${(dem1 / s24.t1) * 100}%` }} />
                    </div>
                    <span className="w-32 shrink-0 text-right font-mono tabular-nums">{daBao ? "BÁO ĐỘNG" : `${fmt(dem1, 1)} / ${fmt(s24.t1, 0)} s`}</span>
                  </div>
                )}
                {acc != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-28 shrink-0">24G cấp 2</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", cat ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, acc * 100)}%` }} />
                    </div>
                    <span className="w-32 shrink-0 text-right font-mono tabular-nums">{cat ? "ĐÃ CẮT" : `đã đếm ${fmt(acc * 100, 0)} %`}</span>
                  </div>
                )}
              </section>
              {la14 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">14. {SU_CO_14}.</b> MC 901 mở, tổ máy quay định mức nên tần số 50 Hz; kích từ tăng làm áp đầu cực lên tới {fmt(m.xCuc["14"], 0)} %. Vì tần số không đổi nên V/Hz bằng áp (%).
                Từ {fmt(s24.a1, 0)} %: cấp 1 đếm {fmt(s24.t1, 0)} s rồi báo động "24G ALARM" và ra lệnh giảm dòng kích từ; cùng lúc cấp 2 bắt đầu đếm theo đặc tuyến (mức càng cao cắt càng nhanh).
                AVR đáp ứng tốt thì áp về khoảng {fmt(SC14.ve, 0)} %, cấp 2 trở về; AVR không đáp ứng thì áp giữ nguyên, cấp 2 cắt MC FCB (MC 901 đã mở), tổ máy về không tải, không kích từ, không dừng máy.</p>}
              {la15 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">15. {SU_CO_15}.</b> Không có ngắn mạch, MC 271, 273 và 901 đều đóng, tổ máy đang phát. Điện áp lưới lên và tần số lưới xuống cùng lúc nên tỉ số V/Hz tăng nhanh hơn áp (nét đứt xám là áp U %).
                Đợt 1 và đợt 2: V/Hz lên khoảng 120 % và giữ quá {fmt(s24.t1, 0)} s nên cấp 1 báo "24G ALARM"; dao động nhanh nên AVR không kịp giảm áp, đợt dao động tự tắt nên V/Hz về dưới {fmt(s24.vLo, 0)} %: bảo vệ trở về, cấp 2 xóa bộ đếm (ở 120 % phải chờ {fmt(s24.tMax, 0)} s mới cắt).
                Đợt 3: V/Hz vượt {fmt(s24.vHi, 0)} % thì cấp 2 cắt sau {fmt(s24.tMin, 0)} s: MC 901 và FCB mở, tổ máy về không tải, không kích từ. Dạng dao động là minh họa.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Trong lúc ngắn mạch, tần số gần như không đổi còn áp đầu cực sụt (còn khoảng {fmt(apSuCo27(fault.id), 1)} %), nên V/Hz giảm và 24G không khởi động. Sự cố do 87, 21 hoặc bảo vệ đường dây xử lý.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS24.map((L) => {
                  const on = m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; m.lampsOn.delete("COI"); ghi("Người học", "XÁC NHẬN", "grey", "Tắt còi, đèn chuyển sáng cố định") }}>Xác nhận</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.dangChay} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu") }}>Giải trừ đèn</Button>
                <Button size="sm" disabled={!m.mo.size || coDen || m.dangChay} onClick={() => {
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set()
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Lệnh cắt của 24G dạng xung, chỉ phát một lần. Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Cấp</TableHead><TableHead>Ngưỡng</TableHead><TableHead>Thời gian</TableHead><TableHead>Tác động</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Cấp 1 (độc lập)</TableCell><TableCell className="font-mono">{fmt(s24.a1, 0)} % · {fmt(vPct(s24.a1), 2)} V</TableCell><TableCell className="font-mono">{fmt(s24.t1, 0)} s</TableCell><TableCell>24G ALARM, giảm dòng kích từ</TableCell></TableRow>
                  <TableRow><TableCell>Cấp 2 (đặc tuyến tự lập)</TableCell><TableCell className="font-mono">từ {fmt(s24.vLo, 0)} %</TableCell><TableCell className="font-mono">theo bảng dưới · tối đa {fmt(s24.tMax, 0)} s</TableCell><TableCell>Cắt MC 901, FCB (không dừng máy)</TableCell></TableRow>
                  <TableRow><TableCell>Cấp 2 từ {fmt(s24.vHi, 0)} %</TableCell><TableCell className="font-mono">từ {fmt(s24.vHi, 0)} % · {fmt(vPct(s24.vHi), 2)} V</TableCell><TableCell className="font-mono">{fmt(s24.tMin, 0)} s (phiếu ghi tMin 0,5 s)</TableCell><TableCell>Cắt MC 901, FCB</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>V/Hz (%)</TableHead>{diem24(s24).map(([x]) => <TableHead key={x} className="text-right">{fmt(x, 0)}</TableHead>)}</TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Điểm đặc tuyến (s)</TableCell>{diem24(s24).map(([x, t]) => <TableCell key={x} className="text-right font-mono">{fmt(t, 0)}</TableCell>)}</TableRow>
                  <TableRow><TableCell>Thời gian cắt thực (s)</TableCell>{diem24(s24).map(([x]) => <TableCell key={x} className="text-right font-mono">{fmt(tCap2(s24, x)!, x >= s24.vHi ? 1 : 0)}</TableCell>)}</TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                V/Hz = (U / UB) / (f / 50 Hz). Áp lấy ở TU901 (TU9H1) 15750/√3 / 110/√3, phía máy phát của MC 901; 100 % = {fmt(uDm, 2)} V pha thứ cấp ở 50 Hz.
                Cấp 2 đếm cộng dồn theo đặc tuyến (mỗi lúc cộng thêm một phần theo mức V/Hz lúc đó), giữa các điểm nối thẳng; thời gian không quá tMax {fmt(s24.tMax, 0)} s; tụt dưới {fmt(s24.vLo, 0)} % thì xóa bộ đếm ngay (phiếu không ghi thời gian nguội).
                Phiếu cũ (tham khảo): báo động 108 % / 5 s, tMax 1800 s, từ 140 % cắt 7 s; biên bản thử theo phiếu cũ: cấp 1 69,2 V 5,031 s; cấp 2 87 V 340 s, 89,5 V 7,022 s.
                Nguồn: {s24.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
              </p>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center gap-2 border-b py-3">
          <CardTitle className="t-the">Nhật ký sự kiện</CardTitle>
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
                const ds = [...m.events].sort((a, b) => a.t - b.t).filter((e) => m.locLog === "all" || nhomEv(e) === m.locLog)
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Bấm một điểm sự cố hoặc bơm thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i} className={hangSuKien(e.ev)}>
                    <TableCell className="text-center font-mono tabular-nums"><span className="inline-block w-20 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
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
