// Mô phỏng nguyên lý → Rơ le → 64S · Chạm đất stato (GĐ18): 59N + 64N (sóng cơ bản, hài bậc 3). Chỉ học trực quan.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
import { RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { BV, TENMC, donVi, fmt, type TriSo } from "./roLe87"
import { DIEM_BB64, LAMPS64, VI_TRI_MAU, doLuong64, vungPhu64, xet64, type TriSo64 } from "./roLe64"
import { NutCheDo } from "./HocRoLe21"
import { MAU64, SoDo } from "./HocRoLeHinh"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string }
type Loai = "n59" | "f" | "h3"
type M = {
  x: number | null // vị trí điểm đang xem / kéo (% từ trung tính)
  sc: boolean // đang có sự cố chạm đất tại x
  dangChay: boolean; t0: number; cat: boolean; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  tatF: boolean // tắt 64N sóng cơ bản để thấy 59N dự phòng
  loai: Loai; uTD: number; uN: number; u3n: number; u3t: number; gocT: number
  bom: { u0: number; u3n: number; u3t: number; gocT: number } | null // đại lượng đang bơm (% pha)
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"

/** Kết quả ước tính theo vị trí (dùng cho danh sách) */
function ketQua(s: TriSo64, x: number, tatF: boolean): { chu: string; cat: boolean } {
  const k = xet64(s, doLuong64(s, x / 100))
  if (k.f && !tatF) return { chu: `64N cắt ${fmt(s.tf, 1)} s`, cat: true }
  if (k.n59) return { chu: `59N cắt ${fmt(s.t59, 0)} s`, cat: true }
  if (k.h3) return { chu: `64N chỉ báo ${fmt(s.t3, 0)} s`, cat: false }
  return { chu: "không phát hiện", cat: false }
}

/* ---------- Đồ thị: sóng cơ bản và hài bậc 3 theo vị trí chạm đất ---------- */
function DoThi64({ s, x, onKeo }: { s: TriSo64; x: number | null; onKeo: (p: number) => void }) {
  const W = 640, L = 52, R = 16, w = W - L - R
  const A = { y0: 26, h: 130, max: 30 }, B = { y0: 196, h: 150, max: Math.ceil(s.e3 * 1.15) }
  const H = B.y0 + B.h + 40
  const px = (p: number) => L + (p / 100) * w
  const ya = (v: number) => A.y0 + A.h - (Math.min(v, A.max) / A.max) * A.h
  const yb = (v: number) => B.y0 + B.h - (Math.min(v, B.max) / B.max) * B.h
  const vp = vungPhu64(s)
  const pts = (f: (p: number) => number, y: (v: number) => number, den = 100) => Array.from({ length: den + 1 }, (_, i) => `${i ? "L" : "M"}${px(i).toFixed(1)} ${y(f(i)).toFixed(1)}`).join(" ")
  const d3 = (p: number) => doLuong64(s, p / 100)
  const keo = useRef(false)
  const doi = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    onKeo(Math.max(0, Math.min(100, Math.round((((e.clientX - b.left) / b.width) * W - L) / w * 100))))
  }
  const cur = x != null ? d3(x) : null, bt = doLuong64(s, null)
  const nhan = (xx: number, y: number, t: string, mau: string, anchor: "start" | "end" = "start") =>
    <text x={xx} y={y} textAnchor={anchor} fontSize={11} fill={mau} stroke="#fff" strokeWidth={3} paintOrder="stroke">{t}</text>
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-white" role="img" aria-label="Điện áp sóng cơ bản và hài bậc 3 theo vị trí chạm đất"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); doi(e) }}
      onPointerMove={(e) => { if (keo.current) doi(e) }} onPointerUp={() => { keo.current = false }}>
      {/* lưới dọc chung */}
      {[0, 20, 40, 60, 80, 100].map((p) => <g key={p}>
        <line x1={px(p)} y1={A.y0} x2={px(p)} y2={B.y0 + B.h} stroke="#F1F5F9" />
        <text x={px(p)} y={B.y0 + B.h + 15} textAnchor="middle" fontSize={11} fill="#94A3B8">{p}</text>
      </g>)}
      <text x={L + w / 2} y={H - 6} textAnchor="middle" fontSize={12} fill="#475569">Vị trí chạm đất (% cuộn dây, tính từ trung tính)</text>

      {/* Phần trên: sóng cơ bản */}
      <text x={L} y={A.y0 - 10} fontSize={12} fontWeight={600} fill="#0F172A">Sóng cơ bản: điện áp thứ tự không (% điện áp pha)</text>
      {[0, 10, 20, 30].map((v) => <g key={v}><line x1={L} y1={ya(v)} x2={L + w} y2={ya(v)} stroke="#F1F5F9" />
        <text x={L - 6} y={ya(v) + 4} textAnchor="end" fontSize={11} fill="#94A3B8">{v}</text></g>)}
      <line x1={L} y1={A.y0 + A.h} x2={L + w} y2={A.y0 + A.h} stroke="#94A3B8" />
      <rect x={px(s.uf)} y={A.y0} width={px(100) - px(s.uf)} height={ya(s.uf) - A.y0} fill={MAU64.f} fillOpacity={0.05} />
      <line x1={L} y1={ya(s.uf)} x2={L + w} y2={ya(s.uf)} stroke={MAU64.f} strokeDasharray="5 3" />
      <line x1={L} y1={ya(s.u59)} x2={L + w} y2={ya(s.u59)} stroke={MAU64.n59} strokeDasharray="5 3" />
      {nhan(L + w - 4, ya(s.uf) + 13, `64N sóng cơ bản ${fmt(s.uf, 0)} % · ${fmt(s.tf, 1)} s · cắt`, MAU64.f, "end")}
      {nhan(L + w - 4, ya(s.u59) - 5, `59N ${fmt(s.u59, 0)} % · ${fmt(s.t59, 0)} s · cắt`, MAU64.n59, "end")}
      <path d={pts((p) => p, ya, A.max)} fill="none" stroke="#1D4ED8" strokeWidth={2.5} markerEnd="url(#m64)" />
      <defs><marker id="m64" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#1D4ED8" /></marker></defs>
      {nhan(px(A.max) + 10, A.y0 + 12, "tiếp tục tăng, tới 100 % khi chạm đất ở đầu cực", "#1D4ED8")}

      {/* Phần dưới: hài bậc 3 */}
      <text x={L} y={B.y0 - 10} fontSize={12} fontWeight={600} fill="#0F172A">Hài bậc 3 (% điện áp pha) · 64N tác động khi |U3N + U3T| ≥ Beta × |U3N| (Beta = {fmt(s.beta, 2)})</text>
      {Array.from({ length: Math.floor(B.max / 2) + 1 }, (_, i) => i * 2).map((v) => <g key={v}><line x1={L} y1={yb(v)} x2={L + w} y2={yb(v)} stroke="#F1F5F9" />
        <text x={L - 6} y={yb(v) + 4} textAnchor="end" fontSize={11} fill="#94A3B8">{v}</text></g>)}
      <line x1={L} y1={B.y0 + B.h} x2={L + w} y2={B.y0 + B.h} stroke="#94A3B8" />
      <rect x={px(vp.h3[0])} y={B.y0} width={px(vp.h3[1]) - px(vp.h3[0])} height={B.h} fill={MAU64.h3} fillOpacity={0.07} />
      {nhan(px(vp.h3[1]) - 4, B.y0 + 12, `vùng 64N hài bậc 3 (0–${vp.h3[1]} %) · chỉ báo`, MAU64.h3, "end")}
      <path d={pts((p) => d3(p).u3n, yb)} fill="none" stroke="#0891B2" strokeWidth={2} />
      <path d={pts((p) => d3(p).u3t, yb)} fill="none" stroke="#65A30D" strokeWidth={2} />
      <path d={pts((p) => xet64(s, d3(p)).tong, yb)} fill="none" stroke="#7C3AED" strokeWidth={2.5} />
      {s.beta !== 1 && <path d={pts((p) => s.beta * d3(p).u3n, yb)} fill="none" stroke="#7C3AED" strokeWidth={1.5} strokeDasharray="5 3" />}
      <line x1={L} y1={yb(s.ut3blk)} x2={L + w} y2={yb(s.ut3blk)} stroke="#94A3B8" strokeDasharray="2 3" />
      {nhan(L + w - 4, yb(s.ut3blk) + 13, `U3T dưới ${fmt(s.ut3blk, 0)} % thì khóa`, "#64748B", "end")}
      {nhan(px(88), yb(d3(88).u3n) - 6, s.beta === 1 ? "U3N (trung tính) = Beta × |U3N|" : "U3N (trung tính)", "#0E7490", "end")}
      {nhan(px(12), yb(d3(12).u3t) - 6, "U3T (đầu cực)", "#4D7C0F")}
      {nhan(px(40), yb(xet64(s, d3(40)).tong) + 16, "|U3N + U3T|", "#6D28D9", "end")}
      {s.beta !== 1 && nhan(px(70), yb(s.beta * d3(70).u3n) + 14, "Beta × |U3N|", "#6D28D9")}
      {/* điểm làm việc bình thường */}
      <line x1={px(s.a)} y1={B.y0} x2={px(s.a)} y2={B.y0 + B.h} stroke="#16A34A" strokeDasharray="3 3" />
      {nhan(px(s.a) + 4, B.y0 + B.h - 6, `bình thường: U3N ${fmt(bt.u3n, 1)} %, U3T ${fmt(bt.u3t, 1)} % (ước lượng)`, "#15803D")}

      {/* vị trí đang xem */}
      {cur && x != null && <g>
        <line x1={px(x)} y1={A.y0} x2={px(x)} y2={B.y0 + B.h} stroke="#DC2626" strokeWidth={1.5} />
        <circle cx={px(x)} cy={ya(cur.u0)} r={5} fill="#F59E0B" stroke="#A16207" strokeWidth={1.5} />
        <circle cx={px(x)} cy={yb(cur.u3n)} r={4} fill="#0891B2" />
        <circle cx={px(x)} cy={yb(cur.u3t)} r={4} fill="#65A30D" />
        <circle cx={px(x)} cy={yb(xet64(s, cur).tong)} r={5} fill="#F59E0B" stroke="#6D28D9" strokeWidth={1.5} />
      </g>}
    </svg>
  )
}

/* ---------- Trang 64S ---------- */
export function Trang64({ ts, s64, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s64: TriSo64; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  const ref = useRef<M>({
    x: null, sc: false, dangChay: false, t0: 0, cat: false, events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", tatF: false,
    loai: "f", uTD: DIEM_BB64.n59.u, uN: DIEM_BB64.f.u, u3n: DIEM_BB64.h3.u3n, u3t: DIEM_BB64.h3.u3t, gocT: 180, bom: null,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = [] }
  useEffect(() => () => dungPhat(), [])
  const dvA = donVi("so", ts)
  const vp = vungPhu64(s64)

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = false; m.dangChay = false; m.bom = null; m.sc = false }
  const ghi = (src: string, ev: string, cls: Cls, det: string, t: number) => { m.events.push({ t, src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id) }
  const ketThuc = (ms: number, det: string) => henLuc(ms, () => { ghi("Mô phỏng", "KẾT THÚC", "grey", det, ms); m.dangChay = false })

  /** Cắt: GCB (MC 901), FCB, dừng máy */
  const cat = (ai: "64N" | "59N", ms: number, conLai: string[], laBom: boolean) => {
    henLuc(ms, () => {
      m.cat = true
      ghi(ai, "CẮT", "red", `Hết ${fmt(ai === "64N" ? s64.tf : s64.t59, 1)} s, cắt MC 901 (GCB), MC kích từ FCB, dừng máy`, ms)
      ;[ai === "64N" ? "64N" : "59N", "ET", "COI"].forEach((k) => m.lampsOn.add(k))
    })
    henLuc(ms + 60, () => { m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở", ms + 60) })
    henLuc(ms + 80, () => { m.mo.add("FCB"); ghi(TENMC.FCB, "MỞ", "green", laBom ? "Máy cắt đã mở" : "Mất kích từ, tổ máy dừng (shutdown)", ms + 80) })
    if (laBom) henLuc(ms + 85, () => ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm", ms + 85))
    else conLai.forEach((c, i) => henLuc(ms + 400 + i, () => ghi(c, "TRỞ VỀ", "green", "Kích từ đã cắt, điện áp máy phát giảm về 0", ms + 400 + i)))
    ketThuc(ms + 450, laBom ? "Hợp bộ đã ngừng" : "Tổ máy đã dừng, cách ly khỏi lưới")
  }

  /** Chạm đất pha A tại x % (tính từ trung tính) */
  const chamDat = (x: number) => {
    moi(); m.x = x; m.sc = true; m.dangChay = true; m.t0 = DH.bayGio()
    const d = doLuong64(s64, x / 100), k = xet64(s64, d)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `Chạm đất pha A tại ${x} % cuộn stato (tính từ trung tính)` + (tatCa ? "" : " (chỉ xét 64S)"), 0)
    if (tatCa) {
      ghi("87G, 87T, 87GT", "KHÔNG TÁC ĐỘNG", "grey", "Trung tính nối đất qua điện trở nên dòng chạm đất chỉ vài ampe, không đủ tạo dòng so lệch", 1)
      ghi("21, 40, 78", "KHÔNG TÁC ĐỘNG", "grey", "Dòng và điện áp các pha gần như không đổi", 2)
    }
    const ds: string[] = []
    if (k.f && !m.tatF) { ds.push("64N"); ghi("64N", "KHỞI ĐỘNG", "amber", `Sóng cơ bản: áp trung tính ${fmt(d.vN, 2)} V ≥ ${fmt((s64.uf / 100) * s64.ubN, 3)} V (${fmt(s64.uf, 0)} %)`, 5) }
    else if (k.f) ghi("64N", "ĐANG TẮT", "grey", "Người học tắt chức năng sóng cơ bản để xem 59N dự phòng", 5)
    if (k.n59) { ds.push("59N"); ghi("59N", "KHỞI ĐỘNG", "amber", `Áp cuộn tam giác hở ${fmt(d.vTD, 2)} V ≥ ${fmt((s64.u59 / 100) * s64.ubTD, 2)} V (${fmt(s64.u59, 0)} %)`, 6) }
    const k3 = xet64(s64, d)
    if (k3.h3) { ds.push("64N hài bậc 3"); ghi("64N hài bậc 3", "KHỞI ĐỘNG", "amber", `|U3N + U3T| = ${fmt(k3.tong, 1)} % ≥ Beta × |U3N| = ${fmt(s64.beta * d.u3n, 1)} %`, 7) }
    if (!ds.length) { ghi("59N, 64N", "KHÔNG TÁC ĐỘNG", "grey", k3.khoa ? "Hài bậc 3 ở đầu cực quá nhỏ nên 64N hài bậc 3 bị khóa" : "Không chức năng nào phát hiện", 7); ketThuc(20, "Không phát hiện chạm đất ở vị trí này"); return }
    if (k.f && !m.tatF) cat("64N", s64.tf * 1000, ds.filter((c) => c !== "64N"), false)
    else if (k.n59) cat("59N", s64.t59 * 1000, ds.filter((c) => c !== "59N"), false)
    else {
      henLuc(s64.t3 * 1000, () => {
        ghi("64N hài bậc 3", "BÁO ALARM", "amber", `Hết ${fmt(s64.t3, 0)} s: chỉ báo, không cắt. Tổ máy vẫn phát; vận hành viên kiểm tra và xử lý theo quy trình`, s64.t3 * 1000)
        m.lampsOn.add("AL"); m.lampsOn.add("COI")
      })
      ketThuc(s64.t3 * 1000 + 20, "Chạm đất sát trung tính chỉ được báo động, tổ máy vẫn làm việc")
    }
  }

  /* Bơm thử kiểu hợp bộ: mỗi lần thử một chức năng như biên bản */
  const bom = () => {
    moi(); m.sc = false; m.dangChay = true; m.t0 = DH.bayGio()
    if (m.loai === "n59") {
      const u0 = (m.uTD / s64.ubTD) * 100; m.bom = { u0, u3n: 0, u3t: 0, gocT: 180 }
      ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm ${fmt(m.uTD, 2)} V vào cuộn tam giác hở (59N) = ${fmt(u0, 1)} % điện áp pha`, 0)
      if (u0 >= s64.u59) { ghi("59N", "KHỞI ĐỘNG", "amber", `≥ ${fmt((s64.u59 / 100) * s64.ubTD, 2)} V`, 5); cat("59N", s64.t59 * 1000, [], true) }
      else { ghi("59N", "KHÔNG TÁC ĐỘNG", "grey", `Dưới ngưỡng ${fmt((s64.u59 / 100) * s64.ubTD, 2)} V`, 5); m.dangChay = false }
    } else if (m.loai === "f") {
      const u0 = (m.uN / s64.ubN) * 100; m.bom = { u0, u3n: 0, u3t: 0, gocT: 180 }
      ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm ${fmt(m.uN, 2)} V vào TU trung tính (sóng cơ bản) = ${fmt(u0, 1)} % điện áp pha`, 0)
      if (u0 >= s64.uf) { ghi("64N", "KHỞI ĐỘNG", "amber", `≥ ${fmt((s64.uf / 100) * s64.ubN, 3)} V`, 5); cat("64N", s64.tf * 1000, [], true) }
      else { ghi("64N", "KHÔNG TÁC ĐỘNG", "grey", `Dưới ngưỡng ${fmt((s64.uf / 100) * s64.ubN, 3)} V`, 5); m.dangChay = false }
    } else {
      const u3n = (m.u3n / s64.ubN) * 100, u3t = (m.u3t / s64.ubT3) * 100
      m.bom = { u0: 0, u3n, u3t, gocT: m.gocT }
      const k = xet64(s64, { u0: 0, u3n, u3t, gocT: m.gocT })
      ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm hài bậc 3: U3N ${fmt(m.u3n, 3)} V ∠0° (${fmt(u3n, 2)} %), U3T ${fmt(m.u3t, 2)} V ∠${m.gocT}° (${fmt(u3t, 2)} %)`, 0)
      if (k.khoa) { ghi("64N hài bậc 3", "BỊ KHÓA", "grey", `U3T ${fmt(m.u3t, 2)} V < ${fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V (${fmt(s64.ut3blk, 0)} %)`, 5); m.dangChay = false; return }
      if (!k.h3) { ghi("64N hài bậc 3", "KHÔNG TÁC ĐỘNG", "grey", `|U3N + U3T| = ${fmt(k.tong, 2)} % < Beta × |U3N| = ${fmt(s64.beta * u3n, 2)} %`, 5); m.dangChay = false; return }
      ghi("64N hài bậc 3", "KHỞI ĐỘNG", "amber", `|U3N + U3T| = ${fmt(k.tong, 2)} % ≥ Beta × |U3N| = ${fmt(s64.beta * u3n, 2)} %`, 5)
      henLuc(s64.t3 * 1000, () => { ghi("64N hài bậc 3", "BÁO ALARM", "amber", "Chỉ báo, không cắt", s64.t3 * 1000); m.lampsOn.add("AL"); m.lampsOn.add("COI") })
      ketThuc(s64.t3 * 1000 + 20, "Thử xong phần hài bậc 3")
    }
  }
  const thoi = () => { dungPhat(); m.dangChay = false; ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm", DH.bayGio() - m.t0) }
  const nhap = (k: "uTD" | "uN" | "u3n" | "u3t" | "gocT", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) m[k] = k === "gocT" ? Math.max(-180, Math.min(180, Math.round(x))) : Math.max(0, Math.round(x * 1000) / 1000)
    ve()
  }
  const lamLai = () => { moi(); m.x = null; ve() }

  const d = m.x != null ? doLuong64(s64, m.x / 100) : null
  const k = d ? xet64(s64, d) : null
  const coDen = m.lampsOn.size > 0

  const oNhap = (k: "uTD" | "uN" | "u3n" | "u3t" | "gocT", nhanO: string, dvi: string, so: number) => (
    <label key={k} className="min-w-0 space-y-1">
      <span className="block truncate text-center text-[13px] text-muted-foreground">{nhanO}</span>
      <InputGroup className="h-9">
        <InputGroupInput key={k + m[k]} inputMode="decimal" disabled={m.dangChay} defaultValue={k === "gocT" ? String(m[k]) : fmt(m[k], so)} className="text-right font-mono tabular-nums"
          onBlur={(e) => nhap(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhap(k, (e.target as HTMLInputElement).value) }} />
        <InputGroupAddon align="inline-end" className="w-6 justify-start text-[13px] text-slate-600">{dvi}</InputGroupAddon>
      </InputGroup>
    </label>
  )

  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <h2 className="mr-2 border-r pr-4 text-[18px] leading-tight font-semibold">Bảo vệ chạm đất stato</h2>
          {BV.filter((b) => b.co).map((b) => (
            <Button key={b.id} title={`${b.ten} · ${b.moTa}`} size="sm" variant={b.id === "64S" ? "default" : "outline"} className="rounded-full" onClick={() => onDoiBV(b.id)}>
              <b>{b.ngan ?? b.ten}</b>
            </Button>
          ))}
          {BV.some((b) => !b.co) && <span className="text-[12px] text-muted-foreground">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>}
        </CardContent>
      </Card>

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0 xl:sticky xl:top-3">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={null} dv={dvA} suCo={null} onSuCo={() => {}} bv21 tenKC="64"
              cuon64={{ x: m.x, f: vp.f, n59: vp.n59, h3: vp.h3, khoa: false, onKeo: (p) => { if (m.dangChay) return; if (m.sc || m.events.length) moi(); m.x = p; ve() } }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm chạm đất</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="64S" />
            </div>
            <div className="space-y-1">
              {VI_TRI_MAU.map((x) => {
                const kq = ketQua(s64, x, m.tatF)
                return (
                  <button key={x} type="button" disabled={m.dangChay} onClick={() => chamDat(x)}
                    className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary disabled:opacity-60", m.sc && m.x === x && "border-primary bg-blue-50")}>
                    <span className={cn("flex h-6 min-w-11 shrink-0 items-center justify-center rounded-full border-2 px-1 font-mono text-[12px] font-bold tabular-nums", kq.cat ? "border-red-600 text-red-600" : "border-slate-400 text-slate-600")}>{x} %</span>
                    <span className="min-w-0 flex-1 truncate">{x <= 3 ? "Sát trung tính" : x === 100 ? "Ở đầu cực máy phát" : x === 50 ? "Giữa cuộn dây" : `Cách trung tính ${x} %`}</span>
                    <span className={cn("rounded px-1.5 py-0.5 text-[12px] font-semibold", kq.cat ? "bg-red-100 text-red-800" : kq.chu.startsWith("64N") ? "bg-amber-100 text-amber-900" : "bg-green-100 text-green-800")}>{kq.chu}</span>
                  </button>
                )
              })}
              <div className="flex items-center gap-2.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[14px]">
                <span className="min-w-0 flex-1 text-muted-foreground">{m.x != null ? <>Vị trí đang kéo: <b className="font-mono text-foreground">{m.x} %</b> · {ketQua(s64, m.x, m.tatF).chu}</> : "Kéo chấm đỏ trên cuộn dây hoặc trên đồ thị để chọn vị trí"}</span>
                <Button size="sm" disabled={m.dangChay || m.x == null} onClick={() => chamDat(m.x!)}>Chạm đất</Button>
              </div>
              <label className="flex items-center gap-2 pt-1 text-[13px] text-muted-foreground">
                <Checkbox checked={m.tatF} disabled={m.dangChay} onCheckedChange={(v) => { m.tatF = v === true; ve() }} />
                Tắt 64N sóng cơ bản (để thấy 59N dự phòng cắt sau {fmt(s64.t59, 0)} s)
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="overflow-x-auto border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              {d && k && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] tabular-nums">
                  <Badge className={cn("text-[13px]", MAU.blue)}>Chạm đất {m.x} %</Badge>
                  <span>Áp trung tính <b className="font-mono">{fmt(d.vN, 2)} V</b></span>
                  <span>Tam giác hở <b className="font-mono">{fmt(d.vTD, 2)} V</b></span>
                  <span>U3N <b className="font-mono">{fmt(d.v3n, 2)} V</b> · U3T <b className="font-mono">{fmt(d.v3t, 2)} V</b></span>
                  <span className="flex gap-1">
                    {([["64N", k.f && !m.tatF], ["59N", k.n59], ["Hài 3", k.h3]] as const).map(([t, on]) => <Badge key={t} className={on ? (t === "Hài 3" ? MAU.amber : MAU.red) : MAU.grey}>{t}</Badge>)}
                  </span>
                </div>
              )}
              <DoThi64 s={s64} x={m.x} onKeo={(p) => { if (m.dangChay) return; if (m.sc || m.events.length) moi(); m.x = p; ve() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h3 className="text-[16px] font-semibold">Bơm thử</h3>
                  <span className="text-[12px] text-muted-foreground">Hợp bộ thí nghiệm · phía thứ cấp · thử từng chức năng như biên bản</span>
                </div>
                <div className="inline-flex overflow-hidden rounded-lg border">
                  {([["f", "64N sóng cơ bản"], ["n59", "59N"], ["h3", "64N hài bậc 3"]] as const).map(([v, t]) => (
                    <button key={v} type="button" disabled={m.dangChay} onClick={() => { m.loai = v; ve() }}
                      className={cn("px-3 py-1 text-[13px] not-first:border-l", m.loai === v ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                  ))}
                </div>
                <div className="grid grid-cols-4 items-end gap-3">
                  {m.loai === "f" && oNhap("uN", "Áp TU trung tính", "V", 3)}
                  {m.loai === "n59" && oNhap("uTD", "Áp tam giác hở", "V", 2)}
                  {m.loai === "h3" && <>{oNhap("u3n", "U3N ∠0°", "V", 3)}{oNhap("u3t", "U3T", "V", 2)}{oNhap("gocT", "Góc U3T", "°", 0)}</>}
                  <div className={cn("min-w-0 space-y-1", m.loai !== "h3" && "col-start-4")}>
                    <span className="block truncate text-center text-[13px] text-muted-foreground">{m.dangChay && m.bom ? "Đang bơm" : "Chưa bơm"}</span>
                    <div className="flex gap-2">
                      {m.dangChay && m.bom && <Button variant="outline" className="h-9 flex-1" onClick={thoi}>Thôi</Button>}
                      <Button className="h-9 flex-1" disabled={m.dangChay} onClick={bom}>Bơm</Button>
                    </div>
                  </div>
                </div>
                <p className="text-[12px] text-muted-foreground">
                  {m.loai === "f" && <>Ngưỡng {fmt((s64.uf / 100) * s64.ubN, 3)} V ({fmt(s64.uf, 0)} % × {fmt(s64.ubN, 3)} V), {fmt(s64.tf, 1)} s. Biên bản: tác động {DIEM_BB64.f.doU}, {DIEM_BB64.f.doT}.</>}
                  {m.loai === "n59" && <>Ngưỡng {fmt((s64.u59 / 100) * s64.ubTD, 2)} V ({fmt(s64.u59, 0)} % × 63,5/√3 V), {fmt(s64.t59, 0)} s. Biên bản: tác động {DIEM_BB64.n59.doU}, {DIEM_BB64.n59.doT}.</>}
                  {m.loai === "h3" && <>U3T phải ≥ {fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V mới không khóa; báo sau {fmt(s64.t3, 0)} s. Biên bản: {DIEM_BB64.h3.doU}.</>}
                </p>
              </section>
              {d && m.x != null && <p className="text-[13px] leading-normal text-slate-600">
                <b className="text-slate-800">Chạm đất {m.x} %.</b> Trung tính H1 nối đất qua điện trở nên khi một pha chạm đất, dòng chạm đất rất nhỏ (87G không thấy) nhưng điện áp ở trung tính tăng lên đúng bằng {m.x} % điện áp pha.
                {k?.f ? ` Mức này vượt ngưỡng 64N sóng cơ bản ${fmt(s64.uf, 0)} %` : ` Mức này dưới ngưỡng ${fmt(s64.uf, 0)} %, sóng cơ bản không phát hiện được`}{k?.n59 ? ` và ngưỡng 59N ${fmt(s64.u59, 0)} %.` : "."}
                {k?.h3 ? " Hài bậc 3 ở trung tính tụt xuống, ở đầu cực tăng lên, nên 64N hài bậc 3 khởi động; phần này chỉ báo động." : " Hài bậc 3 hai đầu chưa lệch đủ để 64N hài bậc 3 tác động."}
              </p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                {LAMPS64.map((L) => {
                  const on = m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; m.lampsOn.delete("COI"); ghi("Người học", "XÁC NHẬN", "grey", "Tắt còi, đèn chuyển sáng cố định", DH.bayGio() - m.t0) }}>Xác nhận</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.dangChay} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu", DH.bayGio() - m.t0) }}>Giải trừ đèn</Button>
                <Button size="sm" disabled={!m.mo.size || coDen || m.dangChay} onClick={() => { m.mo = new Set(); m.cat = false; ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại MC 901, FCB (minh họa)", DH.bayGio() - m.t0) }}>Đóng lại các máy cắt</Button>
              </div>
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2). Tên đèn 59N và đèn báo hài bậc 3 là tên tạm, chờ xác nhận.</p>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Chức năng</TableHead><TableHead>Trị số</TableHead><TableHead>Thứ cấp</TableHead><TableHead>Thời gian · tác động</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>59N</TableCell><TableCell>3U0 ≥ {fmt(s64.u59, 0)} % UB/√3</TableCell><TableCell className="font-mono">{fmt((s64.u59 / 100) * s64.ubTD, 2)} V</TableCell><TableCell>{fmt(s64.t59, 0)} s · cắt GCB, FCB, dừng máy, báo</TableCell></TableRow>
                  <TableRow><TableCell>64N sóng cơ bản (UNFund&gt;)</TableCell><TableCell>{fmt(s64.uf, 0)} % UBtc/√3</TableCell><TableCell className="font-mono">{fmt((s64.uf / 100) * s64.ubN, 3)} V</TableCell><TableCell>{fmt(s64.tf, 1)} s · cắt GCB, FCB, dừng máy, báo</TableCell></TableRow>
                  <TableRow><TableCell>64N hài bậc 3</TableCell><TableCell>Beta {fmt(s64.beta, 2)}</TableCell><TableCell>|U3N + U3T| ≥ Beta × |U3N|</TableCell><TableCell>{fmt(s64.t3, 0)} s (t3rdH) · chỉ báo Alarm</TableCell></TableRow>
                  <TableRow><TableCell>UT3BlkLevel</TableCell><TableCell>{fmt(s64.ut3blk, 0)} %</TableCell><TableCell className="font-mono">{fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V</TableCell><TableCell>U3T nhỏ hơn thì khóa phần hài bậc 3</TableCell></TableRow>
                  <TableRow><TableCell>UN3rdH&lt;</TableCell><TableCell>{fmt(s64.un3, 0)} %</TableCell><TableCell className="font-mono">{fmt((s64.un3 / 100) * s64.ubN, 3)} V</TableCell><TableCell>Ghi theo tài liệu (điều kiện không khóa)</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                TU trung tính đặt trong rơ le 15750/100 V, UB 15800 V → điện áp pha cơ sở {fmt(s64.ubN, 3)} V. TU đầu cực cuộn tam giác hở 15750/63,5 V (59N); với hài bậc 3, ba cuộn nối tiếp nên tỷ số thực 15750/190,5 V → {fmt(s64.ubT3, 2)} V.
                Vùng phủ: 64N sóng cơ bản {vp.f[0]}–100 %, 59N {vp.n59[0]}–100 %, 64N hài bậc 3 0–{vp.h3[1]} % (với Beta = {fmt(s64.beta, 2)}, chạm đất trực tiếp).
                Hài bậc 3 lúc bình thường là ước lượng: tổng {fmt(s64.e3, 0)} % điện áp pha, trung tính chiếm {fmt(s64.a, 0)} %.
                Nguồn: {s64.nguon}.
              </p>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center gap-2 border-b py-3">
          <CardTitle className="text-[15px]">Nhật ký sự kiện</CardTitle>
          <div className="ml-2 flex flex-wrap gap-1.5">
            {NHOM_LOG.map(([kk, t]) => {
              const n = kk === "all" ? m.events.length : m.events.filter((e) => nhomEv(e) === kk).length
              return <Button key={kk} size="sm" variant={m.locLog === kk ? "default" : "outline"} className="h-7 rounded-full" onClick={() => { m.locLog = kk; ve() }}>
                {t}<span className="ml-1 rounded-full bg-black/10 px-1.5 text-[11px]">{n}</span></Button>
            })}
          </div>
          <div className="flex-1" />
          <Button size="sm" variant="outline" onClick={lamLai}><RotateCcw className="size-4" />Làm lại từ đầu</Button>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader><TableRow><TableHead className="w-28 pl-4">Thời gian (ms)</TableHead><TableHead className="w-40">Nguồn</TableHead><TableHead className="w-32">Sự kiện</TableHead><TableHead>Chi tiết</TableHead></TableRow></TableHeader>
            <TableBody>
              {(() => {
                const ds = m.events.filter((e) => m.locLog === "all" || nhomEv(e) === m.locLog)
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Chọn một điểm chạm đất hoặc bơm thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-4 font-mono">{fmt(e.t, 0)}</TableCell><TableCell>{e.src}</TableCell>
                    <TableCell><Badge className={MAU[e.cls]}>{e.ev}</Badge></TableCell>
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
