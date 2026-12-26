// Mô phỏng nguyên lý → Rơ le bảo vệ → 27/50 · Quá dòng kiểm tra áp ("bảo vệ chết máy", GĐ26). Chỉ học trực quan.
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
import { CT50, DN18, HD19, LAMPS50, aTh, chay50, i19, mauLuc50, soLieu18, tinh50, u19, vPha, type Cls50, type Ev50, type KQ50, type TriSo50 } from "./roLe50"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Ev = { t: number; src: string; ev: string; cls: Cls50; det: string }
type EvX = Ev50 & { dong?: string[] }
type M = {
  sc: string | null; V: number; A: number; truoc: "dm" | "0"
  dangChay: boolean; t0: number; troi: number; kq: KQ50 | null; tMax: number
  events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC", "KÍCH TỪ"].includes(e.ev) ? "sc" : e.ev === "MỞ" || e.ev === "ĐÓNG" ? "mc" : "bv"
const SC18 = "Đóng nhầm MC 901 khi tổ máy đang dừng"
const SC19 = "Hòa đồng bộ bình thường"
const T_F = 0.5 // ngắn mạch xảy ra lúc 0,5 s (trước đó tổ máy phát bình thường)

/* ---------- Đồ thị điện áp và dòng theo thời gian + ba dải CHO PHÉP, START, TRIP ---------- */
function DoThi50({ s, kq, troi, tMax, xem }: { s: TriSo50; kq: KQ50 | null; troi: number | null; tMax: number; xem: { u: number; i: number } | null }) {
  const W = 640, L = 64, R = 14
  const T1 = 14, B1 = 170, T2 = 200, B2 = 330
  const LC = B2 + 30, LS = LC + 34, LT = LS + 34, H = LT + 34
  const UMAX = 110, IMAX = 400
  const px = (t: number) => L + (Math.min(t, tMax) / tMax) * (W - L - R)
  const pu = (u: number) => T1 + ((UMAX - Math.min(UMAX, Math.max(0, u))) / UMAX) * (B1 - T1)
  const pi = (i: number) => T2 + ((IMAX - Math.min(IMAX, Math.max(0, i))) / IMAX) * (B2 - T2)
  const buocT = tMax > 10 ? 2 : tMax > 5 ? 1 : 0.5
  const vT: number[] = []; for (let t = 0; t <= tMax + 1e-9; t += buocT) vT.push(Math.round(t * 100) / 100)
  const tCuoi = troi == null ? 0 : Math.min(troi, tMax)
  const mau = kq ? kq.mau.filter((p) => p.t <= tCuoi + 1e-9) : []
  const duong = (f: (p: { u: number; i: number }) => number, py: (x: number) => number) =>
    mau.map((p, k) => `${k ? "L" : "M"}${px(p.t).toFixed(1)} ${py(f(p)).toFixed(1)}`).join(" ")
  /* Dải: các đoạn [a, b] */
  const doan = (on: (p: { cp: boolean; t: number }) => boolean) => {
    const ds: [number, number][] = []; let a: number | null = null
    mau.forEach((p) => { if (on(p)) { if (a == null) a = p.t } else if (a != null) { ds.push([a, p.t]); a = null } })
    if (a != null) ds.push([a, tCuoi])
    return ds
  }
  const evs = kq ? kq.ev.filter((e) => e.src === "27/50" && e.t / 1000 <= tCuoi + 1e-9) : []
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
  const cpDs = doan((p) => p.cp)
  const moc = [...st.map(([a]) => a), ...tr.map(([a]) => a)]
  const nhan = (x: number, y: number, chu: string, mau: string, w = 600) =>
    <text x={x} y={y} textAnchor="end" fontSize={11.5} fontWeight={w} fill={mau} stroke="#fff" strokeWidth={3} paintOrder="stroke">{chu}</text>
  const now = troi != null && kq ? mauLuc50(kq, tCuoi) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full select-none rounded-lg border bg-white" role="img" aria-label="Điện áp và dòng máy phát theo thời gian, ngưỡng 27/50 và tín hiệu cho phép, START, TRIP">
      {/* Vùng cho phép (dưới U<) và vùng khóa (trên U>) */}
      <rect x={L} y={pu(s.uMo)} width={W - L - R} height={B1 - pu(s.uMo)} fill="#FFF7ED" />
      <rect x={L} y={T1} width={W - L - R} height={pu(s.uKhoa) - T1} fill="#F8FAFC" />
      <rect x={L} y={T2} width={W - L - R} height={pi(s.iPct) - T2} fill="#FEF2F2" />
      {[0, 20, 40, 60, 80, 100].map((u) => <g key={"u" + u}>
        <line x1={L} y1={pu(u)} x2={W - R} y2={pu(u)} stroke="#F1F5F9" />
        <text x={L - 6} y={pu(u) + 4} textAnchor="end" fontSize={11} fill="#94A3B8">{u}</text></g>)}
      {[0, 100, 200, 300, 400].map((i) => <g key={"i" + i}>
        <line x1={L} y1={pi(i)} x2={W - R} y2={pi(i)} stroke="#F1F5F9" />
        <text x={L - 6} y={pi(i) + 4} textAnchor="end" fontSize={11} fill="#94A3B8">{i}</text></g>)}
      {vT.map((t) => <g key={t}>
        <line x1={px(t)} y1={T1} x2={px(t)} y2={B1} stroke="#F1F5F9" /><line x1={px(t)} y1={T2} x2={px(t)} y2={B2} stroke="#F1F5F9" />
        <text x={px(t)} y={B2 + 14} textAnchor="middle" fontSize={11} fill="#94A3B8">{fmt(t, buocT < 1 ? 1 : 0)}</text></g>)}
      <line x1={L} y1={B1} x2={W - R} y2={B1} stroke="#94A3B8" /><line x1={L} y1={T1} x2={L} y2={B1} stroke="#94A3B8" />
      <line x1={L} y1={B2} x2={W - R} y2={B2} stroke="#94A3B8" /><line x1={L} y1={T2} x2={L} y2={B2} stroke="#94A3B8" />
      <text transform={`translate(16 ${(T1 + B1) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="#475569">Áp dây lớn nhất (% UB)</text>
      <text transform={`translate(16 ${(T2 + B2) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12} fill="#475569">Dòng (% IB)</text>
      <text x={W - R} y={B2 + 26} textAnchor="end" fontSize={12} fill="#475569">Thời gian (s)</text>

      <line x1={L} y1={pu(s.uKhoa)} x2={W - R} y2={pu(s.uKhoa)} stroke="#64748B" strokeWidth={1.5} strokeDasharray="6 3" />
      {nhan(W - R - 6, pu(s.uKhoa) - 6, `U> ${fmt(s.uKhoa, 0)} % UB: trên mức này rơ le khóa`, "#475569")}
      <line x1={L} y1={pu(s.uMo)} x2={W - R} y2={pu(s.uMo)} stroke="#C2410C" strokeWidth={2} />
      {nhan(W - R - 6, pu(s.uMo) + 15, `U< ${fmt(s.uMo, 0)} % UB: dưới mức này rơ le cho phép`, "#C2410C")}
      <line x1={L} y1={pi(s.iPct)} x2={W - R} y2={pi(s.iPct)} stroke="#B91C1C" strokeWidth={2} />
      {nhan(W - R - 6, pi(s.iPct) - 6, `I> ${fmt(s.iPct, 0)} % IB · t = ${fmt(s.t, 0)} s`, "#B91C1C")}

      {moc.map((t, k) => <line key={k} x1={px(t)} y1={T1} x2={px(t)} y2={LT + 22} stroke="#94A3B8" strokeDasharray="3 3" />)}
      {xem && <>
        <line x1={L} y1={pu(xem.u)} x2={W - R} y2={pu(xem.u)} stroke="#2563EB" strokeWidth={2} strokeDasharray="5 4" opacity={0.6} />
        <line x1={L} y1={pi(xem.i)} x2={W - R} y2={pi(xem.i)} stroke="#2563EB" strokeWidth={2} strokeDasharray="5 4" opacity={0.6} /></>}
      {mau.length > 1 && <>
        <path d={duong((p) => p.u, pu)} fill="none" stroke="#2563EB" strokeWidth={2.5} />
        <path d={duong((p) => p.i, pi)} fill="none" stroke="#C2410C" strokeWidth={2.5} /></>}
      {now && <>
        <circle cx={px(tCuoi)} cy={pu(now.u)} r={5} fill="#60A5FA" stroke="#1D4ED8" strokeWidth={2} />
        <circle cx={px(tCuoi)} cy={pi(now.i)} r={5} fill="#FB923C" stroke="#9A3412" strokeWidth={2} /></>}

      <text x={L - 6} y={LC + 15} textAnchor="end" fontSize={10.5} fontWeight={600} fill="#C2410C">CHO PHÉP</text>
      <text x={L - 6} y={LS + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="#A16207">START</text>
      <text x={L - 6} y={LT + 15} textAnchor="end" fontSize={11} fontWeight={600} fill="#B91C1C">TRIP</text>
      {[LC, LS, LT].map((y) => <line key={y} x1={L} y1={y + 22} x2={W - R} y2={y + 22} stroke="#E2E8F0" />)}
      {troi != null && kq && <>
        <path d={bac(cpDs, LC)} fill="none" stroke="#EA580C" strokeWidth={2} />
        <path d={bac(st, LS)} fill="none" stroke="#D97706" strokeWidth={2} />
        <path d={bac(tr, LT)} fill="none" stroke="#DC2626" strokeWidth={2} />
        {tr.map(([a], k) => { const b0 = [...st].reverse().find(([x]) => x <= a + 1e-6)?.[0]; if (b0 == null) return null
          return <g key={k}><line x1={px(b0) + 2} y1={LT - 10} x2={px(a) - 2} y2={LT - 10} stroke="#475569" strokeDasharray="2 2" markerEnd="url(#mt50)" markerStart="url(#md50)" />
            <text x={px(a) + 6} y={LT - 6} fontSize={11} fill="#334155" stroke="#fff" strokeWidth={3} paintOrder="stroke">t = {fmt(s.t, 0)} s</text></g> })}
      </>}
      <defs>
        <marker id="mt50" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#475569" /></marker>
        <marker id="md50" viewBox="0 0 8 8" refX="1" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M8 0 L0 4 L8 8 Z" fill="#475569" /></marker>
      </defs>
    </svg>
  )
}

/* ---------- Trang 27/50 ---------- */
export function Trang50({ ts, s21, s50, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s50: TriSo50; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  const s = s50, c = tinh50(s), n18 = soLieu18()
  const ref = useRef<M>({ sc: null, V: 44.4, A: 1.1, truoc: "dm", dangChay: false, t0: 0, troi: 0, kq: null, tMax: 6, events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all" })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.dangChay = false; m.kq = null; m.troi = 0 }
  const ghi = (src: string, ev: string, cls: Cls50, det: string, t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  /* Phát lại kết quả tính trước: mỗi sự kiện đúng lúc của nó */
  const phat = (kq: KQ50, them: EvX[], tMax: number, cuoi: () => void) => {
    m.kq = kq; m.tMax = tMax; m.t0 = DH.bayGio(); m.dangChay = true
    const ds: EvX[] = [...kq.ev, ...them].sort((a, b) => a.t - b.t)
    ds.forEach((e) => henLuc(e.t, () => { ghi(e.src, e.ev, e.cls, e.det, e.t); e.den?.forEach((k) => m.lampsOn.add(k)); e.mo?.forEach((b) => m.mo.add(b)); e.dong?.forEach((b) => m.mo.delete(b)) }))
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      m.troi = Math.min(t, kq.tHet)
      if (t >= kq.tHet) { cuoi(); ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", Math.round(kq.tHet * 1000) + 1); dungPhat(); m.dangChay = false }
      ve()
    }, 40)
  }

  /* ⑱ Đóng nhầm MC 901 khi tổ máy đang dừng */
  const chon18 = () => {
    moi(); m.sc = "18"; m.mo = new Set(["901", "FCB"])
    const tD = DN18.tDong, U = n18.uPct, I = n18.iPct
    const tMoNgoai = tatCa ? tD + 0.56 : null
    const kq = chay50(s, {
      u: (t, mo) => (t < tD || mo != null ? 0 : U), i: (t, mo) => (t < tD || mo != null ? 0 : I),
      cp0: true, tHet: tatCa ? tD + 2 : tD + s.t + 1.5, tMoNgoai,
    })
    const ms = (x: number) => Math.round(x * 1000)
    const them: EvX[] = [
      { t: ms(tD), src: "MC 901", ev: "ĐÓNG", cls: "red", det: `Đóng nhầm MC 901: lưới đẩy dòng qua T1 vào máy phát đang đứng yên, chưa kích từ. Dòng khoảng ${fmt(I, 0)} % IB (${fmt(n18.kA, 1)} kA), áp đầu cực khoảng ${fmt(U, 1)} %`, dong: ["901"] },
    ]
    if (tatCa) {
      them.push(
        { t: ms(tD) + 5, src: "32", ev: "KHỞI ĐỘNG", cls: "amber", det: `Máy phát hút công suất tác dụng từ lưới như động cơ không đồng bộ, khoảng ${fmt(n18.pMW, 0)} MW (ước lượng) > ngưỡng 4,40 MW` },
        { t: ms(tD) + 5, src: "40", ev: "KHỞI ĐỘNG", cls: "amber", det: `Tổng trở rơ le thấy khoảng −j${fmt(n18.z40, 1)} Ω thứ cấp, nằm trong vòng tròn 40 (sát mép trên ${fmt(8.69, 2)} Ω; ước lượng)` },
        { t: ms(tD) + 5, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: `Tổng trở khoảng ${fmt(n18.z21, 3)} Ω sơ cấp, trong vùng 1 (0,2 Ω, 2 s, cắt MC 271 + 273) và vùng 2 (0,26 Ω, 2,5 s)` },
        { t: ms(tD) + 5, src: "46", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Đóng đủ ba pha nên dòng ba pha cân bằng, gần như không có dòng thứ tự nghịch" },
        { t: ms(tD) + 500, src: "32", ev: "CẮT", cls: "red", det: "Đủ 0,5 s: cắt MC 901 (32 cắt trước)", den: ["GCB", "COI"] },
        { t: ms(tD) + 500, src: "40", ev: "CẮT", cls: "red", det: "Đủ 0,5 s: cắt MC 901 (cùng lúc với 32; điểm đo sát mép vòng tròn nên chỉ là ước lượng)" },
        { t: ms(tD) + 560, src: "MC 901", ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 32 cắt)", mo: ["901"] },
        { t: ms(tD) + 565, src: "21", ev: "TRỞ VỀ", cls: "green", det: "MC 901 đã mở, hết dòng: 21 trở về trước khi hết thời gian trễ" },
      )
    }
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SC18}: tổ máy đứng yên, MC 901 và FCB đang mở, áp đầu cực bằng 0` + (tatCa ? "" : " (chỉ xét 27/50)"), 0)
    phat(kq, them, tatCa ? 3 : 6, () => {})
  }

  /* ⑲ Hòa đồng bộ bình thường */
  const chon19 = () => {
    moi(); m.sc = "19"; m.mo = new Set(["901"])
    const kq = chay50(s, { u: (t) => u19(t), i: (t) => i19(t), cp0: true, tHet: HD19.tHet })
    const ms = (x: number) => Math.round(x * 1000)
    const them: EvX[] = [
      { t: ms(HD19.tKt), src: "Tổ máy", ev: "KÍCH TỪ", cls: "blue", det: "Tổ máy đủ tốc độ, đóng FCB, kích từ ban đầu: áp máy phát tăng dần lên định mức" },
      { t: ms(HD19.tHoa), src: "MC 901", ev: "ĐÓNG", cls: "red", det: "Hòa đồng bộ: đủ điều kiện áp, tần số, góc pha thì đóng MC 901", dong: ["901"] },
      { t: ms(HD19.tTai), src: "Tổ máy", ev: "KÍCH TỪ", cls: "blue", det: "Tăng tải lên định mức: dòng 100 % IB" },
    ]
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SC19}: tổ máy khởi động, chưa kích từ, MC 901 đang mở (không có sự cố)`, 0)
    phat(kq, them, HD19.tHet, () => ghi("27/50", "KHÔNG TÁC ĐỘNG", "grey", `Áp đã lên trên U> ${fmt(s.uKhoa, 0)} % trước khi đóng MC 901 nên rơ le khóa; dòng tải cũng không vượt ${fmt(s.iPct, 0)} % IB`, HD19.tHet * 1000))
  }

  /* Ngắn mạch ①–⑤ lúc 0,5 s, tổ máy đang phát (áp 100 %, dòng 100 %: rơ le khóa) */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id
    const uF = apSuCo27(f.id), iF = f.n[0] * 100
    const ms = (x: number) => Math.round(x * 1000)
    const them: EvX[] = []
    let xoa: number | null = null, loai: "87" | "dz" | null = null, tMoNgoai: number | null = null
    if (tatCa) {
      const z = Z_SC[f.id], k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
      const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
      if (v.v2) them.push({ t: ms(T_F) + 6, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: "Trong vùng 21 (xem trang 21)" })
      if (cat87.length) {
        const t87 = Math.min(...cat87.map(([, j]) => j.t))
        cat87.forEach(([n, j]) => them.push({ t: ms(T_F) + j.t, src: n, ev: "CẮT", cls: "red", det: "Bảo vệ chính cắt sự cố (xem trang 87)" }))
        const mc = ["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])]
        mc.forEach((b) => them.push({ t: ms(T_F) + t87 + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65), src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 87 cắt)", mo: [b] }))
        tMoNgoai = T_F + (t87 + 60) / 1000; xoa = T_F + (t87 + 80) / 1000; loai = "87"
      } else if (f.id === "5") {
        them.push({ t: ms(T_F) + T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
        ;["271", "273"].forEach((b) => them.push({ t: ms(T_F) + T_XOA_DZ + 65, src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới, AVR đưa áp về định mức", mo: [b] }))
        xoa = T_F + (T_XOA_DZ + 65) / 1000; loai = "dz"
      }
      if (v.v2 && xoa != null) them.push({ t: ms(xoa) + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: "Sự cố đã được cắt trước khi hết thời gian trễ của 21" })
    }
    const trong = f.id === "1" || f.id === "2" // sự cố trong máy phát: MC 901 mở thì máy phát vẫn nuôi chỗ sự cố
    const u = (t: number, mo: number | null) => {
      if (t < T_F) return 100
      if (xoa != null && t >= xoa) return loai === "dz" ? 100 - (100 - uF) * Math.exp(-(t - xoa) / 0.3) : uF * Math.exp(-(t - xoa) / 0.8)
      if (mo != null && !trong) return 100 - (100 - uF) * Math.exp(-(t - mo) / 0.3)
      return uF
    }
    const i = (t: number, mo: number | null) => {
      if (t < T_F) return 100
      if (xoa != null && t >= xoa) return 0
      if (mo != null && !trong) return 0
      return iF
    }
    const tHet = xoa != null ? xoa + 1.5 : T_F + s.t + 1.5
    const kq = chay50(s, { u, i, cp0: false, tHet, tMoNgoai, uTruoc: 100 })
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${f.ten} lúc ${fmt(T_F * 1000, 0)} ms: dòng ở TI trung tính khoảng ${fmt(iF, 0)} % IB, áp đầu cực khoảng ${fmt(uF, 1)} %` + (tatCa ? "" : " (chỉ xét 27/50, sự cố không được cắt)"), 0)
    phat(kq, them, Math.max(4, Math.min(6, Math.ceil(tHet))), () => {
      if (!kq.ev.some((e) => e.ev === "KHỞI ĐỘNG")) ghi("27/50", "KHÔNG TÁC ĐỘNG", "grey", iF <= s.iPct ? `Dòng ${fmt(iF, 0)} % IB không vượt I> ${fmt(s.iPct, 0)} % IB` : `Áp đầu cực ${fmt(uF, 1)} % không xuống dưới U< ${fmt(s.uMo, 0)} %, rơ le vẫn khóa`, Math.round(tHet * 1000))
      else if (!tatCa && trong && kq.tCat != null) ghi("27/50", "KHỞI ĐỘNG", "amber", "Sự cố trong máy phát: MC 901 đã mở nhưng máy phát vẫn nuôi chỗ sự cố, dòng vẫn còn. 27/50 chỉ cắt MC 901 nên không dập được; phải có 87G cắt FCB và dừng máy", Math.round(tHet * 1000))
    })
  }

  /* Bơm thử: áp pha 3 pha + dòng; trạng thái trước khi bơm: từ áp định mức (đang khóa) hoặc từ 0 V (đang cho phép) */
  const uBom = () => (m.V / c.uDm) * 100
  const iBom = () => ((m.A * CT50) / s.ib) * 100
  const bom = () => {
    moi(); m.sc = null
    const U = uBom(), I = iBom(), tHet = s.t + 1.5
    const kq = chay50(s, { u: (_t, mo) => (mo != null ? 0 : U), i: (_t, mo) => (mo != null ? 0 : I), cp0: m.truoc === "0", tHet, bom: true, uTruoc: m.truoc === "0" ? 0 : 100 })
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm 3 pha U = ${fmt(m.V, 2)} V (${fmt(U, 1)} %), I = ${fmt(m.A, 3)} A (${fmt(I, 1)} % IB); trước đó ${m.truoc === "0" ? "hợp bộ tắt (0 V)" : "đang bơm áp định mức"}`, 0)
    phat(kq, [], 5, () => { if (kq.tCat == null) ghi("27/50", "KHÔNG TÁC ĐỘNG", "grey", I <= s.iPct ? `${fmt(m.A, 3)} A không lớn hơn ngưỡng ${fmt(c.aTrip, 4)} A` : `Rơ le đang khóa: ${fmt(m.V, 2)} V chưa xuống dưới ${fmt(c.vMo, 2)} V`, tHet * 1000) })
  }
  const thoi = () => {
    const chuaCat = m.dangChay && m.kq?.tCat == null && m.events.some((e) => e.ev === "KHỞI ĐỘNG") && !m.events.some((e) => e.ev === "TRỞ VỀ" && e.src === "27/50")
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "DỪNG", "grey", "Dừng mô phỏng", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm áp và dòng", bayGio())
    if (chuaCat) ghi("27/50", "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
  }
  const nhap = (t: string, k: "V" | "A") => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { if (k === "V") m.V = Math.max(0, Math.min(110, Math.round(x * 100) / 100)); else m.A = Math.max(0, Math.min(10, Math.round(x * 1000) / 1000)); m.sc = null }
    ve()
  }
  const DIEM = [
    { ten: "Khóa", V: 50.9, A: 1.1, truoc: "dm" as const, g: `50,90 V > U> ${fmt(c.vKhoa, 2)} V: rơ le khóa, dòng lớn cũng không cắt` },
    { ten: "Cho phép", V: 44.4, A: 1.1, truoc: "dm" as const, g: `44,40 V < U< ${fmt(c.vMo, 2)} V: cho phép, dòng 1,10 A > ${fmt(c.aTrip, 4)} A, cắt sau ${fmt(s.t, 0)} s (biên bản 44,4 V, 3,03 s)` },
    { ten: "Giữa · từ định mức", V: 47, A: 1.1, truoc: "dm" as const, g: "47,00 V nằm giữa U< và U>: đi xuống từ định mức nên rơ le vẫn khóa, không cắt" },
    { ten: "Giữa · từ 0 V", V: 47, A: 1.1, truoc: "0" as const, g: "47,00 V nằm giữa U< và U>: đi lên từ 0 V nên rơ le vẫn cho phép, cắt sau 3 s (phiếu: tắt máy bơm rồi bơm U < 50,806 V là tác động)" },
    { ten: "Dòng thấp", V: 44.4, A: 1.09, truoc: "dm" as const, g: `1,090 A < ${fmt(c.aTrip, 4)} A: không cắt` },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.V = d.V; m.A = d.A; m.truoc = d.truoc; m.sc = null; lamLai() }
  const lamLai = () => { moi(); m.sc = null; ve() }

  const la18 = m.sc === "18", la19 = m.sc === "19"
  const troi = m.kq ? m.troi : null
  const nay = m.kq && troi != null ? mauLuc50(m.kq, troi) : null
  const uNay = nay?.u ?? uBom(), iNay = nay?.i ?? iBom()
  const daCat = m.events.some((e) => e.src === "27/50" && e.ev === "CẮT")
  const tKD = (() => { let a: number | null = null; for (const e of m.events) if (e.src === "27/50") { if (e.ev === "KHỞI ĐỘNG") a = e.t; else if (e.ev === "TRỞ VỀ") a = null } return a })()
  const demVao = daCat ? s.t : tKD != null && m.dangChay ? Math.max(0, (bayGio() - tKD) / 1000) : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const kqNM = (id: string) => {
    const f = FAULTS.find((x) => x.id === id)!, u = apSuCo27(id), i = f.n[0] * 100
    if (i <= s.iPct) return { u, i, t: "dòng nhỏ, không khởi động", cat: false }
    if (u >= s.uMo) return { u, i, t: "rơ le vẫn khóa", cat: false }
    return tatCa ? { u, i, t: "khởi động rồi trở về", cat: false } : { u, i, t: `cắt ${fmt(s.t, 0)} s`, cat: true }
  }
  const trangThai = daCat ? { t: "Đã cắt", c: "bg-red-600 text-white" } : tKD != null && m.dangChay ? { t: "Đang đếm", c: "bg-amber-400 text-amber-950" }
    : (nay?.cp ?? m.truoc === "0") ? { t: "Cho phép", c: "bg-orange-100 text-orange-800" } : { t: "Khóa", c: "bg-slate-200 text-slate-800" }

  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <h2 className="mr-2 border-r pr-4 text-[16px] leading-tight font-semibold">Bảo vệ quá dòng kiểm tra áp</h2>
          {BV.filter((b) => b.co).map((b) => (
            <Button key={b.id} title={`${b.ten} · ${b.moTa}`} size="sm" variant={b.id === "50" ? "default" : "outline"} className="rounded-full" onClick={() => onDoiBV(b.id)}>
              <b>{b.ngan ?? b.ten}</b>
            </Button>
          ))}
        </CardContent>
      </Card>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={la18 || la19 ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="27/50" mfDung={la18}
              diemThem={[
                { so: "18", cho: "mc901", on: la18, bam: chon18, ten: SC18 },
                { so: "19", cho: "mf", on: la19, bam: chon19, ten: SC19 + " (không sự cố)" },
              ]} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn tình huống</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="27/50" />
            </div>
            <div className="space-y-1">
              {([
                { so: "18", ten: SC18, bam: chon18, on: la18, kq: tatCa ? "32 cắt 0,5 s" : `27/50 cắt ${fmt(s.t, 0)} s`, cat: !tatCa },
                { so: "19", ten: SC19, bam: chon19, on: la19, kq: "27/50 không cắt", cat: false },
              ]).map((d) => (
                <button key={d.so} type="button" onClick={d.bam}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", d.on && "border-red-600 bg-red-50")}>
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", d.cat ? "border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>{d.so}</span>
                  <span className="min-w-0 flex-1 truncate">{d.ten}</span>
                  <span className={cn("text-[12px]", d.cat ? "rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-800" : "text-muted-foreground")}>{d.kq}</span>
                </button>
              ))}
              {FAULTS.map((f) => {
                const k = kqNM(f.id)
                return (
                  <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "border-red-600 bg-red-50")}>
                    <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", k.cat ? "border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{fmt(k.i, 0)} % · {fmt(k.u, 0)} %</span>
                    <span className={cn("text-[12px]", k.cat ? "rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-800" : "text-muted-foreground")}>{k.t}</span>
                  </button>
                )
              })}
              <p className="t-ghichu">Số bên phải mỗi điểm ngắn mạch: dòng ở TI trung tính (% IB) · áp đầu cực (% UB).</p>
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
                <span className="tabular-nums">U <span className="font-mono">{fmt(uNay, 1)} %</span> ({fmt(vPha(s, uNay), 2)} V pha) · I <span className="font-mono">{fmt(iNay, 0)} %</span> ({fmt(aTh(s, iNay), 3)} A)
                  {troi != null && <> · <span className="font-mono">{fmt(troi, 2)} s</span></>}</span>
              </div>
              <DoThi50 s={s} kq={m.kq} troi={troi} tMax={m.kq ? m.tMax : 5} xem={m.kq ? null : { u: uBom(), i: iBom() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, áp 3 pha phía thứ cấp và dòng)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm mẫu:</span>
                  {DIEM.map((d) => (
                    <button key={d.ten} type="button" disabled={m.dangChay} onClick={() => chonDiem(d)} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten} · {fmt(d.V, 2)} V · {fmt(d.A, 2)} A</button>
                  ))}
                </div>
                <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 text-[14px]">
                  <div className="min-w-0 space-y-1">
                    <span className="block text-center text-[13px] text-muted-foreground">Trước khi bơm</span>
                    <div className="inline-flex h-9 w-full overflow-hidden rounded-lg border">
                      {([["dm", "Áp định mức"], ["0", "Tắt (0 V)"]] as const).map(([k, t]) => (
                        <button key={k} type="button" disabled={m.dangChay} onClick={() => { m.truoc = k; ve() }}
                          className={cn("flex-1 px-2 text-[13px] not-first:border-l disabled:opacity-60", m.truoc === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <label className="min-w-0 space-y-1">
                    <span className="block text-center text-[13px] text-muted-foreground">Áp pha</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"V" + m.V} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.V, 2)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhap(e.target.value, "V")} onKeyDown={(e) => { if (e.key === "Enter") nhap((e.target as HTMLInputElement).value, "V") }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">V</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <label className="min-w-0 space-y-1">
                    <span className="block text-center text-[13px] text-muted-foreground">Dòng</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"A" + m.A} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.A, 3)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhap(e.target.value, "A")} onKeyDown={(e) => { if (e.key === "Enter") nhap((e.target as HTMLInputElement).value, "A") }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">A</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" className="h-9" onClick={thoi}>Dừng</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">{fmt(m.V, 2)} V = {fmt(uBom(), 1)} % · {fmt(m.A, 3)} A = {fmt(iBom(), 1)} % IB · cho phép dưới <span className="font-mono">{fmt(c.vMo, 2)} V</span>, khóa trên <span className="font-mono">{fmt(c.vKhoa, 2)} V</span>, dòng cắt <span className="font-mono">{fmt(c.aTrip, 4)} A</span>. Giữa hai mức áp, rơ le giữ trạng thái trước đó.</p>
                {demVao != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-16 shrink-0">27/50</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", daCat ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (demVao / s.t) * 100)}%` }} />
                    </div>
                    <span className="w-28 shrink-0 text-right font-mono tabular-nums">{daCat ? "ĐÃ CẮT" : `${fmt(Math.min(demVao, s.t), 2)} / ${fmt(s.t, 0)} s`}</span>
                  </div>
                )}
              </section>
              {la18 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">18. {SC18}.</b> Tổ máy đứng yên, chưa kích từ nên áp đầu cực bằng 0 và rơ le đang cho phép. Khi MC 901 bị đóng nhầm, lưới đẩy dòng qua T1 vào máy phát; máy phát lúc đó giống một điện kháng nhỏ (X2 = {fmt(DN18.x2, 4)}), nên dòng lên khoảng {fmt(n18.iPct, 0)} % IB ({fmt(n18.kA, 1)} kA) còn áp đầu cực chỉ khoảng {fmt(n18.uPct, 1)} %.{" "}
                {tatCa ? `Ở chế độ Tất cả bảo vệ: 32 (máy phát hút khoảng ${fmt(n18.pMW, 0)} MW, ước lượng) và 40 (tổng trở −j${fmt(n18.z40, 1)} Ω, sát mép vòng tròn, ước lượng) cùng cắt ở 0,5 s, 32 cắt trước; 21 và 27/50 khởi động rồi trở về. 27/50 vẫn cần vì nó là bảo vệ dành riêng cho đóng nhầm, chỉ cần dòng lớn và áp thấp, không phụ thuộc điện kháng hay điện trở máy; khi 32 hoặc 40 không làm việc thì 27/50 cắt sau ${fmt(s.t, 0)} s.`
                  : `Dòng lớn hơn ${fmt(s.iPct, 0)} % IB trong lúc rơ le cho phép, đủ ${fmt(s.t, 0)} s thì 27/50 cắt MC 901.`}
                {" "}Dòng giữ không đổi trong lúc mô phỏng; thực tế giảm dần khi rotor bị kéo quay. Xs lưới 0,05 lấy như trang 40 (giả định).</p>}
              {la19 && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">19. {SC19}.</b> Lúc kích từ còn thấp (áp dưới {fmt(s.uMo, 0)} %) rơ le cho phép nhưng chưa có dòng. Áp lên trên {fmt(s.uKhoa, 0)} % thì rơ le khóa, sau đó mới đóng MC 901 hòa lưới và tăng tải: dòng tải không vượt {fmt(s.iPct, 0)} % IB và rơ le đang khóa, nên 27/50 không tác động. Đây là lý do áp phải "có trước" mới phân biệt được vận hành bình thường với đóng nhầm.</p>}
              {fault && (() => { const k = kqNM(fault.id); return <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Trước sự cố tổ máy phát bình thường: áp 100 %, rơ le khóa. Lúc sự cố dòng ở TI trung tính khoảng {fmt(k.i, 0)} % IB, áp đầu cực khoảng {fmt(k.u, 1)} %.{" "}
                {k.i <= s.iPct ? `Dòng không vượt ${fmt(s.iPct, 0)} % IB nên 27/50 không khởi động.`
                  : k.u >= s.uMo ? `Áp không xuống dưới ${fmt(s.uMo, 0)} % nên rơ le vẫn khóa.`
                    : tatCa ? `Áp xuống dưới ${fmt(s.uMo, 0)} % nên rơ le cho phép và 27/50 khởi động, nhưng 87 hoặc bảo vệ đường dây cắt sự cố trước, 27/50 trở về. Ở đây 27/50 làm bảo vệ dự phòng.`
                      : `Áp xuống dưới ${fmt(s.uMo, 0)} % nên rơ le cho phép, dòng lớn: sau ${fmt(s.t, 0)} s 27/50 cắt MC 901 (vai trò dự phòng khi bảo vệ chính không cắt).` + (fault.id === "1" ? " Sự cố nằm trong máy phát nên MC 901 mở rồi máy phát vẫn nuôi chỗ sự cố: phải có 87G cắt FCB và dừng máy." : "")}</p> })()}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS50.map((L) => {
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
              <p className="text-[12px] text-muted-foreground">27/50 chỉ cắt MC 901 và khởi tạo bảo vệ chống hỏng máy cắt đầu cực (50BF, chưa mô phỏng). Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Ngưỡng dòng I&gt;</TableCell><TableCell>{fmt(s.iPct, 0)} % IB (IB {fmt(s.ib, 0)} A)</TableCell><TableCell className="font-mono">{fmt(c.aTripSo, 0)} A</TableCell><TableCell className="font-mono">{fmt(c.aTrip, 4)} A</TableCell></TableRow>
                  <TableRow><TableCell>U&lt; (cho phép)</TableCell><TableCell>{fmt(s.uMo, 0)} % UB · áp dây lớn nhất</TableCell><TableCell className="font-mono">{fmt((s.ub * s.uMo) / 100 / 1000, 3)} kV</TableCell><TableCell className="font-mono">{fmt(c.vMo, 2)} V (3 pha) · {fmt(c.vMo1, 0)} V (1 pha)</TableCell></TableRow>
                  <TableRow><TableCell>U&gt; (khóa)</TableCell><TableCell>{fmt(s.uKhoa, 0)} % UB · áp dây lớn nhất</TableCell><TableCell className="font-mono">{fmt((s.ub * s.uKhoa) / 100 / 1000, 3)} kV</TableCell><TableCell className="font-mono">{fmt(c.vKhoa, 3)} V (3 pha) · {fmt(c.vKhoa1, 0)} V (1 pha)</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian</TableCell><TableCell colSpan={3} className="font-mono">{fmt(s.t, 0)} s · cắt MC 901, khởi tạo chống hỏng máy cắt đầu cực, gửi tín hiệu</TableCell></TableRow>
                  <TableRow><TableCell>TI, TU</TableCell><TableCell colSpan={3} className="font-mono">TI trung tính {CT50}/1 A · TU9H1 (TU901) 15750/√3 / 110/√3 V</TableCell></TableRow>
                  <TableRow><TableCell>Biên bản thử</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">3 pha: khóa 50,3 V, mở 44,4 V · pha A/B/C: khóa 87,1–87,2 V, mở 76,9 V · I 1,1–1,12 A · 3,01–3,04 s · trip CB1 + tín hiệu: tốt</TableCell></TableRow>
                </TableBody>
              </Table>
              <Table>
                <TableHeader><TableRow><TableHead>Tình huống ⑱ (ước lượng)</TableHead><TableHead>Giá trị</TableHead><TableHead>Bảo vệ</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Dòng đóng nhầm</TableCell><TableCell className="font-mono">{fmt(n18.iPct, 0)} % IB · {fmt(n18.kA, 1)} kA · {fmt(aTh(s, n18.iPct), 3)} A</TableCell><TableCell>27/50 khởi động, cắt {fmt(s.t, 0)} s</TableCell></TableRow>
                  <TableRow><TableCell>Áp đầu cực</TableCell><TableCell className="font-mono">{fmt(n18.uPct, 1)} % · {fmt(vPha(s, n18.uPct), 2)} V</TableCell><TableCell>dưới U&lt;: cho phép</TableCell></TableRow>
                  <TableRow><TableCell>Công suất hút vào</TableCell><TableCell className="font-mono">≈ {fmt(n18.pMW, 0)} MW</TableCell><TableCell>32 cắt 0,5 s (ngưỡng 4,40 MW)</TableCell></TableRow>
                  <TableRow><TableCell>Tổng trở 40 thấy</TableCell><TableCell className="font-mono">−j{fmt(n18.z40, 1)} Ω thứ cấp</TableCell><TableCell>trong vòng tròn 40 (8,69–95,6 Ω), sát mép: cắt 0,5 s</TableCell></TableRow>
                  <TableRow><TableCell>Tổng trở 21 thấy</TableCell><TableCell className="font-mono">{fmt(n18.z21, 3)} Ω sơ cấp</TableCell><TableCell>trong vùng 1 và 2, chậm hơn: trở về</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                ⑱: máy phát đứng yên coi như điện kháng X2 = {fmt(DN18.x2, 4)} (lý lịch máy; nếu lấy (X''d + X''q) / 2 = {fmt(n18.x2b, 3)} thì tổng trở lớn hơn, nằm hẳn trong vòng tròn 40), T1 uk 13 %, lưới Xs 0,05 (giả định như trang 40). Công suất hút vào tính với điện trở rotor tương đương {fmt(DN18.r2, 2)} (giả định); chỉ cần lớn hơn khoảng 0,002 là đã vượt ngưỡng 32.
                Ngắn mạch ①–⑤: dòng và áp lấy như trang 21, 27; dòng giữ không đổi trong 3 s.
                Nguồn: {s.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Bấm một tình huống hoặc bơm thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i} className={hangSuKien(e.ev)}>
                    <TableCell className="text-center font-mono tabular-nums"><span className="inline-block w-14 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
                    <TableCell><NhanSuKien ev={e.ev} /></TableCell>
                    <TableCell className="whitespace-normal">{e.det}</TableCell>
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
