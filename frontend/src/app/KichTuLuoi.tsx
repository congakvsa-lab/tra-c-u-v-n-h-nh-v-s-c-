// GĐ31 – các khung của đợt 2 (hòa lưới, điều khiển Q): biểu đồ P–Q, đồng bộ kế, P settings.
// Mọi tính toán ở kichTuMoHinh.ts.
import { useMemo, useRef, useState } from "react"
import { ChevronUp, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { qpGioiHan, sucDienDong, type TrangThaiKT, type TriSoKT } from "./kichTuMoHinh"

const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })

/** đường cong giới hạn (Q, P) theo đơn vị tương đối, ở điện áp đầu cực định mức */
function duongGioiHan(ts: TriSoKT) {
  const stator: [number, number][] = [], rotor: [number, number][] = [], ldThuyet: [number, number][] = [], thucTe: [number, number][] = []
  for (let a = -90; a <= 90; a += 2) { const r = (a * Math.PI) / 180; stator.push([Math.sin(r), Math.cos(r)]) }
  // phát nóng rotor: sức điện động ứng với dòng kích từ định mức (Ie = Ie không tải + heSoIe·(E − 1))
  const ieKT = ts.dacTinh.find(([u]) => u === 100)?.[1] ?? 785
  const eDm = 1 + (ts.ieDm - ieKT) / ts.heSoIe
  for (let P = 0; P <= 1.0001; P += 0.02) {
    let lo = -0.5, hi = 1.5
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (sucDienDong(ts, P, m, 1) > eDm) hi = m; else lo = m }
    if (lo * lo + P * P <= 1.0005) rotor.push([lo, P])
  }
  // ổn định: P(δ) = E/Xd·sinδ + ½(1/Xq − 1/Xd)·sin2δ; thực tế dư 10 %
  const k2 = 0.5 * (1 / ts.xq - 1 / ts.xd)
  const pd = (E: number, d: number) => (E / ts.xd) * Math.sin(d) + k2 * Math.sin(2 * d)
  const qd = (E: number, d: number) => (E / ts.xd) * Math.cos(d) - (Math.sin(d) ** 2 / ts.xq + Math.cos(d) ** 2 / ts.xd)
  for (let E = 0; E <= 1.6; E += 0.04) {
    let dm = 0, pm = -1
    for (let d = 0; d <= Math.PI / 2; d += 0.002) { const p = pd(E, d); if (p > pm) { pm = p; dm = d } }
    ldThuyet.push([qd(E, dm), pm])
    let d2 = 0
    for (let d = 0; d <= dm; d += 0.002) { if (pd(E, d) >= 0.9 * pm) { d2 = d; break } }
    thucTe.push([qd(E, d2), 0.9 * pm])
  }
  // GĐ32: đường các bộ giới hạn (stator 1401, dòng kích từ 1301) ở điện áp định mức
  const stator105: [number, number][] = [], rotor110: [number, number][] = []
  const r105 = ts.ghITh / 100
  for (let a = -90; a <= 90; a += 2) { const r = (a * Math.PI) / 180; stator105.push([r105 * Math.sin(r), r105 * Math.cos(r)]) }
  const e110 = 1 + ((ts.ghIeTh / 100) * ts.ieDm - ieKT) / ts.heSoIe
  for (let P = 0; P <= 1.0501; P += 0.02) {
    let lo = -0.5, hi = 1.5
    for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (sucDienDong(ts, P, m, 1) > e110) hi = m; else lo = m }
    if (lo * lo + P * P <= r105 * r105 + 0.0005) rotor110.push([lo, P])
  }
  return { stator, rotor, ldThuyet, thucTe, stator105, rotor110 }
}

export function BieuDoPQ({ s, ts }: { s: TrangThaiKT; ts: TriSoKT }) {
  const GH = useMemo(() => duongGioiHan(ts), [ts])
  const SB = ts.sDm, PMAX = ts.pMax / ts.sDm
  const W = 350, H = 300, L = 30, R = 14, TP = 18, B = 34
  const x = (q: number) => L + ((q + 1.1) / 2.2) * (W - L - R)
  const y = (p: number) => TP + (1 - p / 1.1) * (H - TP - B)
  const duong = (ds: [number, number][]) => ds.filter(([q, p]) => q >= -1.1 && q <= 1.1 && p >= 0 && p <= 1.1)
    .map(([q, p], k) => `${k ? "L" : "M"}${x(q).toFixed(1)},${y(p).toFixed(1)}`).join(" ")
  const mau = s.canhBao.length ? "var(--kt-dc2626)" : "var(--kt-16a34a)"
  // đường thiếu kích từ Q(P) theo điện áp đầu cực lúc này (đường của hãng nhân bình phương điện áp)
  const utQP = s.mc901 ? s.u / 100 : 1
  const qp = useMemo(() => Array.from({ length: 21 }, (_, k) => [qpGioiHan(ts, k / 20, utQP), k / 20] as [number, number]), [ts, utQP])
  const CAM = "var(--kt-ea580c)"
  const nen = (dang: boolean, m: string) => (dang ? { stroke: CAM, strokeWidth: 3 } : { stroke: m, strokeWidth: 1.3 })
  const P = s.pe, Q = s.q
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Biểu đồ P–Q">
        {[-1, -0.5, 0, 0.5, 1].map((q) => (
          <g key={q}>
            <line x1={x(q)} x2={x(q)} y1={TP} y2={H - B} stroke={q === 0 ? "var(--kt-94a3b8)" : "var(--kt-f1f5f9)"} />
            <text x={x(q)} y={H - B + 14} textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">{so(q * SB, 0)}</text>
          </g>
        ))}
        {[0.25, 0.5, 0.75, 1].map((p) => (
          <g key={p}>
            <line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke="var(--kt-f1f5f9)" />
            <text x={L - 4} y={y(p) + 4} textAnchor="end" className="fill-(--chu-nhat) text-[11px]">{so(p * SB, 0)}</text>
          </g>
        ))}
        <line x1={L} x2={W - R} y1={y(0)} y2={y(0)} stroke="var(--kt-94a3b8)" />
        <text x={L} y={TP - 5} className="fill-(--chu-phu) text-[11px]">P (MW)</text>
        <text x={W - R} y={H - 4} textAnchor="end" className="fill-(--chu-phu) text-[11px]">Q (MVAr) · phát →</text>
        <text x={L + 2} y={H - 4} className="fill-(--chu-phu) text-[11px]">← nhận</text>
        <path d={duong(GH.stator)} fill="none" stroke="var(--kt-1d5fbf)" strokeWidth="1.8" />
        <path d={duong(GH.rotor)} fill="none" stroke="var(--kt-b45309)" strokeWidth="1.8" />
        <path d={duong(GH.ldThuyet)} fill="none" stroke="var(--kt-64748b)" strokeWidth="1.2" strokeDasharray="4 3" />
        <path d={duong(GH.thucTe)} fill="none" stroke="var(--kt-7c3aed)" strokeWidth="1.8" />
        <path d={duong(GH.stator105)} fill="none" {...nen(s.ghDang.s, "var(--kt-1d5fbf)")} strokeDasharray="2 2.5" />
        <path d={duong(GH.rotor110)} fill="none" {...nen(s.ghDang.r, "var(--kt-b45309)")} strokeDasharray="2 2.5" />
        <path d={duong(qp)} fill="none" {...nen(s.ghDang.u, "var(--kt-0e7490)")} strokeDasharray="5 2.5" />
        <line x1={x(-1.1)} x2={x(1.1)} y1={y(PMAX)} y2={y(PMAX)} stroke="var(--kt-15803d)" strokeWidth="1.5" strokeDasharray="6 3" />
        {s.mc901 && (
          <>
            <circle cx={x(Q / SB)} cy={y(P / SB)} r="6" fill={mau} stroke="#fff" strokeWidth="2" />
            {/* số của điểm làm việc ghi ở góc trên bên phải, ngoài vùng vẽ, để không che đường đặc tính */}
            <circle cx={W - R - 4} cy={TP - 9} r="4" fill={mau} />
            <text x={W - R - 12} y={TP - 5} textAnchor="end" className="fill-(--chu) text-[12px] font-semibold">{so(P, 0)} MW · {so(Q, 0)} MVAr</text>
          </>
        )}
        {!s.mc901 && <text x={x(0)} y={y(0.5)} textAnchor="middle" className="fill-(--chu-nhat) text-[12px]">Chưa hòa lưới (901 mở)</text>}
      </svg>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 px-1 text-[11.5px] text-(--chu-phu)">
        {([["var(--kt-1d5fbf)", "Phát nóng stator", ""], ["var(--kt-b45309)", "Phát nóng rotor", ""], ["var(--kt-7c3aed)", "Ổn định thực tế (dư 10 %)", ""], ["var(--kt-64748b)", "Ổn định lý thuyết", "4 3"], ["var(--kt-15803d)", `Tuabin ${so(ts.pMax, 0)} MW`, "6 3"], ["var(--kt-1d5fbf)", `Giới hạn stator ${so(ts.ghITh, 0)} %`, "2 2.5"], ["var(--kt-b45309)", `Giới hạn dòng kích từ ${so(ts.ghIeTh, 0)} %`, "2 2.5"], ["var(--kt-0e7490)", "Giới hạn thiếu kích từ Q(P)", "5 2.5"], [CAM, "Bộ đang giới hạn", ""]] as const).map(([m, t, g]) => (
          <span key={t} className="flex items-center gap-1.5"><svg width="16" height="4"><line x1="0" x2="16" y1="2" y2="2" stroke={m} strokeWidth="2" strokeDasharray={g || undefined} /></svg>{t}</span>
        ))}
      </div>
      {s.canhBao.length > 0 && (
        <ul className="mt-1 space-y-0.5 text-[12.5px] text-red-700">{s.canhBao.map((c) => <li key={c}>⚠ {c}</li>)}</ul>
      )}
    </div>
  )
}

/** đồng bộ kế: kim quay theo góc lệch */
export function DongBoKe({ goc, dU, dF, du, ts }: { goc: number; dU: number; dF: number; du: boolean; ts: TriSoKT }) {
  const r = (goc * Math.PI) / 180
  return (
    <div className="flex items-center gap-3">
      <svg viewBox="0 0 100 100" className="size-24 shrink-0" role="img" aria-label="Đồng bộ kế">
        <circle cx="50" cy="50" r="44" fill="#fff" stroke="var(--kt-94a3b8)" strokeWidth="2" />
        <path d="M50 50 L28 11.9 A44 44 0 0 1 72 11.9 Z" fill="var(--kt-dcfce7)" />
        {Array.from({ length: 12 }, (_, k) => { const a = (k * 30 * Math.PI) / 180; return <line key={k} x1={50 + 38 * Math.sin(a)} y1={50 - 38 * Math.cos(a)} x2={50 + 44 * Math.sin(a)} y2={50 - 44 * Math.cos(a)} stroke="var(--kt-94a3b8)" /> })}
        <text x="50" y="30" textAnchor="middle" className="fill-(--chu-nhat) text-[8px]">0°</text>
        <text x="80" y="54" textAnchor="middle" className="fill-(--chu-nhat) text-[7px]">nhanh</text>
        <text x="20" y="54" textAnchor="middle" className="fill-(--chu-nhat) text-[7px]">chậm</text>
        <line x1="50" y1="50" x2={50 + 36 * Math.sin(r)} y2={50 - 36 * Math.cos(r)} stroke="var(--kt-dc2626)" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="50" r="3.5" fill="var(--kt-334155)" />
      </svg>
      <div className="min-w-0 flex-1 space-y-1 text-[13px]">
        <div className="flex justify-between"><span className="text-(--chu-phu)">Lệch áp</span><span className="font-mono tabular-nums">{so(dU)} %</span></div>
        <div className="flex justify-between"><span className="text-(--chu-phu)">Lệch tần số</span><span className="font-mono tabular-nums">{so(dF, 2)} Hz</span></div>
        <div className="flex justify-between"><span className="text-(--chu-phu)">Góc</span><span className="font-mono tabular-nums">{so(((goc % 360) + 540) % 360 - 180, 0)}°</span></div>
        <div className="flex items-center gap-2 pt-0.5">
          <span className={cn("size-3 rounded-[2px] border", du ? "border-transparent bg-green-600" : "border-slate-300 bg-slate-100")} />
          <span className={du ? "text-(--chu)" : "text-(--chu-nhat)"}>ĐỦ ĐIỀU KIỆN</span>
        </div>
        <div className="t-ghichu">Hòa khi δ ≤ {so(ts.hoaGoc, 0)}°, Δf ≤ {so(ts.hoaDf, 2)} Hz, ΔU ≤ {so(ts.hoaDu, 0)} %</div>
      </div>
    </div>
  )
}

/** P settings ▲▼ của khối GOVERNOR */
/** ô số gõ được (P settings, Q settings): bấm vào ô, gõ số, Enter hoặc bấm ra ngoài thì gửi; Esc thì bỏ */
export function OGo({ ten, gt, le = 0, dv, mo, nhan, goiY }: { ten: string; gt: number | null; le?: number; dv: string; mo: boolean; nhan: (v: number) => void; goiY: string }) {
  const [sua, setSua] = useState<string | null>(null)
  const dangGo = useRef<string | null>(null) // giữ số đang gõ, gửi một lần dù Enter hay bấm ra ngoài
  const xong = () => {
    const v = dangGo.current; dangGo.current = null
    if (v != null && v.trim() !== "") nhan(Number(v.replace(",", ".").replace("−", "-")))
    setSua(null)
  }
  return (
    <label className={cn("flex items-center justify-between gap-2 rounded-md border bg-(--khung-nen) px-2.5 py-1 text-[13px]", mo ? "border-(--kt-1d5fbf)/50 bg-card focus-within:ring-2 focus-within:ring-(--kt-1d5fbf)/30" : "border-(--khung-vien)")} title={goiY}>
      <span className="text-(--chu-phu)">{ten}</span>
      <span className="flex items-center gap-1 font-mono tabular-nums">
        {mo ? (
          <input value={sua ?? (gt == null ? "" : so(gt, le))} onFocus={(e) => { setSua(gt == null ? "" : String(Math.round(gt))); e.target.select() }}
            onChange={(e) => { dangGo.current = e.target.value; setSua(e.target.value) }} onBlur={xong}
            onKeyDown={(e) => { if (e.key === "Enter") { xong(); (e.target as HTMLInputElement).blur() } if (e.key === "Escape") { dangGo.current = null; setSua(null); (e.target as HTMLInputElement).blur() } }}
            inputMode="numeric" aria-label={ten} className="w-14 bg-transparent text-right outline-none" />
        ) : <span>{gt == null ? "—" : so(gt, le)}</span>}
        <span className="text-(--chu-nhat)">{dv}</span>
      </span>
    </label>
  )
}

export function PSettings({ pDat, p, doi, mo, nhan }: { pDat: number; p: number; doi: (d: number) => void; mo: boolean; nhan: (v: number) => void }) {
  const nut = "grid h-4 w-7 place-items-center border border-slate-300 bg-card hover:bg-slate-50 active:bg-slate-200"
  const o = "flex items-center justify-between gap-2 rounded-md border border-(--khung-vien) bg-(--khung-nen) px-2.5 py-1 text-[13px]"
  return (
    <>
      <div className={o}><span className="text-(--chu-phu)">Active power P</span><span className="font-mono tabular-nums">{so(p)} <span className="text-(--chu-nhat)">MW</span></span></div>
      <div className="flex items-center gap-2">
        <div className="flex-1"><OGo ten="P settings" gt={pDat} dv="MW" mo={mo} nhan={nhan} goiY={mo ? "Bấm vào ô, gõ số MW (0–170) rồi Enter" : "Chỉ dùng khi đã hòa lưới"} /></div>
        <div className="flex flex-col">
          <button onClick={() => doi(5)} className={cn(nut, "rounded-t")} aria-label="Tăng P"><ChevronUp className="size-3.5" /></button>
          <button onClick={() => doi(-5)} className={cn(nut, "rounded-b border-t-0")} aria-label="Giảm P"><ChevronDown className="size-3.5" /></button>
        </div>
      </div>
    </>
  )
}
