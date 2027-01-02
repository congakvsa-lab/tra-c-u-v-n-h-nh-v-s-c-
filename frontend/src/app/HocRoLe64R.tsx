// Mô phỏng nguyên lý → Rơ le bảo vệ → 64R · Chạm đất rotor (GĐ25). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
// Bộ bơm RXTTE4 + REG670: bơm áp xoay chiều 50 Hz vào cực âm rotor qua tụ, đo dòng bơm, tính ra điện trở chạm đất.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
import { soMayCat } from "./amMayCat"
import { useTenBV } from "./tenBV"
import { RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { NutBom } from "./nutBom"
import { BV, FAULTS, TENMC, fmt, tinhSuCo, type Fault, type TriSo } from "./roLe87"
import { T_XOA_DZ, Z_SC, vung21, type TriSo21 } from "./roLe21"
import {
  KT64R, LAMPS64R, R_TOT, T16, ghiR, iRL, mauLuc64R, moPhong64R, tenViTri, xc64, type Ev64R, type KQ64R, type TriSo64R, type ViTri,
} from "./roLe64R"
import { NutCheDo } from "./HocRoLe21"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = Ev64R["cls"]
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string }
type M = {
  sc: string | null; rMin: number; rf: number; vt: ViTri; rBom: number
  dangChay: boolean; t0: number; troi: number; kq: KQ64R | null; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>
  locLog: string; khongTD: boolean
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" || e.ev === "SHUT DOWN" ? "mc" : "bv"
const SU_CO_16 = "Cách điện rotor giảm dần"
const SU_CO_17 = "Chạm đất rotor"
/** Các nấc chọn điện trở (kΩ) cho thanh kéo */
const NAC_16 = [0.5, 0.8, 1, 2, 3, 4, 5, 6, 10, 20, 50]
const NAC_17 = [0, 0.1, 0.2, 0.5, 0.9, 1, 2, 4.9, 5, 8, 20]
const lg = Math.log10

/* ---------- Sơ đồ mạch rotor và mạch bơm ---------- */
function SoDo64R({ s, mo, suCo, vt, rf, rNay, onKeo, nut }: {
  s: TriSo64R; mo: Set<string>; suCo: boolean; vt: ViTri; rf: number; rNay: number; onKeo: ((p: number) => void) | null
  nut: { so: string; on: boolean; bam: () => void; ten: string; x: number; y: number }[]
}) {
  const keo = useRef(false)
  const mcTruoc = useRef<Set<string> | null>(null)
  useEffect(() => {
    const nay = new Set([...mo].filter((k) => k !== "H1"))
    soMayCat(mcTruoc.current, nay); mcTruoc.current = nay
  }) // chạy sau mỗi lần vẽ: trang giữ cùng một tập "mo" và chỉ sửa bên trong
  const yTren = 160, yDuoi = 280, xR = 300, yDat = 446
  const yF = vt.loai === "rotor" ? Math.max(168, Math.min(272, yTren + vt.p * (yDuoi - yTren))) : 0
  const fcbMo = mo.has("FCB"), dung = mo.has("H1")
  /* Màu máy phát như sơ đồ sự cố các trang khác: đỏ đang phát, vàng khi MC 901 mở còn FCB đóng, trắng khi cả hai mở */
  const mf = !mo.has("901") ? { nen: "var(--kt-fff)", vien: "var(--kt-dc2626)", song: "var(--kt-dc2626)" }
    : !fcbMo ? { nen: "var(--kt-fff)", vien: "var(--kt-d97706)", song: "var(--kt-d97706)" } : { nen: "var(--kt-fff)", vien: "var(--kt-94a3b8)", song: "var(--kt-94a3b8)" }
  const coDC = !fcbMo // còn kích từ một chiều
  const mauDC = coDC ? "var(--kt-334155)" : "var(--kt-cbd5e1)"
  const i = iRL(s, rNay)
  const keoP = (e: React.PointerEvent<SVGRectElement>) => {
    if (!onKeo) return
    const svg = e.currentTarget.ownerSVGElement!, b = svg.getBoundingClientRect()
    const y = ((e.clientY - b.top) / b.height) * 470
    onKeo(Math.max(0, Math.min(1, (y - yTren) / (yDuoi - yTren))))
  }
  const duongBom = !suCo
    ? `M160 352 L160 292 L${xR} 292 L${xR} 150 L470 150 L470 ${yDat} L125 ${yDat} L125 424`
    : vt.loai === "ac"
      ? `M160 352 L160 292 L70 292 L70 116 L22 116 L22 ${yDat} L125 ${yDat} L125 424`
      : `M160 352 L160 292 L${xR} 292 L${xR} ${yF} L390 ${yF} L390 ${yDat} L125 ${yDat} L125 424`
  const cuon: string[] = [`M${xR} ${yTren}`]
  for (let k = 0; k < 6; k++) cuon.push(`a10 10 0 0 1 0 20`)
  return (
    <svg viewBox="0 0 670 470" className="h-auto w-full select-none" role="img" aria-label="Sơ đồ máy phát H1, MC 901, mạch rotor, bộ bơm RXTTE4 và rơ le REG670 của bảo vệ chạm đất rotor 64R">
      {/* Cột nhất thứ theo sơ đồ nhà máy: MBA T1 – TU9T1 – MC 901 – nhánh TE1 – máy phát H1 */}
      <text x={8} y={16} fontSize={11} fill="var(--bd-chu-truc)">lên MBA T1 → 220 kV</text>
      <circle cx={50} cy={32} r={10} fill="none" stroke="var(--nt-220)" strokeWidth={1.6} />
      <circle cx={50} cy={46} r={10} fill="none" stroke="var(--nt-15)" strokeWidth={1.6} />
      <text x={64} y={44} fontSize={11} fontWeight={600} fill="var(--kt-334155)">T1</text>
      <line x1={50} y1={56} x2={50} y2={127} stroke="var(--nt-15)" strokeWidth={2.2} />
      <line x1={50} y1={84} x2={37} y2={84} stroke="var(--nt-15)" strokeWidth={1.4} />
      <circle cx={31} cy={80} r={5} fill="none" stroke="var(--bd-nguong)" strokeWidth={1.4} />
      <circle cx={31} cy={88} r={5} fill="none" stroke="var(--bd-nguong)" strokeWidth={1.4} />
      <text x={31} y={72} textAnchor="middle" fontSize={10} fontWeight={600} fill="var(--bd-nguong)">TU9T1</text>
      <path d="M26 84 L12 84 L12 388 L150 388" fill="none" stroke="var(--bd-nguong)" strokeWidth={1.4} strokeDasharray="5 4" />
      <text transform="translate(9 250) rotate(-90)" textAnchor="middle" fontSize={10} fill="var(--bd-nguong)">nguồn bơm 120 V (luôn có áp)</text>
      <g>
        <title>{"MC 901" + (mo.has("901") ? ": mở" : ": đóng")}</title>
        <rect x={40} y={127} width={20} height={26} rx={2} fill={mo.has("901") ? "var(--nt-mo)" : "var(--nt-dong)"} stroke={mo.has("901") ? "var(--nt-mo)" : "var(--nt-dong)"} strokeWidth={1.5} />
        <text x={66} y={138} fontSize={12} fontWeight={700} fill="var(--kt-0f172a)">901</text>
        <text x={66} y={152} fontSize={10} fill={mo.has("901") ? "var(--nt-mo)" : "var(--nt-dong)"}>{mo.has("901") ? "mở" : "đóng"}</text>
      </g>
      <line x1={50} y1={153} x2={50} y2={276} stroke={dung ? "var(--kt-94a3b8)" : "var(--nt-15)"} strokeWidth={2.2} />
      <circle cx={50} cy={232} r={3.5} fill={dung ? "var(--kt-94a3b8)" : "var(--nt-15)"} />
      <path d="M50 232 L96 232 L96 50 L180 50 L180 66" fill="none" stroke={dung ? "var(--kt-94a3b8)" : "var(--nt-15)"} strokeWidth={2} />
      <text x={100} y={226} fontSize={10} fill="var(--bd-chu-truc)">TE1</text>
      <circle cx={50} cy={298} r={22} fill={mf.nen} stroke={mf.vien} strokeWidth={2.5} />
      <path d="M38 298 q6 -10 12 0 t12 0" fill="none" stroke={mf.song} strokeWidth={2.2} />
      <text x={50} y={336} textAnchor="middle" fontSize={13} fontWeight={700} fill="var(--kt-0f172a)">H1</text>
      <g transform="translate(110 0)">

      {/* MBA kích từ và cầu chỉnh lưu */}
      <circle cx={70} cy={78} r={12} fill="none" stroke={mauDC} strokeWidth={2} />
      <circle cx={70} cy={96} r={12} fill="none" stroke={mauDC} strokeWidth={2} />
      <text x={90} y={84} fontSize={12} fontWeight={600} fill="var(--kt-334155)">MBA kích từ</text>
      <text x={90} y={99} fontSize={11} fill="var(--bd-chu-truc)">TE1 · phía xoay chiều</text>
      <line x1={70} y1={108} x2={70} y2={124} stroke={mauDC} strokeWidth={2} />
      <rect x={35} y={124} width={70} height={48} rx={4} fill="var(--kt-f8fafc)" stroke="var(--kt-64748b)" />
      <text x={70} y={144} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--kt-334155)">Cầu chỉnh</text>
      <text x={70} y={158} textAnchor="middle" fontSize={11} fontWeight={600} fill="var(--kt-334155)">lưu</text>

      {/* Thanh cực dương qua FCB tới cuộn rotor */}
      <line x1={105} y1={136} x2={190} y2={136} stroke={mauDC} strokeWidth={2.5} />
      <circle cx={190} cy={136} r={3} fill={mauDC} />
      <line x1={190} y1={136} x2={fcbMo ? 224 : 230} y2={fcbMo ? 118 : 136} stroke={fcbMo ? "var(--kt-16a34a)" : "var(--kt-334155)"} strokeWidth={2.5} />
      <circle cx={230} cy={136} r={3} fill={mauDC} />
      <text x={210} y={126} textAnchor="middle" fontSize={12} fontWeight={600} fill={fcbMo ? "var(--kt-16a34a)" : "var(--kt-334155)"}>FCB</text>
      <line x1={230} y1={136} x2={xR} y2={136} stroke={mauDC} strokeWidth={2.5} />
      <line x1={xR} y1={136} x2={xR} y2={yTren} stroke={mauDC} strokeWidth={2.5} />
      <text x={xR - 10} y={152} textAnchor="end" fontSize={13} fontWeight={700} fill="var(--kt-dc2626)">+</text>
      <path d={cuon.join(" ")} fill="none" stroke={coDC ? "var(--kt-b45309)" : "var(--kt-d6d3d1)"} strokeWidth={3} />
      <text x={xR - 12} y={216} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--kt-334155)">Cuộn</text>
      <text x={xR - 12} y={231} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--kt-334155)">rotor</text>
      <line x1={xR} y1={yDuoi} x2={xR} y2={292} stroke={mauDC} strokeWidth={2.5} />
      <text x={xR - 10} y={290} textAnchor="end" fontSize={14} fontWeight={700} fill="var(--bd-duong)">−</text>
      <line x1={xR} y1={292} x2={70} y2={292} stroke={mauDC} strokeWidth={2.5} />
      <line x1={70} y1={292} x2={70} y2={172} stroke={mauDC} strokeWidth={2.5} />

      {/* Điện dung rotor – đất (nét đứt, rơ le bù) */}
      <path d={`M${xR} 150 L470 150 L470 296 M470 304 L470 ${yDat}`} fill="none" stroke="var(--kt-94a3b8)" strokeWidth={1.2} strokeDasharray="4 4" />
      <line x1={458} y1={296} x2={482} y2={296} stroke="var(--kt-94a3b8)" strokeWidth={2} />
      <line x1={458} y1={304} x2={482} y2={304} stroke="var(--kt-94a3b8)" strokeWidth={2} />
      <text x={488} y={296} fontSize={11} fill="var(--bd-chu-truc)">C rotor–đất</text>
      <text x={488} y={310} fontSize={11} fill="var(--bd-chu-truc)">(rơ le bù)</text>

      {/* Nhánh bơm: Rp → RXTTE4 → 321 → trục máy */}
      <circle cx={160} cy={292} r={3.5} fill="var(--kt-334155)" />
      <line x1={160} y1={292} x2={160} y2={306} stroke="var(--kt-334155)" strokeWidth={2} />
      <rect x={152} y={306} width={16} height={30} fill="var(--kt-fff)" stroke="var(--kt-334155)" strokeWidth={1.6} />
      <text x={146} y={318} textAnchor="end" fontSize={11} fontWeight={600} fill="var(--kt-334155)">Rp {fmt(s.rp, 0)} Ω</text>
      <text x={146} y={332} textAnchor="end" fontSize={10} fill="var(--bd-chu-truc)">(RJ1D)</text>
      <line x1={160} y1={336} x2={160} y2={352} stroke="var(--kt-334155)" strokeWidth={2} />
      <rect x={40} y={352} width={170} height={72} rx={6} fill="var(--kt-eff6ff)" stroke="var(--bd-duong)" strokeWidth={1.4} />
      <text x={125} y={370} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--kt-1e3a8a)">RXTTE4 · bộ bơm</text>
      <text x={125} y={386} textAnchor="middle" fontSize={11} fill="var(--kt-1e40af)">R {fmt(s.r, 0)} Ω · C {fmt(s.c, 1)} µF</text>
      <text x={125} y={401} textAnchor="middle" fontSize={11} fill="var(--kt-1e40af)">bơm ~{fmt(s.uBom, 0)} V, 50 Hz</text>
      <text x={125} y={416} textAnchor="middle" fontSize={10} fill="var(--bd-nguong)">nguồn TU9T1 (luôn có áp)</text>
      <line x1={125} y1={424} x2={125} y2={yDat} stroke="var(--kt-334155)" strokeWidth={2} />
      <text x={131} y={439} fontSize={10} fill="var(--bd-chu-truc)">321</text>
      <rect x={226} y={352} width={66} height={72} rx={6} fill="var(--kt-f5f3ff)" stroke="var(--kt-6d28d9)" strokeWidth={1.4} />
      <text x={259} y={382} textAnchor="middle" fontSize={12} fontWeight={700} fill="var(--kt-5b21b6)">REG670</text>
      <text x={259} y={398} textAnchor="middle" fontSize={11} fill="var(--kt-6d28d9)">64R</text>
      <line x1={210} y1={376} x2={224} y2={376} stroke="var(--kt-6d28d9)" strokeWidth={1.4} markerEnd="url(#mt64r)" />
      <line x1={210} y1={404} x2={224} y2={404} stroke="var(--kt-6d28d9)" strokeWidth={1.4} markerEnd="url(#mt64r)" />
      <text x={217} y={372} textAnchor="middle" fontSize={9} fill="var(--kt-6d28d9)">U</text>
      <text x={217} y={400} textAnchor="middle" fontSize={9} fill="var(--kt-6d28d9)">I</text>
      <defs><marker id="mt64r" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0 L6 3 L0 6 z" fill="var(--kt-6d28d9)" /></marker></defs>

      {/* Đất / trục máy phát */}
      <line x1={14} y1={yDat} x2={546} y2={yDat} stroke="var(--kt-475569)" strokeWidth={2} />
      {Array.from({ length: 27 }, (_, k) => <line key={k} x1={20 + k * 20} y1={yDat} x2={12 + k * 20} y2={yDat + 8} stroke="var(--kt-94a3b8)" />)}
      <text x={546} y={466} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">Trục máy phát (đất)</text>

      {/* Dòng bơm chạy vòng: nhạt khi bình thường, đỏ đậm khi chạm đất */}
      <path d={duongBom} fill="none" stroke={suCo ? "var(--kt-dc2626)" : "var(--kt-60a5fa)"} strokeWidth={suCo ? 3 : 1.6} opacity={suCo ? 0.85 : 0.6} strokeDasharray="8 6">
        <animate attributeName="stroke-dashoffset" from="28" to="0" dur={suCo ? "0.7s" : "2s"} repeatCount="indefinite" />
      </path>

      {/* Nhánh chạm đất */}
      {suCo && vt.loai === "rotor" && <g>
        <line x1={xR} y1={yF} x2={390} y2={yF} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <line x1={390} y1={yF} x2={390} y2={360} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <rect x={382} y={360} width={16} height={40} fill="var(--bd-vung-cat)" stroke="var(--kt-dc2626)" strokeWidth={1.6} />
        <line x1={390} y1={400} x2={390} y2={yDat} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <text x={404} y={376} fontSize={12} fontWeight={700} fill="var(--bd-chu-cat)">Rf</text>
        <text x={404} y={392} fontSize={11} fill="var(--bd-chu-cat)">{ghiR(rf)}</text>
        <circle cx={xR} cy={yF} r={7} fill="var(--kt-dc2626)" stroke="var(--kt-fff)" strokeWidth={2} />
        <text x={320} y={yF - 8} fontSize={11} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">điểm chạm đất</text>
      </g>}
      {suCo && vt.loai === "ac" && <g>
        <line x1={70} y1={116} x2={22} y2={116} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <line x1={22} y1={116} x2={22} y2={360} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <rect x={14} y={360} width={16} height={40} fill="var(--bd-vung-cat)" stroke="var(--kt-dc2626)" strokeWidth={1.6} />
        <line x1={22} y1={400} x2={22} y2={yDat} stroke="var(--kt-dc2626)" strokeWidth={2} />
        <text x={22} y={354} textAnchor="middle" fontSize={11} fontWeight={700} fill="var(--bd-chu-cat)">Rf</text>
        <circle cx={70} cy={116} r={7} fill="var(--kt-dc2626)" stroke="var(--kt-fff)" strokeWidth={2} />
      </g>}
      {onKeo && <rect x={xR - 24} y={yTren} width={60} height={yDuoi - yTren} fill="transparent" className="cursor-ns-resize"
        onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); keoP(e) }}
        onPointerMove={(e) => { if (keo.current) keoP(e) }} onPointerUp={() => { keo.current = false }} />}

      {/* Nút tình huống bấm trên sơ đồ */}
      {nut.map((n) => (
        <g key={n.so} className="cursor-pointer" onClick={n.bam}>
          <title>{n.ten}</title>
          <circle cx={n.x} cy={n.y} r={n.on ? 11 : 9} fill={n.on ? "var(--kt-dc2626)" : "var(--kt-fff)"} stroke="var(--kt-dc2626)" strokeWidth={2} />
          <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={n.on ? "var(--kt-fff)" : "var(--kt-dc2626)"}>{n.so}</text>
        </g>
      ))}

      {/* Số đo */}
      <rect x={352} y={46} width={196} height={96} rx={8} fill="var(--kt-fff)" stroke="var(--bd-luoi)" />
      <text x={364} y={66} fontSize={12} fill="var(--bd-chu-truc)">Áp bơm U</text><text x={536} y={66} textAnchor="end" fontSize={13} fontWeight={600} fontFamily="ui-monospace,monospace" fill="var(--kt-0f172a)">{fmt(s.uBom, 1)} V</text>
      <text x={364} y={90} fontSize={12} fill="var(--bd-chu-truc)">Dòng rơ le đo I</text><text x={364} y={102} fontSize={9.5} fill="var(--bd-chu-truc)">(qua biến dòng 1:10)</text><text x={536} y={90} textAnchor="end" fontSize={13} fontWeight={600} fontFamily="ui-monospace,monospace" fill={suCo ? "var(--kt-b91c1c)" : "var(--kt-0f172a)"}>{fmt(i, i < 1 ? 2 : 1)} mA</text>
      <text x={364} y={124} fontSize={12} fill="var(--bd-chu-truc)">R đo (rơ le tính)</text><text x={536} y={124} textAnchor="end" fontSize={13} fontWeight={600} fontFamily="ui-monospace,monospace" fill={rNay <= s.r2 ? "var(--kt-b91c1c)" : rNay <= s.r1 ? "var(--kt-b45309)" : "var(--kt-166534)"}>{ghiR(rNay)}</text>
      </g>
    </svg>
  )
}

/* ---------- Đồ thị điện trở đo theo thời gian (thang log) + dải CẤP 1, CẤP 2, TRIP ---------- */
type Lan = { c1: [number, number][]; al: [number, number][]; c2: [number, number][]; tr: [number, number][]; moc: number[] }
const Y_LO = -1, Y_HI = 4 // 0,1 kΩ … 10 MΩ
function DoThi64R({ s, tMax, fn, troi, lan, xem }: { s: TriSo64R; tMax: number; fn: (t: number) => number; troi: number | null; lan: Lan | null; xem: boolean }) {
  const W = 640, L = 64, R = 14, T = 14, PB = 250, LS = PB + 34, HL = 30, H = LS + 3 * HL + 30
  const px = (t: number) => L + (t / tMax) * (W - L - R)
  const py = (r: number) => T + ((Y_HI - Math.min(Y_HI, Math.max(Y_LO, lg(Math.max(1e-6, r))))) / (Y_HI - Y_LO)) * (PB - T)
  const buocT = tMax > 30 ? 5 : tMax > 12 ? 2 : tMax > 5 ? 1 : 0.5
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const tCuoi = troi == null ? tMax : Math.min(troi, tMax)
  const duong = (den: number) => {
    const n = 500, ds: string[] = []
    for (let k = 0; k <= n; k++) { const t = (den * k) / n; ds.push(`${k ? "L" : "M"}${px(t).toFixed(1)} ${py(fn(t)).toFixed(1)}`) }
    return ds.join(" ")
  }
  const bac = (ds: [number, number][], y: number) => {
    const lo = y + 20, hi = y, pts = [`M${px(0)} ${lo}`]
    ds.forEach(([a, b]) => { const xa = px(Math.min(a, tMax)), xb = px(Math.min(b, tMax)); pts.push(`L${xa} ${lo} L${xa} ${hi} L${xb} ${hi} L${xb} ${lo}`) })
    pts.push(`L${px(tCuoi)} ${lo}`)
    return pts.join(" ")
  }
  const DAI: [string, keyof Lan, string][] = [["CẤP 1", "c1", "var(--kt-d97706)"], ["CẤP 2", "c2", "var(--kt-d97706)"], ["TRIP", "tr", "var(--kt-dc2626)"]]
  const NHAN: [number, string][] = [[0.1, "0,1 kΩ"], [1, "1 kΩ"], [10, "10 kΩ"], [100, "100 kΩ"], [1000, "1 MΩ"], [10000, "10 MΩ"]]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-lg border bg-card" role="img" aria-label="Điện trở cách điện rotor đo được theo thời gian, ngưỡng bảo vệ 64R và tín hiệu">
      <rect x={L} y={py(s.r1)} width={W - L - R} height={PB - py(s.r1)} fill="var(--bd-vung-cat-ham)" opacity={0.6} />
      <rect x={L} y={py(s.r2)} width={W - L - R} height={PB - py(s.r2)} fill="var(--bd-vung-cat)" opacity={0.9} />
      {NHAN.map(([r, t]) => <g key={r}>
        <line x1={L} y1={py(r)} x2={W - R} y2={py(r)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(r) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{t}</text>
      </g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T} x2={px(t)} y2={PB} stroke="var(--bd-luoi)" />
        <text x={px(t)} y={PB + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, buocT < 1 ? 1 : 0)}</text>
      </g>)}
      <line x1={L} y1={PB} x2={W - R} y2={PB} stroke="var(--kt-94a3b8)" />
      <line x1={L} y1={T} x2={L} y2={PB} stroke="var(--kt-94a3b8)" />
      <text x={W - R} y={PB + 28} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Thời gian (s)</text>
      <text transform={`translate(14 ${(T + PB) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">Điện trở rotor – đất</text>
      <line x1={L} y1={py(s.r1)} x2={W - R} y2={py(s.r1)} stroke="var(--bd-nguong)" strokeWidth={2.2} />
      <text x={W - R - 6} y={py(s.r1) - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-nguong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        Cấp 1 · {fmt(s.r1, 0)} kΩ: báo tín hiệu sau {fmt(s.t1, 0)} s</text>
      <line x1={L} y1={py(s.r2)} x2={W - R} y2={py(s.r2)} stroke="var(--kt-dc2626)" strokeWidth={2.2} />
      <text x={W - R - 6} y={py(s.r2) - 6} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
        Cấp 2 · {fmt(s.r2, 0)} kΩ: cắt sau {fmt(s.t2, 0)} s</text>
      <text x={L + 8} y={py(R_TOT) - 6} fontSize={11} fill="var(--kt-166534)">Cách điện tốt (giả định {ghiR(R_TOT)})</text>

      {lan && lan.moc.filter((t) => t <= tCuoi).map((t, k) => <line key={k} x1={px(t)} y1={T} x2={px(t)} y2={LS + 2 * HL + 20} stroke="var(--kt-94a3b8)" strokeDasharray="3 3" />)}
      <path d={duong(tCuoi)} fill="none" stroke="var(--bd-duong)" strokeWidth={2.5} opacity={xem ? 0.45 : 1} strokeDasharray={xem ? "5 4" : undefined} />
      {troi != null && (() => { const t = Math.min(troi, tMax); return <circle cx={px(t)} cy={py(fn(t))} r={6} fill="var(--bd-diem)" stroke="var(--bd-diem)" strokeWidth={2} /> })()}

      {DAI.map(([ten, k, mau], j) => <g key={k}>
        <text x={L - 6} y={LS + j * HL + 14} textAnchor="end" fontSize={10} fontWeight={600} fill={k === "tr" ? "var(--kt-b91c1c)" : "var(--kt-a16207)"}>{ten}</text>
        <line x1={L} y1={LS + j * HL + 20} x2={W - R} y2={LS + j * HL + 20} stroke="var(--bd-luoi)" />
        {lan && troi != null && <path d={bac(lan[k] as [number, number][], LS + j * HL)} fill="none" stroke={mau} strokeWidth={2} />}
        {k === "c1" && lan && troi != null && lan.al.map(([a, b], q) => (
          <rect key={q} x={px(Math.min(a, tMax))} y={LS + 1} width={Math.max(2, px(Math.min(b, tMax)) - px(Math.min(a, tMax)))} height={18} fill="var(--kt-fcd34d)" opacity={0.6} />))}
      </g>)}
      {lan && troi != null && lan.al.length > 0 && <text x={px(Math.min(lan.al[0][0], tMax)) + 4} y={LS + 13} fontSize={10} fontWeight={600} fill="var(--kt-92400e)">64R ACTION</text>}
    </svg>
  )
}

/* ---------- Trang 64R ---------- */
export function Trang64R({ ts, s21, s64r, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s64r: TriSo64R; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ chạm đất rotor")
  const s = s64r
  const ref = useRef<M>({
    sc: null, rMin: 3, rf: 0, vt: { loai: "rotor", p: 0.5 }, rBom: 5,
    dangChay: false, t0: 0, troi: 0, kq: null, events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", khongTD: false,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const kq16 = moPhong64R(s, "16", { rMin: m.rMin })
  const kq17 = moPhong64R(s, "17", { rf: m.rf, vt: m.vt })

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.dangChay = false; m.kq = null; m.troi = 0; m.khongTD = false }
  const ghi = (src: string, ev: string, cls: Cls, det: string, t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  /* Phát lại kết quả tính trước: mỗi sự kiện đúng lúc của nó */
  const phat = (kq: KQ64R, cuoi: (() => void) | null) => {
    m.kq = kq
    kq.ev.forEach((e) => henLuc(e.t, () => { ghi(e.src, e.ev, e.cls, e.det, e.t); e.den?.forEach((k) => m.lampsOn.add(k)); e.mo?.forEach((b) => m.mo.add(b)) }))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = kq.chay ? t : Math.min(t, kq.tHet)
      if (!kq.chay && t >= kq.tHet) { cuoi?.(); dungPhat(); m.dangChay = false }
      ve()
    }, 40)
  }
  const ketThuc = (kq: KQ64R, them: string) => ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng. " + them, Math.round(kq.tHet * 1000) + 1)
  const giuKD = (kq: KQ64R) => kq.ev.some((e) => e.ev === "KHỞI ĐỘNG")
    ? "Chạm đất vẫn còn: 64R giữ trạng thái khởi động, không trở về (nguồn bơm từ TU9T1 vẫn có áp)" : "Điện trở chưa xuống tới ngưỡng, 64R không tác động"

  const khongTDKhac = () => { if (tatCa) ghi("87, 21, 40, 46, 64S", "KHÔNG TÁC ĐỘNG", "grey", "Chạm đất một điểm ở mạch kích từ không sinh dòng sự cố phía stato", 5) }
  const chon16 = () => {
    moi(); m.sc = "16"; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_16}: điện trở rotor – đất giảm từ ${ghiR(R_TOT)} xuống ${ghiR(m.rMin)} (thời gian rút gọn ${fmt(T16, 0)} s, thực tế có thể nhiều ngày)` + (tatCa ? "" : " (chỉ xét 64R)"), 0)
    khongTDKhac()
    phat(kq16, () => ketThuc(kq16, giuKD(kq16)))
  }
  const chon17 = () => {
    moi(); m.sc = "17"; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_17} ${tenViTri(m.vt)}, Rf = ${ghiR(m.rf)}; dòng rơ le đo tăng lên ${fmt(iRL(s, m.rf), 0)} mA` + (tatCa ? "" : " (chỉ xét 64R)"), 0)
    khongTDKhac()
    phat(kq17, () => ketThuc(kq17, giuKD(kq17)))
  }

  /* Ngắn mạch ①–⑤ phía stato: cách điện rotor vẫn tốt, 64R không tác động */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten}` + (tatCa ? "" : " (chỉ xét 64R, sự cố không được cắt)"), 0)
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
        mc.forEach((b) => { const tt = xoa! + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65); henLuc(tt, () => { m.mo.add(b); ghi(TENMC[b], "MỞ", "green", "Máy cắt đã mở (do 87 cắt)", tt) }) })
        xoa += 80
      } else if (f.id === "5") {
        henLuc(T_XOA_DZ, () => ghi("BV đường dây", "CẮT", "red", "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)", T_XOA_DZ))
        henLuc(T_XOA_DZ + 65, () => { m.mo.add("271"); m.mo.add("273"); ghi(TENMC["271"], "MỞ", "green", "Máy cắt đã mở", T_XOA_DZ + 65); ghi(TENMC["273"], "MỞ", "green", "Máy cắt đã mở", T_XOA_DZ + 65) })
        xoa = T_XOA_DZ + 65
      }
      if (v.v2 && xoa != null) henLuc(xoa + 5, () => ghi("21", "TRỞ VỀ", "green", "Sự cố đã được cắt trước khi hết thời gian trễ của 21", xoa! + 5))
      tHet = ((xoa ?? 0) + 1500) / 1000
    }
    henLuc(8, () => ghi("64R", "KHÔNG TÁC ĐỘNG", "grey", `Sự cố phía stato, cách điện rotor vẫn tốt (R ≈ ${ghiR(R_TOT)}, dòng rơ le đo ${fmt(iRL(s, R_TOT), 2)} mA)`, 8))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = Math.min(t, tHet)
      if (t >= tHet) { ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", Math.round(tHet * 1000)); dungPhat(); m.dangChay = false }
      ve()
    }, 20)
  }

  /* Bơm thử: nối điện trở thử giữa cực âm rotor và đất; rơ le tự bơm, hợp bộ ghi thời gian tác động */
  const bom = () => {
    moi(); m.sc = null; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Nối điện trở thử ${ghiR(m.rBom)} giữa rotor và đất: dòng rơ le đo ${fmt(iRL(s, m.rBom), 1)} mA, rơ le đo ${ghiR(m.rBom)}`, 0)
    const kq = moPhong64R(s, "bom", { rf: m.rBom })
    if (kq.chay) {
      henLuc(1000, () => { m.khongTD = true; ghi("64R", "KHÔNG TÁC ĐỘNG", "grey", `R ${ghiR(m.rBom)} > ${fmt(s.r1, 0)} kΩ: không khởi động; điện trở thử vẫn nối đến khi bấm dừng`, 1000) })
      phat(kq, null)
    } else phat(kq, () => { m.dangChay = false })
  }
  const thoi = () => {
    const kd = m.events.some((e) => e.ev === "KHỞI ĐỘNG") && !m.events.some((e) => e.ev === "TRỞ VỀ")
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else { ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Tháo điện trở thử", bayGio()); if (kd) ghi("64R", "TRỞ VỀ", "green", "Tháo điện trở thử trước khi đủ thời gian", bayGio()) }
  }
  const lamLai = () => { moi(); m.sc = null; ve() }
  const DIEM: { r: number; g: string }[] = [
    { r: s.r1, g: `Đúng ngưỡng cấp 1: báo tín hiệu sau ${fmt(s.t1, 0)} s (biên bản 2 s)` },
    { r: 4.9, g: `Dưới ngưỡng cấp 1: báo tín hiệu sau ${fmt(s.t1, 0)} s` },
    { r: s.r2, g: `Đúng ngưỡng cấp 2: cắt sau ${fmt(s.t2, 0)} s (biên bản 1 s), cấp 1 báo sau ${fmt(s.t1, 0)} s` },
    { r: 0.9, g: `Dưới ngưỡng cấp 2: cắt sau ${fmt(s.t2, 0)} s` },
    { r: 5.1, g: "Trên ngưỡng cấp 1: không tác động" },
  ]

  /* Hiển thị */
  const la16 = m.sc === "16", la17 = m.sc === "17"
  const kqVe = la16 ? kq16 : la17 ? kq17 : m.kq
  const xemTruoc = (la16 || la17) && !m.events.length
  const troi = m.sc || m.events.length ? m.troi : null
  const tMax = fault ? 2.5 : kqVe ? (kqVe.chay ? Math.max(5, m.troi + 1) : kqVe.tHet) : 5
  const fnR = (t: number) => fault ? R_TOT : kqVe ? (mauLuc64R(kqVe.mau, t)?.r ?? R_TOT) : (m.events.length ? m.rBom : R_TOT)
  const rNay = troi != null ? fnR(Math.min(troi, tMax)) : la17 ? m.rf : R_TOT
  const suCoSoDo = (la17 && (m.events.length > 0 || xemTruoc)) || (la16 && rNay < 200) || (!m.sc && m.events.length > 0 && m.dangChay)
  const vtSoDo: ViTri = la17 ? m.vt : { loai: "rotor", p: 0.85 }
  const rfSoDo = la17 ? m.rf : la16 ? rNay : m.rBom
  const coDen = m.lampsOn.size > 0
  const cat = m.events.some((e) => e.src === "64R cấp 2" && e.ev === "CẮT")
  const daBao = m.lampsOn.has("AL")
  const lan: Lan = (() => {
    const c1: [number, number][] = [], al: [number, number][] = [], c2: [number, number][] = [], tr: [number, number][] = [], moc: number[] = []
    let a1: number | null = null, aa: number | null = null, a2: number | null = null, b: number | null = null
    for (const e of [...m.events].sort((x, y) => x.t - y.t)) {
      const t = e.t / 1000
      if (e.src === "64R cấp 1") { if (e.ev === "KHỞI ĐỘNG") { a1 = t; moc.push(t) } else if (e.ev === "BÁO ALARM") { aa = t; moc.push(t) } }
      else if (e.src === "64R cấp 2") { if (e.ev === "KHỞI ĐỘNG") a2 = t; else if (e.ev === "CẮT") { b = t; moc.push(t) } }
      else if (e.src === "64R" && e.ev === "TRỞ VỀ") {
        if (a1 != null) c1.push([a1, t]); if (aa != null) al.push([aa, t]); if (a2 != null) c2.push([a2, t]); if (b != null) tr.push([b, t]); a1 = aa = a2 = b = null
      }
    }
    if (a1 != null) c1.push([a1, m.troi]); if (aa != null) al.push([aa, m.troi]); if (a2 != null) c2.push([a2, m.troi]); if (b != null) tr.push([b, m.troi])
    return { c1, al, c2, tr, moc }
  })()
  const tomTat = (k: KQ64R) => k.tCat != null ? `64R cắt ~${fmt(k.tCat, 2)} s` : k.tAl != null ? `báo tín hiệu ~${fmt(k.tAl, 2)} s` : "64R không tác động"
  const mauNhan = (k: KQ64R) => k.tCat != null ? "bg-red-100 text-red-800" : k.tAl != null ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-800"
  const thanhKeo = (nac: number[], v: number, dat: (x: number) => void, nhan: string) => (
    <label className="flex items-center gap-3 text-[13px]">
      <span className="w-32 shrink-0 text-muted-foreground">{nhan}</span>
      <input type="range" min={0} max={nac.length - 1} step={1} value={Math.max(0, nac.indexOf(v))} disabled={m.dangChay} className="min-w-0 flex-1 accent-primary"
        onChange={(e) => { dat(nac[Number(e.target.value)]); ve() }} />
      <span className="w-20 shrink-0 text-right font-mono tabular-nums">{ghiR(v)}</span>
    </label>
  )
  const VT_MAU: [string, ViTri][] = [["Gần cực +", { loai: "rotor", p: 0.1 }], ["Giữa cuộn", { loai: "rotor", p: 0.5 }], ["Gần cực −", { loai: "rotor", p: 0.9 }], ["Phía xoay chiều", { loai: "ac" }]]
  const cungVt = (a: ViTri, b: ViTri) => a.loai === b.loai && (a.loai === "ac" || Math.abs(a.p - (b as { p: number }).p) < 0.05)

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "64R" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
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
            <SoDo64R s={s} mo={m.mo} suCo={suCoSoDo} vt={vtSoDo} rf={rfSoDo} rNay={rNay}
              nut={[{ so: "16", on: la16, bam: () => chon16(), ten: SU_CO_16, x: 258, y: 182 }, { so: "17", on: la17, bam: () => chon17(), ten: SU_CO_17, x: 258, y: 256 }]}
              onKeo={la17 || !m.sc ? (p) => { if (m.dangChay) return; m.vt = { loai: "rotor", p }; if (m.sc !== "17") { moi(); m.sc = "17" } else lamLai17(); ve() } : null} />
            <p className="t-ghichu">Kéo điểm đỏ dọc cuộn rotor để đổi vị trí chạm đất (tình huống 17). Điện trở cuộn rotor rất nhỏ so với Rf và áp một chiều bị tụ chặn, nên vị trí chạm đất gần như không làm đổi dòng bơm.</p>
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="64R" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="text-[12px] text-muted-foreground">64R không tác động</span>
                </button>
              ))}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la16 && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon16()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq16.tCat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>16</span>
                  <span className="min-w-0 flex-1">{SU_CO_16} (ẩm, bụi than, già hóa)</span>
                  <span className={cn("nhan-kq rounded px-1.5 py-0.5 text-[12px] font-semibold", mauNhan(kq16))}>{tomTat(kq16)}</span>
                </button>
                {thanhKeo(NAC_16, m.rMin, (x) => { m.rMin = x; if (la16) lamLai() }, "R thấp nhất")}
                <p className="text-[12px] text-muted-foreground">Cách điện giảm từ {ghiR(R_TOT)} xuống {ghiR(m.rMin)} trong {fmt(T16, 0)} s (rút gọn).{" "}
                  {kq16.tCat != null ? `Xuống dưới ${fmt(s.r2, 0)} kΩ: cấp 2 cắt ~${fmt(kq16.tCat, 2)} s.` : kq16.tAl != null ? `Xuống dưới ${fmt(s.r1, 0)} kΩ: báo tín hiệu ~${fmt(kq16.tAl, 2)} s, không cắt.` : `Chưa xuống tới ${fmt(s.r1, 0)} kΩ: không tác động.`}</p>
              </div>
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", la17 && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={() => chon17()} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq17.tCat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>17</span>
                  <span className="min-w-0 flex-1">{SU_CO_17} (chạm đất đột ngột)</span>
                  <span className={cn("nhan-kq rounded px-1.5 py-0.5 text-[12px] font-semibold", mauNhan(kq17))}>{tomTat(kq17)}</span>
                </button>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="w-32 shrink-0 text-[13px] text-muted-foreground">Vị trí</span>
                  {VT_MAU.map(([t, v]) => (
                    <button key={t} type="button" disabled={m.dangChay} onClick={() => { m.vt = v; if (la17) lamLai17(); ve() }}
                      className={cn("rounded-full border px-2 py-0.5 disabled:opacity-50", cungVt(m.vt, v) ? "border-blue-300 bg-blue-100 font-semibold text-blue-800" : "hover:bg-muted")}>{t}</button>
                  ))}
                </div>
                {thanhKeo(NAC_17, m.rf, (x) => { m.rf = x; if (la17) lamLai17() }, "Điện trở chạm đất Rf")}
                <p className="t-ghichu">Chạm đất đột ngột thường là chạm chết, điện trở gần 0 Ω.</p>
                {m.vt.loai === "ac" && <p className="t-ghichu">Chạm phía hạ áp TE1: thực tế áp xoay chiều của TE1 cộng thêm vào áp bơm nên rơ le còn dễ tác động hơn mô phỏng. Chỉ thấy khi MC FCB đóng; phía cao áp TE1 thuộc 59N / 64N.</p>}
                <p className="text-[12px] text-muted-foreground">Chạm đất {tenViTri(m.vt)}, Rf {ghiR(m.rf)}: dòng rơ le đo {fmt(iRL(s, m.rf), 0)} mA.{" "}
                  {kq17.tCat != null ? `Cấp 2 cắt ${fmt(kq17.tCat, 2)} s (MC 901, FCB, dừng máy), cấp 1 vẫn báo tín hiệu ${fmt(kq17.tAl!, 2)} s.` : kq17.tAl != null ? `Cấp 1 báo tín hiệu ${fmt(kq17.tAl, 2)} s, không cắt.` : "Trên ngưỡng cấp 1: không tác động."}</p>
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
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2 text-[14px]">
                {(() => {
                  const [nhan, mau] = cat ? ["Đã cắt", "bg-red-600 text-white"] : daBao ? ["Báo tín hiệu", "bg-amber-400 text-amber-950"]
                    : rNay <= s.r1 ? ["Vượt ngưỡng", "bg-amber-200 text-amber-950"] : ["Bình thường", "bg-green-100 text-green-800"]
                  return <Badge className={cn("text-[13px]", mau)}>{nhan}</Badge>
                })()}
                <span className="tabular-nums">R <span className="font-mono">{ghiR(rNay)}</span> · I rơ le <span className="font-mono">{fmt(iRL(s, rNay), 1)} mA</span>
                  {troi != null && <> · <span className="font-mono">{fmt(m.troi, 2)} s</span></>}</span>
              </div>
              <DoThi64R s={s} tMax={tMax} fn={fnR} troi={troi} lan={troi != null ? lan : null} xem={xemTruoc} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(nối điện trở thử giữa rotor và đất, rơ le tự bơm, hợp bộ ghi thời gian)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điện trở thử:</span>
                  {DIEM.map((d) => (
                    <button key={d.r} type="button" disabled={m.dangChay} onClick={() => { m.rBom = d.r; lamLai() }} title={d.g}
                      className={cn("rounded-full border px-2 py-0.5 disabled:opacity-50", m.rBom === d.r ? "border-blue-300 bg-blue-100 font-semibold text-blue-800" : "hover:bg-muted")}>{ghiR(d.r)}</button>
                  ))}
                  <div className="flex-1" />
                  <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                  {m.dangChay && m.sc && <Button size="sm" variant="outline" className="h-9" onClick={thoi}>Dừng</Button>}
                </div>
                <p className="t-ghichu">{ghiR(m.rBom)}: dòng rơ le đo {fmt(iRL(s, m.rBom), 1)} mA ·{" "}
                  {m.rBom <= s.r2 ? `cấp 2 cắt sau ${fmt(s.t2, 0)} s, cấp 1 báo sau ${fmt(s.t1, 0)} s` : m.rBom <= s.r1 ? `cấp 1 báo sau ${fmt(s.t1, 0)} s` : "trên ngưỡng, không tác động"}</p>
              </section>
              {la16 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">16. {SU_CO_16}.</b> Cuộn rotor bị ẩm, bám bụi than chổi than hoặc cách điện già đi làm điện trở rotor – đất giảm dần. Dòng bơm qua tụ tăng theo, rơ le tính ra điện trở nhỏ dần.
                Xuống dưới {fmt(s.r1, 0)} kΩ và giữ {fmt(s.t1, 0)} s thì báo "U1(2) RJ1B 64R ACTION" để vận hành kiểm tra, sấy hoặc vệ sinh khi có điều kiện; chưa cắt vì chạm đất một điểm chưa sinh dòng sự cố. Thời gian {fmt(T16, 0)} s là rút gọn.</p>}
              {la17 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">17. {SU_CO_17}.</b> Cách điện rotor bị đánh thủng, cuộn dây chạm vào thân rotor (nối với trục) qua Rf {ghiR(m.rf)}. Dòng bơm chạy vòng: RXTTE4 → Rp → cực âm rotor → điểm chạm đất → Rf → trục máy → cực 321 → về RXTTE4.
                Dưới {fmt(s.r2, 0)} kΩ giữ {fmt(s.t2, 0)} s thì cấp 2 cắt MC 901, FCB và dừng máy, vì nếu có thêm điểm chạm đất thứ hai sẽ ngắn mạch một phần cuộn rotor, gây rung và cháy. Chạm đất vẫn còn nên 64R giữ trạng thái khởi động; nguồn bơm lấy từ TU9T1 nên vẫn đo được sau khi tổ máy dừng.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Sự cố phía stato hoặc lưới, mạch kích từ vẫn cách điện tốt nên dòng bơm gần như bằng 0 và 64R không tác động. Sự cố do 87, 21 hoặc bảo vệ đường dây xử lý.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS64R.map((L) => {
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
                  const ds = [...m.mo].map((b) => b === "H1" ? "khởi động lại tổ máy" : TENMC[b]).join(", "); m.mo = new Set()
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa, chỉ làm khi đã xử lý xong chạm đất)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Cấp 1 chỉ báo "U1(2) RJ1B 64R ACTION"; cấp 2 báo U1(2) ELECTRIC TRIP, GCB TRIP, FIELD CB TRIP, SHUT DOWN. Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Cấp</TableHead><TableHead>Ngưỡng</TableHead><TableHead>Thời gian</TableHead><TableHead>Tác động</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Cấp 1</TableCell><TableCell className="font-mono">R ≤ {fmt(s.r1, 0)} kΩ · I ≥ {fmt(iRL(s, s.r1), 0)} mA</TableCell><TableCell className="font-mono">{fmt(s.t1, 0)} s</TableCell><TableCell>Báo "U1(2) RJ1B 64R ACTION", không cắt</TableCell></TableRow>
                  <TableRow><TableCell>Cấp 2</TableCell><TableCell className="font-mono">R ≤ {fmt(s.r2, 0)} kΩ · I ≥ {fmt(iRL(s, s.r2), 0)} mA</TableCell><TableCell className="font-mono">{fmt(s.t2, 0)} s</TableCell><TableCell>Cắt MC 901, FCB, dừng tổ máy</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>Mạch bơm</TableHead><TableHead className="text-right">Trị số</TableHead><TableHead>Kích từ Đồng Nai 4</TableHead><TableHead className="text-right">Trị số</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Rp ngoài (RJ1D)</TableCell><TableCell className="text-right font-mono">{fmt(s.rp, 0)} Ω</TableCell><TableCell>Áp / dòng kích từ định mức</TableCell><TableCell className="text-right font-mono">{KT64R.ufn} V / {KT64R.ifn} A</TableCell></TableRow>
                  <TableRow><TableCell>R trong RXTTE4</TableCell><TableCell className="text-right font-mono">{fmt(s.r, 0)} Ω</TableCell><TableCell>Áp / dòng kích từ không tải</TableCell><TableCell className="text-right font-mono">{KT64R.ufo} V / {KT64R.ifo} A</TableCell></TableRow>
                  <TableRow><TableCell>Tụ chặn C (dung kháng 50 Hz)</TableCell><TableCell className="text-right font-mono">{fmt(s.c, 1)} µF ({fmt(xc64(s), 1)} Ω)</TableCell><TableCell>Áp / dòng kích từ cường hành</TableCell><TableCell className="text-right font-mono">{KT64R.up} V / {KT64R.ip} A</TableCell></TableRow>
                  <TableRow><TableCell>Áp bơm (từ TU9T1)</TableCell><TableCell className="text-right font-mono">{fmt(s.uBom, 0)} V</TableCell><TableCell>Dòng rơ le đo khi chạm đất chết (0 Ω, qua biến dòng 1:10)</TableCell><TableCell className="text-right font-mono">{fmt(iRL(s, 0), 0)} mA</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Dòng bơm I = U : √((Rp + R + Rf)² + Xc²); rơ le đo I rồi tính ngược ra Rf. Bỏ qua điện dung rotor – đất (rơ le bù khi chỉnh định). Cách điện tốt giả định {ghiR(R_TOT)}.
                Biên bản thử: 5 kΩ tác động 2 s, 1 kΩ tác động 1 s. Nguồn: {s.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
                    <TableCell className="text-center font-mono tabular-nums text-(--chu-phu)"><span className="inline-block w-20 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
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

  function lamLai17() { moi(); m.sc = "17" }
}
