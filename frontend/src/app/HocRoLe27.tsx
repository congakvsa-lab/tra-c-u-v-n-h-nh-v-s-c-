// Mô phỏng nguyên lý → Rơ le bảo vệ → 27 · Kém điện áp (GĐ22). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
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
import { SA_THAI } from "./roLe59"
import { DD27, HYST27, LAMPS27, TU27, T_RESET27, apSuCo27, donVi27, ketQua27, mau27, raVung27, tinh27, trongVung27, type DV27, type DonVi27, type Mau27, type TriSo27 } from "./roLe27"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi27) => string) }
type M = {
  dv: DV27; sc: string | null; avr: boolean; V: number; kieu: "3p" | "1p"
  dangChay: boolean; t0: number; troi: number; cat: boolean; tFcb: number | null; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>
  locLog: string; vao: number | null; ra: number | null; uMin: number; thap: number
  uSc: number; tXoa: number | null; phucHoi: boolean; duoiBlk: number | null; khoaBlk: boolean; baoKhoa: boolean
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const SU_CO_11 = "Sụt và dao động điện áp lưới 220 kV"

/* ---------- Đồ thị điện áp theo thời gian + hai dải START, TRIP (theo hình nguyên lý của hãng) ---------- */
type Lan = { st: [number, number][]; tr: [number, number][]; tOn: number[] }
function DoThi27({ s, dv, tMax, ap, luoi, troi, xem, lan, zoom, onKeo }: {
  s: TriSo27; dv: DonVi27; tMax: number; ap: ((t: number) => number) | null; luoi: { f: (t: number) => number; thap: number } | null
  troi: number | null; xem: boolean; lan: Lan | null; zoom: boolean; onKeo: (pct: number) => void
}) {
  const W = 640, L = 64, R = 14, T = 14, PB = 290
  const LS = PB + 34, LT = LS + 50, H = LT + 34
  const ymin = zoom ? 40 : 0, ymax = zoom ? 105 : 110
  const vU = zoom ? [40, 50, 60, 70, 80, 90, 100] : [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110]
  const px = (t: number) => L + (t / tMax) * (W - L - R)
  const py = (u: number) => T + ((ymax - Math.min(ymax, Math.max(ymin, u))) / (ymax - ymin)) * (PB - T)
  const keo = useRef(false)
  const toU = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect(); const y = ((e.clientY - b.top) / b.height) * H
    if (y <= PB) onKeo(ymax - ((y - T) / (PB - T)) * (ymax - ymin))
  }
  const buocT = tMax > 10 ? 2 : tMax > 5 ? 1 : 0.5
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const tCuoi = troi == null ? tMax : Math.min(troi, tMax)
  const duong = (f: (t: number) => number, den: number) => {
    const n = 500, ds: string[] = []
    for (let i = 0; i <= n; i++) { const t = (den * i) / n; ds.push(`${i ? "L" : "M"}${px(t).toFixed(1)} ${py(f(t)).toFixed(1)}`) }
    return ds.join(" ")
  }
  const bac = (ds: [number, number][], y: number) => {
    const lo = y + 22, hi = y, pts = [`M${px(0)} ${lo}`]
    ds.forEach(([a, b]) => { const xa = px(Math.min(a, tMax)), xb = px(Math.min(b, tMax)); pts.push(`L${xa} ${lo} L${xa} ${hi} L${xb} ${hi} L${xb} ${lo}`) })
    pts.push(`L${px(tCuoi)} ${lo}`)
    return pts.join(" ")
  }
  const yT = py(s.pct), yH = py(s.pct + HYST27), yK = py(s.khoa)
  const moc = lan ? [...lan.tOn, ...lan.tr.map(([a]) => a)] : []
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Điện áp máy phát theo thời gian, ngưỡng bảo vệ 27, mức khóa và tín hiệu START, TRIP"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toU(e) }}
      onPointerMove={(e) => { if (keo.current) toU(e) }} onPointerUp={() => { keo.current = false }}>
      {/* Vùng tác động: dưới ngưỡng, trên mức khóa. Vùng khóa: dưới mức khóa */}
      <rect x={L} y={yT} width={W - L - R} height={Math.max(0, yK - yT)} fill="var(--bd-vung-cat)" />
      {!zoom && <rect x={L} y={yK} width={W - L - R} height={Math.max(0, PB - yK)} fill="var(--kt-f1f5f9)" />}
      {vU.map((u) => <g key={u}>
        <line x1={L} y1={py(u)} x2={W - R} y2={py(u)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(u) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{fmt(dv.tu(u), 1)}</text>
      </g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T} x2={px(t)} y2={PB} stroke="var(--bd-luoi)" />
        <text x={px(t)} y={PB + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, buocT < 1 ? 1 : 0)}</text>
      </g>)}
      <line x1={L} y1={PB} x2={W - R} y2={PB} stroke="var(--kt-94a3b8)" />
      <line x1={L} y1={T} x2={L} y2={PB} stroke="var(--kt-94a3b8)" />
      <text x={W - R} y={PB + 28} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Thời gian (s)</text>
      <text transform={`translate(14 ${(T + PB) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">Điện áp ({dv.ten})</text>

      {/* Ngưỡng 27, mức trở về (hysteresis), mức khóa */}
      <line x1={L} y1={yT} x2={W - R} y2={yT} stroke="var(--bd-duong)" strokeWidth={2.5} />
      <line x1={L} y1={yH} x2={W - R} y2={yH} stroke="var(--bd-duong)" strokeWidth={1} strokeDasharray="3 3" />
      <text x={W - R - 6} y={yH - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        U1&lt; {fmt(s.pct, 0)} % UB = {dv.U(s.pct)} · t1 = {fmt(s.t, 0)} s</text>
      {zoom && <text x={W - R - 6} y={yH - 20} textAnchor="end" fontSize={11} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        mức trở về {fmt(s.pct + HYST27, 1)} % (hysteresis {fmt(HYST27, 1)} %)</text>}
      <text x={W - R - 6} y={yT + 16} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)">Vùng tác động</text>
      {!zoom && <>
        <line x1={L} y1={yK} x2={W - R} y2={yK} stroke="var(--kt-64748b)" strokeWidth={1.5} strokeDasharray="6 3" />
        <text x={W - R - 6} y={yK - 6} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Mức khóa {fmt(s.khoa, 0)} % UB = {dv.U(s.khoa)}</text>
        <line x1={L} y1={py(s.blk)} x2={W - R} y2={py(s.blk)} stroke="var(--kt-64748b)" strokeDasharray="1 3" />
        <text x={W - R - 6} y={py(s.blk) + 14} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">Vùng khóa · IntBlkStVal1 {fmt(s.blk, 0)} %, sau {fmt(s.tBlk, 1)} s khóa chức năng</text>
      </>}
      {py(100) > T + 4 && <>
        <line x1={L} y1={py(100)} x2={W - R} y2={py(100)} stroke="var(--kt-cbd5e1)" strokeDasharray="4 4" />
        <text x={L + 8} y={py(100) - 5} fontSize={11} fill="var(--bd-chu-truc)">Định mức 100 %</text></>}

      {moc.filter((t) => t <= tCuoi).map((t, i) => <line key={i} x1={px(t)} y1={T} x2={px(t)} y2={LT + 22} stroke="var(--kt-94a3b8)" strokeDasharray="3 3" />)}

      {luoi && <>
        <path d={duong(luoi.f, tCuoi)} fill="none" stroke="var(--kt-94a3b8)" strokeWidth={1.8} strokeDasharray="6 4" />
        {tCuoi > DD27.tDay && <text x={px(DD27.tDay)} y={py(luoi.thap) + 16} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Áp lưới {fmt(luoi.thap, 0)} %</text>}
      </>}
      {ap && <path d={duong(ap, tCuoi)} fill="none" stroke="var(--kt-c2410c)" strokeWidth={2.5} opacity={xem ? 0.45 : 1} strokeDasharray={xem ? "5 4" : undefined} />}
      {ap && troi != null && (() => { const t = Math.min(troi, tMax); return <circle cx={px(t)} cy={py(ap(t))} r={6} fill="var(--bd-diem)" stroke="var(--bd-diem)" strokeWidth={2} /> })()}

      <text x={L - 6} y={LS + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--bd-diem)">START</text>
      <text x={L - 6} y={LT + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--bd-chu-cat)">TRIP</text>
      <line x1={L} y1={LS + 22} x2={W - R} y2={LS + 22} stroke="var(--bd-luoi)" />
      <line x1={L} y1={LT + 22} x2={W - R} y2={LT + 22} stroke="var(--bd-luoi)" />
      {lan && troi != null && <>
        <path d={bac(lan.st, LS)} fill="none" stroke="var(--bd-nguong)" strokeWidth={2} />
        <path d={bac(lan.tr, LT)} fill="none" stroke="var(--kt-dc2626)" strokeWidth={2} />
        {lan.tr.map(([a], i) => {
          const b0 = [...lan.st].reverse().find(([x]) => x <= a + 1e-6)?.[0]
          if (b0 == null) return null
          const y = LT - 12
          return <g key={i}>
            <line x1={px(b0) + 2} y1={y} x2={px(a) - 2} y2={y} stroke="var(--kt-475569)" strokeDasharray="2 2" markerEnd="url(#mt27)" markerStart="url(#md27)" />
            <text x={px(a) + 8} y={y + 4} fontSize={11} fill="var(--kt-334155)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">t1 = {fmt(s.t, 0)} s</text>
          </g>
        })}
      </>}
      <defs>
        <marker id="mt27" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="var(--kt-475569)" /></marker>
        <marker id="md27" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M8 0 L0 4 L8 8 Z" fill="var(--kt-475569)" /></marker>
      </defs>
    </svg>
  )
}

/* ---------- Trang 27 ---------- */
export function Trang27({ ts, s21, s27, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s27: TriSo27; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ kém điện áp")
  const c = tinh27(s27)
  const ref = useRef<M>({
    dv: "th", sc: null, avr: false, V: 44.4, kieu: "3p", dangChay: false, t0: 0, troi: 0, cat: false, tFcb: null,
    events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", vao: null, ra: null, uMin: 200, thap: 60,
    uSc: 100, tXoa: null, phucHoi: false, duoiBlk: null, khoaBlk: false, baoKhoa: false,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const henCat = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dv = donVi27(m.dv, s27)
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => {
    dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = false; m.dangChay = false; m.vao = null; m.ra = null
    m.tFcb = null; m.troi = 0; m.uMin = 200; m.tXoa = null; m.phucHoi = false; m.duoiBlk = null; m.khoaBlk = false; m.baoKhoa = false
  }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  /* 27 cắt: MC 901, FCB và dừng tổ máy (người dùng xác nhận 25/12/2026) */
  const cat27 = () => {
    m.cat = true
    ghi("27", "CẮT", "red", `Hết thời gian trễ t1 = ${fmt(s27.t, 0)} s, phát lệnh cắt MC 901, FCB và dừng tổ máy`, bayGio())
    ;["A", "B", "ET", "GCB", "FCB", "COI"].forEach((k) => m.lampsOn.add(k))
    if (!m.mo.has("901")) henLuc(60, () => { m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở", bayGio()) })
    henLuc(80, () => {
      m.mo.add("FCB"); m.tFcb = bayGio() / 1000
      ghi(TENMC.FCB, "MỞ", "green", "MC FCB đã mở: mất kích từ, điện áp máy phát giảm dần", bayGio())
      ghi("Tổ máy", "SHUT DOWN", "red", "Lệnh dừng tổ máy (ELECTRIC TRIP): đóng cánh hướng, tổ máy dừng", bayGio())
      if (!m.sc) {
        henLuc(5, () => { ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm áp và dòng", bayGio()); ghi("27", "TRỞ VỀ", "green", "Hết bơm: START và TRIP trở về", bayGio()); m.vao = null })
        m.dangChay = false; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null }
      }
    })
  }
  const traVe = (det: Ev["det"]) => {
    if (!m.cat) { DH.huy(henCat.current); henCat.current = null }
    ghi("27", "TRỞ VỀ", "green", det, bayGio()); m.vao = null; m.ra = null
  }
  /* Theo dõi điện áp đầu cực (pha thấp nhất).
     Khởi động khi dưới ngưỡng mà vẫn trên mức khóa và máy phát đang mang tải (MC 901 đóng; khi bơm thử thì hợp bộ bơm dòng giả lập).
     Trở về khi áp lên trên mức trở về (hoặc xuống dưới mức khóa) liền tReset1, hoặc mất điều kiện có tải.
     Áp dưới IntBlkStVal1 liền tBlkUV1 thì khóa chức năng. */
  const xet = (u: number, coTai: boolean) => {
    const t = bayGio()
    if (u < s27.blk) {
      if (m.duoiBlk == null) m.duoiBlk = t
      else if (!m.khoaBlk && t - m.duoiBlk >= s27.tBlk * 1000) {
        m.khoaBlk = true
        ghi("27", "BỊ KHÓA", "grey", `Áp dưới IntBlkStVal1 = ${fmt(s27.blk, 0)} % UB liền tBlkUV1 = ${fmt(s27.tBlk, 1)} s: khóa chức năng 27 (Block step 1)`, t)
      }
    } else { m.duoiBlk = null; m.khoaBlk = false }
    if (m.vao == null) {
      if (m.cat || !coTai || m.khoaBlk) return
      if (trongVung27(s27, u)) {
        m.vao = t; m.ra = null
        ghi("27", "KHỞI ĐỘNG", "amber", (d) => `START: điện áp ${d.U(u)} (${fmt(u, 1)} %) dưới ngưỡng ${d.U(s27.pct)}, trên mức khóa ${d.U(s27.khoa)}; bắt đầu đếm t1 = ${fmt(s27.t, 0)} s`, t)
        henCat.current = henLuc(s27.t * 1000, () => { if (m.vao != null) cat27() })
      } else if (u < s27.khoa && !m.baoKhoa) {
        m.baoKhoa = true
        ghi("27", "BỊ KHÓA", "grey", (d) => `Điện áp ${d.U(u)} (${fmt(u, 1)} %) dưới mức khóa ${d.U(s27.khoa)} (${fmt(s27.khoa, 0)} % UB): 27 không khởi động`, t)
      }
      return
    }
    if (!coTai) { traVe(m.cat ? "MC 901 đã mở, máy phát hết mang tải: START và TRIP trở về" : "MC 901 đã mở, máy phát hết mang tải: START trở về"); return }
    if (m.khoaBlk) { traVe("Khóa chức năng: START trở về"); return }
    if (!raVung27(s27, u)) { m.ra = null; return }
    if (m.ra == null) { m.ra = t; return }
    if (t - m.ra < T_RESET27 * 1000) return
    if (u < s27.khoa) { m.baoKhoa = true; traVe((d) => `Điện áp xuống dưới mức khóa ${d.U(s27.khoa)} quá tReset1 ${fmt(T_RESET27 * 1000, 0)} ms: 27 bị khóa, START trở về`); return }
    traVe(m.cat ? "Điện áp đã lên trên mức trở về: START và TRIP trở về"
      : (d) => `Điện áp lên trên mức trở về ${d.U(s27.pct + HYST27)} (ngưỡng + ${fmt(HYST27, 1)} %) quá tReset1 ${fmt(T_RESET27 * 1000, 0)} ms, chưa hết t1: START trở về`)
  }
  /* Vòng chạy chung: u(t) là áp đầu cực trước khi FCB mở; sau đó áp giảm dần (dập từ, hằng số 0,8 s) */
  const apSau = (f: (t: number) => number, t: number) => (m.tFcb != null && t > m.tFcb ? f(m.tFcb) * Math.exp(-(t - m.tFcb) / 0.8) : f(t))
  const chay = (f: (t: number) => number, coTai: () => boolean, het: (t: number) => boolean, khiHet: () => void) => {
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = t
      const u = apSau(f, t)
      m.uMin = Math.min(m.uMin, u)
      xet(u, coTai())
      if (het(t)) { khiHet(); ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", bayGio()); dungPhat(); m.dangChay = false }
      ve()
    }, 20)
  }

  /* Tình huống ⑪: áp lưới sụt và dao động, MC 271, 273, 901 đều đóng, không ngắn mạch */
  const mm: Mau27 = mau27(m.thap, m.avr)
  const chon11 = () => {
    moi(); m.sc = "11"; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_11}: áp lưới sụt không đều, thấp nhất ${fmt(m.thap, 0)} %, trong ${fmt(DD27.tg, 0)} s; tổ máy đang phát 170 MW, MC 271, 273, 901 đều đóng · ${m.avr ? "AVR đáp ứng tốt" : `AVR đáp ứng không tốt (kích từ giữ ${fmt(SA_THAI.ifTai, 1)} A)`}` + (tatCa ? "" : " (chỉ xét 27)"), 0)
    if (tatCa) ghi("87, 21, 40, 46, 32, 78, 59", "KHÔNG TÁC ĐỘNG", "grey", "Không có ngắn mạch, không mất kích từ, không mất đồng bộ, áp không tăng: chỉ điện áp giảm", 5)
    const ham = mau27(m.thap, m.avr)
    chay(ham.dau, () => !m.mo.has("901"), (t) => (m.cat ? m.tFcb != null && t > m.tFcb + 3 : t >= ham.tEnd), () => {
      if (!m.cat) ghi("27", "KHÔNG TÁC ĐỘNG", "grey", (d) => `Áp đầu cực thấp nhất ${d.U(m.uMin)} (${fmt(m.uMin, 1)} %)` + (m.uMin < s27.pct ? `: có xuống dưới ngưỡng nhưng không liền đủ ${fmt(s27.t, 0)} s` : ` vẫn trên ngưỡng ${d.U(s27.pct)}`) + "; tổ máy vẫn phát, MC 901 vẫn đóng", bayGio())
    })
  }

  /* Ngắn mạch ①–⑤: áp đầu cực sụt theo từng điểm (tính như trang 21). Chỉ 27: sự cố không được cắt, 27 cắt sau t1 nếu áp trên mức khóa.
     Tất cả bảo vệ: 87 hoặc bảo vệ đường dây cắt trước, 27 trở về. */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; m.t0 = DH.bayGio(); m.dangChay = true; m.uSc = apSuCo27(f.id)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten}: áp đầu cực tại TU901 còn khoảng ${fmt(m.uSc, 1)} %` + (tatCa ? "" : " (chỉ xét 27, sự cố không được cắt)"), 0)
    let tHet: number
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
    } else tHet = s27.t + (m.uSc < s27.khoa ? 1.5 : 0.8)
    if (m.uSc >= s27.pct) henLuc(5, () => ghi("27", "KHÔNG TÁC ĐỘNG", "grey", (d) => `Áp đầu cực ${d.U(m.uSc)} (${fmt(m.uSc, 1)} %) vẫn trên ngưỡng ${d.U(s27.pct)}: 27 không khởi động`, 5))
    /* áp đầu cực: sụt trong lúc sự cố; 87 cắt thì giảm dần (dập từ); bảo vệ đường dây cắt thì về định mức */
    const apNM = (t: number) => {
      if (t <= 0) return 100
      if (m.tXoa == null || t < m.tXoa) return m.uSc
      return m.phucHoi ? 100 - (100 - m.uSc) * Math.exp(-(t - m.tXoa) / 0.3) : m.uSc * Math.exp(-(t - m.tXoa) / 0.8)
    }
    chay(apNM, () => !m.mo.has("901"), (t) => (m.cat ? m.tFcb != null && t > m.tFcb + 2 : t >= tHet), () => {})
  }

  /* Bơm thử kiểu hợp bộ: áp pha thứ cấp, 3 pha hoặc chỉ pha A (hai pha kia giữ định mức), kèm dòng giả lập tải định mức */
  const pctBom = () => (m.V / c.uDm) * 100
  const bom = () => {
    moi(); m.sc = null; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm ${m.kieu === "3p" ? "3 pha" : "pha A"} U = ${fmt(m.V, 2)} V (${fmt(pctBom(), 1)} % định mức)${m.kieu === "1p" ? `, pha B, C giữ ${fmt(c.uDm, 2)} V` : ""}; bơm kèm dòng giả lập tải 170 MW (dòng định mức)`, 0)
    const u = pctBom()
    chay(() => u, () => true, (t) => !m.cat && t >= s27.t + 1.5 && m.vao == null, () => {
      if (u >= s27.pct) ghi("27", "KHÔNG TÁC ĐỘNG", "grey", `${fmt(m.V, 2)} V không nhỏ hơn ngưỡng ${fmt(c.vTrip, 2)} V`, bayGio())
    })
  }
  const thoi = () => {
    const chuaCat = m.dangChay && !m.cat && m.vao != null
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm áp và dòng", bayGio())
    if (chuaCat) ghi("27", "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
    m.vao = null
  }
  const nhapV = (t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m.V = Math.max(0, Math.min(110, Math.round(x * 100) / 100)); m.sc = null }
    ve()
  }
  const DIEM = [
    { ten: "Tác động · 3 pha", V: 44.4, kieu: "3p" as const, g: `44,40 V < ngưỡng ${fmt(c.vTrip, 2)} V: cắt sau ${fmt(s27.t, 0)} s (biên bản 3 pha đo 44,49 V, 5,059 s)` },
    { ten: "Tác động · pha A", V: 44.4, kieu: "1p" as const, g: "Chỉ một pha dưới ngưỡng cũng tác động (biên bản thử từng pha A, B, C)" },
    { ten: "Trên ngưỡng", V: 44.7, kieu: "3p" as const, g: `44,70 V > ${fmt(c.vTrip, 2)} V: không tác động` },
    { ten: "Trên mức khóa", V: 13.1, kieu: "3p" as const, g: `13,10 V > mức khóa ${fmt(c.vKhoa, 2)} V: vẫn tác động (biên bản đo khóa ở 13,1 V)` },
    { ten: "Dưới mức khóa", V: 12.5, kieu: "1p" as const, g: `Pha A 12,50 V < mức khóa ${fmt(c.vKhoa, 2)} V: 27 bị khóa, không tác động` },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.V = Math.round(d.V * 100) / 100; m.kieu = d.kieu; m.sc = null; lamLai() }
  const lamLai = () => { moi(); m.sc = null; ve() }

  const la11 = m.sc === "11"
  const kq = ketQua27(s27, mm)
  const kq0 = ketQua27(s27, mau27(m.thap, false)), kq1 = ketQua27(s27, mau27(m.thap, true))
  const xemTruoc = !m.dangChay && !m.sc && !m.events.length
  const tMax = la11 ? mm.tEnd : fault ? 8 : 7
  const apNMVe = (t: number) => {
    if (t <= 0) return 100
    if (m.tFcb != null && t > m.tFcb) return (m.tXoa == null ? m.uSc : m.uSc) * Math.exp(-(t - m.tFcb) / 0.8)
    if (m.tXoa == null || t < m.tXoa) return m.uSc
    return m.phucHoi ? 100 - (100 - m.uSc) * Math.exp(-(t - m.tXoa) / 0.3) : m.uSc * Math.exp(-(t - m.tXoa) / 0.8)
  }
  const apVe = la11 ? (t: number) => apSau(mm.dau, t) : fault ? apNMVe
    : (t: number) => (m.cat && m.tFcb != null && t > m.tFcb ? 100 : m.V / c.uDm * 100)
  const troi = la11 || fault || m.events.length ? m.troi : null
  const uNay = troi != null ? apVe(Math.min(troi, tMax)) : pctBom()
  const demVao = m.vao != null && m.dangChay ? (bayGio() - m.vao) / 1000 : m.cat ? s27.t : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const lan: Lan = (() => {
    const st: [number, number][] = [], tr: [number, number][] = [], tOn: number[] = []
    let a: number | null = null, b: number | null = null
    for (const e of m.events) {
      if (e.src !== "27") continue
      if (e.ev === "KHỞI ĐỘNG") { a = e.t / 1000; tOn.push(a) }
      else if (e.ev === "CẮT") b = e.t / 1000
      else if (e.ev === "TRỞ VỀ") { if (a != null) st.push([a, e.t / 1000]); if (b != null) tr.push([b, e.t / 1000]); a = b = null }
    }
    if (a != null) st.push([a, m.troi]); if (b != null) tr.push([b, m.troi])
    return { st, tr, tOn }
  })()
  /* Kết quả từng điểm ngắn mạch theo chế độ đang chọn */
  const kqNM = (id: string) => {
    const u = apSuCo27(id)
    if (u >= s27.pct) return { u, t: "27 không khởi động", cat: false }
    if (u < s27.khoa) return { u, t: "27 bị khóa", cat: false }
    return tatCa ? { u, t: "27 khởi động rồi trở về", cat: false } : { u, t: `27 cắt ${fmt(s27.t, 0)} s`, cat: true }
  }

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "27" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị:</span>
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
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={la11 ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="27"
              diem11={{ on: la11, bam: () => chon11(), ten: "Sụt và dao động điện áp lưới 220 kV (không ngắn mạch, các máy cắt đều đóng)" }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="27" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => {
                const k = kqNM(f.id)
                return (
                  <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", k.cat ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{fmt(k.u, 1)} %</span>
                    <span className={cn("text-[12px]", k.cat ? "rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-800" : "text-muted-foreground")}>{k.t}</span>
                  </button>
                )
              })}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la11 && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon11()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq.tCat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>11</span>
                  <span className="min-w-0 flex-1">{SU_CO_11} (không ngắn mạch, máy cắt đều đóng)</span>
                  {kq.tCat != null
                    ? <span className="nhan-kq rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">27 cắt ~{fmt(kq.tCat, 1)} s</span>
                    : <span className="nhan-kq rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">27 không cắt</span>}
                </button>
                <label className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">Áp lưới thấp nhất</span>
                  <input type="range" min={50} max={100} step={1} value={m.thap} disabled={m.dangChay} className="min-w-0 flex-1 accent-primary"
                    onChange={(e) => { m.thap = Number(e.target.value); if (la11) lamLai(); ve() }} />
                  <span className="w-14 shrink-0 text-right font-mono tabular-nums">{fmt(m.thap, 0)} %</span>
                </label>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-32 shrink-0 text-muted-foreground">AVR đáp ứng</span>
                  <div className="inline-flex overflow-hidden rounded-lg border">
                    {([[true, "Tốt"], [false, "Không tốt"]] as const).map(([k, t]) => (
                      <button key={t} type="button" disabled={m.dangChay} onClick={() => { m.avr = k; if (la11) lamLai(); ve() }}
                        className={cn("px-3 py-1 text-[13px] not-first:border-l disabled:opacity-60", m.avr === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                </div>
                <p className="text-[12px] text-muted-foreground">
                  Với mức đang chọn: AVR tốt áp đầu cực thấp nhất {fmt(kq1.uMin, 1)} %{kq1.tCat != null ? `, 27 cắt ~${fmt(kq1.tCat, 1)} s` : ", 27 không cắt"};
                  AVR không tốt thấp nhất {fmt(kq0.uMin, 1)} %{kq0.tCat != null ? `, khởi động rồi trở về ${kq0.kd - 1} lần, 27 cắt ~${fmt(kq0.tCat, 1)} s` : kq0.kd ? `, khởi động ${kq0.kd} lần rồi trở về, không cắt` : ", 27 không cắt"}.</p>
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
              <div className="flex flex-wrap items-center gap-2 text-[14px]">
                <Badge className={cn("text-[13px]", m.cat ? "bg-red-600 text-white" : uNay < s27.khoa ? "bg-slate-200 text-slate-800" : uNay < s27.pct ? "bg-amber-400 text-amber-950" : "bg-green-100 text-green-800")}>
                  {m.cat ? "Đã cắt" : uNay < s27.khoa ? "Dưới mức khóa" : uNay < s27.pct ? "Dưới ngưỡng" : "Trên ngưỡng"}</Badge>
                <span className="tabular-nums">U <span className="font-mono">{dv.U(uNay)}</span> · <span className="font-mono">{fmt(uNay, 1)} %</span>
                  {la11 && <> · áp lưới <span className="font-mono">{fmt(mm.luoi(m.troi), 1)} %</span></>}
                  {troi != null && <> · <span className="font-mono">{fmt(m.troi, 2)} s</span></>}</span>
              </div>
              <DoThi27 s={s27} dv={dv} tMax={tMax} ap={apVe} luoi={la11 ? { f: mm.luoi, thap: m.thap } : null} troi={troi} xem={xemTruoc}
                lan={troi != null ? lan : null} zoom={la11}
                onKeo={(pct) => { if (m.dangChay || la11 || fault) return; m.sc = null; m.V = Math.round(((pct * c.uDm) / 100) * 100) / 100; lamLai() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, áp pha phía thứ cấp, kèm dòng giả lập tải)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm mẫu:</span>
                  {DIEM.map((d) => (
                    <button key={d.ten} type="button" disabled={m.dangChay} onClick={() => chonDiem(d)} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten} · {fmt(d.V, 2)} V</button>
                  ))}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 text-[14px]">
                  <div className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Kiểu bơm</span>
                    <div className="inline-flex h-9 w-full overflow-hidden rounded-lg border">
                      {([["3p", "3 pha"], ["1p", "Chỉ pha A"]] as const).map(([k, t]) => (
                        <button key={k} type="button" disabled={m.dangChay} onClick={() => { m.kieu = k; ve() }}
                          className={cn("flex-1 px-2 text-[13px] not-first:border-l disabled:opacity-60", m.kieu === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <label className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Áp pha bơm</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"V" + m.V} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.V, 2)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhapV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhapV((e.target as HTMLInputElement).value) }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">V</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" className="h-9" onClick={thoi}>Dừng</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">{fmt(m.V, 2)} V = {fmt(pctBom(), 1)} % định mức ({fmt((m.V * TU27 * Math.sqrt(3)) / 1000, 2)} kV sơ cấp) · ngưỡng <span className="font-mono">{fmt(c.vTrip, 2)} V</span> · mức khóa <span className="font-mono">{fmt(c.vKhoa, 2)} V</span> · chỉ cần một pha dưới ngưỡng là tác động, một pha dưới mức khóa là khóa</p>
                {demVao != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-16 shrink-0">27</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", m.cat ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (demVao / s27.t) * 100)}%` }} />
                    </div>
                    <span className="w-28 shrink-0 text-right font-mono tabular-nums">{m.cat ? "ĐÃ CẮT" : `${fmt(Math.min(demVao, s27.t), 2)} / ${fmt(s27.t, 0)} s`}</span>
                  </div>
                )}
              </section>
              {la11 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">11. {SU_CO_11}.</b> Không có ngắn mạch, MC 271, 273 và 901 đều đóng, tổ máy đang phát 170 MW. Áp lưới 220 kV (nét đứt xám) sụt không đều, thấp nhất {fmt(m.thap, 0)} %, trong {fmt(DD27.tg, 0)} s.
                Máy phát nối thẳng với lưới qua T1 nên áp đầu cực (màu cam) bám theo áp lưới: theo hai biên bản thử ngắn mạch, áp lưới giảm 10 % thì áp đầu cực giảm khoảng {fmt(DD27.k * 10, 1)} % nếu kích từ không đổi.{" "}
                {m.avr
                  ? `AVR đáp ứng tốt tăng kích từ cưỡng bức (máy phát phát thêm công suất phản kháng lên lưới), áp đầu cực chỉ xuống ${fmt(kq1.uMin, 1)} %${kq1.tCat != null ? `, vẫn dưới ngưỡng đủ ${fmt(s27.t, 0)} s nên 27 cắt` : `, trên ngưỡng ${fmt(s27.pct, 0)} % nên 27 không cắt`}.`
                  : `AVR đáp ứng không tốt, kích từ giữ nguyên ${fmt(SA_THAI.ifTai, 1)} A: áp đầu cực xuống ${fmt(kq0.uMin, 1)} %. ` + (kq0.tCat != null ? `Những lần đầu áp sớm lên trên mức trở về nên START trở về (${kq0.kd - 1} lần); lần cuối áp chỉ nhích lên nhưng vẫn dưới mức trở về nên START giữ nguyên, đủ t1 = ${fmt(s27.t, 0)} s thì TRIP: cắt MC 901, FCB và dừng tổ máy.` : kq0.kd ? `Mỗi lần áp xuống dưới ${fmt(s27.pct, 0)} % thì 27 khởi động (START), nhưng chưa đủ t1 = ${fmt(s27.t, 0)} s áp đã lên trên mức trở về nên START trở về; 27 không cắt.` : `Vẫn trên ngưỡng ${fmt(s27.pct, 0)} % nên 27 không cắt.`)}
                {" "}Dạng sụt áp và tốc độ đáp ứng của AVR là giả định để minh họa; mức trở về (HystAbs1 {fmt(HYST27, 1)} % UB) và tReset1 {fmt(T_RESET27, 3)} s lấy giống 59.</p>}
              {fault && (() => { const k = kqNM(fault.id); return <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> 27 lấy áp ở TU901 (TU9H1); lúc sự cố áp đầu cực còn khoảng {fmt(k.u, 1)} % ({dv.U(k.u)}), tính từ tổng trở và dòng máy phát như trang 21.{" "}
                {k.u >= s27.pct ? "Sự cố ở sâu trong cuộn dây gần trung tính nên áp đầu cực gần như không giảm: 27 không khởi động."
                  : k.u < s27.khoa ? `Áp dưới mức khóa ${fmt(s27.khoa, 0)} % nên 27 bị khóa, không khởi động; áp dưới ${fmt(s27.blk, 0)} % liền ${fmt(s27.tBlk, 1)} s thì khóa luôn chức năng.`
                    : tatCa ? "Áp dưới ngưỡng, trên mức khóa nên 27 khởi động, nhưng 87 hoặc bảo vệ đường dây cắt sự cố trước, 27 trở về. 27 là bảo vệ dự phòng, thời gian trễ dài."
                      : `Áp dưới ngưỡng, trên mức khóa nên 27 khởi động; ở chế độ chỉ xét 27, sự cố không được cắt nên sau ${fmt(s27.t, 0)} s 27 cắt MC 901, FCB và dừng tổ máy.`}</p> })()}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS27.map((L) => {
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
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.cat = false; m.tFcb = null
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Điện áp định mức UB</TableCell><TableCell>{fmt(s27.ub / 1000, 2)} kV</TableCell><TableCell className="font-mono">{fmt(s27.ub / 1000, 2)} kV (dây)</TableCell><TableCell className="font-mono">{fmt(c.uDm, 2)} V (pha)</TableCell></TableRow>
                  <TableRow><TableCell>Ngưỡng U1&lt;</TableCell><TableCell>{fmt(s27.pct, 0)} % UB · đặc tính độc lập</TableCell><TableCell className="font-mono">{fmt(c.kvTrip, 3)} kV</TableCell><TableCell className="font-mono">{fmt(c.vTrip, 2)} V</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian trễ t1</TableCell><TableCell colSpan={3} className="font-mono">{fmt(s27.t, 0)} s · cắt MC 901, FCB, dừng tổ máy</TableCell></TableRow>
                  <TableRow><TableCell>Mức khóa</TableCell><TableCell>Một pha bất kỳ &lt; {fmt(s27.khoa, 0)} % UB</TableCell><TableCell className="font-mono">{fmt((s27.ub * s27.khoa) / 100 / 1000, 2)} kV</TableCell><TableCell className="font-mono">{fmt(c.vKhoa, 3)} V</TableCell></TableRow>
                  <TableRow><TableCell>Khóa chức năng</TableCell><TableCell colSpan={3} className="font-mono">IntBlkStVal1 = {fmt(s27.blk, 0)} % UB ({fmt(c.vBlk, 2)} V) · tBlkUV1 = {fmt(s27.tBlk, 1)} s</TableCell></TableRow>
                  <TableRow><TableCell>Trở về</TableCell><TableCell colSpan={3} className="font-mono">HystAbs1 {fmt(HYST27, 1)} % UB · tReset1 {fmt(T_RESET27, 3)} s (lấy giống 59)</TableCell></TableRow>
                  <TableRow><TableCell>Biên bản thử</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">Pha A 44,49 V · B 44,66 V · C 44,40 V · 3 pha 44,49 V; thời gian 5,024–5,08 s · khóa đo 13,1 V · thử trip GCB, FCB, Shutdown, tín hiệu: tốt</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>Điểm ngắn mạch</TableHead><TableHead>Áp đầu cực</TableHead><TableHead>Thứ cấp</TableHead><TableHead>Chỉ 27</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  {FAULTS.map((f) => { const u = apSuCo27(f.id); return (
                    <TableRow key={f.id}><TableCell>{f.id}. {f.ten}</TableCell><TableCell className="font-mono">{fmt(u, 1)} %</TableCell><TableCell className="font-mono">{fmt((c.uDm * u) / 100, 2)} V</TableCell>
                      <TableCell>{u >= s27.pct ? "không khởi động" : u < s27.khoa ? "bị khóa" : `cắt sau ${fmt(s27.t, 0)} s`}</TableCell></TableRow>) })}
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Áp lấy ở TU901 (TU9H1) 15750/√3 / 110/√3. 27 chỉ làm việc khi tổ máy đang mang tải (MC 901 đóng); khi thử phải bơm kèm dòng giả lập tải 170 MW (dòng định mức).
                Áp đầu cực lúc ngắn mạch = tổng trở đo được ở TU901 × dòng máy phát (cùng số liệu trang 21).
                Tình huống ⑪: áp đầu cực ≈ {fmt((1 - DD27.k) * 100, 1)} % theo kích từ + {fmt(DD27.k * 100, 1)} % theo áp lưới (tỉ lệ điện kháng T1 / máy phát từ hai biên bản thử ngắn mạch);
                AVR tốt tăng kích từ tới {fmt(DD27.eMax, 0)} lần (giả định), hằng số thời gian {fmt(DD27.tau, 1)} s (giả định); AVR không tốt giữ kích từ {fmt(SA_THAI.ifTai, 1)} A.
                Nguồn: {s27.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
                    <TableCell className="text-center font-mono tabular-nums text-(--chu-phu)"><span className="inline-block w-14 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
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
