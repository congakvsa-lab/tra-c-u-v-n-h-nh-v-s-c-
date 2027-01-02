// Mô phỏng nguyên lý → Rơ le → 40 · Mất kích từ (GĐ16, F56–F62). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import * as DH from "./dongHoAo"
import { useEffect, useMemo, useReducer, useRef } from "react"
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
import { T_XOA_DZ, Z_SC, Z_TAI, vung21, type TriSo21 } from "./roLe21"
import { DiemTai, type CheDoTai } from "./diemTai"
import { DIEM_BB40, LAMPS40, PQ, donVi40, quyDao40, trong40, vong40, type DV40, type DonVi40, type TriSo40, type Z } from "./roLe40"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi40) => string) }
type M = {
  dv: DV40; sc: string | null; z: Z | null; I: number; U: number; goc: number; mw: number
  dangChay: boolean; t0: number; cat: boolean; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  vao: number | null // thời điểm điểm Z vào vòng tròn (ms)
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const rad = (d: number) => (d * Math.PI) / 180
const SU_CO_6 = "Mất kích từ (bộ kích từ hỏng, dòng kích từ tụt về 0)"

/* ---------- Mặt phẳng tổng trở R–X cho 40 (đơn vị vẽ: Ω thứ cấp) ---------- */
function MatPhang40({ s, s21, z, duong, daDi, xem, dv, onKeo, tai }: {
  s: TriSo40; s21: TriSo21; z: Z | null; duong: Z[]; daDi: number; xem: boolean; dv: DonVi40; onKeo: (z: Z) => void; tai: CheDoTai
}) {
  const xmin = -70, xmax = 130, ymin = -110, ymax = 50, W = 640, sc = W / (xmax - xmin), H = (ymax - ymin) * sc
  const px = (R: number) => (R - xmin) * sc, py = (X: number) => (ymax - X) * sc
  const P = (q: Z) => ({ x: px(q.m * s.k * Math.cos(rad(q.a))), y: py(q.m * s.k * Math.sin(rad(q.a))) })
  const v = vong40(s)
  const thu = dv.ten === "Ω thứ cấp"
  const buoc = thu ? 20 : 0.2 * s.k // vạch: 20 Ω thứ cấp hoặc 0,2 Ω sơ cấp
  const vachR: number[] = [], vachX: number[] = []
  for (let a = buoc; a <= xmax; a += buoc) vachR.push(a)
  for (let a = -buoc; a >= xmin; a -= buoc) vachR.push(a)
  for (let a = buoc; a <= ymax; a += buoc) vachX.push(a)
  for (let a = -buoc; a >= ymin; a -= buoc) vachX.push(a)
  const nhan = (a: number) => (thu ? fmt(a, 0) : fmt(a / s.k, 1))
  const keo = useRef(false)
  const toZ = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const R = ((e.clientX - b.left) / b.width) * W / sc + xmin, X = ymax - ((e.clientY - b.top) / b.height) * H / sc
    onKeo({ m: Math.hypot(R, X) / s.k, a: (Math.atan2(X, R) * 180) / Math.PI })
  }
  const kep = (p: { x: number; y: number }) => ({ x: Math.min(W - 10, Math.max(10, p.x)), y: Math.min(H - 10, Math.max(10, p.y)) })
  const xdTh = s.xd * s.zb, xdpTh = s.xdp * s.zb
  let dot: { x: number; y: number; ngoai: boolean } | null = null
  if (z) { const p = P(z); const ngoai = p.x < 10 || p.x > W - 10 || p.y < 10 || p.y > H - 10; dot = { ...kep(p), ngoai } }
  const mkPath = (ds: Z[]) => ds.map(P).map(kep).map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")
  const path = mkPath(duong), pathDi = mkPath(duong.slice(0, daDi + 1))
  const r21 = s21.z2 * s21.k * sc
  const f1 = P(Z_SC["1"])
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Mặt phẳng tổng trở R–X của bảo vệ mất kích từ"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toZ(e) }}
      onPointerMove={(e) => { if (keo.current) toZ(e) }} onPointerUp={() => { keo.current = false }}>
      {vachR.map((a) => <g key={"r" + a}>
        <line x1={px(a)} y1={0} x2={px(a)} y2={H} stroke="var(--bd-luoi)" />
        <text x={px(a)} y={py(0) + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      {vachX.map((a) => <g key={"x" + a}>
        <line x1={0} y1={py(a)} x2={W} y2={py(a)} stroke="var(--bd-luoi)" />
        <text x={px(0) - 6} y={py(a) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      <line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke="var(--kt-94a3b8)" />
      <line x1={px(0)} y1={0} x2={px(0)} y2={H} stroke="var(--kt-94a3b8)" />
      <text x={W - 8} y={py(0) - 6} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">R ({dv.ten})</text>
      <text x={px(0) + 6} y={14} fontSize={12} fill="var(--bd-chu-truc)">X ({dv.ten})</text>
      <text x={W - 8} y={18} textAnchor="end" fontSize={12} fill="var(--kt-0f766e)">Phát công suất, phát vô công ↗</text>
      <text x={W - 8} y={H - 10} textAnchor="end" fontSize={12} fill="var(--kt-9a3412)">Nhận vô công (thiếu kích từ) ↘</text>

      {/* Vùng 2 của 21 để so (nét mờ) */}
      <circle cx={px(0)} cy={py(0)} r={r21} fill="none" stroke="var(--kt-94a3b8)" strokeDasharray="4 3" />
      <text x={px(0) - r21 * 0.72 - 4} y={py(0) - r21 * 0.72 - 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">vùng 2 của 21</text>

      {/* Vòng tròn 40 */}
      <circle cx={px(0)} cy={py(v.cy)} r={v.r * sc} fill="var(--bd-vung-cat)" stroke="var(--bd-duong)" strokeWidth={3.2} />
      <line x1={px(0) - 26} y1={py(-v.off)} x2={px(0) + 26} y2={py(-v.off)} stroke="var(--bd-duong)" strokeDasharray="3 3" />
      <line x1={px(0) - 26} y1={py(-v.day)} x2={px(0) + 26} y2={py(-v.day)} stroke="var(--bd-duong)" strokeDasharray="3 3" />
      <text x={px(0) + 30} y={py(-v.off) + 4} fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Đỉnh · −{dv.D(v.off / s.k)} (offset {s.off} % ZB)</text>
      <text x={px(0) + 30} y={py(-v.day) + 4} fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Đáy · −{dv.D(v.day / s.k)}</text>
      <text x={px(0)} y={py(v.cy) + 4} textAnchor="middle" fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">40 · đường kính {dv.D(v.dk / s.k)} · {fmt(s.t, 1)} s</text>

      {/* Xd và X'd trên trục −X để so với cách chỉnh định */}
      {([[xdpTh, "X'd"], [xdTh, "Xd"]] as const).map(([x, t]) => (
        <g key={t}>
          <line x1={px(0) - 8} y1={py(-x)} x2={px(0)} y2={py(-x)} stroke="var(--bd-phu)" strokeWidth={2} />
          <text x={px(0) - 12} y={py(-x) + 4} textAnchor="end" fontSize={11} fill="var(--bd-phu)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">−{t} {dv.D(x / s.k)}</text>
        </g>
      ))}

      {/* Điểm sự cố ① (ngắn mạch trong stato) để thấy vì sao cần offset */}
      <circle cx={f1.x} cy={f1.y} r={4} fill="var(--bd-vien-chu)" stroke="var(--bd-chu-cat)" strokeWidth={1.6} />
      <text x={f1.x - 8} y={f1.y + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">① {dv.D(Z_SC["1"].m)}</text>

      {/* Quỹ đạo mất kích từ: cả đường tính được (nét đứt mờ) và phần đã đi (nét liền) */}
      {path && <path d={path} fill="none" stroke="var(--bd-diem)" strokeWidth={1.5} strokeDasharray="5 4" opacity={0.45} />}
      {pathDi && <path d={pathDi} fill="none" stroke="var(--bd-diem)" strokeWidth={2.5} />}
      <DiemTai p={kep(P(Z_TAI))} ngoai={(() => { const q = P(Z_TAI); return q.x < 10 || q.x > W - 10 || q.y < 10 || q.y > H - 10 })()} toi={dot} cheDo={tai} nhan={`170 MW · ${dv.D(Z_TAI.m)} ∠${fmt(Z_TAI.a, 0)}°`} />
      {dot && (
        <g>
          <circle cx={dot.x} cy={dot.y} r={8} fill="var(--bd-diem)" fillOpacity={xem ? 0.45 : 1} stroke="var(--bd-diem-vien)" strokeWidth={2} strokeDasharray={xem ? "3 2" : undefined} />
          {dot.ngoai && <text x={dot.x - 12} y={dot.y + 18} textAnchor="end" fontSize={12} fill="var(--bd-diem)">{dv.D(z!.m)} ∠{fmt(z!.a, 0)}° (ngoài đồ thị)</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Trang 40 ---------- */
export function Trang40({ ts, s21, s40, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s40: TriSo40; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ mất kích từ")
  const v40 = vong40(s40)
  const ref = useRef<M>({
    dv: "th", sc: null, z: null, I: 1, U: Math.round(v40.off * 100) / 100, goc: -90, mw: 170, dangChay: false, t0: 0, cat: false,
    events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", vao: null,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  // rời trang (đổi bảo vệ) thì hủy các hẹn giờ còn lại
  useEffect(() => () => dungPhat(), [])
  useEffect(() => dungPhat, [])
  const dv = donVi40(m.dv, s40)
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  // Trị số đến từ máy chủ là đối tượng mới mỗi lần vẽ: so theo nội dung để chỉ tính lại quỹ đạo khi số thật sự đổi
  const khoaS40 = JSON.stringify(s40)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const qd = useMemo(() => { const { P, Q } = PQ(m.mw); return quyDao40(s40, P, Q) }, [m.mw, khoaS40])
  const tVao = qd.find((p) => trong40(s40, p.z))?.t ?? null
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = false; m.dangChay = false; m.vao = null }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  /* 40 cắt: chỉ MC 901; FCB vẫn đóng, không dừng máy, tổ máy về không tải (người dùng xác nhận 20/12/2026) */
  const cat40 = () => {
    m.cat = true
    ghi("40", "CẮT", "red", `Hết thời gian trễ ${fmt(s40.t, 1)} s, phát lệnh cắt MC 901`, bayGio())
    ;["A", "B", "GCB", "COI"].forEach((k) => m.lampsOn.add(k))
    henLuc(65, () => {
      m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở; tổ máy về không tải, MC FCB vẫn đóng, không dừng máy", bayGio())
      if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null }
      if (!m.sc) henLuc(5, () => ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng, áp", bayGio()))
      m.dangChay = false
    })
  }

  /* Sự cố ⑥ mất kích từ: chấm vàng đi theo quỹ đạo tính được, thời gian chạy thật */
  const chonMatKichTu = () => {
    moi(); m.sc = "6"; m.z = qd[0].z; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_6}, tổ máy đang phát ${m.mw} MW` + (tatCa ? "" : " (chỉ xét 40)"), 0)
    if (tatCa) {
      const vao21 = qd.some((p) => vung21(s21, p.z.m).v2)
      ghi("87G, 87T, 87GT", "KHÔNG TÁC ĐỘNG", "grey", "Không có dòng so lệch: mất kích từ không phải ngắn mạch", 1)
      ghi("21", vao21 ? "KHỞI ĐỘNG" : "KHÔNG TÁC ĐỘNG", vao21 ? "amber" : "grey", vao21 ? "Điểm tổng trở đi qua vùng 21" : "Điểm tổng trở luôn ở ngoài vùng 21 (vòng xám nhỏ)", 2)
    }
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      const p = qd.find((q) => q.t >= t) ?? qd[qd.length - 1]
      if (!m.cat) m.z = p.z
      const trong = trong40(s40, p.z)
      if (trong && m.vao == null && !m.cat) {
        m.vao = bayGio()
        ghi("40", "KHỞI ĐỘNG", "amber", (d) => `|Z| = ${d.D(p.z.m)} ∠${fmt(p.z.a, 0)}° đi vào vòng tròn, bắt đầu đếm ${fmt(s40.t, 1)} s`, m.vao)
        henLuc(s40.t * 1000, () => { if (m.vao != null) cat40() })
      } else if (!trong && m.vao != null && !m.cat) {
        hen.current.forEach(DH.huy); hen.current = []
        ghi("40", "TRỞ VỀ", "green", "Điểm tổng trở ra khỏi vòng tròn trước khi hết thời gian trễ", bayGio()); m.vao = null
      }
      if (t > qd[qd.length - 1].t && m.vao == null && !m.cat) {
        ghi("Mô phỏng", "KẾT THÚC", "grey", "Tổ máy mất đồng bộ; 40 chưa cắt (xem phần giải thích)", bayGio())
        dungPhat(); m.dangChay = false
      }
      ve()
    }, 50)
  }

  /* Ngắn mạch ①–⑤: 40 không tác động; chế độ Tất cả bảo vệ thì 87, bảo vệ đường dây và 21 làm việc như trang 21 */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; const z = Z_SC[f.id]; m.z = z
    const trong = trong40(s40, z)
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: f.ten + (tatCa ? "" : " (chỉ xét 40)") }]
    ds.push({ t: 5, src: "40", ev: trong ? "KHỞI ĐỘNG" : "KHÔNG TÁC ĐỘNG", cls: trong ? "amber" : "grey",
      det: (d) => trong ? `|Z| = ${d.D(z.m)} nằm trong vòng tròn` : f.id === "1" ? `|Z| = ${d.D(z.m)} ∠−90°: nằm giữa gốc và đỉnh vòng tròn (offset), nên 40 không cắt nhầm khi ngắn mạch` : `|Z| = ${d.D(z.m)} ∠${z.a}° nằm ngoài vòng tròn` })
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
      ds.push({ t: (xoa ?? 40) + 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "40 không tác động với ngắn mạch" })
    } else ds.push({ t: 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "40 chỉ phát hiện mất kích từ, không phát hiện ngắn mạch" })
    ds.sort((a, b) => a.t - b.t); ve()
    ds.forEach((e) => henLuc(e.t * 14, () => { m.events.push(e); if (e.ev === "MỞ") m.mo.add(e.src === TENMC.FCB ? "FCB" : e.src.replace("MC ", "")) }))
  }

  /* Bơm thử kiểu hợp bộ thí nghiệm (bơm 3 pha): thời gian chạy thật */
  const zBom = (): Z | null => (m.I > 0 ? { m: m.U / m.I / s40.k, a: m.goc } : null)
  const bom = () => {
    const z = zBom(); if (!z) return
    moi(); m.sc = null; m.z = z; m.t0 = DH.bayGio()
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", (d) => `Bơm 3 pha I = ${fmt(m.I, 2)} A, U = ${fmt(m.U, 2)} V, góc ${m.goc}° → |Z| = ${d.D(z.m)}`, 0)
    // không tác động thì hợp bộ vẫn bơm cho đến khi người học bấm dừng
    if (!trong40(s40, z)) { m.dangChay = true; ghi("40", "KHÔNG TÁC ĐỘNG", "grey", "Điểm tổng trở nằm ngoài vòng tròn", 5); return }
    m.dangChay = true; m.vao = 5
    ghi("40", "KHỞI ĐỘNG", "amber", "Trong vòng tròn, bắt đầu đếm thời gian", 5)
    dongHo.current = DH.lap(ve, 100)
    henLuc(s40.t * 1000, cat40)
  }
  const thoi = () => {
    const chuaCat = m.dangChay && !m.cat && m.vao != null
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định kích từ đã được khôi phục", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng, áp", bayGio())
    if (chuaCat) ghi("40", "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
    m.vao = null
  }
  const nhap = (k: "I" | "U" | "goc", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m[k] = k === "goc" ? Math.max(-180, Math.min(180, Math.round(x))) : Math.max(0, Math.round(x * 100) / 100); m.sc = null; m.z = null }
    ve()
  }
  const diemBB = (vi: "dinh" | "day") => { if (m.dangChay) return; m.I = 1; m.U = Math.round((vi === "dinh" ? v40.off : v40.day) * 100) / 100; m.goc = -90; m.sc = null; m.z = null; ve() }
  const lamLai = () => { moi(); m.sc = null; m.z = null; ve() }

  const xemTruoc = !m.dangChay && !m.sc && !m.z
  const z = m.z ?? (m.sc ? null : zBom())
  const trong = z ? trong40(s40, z) : null
  const demVao = m.vao != null && m.dangChay ? (bayGio() - m.vao) / 1000 : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const duong = m.sc === "6" ? qd.map((q) => q.z) : []
  const daDi = m.sc === "6" && z ? Math.max(0, qd.findIndex((q) => q.z === z)) : 0

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "40" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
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
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={m.sc === "6" ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="40"
              diem6={{ on: m.sc === "6", bam: chonMatKichTu }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="40" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                  <span className="flex size-6 shrink-0 items-center justify-center so-sc rounded-full border-2 border-red-600 text-[12px] font-bold text-red-600">{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="font-mono text-[12px] tabular-nums text-muted-foreground">{dv.D(Z_SC[f.id].m)}</span>
                  <span className="text-[12px] text-muted-foreground">40 không cắt</span>
                </button>
              ))}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", m.sc === "6" && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={chonMatKichTu} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className="flex size-6 shrink-0 items-center justify-center so-sc rounded-full border-2 border-red-600 text-[12px] font-bold text-red-600">6</span>
                  <span className="min-w-0 flex-1">Mất kích từ</span>
                  <span className="nhan-kq rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">{tVao != null ? `40 cắt ~${fmt(tVao + s40.t, 1)} s` : "40 chưa cắt"}</span>
                </button>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-36 shrink-0 text-muted-foreground">Công suất trước sự cố</span>
                  <Slider min={40} max={170} step={10} value={[m.mw]} disabled={m.dangChay} onValueChange={(x) => { m.mw = x[0]; if (m.sc === "6") lamLai(); ve() }} className="flex-1" />
                  <span className="w-16 text-right font-mono tabular-nums">{m.mw} MW</span>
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
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className={"flex flex-wrap items-center gap-2 text-[14px]" + (z ? "" : " hidden")}>
                {z && trong != null
                  ? <Badge className={cn("text-[13px]", trong ? MAU.redsolid : MAU.green)}>{trong ? "Trong vòng tròn" : "Ngoài vòng tròn"}</Badge>
                  : null}
                {z && <span className="tabular-nums">|Z| <span className="font-mono">{dv.D(z.m)}</span> · góc <span className="font-mono">{fmt(z.a, 0)}°</span> · R <span className="font-mono">{dv.so(z.m * Math.cos(rad(z.a)))}</span> · X <span className="font-mono">{dv.so(z.m * Math.sin(rad(z.a)))}</span></span>}
                {m.sc === "6" && <span className="ml-auto font-mono text-[13px] tabular-nums text-muted-foreground">t = {fmt(m.dangChay ? bayGio() / 1000 : (m.events.at(-1)?.t ?? 0) / 1000, 1)} s</span>}
              </div>
              <MatPhang40 s={s40} s21={s21} z={z} duong={duong} daDi={daDi} xem={xemTruoc} dv={dv} onKeo={(p) => { if (m.dangChay) return; m.sc = null; m.z = p; ve() }}
                tai={m.sc && m.sc !== "6" ? "nhay" : !m.z && !m.dangChay ? "dung" : null} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="text-[16px] font-semibold">Bơm thử (hợp bộ thí nghiệm, 3 pha, phía thứ cấp)</h3>
                <div className="flex items-center gap-1.5 whitespace-nowrap text-[12px]">
                  <span className="text-muted-foreground">Điểm biên bản (1 A, −90°):</span>
                  {DIEM_BB40.map((d) => (
                    <button key={d.vi} type="button" disabled={m.dangChay} onClick={() => diemBB(d.vi)} title={`Số đo thật: ${d.doU} · ${d.doT}`}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten} · {fmt(d.vi === "dinh" ? v40.off : v40.day, 2)} V</button>
                  ))}
                </div>
                <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-2 text-[14px]">
                  {([["I", "Dòng", "A"], ["U", "Áp", "V"], ["goc", "Góc U so với I", "°"]] as const).map(([k, t, dvi]) => (
                    <label key={k} className="min-w-0 space-y-1">
                      <span className="block text-[13px] text-muted-foreground">{t}</span>
                      <InputGroup className="h-9 w-full">
                        <InputGroupInput key={k + m[k]} inputMode="decimal" disabled={m.dangChay} defaultValue={k === "goc" ? String(m[k]) : fmt(m[k], 2)} className="text-right font-mono tabular-nums"
                          onBlur={(e) => nhap(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhap(k, (e.target as HTMLInputElement).value) }} />
                        <InputGroupAddon align="inline-end" className="text-[12px]">{dvi}</InputGroupAddon>
                      </InputGroup>
                    </label>
                  ))}
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" onClick={thoi}>Khôi phục kích từ</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay || m.I <= 0} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                {(() => {
                  const bb = DIEM_BB40.find((d) => m.I === 1 && m.goc === -90 && Math.abs(m.U - (d.vi === "dinh" ? v40.off : v40.day)) < 0.01)
                  return bb ? <p className="text-[12px] text-muted-foreground">Biên bản thí nghiệm H1 đo được ở điểm này: tác động ở <span className="font-mono">{bb.doU}</span>, thời gian <span className="font-mono">{bb.doT}</span>. Thử từng pha thì phải bơm gấp 3 lần (biên bản ghi 26,07 V) vì 40 đo theo thành phần thứ tự thuận.</p> : null
                })()}
                {demVao != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-16 shrink-0">40</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", m.cat ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (demVao / s40.t) * 100)}%` }} />
                    </div>
                    <span className="w-28 shrink-0 text-right font-mono tabular-nums">{m.cat ? "ĐÃ CẮT" : `${fmt(Math.min(demVao, s40.t), 2)} / ${fmt(s40.t, 1)} s`}</span>
                  </div>
                )}
              </section>
              {m.sc === "6" && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">6. Mất kích từ.</b> Dòng kích từ mất, từ thông rotor giảm dần theo T'd0 ({fmt(s40.td0, 0)} s). Máy phát vẫn được tua bin đẩy {m.mw} MW nhưng không còn phát vô công mà nhận vô công từ lưới, nên điểm tổng trở trượt từ vùng tải ({dv.D(qd[0].z.m)} ∠{fmt(qd[0].z.a, 0)}°) xuống dưới trục R và đi vào vòng tròn{tVao != null ? ` sau khoảng ${fmt(tVao, 1)} s` : ""}. Hết {fmt(s40.t, 1)} s trễ, 40 cắt MC 901; FCB vẫn đóng, tổ máy về không tải. Phát ít công suất thì điểm bắt đầu ở xa hơn và tổ máy mất đồng bộ chậm hơn nhiều, nhưng thời gian 40 cắt thay đổi ít. Đường đi là tính gần đúng (bỏ qua bộ tự động điều chỉnh điện áp và dao động tốc độ).</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> 40 dùng cùng dòng (CT trung tính) và áp (TU901) với 21. Ngắn mạch cho tổng trở {dv.D(Z_SC[fault.id].m)} ∠{Z_SC[fault.id].a}°, {fault.id === "1" ? "nằm giữa gốc và đỉnh vòng tròn: đây là lý do vòng tròn được đặt lệch xuống (offset), để 40 không cắt nhầm khi ngắn mạch ở phía máy phát." : "nằm ngoài vòng tròn nên 40 không tác động."}</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LAMPS40.map((L) => {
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
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Ω thứ cấp</TableHead><TableHead>Ω sơ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Tổng trở cơ sở ZB</TableCell><TableCell>100 %</TableCell><TableCell className="font-mono">{fmt(s40.zb, 2)}</TableCell><TableCell className="font-mono">{fmt(s40.zb / s40.k, 3)}</TableCell></TableRow>
                  <TableRow><TableCell>Offset (đỉnh vòng tròn)</TableCell><TableCell>{s40.off} % ZB</TableCell><TableCell className="font-mono">−{fmt(v40.off, 2)}</TableCell><TableCell className="font-mono">−{fmt(v40.off / s40.k, 3)}</TableCell></TableRow>
                  <TableRow><TableCell>Đường kính</TableCell><TableCell>{s40.dk} % ZB</TableCell><TableCell className="font-mono">{fmt(v40.dk, 2)}</TableCell><TableCell className="font-mono">{fmt(v40.dk / s40.k, 3)}</TableCell></TableRow>
                  <TableRow><TableCell>Đáy vòng tròn</TableCell><TableCell>{s40.off + s40.dk} % ZB</TableCell><TableCell className="font-mono">−{fmt(v40.day, 2)}</TableCell><TableCell className="font-mono">−{fmt(v40.day / s40.k, 3)}</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian trễ</TableCell><TableCell colSpan={3} className="font-mono">{fmt(s40.t, 1)} s · cắt MC 901 (FCB vẫn đóng, không dừng máy) · báo còi</TableCell></TableRow>
                  <TableRow><TableCell>Máy phát</TableCell><TableCell colSpan={3} className="whitespace-normal">Xd {fmt(s40.xd, 4)} ({fmt(s40.xd * s40.zb, 1)} Ω thứ cấp) · X'd {fmt(s40.xdp, 4)} ({fmt(s40.xdp * s40.zb, 1)} Ω) · Xq {fmt(s40.xq, 4)} · T'd0 {fmt(s40.td0, 1)} s (giả định)</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Dòng lấy ở CT trung tính 10000/1, áp lấy ở TU901 15750/110, dùng chung với 21. Ω thứ cấp = Ω sơ cấp × {fmt(s40.k, 2)}.
                Cách chỉnh định quen dùng là offset khoảng X'd/2 ({fmt(s40.xdp * s40.zb / 2, 1)} Ω) và đường kính khoảng Xd ({fmt(s40.xd * s40.zb, 1)} Ω); số đặt {fmt(v40.off, 2)} Ω và {fmt(v40.dk, 1)} Ω gần với cách đó, rộng hơn một chút.
                Biên bản thử H1 (bơm 1 A, −90°, 3 pha): đỉnh 8,8 V, đáy 95,5 V, thời gian 0,54–0,56 s. Thử từng pha cần 26,07 V (gấp 3) vì 40 đo thành phần thứ tự thuận.
                Quỹ đạo mất kích từ tính gần đúng: T1 {fmt(s40.xt, 2)}, lưới 220 kV {fmt(s40.xs, 2)} (giả định, đơn vị tương đối), hệ số công suất trước sự cố 0,95.
                Nguồn: {s40.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
