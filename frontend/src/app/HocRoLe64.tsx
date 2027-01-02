// Mô phỏng nguyên lý → Rơ le → 64S · Chạm đất stato (GĐ18): 59N + 64N (sóng cơ bản, hài bậc 3). Chỉ học trực quan.
import * as DH from "./dongHoAo"
import { useEffect, useReducer, useRef } from "react"
import { useTenBV } from "./tenBV"
import { RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { NutBom } from "./nutBom"
import { BV, TENMC, donVi, fmt, type TriSo } from "./roLe87"
import { DIEM_BB64, DIEM_NGOAI64, LAMPS64, VI_TRI_MAU, type DiemNgoai64, doLuong64, vungPhu64, xet64, type TriSo64 } from "./roLe64"
import { NutCheDo } from "./HocRoLe21"
import { MAU64, SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string }
type Loai = "n59" | "f" | "h3"
type M = {
  x: number | null // vị trí điểm đang xem / kéo (% từ trung tính)
  diem: DiemNgoai64 | null // chạm đất ngoài cuộn stato (③, TD91)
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

/* ---------- Đặc tuyến 64N hài bậc 3: mặt phẳng U3N – U3T (V thứ cấp, U3T ngược pha U3N) ---------- */
function MatPhangU3({ s, x, bomPt, onKeo }: { s: TriSo64; x: number | null; bomPt: { n: number; t: number } | null; onKeo: (p: number) => void }) {
  const W = 640, H = 400, L = 56, R = 18, T = 26, B = 44, w = W - L - R, h = H - T - B
  const A = (s.e3 / 100) * s.ubN, Bm = (s.e3 / 100) * s.ubT3 // hai đầu đường đi: chạm đất ở đầu cực (U3N lớn nhất) / ở trung tính (U3T lớn nhất)
  const xMax = Math.max(6, Math.ceil(A * 1.15)), yMax = Math.max(12, Math.ceil(Bm * 1.15))
  const px = (v: number) => L + (v / xMax) * w, py = (v: number) => T + h - (v / yMax) * h
  const k = s.ubT3 / s.ubN // quy đổi % pha → V giữa hai phía
  const kTren = (1 + s.beta) * k, kDuoi = Math.max(0, 1 - s.beta) * k
  const blk = (s.ut3blk / 100) * s.ubT3
  // vùng tác động phía trên: U3T ≥ kTren·U3N và U3T ≥ blk
  const xc = blk / kTren
  const vungTren = `M${px(0)} ${py(blk)} L${px(xc)} ${py(blk)} L${px(Math.min(xMax, yMax / kTren))} ${py(Math.min(yMax, xMax * kTren))} L${px(Math.min(xMax, yMax / kTren))} ${py(yMax)} L${px(0)} ${py(yMax)} Z`
  const keo = useRef(false)
  const doi = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    const vx = ((((e.clientX - b.left) / b.width) * W) - L) / w * xMax, vy = (T + h - ((e.clientY - b.top) / b.height) * H) / h * yMax
    // chiếu lên đường đi (0, Bm) → (A, 0): t là vị trí (0–1 tính từ trung tính)
    const dx = A, dy = -Bm, t = ((vx - 0) * dx + (vy - Bm) * dy) / (dx * dx + dy * dy)
    onKeo(Math.max(0, Math.min(100, Math.round(t * 100))))
  }
  const d = x != null ? doLuong64(s, x / 100) : null, bt = doLuong64(s, null)
  const pt = bomPt ?? (d ? { n: d.v3n, t: d.v3t } : null)
  const nhan = (xx: number, y: number, t: string, mau: string, anchor: "start" | "end" | "middle" = "start", dam = false) =>
    <text x={xx} y={y} textAnchor={anchor} fontSize={11.5} fontWeight={dam ? 600 : 400} fill={mau} stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{t}</text>
  const tick = (p: number) => ({ x: px((p / 100) * A), y: py((1 - p / 100) * Bm) })
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none bg-card" role="img" aria-label="Đặc tuyến 64N hài bậc 3 trên mặt phẳng U3N – U3T"
      onPointerDown={(e) => { if (bomPt) return; keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); doi(e) }}
      onPointerMove={(e) => { if (keo.current) doi(e) }} onPointerUp={() => { keo.current = false }}>
      {Array.from({ length: xMax + 1 }, (_, i) => i).map((v) => <g key={"x" + v}>
        <line x1={px(v)} y1={T} x2={px(v)} y2={T + h} stroke="var(--bd-luoi)" />
        <text x={px(v)} y={T + h + 15} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)">{v}</text></g>)}
      {Array.from({ length: Math.floor(yMax / 2) + 1 }, (_, i) => i * 2).map((v) => <g key={"y" + v}>
        <line x1={L} y1={py(v)} x2={L + w} y2={py(v)} stroke="var(--bd-luoi)" />
        <text x={L - 6} y={py(v) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)">{v}</text></g>)}
      <line x1={L} y1={T + h} x2={L + w} y2={T + h} stroke="var(--kt-94a3b8)" /><line x1={L} y1={T} x2={L} y2={T + h} stroke="var(--kt-94a3b8)" />
      <text x={L + w} y={H - 8} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">U3N – hài bậc 3 ở trung tính (V thứ cấp)</text>
      <text x={14} y={T + h / 2} transform={`rotate(-90 14 ${T + h / 2})`} textAnchor="middle" fontSize={12} fill="var(--bd-chu-truc)">U3T – hài bậc 3 ở đầu cực (V thứ cấp)</text>

      {/* vùng tác động và hai đường ranh giới */}
      <path d={vungTren} fill="var(--kt-7c3aed)" fillOpacity={0.1} />
      {kDuoi > 0 && <path d={`M${px(blk / kDuoi)} ${py(blk)} L${px(xMax)} ${py(blk)} L${px(xMax)} ${py(Math.min(yMax, xMax * kDuoi))} Z`} fill="var(--kt-7c3aed)" fillOpacity={0.1} />}
      <line x1={px(xc)} y1={py(blk)} x2={px(Math.min(xMax, yMax / kTren))} y2={py(Math.min(yMax, xMax * kTren))} stroke="var(--kt-7c3aed)" strokeWidth={2.5} />
      {kDuoi > 0 && <line x1={px(blk / kDuoi)} y1={py(blk)} x2={px(xMax)} y2={py(xMax * kDuoi)} stroke="var(--kt-7c3aed)" strokeWidth={2.5} />}
      <line x1={px(0)} y1={py(blk)} x2={px(xMax)} y2={py(blk)} stroke="var(--kt-64748b)" strokeDasharray="5 3" />
      {nhan(px(0) + 8, py(yMax) + 16, "Vùng 64N báo", "var(--kt-6d28d9)", "start", true)}
      {nhan(px(0) + 8, py(yMax) + 30, `(sau ${fmt(s.t3, 0)} s, không cắt)`, "var(--kt-6d28d9)")}
      {nhan(px((yMax * 0.78) / kTren) + 10, py(yMax * 0.78) + 4, `ranh giới U3T = ${fmt(kTren, 2)} × U3N (Beta ${fmt(s.beta, 2)})`, "var(--kt-6d28d9)", "start", true)}
      {nhan(px(xMax) - 6, py(blk) + 15, `U3T < ${fmt(blk, 3)} V (${fmt(s.ut3blk, 0)} %): khóa`, "var(--kt-475569)", "end")}

      {/* đường đi khi điểm chạm đất dịch từ trung tính (trên trái) ra đầu cực (dưới phải) */}
      <line x1={px(0)} y1={py(Bm)} x2={px(A)} y2={py(0)} stroke="var(--bd-diem)" strokeDasharray="2 4" strokeWidth={1.5} />
      {[0, 10, 20, 33, 70, 100].map((p) => { const q = tick(p); return <g key={p}>
        <circle cx={q.x} cy={q.y} r={2.5} fill="var(--kt-a16207)" />
        {nhan(q.x + 6, q.y - 5, `${p} %`, "var(--kt-a16207)")}</g> })}

      {/* điểm thử biên bản và điểm bình thường */}
      <circle cx={px(DIEM_BB64.h3.u3n)} cy={py(DIEM_BB64.h3.u3t)} r={5} fill="var(--kt-fff)" stroke="var(--bd-duong)" strokeWidth={2} />
      {nhan(px(DIEM_BB64.h3.u3n) + 8, py(DIEM_BB64.h3.u3t) + 16, "biên bản: 1,159 V; 4,43 V", "var(--kt-1d4ed8)")}
      <circle cx={px(bt.v3n)} cy={py(bt.v3t)} r={6} fill="var(--kt-16a34a)" stroke="var(--kt-15803d)" strokeWidth={1.5} />
      {nhan(px(bt.v3n) + 9, py(bt.v3t) + 4, `bình thường (ước lượng) ${fmt(bt.v3n, 2)} V; ${fmt(bt.v3t, 2)} V`, "var(--kt-15803d)", "start", true)}

      {pt && <g>
        <circle cx={px(Math.min(pt.n, xMax))} cy={py(Math.min(pt.t, yMax))} r={8} fill="var(--bd-diem)" stroke="var(--bd-diem)" strokeWidth={2} />
        {(() => { const qx = px(Math.min(pt.n, xMax)), trai = qx > L + 110
          return nhan(trai ? qx - 11 : qx + 11, py(Math.min(pt.t, yMax)) + (trai ? 4 : 18), bomPt ? "đang bơm" : `chạm đất ${x} %`, "var(--kt-92400e)", trai ? "end" : "start", true) })()}
      </g>}
    </svg>
  )
}

/* ---------- 64N sóng cơ bản và 59N: hai thước điện áp ---------- */
function ThuocAp({ s, vN, vTD, tatF }: { s: TriSo64; vN: number | null; vTD: number | null; tatF: boolean }) {
  // Thước chung theo % điện áp pha (0–100 %) để hai chức năng so được với nhau; số V thứ cấp ghi bên phải
  const hang = (ten: string, phu: string, v: number | null, coSo: number, nguongPt: number, mau: string, tat = false) => {
    const pt = v == null ? null : (v / coSo) * 100
    const vuot = pt != null && pt >= nguongPt && !tat
    return (
      <>
        <div className="min-w-0 whitespace-nowrap">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold"><span className="size-2.5 shrink-0 rounded-full" style={{ background: mau }} />{ten}{tat && <span className="font-normal text-muted-foreground">· đang tắt</span>}</div>
          <div className="t-ghichu pl-4">{phu}</div>
        </div>
        <div className="relative h-2 self-center rounded-full bg-muted">
          {pt != null && <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(pt, 100)}%`, background: vuot ? mau : "var(--kt-cbd5e1)" }} />}
          <div className="absolute -inset-y-1.5 w-0.5 rounded bg-slate-800" style={{ left: `${nguongPt}%` }} title={`Ngưỡng ${fmt(nguongPt, 0)} %`} />
        </div>
        <div className="whitespace-nowrap text-right leading-tight">
          <div className={cn("font-mono text-[13px] tabular-nums", vuot ? "font-semibold" : "text-muted-foreground")} style={vuot ? { color: mau } : undefined}>{v == null ? "—" : `${fmt(v, 2)} V`}</div>
        </div>
      </>
    )
  }
  return (
    <div className="rounded-lg border p-3">
      <h4 className="mb-2 truncate text-[13px] font-semibold" title="Thước theo % điện áp pha; vạch đen là ngưỡng">Sóng cơ bản · điện áp thứ tự không <span className="font-normal text-muted-foreground">(% điện áp pha)</span></h4>
      <div className="grid grid-cols-[auto_minmax(6rem,1fr)_auto] items-center gap-x-3 gap-y-2">
        {hang("64N sóng cơ bản", `TU trung tính · ${fmt(s.uf, 0)} % = ${fmt((s.uf / 100) * s.ubN, 3)} V · ${fmt(s.tf, 1)} s`, vN, s.ubN, s.uf, MAU64.f, tatF)}
        {hang("59N", `TU901 tam giác hở · ${fmt(s.u59, 0)} % = ${fmt((s.u59 / 100) * s.ubTD, 2)} V · ${fmt(s.t59, 0)} s`, vTD, s.ubTD, s.u59, MAU64.n59)}
      </div>
    </div>
  )
}

/* ---------- Trang 64S ---------- */
export function Trang64({ ts, s64, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s64: TriSo64; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ chạm đất stato")
  const ref = useRef<M>({
    x: null, diem: null, sc: false, dangChay: false, t0: 0, cat: false, events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", tatF: false,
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
      ghi(ai, "CẮT", "red", `Hết ${fmt(ai === "64N" ? s64.tf : s64.t59, 1)} s, cắt MC 901 (GCB), MC FCB, dừng máy`, ms)
      ;[ai === "64N" ? "64N" : "59N", "ET", "COI"].forEach((k) => m.lampsOn.add(k))
    })
    henLuc(ms + 60, () => { m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở", ms + 60) })
    henLuc(ms + 80, () => { m.mo.add("FCB"); ghi(TENMC.FCB, "MỞ", "green", laBom ? "Máy cắt đã mở" : "Mất kích từ, tổ máy dừng (shutdown)", ms + 80) })
    if (laBom) henLuc(ms + 85, () => ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm", ms + 85))
    else conLai.forEach((c, i) => henLuc(ms + 400 + i, () => ghi(c, "TRỞ VỀ", "green", "Kích từ đã cắt, điện áp máy phát giảm về 0", ms + 400 + i)))
    ketThuc(ms + 450, laBom ? "Hợp bộ đã ngừng" : "Tổ máy đã dừng, cách ly khỏi lưới")
  }

  /** Chạm đất pha A tại x % (tính từ trung tính) */
  const chamDat = (x: number, diem: DiemNgoai64 | null = null) => {
    moi(); m.x = x; m.diem = diem; m.sc = true; m.dangChay = true; m.t0 = DH.bayGio()
    const d = doLuong64(s64, x / 100), k = xet64(s64, d)
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", (diem
      ? `Chạm đất pha A ở ${DIEM_NGOAI64.find((v) => v.id === diem)!.ten.replace(/^./, (c) => c.toLowerCase())}: nối liền đầu cực máy phát qua MC 901 đang đóng, nên giống chạm đất 100 %`
      : `Chạm đất pha A tại ${x} % cuộn stato (tính từ trung tính)`) + (tatCa ? "" : " (chỉ xét 64S)"), 0)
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
      else { ghi("59N", "KHÔNG TÁC ĐỘNG", "grey", `Dưới ngưỡng ${fmt((s64.u59 / 100) * s64.ubTD, 2)} V`, 5) }
    } else if (m.loai === "f") {
      const u0 = (m.uN / s64.ubN) * 100; m.bom = { u0, u3n: 0, u3t: 0, gocT: 180 }
      ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm ${fmt(m.uN, 2)} V vào TU trung tính (sóng cơ bản) = ${fmt(u0, 1)} % điện áp pha`, 0)
      if (u0 >= s64.uf) { ghi("64N", "KHỞI ĐỘNG", "amber", `≥ ${fmt((s64.uf / 100) * s64.ubN, 3)} V`, 5); cat("64N", s64.tf * 1000, [], true) }
      else { ghi("64N", "KHÔNG TÁC ĐỘNG", "grey", `Dưới ngưỡng ${fmt((s64.uf / 100) * s64.ubN, 3)} V`, 5) }
    } else {
      const u3n = (m.u3n / s64.ubN) * 100, u3t = (m.u3t / s64.ubT3) * 100
      m.bom = { u0: 0, u3n, u3t, gocT: m.gocT }
      const k = xet64(s64, { u0: 0, u3n, u3t, gocT: m.gocT })
      ghi("Hợp bộ thí nghiệm", "BƠM", "blue", `Bơm hài bậc 3: U3N ${fmt(m.u3n, 3)} V ∠0° (${fmt(u3n, 2)} %), U3T ${fmt(m.u3t, 2)} V ∠${m.gocT}° (${fmt(u3t, 2)} %)`, 0)
      if (k.khoa) { ghi("64N hài bậc 3", "BỊ KHÓA", "grey", `U3T ${fmt(m.u3t, 2)} V < ${fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V (${fmt(s64.ut3blk, 0)} %)`, 5); return }
      if (!k.h3) { ghi("64N hài bậc 3", "KHÔNG TÁC ĐỘNG", "grey", `|U3N + U3T| = ${fmt(k.tong, 2)} % < Beta × |U3N| = ${fmt(s64.beta * u3n, 2)} %`, 5); return }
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
  const lamLai = () => { moi(); m.x = null; m.diem = null; ve() }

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
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "64S" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
            {BV.some((b) => !b.co) && <span className="text-[12px] text-muted-foreground">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>}
          </div>
          <Button size="sm" variant="outline" className="h-7 shrink-0" onClick={lamLai} title="Đưa sơ đồ, máy cắt, đồ thị và nhật ký về ban đầu"><RotateCcw className="size-4" />Làm lại</Button>
        </CardContent>
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        <Card className="gap-0 py-0">
          <CardContent className="px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={null} dv={dvA} suCo={null} onSuCo={() => {}} bv21 tenKC="64"
              cuon64={{ x: m.x, f: vp.f, n59: vp.n59, h3: vp.h3, khoa: false, onKeo: (p) => { if (m.dangChay) return; if (m.sc || m.events.length) moi(); m.x = p; m.diem = null; ve() } }}
              diem64={{ chon: m.sc ? m.diem : null, onChon: (id) => { if (!m.dangChay) chamDat(100, id) } }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm chạm đất</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="64S" />
            </div>
            <div className="flex items-center gap-2.5 rounded-lg border border-dashed px-2.5 py-1.5 text-[14px]">
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{m.x != null ? <>Vị trí đang kéo: <b className="font-mono text-foreground">{m.x} %</b> · {ketQua(s64, m.x, m.tatF).chu}</> : "Kéo chấm đỏ trên cuộn dây hoặc trên đồ thị để chọn vị trí"}</span>
              <Button size="sm" disabled={m.dangChay || m.x == null} onClick={() => chamDat(m.x!)}>Chạm đất</Button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {([
                ...VI_TRI_MAU.map((x) => ({ key: String(x), chip: `${x} %`, ten: x <= 3 ? "Sát trung tính" : x === 100 ? "Đầu cực máy phát" : x === 50 ? "Giữa cuộn dây" : x < 20 ? "Gần trung tính" : "Phần dưới cuộn", day: `Chạm đất cách trung tính ${x} %`, x, diem: null as DiemNgoai64 | null })),
                ...DIEM_NGOAI64.map((v) => ({ key: v.id, chip: v.ngan, ten: v.id === "3" ? "Thanh dẫn 15,75 kV" : "TD91 phía 15,75 kV", day: v.ten, x: 100, diem: v.id as DiemNgoai64 | null })),
              ]).map((o) => {
                const kq = ketQua(s64, o.x, m.tatF)
                const chon = m.sc && m.x === o.x && m.diem === o.diem
                return (
                  <button key={o.key} type="button" disabled={m.dangChay} onClick={() => chamDat(o.x, o.diem)} title={`${o.day} · ${kq.chu}`}
                    className={cn("flex h-9 min-w-0 items-center gap-2 rounded-lg border px-2 text-left text-[13px] hover:border-primary disabled:opacity-60", chon && "border-primary bg-blue-50")}>
                    <span className={cn("flex h-5.5 min-w-10 shrink-0 items-center justify-center rounded-full border-2 px-1 font-mono text-[11px] font-bold tabular-nums", kq.cat ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-600")}>{o.chip}</span>
                    <span className="min-w-0 flex-1 truncate">{o.ten}</span>{!kq.cat && <span className="shrink-0 text-[11px] text-amber-800">báo</span>}
                  </button>
                )
              })}
            </div>
            <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
              <Checkbox checked={m.tatF} disabled={m.dangChay} onCheckedChange={(v) => { m.tatF = v === true; ve() }} />
              Tắt 64N sóng cơ bản (để thấy 59N dự phòng cắt sau {fmt(s64.t59, 0)} s)
            </label>
            <p className="t-ghichu">Viền đỏ: cắt tổ máy · viền xám: chỉ báo động</p>
            {d && m.x != null && <p className="border-t pt-2 text-[13px] leading-normal text-slate-600">
                {m.diem && <><b className="text-slate-800">Chạm đất ở {DIEM_NGOAI64.find((v) => v.id === m.diem)!.ten.replace(/^./, (c) => c.toLowerCase())}.</b> Chỗ này nối liền với đầu cực máy phát qua MC 901 đang đóng, nên rơ le thấy giống hệt chạm đất ở đầu cực (100 %). </>}<b className="text-slate-800">Chạm đất {m.x} %.</b> Trung tính H1 nối đất qua điện trở nên khi một pha chạm đất, dòng chạm đất rất nhỏ (87G không thấy) nhưng điện áp ở trung tính tăng lên đúng bằng {m.x} % điện áp pha.
                {k?.f ? ` Mức này vượt ngưỡng 64N sóng cơ bản ${fmt(s64.uf, 0)} %` : ` Mức này dưới ngưỡng ${fmt(s64.uf, 0)} %, sóng cơ bản không phát hiện được`}{k?.n59 ? ` và ngưỡng 59N ${fmt(s64.u59, 0)} %.` : "."}
                {k?.h3 ? " Hài bậc 3 ở trung tính tụt xuống, ở đầu cực tăng lên, nên 64N hài bậc 3 khởi động; phần này chỉ báo động." : " Hài bậc 3 hai đầu chưa lệch đủ để 64N hài bậc 3 tác động."}
              </p>}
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
              {d && k && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] tabular-nums">
                  <Badge className={cn("text-[13px]", MAU.blue)}>{m.diem ? `Chạm đất ${m.diem === "3" ? "điểm 3" : "TD91"}` : `Chạm đất ${m.x} %`}</Badge>
                  <span className="whitespace-nowrap text-muted-foreground">Hài bậc 3: U3N <b className="font-mono text-foreground">{fmt(d.v3n, 2)} V</b> · U3T <b className="font-mono text-foreground">{fmt(d.v3t, 2)} V</b></span>
                  <span className="ml-auto flex gap-1">
                    {([["64N", k.f && !m.tatF, "border-red-300 bg-red-100 text-red-700"], ["59N", k.n59, "border-orange-300 bg-orange-100 text-orange-700"], ["Hài 3", k.h3, "border-violet-300 bg-violet-100 text-violet-700"]] as const).map(([t, on, mau]) => <Badge key={t} className={on ? mau : MAU.grey}>{t}</Badge>)}
                  </span>
                </div>
              )}
              <ThuocAp s={s64} tatF={m.tatF} vN={m.bom && m.loai === "f" ? m.uN : m.bom ? null : d?.vN ?? null} vTD={m.bom && m.loai === "n59" ? m.uTD : m.bom ? null : d?.vTD ?? null} />
              <div className="rounded-lg border p-3 pb-1">
                <h4 className="truncate text-[13px] font-semibold">Biểu đồ sóng hài bậc 3 <span className="font-normal text-muted-foreground">(64N hài bậc 3 · V thứ cấp)</span></h4>
                <MatPhangU3 s={s64} x={m.bom ? null : m.x} bomPt={m.bom && m.loai === "h3" ? { n: m.u3n, t: m.u3t } : null}
                  onKeo={(p) => { if (m.dangChay) return; if (m.sc || m.events.length) moi(); m.x = p; ve() }} />
              </div>

              <section className="space-y-3 border-t pt-4">
                <div className="flex flex-wrap items-baseline gap-x-3">
                  <h3 className="text-[16px] font-semibold">Bơm thử</h3>
                  <span className="text-[12px] text-muted-foreground">Hợp bộ thí nghiệm · phía thứ cấp · thử từng chức năng</span>
                </div>
                <div className="grid grid-cols-3 overflow-hidden rounded-lg border" role="radiogroup" aria-label="Chức năng thử">
                  {([
                    ["f", "64N sóng cơ bản", `${fmt((s64.uf / 100) * s64.ubN, 3)} V · ${fmt(s64.tf, 1)} s`],
                    ["n59", "59N", `${fmt((s64.u59 / 100) * s64.ubTD, 2)} V · ${fmt(s64.t59, 0)} s`],
                    ["h3", "64N hài bậc 3", `khóa dưới ${fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V · ${fmt(s64.t3, 0)} s`],
                  ] as const).map(([v, t, mo]) => (
                    <button key={v} type="button" role="radio" aria-checked={m.loai === v} disabled={m.dangChay} onClick={() => { m.loai = v; ve() }}
                      className={cn("px-2 py-1.5 text-center not-first:border-l disabled:opacity-60", m.loai === v ? "bg-primary text-primary-foreground" : "bg-background hover:bg-muted")}>
                      <span className="block text-[13px] font-semibold">{t}</span>
                      <span className={cn("block text-[11px] tabular-nums", m.loai === v ? "text-primary-foreground/80" : "text-muted-foreground")}>{mo}</span>
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-4 items-end gap-3">
                  {m.loai === "f" && oNhap("uN", "Áp TU trung tính", "V", 3)}
                  {m.loai === "n59" && oNhap("uTD", "Áp tam giác hở", "V", 2)}
                  {m.loai !== "h3" && (() => {
                    const bb = m.loai === "f" ? DIEM_BB64.f : DIEM_BB64.n59
                    return (
                      <div className="col-span-2 min-w-0 space-y-1">
                        <span className="block truncate text-center text-[13px] text-muted-foreground">Theo biên bản</span>
                        <button type="button" disabled={m.dangChay} title="Lấy trị số biên bản vào ô nhập"
                          onClick={() => { if (m.loai === "f") m.uN = DIEM_BB64.f.u; else m.uTD = DIEM_BB64.n59.u; ve() }}
                          className="flex h-9 w-full items-center justify-center rounded-md border border-dashed text-[13px] tabular-nums text-slate-700 hover:bg-muted disabled:opacity-60">
                          tác động {bb.doU} · {bb.doT}</button>
                      </div>
                    )
                  })()}
                  {m.loai === "h3" && <>{oNhap("u3n", "U3N ∠0°", "V", 3)}{oNhap("u3t", "U3T", "V", 2)}{oNhap("gocT", "Góc U3T", "°", 0)}</>}
                  <div className="min-w-0 space-y-1">
                    <span className="block truncate text-center text-[13px] text-muted-foreground">{m.dangChay && m.bom ? "Đang bơm" : "Chưa bơm"}</span>
                    <div className="flex gap-2">
                      <NutBom className="h-9 flex-1" dang={m.dangChay && !!m.bom} disabled={m.dangChay} onBom={bom} onDung={thoi} />
                    </div>
                  </div>
                </div>
                {m.loai === "h3" && <p className="text-[12px] text-muted-foreground">Biên bản: {DIEM_BB64.h3.doU}.</p>}
              </section>
              <details className="group rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                <summary className="cursor-pointer list-none font-semibold select-none"><span className="inline-block transition-transform group-open:rotate-90">▸</span> Cách đọc đặc tuyến</summary>
                <ol className="mt-1 list-decimal space-y-1 pl-5">
                  <li>Máy phát đang chạy luôn sinh ra một ít điện áp hài bậc 3, chia ra hai đầu cuộn dây: <b>U3N</b> ở trung tính (trục ngang) và <b>U3T</b> ở đầu cực (trục đứng). Bình thường hai phần xấp xỉ nhau: chấm xanh lá.</li>
                  <li>Chạm đất sát trung tính thì trung tính bị ghim xuống đất: U3N tụt gần về 0, hài bậc 3 dồn sang đầu cực nên U3T tăng. Rơ le so hai đầu với nhau: U3T lớn hơn {fmt((1 + s64.beta) * s64.ubT3 / s64.ubN, 2)} lần U3N (cạnh xiên) và U3T từ {fmt((s64.ut3blk / 100) * s64.ubT3, 3)} V trở lên (cạnh ngang) thì chấm vào <b>vùng tím</b>: báo sau {fmt(s64.t3, 0)} s, không cắt.</li>
                  <li>Đường chấm nâu cho biết chạm đất ở mỗi vị trí thì chấm rơi vào đâu: từ 0 đến khoảng {vp.h3[1]} % (gần trung tính) nằm trong vùng tím; xa hơn thì điện áp trung tính đủ lớn để 64N sóng cơ bản (thước phía trên) cắt. Hai chức năng gối lên nhau nên phủ cả 100 % cuộn dây.</li>
                </ol>
              </details>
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
              <p className="text-[12px] text-muted-foreground">Đèn báo tại máy tính phòng CCR và tại LCU1(2).</p>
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
                TU trung tính đặt trong rơ le 15750/100 V, UB 15800 V → điện áp pha cơ sở {fmt(s64.ubN, 3)} V. TU901 cuộn tam giác hở 15750/63,5 V (59N); với hài bậc 3, ba cuộn nối tiếp nên tỷ số thực 15750/190,5 V → {fmt(s64.ubT3, 2)} V.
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
          <CardTitle className="t-the">Nhật ký sự kiện</CardTitle>
          <div className="ml-2 flex flex-wrap gap-1.5">
            {NHOM_LOG.map(([kk, t]) => {
              const n = kk === "all" ? m.events.length : m.events.filter((e) => nhomEv(e) === kk).length
              return <Button key={kk} size="sm" variant={m.locLog === kk ? "default" : "outline"} className="h-7 rounded-full" onClick={() => { m.locLog = kk; ve() }}>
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
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Chọn một điểm chạm đất hoặc bơm thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i} className={hangSuKien(e.ev)}>
                    <TableCell className="text-center font-mono tabular-nums text-(--chu-phu)"><span className="inline-block w-14 text-right">{fmt(e.t, 0)}</span></TableCell><TableCell className="whitespace-normal">{e.src}</TableCell>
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
}
