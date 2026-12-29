// GĐ31 xem thử – các khung mới của đợt 2 (hòa lưới, điều khiển Q) chạy bằng số liệu giả.
// Khi xây GĐ31 thật, phần tính sẽ chuyển vào kichTuMoHinh.ts.
import { ChevronUp, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

const XD = 1.0, XQ = 0.6147, XE = 0.18, SB = 200, PMAX = 0.85
const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })

/** sức điện động ngang trục (cực lồi) tại đầu cực U = 1 */
function sdd(P: number, Q: number, U = 1) {
  const ir = P / U, ii = -Q / U
  const er = U - XQ * ii, ei = XQ * ir
  const d = Math.atan2(ei, er), phi = Math.atan2(ii, ir)
  const I = Math.hypot(ir, ii)
  return Math.hypot(er, ei) + (XD - XQ) * I * Math.sin(d - phi)
}

/** đường cong giới hạn (Q, P) theo đơn vị tương đối */
function duongGioiHan() {
  const stator: [number, number][] = [], rotor: [number, number][] = [], ldThuyet: [number, number][] = [], thucTe: [number, number][] = []
  for (let a = -90; a <= 90; a += 2) { const r = (a * Math.PI) / 180; stator.push([Math.sin(r), Math.cos(r)]) }
  const eDm = sdd(0.85, 0.527)
  for (let P = 0; P <= 1.0; P += 0.02) {
    let lo = -0.5, hi = 1.5
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (sdd(P, m) > eDm) hi = m; else lo = m }
    if (lo * lo + P * P <= 1.0005) rotor.push([lo, P])
  }
  // ổn định: P(δ) = E/Xd sinδ + ½(1/Xq − 1/Xd) sin2δ
  const k2 = 0.5 * (1 / XQ - 1 / XD)
  const pd = (E: number, d: number) => (E / XD) * Math.sin(d) + k2 * Math.sin(2 * d)
  const qd = (E: number, d: number) => (E / XD) * Math.cos(d) - (Math.sin(d) ** 2 / XQ + Math.cos(d) ** 2 / XD)
  for (let E = 0; E <= 1.6; E += 0.04) {
    let dm = 0, pm = -1
    for (let d = 0; d <= Math.PI / 2; d += 0.002) { const p = pd(E, d); if (p > pm) { pm = p; dm = d } }
    ldThuyet.push([qd(E, dm), pm])
    const muc = 0.9 * pm
    let d2 = 0
    for (let d = 0; d <= dm; d += 0.002) { if (pd(E, d) >= muc) { d2 = d; break } }
    thucTe.push([qd(E, d2), muc])
  }
  return { stator, rotor, ldThuyet, thucTe }
}
const GH = duongGioiHan()

/** điểm làm việc khi AVR giữ đầu cực ut (đvtđ) nối lưới ug (đvtđ) với công suất P (đvtđ) */
export function diemLamViec(ut: number, ug: number, P: number) {
  const d = Math.asin(Math.min(1, (P * XE) / (ut * ug)))
  const Q = (ut * ut - ut * ug * Math.cos(d)) / XE
  return { Q, ie: 785 * ut + 881 * (sdd(P, Q, ut) - ut), i: (Math.hypot(P, Q) / ut) * 7331 }
}

export function canhBao(P: number, Q: number, ie: number, i: number) {
  const ds: string[] = []
  if (ie > 1430) ds.push(`Vượt giới hạn phát nóng rotor: Ie ${so(ie, 0)} A > 1430 A`)
  if (i > 7331) ds.push(`Vượt giới hạn phát nóng stator: I ${so(i, 0)} A > 7331 A`)
  // ổn định thực tế: so Q với đường cong tại cùng P
  const tt = [...GH.thucTe].sort((a, b) => a[1] - b[1])
  for (let k = 1; k < tt.length; k++) {
    const [q0, p0] = tt[k - 1], [q1, p1] = tt[k]
    if (P >= p0 && P <= p1) { const ql = q0 + ((q1 - q0) * (P - p0)) / (p1 - p0 || 1); if (Q < ql) ds.push("Vượt giới hạn ổn định thực tế (dư 10 %)"); break }
  }
  return ds
}

export function BieuDoPQ({ P, Q, ie, i }: { P: number; Q: number; ie: number; i: number }) {
  const W = 350, H = 300, L = 30, R = 14, TP = 18, B = 34
  const x = (q: number) => L + ((q + 1.1) / 2.2) * (W - L - R)
  const y = (p: number) => TP + (1 - p / 1.1) * (H - TP - B)
  const duong = (ds: [number, number][]) => ds.filter(([q, p]) => q >= -1.1 && q <= 1.1 && p >= 0 && p <= 1.1)
    .map(([q, p], k) => `${k ? "L" : "M"}${x(q).toFixed(1)},${y(p).toFixed(1)}`).join(" ")
  const cb = canhBao(P / SB, Q / SB, ie, i)
  const mau = cb.length ? "#dc2626" : "#16a34a"
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ P–Q">
      {[-1, -0.5, 0, 0.5, 1].map((q) => (
        <g key={q}>
          <line x1={x(q)} x2={x(q)} y1={TP} y2={H - B} stroke={q === 0 ? "#94a3b8" : "#F1F5F9"} />
          <text x={x(q)} y={H - B + 14} textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">{so(q * SB, 0)}</text>
        </g>
      ))}
      {[0.25, 0.5, 0.75, 1].map((p) => (
        <g key={p}>
          <line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke="#F1F5F9" />
          <text x={L - 4} y={y(p) + 4} textAnchor="end" className="fill-(--chu-nhat) text-[11px]">{so(p * SB, 0)}</text>
        </g>
      ))}
      <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="#94a3b8" />
      <text x={L} y={TP - 5} className="fill-(--chu-phu) text-[11px]">P (MW)</text>
      <text x={W - R} y={H - 4} textAnchor="end" className="fill-(--chu-phu) text-[11px]">Q (MVAr) · phát →</text>
      <text x={L + 2} y={H - 4} className="fill-(--chu-phu) text-[11px]">← nhận</text>
      <path d={duong(GH.stator)} fill="none" stroke="#1D5FBF" strokeWidth="1.8" />
      <path d={duong(GH.rotor)} fill="none" stroke="#b45309" strokeWidth="1.8" />
      <path d={duong(GH.ldThuyet)} fill="none" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
      <path d={duong(GH.thucTe)} fill="none" stroke="#7c3aed" strokeWidth="1.8" />
      <line x1={x(-1.1)} x2={x(1.1)} y1={y(PMAX)} y2={y(PMAX)} stroke="#0f766e" strokeWidth="1.5" strokeDasharray="6 3" />
      <text x={x(1.08)} y={y(PMAX) - 4} textAnchor="end" className="fill-[#0f766e] text-[10px]">tuabin 170 MW</text>
      <text x={x(0.62)} y={y(0.98)} className="fill-[#1D5FBF] text-[10px]">stator</text>
      <text x={x(0.5)} y={y(0.2)} textAnchor="end" className="fill-[#b45309] text-[10px]">rotor</text>
      <text x={x(-1.02)} y={y(1.06)} className="fill-[#7c3aed] text-[10px]">ổn định thực tế</text>
      <circle cx={x(Q / SB)} cy={y(P / SB)} r="6" fill={mau} stroke="#fff" strokeWidth="2" />
      <text x={Math.min(x(Q / SB) + 9, W - R - 110)} y={y(P / SB) + 16} className="fill-(--chu) text-[12px] font-semibold">{so(P, 0)} MW · {so(Q, 0)} MVAr</text>
    </svg>
  )
}

/** đồng bộ kế: kim quay theo góc lệch */
export function DongBoKe({ goc, dU, dF, du }: { goc: number; dU: number; dF: number; du: boolean }) {
  const r = (goc * Math.PI) / 180
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 100 100" className="size-24 shrink-0" role="img" aria-label="Đồng bộ kế">
        <circle cx="50" cy="50" r="44" fill="#fff" stroke="#94a3b8" strokeWidth="2" />
        <path d="M50 50 L28 11.9 A44 44 0 0 1 72 11.9 Z" fill="#dcfce7" />
        {Array.from({ length: 12 }, (_, k) => { const a = (k * 30 * Math.PI) / 180; return <line key={k} x1={50 + 38 * Math.sin(a)} y1={50 - 38 * Math.cos(a)} x2={50 + 44 * Math.sin(a)} y2={50 - 44 * Math.cos(a)} stroke="#94a3b8" /> })}
        <text x="50" y="30" textAnchor="middle" className="fill-(--chu-nhat) text-[8px]">0°</text>
        <text x="80" y="54" textAnchor="middle" className="fill-(--chu-nhat) text-[7px]">nhanh</text>
        <text x="20" y="54" textAnchor="middle" className="fill-(--chu-nhat) text-[7px]">chậm</text>
        <line x1="50" y1="50" x2={50 + 36 * Math.sin(r)} y2={50 - 36 * Math.cos(r)} stroke="#dc2626" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="50" r="3.5" fill="#334155" />
      </svg>
      <div className="min-w-0 flex-1 space-y-1 text-[13px]">
        <div className="flex justify-between"><span className="text-(--chu-phu)">Lệch áp</span><span className="font-mono tabular-nums">{so(dU)} % <span className="text-(--chu-nhat)">≤ 10</span></span></div>
        <div className="flex justify-between"><span className="text-(--chu-phu)">Lệch tần số</span><span className="font-mono tabular-nums">{so(dF, 2)} Hz <span className="text-(--chu-nhat)">≤ 0,25</span></span></div>
        <div className="flex justify-between"><span className="text-(--chu-phu)">Góc</span><span className="font-mono tabular-nums">{so(((goc % 360) + 540) % 360 - 180, 0)}° <span className="text-(--chu-nhat)">≤ 30</span></span></div>
        <div className="flex items-center gap-2 pt-0.5">
          <span className={cn("size-3 rounded-[2px] border", du ? "border-transparent bg-green-600" : "border-slate-300 bg-slate-100")} />
          <span className={du ? "text-(--chu)" : "text-(--chu-nhat)"}>ĐỦ ĐIỀU KIỆN</span>
        </div>
      </div>
    </div>
  )
}

/** P settings ▲▼ của khối GOVERNOR */
export function PSettings({ pDat, p, doi }: { pDat: number; p: number; doi: (d: number) => void }) {
  const nut = "grid h-4 w-7 place-items-center border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-200"
  const o = "flex items-center justify-between gap-2 rounded-md border border-(--khung-vien) bg-(--khung-nen) px-2.5 py-1 text-[13px]"
  return (
    <>
      <div className={o}><span className="text-(--chu-phu)">Active power P</span><span className="font-mono tabular-nums">{so(p)} <span className="text-(--chu-nhat)">MW</span></span></div>
      <div className="flex items-center gap-2">
        <div className={cn(o, "flex-1")}><span className="text-(--chu-phu)">P settings</span><span className="font-mono tabular-nums">{so(pDat, 0)} <span className="text-(--chu-nhat)">MW</span></span></div>
        <div className="flex flex-col">
          <button onClick={() => doi(5)} className={cn(nut, "rounded-t")} aria-label="Tăng P"><ChevronUp className="size-3.5" /></button>
          <button onClick={() => doi(-5)} className={cn(nut, "rounded-b border-t-0")} aria-label="Giảm P"><ChevronDown className="size-3.5" /></button>
        </div>
      </div>
    </>
  )
}
