// Mô phỏng nguyên lý → Rơ le → 78 · Mất đồng bộ (GĐ17, F62–F67). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useEffect, useId, useMemo, useReducer, useRef } from "react"
import { useTenBV } from "./tenBV"
import { Info, RotateCcw } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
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
import { T_XOA_DZ, Z_SC, Z_TAI, vung21, type TriSo21 } from "./roLe21"
import { DiemTai, type CheDoTai } from "./diemTai"
import { trong40, type TriSo40 } from "./roLe40"
import { D0_DD, DIEM_BB78, LAMPS78, doanCat, nguongDD, xMinDD, zDD, dongBo78, donVi78, hinh78, viTri78, zRX, type DV78, type DonVi78, type Mau78, type TriSo78, type Z } from "./roLe78"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi78) => string) }
type M = {
  dv: DV78; sc: string | null; z: Z | null; I: number; U: number; goc: number; mw: number; tcl: number; cham: boolean
  dangChay: boolean; t0: number; cat: boolean; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  kd: boolean; dem: number; tMo: number // tMo: thời điểm (s, thời gian mô phỏng) đang hiển thị của ⑦
  vet: Z[] // các điểm đã bơm theo trình tự
  Xn: number // bơm dao động: độ cao đường đi qua trục X (Ω thứ cấp)
  dmax: number // bơm dao động: góc lệch lớn nhất (độ); 360 là trượt hết một vòng
  tdd: number // bơm dao động: thời gian một lần dao động (s)
  dd: number // góc δ đang bơm (độ)
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC", "CẮT SỰ CỐ"].includes(e.ev) && e.src !== "78" ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const rad = (d: number) => (d * Math.PI) / 180
const CHAM = 10 // phát chậm 10 lần
const MAU_DD = [
  { ten: "Quay đầu", mo: "B–C · δmax 240°", x: -5, dm: 240 },
  { ten: "Qua C–A", mo: "C–A · δmax 360°", x: 15, dm: 360 },
  { ten: "Trượt cực", mo: "B–C · δmax 360°", x: -5, dm: 360 },
] as const

/* ---------- Mặt phẳng tổng trở R–X cho 78 (đơn vị vẽ: Ω thứ cấp) ---------- */
function MatPhang78({ s, z, duong, daDi, vet, xem, dv, onKeo, tai }: {
  s: TriSo78; z: Z | null; duong: Z[]; daDi: number; vet: Z[]; xem: boolean; dv: DonVi78; onKeo: (z: Z) => void; tai: CheDoTai
}) {
  const xmin = -60, xmax = 100, ymin = -45, ymax = 45, W = 640, sc = W / (xmax - xmin), H = (ymax - ymin) * sc
  const px = (R: number) => (R - xmin) * sc, py = (X: number) => (ymax - X) * sc
  const P = (q: Z) => { const { R, X } = zRX(q, s.k); return { x: px(R), y: py(X) } }
  const h = hinh78(s)
  const thu = dv.ten === "Ω thứ cấp"
  const buoc = thu ? 10 : 0.2 * s.k
  const vachR: number[] = [], vachX: number[] = []
  for (let a = buoc; a <= xmax; a += buoc) vachR.push(a)
  for (let a = -buoc; a >= xmin; a -= buoc) vachR.push(a)
  for (let a = buoc; a <= ymax; a += buoc) vachX.push(a)
  for (let a = -buoc; a >= ymin; a -= buoc) vachX.push(a)
  const nhan = (a: number) => (thu ? fmt(a, 0) : fmt(a / s.k, 1))
  const keo = useRef(false)
  const idCat = "cat78-" + useId().replace(/:/g, "")
  const toZ = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const R = ((e.clientX - b.left) / b.width) * W / sc + xmin, X = ymax - ((e.clientY - b.top) / b.height) * H / sc
    onKeo({ m: Math.hypot(R, X) / s.k, a: (Math.atan2(X, R) * 180) / Math.PI })
  }
  const kep = (p: { x: number; y: number }) => ({ x: Math.min(W - 10, Math.max(10, p.x)), y: Math.min(H - 10, Math.max(10, p.y)) })
  let dot: { x: number; y: number; ngoai: boolean } | null = null
  if (z) { const p = P(z); const ngoai = p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10; dot = { ...kep(p), ngoai } }
  // Đường đi không ép vào mép khung (ép vào mép sẽ vẽ thành viền đè lên chữ); phần ra ngoài khung được cắt bỏ
  const gioi = (p: { x: number; y: number }) => ({ x: Math.min(6 * W, Math.max(-5 * W, p.x)), y: Math.min(6 * H, Math.max(-5 * H, p.y)) })
  // Khi δ qua 0° tổng trở nhảy qua vô cùng: ngắt nét ở đó để không vẽ đường nối ngang qua đồ thị
  const mkPath = (ds: Z[]) => ds.map(P).map((p, i, a) => {
    const q = gioi(p), nhay = i === 0 || Math.abs(p.x - a[i - 1].x) > 2 * W || Math.abs(p.y - a[i - 1].y) > 2 * H
    return `${nhay ? "M" : "L"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`
  }).join(" ")
  const path = mkPath(duong), pathDi = mkPath(duong.slice(0, daDi + 1)), pathVet = vet.length > 1 ? mkPath(vet) : ""
  const A = { x: px(0), y: py(h.A) }, B = { x: px(0), y: py(h.B) }, C = { x: px(0), y: py(h.C) }
  const E = { x: px(h.DE), y: py(h.D) }, F = { x: px(-h.DF), y: py(h.D) }
  const chu = (x: number, y: number, t: string, o: { a?: "start" | "end" | "middle"; c?: string; w?: number } = {}) =>
    <text x={x} y={y} textAnchor={o.a ?? "start"} fontSize={12} fontWeight={o.w ?? 600} fill={o.c ?? "var(--kt-1e3a8a)"} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{t}</text>
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Mặt phẳng tổng trở R–X của bảo vệ mất đồng bộ"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toZ(e) }}
      onPointerMove={(e) => { if (keo.current) toZ(e) }} onPointerUp={() => { keo.current = false }}>
      {vachR.map((a) => <g key={"r" + a}>
        <text x={px(a)} y={py(0) + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      {vachX.map((a) => <g key={"x" + a}>
        <line x1={0} y1={py(a)} x2={W} y2={py(a)} stroke="var(--bd-luoi)" />
        <text x={px(0) - 6} y={py(a) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      <line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke="var(--kt-94a3b8)" />
      <line x1={px(0)} y1={0} x2={px(0)} y2={H} stroke="var(--kt-94a3b8)" />
      <text x={W - 8} y={py(0) - 24} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">R ({dv.ten})</text>
      <text x={px(0) + 6} y={14} fontSize={12} fill="var(--bd-chu-truc)">X ({dv.ten})</text>
      <text x={W - 8} y={18} textAnchor="end" fontSize={12} fill="var(--kt-0f766e)">Tổ máy phát công suất (vùng tải) →</text>
      <text x={8} y={H - 10} fontSize={12} fill="var(--kt-9a3412)">← Trượt cực: điểm tổng trở đi từ phải sang trái</text>

      <defs><clipPath id={idCat}><rect x={0} y={0} width={W} height={H} /></clipPath></defs>
      {/* Hình thoi: nửa phải (khởi động) và nửa trái (cắt) */}
      <path d={`M${A.x} ${A.y} L${E.x} ${E.y} L${B.x} ${B.y} Z`} fill="var(--bd-vung-cat-ham)" />
      <path d={`M${A.x} ${A.y} L${F.x} ${F.y} L${B.x} ${B.y} Z`} fill="var(--bd-vung-cat)" />
      <path d={`M${A.x} ${A.y} L${E.x} ${E.y} L${B.x} ${B.y} L${F.x} ${F.y} Z`} fill="none" stroke="var(--bd-duong)" strokeWidth={3} strokeLinejoin="round" />
      <line x1={F.x} y1={F.y} x2={E.x} y2={E.y} stroke="var(--kt-94a3b8)" strokeDasharray="4 3" />
      {/* Đoạn AB: B–C vùng 1 (đỏ), C–A vùng 2 */}
      <line x1={B.x} y1={B.y} x2={C.x} y2={C.y} stroke="var(--kt-dc2626)" strokeWidth={5} strokeLinecap="round" />
      <line x1={C.x} y1={C.y} x2={A.x} y2={A.y} stroke={s.v2 ? "var(--kt-ea580c)" : "var(--kt-fb923c)"} strokeWidth={5} strokeDasharray={s.v2 ? undefined : "5 3"} />
      {chu(A.x + 8, A.y - 4, `A · ${dv.D(h.A / s.k)} (ZA ${s.za} %)`)}
      {chu(B.x + 8, B.y + 14, `B · −${dv.D(-h.B / s.k)} (ZB ${s.zb} %)`)}
      {chu(C.x - 7, C.y + 4, "C", { a: "end", c: "var(--kt-b91c1c)", w: 700 })}
      <text x={C.x - 7} y={C.y + 16} textAnchor="end" fontSize={10} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{dv.D(h.C / s.k)}</text>
      {chu(px(0) + 8, py(h.B * 0.62), "vùng 1", { c: "var(--kt-b91c1c)", w: 600 })}
      {chu(px(0) - 8, py((h.C + h.A) / 2) + 4, s.v2 ? "vùng 2" : "vùng 2 (tắt)", { a: "end", c: "var(--kt-c2410c)", w: 600 })}
      {chu(E.x + 6, E.y + 4, `E · ${s.sa}°`)}
      {chu(F.x - 6, F.y + 4, `F · ${s.ta}°`, { a: "end" })}
      <circle cx={px(h.G)} cy={py(0)} r={4} fill="var(--kt-fff)" stroke="var(--bd-duong)" strokeWidth={2} />
      <circle cx={px(-h.H)} cy={py(0)} r={4} fill="var(--kt-fff)" stroke="var(--bd-duong)" strokeWidth={2} />
      {chu(px(h.G) + 6, py(0) - 24, `G ${dv.D(h.G / s.k)}`, { c: "var(--kt-64748b)", w: 500 })}
      {chu(px(-h.H) - 6, py(0) - 24, `H −${dv.D(h.H / s.k)}`, { a: "end", c: "var(--kt-64748b)", w: 500 })}
      {chu(px(h.DE * 0.4), py(h.D - h.DA * 0.45), "khởi động", { c: "var(--kt-c2410c)", w: 500 })}
      {chu(px(-h.DF * 0.5), py(h.D - h.DA * 0.45), "cắt khi ra khỏi", { a: "middle", c: "var(--kt-b91c1c)", w: 500 })}

      {/* Quỹ đạo: cả đường tính được (nét đứt mờ) và phần đã đi (nét liền) */}
      {path && <path clipPath={`url(#${idCat})`} d={path} fill="none" stroke="var(--bd-diem)" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.45} />}
      {pathDi && <path clipPath={`url(#${idCat})`} d={pathDi} fill="none" stroke="var(--bd-diem)" strokeWidth={2.5} />}
      {pathVet && <path clipPath={`url(#${idCat})`} d={pathVet} fill="none" stroke="var(--bd-diem)" strokeWidth={2} strokeDasharray="6 3" />}
      <DiemTai p={kep(P(Z_TAI))} ngoai={(() => { const q = P(Z_TAI); return q.x < 10 || q.x > W - 10 || q.y < 10 || q.y > H - 10 })()} toi={dot} cheDo={tai} nhan={`170 MW · ${dv.D(Z_TAI.m)} ∠${fmt(Z_TAI.a, 0)}°`} />
      {dot && (
        <g>
          <circle cx={dot.x} cy={dot.y} r={8} fill="var(--bd-diem)" fillOpacity={xem ? 0.45 : 1} stroke="var(--bd-diem)" strokeWidth={2} strokeDasharray={xem ? "3 2" : undefined} />
          {dot.ngoai && <text x={dot.x - 12} y={dot.y + 18} textAnchor="end" fontSize={12} fill="var(--bd-diem)">{dv.D(z!.m)} ∠{fmt(z!.a, 0)}° (ngoài đồ thị)</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Diễn biến theo thời gian: δ, P, I ---------- */
function DienBien({ mau, den, tcl, moc }: { mau: Mau78[]; den: number; tcl: number; moc: { t: number; ten: string; mau: string }[] }) {
  const W = 640, L = 56, R = 12, top = 8, hP = 92, gap = 26
  const tMax = Math.max(0.6, Math.min(3, (mau.at(-1)?.t ?? 1) + 0.05))
  const tx = (t: number) => L + (t / tMax) * (W - L - R)
  const thay = mau.filter((m) => m.t <= den + 1e-9)
  const pan = [
    { ten: "Góc lệch δ (độ)", lay: (m: Mau78) => m.d, min: 0, max: 360, vach: [0, 90, 180, 270, 360], mau: "var(--kt-1d4ed8)" },
    { ten: "Công suất P (MW)", lay: (m: Mau78) => m.p, min: -500, max: 500, vach: [-400, 0, 400], mau: "var(--kt-0f766e)" },
    { ten: "Dòng I (× In)", lay: (m: Mau78) => m.i, min: 0, max: 6, vach: [0, 2, 4, 6], mau: "var(--kt-b91c1c)" },
  ]
  const Ht = top + pan.length * (hP + gap) + 10
  return (
    <svg viewBox={`0 0 ${W} ${Ht}`} className="h-auto w-full rounded-lg border bg-card" role="img" aria-label="Diễn biến góc lệch, công suất và dòng theo thời gian">
      {pan.map((p, k) => {
        const y0 = top + k * (hP + gap) + 14
        const ty = (v: number) => y0 + hP - ((Math.max(p.min, Math.min(p.max, v)) - p.min) / (p.max - p.min)) * hP
        const d = thay.map((m, i) => `${i ? "L" : "M"}${tx(m.t).toFixed(1)} ${ty(p.lay(m)).toFixed(1)}`).join(" ")
        const dAll = mau.map((m, i) => `${i ? "L" : "M"}${tx(m.t).toFixed(1)} ${ty(p.lay(m)).toFixed(1)}`).join(" ")
        return (
          <g key={p.ten}>
            <text x={L} y={y0 - 4} fontSize={12} fontWeight={600} fill="var(--kt-334155)">{p.ten}</text>
            {tcl > 0 && <rect x={tx(0)} y={y0} width={tx(tcl) - tx(0)} height={hP} fill="var(--bd-vung-cat)" />}
            {p.vach.map((v) => <g key={v}><line x1={L} y1={ty(v)} x2={W - R} y2={ty(v)} stroke={v === 0 || v === 180 ? "var(--kt-cbd5e1)" : "var(--kt-f1f5f9)"} />
              <text x={L - 6} y={ty(v) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{v}</text></g>)}
            {moc.map((m) => <line key={m.ten + m.t} x1={tx(m.t)} y1={y0} x2={tx(m.t)} y2={y0 + hP} stroke={m.mau} strokeDasharray="3 3" />)}
            <path d={dAll} fill="none" stroke={p.mau} strokeWidth={1.2} opacity={0.25} />
            <path d={d} fill="none" stroke={p.mau} strokeWidth={2.2} />
          </g>
        )
      })}
      {moc.map((m, i) => <text key={m.ten + m.t} x={tx(m.t) + 3} y={top + 10 + (i % 2) * 12} fontSize={11} fill={m.mau}>{m.ten}</text>)}
      {[0, 0.5, 1, 1.5, 2, 2.5, 3].filter((t) => t <= tMax).map((t) => <text key={t} x={tx(t)} y={Ht - 4} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, 1)} s</text>)}
    </svg>
  )
}

/* ---------- Trang 78 ---------- */
export function Trang78({ ts, s21, s40, s78, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s40: TriSo40; s78: TriSo78; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ mất đồng bộ")
  const h = hinh78(s78)
  const ref = useRef<M>({
    dv: "th", sc: null, z: null, I: 1, U: 33, goc: 0, mw: 170, tcl: 0.3, cham: true, dangChay: false, t0: 0, cat: false,
    events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", kd: false, dem: 0, tMo: 0, vet: [], Xn: -5, dmax: 360, tdd: 2, dd: 0,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  // rời trang (đổi bảo vệ) thì hủy các hẹn giờ còn lại
  useEffect(() => () => dungPhat(), [])
  useEffect(() => dungPhat, [])
  const dv = donVi78(m.dv, s78)
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const khoa = JSON.stringify(s78) + JSON.stringify([s40.xdp, s40.xt])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const kq = useMemo(() => dongBo78(s78, s40.xdp, s40.xt, m.mw, m.tcl), [m.mw, m.tcl, khoa])
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = false; m.dangChay = false; m.kd = false; m.dem = 0; m.tMo = 0; m.vet = [] }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }

  /* 78 cắt: chỉ MC 901; FCB vẫn đóng, tổ máy về không tải có kích từ (người dùng xác nhận 20/12/2026) */
  const cat78 = (tMs: number, ly: string, hopBo: boolean) => {
    m.cat = true
    ghi("78", "CẮT", "red", ly + ", phát lệnh cắt MC 901", tMs)
    ;["B", "GCB", "COI"].forEach((k) => m.lampsOn.add(k))
    ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở; tổ máy tách khỏi lưới, về không tải có kích từ (FCB vẫn đóng, không dừng máy)", tMs + 65)
    m.mo.add("901")
    if (hopBo) ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng, áp", tMs + 70)
    m.dangChay = false
  }

  /* Sự cố ⑦: ngắn mạch 3 pha trên lưới 220 kV, cắt chậm. Phát chậm 10 lần (hoặc thời gian thật), nhật ký ghi thời gian thật */
  const chonSuCo7 = () => {
    moi(); m.sc = "7"; m.z = kq.mau[0].z; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `Ngắn mạch 3 pha trên lưới 220 kV (đường dây khác), tổ máy đang phát ${m.mw} MW` + (tatCa ? "" : " (chỉ xét 78)"), 0)
    const ds: Ev[] = []
    ds.push({ t: m.tcl * 1000, src: "Lưới 220 kV", ev: "CẮT SỰ CỐ", cls: "blue", det: `Máy cắt ở trạm khác cắt đường dây sự cố sau ${fmt(m.tcl, 2)} s` })
    kq.ev.forEach((e) => {
      if (e.ev === "KHỞI ĐỘNG") ds.push({ t: e.t * 1000, src: "78", ev: "KHỞI ĐỘNG", cls: "amber", det: (d) => `Điểm tổng trở ${d.D(e.z.m)} ∠${fmt(e.z.a, 0)}° vào nửa phải hình thoi (góc δ khoảng ${fmt(e.d, 0)}°)` })
      if (e.ev === "ĐẾM") ds.push({ t: e.t * 1000, src: "78", ev: e.dem ? "ĐẾM" : "KHÔNG ĐẾM", cls: e.dem ? "amber" : "grey", det: e.dem ? `Đi qua đoạn B–C (vùng 1), δ = 180°: đếm ${e.dem}/${s78.n1} lần trượt` : "Đi qua đoạn C–A (vùng 2 đang tắt): không đếm" })
      if (e.ev === "TRỞ VỀ") ds.push({ t: e.t * 1000, src: "78", ev: "TRỞ VỀ", cls: "green", det: "Điểm tổng trở quay lại bên phải, ra khỏi hình thoi: tổ máy dao động rồi giữ được đồng bộ" })
    })
    if (tatCa) {
      ds.push({ t: 1, src: "87G, 87T, 87GT", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Sự cố ở ngoài vùng 87 (trên lưới)" })
      const trong40Co = kq.mau.some((p) => !p.suCo && trong40(s40, p.zr))
      ds.push({ t: 2, src: "40", ev: trong40Co ? "KHỞI ĐỘNG" : "KHÔNG TÁC ĐỘNG", cls: trong40Co ? "amber" : "grey", det: trong40Co ? "Điểm tổng trở đi qua vòng tròn 40" : "Điểm tổng trở không vào vòng tròn 40 (nằm dưới trục R)" })
      let v21 = false
      kq.mau.forEach((p) => {
        const v = vung21(s21, p.zr.m).v2
        if (v !== v21) { ds.push({ t: p.t * 1000 + 3, src: "21", ev: v ? "KHỞI ĐỘNG" : "TRỞ VỀ", cls: v ? "amber" : "green", det: v ? (p.suCo ? "Tổng trở tới điểm sự cố nằm trong vùng 2 của 21" : "Điểm tổng trở đi qua vùng 21 khi trượt") : "Ra khỏi vùng 21 trước khi hết thời gian trễ" }); v21 = v }
      })
      if (v21 && kq.cat != null) ds.push({ t: kq.cat * 1000 + 68, src: "21", ev: "TRỞ VỀ", cls: "green", det: "MC 901 đã mở, mất dòng" })
    }
    ds.sort((a, b) => a.t - b.t)
    const nhan = m.cham ? CHAM : 1
    ds.forEach((e) => henLuc(e.t * nhan, () => { m.events.push(e); if (e.src === "78" && e.ev === "KHỞI ĐỘNG") m.kd = true; if (e.src === "78" && e.ev === "TRỞ VỀ") m.kd = false; if (e.ev === "ĐẾM") m.dem++ }))
    if (kq.cat != null) henLuc(kq.cat * 1000 * nhan, () => { m.z = kq.mau[kq.mau.length - 1].z; m.tMo = kq.cat! }); if (kq.cat != null) henLuc(kq.cat * 1000 * nhan, () => cat78(kq.cat! * 1000, "Đã đếm đủ lần trượt vùng 1 và điểm tổng trở ra khỏi hình thoi ở cạnh bên trái (cạnh vẽ theo góc cắt " + s78.ta + "°)", false))
    dongHo.current = DH.lap(() => {
      const t = (DH.bayGio() - m.t0) / 1000 / nhan
      const p = kq.mau.find((q) => q.t >= t) ?? kq.mau[kq.mau.length - 1]
      if (!m.cat) { m.z = p.z; m.tMo = p.t }
      if (t > kq.mau[kq.mau.length - 1].t) {
        if (kq.cat == null) ghi("Mô phỏng", "KẾT THÚC", "grey", "Dao động tắt dần, tổ máy giữ được đồng bộ", Math.round(kq.mau[kq.mau.length - 1].t * 1000))
        dungPhat(); m.dangChay = false
      }
      ve()
    }, 40)
  }

  /* Ngắn mạch ①–⑤: 78 không tác động; chế độ Tất cả bảo vệ thì 87, bảo vệ đường dây và 21 làm việc như trang 21 */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; const z = Z_SC[f.id]; m.z = z
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: f.ten + (tatCa ? "" : " (chỉ xét 78)") }]
    ds.push({ t: 5, src: "78", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: (d) => `Tổng trở nhảy thẳng tới ${d.D(z.m)} ∠${z.a}° rồi đứng đó, không trượt ngang qua hình thoi từ phải sang trái` })
    if (tatCa) {
      const k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
      const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
      let xoa: number | null = null
      if (v.v2) ds.push({ t: 6, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: "Trong vùng 21 (xem trang 21)" })
      if (cat87.length) {
        cat87.forEach(([n, j]) => ds.push({ t: j.t, src: n, ev: "CẮT", cls: "red", det: "Bảo vệ chính cắt sự cố (xem trang 87)" }))
        xoa = Math.min(...cat87.map(([, j]) => j.t))
        const mc = new Set<string>(["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])])
        mc.forEach((b) => ds.push({ t: xoa! + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65), src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 87 cắt)" }))
        xoa += 80
      } else if (f.id === "5") {
        ds.push({ t: T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["271"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở" })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["273"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới 220 kV" })
        xoa = T_XOA_DZ + 65
      }
      if (v.v2 && xoa != null) ds.push({ t: xoa + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: "Sự cố đã được cắt trước khi hết thời gian trễ của 21" })
      ds.push({ t: (xoa ?? 40) + 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "78 không tác động với ngắn mạch" })
    } else ds.push({ t: 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "78 chỉ phát hiện trượt cực, không phát hiện ngắn mạch" })
    ds.sort((a, b) => a.t - b.t); ve()
    ds.forEach((e) => henLuc(e.t * 14, () => { m.events.push(e); if (e.ev === "MỞ") m.mo.add(e.src === TENMC.FCB ? "FCB" : e.src.replace("MC ", "")) }))
  }

  /* Bơm thử kiểu hợp bộ (3 pha). Một điểm đứng yên thì 78 chỉ khởi động được, không cắt */
  const zCua = (I: number, U: number, goc: number): Z | null => (I > 0 ? { m: U / I / s78.k, a: goc } : null)
  /* Bơm dao động: hợp bộ (I = 1 A) đổi áp, góc để tổng trở đi theo đường dao động thật (mô hình hai nguồn, roLe78.zDD).
   * δ đi từ 30° lên δmax rồi quay về 30°; δmax ≥ 360° là trượt hết một vòng (δ đi tới 330°, ra khỏi bên trái). */
  const BUOC_MS = 30
  const xetDD = (R: number, X: number, d: number, tr: { R: number; X: number } | null, t: number) => {
    const vt = viTri78(h, R, X), dd = `δ = ${Math.round(d)}°`
    if (!m.kd && vt === "phai") { m.kd = true; m.dem = 0; ghi("78", "KHỞI ĐỘNG", "amber", `Điểm tổng trở vào nửa phải hình thoi (${dd})`, t); return }
    if (!m.kd || !tr) return
    const cat = (a: { R: number; X: number }, b: { R: number; X: number }) => a.X + ((b.X - a.X) * a.R) / (a.R - b.R)
    if (tr.R > 0 && R <= 0) { // đi qua trục X sang trái
      const vg = doanCat(h, cat(tr, { R, X }))
      if (vg === 1 || (vg === 2 && s78.v2)) { m.dem++; ghi("78", "ĐẾM", "amber", `Đi qua đoạn ${vg === 1 ? "B–C (vùng 1)" : "C–A (vùng 2)"} sang trái (${dd}): đếm ${m.dem}/${vg === 1 ? s78.n1 : s78.n2} lần trượt`, t) }
      else ghi("78", "KHÔNG ĐẾM", "grey", vg === 2 ? `Đi qua đoạn C–A (vùng 2 đang tắt) (${dd}): không đếm` : `Đi qua trục X ngoài đoạn A–B (${dd}): không đếm`, t)
    } else if (tr.R < 0 && R >= 0) { // quay đầu, đi ngược về bên phải
      if (m.dem > 0) { m.dem = 0; ghi("78", "QUAY LẠI", "grey", `Điểm tổng trở quay đầu, đi ngược qua trục X về bên phải (${dd}): chưa trượt hết, bỏ số đếm`, t) }
      else ghi("78", "QUAY LẠI", "grey", `Điểm tổng trở quay đầu về bên phải (${dd})`, t)
    }
    if (vt === null && R < 0) {
      if (m.dem >= s78.n1) { cat78(t + 2, `Đã khởi động, đếm đủ ${m.dem} lần trượt và điểm tổng trở ra khỏi hình thoi bên trái (${dd})`, true); return }
      ghi("78", "KHÔNG CẮT", "grey", `Ra khỏi hình thoi bên trái nhưng chưa đếm được lần trượt nào (${dd})`, t + 2); m.kd = false; m.dem = 0
    } else if (vt === null && R > 0) {
      ghi("78", "TRỞ VỀ", "green", `Ra khỏi hình thoi bên phải (${dd}): dao động rồi giữ được đồng bộ, 78 trở về`, t + 2); m.kd = false; m.dem = 0
    }
  }
  const bom = () => {
    moi(); m.sc = null; m.dangChay = true; m.t0 = DH.bayGio()
    const X0 = m.Xn, dmax = m.dmax, truot = dmax >= 360, T = m.tdd * 1000, n = Math.max(20, Math.round(T / BUOC_MS))
    const dCua = (i: number) => truot ? D0_DD + (360 - 2 * D0_DD) * (1 - Math.cos((Math.PI * i) / n)) / 2 : D0_DD + (dmax - D0_DD) * Math.sin((Math.PI * i) / n)
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", (dd) => `Bơm dao động I = 1 A: đường đi qua trục X ở ${dd.so(X0 / s78.k)}, ${truot ? "trượt hết một vòng (δ tới 330°)" : `δ lên ${dmax}° rồi quay về`}, trong ${fmt(m.tdd, 1)} s`, 0)
    let tr: { R: number; X: number } | null = null
    for (let i = 0; i <= n; i++) henLuc(i * BUOC_MS, () => {
      if (m.cat || !m.dangChay) return
      const d = dCua(i), { R, X } = zDD(s78, s40.xdp, X0, d), t = Math.round((i * T) / n)
      const z: Z = { m: Math.hypot(R, X) / s78.k, a: (Math.atan2(X, R) * 180) / Math.PI }
      m.z = z; m.vet.push(z); m.I = 1; m.U = Math.round(Math.hypot(R, X) * 100) / 100; m.goc = Math.round(z.a); m.dd = d
      xetDD(R, X, d, tr, t); tr = { R, X }
      if (i === n && !m.cat) {
        m.dangChay = false
        ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Hết đường dao động", t + 10)
        if (m.kd) { ghi("78", "TRỞ VỀ", "green", "Mất dòng, áp bơm", t + 12); m.kd = false }
      }
    })
  }
  const thoi = () => {
    const daKd = m.kd && !m.cat
    dungPhat(); m.dangChay = false
    const t = Math.round(DH.bayGio() - m.t0)
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng xem diễn biến", t)
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng, áp", t)
    if (daKd && !m.sc) ghi("78", "TRỞ VỀ", "green", "Mất dòng, áp bơm", t)
    m.kd = false
  }
  const xMin = Math.ceil(xMinDD(s78, s40.xdp) * 10) / 10 + 0.1
  const nhapDD = (k: "Xn" | "dmax" | "tdd", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) {
      if (k === "Xn") m.Xn = Math.max(xMin, Math.min(60, Math.round(x * 10) / 10))
      else if (k === "dmax") m.dmax = Math.max(60, Math.min(360, Math.round(x)))
      else m.tdd = Math.max(0.5, Math.min(10, Math.round(x * 10) / 10))
      m.sc = null; m.z = null; m.vet = []
    }
    ve()
  }
  const datDD = (Xn: number, dmax: number) => { if (m.dangChay) return; m.Xn = Xn; m.dmax = dmax; m.sc = null; m.z = null; m.vet = []; ve() }
  const diemBB = (id: "G" | "C" | "H") => { if (m.dangChay) return; const d = DIEM_BB78.find((x) => x.id === id)!; m.I = 1; m.U = d.U; m.goc = d.goc; m.sc = null; m.z = zCua(1, m.U, m.goc); m.vet = []; ve() }
  const lamLai = () => { moi(); m.sc = null; m.z = null; ve() }

  const xemTruoc = !m.dangChay && !m.sc && !m.z
  const z = m.z
  const vt = z ? (() => { const { R, X } = zRX(z, s78.k); return viTri78(h, Math.abs(R) < 0.005 ? 0 : R, X) })() : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const zCuaD = (d: number): Z => { const { R, X } = zDD(s78, s40.xdp, m.Xn, d); return { m: Math.hypot(R, X) / s78.k, a: (Math.atan2(X, R) * 180) / Math.PI } }
  const dDen = m.dmax >= 360 ? 360 - D0_DD : m.dmax
  const duongBom: Z[] = Array.from({ length: Math.round((dDen - D0_DD) / 2) + 1 }, (_, i) => zCuaD(Math.min(dDen, D0_DD + i * 2)))
  const ng = nguongDD(s78, s40.xdp, m.Xn)
  // Trường hợp đang nhập: 0 dao động nhẹ / ngoài hình thoi, 1 đếm rồi quay đầu, 2 qua C–A ra trái, 3 qua B–C ra trái
  const hang = ng.vao == null || m.dmax < 180 ? 0 : ng.ra != null && m.dmax >= ng.ra ? (ng.qua === 1 ? 3 : 2) : ng.qua === 1 ? 1 : 0
  const duong = m.sc === "7" ? kq.mau.map((q) => q.z) : xemTruoc ? duongBom : []
  const daDi = m.sc === "7" ? Math.max(0, kq.mau.findIndex((q) => q.t >= m.tMo)) : 0
  const ketQua7 = kq.cat != null ? `78 cắt ~${fmt(kq.cat, 2)} s` : "78 không cắt"
  const moc = m.sc === "7" ? [
    { t: m.tcl, ten: "cắt sự cố", mau: "var(--kt-2563eb)" },
    ...kq.ev.filter((e) => e.ev !== "TRỞ VỀ").slice(0, 3).map((e) => ({ t: e.t, ten: e.ev === "KHỞI ĐỘNG" ? "78 khởi động" : e.ev === "ĐẾM" ? "đếm" : "78 cắt", mau: e.ev === "CẮT" ? "var(--kt-dc2626)" : "var(--kt-d97706)" })),
  ] : []

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "78" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
            {BV.some((b) => !b.co) && <span className="text-[12px] text-muted-foreground">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "Ω sơ cấp"], ["th", "Ω thứ cấp"]] as const).map(([k, t]) => (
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
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={m.sc === "7" ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="78"
              diem7={{ on: m.sc === "7", bam: chonSuCo7 }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="78" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "border-primary bg-blue-50")}>
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", "border-slate-400 text-slate-600")}>{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="shrink-0 nhan-kq rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">78 không cắt</span>
                </button>
              ))}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", m.sc === "7" && "border-primary bg-blue-50")}>
                <button type="button" onClick={chonSuCo7} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", kq.cat != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-600")}>7</span>
                  <span className="min-w-0 flex-1">Ngắn mạch 3 pha trên lưới 220 kV, cắt chậm</span>
                  <span className={cn("shrink-0 nhan-kq rounded px-1.5 py-0.5 text-[12px] font-semibold", kq.cat != null ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800")}>{ketQua7}</span>
                </button>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-40 shrink-0 text-muted-foreground">Thời gian loại trừ sự cố</span>
                  <Slider min={0.1} max={0.5} step={0.01} value={[m.tcl]} disabled={m.dangChay} onValueChange={(x) => { m.tcl = Math.round(x[0] * 100) / 100; if (m.sc === "7") lamLai(); ve() }} className="flex-1" />
                  <span className="w-16 text-right font-mono tabular-nums">{fmt(m.tcl, 2)} s</span>
                </div>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-40 shrink-0 text-muted-foreground">Công suất trước sự cố</span>
                  <Slider min={40} max={170} step={10} value={[m.mw]} disabled={m.dangChay} onValueChange={(x) => { m.mw = x[0]; if (m.sc === "7") lamLai(); ve() }} className="flex-1" />
                  <span className="w-16 text-right font-mono tabular-nums">{m.mw} MW</span>
                </div>
                <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <span className="whitespace-nowrap">Tốc độ xem:</span>
                  <div className="inline-flex shrink-0 overflow-hidden rounded-md border">
                    {([[true, `Chậm ${CHAM} lần`], [false, "Thời gian thật"]] as const).map(([v, t]) => (
                      <button key={t} type="button" disabled={m.dangChay} onClick={() => { m.cham = v; ve() }}
                        className={cn("whitespace-nowrap px-3 py-0.5 not-first:border-l", m.cham === v ? "bg-blue-100 font-semibold text-blue-800" : "bg-background hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                  
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="overflow-x-auto overflow-y-hidden border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="db">Diễn biến</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className={"flex flex-wrap items-center gap-2 text-[14px]" + (z ? "" : " hidden")}>
                {z
                  ? <Badge className={cn("text-[13px]", vt === "phai" ? MAU.amber : vt === "trai" ? MAU.red : MAU.green)}>{vt === "phai" ? "Nửa phải hình thoi (khởi động)" : vt === "trai" ? "Nửa trái hình thoi" : "Ngoài hình thoi"}</Badge>
                  : null}
                {z && <span className="tabular-nums">|Z| <span className="font-mono">{dv.D(z.m)}</span> · góc <span className="font-mono">{fmt(z.a, 0)}°</span> · R <span className="font-mono">{dv.so(z.m * Math.cos(rad(z.a)))}</span> · X <span className="font-mono">{dv.so(z.m * Math.sin(rad(z.a)))}</span></span>}
                {(m.kd || m.dem > 0) && <span className="nhan-kq rounded bg-amber-100 px-1.5 py-0.5 text-[12px] font-semibold text-amber-900">Đếm trượt: {m.dem}/{s78.n1}</span>}
                {m.sc === "7" && <span className="ml-auto font-mono text-[13px] tabular-nums text-muted-foreground">t = {fmt(m.tMo, 2)} s</span>}
              </div>
              <MatPhang78 s={s78} z={z} duong={duong} daDi={daDi} vet={m.vet} xem={xemTruoc} dv={dv} onKeo={(p) => { if (m.dangChay) return; m.sc = null; m.z = p; m.vet = []; ve() }}
                tai={m.sc && m.sc !== "7" ? "nhay" : !m.z && !m.dangChay ? "dung" : null} />

              <section className="space-y-4 border-t pt-4">
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <h3 className="text-[16px] font-semibold">Bơm thử</h3>
                    <span className="text-[12px] text-muted-foreground">Hợp bộ thí nghiệm · 3 pha · phía thứ cấp · dòng thử 1 A</span>
                  </div>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px]">
                  <span className="text-[12px] text-muted-foreground">Điểm theo tài liệu:</span>
                  {DIEM_BB78.map((d) => (
                    <button key={d.id} type="button" disabled={m.dangChay} onClick={() => diemBB(d.id)} title={`Chấm điểm ${d.id} (${d.y}) lên đồ thị`}
                      className="font-mono tabular-nums text-slate-700 underline decoration-slate-300 decoration-dotted underline-offset-4 hover:text-blue-700 disabled:opacity-50">
                      <b className="font-sans">{d.id}</b> {fmt(d.U, 1)} V ∠{d.goc}°</button>
                  ))}
                </div>
                </div>

                <div className="space-y-3">
                  <div className="grid grid-cols-3 overflow-hidden rounded-lg border" role="radiogroup" aria-label="Tình huống mẫu">
                    {MAU_DD.map((t, k) => {
                      const chon = m.Xn === t.x && m.dmax === t.dm
                      return (
                        <button key={t.ten} type="button" role="radio" aria-checked={chon} disabled={m.dangChay} onClick={() => datDD(t.x, t.dm)}
                          className={cn("px-2 py-1.5 text-center not-first:border-l disabled:opacity-60", chon ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}>
                          <span className="block text-[13px] font-semibold">{k + 1} · {t.ten}</span>
                          <span className={cn("block text-[11px]", chon ? "text-primary-foreground/80" : "text-muted-foreground")}>{t.mo}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="grid grid-cols-4 gap-3">
                    {([
                      ["Xn", "Độ cao X", "Ω", m.Xn, 1, [`B–C: ${fmt(xMin, 1)} … ${fmt(h.C, 1)}`, `C–A: ${fmt(h.C, 1)} … ${fmt(h.A, 1)}`]],
                      ["dmax", "Góc lệch", "°", m.dmax, 0, ["dưới 180: dao động nhẹ", "360: trượt hết vòng"]],
                      ["tdd", "Thời gian", "s", m.tdd, 1, ["0,5 … 10 s", "chỉ đổi tốc độ chạy"]],
                    ] as const).map(([k, t, dvi, v, so, goiY]) => (
                      <label key={k} className="min-w-0 space-y-1">
                        <span className="flex items-center justify-center gap-1 text-[13px] text-muted-foreground"><span className="truncate">{t}</span>
                          <Tooltip>
                            <TooltipTrigger asChild><Info className="size-3.5 shrink-0 cursor-help" aria-label="Gợi ý" /></TooltipTrigger>
                            <TooltipContent className="tabular-nums">{goiY.map((g) => <div key={g}>{g}</div>)}</TooltipContent>
                          </Tooltip></span>
                        <InputGroup className="h-9">
                          <InputGroupInput key={k + v} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(v, so)} className="text-right font-mono tabular-nums"
                            onBlur={(e) => nhapDD(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhapDD(k, (e.target as HTMLInputElement).value) }} />
                          <InputGroupAddon align="inline-end" className="w-6 justify-start text-[13px] text-slate-600">{dvi}</InputGroupAddon>
                        </InputGroup>
                      </label>
                    ))}
                    <div className="min-w-0 space-y-1">
                      <span className="block truncate text-center text-[13px] text-muted-foreground">{m.dangChay && !m.sc ? "Đang bơm" : "Chưa bơm"}</span>
                      <div className="flex gap-2">
                        {m.dangChay && m.sc && <Button variant="outline" className="h-9 flex-1" onClick={thoi}>Dừng</Button>}
                        <NutBom className="h-9 flex-1" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                      </div>
                      {m.dangChay && !m.sc && <>
                        <span className="block truncate text-center font-mono text-[11px] leading-snug text-muted-foreground tabular-nums">δ {Math.round(m.dd)}° · I 1,00 A</span>
                        <span className="block truncate text-center font-mono text-[11px] leading-snug text-muted-foreground tabular-nums">U {fmt(m.U, 1)} V ∠{m.goc}°</span>
                      </>}
                    </div>
                  </div>

                  {ng.vao == null
                    ? <div data-mau="xanh" className="kl-bar rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-[13px]"><b className="text-green-800">78 không tác động</b> · đường dao động đi ngoài hình thoi.</div>
                    : <div className="space-y-2">
                        {(() => {
                          const toi1 = m.dmax >= ng.vao, toi2 = m.dmax >= 180, toi3 = ng.ra != null && m.dmax >= ng.ra, dem = ng.qua === 1 || (ng.qua === 2 && s78.v2)
                          const the = (ten: string, gt: string, mau: "amber" | "red" | "green" | "grey") => (
                            <li data-mau={mau} className={cn("o-buoc min-w-0 flex-1 rounded-md border px-2 py-1.5", { amber: "border-amber-200 bg-amber-50", red: "border-red-200 bg-red-50", green: "border-green-200 bg-green-50", grey: "border-slate-200 bg-muted/40 text-muted-foreground" }[mau])}>
                              <span className="o-buoc-ten block truncate text-[12px] text-muted-foreground">{mau !== "grey" && "✓ "}{ten}</span>
                              <span className="block truncate text-[13px] font-medium tabular-nums">{gt}</span>
                            </li>)
                          const mui = <li aria-hidden className="self-center text-muted-foreground">→</li>
                          return (
                            <ol className="flex items-stretch gap-1.5">
                              {the("1. Khởi động", `δ ≈ ${Math.round(ng.vao!)}°`, toi1 ? "amber" : "grey")}
                              {mui}
                              {the("2. Qua trục X (δ 180°)", ng.qua === 1 ? "B–C: đếm" : dem ? "C–A: đếm" : "C–A: không đếm", toi2 ? (dem ? "amber" : "grey") : "grey")}
                              {mui}
                              {toi3 || !toi2
                                ? the("3. Ra bên trái", `δ ≈ ${ng.ra != null ? Math.round(ng.ra) : "—"}°`, toi3 ? (dem ? "red" : "grey") : "grey")
                                : the("3. Quay đầu", `ở δ ${m.dmax}°, trở về`, "green")}
                            </ol>)
                        })()}
                        {(() => {
                          const catDuoc = hang === 3 || (hang === 2 && s78.v2)
                          const ly = hang === 0 ? (m.dmax < ng.vao ? `δmax ${m.dmax}° chưa tới góc khởi động: không khởi động` : m.dmax < 180 ? `δmax ${m.dmax}° chưa tới 180°: khởi động rồi trở về` : `δmax ${m.dmax}° chưa tới góc ra bên trái: khởi động, quay đầu, trở về`)
                            : hang === 1 ? `δmax ${m.dmax}° chưa tới góc ra bên trái: đếm rồi quay đầu, bỏ số đếm, trở về`
                            : hang === 2 ? (s78.v2 ? "qua vùng 2 có đếm, ra bên trái" : "không đếm được lần trượt nào nên ra bên trái vẫn không cắt")
                            : "đủ ba điều kiện: khởi động, đếm, ra bên trái"
                          return <div data-mau={catDuoc ? "do" : "xanh"} className={cn("kl-bar rounded-lg border px-3 py-2 text-[13px]", catDuoc ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50")}>
                            <b className={catDuoc ? "text-red-800" : "text-green-800"}>{catDuoc ? "78 cắt MC 901" : "78 không cắt"}</b> <span className="text-(--chu-phu)">· {ly}</span></div>
                        })()}
                      </div>}

                  <table className="w-full table-fixed text-[13px]">
                    <colgroup><col className="w-[30%]" /><col className="w-[42%]" /><col className="w-[28%]" /></colgroup>
                    <thead><tr className="border-b text-left text-[12px] text-muted-foreground"><th className="py-1 pr-2 font-medium">Tình huống</th><th className="py-1 pr-2 font-medium">Đường đi</th><th className="py-1 font-medium">Kết quả 78</th></tr></thead>
                    <tbody>
                      {([
                        ["Quay đầu", "qua B–C, δmax chưa tới góc ra", "Không cắt", false],
                        ["Trượt cực ở lưới", "qua C–A, δmax 360°", s78.v2 ? "Cắt MC 901" : "Không cắt", s78.v2],
                        ["Trượt cực trong tổ máy", "qua B–C, δmax 360°", "Cắt MC 901", true],
                        ["Dao động nhẹ", "δmax dưới 180°, hoặc đi trên A", "Không cắt", false],
                      ] as const).map(([t, x, kq2, cat], k) => (
                        <tr key={t} className={cn("border-b last:border-0", hang === (k === 3 ? 0 : k + 1) && "bg-blue-50")}>
                          <td className="truncate py-1.5 pr-2 font-medium">{t}</td>
                          <td className="truncate py-1.5 pr-2 text-slate-600">{x}</td>
                          <td className={cn("truncate py-1.5 font-semibold", cat ? "text-red-700" : "text-green-700")}>{kq2}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="text-[13px]">78 chỉ cắt khi đủ ba điều kiện: <b>khởi động</b> → <b>đếm</b> (qua B–C sang trái) → <b>ra khỏi hình thoi bên trái</b>. Dòng tô xanh nhạt là trường hợp đang nhập.</p>
                  <p className="rounded-md bg-muted/50 px-3 py-1.5 text-[12px] text-muted-foreground">Giả định: áp máy phát = {fmt(s78.ke, 2)} × áp lưới (sửa trong Biên soạn → Rơ le).</p>
                </div>
              </section>
              {m.sc === "7" && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">7. Ngắn mạch 3 pha trên lưới 220 kV, cắt chậm.</b> Trong lúc sự cố, tổ máy không đưa được công suất ra lưới nên tua bin đẩy rotor quay nhanh lên, góc δ tăng. Cắt sự cố nhanh thì rotor kịp hãm lại, điểm tổng trở chỉ dao động ở bên phải. Cắt chậm quá thì δ vượt 180°: điểm tổng trở đi ngang qua hình thoi, qua đoạn B–C (tâm dao động nằm trong máy phát, MBA), 78 đếm 1 lần trượt và cắt MC 901 khi δ qua {s78.ta}° phía bên kia. Phát ít công suất thì chịu được thời gian cắt sự cố lâu hơn. Tính gần đúng với H = {fmt(s78.h, 1)} s (giả định), bỏ qua lực cản và bộ điều tốc.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> 78 dùng cùng dòng (CT trung tính) và cùng vị trí lấy áp với 21 và 40 (78 lấy áp ở TU9H1, đặt cùng chỗ với TU901). Khi ngắn mạch, tổng trở nhảy thẳng tới một chỗ rồi đứng đó, không đi ngang qua hình thoi, nên 78 không tác động. Ngắn mạch do 87 và 21 xử lý.</p>}
            </TabsContent>

            <TabsContent value="db" className="space-y-2 p-4">
              {m.sc === "7"
                ? <DienBien mau={kq.mau} den={m.tMo} tcl={m.tcl} moc={moc} />
                : <p className="text-[13px] text-muted-foreground">Bấm điểm sự cố ⑦ để xem góc lệch δ, công suất P và dòng I thay đổi theo thời gian.</p>}
              {m.sc === "7" && <p className="text-[12px] text-muted-foreground">Nền hồng là lúc sự cố (công suất ra lưới bằng 0). Khi δ qua 180° thì dòng lớn nhất (hai bên ngược pha) và công suất đổi chiều: máy phát nhận công suất từ lưới. Mỗi lần δ tăng thêm 360° là một lần trượt cực.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS78.map((L) => {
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
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.cat = false
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Cài đặt</TableHead><TableHead>Ω thứ cấp</TableHead><TableHead>Ω sơ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>ZBase</TableCell><TableCell>100 %</TableCell><TableCell className="font-mono">{fmt(s78.zbase, 3)}</TableCell><TableCell className="font-mono">{fmt(s78.zbase / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>ZA (phía lưới)</TableCell><TableCell>{fmt(s78.za, 2)} %</TableCell><TableCell className="font-mono">{fmt(h.A, 2)}</TableCell><TableCell className="font-mono">{fmt(h.A / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>ZB (phía máy phát)</TableCell><TableCell>{fmt(s78.zb, 2)} %</TableCell><TableCell className="font-mono">{fmt(-h.B, 2)}</TableCell><TableCell className="font-mono">{fmt(-h.B / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>ZC (ranh giới vùng 1)</TableCell><TableCell>{fmt(s78.zc, 2)} %</TableCell><TableCell className="font-mono">{fmt(h.C, 2)}</TableCell><TableCell className="font-mono">{fmt(h.C / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>DE = DA / tg({s78.sa}°/2)</TableCell><TableCell>góc khởi động {s78.sa}°</TableCell><TableCell className="font-mono">{fmt(h.DE, 2)}</TableCell><TableCell className="font-mono">{fmt(h.DE / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>DF = DA / tg({s78.ta}°/2)</TableCell><TableCell>góc cắt {s78.ta}°</TableCell><TableCell className="font-mono">{fmt(h.DF, 2)}</TableCell><TableCell className="font-mono">{fmt(h.DF / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>OG (cắt trục R, bên phải)</TableCell><TableCell>bơm 1 A → {fmt(h.G, 2)} V</TableCell><TableCell className="font-mono">{fmt(h.G, 2)}</TableCell><TableCell className="font-mono">{fmt(h.G / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>OH (cắt trục R, bên trái)</TableCell><TableCell>bơm 1 A → {fmt(h.H, 2)} V</TableCell><TableCell className="font-mono">{fmt(h.H, 2)}</TableCell><TableCell className="font-mono">{fmt(h.H / s78.k, 4)}</TableCell></TableRow>
                  <TableRow><TableCell>Số lần trượt</TableCell><TableCell colSpan={3}>Vùng 1: {s78.n1} · Vùng 2: {s78.v2 ? s78.n2 : "tắt"} · cắt MC 901 (FCB vẫn đóng, không dừng máy) · báo còi · không có thời gian trễ</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Dòng lấy ở CT trung tính 10000/1, áp lấy ở TU9H1 15750/110 (cùng vị trí với TU901 của 21 và 40). Ω thứ cấp = Ω sơ cấp × {fmt(s78.k, 2)}.
                Điều kiện làm việc: dòng lớn hơn 0,1 × In (0,073 A thứ cấp), U·cosφ nhỏ hơn 0,92 × định mức.
                ZA gồm MBA T1 (0,13) và lưới tương đương ({fmt(s78.za / 100 - s40.xt, 3)}); ZB gần X'd ({fmt(s40.xdp, 4)}).
                Dao động tính gần đúng: H = {fmt(s78.h, 1)} s (giả định), đường dây tới điểm sự cố ⑦ {fmt(s78.xdd, 2)} (giả định, đơn vị tương đối).
                Nguồn: {s78.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
                const ds = m.events.filter((e) => m.locLog === "all" || nhomEv(e) === m.locLog)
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
