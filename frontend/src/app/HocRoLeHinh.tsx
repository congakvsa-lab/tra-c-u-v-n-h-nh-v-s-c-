// Hình vẽ của trang Học rơ le 87G: sơ đồ một sợi, đồ thị đặc tính, véc tơ, thứ tự nghịch.
import { useRef } from "react"
import { FAULTS, fmt, opLimit, vec, type DonVi, type Fault, type SoBV, type TinhSC } from "./roLe87"

const INK = "#0F172A", XANH_CT = "#2563EB", DO = "#DC2626", XANH = "#2563EB"
const Z87G = "#2563EB", Z87T = "#0D9488", Z87GT = "#9333EA"

/** Biến dòng: n vòng tròn xếp dọc, dây đi xuyên qua */
function CT({ x, y, lbl, n = 3 }: { x: number; y: number; lbl?: string; n?: number }) {
  const r = n === 3 ? 6 : 5.5, k = 2 * r - 1, c0 = (-(n - 1) / 2) * k
  return (
    <g>
      <line x1={x} y1={y + c0 - r - 2} x2={x} y2={y - c0 + r + 2} stroke={INK} strokeWidth={2} />
      {Array.from({ length: n }, (_, i) => <circle key={i} cx={x} cy={y + c0 + i * k} r={r} fill="none" stroke={XANH_CT} strokeWidth={1.8} />)}
      {lbl && <text x={x + 16} y={y + 4} fontSize={10.5} fill="#475569">{lbl}</text>}
    </g>
  )
}

/** Máy cắt: ô đỏ vạch dọc = đóng, ô xanh vạch chéo = mở; chỉ ghi tên */
function MayCat({ x, y, mo, lbl, ben }: { x: number; y: number; mo: boolean; lbl: string; ben?: "phai" | "trai" | "duoi" }) {
  const mau = mo ? "#16A34A" : DO
  return (
    <g>
      <title>{lbl + (mo ? ": mở" : ": đóng")}</title>
      <rect x={x - 11} y={y - 13} width={22} height={26} rx={2} fill={mo ? "#ECFDF5" : "#FEF2F2"} stroke={mau} strokeWidth={2} />
      {mo ? <line x1={x - 6} y1={y + 8} x2={x + 7} y2={y - 9} stroke={mau} strokeWidth={2.4} />
        : <line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke={mau} strokeWidth={2.4} />}
      {ben === "phai" || ben === "duoi"
        ? <text x={x + 16} y={y + 4} fontSize={11.5} fontWeight={600}>{lbl}</text>
        : <text x={x + (ben === "trai" ? -16 : -20)} y={y + 4} textAnchor="end" fontSize={11.5} fontWeight={600}>{lbl}</text>}
    </g>
  )
}

/** Nhãn số ampe cạnh biến dòng (canh phải tại x) */
function NhanDong({ x, y, chu, bom }: { x: number; y: number; chu: string; bom: boolean }) {
  const w = chu.length * 6.4 + 10
  return (
    <g>
      <rect x={x - w} y={y - 8} width={w} height={16} rx={4} fill={bom ? "#FFF7ED" : "#EFF6FF"} stroke={bom ? "#FB923C" : "#93C5FD"} />
      <text x={x - 5} y={y + 4} textAnchor="end" fontSize={10.5} fontWeight={600} fill={bom ? "#9A3412" : "#1D4ED8"} fontFamily="JetBrains Mono, Consolas, monospace">{chu}</text>
    </g>
  )
}

export type DongCT = { tt?: number; dc87g?: number; dc87t?: number; h220?: number; bom: boolean } | null

export function SoDo({ mo, vung, dong, dv, suCo, onSuCo }: {
  mo: Set<string>; vung: { g: boolean; t: boolean; gt: boolean }; dong: DongCT; dv: DonVi
  suCo: string | null; onSuCo: (f: Fault) => void
}) {
  const X = 235, dungMF = mo.has("901")
  const ln = (x1: number, y1: number, x2: number, y2: number, w = 2, c = INK) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} />
  const tag = (x: number, y: number, v: number | undefined, ben: "15" | "220") =>
    v == null || !dong ? null : <NhanDong x={x} y={y} chu={dv.D(v, ben)} bom={dong.bom} />
  return (
    <svg viewBox="0 -64 560 664" className="h-auto w-full" role="img" aria-label="Sơ đồ một sợi khối H1 – T1 và vùng bảo vệ">
      {/* Vùng bảo vệ */}
      <rect x={62} y={2} width={462} height={560} rx={10} fill={vung.gt ? "rgba(147,51,234,.05)" : "none"} stroke={Z87GT} strokeDasharray="6 5" strokeWidth={1.5} />
      <text x={520} y={580} textAnchor="end" fontSize={12} fill={Z87GT} fontWeight={600}>87GT</text>
      <rect x={74} y={9} width={394} height={341} rx={8} fill={vung.t ? "rgba(13,148,136,.08)" : "none"} stroke={Z87T} strokeDasharray="6 5" strokeWidth={1.5} />
      <text x={150} y={28} fontSize={12} fill={Z87T} fontWeight={600}>87T</text>
      <rect x={135} y={395} width={265} height={160} rx={8} fill={vung.g ? "rgba(37,99,235,.08)" : "none"} stroke={Z87G} strokeDasharray="6 5" strokeWidth={1.8} />
      <text x={145} y={466} fontSize={12} fill={Z87G} fontWeight={700}>87G</text>

      {/* Thanh cái C21 và hai ngăn lộ 271, 273 */}
      {ln(70, 56, 470, 56, 4)}
      <text x={100} y={72} fontSize={11} fontWeight={600}>Thanh cái C21 · 220 kV</text>
      {([[90, "271", "MC 274 · ĐZ Đắk Nông II"], [450, "273", "MC 272 · ĐZ Đắk Nông I"]] as const).map(([x, b, di]) => (
        <g key={b}>
          {ln(x, -50, x, -35)}
          <MayCat x={x} y={-22} mo={mo.has(b)} lbl={"MC " + b} ben={x > 300 ? "trai" : "phai"} />
          {ln(x, -9, x, 15)}
          <CT x={x} y={34} lbl={"TI " + b} />
          <text x={x > 300 ? x + 6 : x - 6} y={-54} textAnchor={x > 300 ? "end" : "start"} fontSize={10} fill="#94A3B8">{x > 300 ? `đi ${di} ↑` : `↑ đi ${di}`}</text>
        </g>
      ))}
      {/* Ngăn T1: thanh cái → TI231 → T1 */}
      {ln(X, 56, X, 150)}
      <CT x={X} y={100} lbl="TI231" />
      {/* MBA T1 YNd11 */}
      <circle cx={X} cy={214} r={26} fill="#fff" stroke={XANH} strokeWidth={2} />
      <circle cx={X} cy={214} r={21} fill="none" stroke={XANH} strokeWidth={1.6} />
      <circle cx={X} cy={176} r={26} fill="rgba(255,255,255,.6)" stroke={DO} strokeWidth={2} />
      <circle cx={X} cy={176} r={21} fill="none" stroke={DO} strokeWidth={1.6} />
      {ln(X, 178, X - 9, 168, 2, DO)}{ln(X, 178, X + 9, 168, 2, DO)}{ln(X, 178, X, 190, 2, DO)}
      <path d={`M${X} 203 L${X + 11} 222 L${X - 11} 222 Z`} fill="none" stroke={XANH} strokeWidth={2.4} />
      {ln(X + 26, 176, X + 82, 176, 2, DO)}
      <circle cx={X + 26} cy={176} r={3} fill="#fff" stroke={DO} strokeWidth={1.6} />
      {[X + 42, X + 56].map((c) => (
        <g key={c}>
          <circle cx={c} cy={176} r={6} fill="#fff" stroke={DO} strokeWidth={1.6} />
          {ln(c - 3, 166, c + 3, 166, 1.4, DO)}{ln(c, 166, c, 170, 1.4, DO)}
        </g>
      ))}
      {ln(X + 82, 176, X + 82, 186, 2, DO)}{ln(X + 74, 186, X + 90, 186, 2, DO)}{ln(X + 77, 190, X + 87, 190, 2, DO)}{ln(X + 80, 194, X + 84, 194, 2, DO)}
      <text x={X + 34} y={214} fontSize={12} fontWeight={600}>T1 200 MVA</text>
      <text x={X + 34} y={229} fontSize={11} fill="#64748B">230/15,75 kV · YNd11</text>
      {ln(X, 240, X, 320)}
      {/* Nhánh tự dùng TD91 → QFB1 */}
      {ln(X, 262, 400, 262)}
      <text x={310} y={256} fontSize={10.5} fill="#64748B">941-3</text>
      {ln(400, 262, 400, 268)}
      <CT x={400} y={281} n={2} />
      <text x={384} y={296} textAnchor="end" fontSize={10} fill="#94A3B8">CT 500/1</text>
      {ln(400, 292, 400, 296)}
      <circle cx={400} cy={304} r={8} fill="#fff" stroke={INK} strokeWidth={1.6} />
      <circle cx={400} cy={316} r={8} fill="#fff" stroke={INK} strokeWidth={1.6} />
      <text x={412} y={313} fontSize={10.5} fill="#475569">TD91</text>
      {ln(400, 324, 400, 356)}
      <MayCat x={400} y={369} mo={mo.has("QFB1")} lbl="QFB1" ben="duoi" />
      {ln(400, 382, 400, 392)}{ln(385, 392, 415, 392, 3)}
      <text x={420} y={396} fontSize={9.5} fill="#94A3B8">0,4 kV</text>
      {/* Thanh dẫn 15,75 kV, MC 901 */}
      <CT x={X} y={338} lbl="CT đầu cực 10000/1 (87T)" />
      {ln(X, 356, X, 362)}
      <MayCat x={X} y={375} mo={mo.has("901")} lbl="MC 901" />
      {ln(X, 388, X, 392)}
      <CT x={X} y={410} lbl="CT đầu cực 10000/1 (87G)" />
      {ln(X, 428, X, 452)}
      {/* Máy phát: đỏ khi 901 đóng (đang phát), trắng khi 901 mở */}
      <circle cx={X} cy={478} r={26} fill={dungMF ? "#fff" : DO} stroke={dungMF ? INK : DO} strokeWidth={2} />
      <path d={`M${X - 13} 478 q6.5 -12 13 0 t13 0`} fill="none" stroke={dungMF ? INK : "#fff"} strokeWidth={2.4} />
      <text x={X + 34} y={474} fontSize={12} fontWeight={600}>H1 · 170 MW</text>
      <text x={X + 34} y={489} fontSize={11} fill="#64748B">15,75 kV · cos φ 0,85</text>
      {ln(X, 504, X, 508)}
      <CT x={X} y={526} lbl="CT trung tính 10000/1" />
      {ln(X, 544, X, 570)}
      {ln(X - 12, 572, X + 12, 572)}{ln(X - 7, 577, X + 7, 577)}{ln(X - 3, 582, X + 3, 582)}
      {/* Kích từ: TE1 → chỉnh lưu → FCB → cuộn rotor */}
      {ln(X, 436, 440, 436, 1.6)}{ln(440, 436, 440, 448, 1.6)}
      <circle cx={440} cy={455} r={7} fill="#fff" stroke={INK} strokeWidth={1.4} />
      <circle cx={440} cy={465} r={7} fill="#fff" stroke={INK} strokeWidth={1.4} />
      <text x={452} y={463} fontSize={10.5} fill="#475569">TE1</text>
      {ln(440, 472, 440, 478, 1.6)}
      <path d="M432 478 L448 478 L440 490 Z" fill="#fff" stroke={INK} strokeWidth={1.4} />
      {ln(440, 490, 440, 500, 1.6)}
      <MayCat x={440} y={513} mo={mo.has("FCB")} lbl="FCB" ben="duoi" />
      {ln(440, 526, 440, 540, 1.6)}
      <text x={440} y={552} textAnchor="middle" fontSize={9.5} fill="#94A3B8">→ cuộn rotor</text>
      {/* Dòng điện qua từng biến dòng */}
      {dong?.h220 != null && <>{tag(70, 34, dong.h220 / 2, "220")}{tag(430, 34, dong.h220 / 2, "220")}</>}
      {tag(X - 20, 338, dong?.dc87t, "15")}
      {tag(X - 20, 410, dong?.dc87g, "15")}
      {tag(X - 20, 526, dong?.tt, "15")}
      {/* Điểm sự cố */}
      {FAULTS.map((f) => {
        const on = suCo === f.id
        return (
          <g key={f.id} className="cursor-pointer" onClick={() => onSuCo(f)}>
            <title>{f.ten}</title>
            <circle cx={f.x} cy={f.y} r={on ? 11 : 8} fill={on ? DO : "#fff"} stroke={DO} strokeWidth={2} />
            {on
              ? <path d={`M${f.x + 1.5} ${f.y - 7} L${f.x - 4} ${f.y + 1} L${f.x} ${f.y + 1} L${f.x - 1.5} ${f.y + 7} L${f.x + 4} ${f.y - 1} L${f.x} ${f.y - 1} Z`} fill="#fff" />
              : <text x={f.x} y={f.y + 4} textAnchor="middle" fontSize={10} fill={DO} fontWeight={700}>{f.id}</text>}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- Đồ thị đặc tính ---------- */
const CH = { x0: 60, y0: 330, w: 550, h: 300, xmax: 6, ymax: 12 as number }
const cx = (v: number) => CH.x0 + (v / CH.xmax) * CH.w
const cy = (v: number) => CH.y0 - (v / CH.ymax) * CH.h

export function DoThi({ s, diem, dv, onKeo }: {
  s: SoBV; diem: { ib: number; id: number } | null; dv: DonVi; onKeo: (p: { ib: number; id: number }) => void
}) {
  const ref = useRef<SVGSVGElement>(null)
  // Trục đứng vừa đủ thấy ngưỡng cắt không hãm: 87G (10) lên 12, 87T/87GT (6) lên 8
  CH.ymax = Math.min(12, Math.max(4, Math.ceil(s.unr) + 2))
  const pts: [number, number][] = []
  for (let i = 0; i <= 120; i++) { const ib = (i / 120) * CH.xmax; pts.push([cx(ib), cy(Math.min(opLimit(s, ib), CH.ymax))]) }
  const duong = "M" + pts.map((p) => p.join(" ")).join(" L")
  const U = s.unr
  const keo = (e: React.PointerEvent) => {
    const b = ref.current!.getBoundingClientRect()
    const sx = ((e.clientX - b.left) / b.width) * 640, sy = ((e.clientY - b.top) / b.height) * 396
    onKeo({
      ib: Math.max(0, Math.min(CH.xmax, ((sx - CH.x0) / CH.w) * CH.xmax)),
      id: Math.max(0, Math.min(CH.ymax, ((CH.y0 - sy) / CH.h) * CH.ymax)),
    })
  }
  const nhanTruc = (i: number) => (dv.ten === "× In" ? String(i) : dv.so(i))
  const yy = diem ? Math.min(diem.id, CH.ymax - 0.05) : 0
  return (
    <svg ref={ref} viewBox="0 0 640 396" className="h-auto w-full touch-none select-none" role="img" aria-label="Đặc tính so lệch"
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); keo(e) }}
      onPointerMove={(e) => { if (e.buttons) keo(e) }}>
      <path d={`${duong} L${cx(CH.xmax)} ${cy(CH.ymax)} L${cx(0)} ${cy(CH.ymax)} Z`} fill="#FDF1EF" />
      <path d={`${duong} L${cx(CH.xmax)} ${cy(0)} L${cx(0)} ${cy(0)} Z`} fill="#EEF7F1" />
      {Array.from({ length: CH.xmax + 1 }, (_, i) => (
        <g key={"x" + i}><line x1={cx(i)} y1={cy(0)} x2={cx(i)} y2={cy(CH.ymax)} stroke="#E9EDF2" />
          <text x={cx(i)} y={cy(0) + 16} textAnchor="middle" fontSize={11} fill="#64748B">{nhanTruc(i)}</text></g>
      ))}
      {Array.from({ length: CH.ymax + 1 }, (_, i) => (
        <g key={"y" + i}><line x1={cx(0)} y1={cy(i)} x2={cx(CH.xmax)} y2={cy(i)} stroke="#E9EDF2" />
          <text x={cx(0) - 8} y={cy(i) + 4} textAnchor="end" fontSize={11} fill="#64748B">{nhanTruc(i)}</text></g>
      ))}
      <text x={cx(CH.xmax)} y={cy(0) + 52} textAnchor="end" fontSize={12} fill="#475569">Dòng hãm Ibias ({dv.ten === "× In" ? "× In" : dv.ten + ", quy về 15,75 kV"})</text>
      <text x={16} y={cy(CH.ymax / 2)} transform={`rotate(-90 16 ${cy(CH.ymax / 2)})`} textAnchor="middle" fontSize={12} fill="#475569">Dòng so lệch Id ({dv.ten})</text>
      {U < CH.ymax ? (
        <>
          <rect x={cx(0)} y={cy(CH.ymax)} width={CH.w} height={cy(U) - cy(CH.ymax)} fill="#F7DEDA" />
          <line x1={cx(0)} y1={cy(U)} x2={cx(CH.xmax)} y2={cy(U)} stroke="#C9625B" strokeWidth={2} />
          <text x={cx(0.15)} y={cy(U) - 6} fontSize={10.5} fill="#9A4A44" fontWeight={600}>Ngưỡng cắt không hãm {dv.D(U)}</text>
          <text x={cx(CH.xmax / 2)} y={cy((U + CH.ymax) / 2) + 5} textAnchor="middle" fontSize={13} fill="#9A4A44" fontWeight={600}>VÙNG CẮT KHÔNG HÃM</text>
        </>
      ) : <text x={cx(CH.xmax) - 4} y={cy(CH.ymax) + 14} textAnchor="end" fontSize={10.5} fill="#9A4A44">Cắt không hãm khi Id ≥ {dv.D(U)} (trên khung)</text>}
      <path d={duong} fill="none" stroke={INK} strokeWidth={2.4} />
      {([[s.e1, "Hết đoạn 1: "], [s.e2, "Hết đoạn 2: "]] as const).map(([v, l]) => (
        <g key={l}><line x1={cx(v)} y1={cy(0)} x2={cx(v)} y2={cy(opLimit(s, v))} stroke="#94A3B8" strokeDasharray="3 3" />
          <text x={cx(v)} y={cy(0) + 30} textAnchor="middle" fontSize={10.5} fill="#64748B">{l + dv.so(v)}</text></g>
      ))}
      <text x={cx(0.1)} y={cy(s.idmin) - 6} fontSize={10.5} fill="#334155">IdMin {dv.so(s.idmin)}</text>
      <text x={cx(2.3)} y={cy(opLimit(s, 2.3)) - 8} textAnchor="end" fontSize={10.5} fill="#334155">Độ dốc {Math.round(s.s2 * 100)}%</text>
      <text x={cx(4.6)} y={cy(opLimit(s, 4.6)) - 8} textAnchor="end" fontSize={10.5} fill="#334155">Độ dốc {Math.round(s.s3 * 100)}%</text>
      <text x={cx(0.6)} y={cy(Math.min(U, CH.ymax) * 0.6)} fontSize={13} fill="#B0645D" fontWeight={600}>VÙNG CẮT CÓ HÃM</text>
      <text x={cx(4.5)} y={cy(0.3)} fontSize={13} fill="#3D7A57" fontWeight={600}>VÙNG HÃM</text>
      {diem && (
        <g>
          <line x1={cx(diem.ib)} y1={cy(0)} x2={cx(diem.ib)} y2={cy(yy)} stroke="#D97706" strokeDasharray="4 3" />
          <line x1={cx(0)} y1={cy(yy)} x2={cx(diem.ib)} y2={cy(yy)} stroke="#D97706" strokeDasharray="4 3" />
          <circle cx={cx(diem.ib)} cy={cy(yy)} r={8} fill="#FBBF24" stroke="#92400E" strokeWidth={2} />
          {diem.id > CH.ymax && <text x={cx(diem.ib) + 12} y={cy(yy) + 4} fontSize={11} fill="#92400E">↑ {fmt(diem.id, 1)}</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Véc tơ dòng điện ---------- */
function MuiTen({ id, mau }: { id: string; mau: string }) {
  return <marker id={id} viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill={mau} /></marker>
}
export function VecTo({ r }: { r: TinhSC | null }) {
  const O = { x: 170, y: 150 }
  const sc = r ? Math.min(28, 110 / Math.max(Math.hypot(r.n.x, r.n.y), Math.hypot(r.t.x, r.t.y), Math.hypot(r.d.x, r.d.y))) : 28
  const ten = (v: { x: number; y: number }, c: string, m: string, lbl: string, dash?: string) => {
    const x = O.x + v.x * sc, y = O.y + v.y * sc
    return (
      <g key={lbl}><line x1={O.x} y1={O.y} x2={x} y2={y} stroke={c} strokeWidth={3} markerEnd={`url(#${m})`} strokeDasharray={dash} />
        <text x={x + (v.x >= 0 ? 6 : -6)} y={y + (v.y >= 0 ? 14 : -6)} textAnchor={v.x >= 0 ? "start" : "end"} fontSize={12} fill={c} fontWeight={600}>{lbl}</text></g>
    )
  }
  return (
    <svg viewBox="0 0 340 300" className="h-auto w-full" role="img" aria-label="Véc tơ dòng điện">
      <defs><MuiTen id="hrl-a1" mau="#2563EB" /><MuiTen id="hrl-a2" mau="#EA580C" /><MuiTen id="hrl-a3" mau="#DC2626" /></defs>
      <circle cx={O.x} cy={O.y} r={120} fill="none" stroke="#E2E8F0" />
      <line x1={O.x - 130} y1={O.y} x2={O.x + 130} y2={O.y} stroke="#E2E8F0" />
      <line x1={O.x} y1={O.y - 130} x2={O.x} y2={O.y + 130} stroke="#E2E8F0" />
      {r && <>
        {ten(r.n, "#2563EB", "hrl-a1", "IL1n (trung tính)")}
        {ten(r.t, "#EA580C", "hrl-a2", "IL1t (đầu cực)")}
        {r.id > 0.05 && ten(r.d, "#DC2626", "hrl-a3", "Id", "6 4")}
        <text x={10} y={292} fontSize={11} fill="#64748B">|IL1n| = {fmt(Math.hypot(r.n.x, r.n.y))} · |IL1t| = {fmt(Math.hypot(r.t.x, r.t.y))} · Id = {fmt(r.id)} (× In)</text>
      </>}
    </svg>
  )
}

/* ---------- Thứ tự nghịch ---------- */
export const ROA = 60 // ranh giới ±60°, mặc định của hãng (người dùng xác nhận 19/12/2026)
export function ThuTuNghich({ goc }: { goc: number | null }) {
  const O = { x: 170, y: 160 }, R = 120
  const p1 = vec(R, -ROA), p2 = vec(R, ROA)
  const v = goc == null ? null : vec(R * 0.8, -goc)
  return (
    <svg viewBox="0 0 340 320" className="h-auto w-full" role="img" aria-label="So sánh góc thứ tự nghịch">
      <defs>
        <marker id="hrl-an" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto"><path d="M0 0 L10 5 L0 10 z" fill={INK} /></marker>
        <marker id="hrl-an2" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#D97706" /></marker>
      </defs>
      <path d={`M${O.x} ${O.y} L${O.x + p1.x} ${O.y + p1.y} A${R} ${R} 0 0 1 ${O.x + p2.x} ${O.y + p2.y} Z`} fill="#FEE2E2" />
      <path d={`M${O.x} ${O.y} L${O.x + p2.x} ${O.y + p2.y} A${R} ${R} 0 1 1 ${O.x + p1.x} ${O.y + p1.y} Z`} fill="#ECFDF5" />
      <circle cx={O.x} cy={O.y} r={R} fill="none" stroke="#94A3B8" />
      {[0, 90, 180, 270].map((d) => { const q = vec(R + 14, -d); return <text key={d} x={O.x + q.x} y={O.y + q.y + 4} textAnchor="middle" fontSize={11} fill="#64748B">{d}°</text> })}
      <text x={O.x + 48} y={O.y - 6} fontSize={12} fill="#B91C1C" fontWeight={600}>Trong vùng</text>
      <text x={O.x - 100} y={O.y - 6} fontSize={12} fill="#15803D" fontWeight={600}>Ngoài vùng</text>
      <text x={O.x + R - 4} y={O.y - R + 10} textAnchor="end" fontSize={11} fill="#64748B">Ranh giới ±{ROA}°</text>
      <line x1={O.x} y1={O.y} x2={O.x + R * 0.8} y2={O.y} stroke={INK} strokeWidth={3} markerEnd="url(#hrl-an)" />
      <text x={O.x + R * 0.8} y={O.y + 18} textAnchor="end" fontSize={11}>I2 trung tính (chuẩn)</text>
      {v && goc != null && <>
        <line x1={O.x} y1={O.y} x2={O.x + v.x} y2={O.y + v.y} stroke="#D97706" strokeWidth={3} markerEnd="url(#hrl-an2)" />
        <text x={O.x + v.x + (goc > 90 ? -6 : 6)} y={O.y + v.y - 8} textAnchor={goc > 90 ? "end" : "start"} fontSize={11} fill="#92400E" fontWeight={600}>I2 đầu cực · {goc}°</text>
      </>}
    </svg>
  )
}
