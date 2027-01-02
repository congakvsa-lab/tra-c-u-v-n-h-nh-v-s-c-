// Mô phỏng nguyên lý → Rơ le bảo vệ → 46 · Dòng thứ tự nghịch (GĐ20). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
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
import { LAMPS46, baoDong46, donVi46, giay, i2NganMach, tCat46, tinh46, type DV46, type DonVi46, type TriSo46 } from "./roLe46"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi46) => string) }
type M = {
  dv: DV46; sc: string | null; i2: number | null; I: number; kieu: "3p" | "1p"; pct10: number
  dangChay: boolean; t0: number; cat: number | null; bao: boolean; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  vao: number | null; toc: number
  cham: number // ①–⑤ phát chậm 14 lần để kịp nhìn; bơm thử và ⑩ là 1
  dungTai: number | null // ms: 46 trở về (bảo vệ khác cắt trước), chấm thời gian dừng ở đây
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const SU_CO_10 = "Hở một pha phía 220 kV (một cực máy cắt không đóng hoặc đứt dây)"

/* ---------- Đặc tính thời gian – dòng nghịch (hai trục chia theo bậc 10) ---------- */
function DoThi46({ s, i2, troi, xem, dv, onKeo }: {
  s: TriSo46; i2: number | null; troi: number | null; xem: boolean; dv: DonVi46; onKeo: (i2: number) => void
}) {
  const c = tinh46(s)
  const W = 640, H = 380, L = 58, R = 14, T = 14, B = 34
  const [x0, x1, y0, y1] = [4, 400, 0.01, 10000] // % IB và giây
  const px = (pct: number) => L + ((Math.log10(pct) - Math.log10(x0)) / (Math.log10(x1) - Math.log10(x0))) * (W - L - R)
  const py = (t: number) => T + ((Math.log10(y1) - Math.log10(Math.min(y1, Math.max(y0, t)))) / (Math.log10(y1) - Math.log10(y0))) * (H - T - B)
  const pct = (a: number) => (a / c.ibtc) * 100
  const aOf = (p: number) => (p / 100) * c.ibtc
  const keo = useRef(false)
  const toI = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - b.left) / b.width) * W
    const lg = Math.log10(x0) + ((x - L) / (W - L - R)) * (Math.log10(x1) - Math.log10(x0))
    onKeo(Math.round(aOf(Math.min(x1, Math.max(x0, 10 ** lg))) * 1000) / 1000)
  }
  // đường cong cắt cấp 2
  const pts: string[] = []
  const pA = pct(c.tA)
  for (let k = 0; k <= 160; k++) {
    const p = pA * Math.pow(x1 / pA, (k / 160) ** 1.6) * (1 + 1e-4)
    const t = tCat46(s, aOf(p))
    if (t != null) pts.push(`${pts.length ? "L" : "M"}${px(p).toFixed(1)} ${py(t).toFixed(1)}`)
  }
  const cong = pts.join(" ")
  const vung = cong + ` L${px(x1)} ${T} L${px(pA)} ${T} Z`
  const xT = [5, 10, 20, 50, 100, 200, 400], yT = [0.01, 0.1, 1, 10, 100, 1000, 10000]
  const tc = i2 != null ? tCat46(s, i2) : null, bd = i2 != null && baoDong46(s, i2)
  const xi = i2 != null ? px(Math.min(x1, Math.max(x0, pct(i2)))) : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Đặc tính thời gian theo dòng thứ tự nghịch của bảo vệ 46"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toI(e) }}
      onPointerMove={(e) => { if (keo.current) toI(e) }} onPointerUp={() => { keo.current = false }}>
      <path d={vung} fill="var(--bd-vung-cat)" />
      {xT.map((p) => <g key={"x" + p}>
        <line x1={px(p)} y1={T} x2={px(p)} y2={H - B} stroke="var(--bd-luoi)" />
        <text x={px(p)} y={H - B + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{dv.so(aOf(p))}</text>
        <text x={px(p)} y={H - B + 27} textAnchor="middle" fontSize={10} fill="var(--bd-chu-truc)" opacity={0.7}>{p} %</text>
      </g>)}
      {yT.map((t) => <g key={"y" + t}>
        <line x1={L} y1={py(t)} x2={W - R} y2={py(t)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(t) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{fmt(t, t < 0.1 ? 2 : t < 1 ? 1 : 0)} s</text>
      </g>)}
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--kt-94a3b8)" />
      <line x1={L} y1={T} x2={L} y2={H - B} stroke="var(--kt-94a3b8)" />
      <text x={W - R - 4} y={H - B - 6} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">Dòng nghịch I2 ({dv.ten})</text>
      <text x={L + 6} y={T + 12} fontSize={12} fill="var(--bd-chu-truc)">Thời gian</text>

      {/* Ngưỡng cấp 2 (tiệm cận) và đường cong cắt */}
      <line x1={px(pA)} y1={T} x2={px(pA)} y2={H - B} stroke="var(--bd-duong)" strokeDasharray="4 4" opacity={0.6} />
      <path d={cong} fill="none" stroke="var(--bd-duong)" strokeWidth={3.2} />
      <text x={px(24)} y={T + 18} fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Cấp 2 cắt: từ {dv.A(c.tA)} ({fmt(s.tPct, 0)} % IB)</text>
      <text x={px(24)} y={T + 34} fontSize={11} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">t = {fmt(s.A, 0)} / ((I2 / {fmt(c.tA, 3)})² − 1)</text>
      <text x={px(90)} y={py(150)} fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Vùng cắt</text>
      {/* Cấp 1 báo động: độc lập thời gian */}
      <line x1={px(pct(c.aA))} y1={py(s.aT)} x2={W - R} y2={py(s.aT)} stroke="var(--bd-nguong)" strokeWidth={2.5} />
      <line x1={px(pct(c.aA))} y1={py(s.aT)} x2={px(pct(c.aA))} y2={T} stroke="var(--bd-nguong)" strokeWidth={1.5} strokeDasharray="3 3" />
      <text x={W - R - 4} y={py(s.aT) + 15} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-nguong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Cấp 1 báo động: từ {dv.A(c.aA)} ({fmt(s.aT, 0)} s)</text>

      {/* Điểm làm việc: đường đứng tại I2, chấm thời gian đã trôi đi lên dần */}
      {xi != null && (
        <g opacity={xem ? 0.55 : 1}>
          <line x1={xi} y1={T} x2={xi} y2={H - B} stroke="var(--bd-chu-truc)" strokeWidth={1.5} strokeDasharray="5 4" />
          {bd && <circle cx={xi} cy={py(s.aT)} r={5} fill="var(--bd-vien-chu)" stroke="var(--bd-nguong)" strokeWidth={2} />}
          {tc != null && <>
            <circle cx={xi} cy={py(tc)} r={6} fill="var(--bd-vien-chu)" stroke="var(--bd-chu-cat)" strokeWidth={2.5} />
            <text x={xi + 9} y={py(tc) - 8} fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">cắt sau {giay(tc)}</text>
          </>}
          {tc == null && <text x={xi + 8} y={H - B - 22} fontSize={12} fill="var(--bd-chu-ham)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">dưới ngưỡng, không cắt</text>}
          {troi != null && <circle cx={xi} cy={py(Math.max(y0, troi))} r={8} fill="var(--bd-diem)" stroke="var(--bd-diem-vien)" strokeWidth={2} />}
          {troi == null && <circle cx={xi} cy={H - B} r={7} fill="var(--bd-diem)" fillOpacity={xem ? 0.5 : 1} stroke="var(--bd-diem-vien)" strokeWidth={2} strokeDasharray={xem ? "3 2" : undefined} />}
        </g>
      )}
    </svg>
  )
}

/* ---------- Trang 46 ---------- */
export function Trang46({ ts, s21, s46, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s46: TriSo46; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ dòng thứ tự nghịch")
  const c = tinh46(s46)
  const ref = useRef<M>({
    dv: "th", sc: null, i2: null, I: 0.095, kieu: "3p", pct10: 15, dangChay: false, t0: 0, cat: null, bao: false,
    events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", vao: null, toc: 1, cham: 1, dungTai: null,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => { dungPhat(); DH.datTocDo(1) }, [])
  const dv = donVi46(m.dv, s46)
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = null; m.bao = false; m.dangChay = false; m.vao = null; m.cham = 1; m.dungTai = null }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0
  const doiToc = (x: number) => { m.toc = x; DH.datTocDo(x); ve() }

  /* 46 cắt: MC 901 và FCB; không dừng máy, tổ máy về không tải không kích từ (người dùng xác nhận 25/12/2026) */
  const cat46 = (laBom: boolean) => {
    m.cat = bayGio()
    ghi("46", "CẮT", "red", (d) => `Cấp 2 hết thời gian ${giay(tCat46(s46, m.i2 ?? 0) ?? 0)} với I2 = ${d.A(m.i2 ?? 0)}: phát lệnh cắt MC 901 và MC FCB`, m.cat)
    ;["A", "B", "GCB", "FCB", "COI"].forEach((k) => m.lampsOn.add(k))
    if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null }
    henLuc(60, () => { m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở; tổ máy tách khỏi lưới", bayGio()) })
    henLuc(80, () => {
      m.mo.add("FCB"); ghi(TENMC.FCB, "MỞ", "green", "Máy cắt kích từ đã mở; tổ máy về không tải, không kích từ (không dừng máy)", bayGio())
      if (laBom) henLuc(5, () => ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng", bayGio()))
      else henLuc(10, () => ghi("Mô phỏng", "KẾT THÚC", "grey", "Tổ máy đã tách khỏi lưới, dòng nghịch hết", bayGio()))
      m.dangChay = false
    })
  }
  /* Chạy theo thời gian mô phỏng với một dòng nghịch không đổi (bơm thử hoặc tình huống ⑩) */
  const batDau = (i2: number, laBom: boolean) => {
    const tc = tCat46(s46, i2), bd = baoDong46(s46, i2)
    m.dangChay = true
    if (tc == null && !bd) {
      ghi("46", "KHÔNG TÁC ĐỘNG", "grey", (d) => `I2 = ${d.A(i2)} nhỏ hơn ngưỡng cắt ${d.A(c.tA)} và ngưỡng báo động ${d.A(c.aA)}`, 5)
      // bơm thử: hợp bộ vẫn bơm đến khi người học bấm dừng; tình huống: kết thúc sau 3 s
      if (!laBom) henLuc(3000, () => { ghi("Mô phỏng", "KẾT THÚC", "grey", "Mất cân bằng nhỏ, 46 không tác động; người vận hành theo dõi và xử lý theo quy trình", bayGio()); m.dangChay = false })
      return
    }
    m.vao = 5
    ghi("46", "KHỞI ĐỘNG", "amber", (d) => `I2 = ${d.A(i2)} (${d.pct(i2)})` + (tc != null ? ` ≥ ngưỡng cắt ${d.A(c.tA)}: cấp 2 bắt đầu tích lũy, cắt sau ${giay(tc)}` : "")
      + (bd ? `; ≥ ${d.A(c.aA)}: cấp 1 báo động sau ${fmt(s46.aT, 0)} s` : `; dưới ngưỡng báo động ${d.A(c.aA)} nên không báo động`), 5)
    if (bd) henLuc(s46.aT * 1000, () => {
      if (m.cat != null) return
      m.bao = true; m.lampsOn.add("AL"); m.lampsOn.add("COI")
      ghi("46", "BÁO ALARM", "amber", `Cấp 1 đủ ${fmt(s46.aT, 0)} s: tín hiệu 46 ALARM, báo còi; chưa cắt`, bayGio())
    })
    if (tc != null) henLuc(tc * 1000, () => cat46(laBom))
    dongHo.current = DH.lap(ve, 100)
  }

  const ghiTatCa = () => {
    if (!tatCa) return
    ghi("87G, 87T, 87GT", "KHÔNG TÁC ĐỘNG", "grey", "Hở mạch, không phải ngắn mạch: dòng vào bằng dòng ra ở mọi pha, không có dòng so lệch", 1)
    ghi("21, 40, 78, 32", "KHÔNG TÁC ĐỘNG", "grey", "Tổng trở vẫn lớn, kích từ bình thường, không trượt cực, vẫn phát công suất", 2)
  }
  /* Tình huống ⑩: hở một pha phía 220 kV, dòng nghịch giữ không đổi theo thanh kéo (giả định) */
  const chon10 = () => {
    moi(); m.sc = "10"; m.i2 = (m.pct10 / 100) * c.ibtc; m.t0 = DH.bayGio()
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", (d) => `${SU_CO_10}; dòng nghịch ${d.A(m.i2!)} (${fmt(m.pct10, 1)} % IB)` + (tatCa ? "" : " (chỉ xét 46)"), 0)
    ghiTatCa()
    batDau(m.i2, false)
  }

  /* Ngắn mạch ①–⑤ (giả định ngắn mạch hai pha): 46 thấy dòng nghịch lớn; chế độ Tất cả bảo vệ thì 87, bảo vệ đường dây cắt trước */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id
    const i2 = i2NganMach(s46, f.n[0]); m.i2 = i2
    const tcMs = Math.round((tCat46(s46, i2) ?? 99) * 1000)
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: f.ten + " – giả định ngắn mạch hai pha" + (tatCa ? "" : " (chỉ xét 46)") }]
    ds.push({ t: 5, src: "46", ev: "KHỞI ĐỘNG", cls: "amber", det: (d) => `I2 = ${d.A(i2)} (${d.pct(i2)}): cấp 2 cắt sau ${giay(tCat46(s46, i2) ?? 0)}` })
    // tXoa: lúc sự cố được tách (MC 901, hoặc MC 271 và 273 ở ⑤, đã mở) – tính như trang 21
    let tXoa: number | null = null, tKet = 0, xong = false
    const mc = new Set<string>()
    if (tatCa) {
      const z = Z_SC[f.id], k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
      const cat87 = ([["87G", k.g], ["87T", k.tr], ["87GT", k.gt]] as const).filter(([, j]) => j.trip)
      let t87 = 0
      if (v.v2) ds.push({ t: 6, src: "21", ev: "KHỞI ĐỘNG", cls: "amber", det: "Trong vùng 21 (xem trang 21)" })
      if (cat87.length) {
        cat87.forEach(([n, j]) => ds.push({ t: j.t, src: n, ev: "CẮT", cls: "red", det: "Bảo vệ chính cắt sự cố (xem trang 87)" }))
        t87 = Math.min(...cat87.map(([, j]) => j.t))
        ;["901", "FCB", ...(k.tr.trip || k.gt.trip ? ["271", "273", "QFB1"] : [])].forEach((b) => mc.add(b))
        mc.forEach((b) => ds.push({ t: t87 + (b === "FCB" ? 80 : b === "901" ? 60 : b === "QFB1" ? 75 : 65), src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (do 87 cắt)" }))
        tXoa = t87 + 60; tKet = t87 + 80
      } else if (f.id === "5") {
        ds.push({ t: T_XOA_DZ, src: "BV đường dây", ev: "CẮT", cls: "red", det: "Cắt sự cố trên đường dây ngăn 271: lệnh cắt MC 271 và MC 273 (thời gian minh họa)" })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["271"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở" })
        ds.push({ t: T_XOA_DZ + 65, src: TENMC["273"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở; tổ máy tách khỏi lưới 220 kV" })
        tXoa = T_XOA_DZ + 65; tKet = tXoa
      }
      if (tXoa != null) {
        xong = true
        if (tXoa <= tcMs) {
          ds.push({ t: tXoa + 5, src: "46", ev: "TRỞ VỀ", cls: "green", det: `Sự cố đã được tách lúc ${tXoa} ms, trước khi hết thời gian của 46 (${tcMs} ms)` })
          ds.push({ t: Math.max(tKet, tXoa) + 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "46 là bảo vệ dự phòng, chỉ cắt khi dòng nghịch kéo dài" })
        } else {
          // đường cong không có thời gian nhỏ nhất: dòng nghịch rất lớn thì 46 hết giờ trước khi máy cắt kịp mở
          ds.push({ t: tcMs, src: "46", ev: "CẮT", cls: "red", det: `Cũng hết thời gian (${tcMs} ms) trước khi máy cắt kịp mở lúc ${tXoa} ms: 46 cùng phát lệnh cắt MC 901 và MC FCB; máy cắt đang mở do 87 cắt từ ${t87} ms` })
          ds.push({ t: tKet + 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "87 cắt sự cố; 46 cũng kịp phát lệnh cắt vì dòng nghịch rất lớn và đường cong không có thời gian nhỏ nhất" })
        }
        if (v.v2) ds.push({ t: tXoa + 5, src: "21", ev: "TRỞ VỀ", cls: "green", det: "Sự cố đã được cắt trước khi hết thời gian trễ của 21" })
      } else if (v.v2) ds.push({ t: tcMs + 65, src: "21", ev: "TRỞ VỀ", cls: "green", det: "46 đã cắt trước khi hết thời gian trễ của 21" })
    }
    if (!xong) {
      ds.push({ t: tcMs, src: "46", ev: "CẮT", cls: "red", det: "Cấp 2 hết thời gian: phát lệnh cắt MC 901 và MC FCB" })
      ds.push({ t: tcMs + 60, src: TENMC["901"], ev: "MỞ", cls: "green", det: "Máy cắt đã mở" })
      ds.push({ t: tcMs + 80, src: TENMC.FCB, ev: "MỞ", cls: "green", det: "Máy cắt kích từ đã mở; tổ máy về không tải, không kích từ" })
      ds.push({ t: tcMs + 90, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: tatCa ? "Không có bảo vệ nào cắt nhanh hơn, 46 cắt" : "46 cắt sự cố (chỉ xét 46)" })
    }
    ds.sort((a, b) => a.t - b.t)
    // chấm thời gian trên đồ thị đi lên theo thời gian mô phỏng (phát chậm 14 lần), dừng khi 46 cắt hoặc trở về
    m.t0 = DH.bayGio(); m.cham = 14; m.vao = 0; m.dangChay = true
    dongHo.current = DH.lap(ve, 50); ve()
    ds.forEach((e) => henLuc(e.t * 14, () => {
      m.events.push(e)
      if (e.ev === "MỞ") m.mo.add(e.src === TENMC.FCB ? "FCB" : e.src.replace("MC ", ""))
      if (e.src === "46" && e.ev === "CẮT") { m.cat = e.t; ["A", "B", "GCB", "FCB", "COI"].forEach((k) => m.lampsOn.add(k)) }
      if (e.src === "46" && e.ev === "TRỞ VỀ") m.dungTai = e.t
      if (e.ev === "KẾT THÚC") { m.dangChay = false; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
    }))
  }

  /* Bơm thử: 3 pha thứ tự nghịch (rơ le thấy I2 = I) hoặc 1 pha (I2 = I / 3), thời gian chạy thật */
  const i2Bom = () => (m.kieu === "3p" ? m.I : m.I / 3)
  const bom = () => {
    moi(); m.sc = null; m.i2 = i2Bom(); m.t0 = DH.bayGio()
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", (d) => m.kieu === "3p" ? `Bơm 3 pha thứ tự nghịch I = ${fmt(m.I, 3)} A → I2 = ${d.A(m.i2!)}` : `Bơm 1 pha I = ${fmt(m.I, 3)} A → I2 = I / 3 = ${d.A(m.i2!)}`, 0)
    batDau(m.i2, true)
  }
  const thoi = () => {
    const chuaCat = m.dangChay && m.cat == null && m.vao != null
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định đã đóng lại đủ ba pha, dòng nghịch hết", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng", bayGio())
    if (chuaCat) ghi("46", "TRỞ VỀ", "green", "Dòng nghịch hết trước khi đủ thời gian", bayGio())
    m.vao = null
  }
  const nhapI = (t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m.I = Math.max(0, Math.round(x * 1000) / 1000); m.sc = null; m.i2 = null }
    ve()
  }
  const DIEM = [
    { ten: "Cấp 1 · 3 pha", I: 0.095, k: "3p" as const, g: "Biên bản: tác động 0,098 A, 3,02 s. Cùng dòng này cấp 2 cắt sau 57,67 s (biên bản đo 63 s)" },
    { ten: "Cấp 1 · 1 pha", I: 0.285, k: "1p" as const, g: "Bơm một pha 0,285 A → I2 = 0,095 A. Biên bản 0,287–0,29 A, 3,01–3,03 s" },
    { ten: "Cấp 2", I: 0.294, k: "3p" as const, g: "Biên bản: tính 2,65 s, đo 2,707 s. Cắt trước khi kịp báo động 3 s" },
    { ten: "Dưới báo động", I: 0.08, k: "3p" as const, g: "Dưới 0,095 A nên không báo động; cấp 2 vẫn cắt sau khoảng 210 s" },
    { ten: "Dưới ngưỡng", I: 0.07, k: "3p" as const, g: "Nhỏ hơn 0,073 A: không tác động" },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.I = d.I; m.kieu = d.k; m.sc = null; m.i2 = null; ve() }
  const lamLai = () => { moi(); m.sc = null; m.i2 = null; ve() }

  const xemTruoc = !m.dangChay && !m.sc && m.i2 == null
  const i2 = m.i2 ?? (m.sc ? null : i2Bom())
  const tc = i2 != null ? tCat46(s46, i2) : null
  const bd = i2 != null && baoDong46(s46, i2)
  const daChay = m.vao != null ? (m.cat ?? m.dungTai ?? bayGio() / m.cham) / 1000 : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const i10 = (m.pct10 / 100) * c.ibtc, t10 = tCat46(s46, i10), b10 = baoDong46(s46, i10)

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "46" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "A sơ cấp"], ["th", "A thứ cấp"]] as const).map(([k, t]) => (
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
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={m.sc === "10" ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="46"
              diem10={{ on: m.sc === "10", bam: chon10 }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="46" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => {
                const t = tCat46(s46, i2NganMach(s46, f.n[0]))
                return (
                  <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                    <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                    <span className="text-[12px] text-muted-foreground">{t != null ? `46 cắt sau ${giay(t)}` : "46 không cắt"}</span>
                  </button>
                )
              })}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", m.sc === "10" && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={chon10} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold", t10 != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>10</span>
                  <span className="min-w-0 flex-1">Hở một pha phía 220 kV</span>
                  {t10 != null
                    ? <span className="nhan-kq rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">{b10 ? "báo động 3 s, " : ""}cắt sau {giay(t10)}</span>
                    : <span className="nhan-kq rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">46 không tác động</span>}
                </button>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-36 shrink-0 text-muted-foreground">Dòng nghịch I2</span>
                  <Slider min={5} max={40} step={0.5} value={[m.pct10]} disabled={m.dangChay} onValueChange={(x) => { m.pct10 = x[0]; if (m.sc === "10") lamLai(); ve() }} className="flex-1" />
                  <span className="w-20 text-right font-mono tabular-nums">{fmt(m.pct10, 1)} % IB</span>
                </div>
                {m.sc === "10" && m.dangChay && <Button size="sm" variant="outline" onClick={thoi}>Xóa sự cố (đóng lại đủ ba pha)</Button>}
                <p className="text-[12px] text-muted-foreground">Từ {fmt(s46.tPct, 0)} % IB: cấp 2 cắt (càng lớn càng nhanh). Từ {fmt(s46.aPct, 0)} % IB: báo động sau {fmt(s46.aT, 0)} s. Thời gian dài thì bấm tua nhanh ×10.</p>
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
                {i2 != null && <Badge className={cn("text-[13px]", tc != null ? "bg-red-600 text-white" : bd ? "bg-amber-400 text-amber-950" : "bg-green-100 text-green-800")}>
                  {tc != null ? `Cắt sau ${giay(tc)}` : bd ? "Chỉ báo động" : "Dưới ngưỡng"}</Badge>}
                {i2 != null && <span className="tabular-nums">I2 <span className="font-mono">{dv.A(i2)}</span> · <span className="font-mono">{dv.pct(i2)}</span></span>}
                <div className="ml-auto flex items-center gap-2">
                  <span className="text-[13px] text-muted-foreground">Tốc độ</span>
                  <div className="inline-flex overflow-hidden rounded-lg border">
                    {([[1, "Thời gian thật"], [10, "Tua nhanh ×10"]] as const).map(([k, t]) => (
                      <button key={k} type="button" onClick={() => doiToc(k)}
                        className={cn("whitespace-nowrap px-3 py-1 text-[13px] not-first:border-l", m.toc === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                    ))}
                  </div>
                </div>
              </div>
              <DoThi46 s={s46} i2={i2} troi={daChay} xem={xemTruoc} dv={dv}
                onKeo={(a) => { if (m.dangChay) return; m.sc = null; m.i2 = null; m.kieu = "3p"; m.I = a; ve() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, phía thứ cấp)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm biên bản:</span>
                  {DIEM.map((d) => (
                    <button key={d.ten} type="button" disabled={m.dangChay} onClick={() => chonDiem(d)} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten} · {fmt(d.I, 3)} A</button>
                  ))}
                </div>
                <div className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 text-[14px]">
                  <div className="space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Kiểu bơm</span>
                    <div className="inline-flex h-9 overflow-hidden rounded-lg border">
                      {([["3p", "3 pha nghịch"], ["1p", "1 pha"]] as const).map(([k, t]) => (
                        <button key={k} type="button" disabled={m.dangChay} onClick={() => { m.kieu = k; m.sc = null; m.i2 = null; ve() }}
                          className={cn("whitespace-nowrap px-3 text-[13px] not-first:border-l disabled:opacity-60", m.kieu === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                      ))}
                    </div>
                  </div>
                  <label className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Dòng bơm</span>
                    <InputGroup className="h-9 w-full">
                      <InputGroupInput key={"I" + m.I} inputMode="decimal" disabled={m.dangChay} defaultValue={fmt(m.I, 3)} className="text-right font-mono tabular-nums"
                        onBlur={(e) => nhapI(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhapI((e.target as HTMLInputElement).value) }} />
                      <InputGroupAddon align="inline-end" className="text-[12px]">A</InputGroupAddon>
                    </InputGroup>
                  </label>
                  <div className="min-w-0 space-y-1">
                    <span className="block text-[13px] text-muted-foreground">Rơ le thấy I2</span>
                    <div className="flex h-9 items-center justify-end rounded-md border bg-muted/40 px-3 font-mono tabular-nums">{fmt(i2Bom(), 3)} A</div>
                  </div>
                  <div className="flex gap-2">
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay || m.I <= 0} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">Ngưỡng báo động {fmt(c.aA, 3)} A ({fmt(s46.aPct, 0)} % IB) · ngưỡng cắt {fmt(c.tA, 3)} A ({fmt(s46.tPct, 0)} % IB). Bơm 1 pha thì rơ le chỉ thấy một phần ba dòng bơm.</p>
                {daChay != null && (
                  <div className="space-y-1.5 text-[13px]">
                    {bd && <div className="flex items-center gap-3">
                      <span className="w-32 shrink-0">Cấp 1 báo động</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full rounded-full", m.bao ? "bg-amber-500" : "bg-amber-300")} style={{ width: `${Math.min(100, (daChay / s46.aT) * 100)}%` }} />
                      </div>
                      <span className="w-32 shrink-0 text-right font-mono tabular-nums">{m.bao ? "ĐÃ BÁO ĐỘNG" : (m.cat != null || m.dungTai != null) && daChay < s46.aT ? "chưa kịp" : `${fmt(Math.min(daChay, s46.aT), 1)} / ${fmt(s46.aT, 0)} s`}</span>
                    </div>}
                    {tc != null && <div className="flex items-center gap-3">
                      <span className="w-32 shrink-0">Cấp 2 cắt</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                        <div className={cn("h-full rounded-full", m.cat != null ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (daChay / tc) * 100)}%` }} />
                      </div>
                      <span className="w-32 shrink-0 text-right font-mono tabular-nums">{m.cat != null ? "ĐÃ CẮT" : m.dungTai != null ? "TRỞ VỀ" : `${fmt(Math.min(daChay, tc), tc < 1 ? 2 : 1)} / ${giay(tc)}`}</span>
                    </div>}
                  </div>
                )}
              </section>
              {m.sc === "10" && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">10. {SU_CO_10}.</b> Một pha bị hở nên dòng ba pha không còn cân bằng; phần mất cân bằng là dòng thứ tự nghịch. Dòng này tạo từ trường quay ngược chiều rotor, cảm ứng dòng tần số gấp đôi trên bề mặt rotor làm rotor nóng nhanh. {t10 != null ? `Với ${fmt(m.pct10, 1)} % IB, ${b10 ? `46 báo động sau ${fmt(s46.aT, 0)} s để người vận hành xử lý, nếu không hết thì ` : "46 không báo động (dưới ngưỡng báo động) nhưng "}cắt MC 901 và FCB sau ${giay(t10)}; tổ máy về không tải, không kích từ.` : `Với ${fmt(m.pct10, 1)} % IB, dòng nghịch dưới ngưỡng nên 46 không tác động.`} Dòng nghịch giữ không đổi là giả định để minh họa.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> Giả định ngắn mạch hai pha: dòng nghịch bằng dòng sự cố chia √3, rất lớn nên 46 cắt nhanh (khoảng {giay(tCat46(s46, i2NganMach(s46, fault.n[0])) ?? 0)}). Với ngắn mạch ba pha đối xứng thì không có dòng nghịch, 46 không thấy. Ở chế độ Tất cả bảo vệ, nếu 87 hoặc bảo vệ đường dây cắt trước thì 46 trở về: 46 là bảo vệ dự phòng khi dòng nghịch kéo dài.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {LAMPS46.map((L) => {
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
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.cat = null
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Dòng định mức IB</TableCell><TableCell>TI trung tính {s46.ti}/1</TableCell><TableCell className="font-mono">{fmt(s46.ib, 0)} A</TableCell><TableCell className="font-mono">{fmt(c.ibtc, 4)} A</TableCell></TableRow>
                  <TableRow><TableCell>Cấp 1 – báo động</TableCell><TableCell>{fmt(s46.aPct, 0)} % IB · {fmt(s46.aT, 0)} s · 46 ALARM, còi</TableCell><TableCell className="font-mono">{fmt(c.aA * s46.ti, 0)} A</TableCell><TableCell className="font-mono">{fmt(c.aA, 3)} A</TableCell></TableRow>
                  <TableRow><TableCell>Cấp 2 – cắt</TableCell><TableCell>ngưỡng {fmt(s46.tPct, 0)} % IB</TableCell><TableCell className="font-mono">{fmt(c.tA * s46.ti, 0)} A</TableCell><TableCell className="font-mono">{fmt(c.tA, 3)} A</TableCell></TableRow>
                  <TableRow><TableCell>Đường cong cấp 2</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">t = (A / ((I2/I2đặt)^P − C) + B) · K, A = {fmt(s46.A, 0)}, P = {fmt(s46.P, 0)}, B = {fmt(s46.B, 0)}, C = {fmt(s46.C, 0)}, K = {fmt(s46.K, 0)} · không giới hạn thời gian lớn nhất</TableCell></TableRow>
                  <TableRow><TableCell>Ví dụ thời gian cắt</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">
                    {[0.08, 0.095, 0.147, 0.294, 0.7331].map((a) => `${fmt(a, 3)} A → ${giay(tCat46(s46, a) ?? 0)}`).join(" · ")}</TableCell></TableRow>
                  <TableRow><TableCell>Tác động</TableCell><TableCell colSpan={3} className="whitespace-normal">Cấp 2 cắt MC 901 và MC FCB, tín hiệu U1(2) RJ1A / RJ1B 46 ACTION; không dừng máy, tổ máy về không tải, không kích từ</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Dòng thứ tự nghịch xuất hiện khi hở mạch một hoặc hai pha, khi ngắn mạch không đối xứng hoặc tải không đối xứng; nó làm nóng rotor nên được giới hạn theo thời gian.
                Ngưỡng làm tròn như phiếu: 0,095 A và 0,073 A (phiếu tính 57,67 s ở 0,095 A theo 0,073 A; ở 0,294 A phiếu ghi 2,65 s do lấy 0,0733 A, ở đây ra {giay(tCat46(s46, 0.294) ?? 0)}).
                Biên bản thử H1 (TI trung tính 10000/1): cấp 1 bơm 3 pha tác động 0,098 A, 3,02 s; bơm từng pha 0,287–0,29 A, 3,01–3,03 s; cấp 2 bơm 0,095 A cắt 63 s (tính 57,67 s), bơm 0,294 A cắt 2,707 s (tính 2,65 s).
                Ngưỡng báo động cao hơn ngưỡng cắt (người dùng đã xác nhận đúng theo phiếu): dòng nghịch từ 10 % đến dưới 13 % IB thì không báo động mà cắt sau thời gian dài.
                Nguồn: {s46.nguon}.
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
                    <TableCell className="text-center font-mono tabular-nums"><span className="inline-block w-16 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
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
