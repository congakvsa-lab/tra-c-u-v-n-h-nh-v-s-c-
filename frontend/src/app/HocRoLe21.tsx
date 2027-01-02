// Mô phỏng nguyên lý → Rơ le → 21 · Khoảng cách (GĐ15, F48–F53). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import { NutSangToi, useCheDoMP } from "./mpGiaoDien"
import { DiemTai, type CheDoTai } from "./diemTai"
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef, useState } from "react"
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
import { CAT21, DIEM_BB, LAMPS21, T_XOA_DZ, Z_SC, Z_TAI, donVi21, vung21, type DV21, type DonVi21, type TriSo21 } from "./roLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi21) => string) }
type Z = { m: number; a: number } // Ω sơ cấp, độ
type M = {
  dv: DV21; fault: Fault | null; z: Z | null; I: number; U: number; goc: number
  dangBom: boolean; t0: number; cat: Set<1 | 2>; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  toan: boolean // khung R–X toàn cảnh (thấy điểm làm việc bình thường) hay phóng to quanh hai vùng
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" || e.ev === "SHUT DOWN" ? "mc" : "bv"
const rad = (d: number) => (d * Math.PI) / 180

/** Nhãn vùng của một tổng trở */
function NhanVung21({ v }: { v: { v1: boolean; v2: boolean } }) {
  return v.v1 ? <Badge className={cn("text-[13px]", MAU.redsolid)}>Trong vùng 1 và vùng 2</Badge>
    : v.v2 ? <Badge className={cn("text-[13px]", MAU.red)}>Trong vùng 2</Badge>
    : <Badge className={cn("text-[13px]", MAU.green)}>Ngoài vùng</Badge>
}

/* ---------- Mặt phẳng tổng trở R–X ---------- */
/** toan: khung toàn cảnh (thấy cả điểm làm việc bình thường ở xa) hay phóng to quanh hai vùng; đổi khung có chuyển động mượt */
function MatPhangRX({ s, z, mo, dv, onKeo, tai, toan }: { s: TriSo21; z: Z | null; mo: boolean; dv: DonVi21; onKeo: (z: Z) => void; tai: CheDoTai; toan: boolean }) {
  const rDich = toan ? Z_TAI.m * 0.65 : s.z2 * 1.55
  const [rMax, datR] = useState(rDich)
  const rHien = useRef(rDich)
  useEffect(() => {
    const a = rHien.current, b = rDich
    if (Math.abs(a - b) < 1e-9) return
    const t0 = performance.now(); let id = 0
    const buocVe = (t: number) => {
      const k = Math.min(1, (t - t0) / 700), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2
      rHien.current = a + (b - a) * e; datR(rHien.current)
      if (k < 1) id = requestAnimationFrame(buocVe)
    }
    id = requestAnimationFrame(buocVe)
    return () => cancelAnimationFrame(id)
  }, [rDich])
  const W = 640, H = 400, cx = 320, cy = 200, sc = 185 / rMax
  const xa = rMax > s.z2 * 2.4 // đang xem toàn cảnh: ẩn bớt chữ nhỏ cho đỡ rối
  const P = (m: number, a: number) => ({ x: cx + m * Math.cos(rad(a)) * sc, y: cy - m * Math.sin(rad(a)) * sc })
  const thu = dv.ten === "Ω thứ cấp"
  // bước lưới tự đổi theo độ phóng để chữ số không chồng nhau
  const buoc = (thu ? [5, 10, 20, 25, 50].map((v) => v / s.k) : [0.1, 0.2, 0.25, 0.5]).find((c) => c * sc >= 34) ?? (thu ? 50 / s.k : 0.5)
  const vach: number[] = []; for (let v = buoc; v < rMax * 1.7; v += buoc) vach.push(v)
  const keo = useRef(false)
  const toZ = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * W - cx, y = cy - ((e.clientY - b.top) / b.height) * H
    onKeo({ m: Math.hypot(x, y) / sc, a: (Math.atan2(y, x) * 180) / Math.PI })
  }
  const T1 = P(s.zT1, 85), MF = P(s.zMF, -90)
  let dot: { x: number; y: number; ngoai: boolean } | null = null
  if (z) {
    const p = P(z.m, z.a), ngoai = p.x < 12 || p.x > W - 12 || p.y < 12 || p.y > H - 12
    dot = ngoai ? { ...P(Math.min(z.m, rMax * 1.6), z.a), ngoai } : { ...p, ngoai }
    dot.x = Math.min(W - 12, Math.max(12, dot.x)); dot.y = Math.min(H - 12, Math.max(12, dot.y))
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Mặt phẳng tổng trở R–X"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toZ(e) }}
      onPointerMove={(e) => { if (keo.current) toZ(e) }} onPointerUp={() => { keo.current = false }}>
      {vach.map((v) => (
        <g key={v}>
          <line x1={cx + v * sc} y1={0} x2={cx + v * sc} y2={H} stroke="var(--bd-luoi)" />
          <line x1={cx - v * sc} y1={0} x2={cx - v * sc} y2={H} stroke="var(--bd-luoi)" />
          <line x1={0} y1={cy - v * sc} x2={W} y2={cy - v * sc} stroke="var(--bd-luoi)" />
          <line x1={0} y1={cy + v * sc} x2={W} y2={cy + v * sc} stroke="var(--bd-luoi)" />
          <text x={cx + v * sc} y={cy + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{dv.so(v)}</text>
          <text x={cx - 6} y={cy - v * sc + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{dv.so(v)}</text>
        </g>
      ))}
      <line x1={0} y1={cy} x2={W} y2={cy} stroke="var(--kt-94a3b8)" />
      <line x1={cx} y1={0} x2={cx} y2={H} stroke="var(--kt-94a3b8)" />
      <text x={W - 8} y={cy - 6} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">R ({dv.ten})</text>
      <text x={cx + 6} y={14} fontSize={12} fill="var(--bd-chu-truc)">X ({dv.ten})</text>
      <text x={10} y={18} fontSize={12} fill="var(--kt-0f766e)">↑ phía lưới (qua MBA T1)</text>
      <text x={10} y={H - 10} fontSize={12} fill="var(--kt-9a3412)">↓ phía máy phát</text>

      {/* Hai vùng: vòng tròn tâm ở gốc (không hướng) */}
      <circle cx={cx} cy={cy} r={s.z2 * sc} fill="var(--bd-vung-cat-ham)" stroke="var(--bd-duong)" strokeWidth={2} />
      <circle cx={cx} cy={cy} r={s.z1 * sc} fill="var(--bd-vung-cat)" stroke="var(--bd-duong)" strokeWidth={3} />
      <text x={cx - s.z2 * sc * 0.72} y={cy - s.z2 * sc * 0.72 - 4} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-chu-cat-ham)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{xa ? "Vùng 2" : <>Vùng 2 · {dv.D(s.z2)} · {s.g2}° · {fmt(s.t2, 1)} s</>}</text>
      {!xa && <text x={cx + s.z1 * sc * 0.45} y={cy + s.z1 * sc * 0.55 + 14} fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Vùng 1 · {dv.D(s.z1)} · {s.g1}° · {fmt(s.t1, 1)} s</text>}

      {/* Góc đặc tính: đường kính của vòng tròn nghiêng theo góc cài đặt. Vòng tròn tâm ở gốc (tầm với thuận = ngược)
          nên góc không làm đổi hình vùng; góc chỉ có tác dụng khi tầm với thuận khác tầm với ngược. */}
      {!xa && ([[s.z1, s.g1, "var(--kt-7c3aed)", 34], [s.z2, s.g2, "var(--kt-0891b2)", 52]] as const).map(([zr, g, mau, rc]) => {
        const a = P(zr, g), b = P(zr, g + 180), c = P(rc / sc, g)
        return (
          <g key={g + "" + zr}>
            <line x1={b.x} y1={b.y} x2={a.x} y2={a.y} stroke={mau} strokeWidth={2} strokeDasharray="7 4" />
            <path d={`M${cx + rc} ${cy} A${rc} ${rc} 0 0 0 ${c.x} ${c.y}`} fill="none" stroke={mau} strokeWidth={1.6} />
            <text x={c.x + 8 + rc * 0.15} y={c.y + rc * 0.45} fontSize={12} fontWeight={700} fill={mau} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{g}°</text>
          </g>
        )
      })}

      {/* Tổng trở MBA T1 và máy phát */}
      <line x1={cx} y1={cy} x2={T1.x} y2={T1.y} stroke="var(--kt-0d9488)" strokeWidth={3} />
      {!xa && <text x={T1.x + 6} y={T1.y + 2} fontSize={12} fill="var(--kt-0f766e)">MBA T1 · {dv.D(s.zT1)}</text>}
      <line x1={cx} y1={cy} x2={MF.x} y2={MF.y} stroke="var(--kt-ea580c)" strokeWidth={3} strokeDasharray="5 3" />
      {!xa && <text x={MF.x + 6} y={MF.y + 4} fontSize={12} fill="var(--kt-9a3412)">Máy phát (Xd") · {dv.D(s.zMF)}</text>}

      {(() => {
        const q = P(Z_TAI.m, Z_TAI.a), ngoai = q.x < 12 || q.x > W - 12 || q.y < 12 || q.y > H - 12
        return <DiemTai p={{ x: Math.min(W - 12, Math.max(12, q.x)), y: Math.min(H - 12, Math.max(12, q.y)) }} ngoai={ngoai} toi={dot} cheDo={tai} nhan={`170 MW · ${dv.D(Z_TAI.m)} ∠${fmt(Z_TAI.a, 0)}°`} />
      })()}
      {dot && (
        <g>
          <circle cx={dot.x} cy={dot.y} r={8} fill="var(--bd-diem)" fillOpacity={mo ? 0.45 : 1} stroke="var(--bd-diem)" strokeWidth={2} strokeDasharray={mo ? "3 2" : undefined} />
          {dot.ngoai && <text x={dot.x - 12} y={dot.y - 12} textAnchor="end" fontSize={12} fill="var(--bd-diem)">→ {dv.D(z!.m)} (ngoài đồ thị)</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Trang 21 ---------- */
/** Khi có sự cố: chỉ bảo vệ đang chọn làm việc (học riêng từng bảo vệ) hay tất cả bảo vệ cùng làm việc */
export function NutCheDo({ tatCa, onDoi, ten }: { tatCa: boolean; onDoi: (v: boolean) => void; ten: string }) {
  const [cd, datCd] = useCheDoMP()
  return (
    <>
    <div className="inline-flex overflow-hidden rounded-lg border">
        {([[false, "Chỉ " + ten, "Chỉ bảo vệ đang chọn làm việc, các bảo vệ khác coi như không có"], [true, "Tất cả bảo vệ", "Mọi bảo vệ cùng làm việc như thực tế"]] as const).map(([v, t, g]) => (
          <button key={t} type="button" title={g} onClick={() => onDoi(v)}
            className={cn("whitespace-nowrap px-3 py-1 text-[13px] not-first:border-l", tatCa === v ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
        ))}
    </div>
    {/* nút Sáng / Tối chung nhóm Mô phỏng: cạnh nút chọn chế độ trên mọi trang rơ le */}
    <NutSangToi cd={cd} dat={datCd} />
    </>
  )
}

export function Trang21({ ts, s21, onDoiBV, tatCa, onTatCa }: { ts: TriSo; s21: TriSo21; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void }) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ khoảng cách")
  const ref = useRef<M>({
    dv: "th", fault: null, z: null, I: 1, U: 18.16, goc: 0, dangBom: false, t0: 0, cat: new Set(), events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", toan: true,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  // rời trang (đổi bảo vệ) thì hủy các hẹn giờ còn lại
  useEffect(() => () => dungPhat(), [])
  useEffect(() => dungPhat, [])
  const dv = donVi21(m.dv, s21)
  const dvA = donVi(m.dangBom ? "th" : "so", ts)
  const S87 = { g: ts.g, t: ts.t }

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = new Set(); m.dangBom = false }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const hen2 = useRef<number | null>(null)

  /* Sự cố trên sơ đồ: 21 khởi động, bảo vệ chính cắt trước nên 21 trở về (phát chậm 14 lần để thấy) */
  // chọn sự cố: khung toàn cảnh cho thấy điểm nhảy từ chỗ làm việc bình thường tới điểm sự cố, 1,2 s sau tự phóng to vào hai vùng
  const chonSuCo = (f: Fault) => {
    if (tatCa) chonSuCoTatCa(f); else chonSuCoRieng(f)
    m.toan = true; henLuc(1200, () => { m.toan = false })
  }
  const chonSuCoTatCa = (f: Fault) => {
    moi(); m.fault = f; const z = Z_SC[f.id]; m.z = z
    const v = vung21(s21, z.m), k = tinhSuCo(S87, f, 1)
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: f.ten }]
    const ten = v.v1 ? "vùng 1 và vùng 2" : "vùng 2"
    if (v.v2) ds.push({ t: 5, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: (d) => `|Z| = ${d.D(z.m)} ∠${z.a}° nằm trong ${ten}, bắt đầu đếm ${fmt(s21.t1, 1)} s / ${fmt(s21.t2, 1)} s` })
    else ds.push({ t: 5, src: "21", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: (d) => `|Z| = ${d.D(z.m)} lớn hơn bán kính vùng 2 (${d.D(s21.z2)})` })
    const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
    let xoa: number | null = null
    if (cat87.length) {
      cat87.forEach(([n, j]) => ds.push({ t: j.t, src: n, ev: "CẮT", cls: "red", det: "Bảo vệ chính cắt sự cố (xem trang 87)" }))
      xoa = Math.min(...cat87.map(([, j]) => j.t))
      const mc = new Set<string>(["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])])
      mc.forEach((b) => ds.push({ t: xoa! + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65), src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 87 cắt)" }))
      xoa += 80
    } else if (f.id === "5") {
      // Sự cố trên đường dây ngăn 271: cắt MC 271 và MC 273, tổ máy tách khỏi lưới 220 kV (người dùng xác nhận 20/12/2026)
      ds.push({ t: T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
      ds.push({ t: T_XOA_DZ + 65, src: TENMC["271"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở" })
      ds.push({ t: T_XOA_DZ + 65, src: TENMC["273"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới 220 kV" })
      xoa = T_XOA_DZ + 65
    }
    if (v.v2) ds.push(xoa != null
      ? { t: xoa + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: `Dòng sự cố đã mất trước ${fmt(s21.t1, 1)} s. 21 là bảo vệ dự phòng nên không cắt` }
      : { t: 40, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "Không bảo vệ chính nào cắt: nếu sự cố còn kéo dài, 21 sẽ cắt khi hết thời gian trễ" })
    else ds.push({ t: (xoa ?? 40) + 5, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: xoa != null ? "Bảo vệ chính đã cắt; 21 không khởi động" : "Không bảo vệ nào tác động" })
    if (cat87.length) m.lampsOn.add("87")
    ds.sort((a, b) => a.t - b.t); ve()
    ds.forEach((e) => henLuc(e.t * 14, () => { m.events.push(e); if (e.ev === "MỞ") m.mo.add(e.src === TENMC.FCB ? "FCB" : e.src.replace("MC ", "")) }))
  }

  /* Chỉ 21 làm việc (bảo vệ chính coi như không có): 21 đếm hết thời gian trễ rồi cắt, thời gian chạy thật */
  const chonSuCoRieng = (f: Fault) => {
    moi(); m.fault = f; const z = Z_SC[f.id]; m.z = z; m.t0 = DH.bayGio()
    const v = vung21(s21, z.m)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", f.ten + " (chỉ xét 21)", 0)
    if (!v.v2) {
      ghi("21", "KHÔNG TÁC ĐỘNG", "grey", (d) => `|Z| = ${d.D(z.m)} lớn hơn bán kính vùng 2 (${d.D(s21.z2)})`, 5)
      ghi("Mô phỏng", "KẾT THÚC", "grey", "21 không thấy sự cố này; cần bảo vệ khác phát hiện", 6); return
    }
    m.dangBom = true
    ghi("21", "KHỞI ĐỘNG", "amber", (d) => `|Z| = ${d.D(z.m)} ∠${z.a}° nằm trong ${v.v1 ? "vùng 1 và vùng 2" : "vùng 2"}, bắt đầu đếm thời gian`, 5)
    dongHo.current = DH.lap(ve, 100)
    if (v.v1) henLuc(s21.t1 * 1000, () => catVung(1))
    hen2.current = henLuc(s21.t2 * 1000, () => catVung(2))
  }

  /* Bơm thử kiểu hợp bộ thí nghiệm: thời gian chạy thật */
  const zBom = (): Z | null => (m.I > 0 ? { m: m.U / m.I / s21.k, a: m.goc } : null)
  const catVung = (n: 1 | 2) => {
    m.cat.add(n)
    ghi("21", "CẮT", "red", `Vùng ${n} hết thời gian trễ ${fmt(n === 1 ? s21.t1 : s21.t2, 1)} s, phát lệnh cắt ` + CAT21[n].map((b) => TENMC[b]).join(" + "), DH.bayGio() - m.t0)
    m.lampsOn.add(n === 1 ? "V1" : "V2"); m.lampsOn.add("ET")
    if (n === 1) m.lampsOn.add("220"); else ["GCB", "FCB", "SD"].forEach((x) => m.lampsOn.add(x))
    CAT21[n].forEach((b) => henLuc(65, () => { m.mo.add(b); ghi(TENMC[b], "MỞ", "green", "Máy cắt đã mở (thời gian minh họa)", DH.bayGio() - m.t0) }))
    if (n === 2) henLuc(100, () => ghi("LCU", "SHUT DOWN", "amber", "Lệnh dừng tổ máy", DH.bayGio() - m.t0))
    const xong = () => { m.dangBom = false; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
    if (!m.fault) {
      // Bơm thử: hợp bộ thí nghiệm tự ngừng bơm khi nhận tín hiệu cắt đầu tiên, nên vùng còn lại trở về
      if (n === 1 && hen2.current) DH.huy(hen2.current)
      henLuc(70, () => {
        ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng, áp", DH.bayGio() - m.t0)
        if (n === 1) ghi("21", "TRỞ VỀ", "green", "Mất dòng, áp trước khi vùng 2 hết thời gian trễ, vùng 2 trở về", DH.bayGio() - m.t0)
        xong()
      })
      return
    }
    if (n === 1 && m.fault?.id === "5") {
      // Sự cố trên đường dây: MC 271, 273 mở thì máy phát không còn cấp vào chỗ sự cố, dòng mất, vùng 2 trở về
      if (hen2.current) DH.huy(hen2.current)
      henLuc(90, () => { ghi("21", "TRỞ VỀ", "green", "MC 271, MC 273 đã mở: máy phát không còn cấp vào sự cố trên đường dây, dòng mất nên vùng 2 trở về", DH.bayGio() - m.t0); xong() })
    } else if (!vung21(s21, m.z!.m).v1 || m.cat.size === 2) henLuc(150, xong)
  }
  const bom = () => {
    const z = zBom(); if (!z) return
    moi(); m.fault = null; m.z = z; m.dangBom = true; m.toan = false; m.t0 = DH.bayGio()
    const v = vung21(s21, z.m)
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", (d) => `I = ${fmt(m.I, 2)} A, U = ${fmt(m.U, 2)} V, góc ${m.goc}° → |Z| = ${d.D(z.m)}`, 0)
    if (!v.v2) { ghi("21", "KHÔNG TÁC ĐỘNG", "grey", (d) => `|Z| lớn hơn bán kính vùng 2 (${d.D(s21.z2)})`, 5); return }
    ghi("21", "KHỞI ĐỘNG", "amber", v.v1 ? "Trong vùng 1 và vùng 2, bắt đầu đếm thời gian" : "Trong vùng 2, bắt đầu đếm thời gian", 5)
    dongHo.current = DH.lap(ve, 100)
    if (v.v1) henLuc(s21.t1 * 1000, () => catVung(1))
    hen2.current = henLuc(s21.t2 * 1000, () => catVung(2))
  }
  const thoi = () => {
    const chuaCat = m.dangBom && m.cat.size < 2 && m.events.some((e) => e.ev === "KHỞI ĐỘNG")
    dungPhat(); m.dangBom = false
    if (m.fault) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định sự cố đã được loại trừ", DH.bayGio() - m.t0)
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng, áp", DH.bayGio() - m.t0)
    if (chuaCat) ghi("21", "TRỞ VỀ", "green", "Mất dòng, áp trước khi hết thời gian trễ, rơ le trở về", DH.bayGio() - m.t0)
  }
  const nhap = (k: "I" | "U" | "goc", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m[k] = k === "goc" ? Math.max(-180, Math.min(180, Math.round(x))) : Math.max(0, Math.round(x * 100) / 100); m.fault = null; m.z = null }
    ve()
  }
  const diemBB = (vung: 1 | 2, goc: number) => { if (m.dangBom) return; m.I = 1; m.U = Math.round((vung === 1 ? s21.z1 : s21.z2) * s21.k * 100) / 100; m.goc = goc; m.fault = null; m.z = null; ve() }
  const lamLai = () => { moi(); m.fault = null; m.z = null; m.toan = true; ve() }

  const xemTruoc = !m.dangBom && !m.fault && !m.z
  const z = m.z ?? (m.fault ? null : zBom())
  const v = z ? vung21(s21, z.m) : null
  const dem = m.dangBom ? (DH.bayGio() - m.t0) / 1000 : null
  const coDen = m.lampsOn.size > 0
  const dong = m.fault ? { tt: { v: m.fault.n[0], len: true }, bom: false } : m.dangBom ? { tt: { v: m.I * 10000 / ts.ben15.inPrim, len: true }, bom: true } : null

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-wrap items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "21" ? "default" : "outline"} className="h-7 rounded-full px-2 text-[13px]" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
            {BV.some((b) => !b.co) && <span className="text-[12px] text-muted-foreground">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="text-[12.5px] text-muted-foreground">Đơn vị:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "Ω sơ cấp"], ["th", "Ω thứ cấp"]] as const).map(([k, t]) => (
                <button key={k} type="button" onClick={() => { m.dv = k; ve() }}
                  className={cn("rounded-full px-2.5 text-[12.5px] leading-none transition-colors", m.dv === k ? "bg-card font-semibold text-blue-800 shadow-sm ring-1 ring-blue-200" : "text-muted-foreground hover:text-foreground")}>{t}</button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={m.fault?.id ?? null} onSuCo={chonSuCo} bv21 />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="21" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => {
                const vv = vung21(s21, Z_SC[f.id].m)
                return (
                  <button key={f.id} type="button" onClick={() => chonSuCo(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.fault?.id === f.id && "o-chon border-red-600 bg-red-50")}>
                    <span className="flex size-6 shrink-0 items-center justify-center so-sc rounded-full border-2 border-red-600 text-[12px] font-bold text-red-600">{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{dv.D(Z_SC[f.id].m)}</span>
                    {vv.v2 ? <span className="nhan-kq rounded bg-amber-100 px-1.5 py-0.5 text-[12px] font-semibold text-amber-900">21 khởi động</span>
                      : <span className="text-[12px] text-muted-foreground">ngoài vùng</span>}
                  </button>
                )
              })}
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
                {z && v ? <NhanVung21 v={v} /> : null}
                {z && <span className="tabular-nums">|Z| <span className="font-mono">{dv.D(z.m)}</span> · góc <span className="font-mono">{fmt(z.a, 0)}°</span> · R <span className="font-mono">{dv.so(z.m * Math.cos(rad(z.a)))}</span> · X <span className="font-mono">{dv.so(z.m * Math.sin(rad(z.a)))}</span></span>}
                <div className="ml-auto inline-flex overflow-hidden rounded-md border text-[12px]">
                  {([[true, "Toàn cảnh"], [false, "Phóng to"]] as const).map(([v, t]) => (
                    <button key={t} type="button" onClick={() => { m.toan = v; ve() }} title={v ? "Thấy cả điểm làm việc bình thường ở xa" : "Phóng to quanh hai vùng của 21"}
                      className={cn("whitespace-nowrap px-2.5 py-0.5 not-first:border-l", m.toan === v ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                  ))}
                </div>
              </div>
              <MatPhangRX s={s21} z={z} mo={xemTruoc} dv={dv} onKeo={(p) => { if (m.dangBom) return; m.fault = null; m.z = p; ve() }}
                toan={m.toan} tai={m.fault ? "nhay" : !m.z && !m.dangBom ? "dung" : null} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="text-[16px] font-semibold">Bơm thử (hợp bộ thí nghiệm, phía thứ cấp)</h3>
                <div className="flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="text-muted-foreground">Điểm biên bản (bơm 1 A):</span>
                  {DIEM_BB.map((d) => (
                    <button key={d.vung + "" + d.goc} type="button" disabled={m.dangBom} onClick={() => diemBB(d.vung, d.goc)} title={`Số đo thật: ${d.doU} · ${d.doT}`}
                      className="rounded-full border px-2.5 py-1 hover:bg-muted disabled:opacity-50">Vùng {d.vung} · {d.goc > 0 ? "+" : ""}{d.goc}°</button>
                  ))}
                </div>
                <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-2 text-[14px]">
                  {([["I", "Dòng", "A"], ["U", "Áp", "V"], ["goc", "Góc U so với I", "°"]] as const).map(([k, t, dvi]) => (
                    <label key={k} className="min-w-0 space-y-1">
                      <span className="block text-[13px] text-muted-foreground">{t}</span>
                      <InputGroup className="h-9 w-full">
                        <InputGroupInput key={k + m[k]} inputMode="decimal" disabled={m.dangBom} defaultValue={k === "goc" ? String(m[k]) : fmt(m[k], 2)} className="text-right font-mono tabular-nums"
                          onBlur={(e) => nhap(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhap(k, (e.target as HTMLInputElement).value) }} />
                        <InputGroupAddon align="inline-end" className="text-[12px]">{dvi}</InputGroupAddon>
                      </InputGroup>
                    </label>
                  ))}
                  <div className="flex gap-2">
                    {m.dangBom && m.fault && <Button size="sm" variant="outline" onClick={thoi}>Xóa sự cố</Button>}
                    <NutBom className="h-9" dang={m.dangBom && !m.fault} disabled={m.dangBom || m.I <= 0} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                {(() => {
                  const bb = DIEM_BB.find((d) => m.I === 1 && d.goc === m.goc && Math.abs(m.U - (d.vung === 1 ? s21.z1 : s21.z2) * s21.k) < 0.01)
                  return bb ? <p className="text-[12px] text-muted-foreground">Biên bản thí nghiệm đo được ở điểm này: tác động ở <span className="font-mono">{bb.doU}</span>, thời gian <span className="font-mono">{bb.doT}</span>.</p> : null
                })()}
                {dem != null && v?.v2 && (
                  <div className="space-y-1.5">
                    {([[1, s21.t1, v.v1], [2, s21.t2, true]] as const).filter(([, , co]) => co).map(([n, t]) => (
                      <div key={n} className="flex items-center gap-3 text-[13px]">
                        <span className="w-16 shrink-0">Vùng {n}</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                          <div className={cn("h-full rounded-full", m.cat.has(n) ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (dem / t) * 100)}%` }} />
                        </div>
                        <span className="w-28 shrink-0 text-right font-mono tabular-nums">{m.cat.has(n) ? "ĐÃ CẮT" : `${fmt(Math.min(dem, t), 1)} / ${fmt(t, 1)} s`}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
              {m.fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{m.fault.id}. {m.fault.ten}.</b> Bảo vệ 21 lấy dòng ở CT trung tính, áp ở TU901, tính tổng trở Z = U ÷ I. Sự cố này cho {dv.D(m.z!.m)}, {!vung21(s21, m.z!.m).v2 ? "nằm ngoài vùng nên 21 không khởi động."
                : tatCa ? "nằm trong vùng nên 21 khởi động; nhưng bảo vệ chính cắt nhanh hơn nhiều so với thời gian trễ 2 s, nên 21 trở về."
                : m.fault.id === "5" ? "nằm trong vùng 1 và vùng 2. Chỉ xét 21 (coi như bảo vệ đường dây không làm việc): sau 2,0 s vùng 1 cắt MC 271, MC 273, máy phát tách khỏi chỗ sự cố nên vùng 2 trở về, tổ máy vẫn chạy."
                : "nằm trong vùng. Chỉ xét 21 (coi như bảo vệ chính không làm việc): 21 đếm hết thời gian trễ rồi cắt, vùng 1 cắt phía 220 kV, vùng 2 cắt MC 901, FCB và dừng máy."}</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LAMPS21.map((L) => {
                  const on = m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; ghi("Người học", "XÁC NHẬN", "grey", "Đèn chuyển sáng cố định") }}>Xác nhận</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.dangBom} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu") }}>Giải trừ đèn</Button>
                <Button size="sm" disabled={!m.mo.size || coDen || m.dangBom} onClick={() => {
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.cat = new Set()
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Vùng</TableHead><TableHead>Bán kính (sơ cấp / thứ cấp)</TableHead><TableHead>Góc</TableHead><TableHead>Dạng</TableHead><TableHead>Trễ</TableHead><TableHead>Cắt</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Vùng 1</TableCell><TableCell className="font-mono">{fmt(s21.z1, 3)} Ω / {fmt(s21.z1 * s21.k, 2)} Ω</TableCell><TableCell className="font-mono">{s21.g1}°</TableCell><TableCell>Vòng tròn tâm ở gốc</TableCell><TableCell className="font-mono">{fmt(s21.t1, 1)} s</TableCell><TableCell className="whitespace-normal">MC 271 + MC 273</TableCell></TableRow>
                  <TableRow><TableCell>Vùng 2</TableCell><TableCell className="font-mono">{fmt(s21.z2, 3)} Ω / {fmt(s21.z2 * s21.k, 2)} Ω</TableCell><TableCell className="font-mono">{s21.g2}°</TableCell><TableCell>Vòng tròn tâm ở gốc</TableCell><TableCell className="font-mono">{fmt(s21.t2, 1)} s</TableCell><TableCell className="whitespace-normal">MC 901 + MC FCB + Shut down</TableCell></TableRow>
                  <TableRow><TableCell>Phiếu chỉnh định (để so)</TableCell><TableCell colSpan={5} className="whitespace-normal">Pha – đất: thuận 0,2 Ω, ngược 0,2 Ω, 80°, 2 s, cắt phía 220 kV · Pha – pha: thuận 0,005 Ω, ngược 0,2 Ω, 85°, 2 s</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Dòng lấy ở CT trung tính 10000/1, áp lấy ở TU901 15750/110 (phía máy phát của MC 901, nên vẫn đo được khi MC 901 mở).
                Ω thứ cấp = Ω sơ cấp × {fmt(s21.k, 2)}. Góc đặc tính ({s21.g1}°, {s21.g2}°) là góc nghiêng của đường kính vòng tròn (nét đứt tím, xanh dương trên đồ thị): góc làm vùng vươn xa theo hướng sự cố (80–85°, như đường MBA T1) và ngắn lại theo hướng tải (khoảng 30°). Vì tầm với thuận bằng tầm với ngược nên ở H1 vòng tròn có tâm ở gốc, góc không làm đổi hình vùng; đó là lý do biên bản thử ở 0°, +90°, −90° đều ra cùng một trị số. Vùng 2 theo biên bản thí nghiệm (0,26 Ω, 2,5 s), phiếu chỉnh định cần cập nhật.
                Tổng trở MBA T1 {fmt(s21.zT1, 3)} Ω (uk 13 %), máy phát {fmt(s21.zMF, 3)} Ω (Xd" 0,1799). Tổng trở ở 5 điểm sự cố là số ước lượng để thấy nguyên lý.
                Nguồn: {s21.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
