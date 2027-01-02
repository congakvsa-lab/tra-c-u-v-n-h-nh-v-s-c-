// Hình vẽ của trang Học rơ le 87G: sơ đồ một sợi, đồ thị đặc tính, véc tơ, thứ tự nghịch.
import { useEffect, useRef } from "react"
import { soMayCat } from "./amMayCat"
import { FAULTS, fmt, opLimit, vec, type DonVi, type Fault, type SoBV, type TinhSC } from "./roLe87"

const INK = "var(--kt-0f172a)", XANH_CT = "var(--bd-chu)", DO = "var(--kt-dc2626)", XANH = "var(--bd-chu)"
const Z87G = "var(--kt-2563eb)", Z87T = "var(--kt-0d9488)", Z87GT = "var(--kt-9333ea)"

const LINE = "var(--kt-334155)", XAM = "var(--kt-64748b)"
// màu thanh dẫn theo cấp điện áp, giống trang Thao tác nhất thứ; TI, TU trung tính; điểm sự cố vàng cam (không trùng màu máy cắt)
const C220 = "var(--nt-220)", C15 = "var(--nt-15)", C04 = "var(--nt-04)", TB = "var(--bd-chu)"
const SC = "var(--bd-diem)", SC_CHU = "#1C1917"

/** Biến dòng: 2 vòng tròn nhỏ (bán kính 6) nằm trên đường dây, mọi CT cùng cỡ */
function CT({ x, y, lbl, mau = XANH_CT, day = LINE }: { x: number; y: number; lbl?: string; mau?: string; day?: string }) {
  return (
    <g>
      <line x1={x} y1={y - 12} x2={x} y2={y + 12} stroke={day} strokeWidth={2} />
      <circle cx={x} cy={y - 5} r={6} fill="none" stroke={mau} strokeWidth={1.8} />
      <circle cx={x} cy={y + 5} r={6} fill="none" stroke={mau} strokeWidth={1.8} />
      {lbl && <text x={x + 13} y={y + 4} fontSize={12} fill={XAM} stroke="var(--kt-fff)" strokeWidth={4} paintOrder="stroke">{lbl}</text>}
    </g>
  )
}

/** Biến điện áp 3 cuộn: 3 vòng tròn xếp tam giác (sơ cấp nối vào đường dây ở bên phải), ký hiệu sao và tam giác hở */
function TU({ x, y, mau }: { x: number; y: number; mau: string }) {
  const sao = (cx: number, cy: number) => (
    <g stroke={mau} strokeWidth={1.3}>
      <line x1={cx} y1={cy} x2={cx - 3} y2={cy - 3} /><line x1={cx} y1={cy} x2={cx + 3} y2={cy - 3} /><line x1={cx} y1={cy} x2={cx} y2={cy + 4} />
    </g>
  )
  const c = [{ cx: x, cy: y }, { cx: x - 11, cy: y - 6 }, { cx: x - 11, cy: y + 6 }]
  return (
    <g>
      <title>Biến điện áp 3 cuộn dây</title>
      {c.map((p, i) => <circle key={i} cx={p.cx} cy={p.cy} r={7} fill="var(--kt-fff)" fillOpacity={0.85} stroke={mau} strokeWidth={1.6} />)}
      {sao(c[0].cx, c[0].cy)}{sao(c[1].cx, c[1].cy)}
      <path d={`M${c[2].cx - 1} ${c[2].cy - 4} L${c[2].cx - 4} ${c[2].cy + 3} L${c[2].cx + 4} ${c[2].cy + 3} L${c[2].cx + 1} ${c[2].cy - 4}`} fill="none" stroke={mau} strokeWidth={1.3} />
    </g>
  )
}

/** Máy cắt: đỏ vạch dọc = đóng, xanh lá vạch chéo = mở (quy ước SCADA); tên đặt bên trái */
function MayCat({ x, y, mo, lbl, nho }: { x: number; y: number; mo: boolean; lbl: string; nho?: boolean }) {
  const mau = mo ? "var(--nt-mo)" : "var(--nt-dong)", k = nho ? 0.8 : 1
  return (
    <g>
      <title>{lbl + (mo ? ": mở" : ": đóng")}</title>
      <rect x={x - 10 * k} y={y - 13 * k} width={20 * k} height={26 * k} rx={2} fill={mau} stroke={mau} strokeWidth={1.5} />
      <text x={x - 16 * k} y={y + 4} textAnchor="end" fontSize={nho ? 12 : 13} fontWeight={700} fill={nho ? XAM : INK}>{lbl}</text>
    </g>
  )
}

/** Nhãn dòng điện cạnh biến dòng (canh phải tại x) */
function NhanDong({ x, y, chu, bom }: { x: number; y: number; chu: string; bom: boolean }) {
  const w = chu.length * 7.3 + 12
  return (
    <g>
      <rect x={x - w} y={y - 9} width={w} height={18} rx={4} fill={bom ? "var(--kt-fff7ed)" : "var(--kt-eff6ff)"} stroke={bom ? "var(--kt-fb923c)" : "var(--kt-93c5fd)"} />
      <text x={x - 5} y={y + 4} textAnchor="end" fontSize={12} fontWeight={600} fill={bom ? "var(--kt-9a3412)" : "var(--kt-1d4ed8)"} fontFamily="JetBrains Mono, Consolas, monospace">{chu}</text>
    </g>
  )
}

/** Tên vùng: nhãn nhỏ có nền màu, đặt ở góc dưới bên trái mỗi vùng */
function TenVung({ x, y, chu, mau }: { x: number; y: number; chu: string; mau: string }) {
  const w = chu.length * 8 + 10
  return (
    <g>
      <rect x={x} y={y - 17} width={w} height={16} rx={3} fill="var(--kt-fff)" stroke={mau} strokeWidth={1} />
      <text x={x + w / 2} y={y - 4} textAnchor="middle" fontSize={12} fontWeight={700} fill={mau}>{chu}</text>
    </g>
  )
}

/** Dòng qua một CT (× In) và chiều chảy trên sơ đồ: lên (về phía lưới 220 kV) hoặc xuống */
export type DongMot = { v: number; len: boolean }
export type DongCT = { tt?: DongMot; dc87g?: DongMot; dc87t?: DongMot; h271?: DongMot; h273?: DongMot; bom: boolean } | null

/* Toạ độ: trục chính X, nhánh tự dùng (TD91) ở X + 180, nhánh kích từ ở X + 170.
   Ranh giới vùng bảo vệ đi xuyên qua đúng các CT của vùng đó. */
const X = 230, NH = 410, KT = 400, F1 = 150, F2 = 370
const Y = { bus: 60, ti: 30, mc: -15, ti231: 105, hv: 165, lv: 203, tee: 262, ct3: 300, mc901: 345, tu: 366, ct2: 390, teeKT: 420, mf: 465, tt: 525, ctTD: 285 }

export const CAM21 = "var(--kt-ea580c)"
/** Cuộn dây stato một pha (phóng to) cho 64S: đáy = trung tính 0 %, đỉnh = đầu cực 100 %; ba dải vùng phủ; kéo điểm chạm đất */
const C64 = { x: 92, top: 398, bot: 616 }
export const MAU64 = { f: "var(--kt-dc2626)", n59: "var(--kt-ea580c)", h3: "var(--kt-7c3aed)" }
function Cuon64({ x, f, n59, h3, onKeo, khoa }: {
  x: number | null; f: readonly [number, number]; n59: readonly [number, number]; h3: readonly [number, number]; onKeo: (p: number) => void; khoa: boolean
}) {
  const yOf = (p: number) => C64.bot - (p / 100) * (C64.bot - C64.top)
  const keo = useRef(false)
  const doi = (e: React.PointerEvent<SVGRectElement>) => {
    const svg = e.currentTarget.ownerSVGElement!, m = svg.getScreenCTM()!.inverse()
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m)
    onKeo(Math.max(0, Math.min(100, Math.round(((C64.bot - pt.y) / (C64.bot - C64.top)) * 100))))
  }
  const n = 15, h = (C64.bot - C64.top) / n
  let cuon = `M${C64.x} ${C64.top}`
  for (let i = 0; i < n; i++) cuon += ` a13 ${h / 2} 0 0 1 0 ${h}`
  const dai = (xb: number, [a, b]: readonly [number, number], mau: string, ten: string) => (
    <g>
      <rect x={xb - 2} y={yOf(b)} width={4} height={yOf(a) - yOf(b)} rx={2} fill={mau} fillOpacity={0.85} />
      <title>{ten}</title>
    </g>
  )
  return (
    <g>
      <text x={C64.x - 40} y={C64.bot + 20} fontSize={11} fill={XAM}>cuộn stato 1 pha (phóng to)</text>
      {dai(C64.x - 38, h3, MAU64.h3, `64N hài bậc 3: ${h3[0]}–${h3[1]} % (chỉ báo)`)}
      {dai(C64.x - 29, n59, MAU64.n59, `59N: ${n59[0]}–${n59[1]} %`)}
      {dai(C64.x - 20, f, MAU64.f, `64N sóng cơ bản: ${f[0]}–${f[1]} %`)}
      <path d={cuon} fill="none" stroke={LINE} strokeWidth={2} />
      {[0, 50, 100].map((p) => (
        <g key={p}>
          <line x1={C64.x + 16} y1={yOf(p)} x2={C64.x + 21} y2={yOf(p)} stroke={XAM} />
          <text x={C64.x + 24} y={yOf(p) + 4} fontSize={10} fill={XAM}>{p} %{p === 0 ? " trung tính" : p === 100 ? " đầu cực" : ""}</text>
        </g>
      ))}
      {x != null && (
        <g>
          <line x1={C64.x - 44} y1={yOf(x)} x2={C64.x + 18} y2={yOf(x)} stroke={DO} strokeDasharray="3 2" />
          <circle cx={C64.x + 6} cy={yOf(x)} r={8} fill={DO} stroke="var(--kt-fff)" strokeWidth={1.5} />
          <text x={C64.x - 46} y={yOf(x) + 4} textAnchor="end" fontSize={11} fontWeight={700} fill={DO} stroke="var(--kt-fff)" strokeWidth={3} paintOrder="stroke">{x} %</text>
        </g>
      )}
      <rect x={C64.x - 48} y={C64.top - 8} width={92} height={C64.bot - C64.top + 16} fill="transparent" className="cursor-ns-resize"
        onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); doi(e) }}
        onPointerMove={(e) => { if (keo.current) doi(e) }} onPointerUp={() => { keo.current = false }}>
        <title>Kéo lên xuống để chọn vị trí chạm đất</title>
      </rect>
      <g fontSize={10.5} fill={INK}>
        {([[MAU64.f, `64N sóng cơ bản · ${f[0]}–100 % · cắt`], [MAU64.n59, `59N · ${n59[0]}–100 % · cắt`], [MAU64.h3, `64N hài bậc 3 · 0–${h3[1]} % · ${khoa ? "đang khóa" : "chỉ báo"}`]] as const).map(([mau, t], i) => (
          <g key={t}>
            <rect x={300} y={597 + i * 15} width={9} height={9} rx={2} fill={mau} />
            <text x={314} y={605 + i * 15}>{t}</text>
          </g>
        ))}
      </g>
    </g>
  )
}

export function SoDo({ mo, vung, dong, dv, suCo, onSuCo, bv21, tenKC = "21", diem6, diem7, diem8, diem10, cuon64, diem64, diem11, diem12, diem14, diemThem, mfDung }: {
  mo: Set<string>; vung: { g: boolean; t: boolean; gt: boolean }; dong: DongCT; dv: DonVi
  suCo: string | null; onSuCo: (f: Fault) => void; bv21?: boolean
  /** Bảo vệ đo tổng trở đang chọn (21 hoặc 40): ghi vào nhãn CT trung tính và TU901 */
  tenKC?: string
  /** Điểm ⑥ mất kích từ (chỉ trang 40), đặt trên nhánh kích từ */
  diem6?: { on: boolean; bam: () => void }
  diem8?: { on: boolean; bam: () => void } // 32: cánh hướng đóng (máy phát chạy động cơ)
  diem11?: { on: boolean; bam: () => void; ten?: string; so?: string } // 59, 27: dao động điện áp lưới 220 kV; 81 dùng làm ⑬ (so = "13")
  /** 27/50: các điểm tình huống thêm (⑱ cạnh MC 901, ⑲ cạnh máy phát); vị trí "mc901" hoặc "mf" */
  diemThem?: { so: string; cho: "mc901" | "mf"; on: boolean; bam: () => void; ten: string; dy?: number }[]
  /** Tổ máy đang dừng (chưa quay, chưa kích từ): máy phát tô trắng dù MC 901 đóng (27/50 ⑱ đóng nhầm) */
  mfDung?: boolean
  diem14?: { on: boolean; bam: () => void } // 24G: kích từ tăng cao khi chạy không tải, đặt cạnh máy phát
  diem12?: { on: boolean; bam: () => void } // 81: sự cố thanh cái trạm 500 kV Đắk Nông, đặt phía trên bên phải hai đường dây
  diem10?: { on: boolean; bam: () => void } // 46: hở một pha phía 220 kV, đặt cạnh đoạn TI231 – T1
  /** Điểm ⑦ ngắn mạch trên lưới 220 kV, cắt chậm (chỉ trang 78), đặt phía trên giữa hai ngăn lộ */
  diem7?: { on: boolean; bam: () => void }
  /** Trang 64S: cuộn dây một pha đặt dọc bên trái H1, kéo điểm chạm đất (% tính từ trung tính) */
  cuon64?: { x: number | null; f: readonly [number, number]; n59: readonly [number, number]; h3: readonly [number, number]; onKeo: (p: number) => void; khoa: boolean }
  diem64?: { chon: string | null; onChon: (id: "3" | "td") => void }
}) {
  // tiếng máy cắt khi máy cắt trên sơ đồ đổi trạng thái (H1 trong tập "mo" không phải máy cắt)
  const mcTruoc = useRef<Set<string> | null>(null)
  useEffect(() => {
    const nay = new Set([...mo].filter((k) => k !== "H1"))
    soMayCat(mcTruoc.current, nay); mcTruoc.current = nay
  }) // chạy sau mỗi lần vẽ: trang giữ cùng một tập "mo" và chỉ sửa bên trong
  const la64 = tenKC === "64"
  const dungAp = bv21 && tenKC !== "46" && tenKC !== "51GN" // 46 chỉ dùng dòng, không lấy áp
  const dungDong = bv21 && !la64 && tenKC !== "51GN" && tenKC !== "59" && tenKC !== "27" && tenKC !== "81" && tenKC !== "24G" // 59, 27, 81 chỉ dùng áp, không lấy dòng
  const dungMF = mo.has("901")
  // Trạng thái tổ máy: đang phát (901 đóng) đỏ nhạt; 901 mở mà FCB còn đóng (không tải có kích từ) vàng nhạt; mất kích từ hẳn: trắng
  const mf = mfDung ? { nen: "var(--kt-fff)", vien: LINE, song: LINE } : !dungMF ? { nen: "var(--kt-fff)", vien: "var(--kt-dc2626)", song: "var(--kt-dc2626)" }
    : !mo.has("FCB") ? { nen: "var(--kt-fff)", vien: "var(--kt-d97706)", song: "var(--kt-d97706)" }
    : { nen: "var(--kt-fff)", vien: LINE, song: LINE }
  const ln = (x1: number, y1: number, x2: number, y2: number, w = 2, c = LINE) => <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={w} />
  const tag = (x: number, y: number, d: DongMot | undefined, ben: "15" | "220") =>
    d == null || !dong ? null : <NhanDong x={x} y={y} chu={(d.len ? "↑ " : "↓ ") + dv.D(d.v, ben)} bom={dong.bom} />
  const vungPath = (d: string, mau: string, cat: boolean) =>
    <path d={d} fill={cat ? mau : "none"} fillOpacity={cat ? 0.06 : 0} stroke={mau} strokeDasharray="6 4" strokeWidth={1.5} />
  return (
    <svg viewBox="0 -72 560 712" className="h-auto w-full" role="img" aria-label="Sơ đồ một sợi khối H1 – T1 và vùng bảo vệ">
      {/* Vùng bảo vệ: đường gấp khúc qua các CT (bảo vệ 21 đo tổng trở nên không vẽ vùng) */}
      {!bv21 && <>
      {vungPath(`M44 40 H486 V289 H352 V405 H452 V529 H44 Z`, Z87GT, vung.gt)}
        {vungPath(`M70 22 H478 V281 H344 V390 H70 Z`, Z87T, vung.t)}
        {vungPath(`M110 300 H336 V398 H434 V521 H110 Z`, Z87G, vung.g)}
        <TenVung x={74} y={387} chu="87T" mau={Z87T} />
        <TenVung x={114} y={518} chu="87G" mau={Z87G} />
        <TenVung x={48} y={526} chu="87GT" mau={Z87GT} />
      </>}

      {/* Thanh cái C21 và hai ngăn lộ 271, 273 */}
      {ln(130, Y.bus, 400, Y.bus, 4, C220)}
      <text x={X + 8} y={Y.bus + 16} fontSize={12} fill={XAM}>Thanh cái C21 · 220 kV</text>
      {([[F1, "271", "MC 274 · ĐZ Đắk Nông II"], [F2, "273", "MC 272 · ĐZ Đắk Nông I"]] as const).map(([x, b, di]) => (
        <g key={b}>
          {ln(x, -50, x, Y.mc - 13, 2, C220)}
          <MayCat x={x} y={Y.mc} mo={mo.has(b)} lbl={"MC " + b} />
          {ln(x, Y.mc + 13, x, Y.ti - 12, 2, C220)}
          <CT x={x} y={Y.ti} lbl={`TI ${b} · 1200/1`} day={C220} />
          {ln(x, Y.ti + 12, x, Y.bus, 2, C220)}
          <text x={x} y={-56} textAnchor="middle" fontSize={13} fill={TB}>↑ đi {di}</text>
        </g>
      ))}

      {/* Ngăn T1: thanh cái → TI231 → T1 */}
      {ln(X, Y.bus, X, Y.ti231 - 12, 2, C220)}
      <CT x={X} y={Y.ti231} lbl="TI231" day={C220} />
      {ln(X, Y.ti231 + 12, X, Y.hv - 26, 2, C220)}
      {/* MBA T1 YNd11: cuộn 220 kV sao (đỏ), cuộn 15,75 kV tam giác (xanh) */}
      <circle cx={X} cy={Y.lv} r={26} fill="var(--kt-fff)" stroke={C15} strokeWidth={2} />
      <circle cx={X} cy={Y.lv} r={21} fill="none" stroke={C15} strokeWidth={1.6} />
      <circle cx={X} cy={Y.hv} r={26} fill="color-mix(in srgb, var(--kt-fff) 60%, transparent)" stroke={C220} strokeWidth={2} />
      <circle cx={X} cy={Y.hv} r={21} fill="none" stroke={C220} strokeWidth={1.6} />
      {ln(X, Y.hv + 2, X - 9, Y.hv - 8, 2, C220)}{ln(X, Y.hv + 2, X + 9, Y.hv - 8, 2, C220)}{ln(X, Y.hv + 2, X, Y.hv + 14, 2, C220)}
      <path d={`M${X} ${Y.lv - 11} L${X + 11} ${Y.lv + 8} L${X - 11} ${Y.lv + 8} Z`} fill="none" stroke={C15} strokeWidth={2.4} />
      {/* trung tính cuộn 220 kV nối đất qua CT trung tính */}
      {/* CT nằm trên đường ngang: cùng ký hiệu, cùng cỡ với các CT khác (2 vòng tròn bán kính 6 dọc theo đường) */}
      {ln(X + 26, Y.hv, X + 94, Y.hv, 2, C220)}
      <circle cx={X + 55} cy={Y.hv} r={6} fill="none" stroke={XANH_CT} strokeWidth={1.8} /><circle cx={X + 65} cy={Y.hv} r={6} fill="none" stroke={XANH_CT} strokeWidth={1.8} />
      {ln(X + 94, Y.hv, X + 94, Y.hv + 10, 2, LINE)}{ln(X + 86, Y.hv + 10, X + 102, Y.hv + 10)}{ln(X + 89, Y.hv + 14, X + 99, Y.hv + 14)}{ln(X + 92, Y.hv + 18, X + 96, Y.hv + 18)}
      <text x={X - 34} y={Y.hv - 14} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--kt-0f172a)">T1</text>
      <text x={X + 34} y={Y.lv + 2} fontSize={12} fill={XAM}>200 MVA</text>
      <text x={X + 34} y={Y.lv + 16} fontSize={12} fill={XAM}>230/15,75 kV · YNd11</text>
      {ln(X, Y.lv + 26, X, Y.ct3 - 12, 2, C15)}

      {/* Nhánh tự dùng: 941-3 → TI 500/1 → TD91 → QFB1 */}
      {ln(X, Y.tee, NH, Y.tee, 2, C15)}
      <text x={(X + NH) / 2} y={Y.tee - 6} textAnchor="middle" fontSize={12} fill={XAM}>941-3</text>
      {ln(NH, Y.tee, NH, Y.ctTD - 12, 2, C15)}
      <CT x={NH} y={Y.ctTD} lbl="TI 500/1" day={C15} />
      {ln(NH, Y.ctTD + 12, NH, 300, 2, C15)}
      <circle cx={NH} cy={308} r={8} fill="var(--kt-fff)" stroke={C15} strokeWidth={1.6} />
      <circle cx={NH} cy={320} r={8} fill="var(--kt-fff)" stroke={C04} strokeWidth={1.6} />
      <text x={NH - 14} y={318} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--kt-0f172a)">TD91</text>
      {ln(NH, 328, NH, 342, 2, C04)}
      <MayCat x={NH} y={355} mo={mo.has("QFB1")} lbl="QFB1" />
      {ln(NH, 368, NH, 378, 2, C04)}{ln(NH - 15, 378, NH + 15, 378, 3, C04)}
      <text x={NH + 20} y={382} fontSize={12} fill={XAM}>0,4 kV</text>

      {/* Thanh dẫn 15,75 kV, MC 901 */}
      {/* CT thứ 3 từ dưới lên (ngay dưới MBA): đầu cực của 87G */}
      <CT x={X} y={Y.ct3} lbl="TI 87G · 10000/1" day={C15} />
      {ln(X, Y.ct3 + 12, X, Y.mc901 - 13, 2, C15)}
      <MayCat x={X} y={Y.mc901} mo={mo.has("901")} lbl="MC 901" />
      {ln(X, Y.mc901 + 13, X, Y.ct2 - 12, 2, C15)}
      {/* CT thứ 2 từ dưới lên (dưới MC 901): phía 15,75 kV của 87T */}
      {/* TU901: phía máy phát của MC 901, cấp áp cho 21 */}
      {/* TU 3 cuộn như sơ đồ nhất thứ: cuộn sơ cấp sao, cuộn thứ cấp sao, cuộn tam giác hở */}
      <TU x={X - 44} y={Y.tu} mau={dungAp ? CAM21 : XANH} />
      {ln(X, Y.tu, X - 37, Y.tu, 2, dungAp ? CAM21 : C15)}
      <text x={X - 70} y={Y.tu + 4} textAnchor="end" fontSize={12} fontWeight={700} fill={dungAp ? CAM21 : XAM}>{la64 ? "TU901 · áp vào 59N, 64N" : <>{tenKC === "78" ? "TU9H1" : "TU901"}{dungAp ? ` · áp vào ${tenKC}` : ""}</>}</text>
      <CT x={X} y={Y.ct2} lbl="TI 87T · 10000/1" day={C15} />
      {ln(X, Y.ct2 + 12, X, Y.mf - 26, 2, C15)}

      {/* Máy phát: đỏ khi 901 đóng (đang phát), trắng khi 901 mở */}
      <circle cx={X} cy={Y.mf} r={26} fill={mf.nen} stroke={mf.vien} strokeWidth={2.5} />
      <path d={`M${X - 13} ${Y.mf} q6.5 -12 13 0 t13 0`} fill="none" stroke={mf.song} strokeWidth={2.2} />
      <text x={X - 34} y={Y.mf - 14} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--kt-0f172a)">H1</text>
      <text x={X + 34} y={Y.mf - 4} fontSize={12} fill={XAM}>170 MW</text>
      <text x={X + 34} y={Y.mf + 10} fontSize={12} fill={XAM}>15,75 kV</text>
      {ln(X, Y.mf + 26, X, Y.tt - 12, 2, C15)}
      <CT x={X} y={Y.tt} mau={dungDong ? CAM21 : XANH_CT} day={C15} />
      <text x={X + 13} y={Y.tt + 28} fontSize={12} fill={dungDong ? CAM21 : XAM} fontWeight={dungDong ? 700 : 400}>TI trung tính · 10000/1{dungDong ? ` · dòng vào ${tenKC}` : ""}</text>

      {/* Trung tính máy phát nối đất qua MBA nối đất trung tính (NGT) và điện trở */}
      {ln(X, Y.tt + 12, X, 561, 2, C15)}
      <circle cx={X} cy={568} r={7} fill="var(--kt-fff)" stroke={la64 ? CAM21 : LINE} strokeWidth={1.6} />
      <circle cx={X} cy={579} r={7} fill="var(--kt-fff)" stroke={la64 ? CAM21 : LINE} strokeWidth={1.6} />
      {la64
        ? <text x={X + 14} y={577} fontSize={12} fontWeight={700} fill={CAM21}>TU trung tính 15750/100 V · áp vào 64N</text>
        : <text x={X + 14} y={577} fontSize={12} fill={XAM}>NGT 15750/240 V</text>}
      {ln(X, 586, X, 593)}
      <rect x={X - 5} y={593} width={10} height={18} fill="var(--kt-fff)" stroke={LINE} strokeWidth={1.6} />
      <text x={X + 14} y={606} fontSize={12} fill={XAM}>R</text>
      {ln(X, 611, X, 620)}
      {ln(X - 12, 620, X + 12, 620)}{ln(X - 7, 625, X + 7, 625)}{ln(X - 3, 630, X + 3, 630)}

      {/* Nhánh phụ kích từ (thu nhỏ, màu nhạt): TE1 → chỉnh lưu → FCB → cuộn rotor */}
      {ln(X, Y.teeKT, KT, Y.teeKT, 2, C15)}{ln(KT, Y.teeKT, KT, 430, 2, C15)}
      <circle cx={KT} cy={436} r={6} fill="var(--kt-fff)" stroke={XAM} strokeWidth={1.4} />
      <circle cx={KT} cy={445} r={6} fill="var(--kt-fff)" stroke={XAM} strokeWidth={1.4} />
      <text x={KT - 12} y={444} textAnchor="end" fontSize={12} fontWeight={700} fill={XAM}>TE1</text>
      {ln(KT, 451, KT, 456, 1.6, XAM)}
      <path d={`M${KT - 7} 456 L${KT + 7} 456 L${KT} 466 Z`} fill="var(--kt-fff)" stroke={XAM} strokeWidth={1.4} />
      {ln(KT, 466, KT, 479, 1.6, XAM)}
      <MayCat x={KT} y={489} mo={mo.has("FCB")} lbl="FCB" nho />
      {ln(KT, 499, KT, 506, 1.6, XAM)}
      <text x={KT + 14} y={516} fontSize={12} fill={XAM}>→ cuộn rotor</text>

      {/* Dòng điện qua từng biến dòng (bên trái CT) */}
      {tag(F1 - 14, Y.ti, dong?.h271, "220")}
      {tag(F2 - 14, Y.ti, dong?.h273, "220")}
      {tag(X - 14, Y.ct3, dong?.dc87g, "15")}
      {tag(X - 14, Y.ct2, dong?.dc87t, "15")}
      {tag(X - 14, Y.tt, dong?.tt, "15")}

      {/* Điểm sự cố, đặt ngay trên đường dây hoặc thiết bị */}
      {cuon64 && <Cuon64 {...cuon64} />}
      {la64 && diem64 && ([["3", X - 20, 278, "3", "Chạm đất thanh dẫn 15,75 kV"], ["td", NH - 40, Y.tee - 16, "TD", "Chạm đất nhánh TD91 phía 15,75 kV"]] as const).map(([id, cx, cy, t, ten]) => {
        const on = diem64.chon === id
        return (
          <g key={id} className="cursor-pointer" onClick={() => diem64.onChon(id)}>
            <title>{ten}</title>
            <circle cx={cx} cy={cy} r={on ? 10 : 9} fill={SC} stroke={on ? SC_CHU : SC} strokeWidth={2} />
            <text x={cx} y={cy + 4} textAnchor="middle" fontSize={id === "td" ? 9 : 12} fill={SC_CHU} fontWeight={700}>{t}</text>
          </g>
        )
      })}
      {!la64 && FAULTS.map((f) => {
        const on = suCo === f.id
        return (
          <g key={f.id} className="cursor-pointer" onClick={() => onSuCo(f)}>
            <title>{f.ten}</title>
            <circle cx={f.x} cy={f.y} r={on ? 10 : 8} fill={SC} stroke={on ? SC_CHU : SC} strokeWidth={2} />
            {on
              ? <path d={`M${f.x + 1.5} ${f.y - 7} L${f.x - 4} ${f.y + 1} L${f.x} ${f.y + 1} L${f.x - 1.5} ${f.y + 7} L${f.x + 4} ${f.y - 1} L${f.x} ${f.y - 1} Z`} fill={SC_CHU} />
              : <text x={f.x} y={f.y + 4} textAnchor="middle" fontSize={12} fill={SC_CHU} fontWeight={700}>{f.id}</text>}
          </g>
        )
      })}
      {diem7 && (
        <g className="cursor-pointer" onClick={diem7.bam}>
          <title>Ngắn mạch 3 pha trên lưới 220 kV, cắt chậm</title>
          <text x={260} y={-58} textAnchor="middle" fontSize={11} fill="var(--bd-diem)">lưới 220 kV</text>
          <circle cx={260} cy={-38} r={diem7.on ? 10 : 8} fill={SC} stroke={diem7.on ? SC_CHU : SC} strokeWidth={2} />
          {diem7.on
            ? <path d="M261.5 -45 L256 -37 L260 -37 L258.5 -31 L264 -39 L260 -39 Z" fill={SC_CHU} />
            : <text x={260} y={-34} textAnchor="middle" fontSize={12} fill={SC_CHU} fontWeight={700}>7</text>}
        </g>
      )}
      {diem8 && (
        <g className="cursor-pointer" onClick={diem8.bam}>
          <title>Cánh hướng đóng khi MC 901 còn đóng (máy phát chạy động cơ)</title>
          <circle cx={X + 46} cy={Y.mf + 30} r={diem8.on ? 10 : 8} fill={SC} stroke={diem8.on ? SC_CHU : SC} strokeWidth={2} />
          <text x={X + 46} y={Y.mf + 34} textAnchor="middle" fontSize={12} fill={SC_CHU} fontWeight={700}>8</text>
        </g>
      )}
      {diem11 && (
        <g className="cursor-pointer" onClick={diem11.bam}>
          <title>{diem11.ten ?? "Dao động điện áp lưới 220 kV (không ngắn mạch, các máy cắt đều đóng)"}</title>
          <text x={260} y={-58} textAnchor="middle" fontSize={11} fill="var(--bd-diem)">lưới 220 kV</text>
          <circle cx={260} cy={-38} r={diem11.on ? 11 : 9} fill={SC} stroke={diem11.on ? SC_CHU : SC} strokeWidth={2} />
          <text x={260} y={-34} textAnchor="middle" fontSize={11} fill={SC_CHU} fontWeight={700}>{diem11.so ?? "11"}</text>
        </g>
      )}
      {diem12 && (
        <g className="cursor-pointer" onClick={diem12.bam}>
          <title>Sự cố thanh cái trạm 500 kV Đắk Nông: hai đường dây Đắk Nông 1, 2 mất điện, tổ máy mất tải</title>
          <text x={500} y={-60} textAnchor="middle" fontSize={11} fill="var(--bd-diem)">TC 500 kV</text>
          <text x={500} y={-47} textAnchor="middle" fontSize={11} fill="var(--bd-diem)">Đắk Nông</text>
          <circle cx={500} cy={-26} r={diem12.on ? 11 : 9} fill={SC} stroke={diem12.on ? SC_CHU : SC} strokeWidth={2} />
          <text x={500} y={-22} textAnchor="middle" fontSize={11} fill={SC_CHU} fontWeight={700}>12</text>
        </g>
      )}
      {diemThem?.map((d) => {
        const cx = X + 46, cy = (d.cho === "mc901" ? Y.mc901 : Y.mf + 30) + (d.dy ?? 0)
        return (
          <g key={d.so} className="cursor-pointer" onClick={d.bam}>
            <title>{d.ten}</title>
            <circle cx={cx} cy={cy} r={d.on ? 11 : 9} fill={SC} stroke={d.on ? SC_CHU : SC} strokeWidth={2} />
            <text x={cx} y={cy + 4} textAnchor="middle" fontSize={11} fill={SC_CHU} fontWeight={700}>{d.so}</text>
          </g>
        )
      })}
      {diem14 && (
        <g className="cursor-pointer" onClick={diem14.bam}>
          <title>Kích từ tăng cao khi chạy không tải (MC 901 mở)</title>
          <circle cx={X + 46} cy={Y.mf + 30} r={diem14.on ? 11 : 9} fill={SC} stroke={diem14.on ? SC_CHU : SC} strokeWidth={2} />
          <text x={X + 46} y={Y.mf + 34} textAnchor="middle" fontSize={11} fill={SC_CHU} fontWeight={700}>14</text>
        </g>
      )}
      {diem10 && (
        <g className="cursor-pointer" onClick={diem10.bam}>
          <title>Hở một pha phía 220 kV (một cực máy cắt không đóng hoặc đứt dây)</title>
          <circle cx={X + 34} cy={Y.ti231 + 26} r={diem10.on ? 11 : 9} fill={SC} stroke={diem10.on ? SC_CHU : SC} strokeWidth={2} />
          <text x={X + 34} y={Y.ti231 + 30} textAnchor="middle" fontSize={11} fill={SC_CHU} fontWeight={700}>10</text>
        </g>
      )}
      {diem6 && (
        <g className="cursor-pointer" onClick={diem6.bam}>
          <title>Mất kích từ</title>
          <circle cx={KT + 22} cy={489} r={diem6.on ? 10 : 8} fill={SC} stroke={diem6.on ? SC_CHU : SC} strokeWidth={2} />
          {diem6.on
            ? <path d={`M${KT + 23.5} 482 L${KT + 18} 490 L${KT + 22} 490 L${KT + 20.5} 496 L${KT + 26} 488 L${KT + 22} 488 Z`} fill={SC_CHU} />
            : <text x={KT + 22} y={493} textAnchor="middle" fontSize={12} fill={SC_CHU} fontWeight={700}>6</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Đồ thị đặc tính ---------- */
const CH = { x0: 60, y0: 330, w: 550, h: 300, xmax: 6, ymax: 12 as number }
const cx = (v: number) => CH.x0 + (v / CH.xmax) * CH.w
const cy = (v: number) => CH.y0 - (v / CH.ymax) * CH.h

export function DoThi({ s, diem, mo, dv, onKeo }: {
  s: SoBV; diem: { ib: number; id: number } | null; mo?: boolean; dv: DonVi; onKeo: (p: { ib: number; id: number }) => void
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
    const sx = ((e.clientX - b.left) / b.width) * 640, sy = 24 + ((e.clientY - b.top) / b.height) * 348
    onKeo({
      ib: Math.max(0, Math.min(CH.xmax, ((sx - CH.x0) / CH.w) * CH.xmax)),
      id: Math.max(0, Math.min(CH.ymax, ((CH.y0 - sy) / CH.h) * CH.ymax)),
    })
  }
  const nhanTruc = (i: number) => (dv.ten === "× In" ? String(i) : dv.so(i))
  const yy = diem ? Math.min(diem.id, CH.ymax - 0.05) : 0
  const xx = diem ? Math.min(diem.ib, CH.xmax - 0.05) : 0
  return (
    <svg ref={ref} viewBox="0 24 640 348" className="h-auto w-full touch-none select-none" role="img" aria-label="Đặc tính so lệch"
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); keo(e) }}
      onPointerMove={(e) => { if (e.buttons) keo(e) }}>
      <path d={`${duong} L${cx(CH.xmax)} ${cy(CH.ymax)} L${cx(0)} ${cy(CH.ymax)} Z`} fill="var(--bd-vung-cat-ham)" />
      <path d={`${duong} L${cx(CH.xmax)} ${cy(0)} L${cx(0)} ${cy(0)} Z`} fill="var(--bd-vung-ham)" />
      <defs><pattern id="hrl-gach" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width={8} height={8} fill="var(--bd-vung-cat)" /><line x1={0} y1={0} x2={0} y2={8} stroke="var(--bd-gach)" strokeWidth={1.5} /></pattern></defs>
      {Array.from({ length: CH.xmax + 1 }, (_, i) => (
        <g key={"x" + i}>
          <text x={cx(i)} y={cy(0) + 16} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{nhanTruc(i)}</text></g>
      ))}
      {Array.from({ length: CH.ymax + 1 }, (_, i) => (
        <g key={"y" + i}><line x1={cx(0)} y1={cy(i)} x2={cx(CH.xmax)} y2={cy(i)} stroke="var(--bd-luoi)" />
          <text x={cx(0) - 8} y={cy(i) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{nhanTruc(i)}</text></g>
      ))}
      <text x={cx(CH.xmax)} y={cy(0) + 36} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Dòng hãm Ibias ({dv.ten === "× In" ? "× In" : dv.ten + ", quy về 15,75 kV"})</text>
      <text x={16} y={cy(CH.ymax / 2)} transform={`rotate(-90 16 ${cy(CH.ymax / 2)})`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">Dòng so lệch Id ({dv.ten})</text>
      {U < CH.ymax ? (
        <>
          <rect x={cx(0)} y={cy(CH.ymax)} width={CH.w} height={cy(U) - cy(CH.ymax)} fill="url(#hrl-gach)" />
          <line x1={cx(0)} y1={cy(U)} x2={cx(CH.xmax)} y2={cy(U)} stroke="var(--bd-nguong)" strokeWidth={1.5} strokeDasharray="6 4" />
          <text x={cx(0.15)} y={cy(U) - 6} fontSize={11} fill="var(--bd-nguong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Ngưỡng cắt không hãm {dv.D(U)}</text>
          <text x={cx(CH.xmax / 2)} y={cy((U + CH.ymax) / 2) + 5} textAnchor="middle" fontSize={13} fill="var(--bd-chu-cat)" fontWeight={600} stroke="var(--bd-vien-chu)" strokeWidth={4} paintOrder="stroke">Vùng cắt không hãm</text>
        </>
      ) : <text x={cx(CH.xmax) - 4} y={cy(CH.ymax) + 14} textAnchor="end" fontSize={10.5} fill="var(--bd-chu-cat)">Cắt không hãm khi Id ≥ {dv.D(U)} (trên khung)</text>}
      <path d={duong} fill="none" stroke="var(--bd-duong)" strokeWidth={3.2} strokeLinejoin="round" />
      {([[s.e1, "1"], [s.e2, "2"]] as const).map(([v, l]) => (
        <g key={l}><line x1={cx(v)} y1={cy(0)} x2={cx(v)} y2={cy(opLimit(s, v))} stroke="var(--kt-94a3b8)" strokeDasharray="3 3" />
          <circle cx={cx(v)} cy={cy(opLimit(s, v))} r={4} fill="var(--bd-vien-chu)" stroke="var(--bd-duong)" strokeWidth={2} />
          <text x={cx(v) + 6} y={cy(opLimit(s, v)) + (l === "1" ? -20 : 18)} fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">({dv.so(v)} ; {dv.so(opLimit(s, v))})</text></g>
      ))}
      <text x={cx(0.1)} y={cy(s.idmin) - 6} fontSize={10.5} fill="var(--bd-nguong)">IdMin {dv.so(s.idmin)}</text>
      <text x={cx(s.e2) - 10} y={cy(opLimit(s, s.e2 - 0.3)) - 8} textAnchor="end" fontSize={10.5} fill="var(--bd-duong)" fontWeight={600}>Độ dốc {Math.round(s.s2 * 100)}%</text>
      <text x={cx(4.6)} y={cy(opLimit(s, 4.6)) - 8} textAnchor="end" fontSize={10.5} fill="var(--bd-duong)" fontWeight={600}>Độ dốc {Math.round(s.s3 * 100)}%</text>
      <text x={cx(0.6)} y={cy(Math.min(U, CH.ymax) * 0.6)} fontSize={13} fill="var(--bd-chu-cat-ham)" fontWeight={600}>Vùng cắt có hãm</text>
      <text x={cx(4.5)} y={cy(0.3)} fontSize={13} fill="var(--bd-chu-ham)" fontWeight={600}>Vùng hãm</text>
      {diem && (
        <g opacity={mo ? 0.45 : 1}>
          <line x1={cx(xx)} y1={cy(0)} x2={cx(xx)} y2={cy(yy)} stroke="var(--bd-diem)" strokeDasharray="4 3" />
          <line x1={cx(0)} y1={cy(yy)} x2={cx(xx)} y2={cy(yy)} stroke="var(--bd-diem)" strokeDasharray="4 3" />
          <circle cx={cx(xx)} cy={cy(yy)} r={8} fill={mo ? "transparent" : "var(--bd-diem)"} stroke="var(--bd-diem-vien)" strokeWidth={2} strokeDasharray={mo ? "3 2" : undefined} />
          {diem.id > CH.ymax && <text x={cx(xx) - 12} y={cy(yy) + 4} textAnchor="end" fontSize={12} fill="var(--bd-diem)">↑ Id {dv.D(diem.id)}</text>}
          {diem.ib > CH.xmax && <text x={cx(xx) - 12} y={cy(yy) + 20} textAnchor="end" fontSize={12} fill="var(--bd-diem)">→ Ibias {dv.D(diem.ib)}</text>}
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
      <defs><MuiTen id="hrl-a1" mau="var(--kt-2563eb)" /><MuiTen id="hrl-a2" mau="var(--kt-ea580c)" /><MuiTen id="hrl-a3" mau="var(--kt-dc2626)" /></defs>
      <circle cx={O.x} cy={O.y} r={120} fill="none" stroke="var(--kt-e2e8f0)" />
      <line x1={O.x - 130} y1={O.y} x2={O.x + 130} y2={O.y} stroke="var(--kt-e2e8f0)" />
      <line x1={O.x} y1={O.y - 130} x2={O.x} y2={O.y + 130} stroke="var(--kt-e2e8f0)" />
      {r && <>
        {ten(r.n, "var(--kt-2563eb)", "hrl-a1", "IL1n (trung tính)")}
        {ten(r.t, "var(--kt-ea580c)", "hrl-a2", "IL1t (đầu cực)")}
        {r.id > 0.05 && ten(r.d, "var(--kt-dc2626)", "hrl-a3", "Id", "6 4")}
        <text x={10} y={292} fontSize={11} fill="var(--kt-64748b)">|IL1n| = {fmt(Math.hypot(r.n.x, r.n.y))} · |IL1t| = {fmt(Math.hypot(r.t.x, r.t.y))} · Id = {fmt(r.id)} (× In)</text>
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
        <marker id="hrl-an2" viewBox="0 0 10 10" refX={9} refY={5} markerWidth={7} markerHeight={7} orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="var(--kt-d97706)" /></marker>
      </defs>
      <path d={`M${O.x} ${O.y} L${O.x + p1.x} ${O.y + p1.y} A${R} ${R} 0 0 1 ${O.x + p2.x} ${O.y + p2.y} Z`} fill="var(--kt-fee2e2)" />
      <path d={`M${O.x} ${O.y} L${O.x + p2.x} ${O.y + p2.y} A${R} ${R} 0 1 1 ${O.x + p1.x} ${O.y + p1.y} Z`} fill="var(--kt-ecfdf5)" />
      <circle cx={O.x} cy={O.y} r={R} fill="none" stroke="var(--kt-94a3b8)" />
      {[0, 90, 180, 270].map((d) => { const q = vec(R + 14, -d); return <text key={d} x={O.x + q.x} y={O.y + q.y + 4} textAnchor="middle" fontSize={11} fill="var(--kt-64748b)">{d}°</text> })}
      <text x={O.x + 48} y={O.y - 6} fontSize={12} fill="var(--kt-b91c1c)" fontWeight={600}>Trong vùng</text>
      <text x={O.x - 100} y={O.y - 6} fontSize={12} fill="var(--kt-15803d)" fontWeight={600}>Ngoài vùng</text>
      <text x={O.x + R - 4} y={O.y - R + 10} textAnchor="end" fontSize={11} fill="var(--kt-64748b)">Ranh giới ±{ROA}°</text>
      <line x1={O.x} y1={O.y} x2={O.x + R * 0.8} y2={O.y} stroke={INK} strokeWidth={3} markerEnd="url(#hrl-an)" />
      <text x={O.x + R * 0.8} y={O.y + 18} textAnchor="end" fontSize={11}>I2 trung tính (chuẩn)</text>
      {v && goc != null && <>
        <line x1={O.x} y1={O.y} x2={O.x + v.x} y2={O.y + v.y} stroke="var(--kt-d97706)" strokeWidth={3} markerEnd="url(#hrl-an2)" />
        <text x={O.x + v.x + (goc > 90 ? -6 : 6)} y={O.y + v.y - 8} textAnchor={goc > 90 ? "end" : "start"} fontSize={11} fill="var(--kt-92400e)" fontWeight={600}>I2 đầu cực · {goc}°</text>
      </>}
    </svg>
  )
}
