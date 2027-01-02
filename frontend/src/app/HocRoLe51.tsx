// Mô phỏng nguyên lý → Rơ le bảo vệ → 51GN · So lệch ngang máy phát (GĐ27). Chỉ học trực quan.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
import { useTenBV } from "./tenBV"
import { RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Slider } from "@/components/ui/slider"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { NutBom } from "./nutBom"
import { BV, FAULTS, TENMC, donVi, fmt, tinhSuCo, type Fault, type TriSo } from "./roLe87"
import { T_XOA_DZ, Z_SC, vung21, type TriSo21 } from "./roLe21"
import {
  I_LECH, K_VONG, LAMPS51, fA, NHANH_TI, TH20, U_VONG, VONG, aTh51, chay51, iChap, iNgoai, iTh20, mauLuc51, tCat51, vongCat,
  type Cls51, type Ev51, type KQ51, type TriSo51,
} from "./roLe51gn"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Ev = { t: number; src: string; ev: string; cls: Cls51; det: string }
type M = {
  sc: string | null; nhanh: number; n: number; A: number
  dangChay: boolean; t0: number; troi: number; kq: KQ51 | null; tMax: number
  events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC", "NGUY HIỂM"].includes(e.ev) ? "sc" : e.ev === "MỞ" || e.ev === "ĐÓNG" ? "mc" : "bv"
const SC19 = "Chập vòng dây trong một nhánh"
const SC20 = "Chạm giữa hai nhánh cùng pha"
const T_F = 0.5 // sự cố xảy ra lúc 0,5 s (trước đó tổ máy phát bình thường)
const DO = "var(--kt-dc2626)", CAM = "var(--kt-ea580c)", XAM = "var(--kt-64748b)", LINE = "var(--kt-334155)", C15 = "var(--nt-15)"

/* ---------- Hình cuộn stato: 3 pha × 3 nhánh, 3 điểm trung tính, 4 TI ---------- */
const xPha: Record<string, number> = { A: 120, B: 320, C: 520 }
const OFF = [0, -40, 0, 40] // nhánh 1, 2, 3 trong mỗi pha (trái → phải)
const xNh = (p: string, k: number) => xPha[p] + OFF[k]
const yT = 52, yB = 162
const yBus = [0, 192, 214, 236] // N1, N2, N3
const yOf = (v: number) => yB - (v / VONG) * (yB - yT)
const YDAY = 332

function CuonNgang({ s, sc, nhanh, n, iNay, chay }: { s: TriSo51; sc: string | null; nhanh: number; n: number; iNay: number; chay: boolean }) {
  const W = 640, H = 410
  const coDong = chay && (sc === "19" || sc === "20") && iNay > I_LECH * 2
  const v0 = Math.max(0, Math.min(VONG - n, 12))
  const nhanhSC = sc === "19" ? [nhanh] : sc === "20" ? [TH20.nTren, TH20.nDuoi] : []
  const cuon = (x: number) => {
    const k = 6, h = (yB - yT) / k
    let d = `M${x} ${yT}`
    for (let j = 0; j < k; j++) d += ` a ${h / 2} ${h / 2} 0 0 0 0 ${h}`
    return d
  }
  const mauNh = (p: string, k: number) => (coDong && p === "A" && (sc === "19" || nhanhSC.includes(k)) ? (nhanhSC.includes(k) ? DO : CAM) : C15)
  const mauDay = coDong ? CAM : LINE
  /* Đường dòng chạy vòng: từ nhánh bị chập (f) xuống điểm trung tính của nó, qua thanh dẫn chung sang điểm
   * trung tính của nhánh lành (h), lên nhánh lành tới đầu cực pha A rồi quay về nhánh bị chập. */
  const xDrop = [0, 600, 320, 40]
  const yDau = yT - 14
  const duongDi = (pts: [number, number][], quaTI: boolean) => {
    let dai = 0; for (let k = 1; k < pts.length; k++) dai += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])
    return { d: pts.map(([x, y], k) => `${k ? "L" : "M"}${x} ${y}`).join(" "), dai, quaTI }
  }
  /* 19: hai vòng qua đầu cực pha A (nhánh bị chập ↔ từng nhánh lành) */
  const vong = (f: number, h: number) => {
    const xf = xNh("A", f), xh = xNh("A", h)
    return duongDi([[xf, yDau], [xf, yBus[f]], [xDrop[f], yBus[f]], [xDrop[f], YDAY], [xDrop[h], YDAY], [xDrop[h], yBus[h]], [xh, yBus[h]], [xh, yDau], [xf, yDau]], f === 3 || h === 3)
  }
  /* 20: vòng ngắn nhất qua chỗ chạm: nhánh 1 (vòng 30) → chỗ chạm → nhánh 3 (vòng 18) → N3 → 21TA0 → thanh dẫn chung → N1 → nhánh 1 */
  const vong20 = () => {
    const a = TH20.nTren, b = TH20.nDuoi, xa = xNh("A", a), xb = xNh("A", b)
    return duongDi([[xa, yOf(TH20.vTren)], [xb, yOf(TH20.vDuoi)], [xb, yBus[b]], [xDrop[b], yBus[b]], [xDrop[b], YDAY], [xDrop[a], YDAY], [xDrop[a], yBus[a]], [xa, yBus[a]], [xa, yOf(TH20.vTren)]], a === 3 || b === 3)
  }
  const cacVong = !coDong ? [] : sc === "20" ? [vong20()] : [1, 2, 3].filter((k) => k !== nhanh).map((h) => vong(nhanh, h))
  /* 19: dòng rất lớn ngay trong các vòng bị chập (vòng kín nhỏ quanh đoạn chập) */
  const vongChap = coDong && sc === "19" ? (() => { const x = xNh("A", nhanh), y1 = yOf(v0 + n), y2 = yOf(v0)
    return duongDi([[x - 9, y1], [x + 9, y1], [x + 9, y2], [x - 9, y2], [x - 9, y1]], false) })() : null
  const ti = (x: number, y: number, ten: string, la51: boolean, trai: boolean) => (
    <g>
      <circle cx={x} cy={y} r={9} fill="var(--kt-fff)" stroke={la51 ? CAM : "var(--bd-chu)"} strokeWidth={la51 ? 2.5 : 1.8} />
      <text x={trai ? x + 14 : x - 14} y={y + 4} textAnchor={trai ? "start" : "end"} fontSize={11} fontWeight={la51 ? 700 : 400} fill={la51 ? CAM : XAM}>{ten}</text>
    </g>
  )
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-lg border bg-card" role="img" aria-label="Cuộn stato ba pha, mỗi pha ba nhánh song song, ba điểm trung tính và các biến dòng">
      {(["A", "B", "C"] as const).map((p) => (
        <g key={p}>
          <line x1={xPha[p]} y1={10} x2={xPha[p]} y2={yT - 14} stroke={C15} strokeWidth={2} />
          <line x1={xNh(p, 1)} y1={yT - 14} x2={xNh(p, 3)} y2={yT - 14} stroke={C15} strokeWidth={2} />
          <text x={xPha[p] + 8} y={20} fontSize={13} fontWeight={700} fill={LINE}>{p}</text>
          {[1, 2, 3].map((k) => (
            <g key={k}>
              <line x1={xNh(p, k)} y1={yT - 14} x2={xNh(p, k)} y2={yT} stroke={mauNh(p, k)} strokeWidth={2} />
              <path d={cuon(xNh(p, k))} fill="none" stroke={mauNh(p, k)} strokeWidth={coDong && p === "A" ? 2.6 : 2} />
              <line x1={xNh(p, k)} y1={yB} x2={xNh(p, k)} y2={yBus[k]} stroke={mauNh(p, k)} strokeWidth={2} />
              <circle cx={xNh(p, k)} cy={yBus[k]} r={3} fill={LINE} />
              {p === "A" && <text x={xNh(p, k) + 6} y={yB + 16} fontSize={10.5} fontWeight={600} fill={XAM} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">nh.{k}</text>}
            </g>
          ))}
        </g>
      ))}
      <text x={W - 8} y={YDAY + 40} textAnchor="end" fontSize={11} fill={XAM}>mỗi pha 3 nhánh × {VONG} vòng</text>
      {/* Ba điểm trung tính */}
      <line x1={xNh("A", 1)} y1={yBus[1]} x2={600} y2={yBus[1]} stroke={LINE} strokeWidth={2} />
      <line x1={xNh("A", 2)} y1={yBus[2]} x2={xNh("C", 2)} y2={yBus[2]} stroke={LINE} strokeWidth={2} />
      <line x1={40} y1={yBus[3]} x2={xNh("C", 3)} y2={yBus[3]} stroke={LINE} strokeWidth={2} />
      <text x={604} y={yBus[1] + 4} fontSize={11} fontWeight={700} fill={LINE}>N1</text>
      <text x={xNh("C", 2) + 6} y={yBus[2] + 4} fontSize={11} fontWeight={700} fill={LINE}>N2</text>
      <text x={14} y={yBus[3] + 4} fontSize={11} fontWeight={700} fill={LINE}>N3</text>
      {/* Đường nối xuống thanh dẫn chung */}
      <line x1={40} y1={yBus[3]} x2={40} y2={YDAY} stroke={mauDay} strokeWidth={2} />
      <line x1={600} y1={yBus[1]} x2={600} y2={YDAY} stroke={mauDay} strokeWidth={2} />
      <line x1={320} y1={yBus[2]} x2={320} y2={YDAY} stroke={sc === "20" ? LINE : mauDay} strokeWidth={2} />
      <line x1={40} y1={YDAY} x2={600} y2={YDAY} stroke={mauDay} strokeWidth={2} />
      {ti(40, 272, "11TA0", false, true)}
      {ti(40, 300, "21TA0 · 1000/1 · vào 51GN", true, true)}
      {ti(600, 272, "12TA0", false, false)}
      {ti(600, 300, "22TA0", false, false)}
      {/* Nối đất trung tính qua DS12(22) và máy biến áp */}
      <line x1={320} y1={YDAY} x2={320} y2={YDAY + 12} stroke={LINE} strokeWidth={2} />
      <line x1={320} y1={YDAY + 12} x2={330} y2={YDAY + 28} stroke={LINE} strokeWidth={2} />
      <line x1={320} y1={YDAY + 30} x2={320} y2={YDAY + 38} stroke={LINE} strokeWidth={2} />
      <circle cx={320} cy={YDAY + 47} r={9} fill="var(--kt-fff)" stroke={LINE} strokeWidth={1.6} />
      <circle cx={320} cy={YDAY + 59} r={9} fill="var(--kt-fff)" stroke={LINE} strokeWidth={1.6} />
      <line x1={312} y1={YDAY + 74} x2={328} y2={YDAY + 74} stroke={LINE} strokeWidth={2} />
      <line x1={315} y1={YDAY + 78} x2={325} y2={YDAY + 78} stroke={LINE} strokeWidth={2} />
      <text x={334} y={YDAY + 24} fontSize={10.5} fill={XAM}>DS12(22)</text>
      <text x={334} y={YDAY + 58} fontSize={10.5} fill={XAM}>MBA nối đất trung tính</text>
      {/* Chỗ sự cố */}
      {sc === "19" && (() => { const x = xNh("A", nhanh); return (
        <g>
          <line x1={x} y1={yOf(v0)} x2={x} y2={yOf(v0 + n)} stroke={DO} strokeWidth={7} strokeLinecap="round" opacity={0.85} />
          <text x={x - 14} y={(yOf(v0) + yOf(v0 + n)) / 2 + 4} textAnchor="end" fontSize={11} fontWeight={700} fill={DO} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">chập {n} vòng</text>
        </g>) })()}
      {sc === "20" && (() => { const x1 = xNh("A", TH20.nTren), x2 = xNh("A", TH20.nDuoi); return (
        <g>
          <line x1={x1} y1={yOf(TH20.vTren)} x2={x2} y2={yOf(TH20.vDuoi)} stroke={DO} strokeWidth={2} strokeDasharray="4 3" />
          <circle cx={x1} cy={yOf(TH20.vTren)} r={5} fill={DO} /><circle cx={x2} cy={yOf(TH20.vDuoi)} r={5} fill={DO} />
          <text x={x2 + 10} y={yOf(TH20.vDuoi) + 4} fontSize={11} fontWeight={700} fill={DO} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">chạm nhánh {TH20.nTren} – nhánh {TH20.nDuoi}</text>
        </g>) })()}
      {/* Mũi tên dòng chạy vòng: vòng đi qua 21TA0 tô cam đậm, vòng không qua 21TA0 nhạt hơn */}
      {cacVong.map((v, j) => {
        const dur = v.dai / 110, nMui = Math.max(4, Math.round(v.dai / 70))
        const mau = v.quaTI ? "var(--kt-c2410c)" : "var(--kt-fdba74)"
        return (
          <g key={j} pointerEvents="none">
            <path d={v.d} fill="none" stroke={mau} strokeWidth={6} opacity={0.18} strokeLinejoin="round" />
            {Array.from({ length: nMui }, (_, k) => (
              <path key={k} d="M-6 -4.5 L5 0 L-6 4.5 Z" fill={mau} stroke="var(--kt-fff)" strokeWidth={0.8}>
                <animateMotion dur={`${dur.toFixed(2)}s`} repeatCount="indefinite" rotate="auto" begin={`${(-(k * dur) / nMui).toFixed(2)}s`} path={v.d} />
              </path>
            ))}
          </g>
        )
      })}
      {vongChap && (
        <g pointerEvents="none">
          <path d={vongChap.d} fill="none" stroke={DO} strokeWidth={1.5} strokeDasharray="3 2" />
          {Array.from({ length: 4 }, (_, k) => (
            <path key={k} d="M-5 -4 L4 0 L-5 4 Z" fill={DO}>
              <animateMotion dur="0.9s" repeatCount="indefinite" rotate="auto" begin={`${(-k * 0.225).toFixed(3)}s`} path={vongChap.d} />
            </path>
          ))}
        </g>
      )}
      {coDong && (
        <text x={54} y={322} fontSize={11} fontWeight={700} fill="var(--bd-chu-cat-ham)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke" pointerEvents="none">
          dòng chạy vòng qua 21TA0 · {cacVong.every((v) => v.quaTI) ? "toàn bộ dòng" : "chỉ một vòng đi qua (một nửa dòng)"}</text>
      )}
      {/* Dòng qua 21TA0 */}
      <g>
        <rect x={64} y={340} width={178} height={46} rx={6} fill={iNay >= s.a ? "var(--kt-fef2f2)" : "var(--kt-f8fafc)"} stroke={iNay >= s.a ? DO : "var(--kt-cbd5e1)"} />
        <text x={74} y={358} fontSize={11} fill={XAM}>Dòng qua 21TA0</text>
        <text x={74} y={378} fontSize={14} fontWeight={700} fill={iNay >= s.a ? DO : LINE} className="tabular-nums">{fA(iNay)} A · {fmt(aTh51(s, iNay), 3)} A</text>
      </g>
    </svg>
  )
}

/* ---------- Đồ thị dòng qua 21TA0 theo thời gian + START, TRIP ---------- */
function DoThi51({ s, kq, troi, tMax, xem }: { s: TriSo51; kq: KQ51 | null; troi: number | null; tMax: number; xem: number | null }) {
  const W = 640, L = 64, R = 14, T = 14, B = 200
  const LS = B + 34, LT = LS + 34, H = LT + 34
  const dinh = Math.max(s.a, xem ?? 0, ...(kq ? kq.mau.map((p) => p.i) : [0]))
  const buocI = dinh * 1.2 > 6000 ? 2000 : 1000
  const IMAX = Math.ceil((dinh * 1.2) / buocI) * buocI
  const px = (t: number) => L + (Math.min(t, tMax) / tMax) * (W - L - R)
  const py = (i: number) => T + ((IMAX - Math.min(IMAX, Math.max(0, i))) / IMAX) * (B - T)
  const buocT = tMax > 5 ? 1 : 0.5
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const vI: number[] = []; for (let i = 0; i <= IMAX + 1e-9; i += buocI) vI.push(i)
  const tCuoi = troi == null ? 0 : Math.min(troi, tMax)
  const mau = kq ? kq.mau.filter((p) => p.t <= tCuoi + 1e-9) : []
  const duong = mau.map((p, k) => `${k ? "L" : "M"}${px(p.t).toFixed(1)} ${py(p.i).toFixed(1)}`).join(" ")
  const evs = kq ? kq.ev.filter((e) => e.src === "51GN" && e.t / 1000 <= tCuoi + 1e-9) : []
  const st: [number, number][] = [], tr: [number, number][] = []
  { let a: number | null = null, b: number | null = null
    evs.forEach((e) => { const t = e.t / 1000
      if (e.ev === "KHỞI ĐỘNG") a = t
      else if (e.ev === "CẮT") b = t
      else if (e.ev === "TRỞ VỀ") { if (a != null) st.push([a, t]); if (b != null) tr.push([b, t]); a = b = null } })
    if (a != null) st.push([a, tCuoi]); if (b != null) tr.push([b, tCuoi]) }
  const bac = (ds: [number, number][], y: number) => {
    const lo = y + 22, hi = y, pts = [`M${px(0)} ${lo}`]
    ds.forEach(([a, b]) => { pts.push(`L${px(a)} ${lo} L${px(a)} ${hi} L${px(b)} ${hi} L${px(b)} ${lo}`) })
    pts.push(`L${px(tCuoi)} ${lo}`)
    return pts.join(" ")
  }
  const now = troi != null && kq ? mauLuc51(kq, tCuoi) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-lg border bg-card" role="img" aria-label="Dòng qua TI 21TA0 theo thời gian, ngưỡng 51GN và tín hiệu START, TRIP">
      <rect x={L} y={T} width={W - L - R} height={py(s.a) - T} fill="var(--bd-vung-cat)" />
      {vI.map((i) => <g key={"i" + i}>
        <line x1={L} y1={py(i)} x2={W - R} y2={py(i)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(i) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{fA(i)}</text></g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T} x2={px(t)} y2={B} stroke="var(--bd-luoi)" />
        <text x={px(t)} y={B + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, buocT < 1 ? 1 : 0)}</text></g>)}
      <line x1={L} y1={B} x2={W - R} y2={B} stroke="var(--kt-94a3b8)" /><line x1={L} y1={T} x2={L} y2={B} stroke="var(--kt-94a3b8)" />
      <text transform={`translate(16 ${(T + B) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">Dòng qua 21TA0 (A sơ cấp)</text>
      <text x={W - R} y={B + 26} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Thời gian (s)</text>
      <line x1={L} y1={py(s.a)} x2={W - R} y2={py(s.a)} stroke="var(--kt-b91c1c)" strokeWidth={2} />
      <text x={W - R - 6} y={py(s.a) - 6} textAnchor="end" fontSize={11.5} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">I&gt; {fA(s.a)} A ({fmt(aTh51(s, s.a), 1)} A thứ cấp) · cắt {fmt(tCat51(s) * 1000, 0)} ms</text>
      {xem != null && <line x1={L} y1={py(xem)} x2={W - R} y2={py(xem)} stroke={CAM} strokeWidth={2} strokeDasharray="5 4" opacity={0.6} />}
      {mau.length > 1 && <path d={duong} fill="none" stroke={CAM} strokeWidth={2.5} />}
      {now && <circle cx={px(tCuoi)} cy={py(now.i)} r={5} fill="var(--kt-fb923c)" stroke="var(--kt-9a3412)" strokeWidth={2} />}
      <text x={L - 6} y={LS + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--bd-diem)">START</text>
      <text x={L - 6} y={LT + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--bd-chu-cat)">TRIP</text>
      {[LS, LT].map((y) => <line key={y} x1={L} y1={y + 22} x2={W - R} y2={y + 22} stroke="var(--bd-luoi)" />)}
      {troi != null && kq && <>
        <path d={bac(st, LS)} fill="none" stroke="var(--bd-nguong)" strokeWidth={2} />
        <path d={bac(tr, LT)} fill="none" stroke="var(--kt-dc2626)" strokeWidth={2} />
      </>}
    </svg>
  )
}

/* ---------- Trang 51GN ---------- */
export function Trang51({ ts, s21, s51, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s51: TriSo51; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("BV so lệch ngang")
  const s = s51
  const ref = useRef<M>({ sc: null, nhanh: NHANH_TI, n: 5, A: 2.5, dangChay: false, t0: 0, troi: 0, kq: null, tMax: 3, events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all" })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null
  const ms = (x: number) => Math.round(x * 1000)

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.dangChay = false; m.kq = null; m.troi = 0 }
  const ghi = (src: string, ev: string, cls: Cls51, det: string, t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (t: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, t); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  const phat = (kq: KQ51, them: Ev51[], tMax: number, cuoi: () => void) => {
    m.kq = kq; m.tMax = tMax; m.t0 = DH.bayGio(); m.dangChay = true
    const ds: Ev51[] = [...kq.ev, ...them].sort((a, b) => a.t - b.t)
    ds.forEach((e) => henLuc(e.t, () => { ghi(e.src, e.ev, e.cls, e.det, e.t); e.den?.forEach((k) => m.lampsOn.add(k)); e.mo?.forEach((b) => m.mo.add(b)) }))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = Math.min(t, kq.tHet)
      if (t >= kq.tHet) { cuoi(); ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", Math.round(kq.tHet * 1000) + 1); dungPhat(); m.dangChay = false }
      ve()
    }, 40)
  }
  /** Sự cố trong cuộn stato (19, 20): dòng chạy vòng giữ nguyên tới khi MC FCB mở thì giảm dần */
  const chaySuCoTrong = (iSC: number, moTa: string, sc: string) => {
    const kq = chay51(s, {
      i: (t, mo) => (t < T_F ? I_LECH : mo == null ? iSC : t < mo + 0.02 ? iSC : iSC * Math.exp(-(t - mo - 0.02) / 0.8)),
      tHet: T_F + 2.5,
    })
    const them: Ev51[] = []
    if (tatCa) {
      them.push(
        { t: ms(T_F) + 5, src: "87G", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Dòng vào và dòng ra mỗi pha vẫn bằng nhau (sự cố nằm giữa các nhánh của cùng một pha), không có dòng so lệch" },
        { t: ms(T_F) + 5, src: "46", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Dòng ba pha đầu cực gần như cân bằng, dòng thứ tự nghịch rất nhỏ" },
        { t: ms(T_F) + 5, src: "64S", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Chưa chạm đất (cách điện với vỏ rãnh còn tốt), áp trung tính không đổi" },
      )
    }
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${moTa} lúc ${fmt(T_F * 1000, 0)} ms: dòng qua 21TA0 khoảng ${fA(iSC)} A (${fmt(aTh51(s, iSC), 3)} A thứ cấp, ước lượng)` + (tatCa ? "" : " (chỉ xét 51GN)"), 0)
    m.sc = sc
    phat(kq, them, 3, () => {
      if (kq.tCat == null) {
        ghi("51GN", "KHÔNG TÁC ĐỘNG", "grey", `Dòng ${fA(iSC)} A nhỏ hơn ngưỡng ${fA(s.a)} A`, Math.round(kq.tHet * 1000))
        ghi("Mô phỏng", "NGUY HIỂM", "amber", "51GN không thấy, nhưng dòng trong chính các vòng bị chập rất lớn: vòng chập vẫn đang nóng cháy, sự cố sẽ lan rộng (chập thêm vòng thì 51GN cắt, chạm vỏ rãnh thì 64S cắt)", Math.round(kq.tHet * 1000))
      }
    })
  }
  const chon19 = () => { moi(); chaySuCoTrong(iChap(m.n, m.nhanh), `${SC19}: chập ${m.n} vòng ở nhánh ${m.nhanh} pha A`, "19") }
  const chon20 = () => { moi(); chaySuCoTrong(iTh20(), `${SC20}: hỏng cách điện giữa thanh trên (nhánh ${TH20.nTren}, vòng ${TH20.vTren}) và thanh dưới (nhánh ${TH20.nDuoi}, vòng ${TH20.vDuoi}) cùng rãnh pha A`, "20") }

  /* Ngắn mạch ①–⑤ lúc 0,5 s: 51GN không tác động, dòng lệch tăng nhẹ theo dòng máy phát */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id
    const iMf = f.n[0] * 7331, iF = iNgoai(iMf)
    const them: Ev51[] = []
    let xoa: number | null = null
    if (tatCa) {
      const z = Z_SC[f.id], k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
      const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
      if (v.v2) them.push({ t: ms(T_F) + 6, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: "Trong vùng 21 (xem trang 21)" })
      if (cat87.length) {
        const t87 = Math.min(...cat87.map(([, j]) => j.t))
        cat87.forEach(([n, j]) => them.push({ t: ms(T_F) + j.t, src: n, ev: "CẮT", cls: "red", det: "Bảo vệ chính cắt sự cố (xem trang 87)" }))
        const mc = ["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])]
        mc.forEach((b) => them.push({ t: ms(T_F) + t87 + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65), src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 87 cắt)", mo: [b] }))
        xoa = T_F + (t87 + 80) / 1000
      } else if (f.id === "5") {
        them.push({ t: ms(T_F) + T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
        ;["271", "273"].forEach((b) => them.push({ t: ms(T_F) + T_XOA_DZ + 65, src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới", mo: [b] }))
        xoa = T_F + (T_XOA_DZ + 65) / 1000
      }
      if (v.v2 && xoa != null) them.push({ t: ms(xoa) + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: "Sự cố đã được cắt trước khi hết thời gian trễ của 21" })
    }
    const kq = chay51(s, { i: (t) => (t < T_F ? I_LECH : xoa != null && t >= xoa ? I_LECH : iF), tHet: T_F + 2 })
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten} lúc ${fmt(T_F * 1000, 0)} ms: dòng máy phát khoảng ${fmt(f.n[0] * 100, 0)} % IB; các nhánh tăng như nhau nên dòng qua 21TA0 chỉ tăng lên khoảng ${fA(iF)} A`, 0)
    phat(kq, them, 3, () => ghi("51GN", "KHÔNG TÁC ĐỘNG", "grey", `Dòng qua 21TA0 khoảng ${fA(iF)} A nhỏ hơn ngưỡng ${fA(s.a)} A: ngắn mạch ngoài các nhánh không làm 51GN cắt nhầm`, Math.round(kq.tHet * 1000)))
  }

  /* Bơm thử: dòng thứ cấp vào kênh 21TA0 */
  const iBom = () => m.A * s.ct
  const bom = () => {
    moi(); m.sc = null
    const I = iBom()
    const kq = chay51(s, { i: (_t, mo) => (mo != null ? 0 : I), tHet: 1.5, bom: true })
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm ${fmt(m.A, 3)} A vào kênh 21TA0 (tương đương ${fA(I)} A sơ cấp)`, 0)
    phat(kq, [], 2, () => { if (kq.tCat == null) ghi("51GN", "KHÔNG TÁC ĐỘNG", "grey", `${fmt(m.A, 3)} A nhỏ hơn ngưỡng ${fmt(aTh51(s, s.a), 2)} A`, 1500) })
  }
  const thoi = () => {
    const chuaCat = m.dangChay && m.kq?.tCat == null && m.events.some((e) => e.ev === "KHỞI ĐỘNG" && e.src === "51GN") && !m.events.some((e) => e.ev === "TRỞ VỀ" && e.src === "51GN")
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng", bayGio())
    if (chuaCat) ghi("51GN", "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
  }
  const nhap = (t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m.A = Math.max(0, Math.min(20, Math.round(x * 1000) / 1000)); m.sc = null }
    ve()
  }
  const DIEM = [
    { A: 2.4, g: "2,4 A nhỏ hơn 2,5 A: không cắt" },
    { A: 2.5, g: "2,5 A bằng ngưỡng: cắt (biên bản: tác động 2,5 A, 0,04 s)" },
    { A: 5, g: "5 A: cắt" },
  ]
  const lamLai = () => { moi(); m.sc = null; ve() }
  const doiNhanh = (k: number) => { if (m.dangChay) return; m.nhanh = k; if (m.sc === "19") chon19(); else ve() }
  const doiVong = (n: number) => { if (m.dangChay) return; m.n = n; if (m.sc === "19") chon19(); else ve() }

  const troi = m.kq ? m.troi : null
  const nay = m.kq && troi != null ? mauLuc51(m.kq, troi) : null
  const iNay = nay?.i ?? (m.sc ? I_LECH : iBom())
  const daCat = m.events.some((e) => e.src === "51GN" && e.ev === "CẮT")
  const dangKD = (() => { let a = false; for (const e of m.events) if (e.src === "51GN") { if (e.ev === "KHỞI ĐỘNG") a = true; else if (e.ev === "TRỞ VỀ") a = false } return a })()
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const v19 = vongCat(s, m.nhanh)
  const i19 = iChap(m.n, m.nhanh)
  const coSuCo = (m.sc === "19" || m.sc === "20") && m.events.some((e) => e.ev === "SỰ CỐ") && (m.dangChay || m.kq != null)
  const trangThai = daCat ? { t: "Đã cắt", c: "bg-red-600 text-white" } : dangKD && m.dangChay ? { t: "Khởi động", c: "bg-amber-400 text-amber-950" }
    : coSuCo && iNay > I_LECH * 2 ? { t: "Có sự cố · 51GN không thấy", c: "bg-amber-100 text-amber-900" } : { t: "Bình thường", c: "bg-slate-200 text-slate-800" }
  const la19 = m.sc === "19", la20 = m.sc === "20"

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "51GN" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
          </div>
          <Button size="sm" variant="outline" className="h-7 shrink-0" onClick={lamLai} title="Đưa sơ đồ, máy cắt, đồ thị và nhật ký về ban đầu"><RotateCcw className="size-4" />Làm lại</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={la19 || la20 ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="51GN"
              diemThem={[
                { so: "19", cho: "mf", dy: -30, on: la19, bam: chon19, ten: SC19 },
                { so: "20", cho: "mf", on: la20, bam: chon20, ten: SC20 },
              ]} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn tình huống</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="51GN" />
            </div>
            <div className="space-y-1">
              <button type="button" onClick={chon19}
                className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", la19 && "o-chon border-red-600 bg-red-50")}>
                <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", i19 >= s.a ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>19</span>
                <span className="min-w-0 flex-1 truncate">{SC19}</span>
                <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{fA(i19)} A</span>
                <span className={cn("text-[12px]", i19 >= s.a ? "rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-800" : "rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-900")}>{i19 >= s.a ? `cắt ${fmt(tCat51(s) * 1000, 0)} ms` : "không cắt · nguy hiểm"}</span>
              </button>
              <div className="space-y-2 rounded-lg border border-dashed px-3 py-2">
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="text-muted-foreground">Nhánh bị chập (pha A):</span>
                  <div className="inline-flex h-8 overflow-hidden rounded-lg border">
                    {[1, 2, 3].map((k) => (
                      <button key={k} type="button" disabled={m.dangChay} onClick={() => doiNhanh(k)}
                        className={cn("px-3 text-[13px] not-first:border-l disabled:opacity-60", m.nhanh === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>Nhánh {k}</button>
                    ))}
                  </div>
                  <span className="text-[12px] text-muted-foreground">{m.nhanh === NHANH_TI ? "nối N3 (có 21TA0): TI thấy toàn bộ dòng" : `nối N${m.nhanh}: dòng chia đôi, 21TA0 thấy một nửa`}</span>
                </div>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-28 shrink-0 text-muted-foreground">Số vòng bị chập</span>
                  <Slider min={1} max={VONG} step={1} value={[m.n]} disabled={m.dangChay} onValueChange={(v) => doiVong(v[0])} className="flex-1" />
                  <span className="w-20 shrink-0 text-right font-mono tabular-nums">{m.n} / {VONG}</span>
                </div>
                <p className="t-ghichu">Nhánh {m.nhanh}: 51GN cắt từ {v19 ?? "—"} vòng trở lên. Ngưỡng ước lượng khoảng 5–10 vòng (5 vòng ở nhánh nối N3, 10 vòng ở nhánh khác); thực tế còn tùy vị trí thanh dẫn trong rãnh.</p>
              </div>
              <button type="button" onClick={chon20}
                className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", la20 && "o-chon border-red-600 bg-red-50")}>
                <span className="flex size-6 shrink-0 items-center justify-center so-sc rounded-full border-2 border-red-600 text-[12px] font-bold text-red-600">20</span>
                <span className="min-w-0 flex-1 truncate">{SC20}</span>
                <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{fA(iTh20())} A</span>
                <span className="nhan-kq rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">cắt {fmt(tCat51(s) * 1000, 0)} ms</span>
              </button>
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{fA(iNgoai(f.n[0] * 7331))} A</span>
                  <span className="text-[12px] text-muted-foreground">không tác động</span>
                </button>
              ))}
              <p className="t-ghichu">Số bên phải: dòng qua 21TA0 (A sơ cấp, ước lượng).</p>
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
                <Badge className={cn("text-[13px]", trangThai.c)}>{trangThai.t}</Badge>
                <span className="tabular-nums">I qua 21TA0 <span className="font-mono">{fA(iNay)} A</span> ({fmt(aTh51(s, iNay), 3)} A thứ cấp)
                  {troi != null && <> · <span className="font-mono">{fmt(troi, 2)} s</span></>}</span>
              </div>
              <CuonNgang s={s} sc={m.sc} nhanh={m.nhanh} n={m.n} iNay={iNay} chay={m.kq != null} />
              <DoThi51 s={s} kq={m.kq} troi={troi} tMax={m.kq ? m.tMax : 2} xem={m.kq ? null : iBom()} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, dòng thứ cấp vào kênh 21TA0)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm mẫu:</span>
                  {DIEM.map((d) => (
                    <button key={d.A} type="button" disabled={m.dangChay} onClick={() => { m.A = d.A; lamLai() }} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{fmt(d.A, 1)} A</button>
                  ))}
                </div>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2 text-[14px]">
                  <label className="min-w-0 space-y-1">
                    <span className="block text-center text-[13px] text-muted-foreground">Dòng bơm</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"A" + m.A} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.A, 3)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhap(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhap((e.target as HTMLInputElement).value) }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">A</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" className="h-9" onClick={thoi}>Dừng</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">{fmt(m.A, 3)} A × {fA(s.ct)} = {fA(iBom())} A sơ cấp · ngưỡng cắt <span className="font-mono">{fmt(aTh51(s, s.a), 2)} A</span> ({fA(s.a)} A sơ cấp) · thời gian cài {fmt(s.t, 0)} s, thực đo {fmt(s.tThuc, 2)} s.</p>
              </section>
              {la19 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">19. {SC19}.</b> Mỗi vòng khoảng {fA(U_VONG)} V. Chập {m.n} vòng ở nhánh {m.nhanh} làm nhánh đó yếu đi khoảng {fA(U_VONG * m.n)} V so với hai nhánh còn lại, đẩy dòng chạy vòng qua thanh dẫn trung tính: 21TA0 thấy khoảng {fA(i19)} A{m.nhanh === NHANH_TI ? "" : " (chỉ một nửa, vì dòng chia đôi về N1/N2 và N3)"}.{" "}
                {i19 >= s.a ? `Vượt ${fA(s.a)} A: 51GN cắt MC 901, MC FCB và dừng máy sau ${fmt(tCat51(s) * 1000, 0)} ms.` : `Chưa tới ${fA(s.a)} A nên 51GN không cắt. Dòng trong chính các vòng bị chập lại rất lớn: chỗ chập nóng cháy và sẽ lan rộng; khi chập thêm vòng thì 51GN cắt, khi chạm vỏ rãnh thì 64S cắt.`}
                {" "}87G không thấy vì dòng vào và dòng ra mỗi pha vẫn bằng nhau. Số liệu là ước lượng.</p>}
              {la20 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">20. {SC20}.</b> Dây quấn hai lớp: mỗi rãnh có thanh trên và thanh dưới, có thể thuộc hai nhánh khác nhau của cùng pha. Hỏng cách điện giữa hai thanh (nhánh {TH20.nTren} vòng {TH20.vTren}, nhánh {TH20.nDuoi} vòng {TH20.vDuoi}) nối tắt hai điểm lệch nhau {Math.abs(TH20.vTren - TH20.vDuoi)} vòng (khoảng {fA(U_VONG * Math.abs(TH20.vTren - TH20.vDuoi))} V): dòng qua 21TA0 khoảng {fA(iTh20())} A, 51GN cắt sau {fmt(tCat51(s) * 1000, 0)} ms. 87G không thấy. Nếu hai thanh thuộc hai pha khác nhau thì là ngắn mạch giữa hai pha, 87G cắt. Số liệu là ước lượng.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Dòng máy phát khoảng {fmt(fault.n[0] * 100, 0)} % IB nhưng ba nhánh mỗi pha tăng như nhau, nên dòng qua 21TA0 chỉ tăng từ {fA(I_LECH)} A lên khoảng {fA(iNgoai(fault.n[0] * 7331))} A (do các nhánh không hoàn toàn cân bằng). 51GN không tác động. Đây là lý do ngưỡng phải đặt cao hơn dòng lệch lúc ngắn mạch ngoài.{fault.id === "1" || fault.id === "2" ? " Mô phỏng coi ngắn mạch ở chỗ các nhánh còn cân bằng; thực tế sự cố trong cuộn dây có thể làm 51GN tác động tùy vị trí." : ""}</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS51.map((L) => {
                  const on = m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; m.lampsOn.delete("COI"); ghi("Người học", "XÁC NHẬN", "grey", "Tắt còi, đèn chuyển sáng cố định") }}>Xác nhận</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.dangChay} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu") }}>Giải trừ đèn</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">51GN cắt MC 901 (GCB), MC FCB, dừng máy và gửi tín hiệu. Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Ngưỡng I&gt;</TableCell><TableCell>I &gt; {fA(s.a)} A</TableCell><TableCell className="font-mono">{fA(s.a)} A</TableCell><TableCell className="font-mono">{fmt(aTh51(s, s.a), 2)} A</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian</TableCell><TableCell colSpan={3} className="font-mono">cài {fmt(s.t, 0)} s · thực đo {fmt(s.tThuc, 2)} s (mô phỏng dùng {fmt(tCat51(s) * 1000, 0)} ms) · cắt MC 901, MC FCB, dừng máy, tín hiệu</TableCell></TableRow>
                  <TableRow><TableCell>TI</TableCell><TableCell colSpan={3} className="font-mono">21TA0 (G TRANSVERSE) {fA(s.ct)}/1 A 5P20, trên đường nối điểm trung tính N3</TableCell></TableRow>
                  <TableRow><TableCell>Biên bản thử</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">đo lường: bơm 1 A hiển thị 999,5 A (sai số −0,05 %) · tác động 2,5 A, 0,04 s · trip GCB, FCB, Shutdown, Signal: tốt</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>Cuộn stato và ước lượng</TableHead><TableHead>Giá trị</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Dây quấn (bản vẽ DEC-DFEM-DN4-G007)</TableCell><TableCell className="font-mono">24 cực · 324 rãnh · q = 4½ · 3 nhánh song song · hai lớp · 1 vòng/bối → {VONG} vòng/nhánh</TableCell></TableRow>
                  <TableRow><TableCell>Áp mỗi vòng</TableCell><TableCell className="font-mono">≈ {fA(U_VONG)} V (9 093 V / {VONG})</TableCell></TableRow>
                  <TableRow><TableCell>Dòng qua 21TA0 mỗi vòng chập</TableCell><TableCell className="font-mono">≈ {fA(K_VONG)} A (nhánh nối N3) · ≈ {fA(K_VONG / 2)} A (nhánh khác)</TableCell></TableRow>
                  <TableRow><TableCell>Ngưỡng theo số vòng</TableCell><TableCell className="font-mono">nhánh 3: {vongCat(s, 3) ?? "—"} vòng · nhánh 1, 2: {vongCat(s, 1) ?? "—"} vòng</TableCell></TableRow>
                  <TableRow><TableCell>Dòng lệch lúc bình thường</TableCell><TableCell className="font-mono">{fA(I_LECH)} A (giả định)</TableCell></TableRow>
                  <TableRow><TableCell>Ngắn mạch ngoài</TableCell><TableCell className="font-mono">dòng lệch ≈ {fA(I_LECH)} A + 0,8 % dòng máy phát (giả định)</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Hệ số dòng mỗi vòng chập chọn để ngưỡng ứng với 5 vòng ở nhánh nối N3 (người dùng chọn); thực tế tùy điện kháng nhánh và vị trí thanh dẫn trong rãnh, có thể từ khoảng 5 đến 10 vòng. Khi lấy được dòng "G TRANSVERSE" lúc tổ máy phát bình thường thì thay số dòng lệch giả định.
                Nguồn: {s.nguon}.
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
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Bấm một tình huống hoặc bơm thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i} className={hangSuKien(e.ev)}>
                    <TableCell className="text-center font-mono tabular-nums text-(--chu-phu)"><span className="inline-block w-14 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
                    <TableCell><NhanSuKien ev={e.ev} /></TableCell>
                    <TableCell className="whitespace-normal text-(--chu-phu)">{e.det}</TableCell>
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
