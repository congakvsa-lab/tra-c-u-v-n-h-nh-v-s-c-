// Mô phỏng nguyên lý → Rơ le bảo vệ → 81 · Tần số (81H quá tần số, 81L kém tần số) (GĐ23). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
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
import { DD81, F_DM, LAMPS81, SC12, TU81, hz, ketQua81, nhomCua, tanSo12, tanSo13, tinh81, tocDo12, vao81, type Loai81, type Nhom81, type TriSo81 } from "./roLe81"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
type DV = { U: (pct: number) => string; ten: string }
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DV) => string) }
type M = {
  dv: "so" | "th"; loai: Loai81; sc: string | null; fCuc: Record<Loai81, number>; V: number; F: number; toc: number
  dangChay: boolean; t0: number; troi: number; cat: number | null; tFcb: number | null; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>
  locLog: string; vao: (number | null)[]; khoa: boolean; baoKhoa: boolean; khongTD: boolean; fMax: number; fMin: number
  uSc: number; tXoa: number | null; phucHoi: boolean
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const SU_CO_12 = "Mất tải do sự cố thanh cái trạm 500 kV Đắk Nông"
const SU_CO_13 = "Tần số lưới dao động"
const TEN_LOAI: Record<Loai81, string> = { H: "81H · Quá tần số", L: "81L · Kém tần số" }

/* ---------- Đồ thị tần số theo thời gian + dải START từng nhóm cấp và dải TRIP ---------- */
type Lan = { st: [number, number][][]; tr: [number, number][]; tOn: number[]; capCat: number | null }
function DoThi81({ l, ns, fLo, fHi, tMax, fn, troi, xem, lan, tachLuoi, onKeo }: {
  l: Loai81; ns: Nhom81[]; fLo: number; fHi: number; tMax: number; fn: ((t: number) => number) | null
  troi: number | null; xem: boolean; lan: Lan | null; tachLuoi?: boolean; onKeo: (f: number) => void
}) {
  const W = 640, L = 64, R = 14, T = 14, PB = 270
  const LS = PB + 34, HL = 30, LT = LS + ns.length * HL + 6, H = LT + 34
  const px = (t: number) => L + (t / tMax) * (W - L - R)
  const py = (f: number) => T + ((fHi - Math.min(fHi, Math.max(fLo, f))) / (fHi - fLo)) * (PB - T)
  const keo = useRef(false)
  const toF = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(); const y = ((e.clientY - b.top) / b.height) * H
    if (y <= PB) onKeo(fHi - ((y - T) / (PB - T)) * (fHi - fLo))
  }
  const buocF = fHi - fLo > 12 ? 5 : fHi - fLo > 4 ? 1 : 0.5
  const vF: number[] = []; for (let f = Math.ceil(fLo / buocF) * buocF; f <= fHi + 1e-9; f += buocF) vF.push(Math.round(f * 100) / 100)
  const buocT = tMax > 40 ? 10 : tMax > 15 ? 5 : tMax > 6 ? 1 : 0.5
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const tCuoi = troi == null ? tMax : Math.min(troi, tMax)
  const duong = (f: (t: number) => number, den: number) => {
    const n = 600, ds: string[] = []
    for (let i = 0; i <= n; i++) { const t = (den * i) / n; ds.push(`${i ? "L" : "M"}${px(t).toFixed(1)} ${py(f(t)).toFixed(1)}`) }
    return ds.join(" ")
  }
  const bac = (ds: [number, number][], y: number) => {
    const lo = y + 20, hi = y, pts = [`M${px(0)} ${lo}`]
    ds.forEach(([a, b]) => { const xa = px(Math.min(a, tMax)), xb = px(Math.min(b, tMax)); pts.push(`L${xa} ${lo} L${xa} ${hi} L${xb} ${hi} L${xb} ${lo}`) })
    pts.push(`L${px(tCuoi)} ${lo}`)
    return pts.join(" ")
  }
  const moc = lan ? [...lan.tOn, ...lan.tr.map(([a]) => a)] : []
  /* 81H: một vùng phía trên ngưỡng thấp nhất; 81L: mỗi cấp một vùng phía dưới ngưỡng, đậm dần */
  const vung = l === "H"
    ? [{ y0: T, y1: py(Math.min(...ns.map((g) => g.f))), o: 1 }]
    : [...ns].sort((a, b) => b.f - a.f).map((g, i) => ({ y0: py(g.f), y1: PB, o: 0.45 + i * 0.3 }))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-white" role="img" aria-label={`Tần số theo thời gian, ngưỡng bảo vệ 81${l} và tín hiệu START, TRIP`}
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toF(e) }}
      onPointerMove={(e) => { if (keo.current) toF(e) }} onPointerUp={() => { keo.current = false }}>
      {vung.map((v, i) => <rect key={i} x={L} y={v.y0} width={W - L - R} height={Math.max(0, v.y1 - v.y0)} fill="#FEE2E2" opacity={l === "H" ? 0.6 : v.o * 0.6} />)}
      {vF.map((f) => <g key={f}>
        <line x1={L} y1={py(f)} x2={W - R} y2={py(f)} stroke="#F1F5F9" />
        <text x={L - 6} y={py(f) + 4} textAnchor="end" fontSize={11} fill="#94A3B8">{fmt(f, buocF < 1 ? 1 : 0)}</text>
      </g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T} x2={px(t)} y2={PB} stroke="#F1F5F9" />
        <text x={px(t)} y={PB + 14} textAnchor="middle" fontSize={11} fill="#94A3B8">{fmt(t, buocT < 1 ? 1 : 0)}</text>
      </g>)}
      <line x1={L} y1={PB} x2={W - R} y2={PB} stroke="#94A3B8" />
      <line x1={L} y1={T} x2={L} y2={PB} stroke="#94A3B8" />
      <text x={W - R} y={PB + 28} textAnchor="end" fontSize={12} fill="#475569">Thời gian (s)</text>
      <text transform={`translate(14 ${(T + PB) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="#475569">Tần số (Hz)</text>
      {fHi - fLo < 12 && py(F_DM) > T + 4 && py(F_DM) < PB - 4 && <>
        <line x1={L} y1={py(F_DM)} x2={W - R} y2={py(F_DM)} stroke="#CBD5E1" strokeDasharray="4 4" />
        <text x={L + 8} y={py(F_DM) - 5} fontSize={11} fill="#64748B">Định mức 50 Hz</text></>}

      {tachLuoi && <>
        <line x1={L} y1={py(F_DM)} x2={W - R} y2={py(F_DM)} stroke="#94A3B8" strokeWidth={1.8} strokeDasharray="6 4" />
        <text x={W - R - 6} y={py(F_DM) + 15} textAnchor="end" fontSize={11} fill="#64748B" stroke="#fff" strokeWidth={3} paintOrder="stroke">Tần số lưới 500 kV vẫn 50 Hz</text>
        <text x={W - R - 6} y={py(58)} textAnchor="end" fontSize={12} fontWeight={600} fill="#C2410C" stroke="#fff" strokeWidth={3} paintOrder="stroke">Tần số máy phát H1 (tổ máy mất tải, tách khỏi lưới)</text>
      </>}
      {/* Ngưỡng từng nhóm cấp */}
      {ns.map((g, i) => {
        const y = py(g.f), duoi = l === "L"
        return <g key={i}>
          <line x1={L} y1={y} x2={W - R} y2={y} stroke="#1D4ED8" strokeWidth={2.2} />
          <text x={W - R - 6} y={duoi ? y + 15 : y - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="#1D4ED8" stroke="#fff" strokeWidth={3} paintOrder="stroke">
            {g.ten}: {hz(g.f, 1)} · {fmt(g.t, g.t < 1 ? 1 : 0)} s</text>
        </g>
      })}
      <text x={L + 8} y={l === "H" ? T + 16 : PB - 8} fontSize={12} fontWeight={600} fill="#B91C1C">Vùng tác động</text>

      {moc.filter((t) => t <= tCuoi).map((t, i) => <line key={i} x1={px(t)} y1={T} x2={px(t)} y2={LT + 20} stroke="#94A3B8" strokeDasharray="3 3" />)}
      {fn && <path d={duong(fn, tCuoi)} fill="none" stroke="#C2410C" strokeWidth={2.5} opacity={xem ? 0.45 : 1} strokeDasharray={xem ? "5 4" : undefined} />}
      {fn && troi != null && (() => { const t = Math.min(troi, tMax); return <circle cx={px(t)} cy={py(fn(t))} r={6} fill="#F59E0B" stroke="#A16207" strokeWidth={2} /> })()}

      {ns.map((g, i) => <g key={i}>
        <text x={L - 6} y={LS + i * HL + 14} textAnchor="end" fontSize={10} fontWeight={600} fill="#A16207">{ns.length > 1 ? `START ${g.cap.join(",")}` : "START"}</text>
        <line x1={L} y1={LS + i * HL + 20} x2={W - R} y2={LS + i * HL + 20} stroke="#E2E8F0" />
        {lan && troi != null && <path d={bac(lan.st[i] ?? [], LS + i * HL)} fill="none" stroke="#D97706" strokeWidth={2} />}
      </g>)}
      <text x={L - 6} y={LT + 14} textAnchor="end" fontSize={11} fontWeight={600} fill="#B91C1C">TRIP</text>
      <line x1={L} y1={LT + 20} x2={W - R} y2={LT + 20} stroke="#E2E8F0" />
      {lan && troi != null && <>
        <path d={bac(lan.tr, LT)} fill="none" stroke="#DC2626" strokeWidth={2} />
        {lan.capCat != null && lan.tr.map(([a], i) => {
          const g = ns[lan.capCat!], b0 = [...(lan.st[lan.capCat!] ?? [])].reverse().find(([x]) => x <= a + 1e-6)?.[0]
          if (b0 == null || !g) return null
          const y = LT - 6
          return <g key={i}>
            <line x1={px(b0) + 2} y1={y} x2={px(a) - 2} y2={y} stroke="#475569" strokeDasharray="2 2" markerEnd="url(#mt81)" markerStart="url(#md81)" />
            <text x={px(a) + 8} y={y + 4} fontSize={11} fill="#334155" stroke="#fff" strokeWidth={3} paintOrder="stroke">t = {fmt(g.t, g.t < 1 ? 1 : 0)} s</text>
          </g>
        })}
      </>}
      <defs>
        <marker id="mt81" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#475569" /></marker>
        <marker id="md81" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M8 0 L0 4 L8 8 Z" fill="#475569" /></marker>
      </defs>
    </svg>
  )
}

/* ---------- Trang 81 ---------- */
export function Trang81({ ts, s21, s81, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s81: TriSo81; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  const c = tinh81(s81)
  const ref = useRef<M>({
    dv: "th", loai: "H", sc: null, fCuc: { H: 51.5, L: 47 }, V: 63.5, F: 51.2, toc: 1,
    dangChay: false, t0: 0, troi: 0, cat: null, tFcb: null, events: [], lampsOn: new Set(), ack: false, mo: new Set(),
    locLog: "all", vao: [null, null, null], khoa: false, baoKhoa: false, khongTD: false, fMax: 0, fMin: 99, uSc: 100, tXoa: null, phucHoi: false,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const henCat = useRef<(number | null)[]>([null, null, null])
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dvU = (pct: number) => (m.dv === "so" ? fmt((s81.ub * pct) / 100 / 1000, 2) + " kV" : fmt((c.uDm * pct) / 100, 2) + " V")
  const dv: DV = { U: dvU, ten: m.dv === "so" ? "kV sơ cấp (dây)" : "V thứ cấp (pha)" }
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const ns = nhomCua(s81, m.loai)
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null
  const doiToc = (x: number) => { m.toc = x; DH.datTocDo(x); ve() }

  const moi = () => {
    dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = null; m.dangChay = false; m.vao = [null, null, null]
    henCat.current = [null, null, null]; m.tFcb = null; m.troi = 0; m.khoa = false; m.baoKhoa = false; m.khongTD = false; m.fMax = 0; m.fMin = 99
    m.tXoa = null; m.phucHoi = false
  }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0
  const tenL = `81${m.loai}`
  /* Các nhóm cấp đọc lại lúc chạy (chọn ⑫ thì trang chuyển sang 81H ngay trong lần bấm) */
  const nsNay = () => nhomCua(s81, m.loai)
  const tenNay = () => `81${m.loai}`

  /* 81 cắt: MC 901, FCB và dừng tổ máy (người dùng xác nhận 25/12/2026) */
  const cat81 = (j: number) => {
    const ns = nsNay(), tenL = tenNay()
    m.cat = j
    ghi(ns[j].ten, "CẮT", "red", `Hết thời gian trễ ${fmt(ns[j].t, ns[j].t < 1 ? 1 : 0)} s, phát lệnh cắt MC 901, FCB và dừng tổ máy`, bayGio())
    ;[m.loai + "A", m.loai + "B", "ET", "GCB", "FCB", "COI"].forEach((k) => m.lampsOn.add(k))
    if (!m.mo.has("901")) henLuc(60, () => { m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở", bayGio()) })
    henLuc(80, () => {
      m.mo.add("FCB"); m.tFcb = bayGio() / 1000
      ghi(TENMC.FCB, "MỞ", "green", "MC FCB đã mở: mất kích từ, điện áp máy phát giảm dần", bayGio())
      ghi("Tổ máy", "SHUT DOWN", "red", "Lệnh dừng tổ máy (ELECTRIC TRIP): đóng cánh hướng, tổ máy dừng", bayGio())
      if (!m.sc) {
        henLuc(5, () => {
          ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm áp và dòng", bayGio())
          ghi(tenL, "TRỞ VỀ", "green", "Hết bơm: START và TRIP trở về", bayGio()); m.vao = [null, null, null]
        })
        m.dangChay = false; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null }
      }
    })
  }
  const huyHen = (j: number) => { if (henCat.current[j] != null) { DH.huy(henCat.current[j]!); henCat.current[j] = null } }
  /* Theo dõi tần số và áp thứ tự thuận U1. U1 dưới mức khóa: bị khóa (đang khởi động thì trở về).
     Mỗi nhóm cấp: vào vùng thì khởi động, ra vùng thì trở về ngay, giữ đủ thời gian trễ thì cắt. */
  const xet = (f: number, u: number) => {
    const t = bayGio(), ns = nsNay(), tenL = tenNay()
    if (u < s81.khoa) {
      if (!m.khoa) {
        m.khoa = true
        const dang = m.vao.some((v) => v != null)
        if (dang) { m.vao.forEach((_, j) => huyHen(j)); m.vao = [null, null, null] }
        if (dang || !m.baoKhoa) ghi(tenL, "BỊ KHÓA", "grey", (d) => `U1 ${d.U(u)} (${fmt(u, 1)} %) dưới mức khóa ${d.U(s81.khoa)} (${fmt(s81.khoa, 0)} % UB): ` +
          (dang ? (m.cat != null ? "START và TRIP trở về" : "START trở về") : `${tenL} không khởi động`), t)
        m.baoKhoa = true
      }
      return
    }
    m.khoa = false
    ns.forEach((g, j) => {
      const vao = vao81(m.loai, f, g.f)
      if (vao && m.vao[j] == null) {
        if (m.cat != null) return
        m.vao[j] = t
        ghi(g.ten, "KHỞI ĐỘNG", "amber", `START: f = ${hz(Math.floor(f * 100) / 100, 2)} ${m.loai === "H" ? "≥" : "<"} ngưỡng ${hz(g.f, 1)}; bắt đầu đếm ${fmt(g.t, g.t < 1 ? 1 : 0)} s`, t)
        henCat.current[j] = henLuc(g.t * 1000, () => { if (m.vao[j] != null && m.cat == null) cat81(j) })
      } else if (!vao && m.vao[j] != null) {
        huyHen(j); m.vao[j] = null
        ghi(g.ten, "TRỞ VỀ", "green", m.cat === j ? "Tần số về lại: START và TRIP trở về"
          : `f = ${hz(Math.floor(f * 100) / 100, 2)} về lại ${m.loai === "H" ? "dưới" : "trên"} ngưỡng ${hz(g.f, 1)}, chưa hết ${fmt(g.t, g.t < 1 ? 1 : 0)} s: START trở về`, t)
      }
    })
  }
  /* Áp U1 sau khi FCB mở: giảm theo T'd0 = 6 s (giả định như trang 40) nhân tốc độ (tần số) */
  const apSau = (u: (t: number) => number, f: (t: number) => number, t: number) =>
    m.tFcb != null && t > m.tFcb ? u(m.tFcb) * Math.exp(-(t - m.tFcb) / SC12.td0) * (f(t) / f(m.tFcb)) : u(t)
  const chay = (f: (t: number) => number, u: (t: number) => number, het: (t: number) => boolean, khiHet: () => void) => {
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = t
      const x = f(t)
      m.fMax = Math.max(m.fMax, x); m.fMin = Math.min(m.fMin, x)
      xet(x, apSau(u, f, t))
      if (het(t)) { khiHet(); ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", bayGio()); dungPhat(); m.dangChay = false }
      ve()
    }, 20)
  }
  const khac = (ds: string, ly: string, t: number) => { if (tatCa) ghi(ds, "KHÔNG TÁC ĐỘNG", "grey", ly, t) }

  /* Tình huống ⑫: sự cố thanh cái trạm 500 kV Đắk Nông, hai đường dây mất điện, tổ máy mất tải; tần số theo bản ghi sa thải thật */
  const chon12 = () => {
    moi(); m.loai = "H"; m.sc = "12"; doiToc(1); m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_12}: tổ máy đang phát 170 MW qua hai đường dây Đắk Nông 1, 2 (chung thanh cái ở trạm 500 kV Đắk Nông)` + (tatCa ? "" : " (chỉ xét 81)"), 0)
    henLuc(SC12.tXoa * 1000, () => ghi("Trạm Đắk Nông", "CẮT", "red", "Bảo vệ thanh cái 87B trạm Đắk Nông cắt (thời gian minh họa): hai đường dây mất điện, MC 271, 273 vẫn đóng, tổ máy mất 170 MW, tốc độ tăng", SC12.tXoa * 1000))
    khac("59", "Áp đầu cực lớn nhất lúc sa thải thật 107,7 % < ngưỡng 130 %", 150)
    khac("87, 21, 40, 46, 32, 78, 27", "Không có ngắn mạch trong vùng, không mất kích từ, không mất đồng bộ", 155)
    chay(tanSo12, () => SC12.uAvr, (t) => t >= SC12.tEnd, () => {})
  }
  /* Tình huống ⑬: tần số lưới dao động, MC 271, 273, 901 đều đóng, không ngắn mạch */
  const fCuc = m.fCuc[m.loai]
  const f13 = (t: number) => tanSo13(t, fCuc)
  const kq13 = ketQua81(s81, m.loai, f13, DD81.tg)
  const chon13 = () => {
    moi(); m.sc = "13"; doiToc(m.loai === "L" ? 10 : 1); m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_13}: tần số ${m.loai === "H" ? "lên" : "xuống"} không đều, ${m.loai === "H" ? "cao" : "thấp"} nhất ${hz(fCuc, 1)}, trong ${fmt(DD81.tg, 0)} s; tổ máy đang phát, MC 271, 273, 901 đều đóng` + (tatCa ? "" : ` (chỉ xét ${tenL})`), 0)
    khac("87, 21, 40, 46, 32, 78, 59, 27", "Không có ngắn mạch, điện áp bình thường: chỉ tần số thay đổi", 5)
    chay(f13, () => 100, (t) => (m.cat != null ? m.tFcb != null && t > m.tFcb + 5 : t >= DD81.tg + 1), () => {
      if (m.cat == null) ghi(tenL, "KHÔNG TÁC ĐỘNG", "grey", `Tần số ${m.loai === "H" ? `cao nhất ${hz(m.fMax, 2)}` : `thấp nhất ${hz(m.fMin, 2)}`}: ` +
        (m.events.some((e) => e.ev === "KHỞI ĐỘNG") ? "có vào vùng tác động nhưng không giữ đủ thời gian trễ" : "chưa tới ngưỡng") + "; tổ máy vẫn phát, MC 901 vẫn đóng", bayGio())
    })
  }

  /* Ngắn mạch ①–⑤: tần số giữ 50 Hz; áp đầu cực sụt (như trang 27). Tất cả bảo vệ: 87 hoặc bảo vệ đường dây cắt sự cố. */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; doiToc(1); m.t0 = DH.bayGio(); m.dangChay = true; m.uSc = apSuCo27(f.id)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten}: tần số giữ ${hz(F_DM, 0)}, áp đầu cực tại TU901 còn khoảng ${fmt(m.uSc, 1)} %` + (tatCa ? "" : " (chỉ xét 81, sự cố không được cắt)"), 0)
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
    henLuc(8, () => ghi("81", "KHÔNG TÁC ĐỘNG", "grey", `Tần số giữ ${hz(F_DM, 0)} trong lúc ngắn mạch: 81H, 81L không khởi động`, 8))
    const apNM = (t: number) => {
      if (t <= 0) return 100
      if (m.tXoa == null || t < m.tXoa) return m.uSc
      return m.phucHoi ? 100 - (100 - m.uSc) * Math.exp(-(t - m.tXoa) / 0.3) : m.uSc * Math.exp(-(t - m.tXoa) / 0.8)
    }
    chay(() => F_DM, apNM, (t) => t >= tHet, () => {})
  }

  /* Bơm thử kiểu hợp bộ: áp 3 pha và tần số, kèm dòng giả lập tải (pha A 0,1 A như biên bản) */
  const pctBom = () => (m.V / c.uDm) * 100
  const bom = () => {
    moi(); m.sc = null; m.t0 = DH.bayGio(); m.dangChay = true
    const dai = ns.some((g) => vao81(m.loai, m.F, g.f) && g.t >= 10)
    doiToc(dai ? 10 : 1)
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm 3 pha U = ${fmt(m.V, 2)} V (${fmt(pctBom(), 1)} % định mức), f = ${hz(m.F, 2)}; bơm kèm dòng giả lập tải (pha A 0,1 A)`, 0)
    const u = pctBom()
    chay(() => m.F, () => u, (t) => {
      if (!m.khongTD && m.cat == null && t >= 1 && m.vao.every((v) => v == null) && !m.khoa) {
        m.khongTD = true
        ghi(tenL, "KHÔNG TÁC ĐỘNG", "grey", `${hz(m.F, 2)} ${m.loai === "H" ? "nhỏ hơn" : "không nhỏ hơn"} ngưỡng ${ns.map((g) => hz(g.f, 1)).join(", ")}; hợp bộ vẫn bơm đến khi bấm dừng`, bayGio())
      }
      return false
    }, () => {})
  }
  const thoi = () => {
    const chuaCat = m.dangChay && m.cat == null && m.vao.some((v) => v != null)
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm áp, tần số và dòng", bayGio())
    if (chuaCat) ghi(tenL, "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
    m.vao = [null, null, null]
  }
  const nhapSo = (t: string, k: "V" | "F") => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { if (k === "V") m.V = Math.max(0, Math.min(110, Math.round(x * 100) / 100)); else m.F = Math.max(40, Math.min(60, Math.round(x * 1000) / 1000)); m.sc = null }
    ve()
  }
  const DIEM: { ten: string; loai: Loai81; F: number; V: number; g: string }[] = [
    { ten: "81H · 51,20 Hz", loai: "H", F: 51.2, V: 63.5, g: `f ≥ ${hz(s81.hF1, 1)}: cắt sau ${fmt(s81.hT1, 1)} s` },
    { ten: "81H · 51,18 Hz", loai: "H", F: 51.18, V: 63.5, g: "Dưới ngưỡng: không tác động" },
    { ten: "81L cấp 1 · 48,49 Hz", loai: "L", F: 48.49, V: 63.5, g: `f < ${hz(s81.lF1, 1)}: cấp 1 cắt sau ${fmt(s81.lT1, 0)} s (biên bản đo 48,498 Hz, 60,16 s)` },
    { ten: "81L cấp 2 · 47,49 Hz", loai: "L", F: 47.49, V: 63.5, g: `f < ${hz(s81.lF2, 1)}: cấp 2 cắt sau ${fmt(s81.lT2, 0)} s (biên bản đo 47,498 Hz, 30,18 s)` },
    { ten: "81L cấp 3 · 45,99 Hz", loai: "L", F: 45.99, V: 63.5, g: `f < ${hz(s81.lF3, 1)}: cấp 3 cắt sau ${fmt(s81.lT3, 1)} s (biên bản đo 45,998 Hz, 0,676 s)` },
    { ten: "Khóa áp · 45,99 Hz · 31,50 V", loai: "L", F: 45.99, V: 31.5, g: `U1 31,50 V < mức khóa ${fmt(c.vKhoa, 2)} V: bị khóa (biên bản đo khóa 32,1 V)` },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.loai = d.loai; m.F = d.F; m.V = d.V; m.sc = null; lamLai() }
  const lamLai = () => { moi(); m.sc = null; ve() }
  const doiLoai = (l: Loai81) => { if (m.dangChay) return; m.loai = l; m.F = l === "H" ? 51.2 : 47.49; if (m.sc === "12" || m.sc === "13") m.sc = null; lamLai() }

  const la12 = m.sc === "12", la13 = m.sc === "13"
  const xemTruoc = !m.dangChay && !m.sc && !m.events.length
  const tMax = la12 ? SC12.tEnd : la13 ? (kq13.tCat != null ? Math.min(DD81.tg, Math.max(8, kq13.tCat + 6)) : DD81.tg) : fault ? 2.5
    : Math.max(2, ...ns.filter((g) => vao81(m.loai, m.F, g.f)).map((g) => g.t * 1.15 + 0.5))
  const fLo = la12 ? 45 : m.loai === "H" ? 49.5 : 44, fHi = la12 ? 80 : m.loai === "H" ? 52.5 : 51
  const fVe = la12 ? tanSo12 : la13 ? f13 : fault ? () => F_DM : () => m.F
  const troi = la12 || la13 || fault || m.events.length ? m.troi : null
  const fNay = troi != null ? fVe(Math.min(troi, tMax)) : m.F
  const uNay = (() => {
    const t = troi ?? 0
    const base = la12 ? SC12.uAvr : la13 ? 100 : fault ? (m.tXoa == null || t < m.tXoa ? (t <= 0 ? 100 : m.uSc) : m.phucHoi ? 100 : m.uSc * Math.exp(-(t - m.tXoa) / 0.8)) : pctBom()
    return m.tFcb != null && t > m.tFcb && (la12 || la13) ? base * Math.exp(-(t - m.tFcb) / SC12.td0) * (fVe(t) / fVe(m.tFcb)) : base
  })()
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const lan: Lan = (() => {
    const st: [number, number][][] = ns.map(() => []), tr: [number, number][] = [], tOn: number[] = []
    const a: (number | null)[] = ns.map(() => null); let b: number | null = null, capCat: number | null = null
    const dong1 = (j: number, t: number) => { if (a[j] != null) { st[j].push([a[j]!, t]); a[j] = null } if (capCat === j && b != null) { tr.push([b, t]); b = null } }
    for (const e of m.events) {
      const j = ns.findIndex((g) => g.ten === e.src), t = e.t / 1000
      if (e.src === tenL && (e.ev === "BỊ KHÓA" || e.ev === "TRỞ VỀ")) { ns.forEach((_, k) => dong1(k, t)); continue }
      if (j < 0) continue
      if (e.ev === "KHỞI ĐỘNG") { a[j] = t; tOn.push(t) }
      else if (e.ev === "CẮT") { b = t; capCat = j }
      else if (e.ev === "TRỞ VỀ") dong1(j, t)
    }
    ns.forEach((_, j) => { if (a[j] != null) st[j].push([a[j]!, m.troi]) })
    if (b != null) tr.push([b, m.troi])
    return { st, tr, tOn, capCat }
  })()
  const kq13H = ketQua81(s81, "H", (t) => tanSo13(t, m.fCuc.H), DD81.tg), kq13L = ketQua81(s81, "L", (t) => tanSo13(t, m.fCuc.L), DD81.tg)
  const kq12 = ketQua81(s81, "H", tanSo12, SC12.tEnd)
  const demNhom = ns.map((g, j) => (m.vao[j] != null && m.dangChay ? (bayGio() - m.vao[j]!) / 1000 : m.cat === j ? g.t : null))

  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <h2 className="mr-2 border-r pr-4 text-[16px] leading-tight font-semibold">Bảo vệ tần số</h2>
          {BV.filter((b) => b.co).map((b) => (
            <Button key={b.id} title={`${b.ten} · ${b.moTa}`} size="sm" variant={b.id === "81" ? "default" : "outline"} className="rounded-full" onClick={() => onDoiBV(b.id)}>
              <b>{b.ngan ?? b.ten}</b>
            </Button>
          ))}
          <div className="flex-1" />
          <span className="text-[13px] text-muted-foreground">Đơn vị áp:</span>
          <div className="inline-flex overflow-hidden rounded-lg border">
            {([["so", "kV sơ cấp"], ["th", "V thứ cấp"]] as const).map(([k, t]) => (
              <button key={k} type="button" onClick={() => { m.dv = k; ve() }}
                className={cn("px-3 py-1 text-[13px] not-first:border-l", m.dv === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={la12 || la13 ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="81"
              diem11={{ on: la13, bam: () => chon13(), so: "13", ten: "Tần số lưới 220 kV dao động (không ngắn mạch, các máy cắt đều đóng)" }}
              diem12={{ on: la12, bam: () => chon12() }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="81" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => {
                const u = apSuCo27(f.id)
                return (
                  <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "border-red-600 bg-red-50")}>
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    <span className="text-[12px] text-muted-foreground">{u < s81.khoa ? "81 bị khóa" : "81 không tác động"}</span>
                  </button>
                )
              })}
              <button type="button" onClick={() => chon12()}
                className={cn("flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left text-[14px] hover:border-primary", la12 && "border-red-600 bg-red-50")}>
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq12.tCat != null ? "border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>12</span>
                <span className="min-w-0 flex-1">{SU_CO_12} (mất cả hai đường dây)</span>
                {kq12.tCat != null
                  ? <span className="rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">81H cắt ~{fmt(kq12.tCat, 2)} s</span>
                  : <span className="rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">81H không cắt</span>}
              </button>
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la13 && "border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon13()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq13.tCat != null ? "border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>13</span>
                  <span className="min-w-0 flex-1">{SU_CO_13} (không ngắn mạch, máy cắt đều đóng)</span>
                  {kq13.tCat != null
                    ? <span className="rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">{kq13.nhom!.ten} cắt ~{fmt(kq13.tCat, 1)} s</span>
                    : <span className="rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">{tenL} không cắt</span>}
                </button>
                <label className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">{m.loai === "H" ? "Tần số lớn nhất" : "Tần số thấp nhất"}</span>
                  <input type="range" min={m.loai === "H" ? 50.5 : 45} max={m.loai === "H" ? 52 : 49} step={0.05} value={fCuc} disabled={m.dangChay} className="min-w-0 flex-1 accent-primary"
                    onChange={(e) => { m.fCuc[m.loai] = Number(e.target.value); if (la13) lamLai(); ve() }} />
                  <span className="w-20 shrink-0 text-right font-mono tabular-nums">{hz(fCuc, 2)}</span>
                </label>
                <p className="text-[12px] text-muted-foreground">
                  Với mức đang chọn: {kq13.tCat != null ? `${kq13.nhom!.ten} khởi động rồi trở về ${kq13.kd - 1} lần, lần thứ ${kq13.kd} giữ đủ ${fmt(kq13.nhom!.t, kq13.nhom!.t < 1 ? 1 : 0)} s nên cắt ~${fmt(kq13.tCat, 2)} s.` : `${tenL} không cắt.`}
                  {" "}81H {hz(m.fCuc.H, 2)}: {kq13H.tCat != null ? `cắt ~${fmt(kq13H.tCat, 1)} s` : "không cắt"} · 81L {hz(m.fCuc.L, 2)}: {kq13L.tCat != null ? `${kq13L.nhom!.ten} cắt ~${fmt(kq13L.tCat, 1)} s` : "không cắt"}.</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="overflow-x-auto overflow-y-hidden border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex overflow-hidden rounded-lg border">
                  {(["H", "L"] as const).map((l) => (
                    <button key={l} type="button" disabled={m.dangChay} onClick={() => doiLoai(l)}
                      className={cn("px-3 py-1 text-[13px] not-first:border-l disabled:opacity-60", m.loai === l ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{TEN_LOAI[l]}</button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-[13px] text-muted-foreground">Tốc độ</span>
                  <div className="inline-flex overflow-hidden rounded-lg border">
                    {([[1, "Thời gian thật"], [10, "Tua nhanh ×10"]] as const).map(([k, t]) => (
                      <button key={k} type="button" onClick={() => doiToc(k)}
                        className={cn("whitespace-nowrap px-3 py-1 text-[13px] not-first:border-l", m.toc === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[14px]">
                {(() => {
                  const vaoVung = ns.some((g) => vao81(m.loai, fNay, g.f))
                  const [nhan, mau] = m.cat != null ? ["Đã cắt", "bg-red-600 text-white"] : uNay < s81.khoa ? ["Bị khóa", "bg-slate-200 text-slate-800"]
                    : vaoVung ? [m.loai === "H" ? "Vượt ngưỡng" : "Dưới ngưỡng", "bg-amber-400 text-amber-950"] : ["Bình thường", "bg-green-100 text-green-800"]
                  return <Badge className={cn("text-[13px]", mau)}>{nhan}</Badge>
                })()}
                <span className="tabular-nums">f <span className="font-mono">{hz(fNay, 2)}</span> · U1 <span className="font-mono">{fmt(uNay, 1)} %</span>
                  {la12 && <> · tốc độ <span className="font-mono">{fmt(tocDo12(Math.min(m.troi, tMax)), 1)} %</span></>}
                  {troi != null && <> · <span className="font-mono">{fmt(m.troi, 2)} s</span></>}</span>
              </div>
              <DoThi81 l={m.loai} ns={ns} fLo={fLo} fHi={fHi} tMax={tMax} fn={fVe} troi={troi} xem={xemTruoc} lan={troi != null ? lan : null} tachLuoi={la12}
                onKeo={(f) => { if (m.dangChay || la12 || la13 || fault) return; m.sc = null; m.F = Math.round(f * 100) / 100; lamLai() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, áp 3 pha phía thứ cấp và tần số, kèm dòng giả lập tải)</span></h3>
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
                <p className="t-ghichu">{fmt(m.V, 2)} V = {fmt(pctBom(), 1)} % định mức ({fmt((m.V * TU81 * Math.sqrt(3)) / 1000, 2)} kV sơ cấp) · mức khóa U1 <span className="font-mono">{fmt(c.vKhoa, 2)} V</span> · {m.loai === "H" ? "81H tác động khi f ≥ ngưỡng" : "81L tác động khi f < ngưỡng"}</p>
                {ns.map((g, j) => demNhom[j] != null && (
                  <div key={j} className="flex items-center gap-3 text-[13px]">
                    <span className="w-28 shrink-0">{g.ten}</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", m.cat === j ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (demNhom[j]! / g.t) * 100)}%` }} />
                    </div>
                    <span className="w-28 shrink-0 text-right font-mono tabular-nums">{m.cat === j ? "ĐÃ CẮT" : `${fmt(Math.min(demNhom[j]!, g.t), g.t < 1 ? 2 : 1)} / ${fmt(g.t, g.t < 1 ? 1 : 0)} s`}</span>
                  </div>
                ))}
              </section>
              {la12 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">12. {SU_CO_12}.</b> Hai đường dây Đắk Nông 1, 2 chung thanh cái ở trạm 500 kV Đắk Nông. Thanh cái sự cố, bảo vệ thanh cái trạm cắt, hai đường dây mất điện: MC 271, 273 vẫn đóng nhưng tổ máy mất toàn bộ 170 MW.
                Cánh hướng chưa kịp đóng nên tổ máy vọt tốc. Đường tần số dựng theo bản ghi thử sa thải phụ tải thật: tốc độ lên đỉnh 150,7 % (khoảng {hz(F_DM * 1.507, 1)}) sau khoảng 9 s.
                Tần số vượt {hz(ns[0].f, 1)} sau khoảng {kq12.tCat != null ? fmt(kq12.tCat - ns[0].t, 2) : "–"} s, 81H khởi động, giữ đủ {fmt(ns[0].t, 1)} s thì cắt MC 901, FCB và dừng tổ máy. Sau khi FCB mở, áp máy phát giảm dần; U1 xuống dưới {fmt(s81.khoa, 0)} % UB thì 81H bị khóa và trở về.
                Thời gian cắt của bảo vệ thanh cái trạm Đắk Nông (0,1 s) và tốc độ giảm áp sau khi mất kích từ là minh họa.</p>}
              {la13 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">13. {SU_CO_13}.</b> Không có ngắn mạch, MC 271, 273 và 901 đều đóng, tổ máy đang phát. Khi hòa lưới, máy phát quay đồng bộ nên tần số máy phát luôn bằng tần số lưới (một đường màu cam).
                Tần số {m.loai === "H" ? "lên" : "xuống"} không đều, {m.loai === "H" ? "cao" : "thấp"} nhất {hz(fCuc, 1)} trong {fmt(DD81.tg, 0)} s. Mỗi lần tần số vào vùng tác động thì cấp tương ứng khởi động (START), ra khỏi vùng thì trở về ngay; cấp nào ở trong vùng liền đủ thời gian trễ của cấp đó thì cắt MC 901, FCB và dừng tổ máy.
                {m.loai === "L" && " Các cấp 81L có thời gian trễ khác nhau (60 s, 30 s, 0,5 s): tần số càng thấp thì cấp cắt càng nhanh."} Dạng dao động là minh họa.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Trong lúc ngắn mạch, tần số lưới gần như không đổi ({hz(F_DM, 0)}), nên 81H và 81L không khởi động.
                {apSuCo27(fault.id) < s81.khoa ? ` Áp đầu cực còn khoảng ${fmt(apSuCo27(fault.id), 1)} %, dưới mức khóa ${fmt(s81.khoa, 0)} % UB nên 81 còn bị khóa.` : ""} Sự cố do 87, 21 hoặc bảo vệ đường dây xử lý.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS81.map((L) => {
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
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.cat = null; m.tFcb = null
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Chức năng</TableHead><TableHead>Cấp 1</TableHead><TableHead>Cấp 2</TableHead><TableHead>Cấp 3</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>81H quá tần số (phiếu A0)</TableCell>
                    {([[s81.hF1, s81.hT1], [s81.hF2, s81.hT2], [s81.hF3, s81.hT3]] as const).map(([f, t], i) => <TableCell key={i} className="font-mono">{hz(f, 1)} · {fmt(t, t < 1 ? 1 : 0)} s</TableCell>)}</TableRow>
                  <TableRow><TableCell>81L kém tần số</TableCell>
                    {([[s81.lF1, s81.lT1], [s81.lF2, s81.lT2], [s81.lF3, s81.lT3]] as const).map(([f, t], i) => <TableCell key={i} className="font-mono">{hz(f, 1)} · {fmt(t, t < 1 ? 1 : 0)} s</TableCell>)}</TableRow>
                  <TableRow><TableCell>81H phiếu cũ (tham khảo)</TableCell><TableCell className="font-mono">51,5 Hz · 180 s</TableCell><TableCell className="font-mono">52 Hz · 30 s</TableCell><TableCell className="font-mono">54 Hz · 0,5 s</TableCell></TableRow>
                  <TableRow><TableCell>Biên bản thử 81L</TableCell><TableCell className="font-mono">48,498 Hz · 60,16 s</TableCell><TableCell className="font-mono">47,498 Hz · 30,18 s</TableCell><TableCell className="font-mono">45,998 Hz · 0,676 s</TableCell></TableRow>
                  <TableRow><TableCell>Biên bản thử 81H (phiếu cũ)</TableCell><TableCell className="font-mono">51,5 Hz · 180 s</TableCell><TableCell className="font-mono">52 Hz · 30 s</TableCell><TableCell className="font-mono">54 Hz · 0,68 s</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Điện áp định mức UB</TableCell><TableCell>{fmt(s81.ub / 1000, 2)} kV</TableCell><TableCell className="font-mono">{fmt(s81.ub / 1000, 2)} kV (dây)</TableCell><TableCell className="font-mono">{fmt(c.uDm, 2)} V (pha)</TableCell></TableRow>
                  <TableRow><TableCell>Mức khóa (áp thứ tự thuận U1)</TableCell><TableCell>U1 &lt; {fmt(s81.khoa, 0)} % UB</TableCell><TableCell className="font-mono">{fmt(c.kvKhoa, 3)} kV</TableCell><TableCell className="font-mono">{fmt(c.vKhoa, 2)} V (biên bản đo 32,1–33,3 V)</TableCell></TableRow>
                  <TableRow><TableCell>Tác động</TableCell><TableCell colSpan={3}>Cắt MC 901, FCB, dừng tổ máy · thử trip GCB, FCB, Shutdown, tín hiệu: tốt</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Áp lấy ở TU901 (TU9H1) 15750/√3 / 110/√3, dùng áp thứ tự thuận U1 = (UA + a·UB + a²·UC) / 3. Khi thử 81L có bơm kèm dòng giả lập tải (TI trung tính 10000/1, pha A 0,1 A).
                Biên bản đo cấp 0,5 s là 0,68 s (thời gian rơ le đo tần số); mô phỏng cắt đúng thời gian cài đặt. 81 trở về ngay khi tần số về lại (phiếu không ghi mức trở về).
                Tình huống ⑫: tần số = 50 Hz × tốc độ theo bản ghi thử sa thải phụ tải thật; sau khi FCB mở, áp giảm theo hằng số {fmt(SC12.td0, 0)} s (giả định như trang 40) nhân tốc độ.
                Nguồn: {s81.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
          <div className="flex-1" />
          <Button size="sm" variant="outline" onClick={lamLai}><RotateCcw className="size-4" />Làm lại từ đầu</Button>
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
                    <TableCell className="text-center font-mono tabular-nums"><span className="inline-block w-14 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
                    <TableCell><NhanSuKien ev={e.ev} /></TableCell>
                    <TableCell className="whitespace-normal">{typeof e.det === "function" ? e.det(dv) : e.det}</TableCell>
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
