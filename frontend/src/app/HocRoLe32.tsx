// Mô phỏng nguyên lý → Rơ le bảo vệ → 32 · Công suất ngược (GĐ19, F75–F78). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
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
import { LAMPS32, NGUOC9, T_GIAM, TAI32, dat32, donVi32, pq8, tQua8, tinh32, type DV32, type DonVi32, type TriSo32 } from "./roLe32"
import { NutCheDo } from "./HocRoLe21"
import { SoDo } from "./HocRoLeHinh"
import { NhanSuKien, hangSuKien } from "./nhanSuKien"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi32) => string) }
type PQ = { p: number; q: number } // MW, Mvar sơ cấp
type M = {
  dv: DV32; sc: string | null; pq: PQ | null; I: number; U: number; goc: number; pn: number
  dangChay: boolean; t0: number; cat: boolean; events: Ev[]; lampsOn: Set<string>; ack: boolean; mo: Set<string>; locLog: string
  vao: number | null; khung: "auto" | "rong" | "hep"
}
const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm"], ["bv", "Bảo vệ"], ["mc", "Máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "THÔI BƠM", "NGỪNG BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : e.ev === "MỞ" ? "mc" : "bv"
const rad = (d: number) => (d * Math.PI) / 180
const SU_CO_8 = "Cánh hướng đóng (mất nước vào tua bin) trong khi MC 901 còn đóng"
const SU_CO_9 = "Công suất ngược thoáng qua khi hòa lưới"

/* ---------- Mặt phẳng công suất P–Q (vẽ theo MW, Mvar sơ cấp; nhãn theo đơn vị đang chọn) ---------- */
function MatPhang32({ s, pq, duong, xem, dv, hep, onKeo }: {
  s: TriSo32; pq: PQ | null; duong: PQ[]; xem: boolean; dv: DonVi32; hep: boolean; onKeo: (p: PQ) => void
}) {
  const c = tinh32(s)
  const [xmin, xmax, ymin, ymax] = hep ? [-8, 8, -5, 5] : [-30, 190, -40, 80]
  const W = 640, H = hep ? 360 : 380, scX = W / (xmax - xmin), scY = H / (ymax - ymin)
  const px = (p: number) => (p - xmin) * scX, py = (q: number) => (ymax - q) * scY
  const buoc = hep ? 2 : 20
  const vX: number[] = [], vY: number[] = []
  for (let a = Math.ceil(xmin / buoc) * buoc; a <= xmax; a += buoc) if (a) vX.push(a)
  for (let a = Math.ceil(ymin / buoc) * buoc; a <= ymax; a += buoc) if (a) vY.push(a)
  const nhan = (a: number) => fmt(a * dv.k, dv.k === 1 ? 0 : 1)
  const keo = useRef(false)
  const toPQ = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    onKeo({ p: ((e.clientX - b.left) / b.width) * W / scX + xmin, q: ymax - ((e.clientY - b.top) / b.height) * H / scY })
  }
  const kep = (x: number, y: number) => ({ x: Math.min(W - 10, Math.max(10, x)), y: Math.min(H - 10, Math.max(10, y)) })
  const xT = px(-c.pTrip)
  const tai = kep(px(TAI32.p), py(TAI32.q)), taiNgoai = px(TAI32.p) > W - 10 || py(TAI32.q) < 10
  const path = duong.map((d) => kep(px(d.p), py(d.q))).map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ")
  const dot = pq ? { ...kep(px(pq.p), py(pq.q)), ngoai: px(pq.p) < 10 || px(pq.p) > W - 10 || py(pq.q) < 10 || py(pq.q) > H - 10 } : null
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full touch-none select-none rounded-lg border bg-card" role="img" aria-label="Mặt phẳng công suất P–Q của bảo vệ công suất ngược"
      onPointerDown={(e) => { keo.current = true; e.currentTarget.setPointerCapture(e.pointerId); toPQ(e) }}
      onPointerMove={(e) => { if (keo.current) toPQ(e) }} onPointerUp={() => { keo.current = false }}>
      {/* Vùng cắt: bên trái đường thẳng đứng P = −ngưỡng */}
      <rect x={0} y={0} width={Math.max(0, xT)} height={H} fill="var(--bd-vung-cat)" />
      {vX.map((a) => <g key={"x" + a}>
        <line x1={px(a)} y1={0} x2={px(a)} y2={H} stroke="var(--bd-luoi)" />
        <text x={px(a)} y={py(0) + 14} textAnchor="middle" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      {vY.map((a) => <g key={"y" + a}>
        <line x1={0} y1={py(a)} x2={W} y2={py(a)} stroke="var(--bd-luoi)" />
        <text x={px(0) - 6} y={py(a) + 4} textAnchor="end" fontSize={11} fill="var(--bd-chu-truc)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">{nhan(a)}</text>
      </g>)}
      <line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke="var(--kt-94a3b8)" />
      <line x1={px(0)} y1={0} x2={px(0)} y2={H} stroke="var(--kt-94a3b8)" />
      <text x={W - 8} y={py(0) - 6} textAnchor="end" fontSize={12} fill="var(--bd-chu-truc)">P ({dv.ten})</text>
      <text x={px(0) + 6} y={14} fontSize={12} fill="var(--bd-chu-truc)">Q ({dv.tenQ})</text>
      <text x={W - 8} y={H - 10} textAnchor="end" fontSize={12} fill="var(--kt-0f766e)">Phát công suất lên lưới →</text>
      <text x={8} y={H - 10} fontSize={12} fill="var(--kt-9a3412)">← Nhận công suất từ lưới</text>

      {/* Đặc tính 32: đường thẳng đứng */}
      <line x1={xT} y1={0} x2={xT} y2={H} stroke="var(--bd-duong)" strokeWidth={3} />
      <text x={xT - 6} y={hep ? 22 : 36} textAnchor="end" fontSize={12} fontWeight={600} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">Vùng cắt 32</text>
      <text x={xT - 6} y={hep ? 38 : 52} textAnchor="end" fontSize={11} fill="var(--bd-chu-cat)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">sau {fmt(s.t, 1)} s</text>
      <text x={xT + 6} y={hep ? 22 : py(0) + 32} fontSize={12} fontWeight={600} fill="var(--bd-duong)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">P = −{dv.P(c.pTrip)} ({fmt(s.pct, 1)} % SB)</text>

      {/* Đường đi (tình huống ⑧, ⑨) */}
      {path && <path d={path} fill="none" stroke="var(--bd-diem)" strokeWidth={2} strokeDasharray="5 4" opacity={0.6} />}
      {/* Điểm làm việc bình thường */}
      <g>
        <circle cx={tai.x} cy={tai.y} r={6} fill={pq ? "var(--kt-fff)" : "var(--kt-16a34a)"} stroke="var(--kt-16a34a)" strokeWidth={2} />
        <text x={tai.x - 10} y={tai.y < 30 ? tai.y + 16 : tai.y - 10} textAnchor="end" fontSize={11} fill="var(--bd-chu-ham)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">
          Làm việc bình thường · 170 MW{taiNgoai ? " (ngoài khung →)" : ""}</text>
      </g>
      {dot && (
        <g>
          <circle cx={dot.x} cy={dot.y} r={8} fill="var(--bd-diem)" fillOpacity={xem ? 0.45 : 1} stroke="var(--bd-diem)" strokeWidth={2} strokeDasharray={xem ? "3 2" : undefined} />
          {dot.ngoai && <text x={dot.x - 12} y={dot.y + 18} textAnchor="end" fontSize={12} fill="var(--bd-diem)" stroke="var(--bd-vien-chu)" strokeWidth={3} paintOrder="stroke">P = {dv.P(pq!.p)} (ngoài khung)</text>}
        </g>
      )}
    </svg>
  )
}

/* ---------- Trang 32 ---------- */
export function Trang32({ ts, s21, s32, onDoiBV, tatCa, onTatCa }: {
  ts: TriSo; s21: TriSo21; s32: TriSo32; onDoiBV: (id: string) => void; tatCa: boolean; onTatCa: (v: boolean) => void
}) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  useTenBV("Bảo vệ công suất ngược")
  const c = tinh32(s32)
  const ref = useRef<M>({
    dv: "so", sc: null, pq: null, I: 0.1, U: 10.233, goc: 180, pn: 5, dangChay: false, t0: 0, cat: false,
    events: [], lampsOn: new Set(), ack: false, mo: new Set(), locLog: "all", vao: null, khung: "auto",
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  const dongHo = useRef<number | null>(null)
  const henCat = useRef<number | null>(null) // hẹn giờ cắt của 32, hủy riêng khi trở về
  const dungPhat = () => { hen.current.forEach(DH.huy); hen.current = []; if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null } }
  useEffect(() => () => dungPhat(), [])
  const dv = donVi32(m.dv, s32)
  const dvA = donVi("so", ts)
  const S87 = { g: ts.g, t: ts.t }
  const fault = FAULTS.find((f) => f.id === m.sc) ?? null

  const moi = () => { dungPhat(); m.events = []; m.lampsOn = new Set(); m.ack = false; m.mo = new Set(); m.cat = false; m.dangChay = false; m.vao = null }
  const ghi = (src: string, ev: string, cls: Cls, det: Ev["det"], t?: number) => { m.events.push({ t: t ?? (m.events.length ? m.events[m.events.length - 1].t + 1 : 0), src, ev, cls, det }); ve() }
  const henLuc = (ms: number, f: () => void) => { const id = DH.hen(() => { f(); ve() }, ms); hen.current.push(id); return id }
  const bayGio = () => DH.bayGio() - m.t0

  /* 32 cắt: chỉ MC 901; FCB vẫn đóng, tổ máy về không tải có kích từ (người dùng xác nhận 25/12/2026) */
  const cat32 = () => {
    m.cat = true
    ghi("32", "CẮT", "red", `Hết thời gian trễ ${fmt(s32.t, 1)} s, phát lệnh cắt MC 901`, bayGio())
    ;["A", "B", "GCB", "COI"].forEach((k) => m.lampsOn.add(k))
    henLuc(65, () => {
      m.mo.add("901"); ghi(TENMC["901"], "MỞ", "green", "Máy cắt đã mở; tổ máy tách khỏi lưới, về không tải có kích từ, MC FCB vẫn đóng", bayGio())
      if (dongHo.current) { DH.huy(dongHo.current); dongHo.current = null }
      if (!m.sc) henLuc(5, () => ghi("Hợp bộ thí nghiệm", "NGỪNG BƠM", "blue", "Nhận tín hiệu cắt, hợp bộ tự ngừng bơm dòng, áp", bayGio()))
      else m.pq = { p: 0, q: 0 }
      m.dangChay = false
    })
  }
  /* Theo dõi điểm P–Q mỗi bước: vào vùng thì khởi động và hẹn cắt, ra khỏi vùng trước khi hết giờ thì trở về */
  const xet = (pq: PQ) => {
    if (m.cat) return
    const trong = dat32(s32, -pq.p)
    if (trong && m.vao == null) {
      m.vao = bayGio()
      ghi("32", "KHỞI ĐỘNG", "amber", (d) => `Công suất ngược ${d.P(-pq.p)} ≥ ngưỡng ${d.P(c.pTrip)}, bắt đầu đếm ${fmt(s32.t, 1)} s`, m.vao)
      henCat.current = henLuc(s32.t * 1000, () => { if (m.vao != null) cat32() })
    } else if (!trong && m.vao != null) {
      DH.huy(henCat.current); henCat.current = null
      ghi("32", "TRỞ VỀ", "green", `Công suất ngược hết trước ${fmt(s32.t, 1)} s`, bayGio()); m.vao = null
    }
  }
  const ghiTatCa = () => {
    if (!tatCa) return
    ghi("87G, 87T, 87GT", "KHÔNG TÁC ĐỘNG", "grey", "Không có dòng so lệch", 1)
    ghi("21, 40, 78", "KHÔNG TÁC ĐỘNG", "grey", "Tổng trở nhìn từ máy phát vẫn lớn, kích từ bình thường, không trượt cực", 2)
  }

  /* Tình huống ⑧: cánh hướng đóng, công suất giảm đều về −Pngược rồi giữ (thời gian thật) */
  const chon8 = () => {
    moi(); m.sc = "8"; m.pq = pq8(0, m.pn); m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_8}; công suất giảm từ 170 MW xuống −${fmt(m.pn, 2)} MW trong ${T_GIAM} s` + (tatCa ? "" : " (chỉ xét 32)"), 0)
    ghiTatCa()
    dongHo.current = DH.lap(() => {
      const t = bayGio() / 1000
      if (!m.cat) { m.pq = pq8(t, m.pn); xet(m.pq) }
      if (t > T_GIAM + 1.5 && m.vao == null && !m.cat) {
        ghi("32", "KHÔNG TÁC ĐỘNG", "grey", (d) => `Công suất ngược ${d.P(m.pn)} nhỏ hơn ngưỡng ${d.P(c.pTrip)}: tổ máy vẫn chạy động cơ, 32 không cắt`, bayGio())
        ghi("Mô phỏng", "KẾT THÚC", "grey", "Kết thúc mô phỏng", bayGio())
        dungPhat(); m.dangChay = false
      }
      ve()
    }, 50)
  }
  /* Tình huống ⑨: công suất ngược −5 MW chỉ 0,3 s (dao động khi hòa lưới) rồi về +10 MW */
  const chon9 = () => {
    moi(); m.sc = "9"; m.pq = { p: 0, q: 0 }; m.t0 = DH.bayGio(); m.dangChay = true
    ghi("Mô phỏng", "SỰ CỐ", "redsolid", `${SU_CO_9}: công suất ngược ${fmt(NGUOC9.p, 1)} MW trong ${fmt(NGUOC9.t, 1)} s rồi tổ máy nhận tải ${NGUOC9.sau} MW` + (tatCa ? "" : " (chỉ xét 32)"), 0)
    ghiTatCa()
    henLuc(100, () => { m.pq = { p: -NGUOC9.p, q: 0 }; xet(m.pq) })
    henLuc(100 + NGUOC9.t * 1000, () => { m.pq = { p: NGUOC9.sau, q: 0 }; xet(m.pq) })
    henLuc(100 + NGUOC9.t * 1000 + 400, () => { ghi("Mô phỏng", "KẾT THÚC", "grey", "Công suất ngược ngắn hơn thời gian trễ nên 32 không cắt", bayGio()); m.dangChay = false })
  }

  /* Ngắn mạch ①–⑤: 32 không tác động; chế độ Tất cả bảo vệ thì 87, bảo vệ đường dây và 21 làm việc như các trang trước */
  const chonNganMach = (f: Fault) => {
    moi(); m.sc = f.id; m.pq = null
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: f.ten + (tatCa ? "" : " (chỉ xét 32)") }]
    ds.push({ t: 5, src: "32", ev: "KHÔNG TÁC ĐỘNG", cls: "grey", det: "Khi ngắn mạch, máy phát vẫn đẩy công suất ra (P dương) hoặc áp sụt thấp: 32 chỉ phát hiện máy phát nhận công suất ngược kéo dài" })
    if (tatCa) {
      const z = Z_SC[f.id], k = tinhSuCo(S87, f, 1), v = vung21(s21, z.m)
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
      ds.push({ t: (xoa ?? 40) + 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "32 không tác động với ngắn mạch" })
    } else ds.push({ t: 6, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "32 chỉ phát hiện công suất ngược, không phát hiện ngắn mạch" })
    ds.sort((a, b) => a.t - b.t); ve()
    ds.forEach((e) => henLuc(e.t * 14, () => { m.events.push(e); if (e.ev === "MỞ") m.mo.add(e.src === TENMC.FCB ? "FCB" : e.src.replace("MC ", "")) }))
  }

  /* Bơm thử kiểu hợp bộ thí nghiệm (3 pha cân bằng, dòng ở góc 0°, áp lệch "góc" so với dòng), thời gian chạy thật */
  const vaBom = () => ({ p: 3 * m.U * m.I * Math.cos(rad(m.goc)), q: 3 * m.U * m.I * Math.sin(rad(m.goc)) })
  const pqBom = (): PQ => { const v = vaBom(); return { p: v.p * c.k, q: v.q * c.k } }
  const biKhoa = () => m.I < c.iKhoa || m.U < c.uKhoa
  const bom = () => {
    const pq = pqBom()
    moi(); m.sc = null; m.pq = pq; m.t0 = DH.bayGio()
    ghi("Hợp bộ thí nghiệm", "BƠM", "blue", (d) => `Bơm 3 pha I = ${fmt(m.I, 3)} A ∠0°, U = ${fmt(m.U, 3)} V ∠${m.goc}° → P = 3·U·I·cos φ = ${fmt(vaBom().p, 3)} VA (${d.P(pq.p)})`, 0)
    // không tác động thì hợp bộ vẫn bơm cho đến khi người học bấm dừng
    if (biKhoa()) { m.dangChay = true; ghi("32", "KHÔNG TÁC ĐỘNG", "grey", `Bị khóa: ${m.I < c.iKhoa ? `dòng ${fmt(m.I, 3)} A < ${fmt(c.iKhoa, 4)} A` : `áp ${fmt(m.U, 2)} V < ${fmt(c.uKhoa, 2)} V`} (${s32.khoa} % định mức)`, 5); return }
    if (!dat32(s32, -pq.p)) { m.dangChay = true; ghi("32", "KHÔNG TÁC ĐỘNG", "grey", `Công suất ngược ${fmt(Math.max(0, -vaBom().p), 3)} VA nhỏ hơn ngưỡng ${fmt(c.vaTrip, 2)} VA`, 5); return }
    m.dangChay = true; m.vao = 5
    ghi("32", "KHỞI ĐỘNG", "amber", "Đạt ngưỡng công suất ngược, bắt đầu đếm thời gian", 5)
    dongHo.current = DH.lap(ve, 100)
    henLuc(s32.t * 1000, cat32)
  }
  const thoi = () => {
    const chuaCat = m.dangChay && !m.cat && m.vao != null
    dungPhat(); m.dangChay = false
    if (m.sc) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định cánh hướng mở lại, tổ máy phát công suất trở lại", bayGio())
    else ghi("Hợp bộ thí nghiệm", "THÔI BƠM", "blue", "Ngừng bơm dòng, áp", bayGio())
    if (chuaCat) ghi("32", "TRỞ VỀ", "green", "Trở về trước khi hết thời gian trễ", bayGio())
    m.vao = null
  }
  const nhap = (k: "I" | "U" | "goc", t: string) => {
    const x = parseFloat(t.replace(",", "."))
    if (Number.isFinite(x)) { m[k] = k === "goc" ? Math.max(-180, Math.min(180, Math.round(x))) : Math.max(0, Math.round(x * 1000) / 1000); m.sc = null; m.pq = null }
    ve()
  }
  const DIEM = [
    { ten: "Biên bản", I: 0.1, U: 10.233, goc: 180, g: "Bơm 0,1 A, 10,233 V ∠180° (biên bản đo tác động 10,2 V, 0,533 s)" },
    { ten: "Dưới ngưỡng", I: 0.1, U: 10.15, goc: 180, g: "10,15 V: 3,05 VA < 3,07 VA, không tác động" },
    { ten: "1 A", I: 1, U: 1.023, goc: 180, g: "Phiếu chỉnh định: I = 1 A thì U = 1,023 V" },
    { ten: "Áp < 5 %", I: 1, U: 3, goc: 180, g: "3 V < 5 % áp định mức (3,18 V): bị khóa dù công suất ngược 9 VA" },
  ]
  const chonDiem = (d: typeof DIEM[number]) => { if (m.dangChay) return; m.I = d.I; m.U = d.U; m.goc = d.goc; m.sc = null; m.pq = null; ve() }
  const lamLai = () => { moi(); m.sc = null; m.pq = null; ve() }

  const xemTruoc = !m.dangChay && !m.sc && !m.pq
  const pq = m.pq ?? (m.sc ? null : pqBom())
  const trong = pq ? dat32(s32, -pq.p) : null
  const demVao = m.vao != null && m.dangChay ? (bayGio() - m.vao) / 1000 : null
  const coDen = m.lampsOn.size > 0
  const dong = fault ? { tt: { v: fault.n[0], len: true }, bom: false } : null
  const tq8 = tQua8(s32, m.pn)
  const duong = m.sc === "8" ? Array.from({ length: 41 }, (_, i) => pq8((i / 40) * T_GIAM, m.pn)) : m.sc === "9" ? [{ p: 0, q: 0 }, { p: -NGUOC9.p, q: 0 }, { p: NGUOC9.sau, q: 0 }] : []
  // Khung tự chọn: gần ngưỡng thì phóng to, còn lại toàn cảnh; người học bấm nút thì giữ theo ý
  const hep = m.khung === "hep" || (m.khung === "auto" && (pq ? Math.abs(pq.p) < 12 && Math.abs(pq.q) < 6 : false))

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-3">
      <Card className="gap-0 py-0">
        <CardContent className="flex items-start gap-x-3 gap-y-2 px-4 py-2.5">
          <div className="flex min-w-0 flex-1 basis-[280px] flex-wrap items-center gap-1">
            {BV.filter((b) => b.co).map((b) => (
              <Button key={b.id} title={`${b.ten} · ${b.moTa}`} variant={b.id === "32" ? "default" : "outline"} className="h-7 rounded-full px-1.5 text-[13px] 2xl:px-2" onClick={() => onDoiBV(b.id)}>
                <b>{b.ngan ?? b.ten}</b>
              </Button>
            ))}
          </div>
          <div className="flex shrink-0 items-center gap-1.5 pt-px">
            <span className="hidden text-[12.5px] text-muted-foreground 2xl:inline">Đơn vị:</span>
            <div className="inline-flex h-7 overflow-hidden rounded-full border bg-muted/40 p-0.5">
              {([["so", "MW sơ cấp"], ["th", "VA thứ cấp"]] as const).map(([k, t]) => (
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
            <SoDo mo={m.mo} vung={{ g: false, t: false, gt: false }} dong={dong} dv={dvA} suCo={m.sc === "8" || m.sc === "9" ? null : m.sc} onSuCo={chonNganMach} bv21 tenKC="32"
              diem8={{ on: m.sc === "8", bam: chon8 }} />
          </CardContent>
          <CardContent className="space-y-2 border-t px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[16px] font-semibold">Chọn điểm sự cố</h3>
              <NutCheDo tatCa={tatCa} onDoi={(v) => { onTatCa(v); lamLai() }} ten="32" />
            </div>
            <div className="space-y-1">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonNganMach(f)}
                  className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === f.id && "o-chon border-red-600 bg-red-50")}>
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">{f.id}</span>
                  <span className="min-w-0 flex-1 truncate">{f.ten}</span>
                  <span className="text-[12px] text-muted-foreground">32 không cắt</span>
                </button>
              ))}
              <div className={cn("space-y-2 rounded-lg border px-2.5 py-2", m.sc === "8" && "o-chon border-red-600 bg-red-50")}>
                <button type="button" onClick={chon8} className="flex w-full items-center gap-2.5 text-left text-[14px]">
                  <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[12px] font-bold", tq8 != null ? "so-sc border-red-600 text-red-600" : "border-slate-400 text-slate-500")}>8</span>
                  <span className="min-w-0 flex-1">Cánh hướng đóng khi MC 901 còn đóng</span>
                  {tq8 != null
                    ? <span className="nhan-kq rounded bg-red-100 px-1.5 py-0.5 text-[12px] font-semibold text-red-800">32 cắt ~{fmt(tq8 + s32.t, 1)} s</span>
                    : <span className="nhan-kq rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">32 không cắt</span>}
                </button>
                <div className="flex items-center gap-3 text-[13px]">
                  <span className="w-36 shrink-0 text-muted-foreground">Công suất ngược</span>
                  <Slider min={0} max={6} step={0.1} value={[m.pn]} disabled={m.dangChay} onValueChange={(x) => { m.pn = Math.round(x[0] * 10) / 10; if (m.sc === "8") lamLai(); ve() }} className="flex-1" />
                  <span className="w-16 text-right font-mono tabular-nums">{fmt(m.pn, 1)} MW</span>
                </div>
                <p className="text-[12px] text-muted-foreground">Ngưỡng {fmt(c.pTrip, 2)} MW: kéo từ {fmt(c.pTrip, 2)} MW trở lên thì 32 cắt sau {fmt(s32.t, 1)} s; dưới ngưỡng thì không cắt.</p>
              </div>
              <button type="button" onClick={chon9}
                className={cn("flex h-10 w-full items-center gap-2.5 rounded-lg border px-2.5 text-left text-[14px] hover:border-primary", m.sc === "9" && "o-chon border-red-600 bg-red-50")}>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-slate-400 text-[12px] font-bold text-slate-500">9</span>
                <span className="min-w-0 flex-1 truncate">{SU_CO_9} ({fmt(NGUOC9.p, 0)} MW, {fmt(NGUOC9.t, 1)} s)</span>
                <span className="nhan-kq rounded bg-green-100 px-1.5 py-0.5 text-[12px] font-semibold text-green-800">khởi động, không cắt</span>
              </button>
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
                {pq && trong != null && <Badge className={cn("text-[13px]", trong ? "bg-red-600 text-white" : "bg-green-100 text-green-800")}>{trong ? "Trong vùng cắt" : "Ngoài vùng cắt"}</Badge>}
                {pq && <span className="tabular-nums">P <span className="font-mono">{dv.P(pq.p)}</span> · Q <span className="font-mono">{dv.Q(pq.q)}</span></span>}
                <div className="ml-auto inline-flex overflow-hidden rounded-lg border">
                  {([["rong", "Toàn cảnh"], ["hep", "Phóng to"]] as const).map(([k, t]) => (
                    <button key={k} type="button" onClick={() => { m.khung = (k === "hep") === hep ? "auto" : k; ve() }}
                      className={cn("px-3 py-1 text-[13px] not-first:border-l", (k === "hep") === hep ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                  ))}
                </div>
              </div>
              <MatPhang32 s={s32} pq={pq} duong={duong} xem={xemTruoc} dv={dv} hep={hep}
                onKeo={(p) => { if (m.dangChay) return; m.sc = null; const v = { p: p.p / c.k, q: p.q / c.k }; const s = Math.hypot(v.p, v.q); m.I = 0.1; m.U = Math.round((s / 0.3) * 1000) / 1000; m.goc = Math.round((Math.atan2(v.q, v.p) * 180) / Math.PI); m.pq = null; ve() }} />

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="t-the">Bơm thử <span className="t-phu font-normal">(hợp bộ thí nghiệm, 3 pha, phía thứ cấp)</span></h3>
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="text-muted-foreground">Điểm mẫu:</span>
                  {DIEM.map((d) => (
                    <button key={d.ten} type="button" disabled={m.dangChay} onClick={() => chonDiem(d)} title={d.g}
                      className="rounded-full border px-2 py-0.5 hover:bg-muted disabled:opacity-50">{d.ten} · {fmt(d.I, d.I < 1 ? 1 : 0)} A · {fmt(d.U, 3)} V</button>
                  ))}
                </div>
                <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto] items-end gap-2 text-[14px]">
                  {([["I", "Dòng (∠0°)", "A"], ["U", "Áp pha", "V"], ["goc", "Góc U so với I", "°"]] as const).map(([k, t, dvi]) => (
                    <label key={k} className="min-w-0 space-y-1">
                      <span className="block text-[13px] text-muted-foreground">{t}</span>
                      <InputGroup className="h-9 w-full">
                        <InputGroupInput key={k + m[k]} inputMode="decimal" disabled={m.dangChay} defaultValue={k === "goc" ? String(m[k]) : fmt(m[k], 3)} className="text-right font-mono tabular-nums"
                          onBlur={(e) => nhap(k, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") nhap(k, (e.target as HTMLInputElement).value) }} />
                        <InputGroupAddon align="inline-end" className="text-[12px]">{dvi}</InputGroupAddon>
                      </InputGroup>
                    </label>
                  ))}
                  <div className="flex gap-2">
                    {m.dangChay && m.sc && <Button size="sm" variant="outline" onClick={thoi}>Mở lại cánh hướng</Button>}
                    <NutBom className="h-9" dang={m.dangChay && !m.sc} disabled={m.dangChay || m.I <= 0} onBom={bom} onDung={thoi} />
                  </div>
                </div>
                <p className="t-ghichu">P = 3 × U × I × cos(góc) = <span className="font-mono">{fmt(vaBom().p, 3)} VA</span>
                  {" "}· ngưỡng <span className="font-mono">−{fmt(c.vaTrip, 2)} VA</span> · khóa khi I &lt; {fmt(c.iKhoa, 4)} A hoặc U &lt; {fmt(c.uKhoa, 2)} V
                  {biKhoa() ? " · đang bị khóa" : ""}</p>
                {demVao != null && (
                  <div className="flex items-center gap-3 text-[13px]">
                    <span className="w-16 shrink-0">32</span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className={cn("h-full rounded-full", m.cat ? "bg-red-600" : "bg-amber-400")} style={{ width: `${Math.min(100, (demVao / s32.t) * 100)}%` }} />
                    </div>
                    <span className="w-28 shrink-0 text-right font-mono tabular-nums">{m.cat ? "ĐÃ CẮT" : `${fmt(Math.min(demVao, s32.t), 2)} / ${fmt(s32.t, 1)} s`}</span>
                  </div>
                )}
              </section>
              {m.sc === "8" && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">8. Cánh hướng đóng khi MC 901 còn đóng.</b> Tua bin không còn nước đẩy, công suất tổ máy giảm dần về 0 rồi đổi chiều: máy phát chạy thành động cơ, kéo {fmt(m.pn, 1)} MW từ lưới về để quay tua bin. Chấm vàng đi từ điểm làm việc bình thường sang trái. {tq8 != null ? `Khi công suất ngược vượt ${fmt(c.pTrip, 2)} MW (khoảng ${fmt(tq8, 1)} s), 32 khởi động; giữ đủ ${fmt(s32.t, 1)} s thì cắt MC 901, FCB vẫn đóng, tổ máy về không tải có kích từ.` : `Công suất ngược ${fmt(m.pn, 1)} MW chưa tới ngưỡng ${fmt(c.pTrip, 2)} MW nên 32 không cắt; thực tế người vận hành phải xử lý theo quy trình.`} Công suất giảm đều trong {T_GIAM} s là giả định để minh họa.</p>}
              {m.sc === "9" && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">9. Công suất ngược thoáng qua.</b> Lúc vừa hòa lưới, tổ máy có thể nhận công suất ngược trong thời gian rất ngắn. 32 khởi động nhưng công suất ngược hết trước {fmt(s32.t, 1)} s nên trở về, không cắt: đây là lý do 32 phải có thời gian trễ.</p>}
              {fault && <p className="text-[13px] leading-normal text-slate-600"><b className="text-slate-800">{fault.id}. {fault.ten}.</b> 32 dùng cùng dòng (TI trung tính) và áp (TU901) với 21, 40. Khi ngắn mạch máy phát vẫn đẩy công suất ra hoặc áp sụt thấp, nên 32 không tác động; ngắn mạch do 87, 21 và bảo vệ đường dây xử lý.</p>}
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LAMPS32.map((L) => {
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
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>Phiếu chỉnh định</TableHead><TableHead>Sơ cấp</TableHead><TableHead>Thứ cấp</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  <TableRow><TableCell>Công suất cơ sở SB</TableCell><TableCell>{s32.ub} V × {s32.ib} A × √3</TableCell><TableCell className="font-mono">{fmt(c.sb, 2)} MVA</TableCell><TableCell /></TableRow>
                  <TableRow><TableCell>Ngưỡng công suất ngược</TableCell><TableCell>{fmt(s32.pct, 1)} % SB · góc 180°</TableCell><TableCell className="font-mono">{fmt(c.pTrip, 2)} MW</TableCell><TableCell className="font-mono">{fmt(c.vaTrip, 2)} VA</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian trễ</TableCell><TableCell colSpan={3} className="font-mono">{fmt(s32.t, 1)} s · chỉ cắt MC 901 (FCB vẫn đóng, không dừng máy) · báo còi</TableCell></TableRow>
                  <TableRow><TableCell>Khóa bảo vệ</TableCell><TableCell>I, U &lt; {s32.khoa} % định mức</TableCell><TableCell className="font-mono">{fmt(c.iKhoa * s32.ti, 0)} A · {fmt((c.uKhoa * s32.tu) / 1000, 3)} kV</TableCell><TableCell className="font-mono">{fmt(c.iKhoa, 4)} A · {fmt(c.uKhoa, 2)} V</TableCell></TableRow>
                  <TableRow><TableCell>Ví dụ trong phiếu</TableCell><TableCell colSpan={3} className="whitespace-normal font-mono">I = 1 A → U = 1,023 V · I = 0,2 A → 5,117 V · I = 0,1 A → 10,233 V · I = 0,0366 A → 27,9 V (cùng góc 180°)</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Công suất tính theo thứ tự thuận: S = 3 × U1 × I1* (U1, I1 là áp, dòng thứ tự thuận); 32 chỉ xét phần công suất theo hướng 180° (nhận từ lưới), nên đặc tính là một đường thẳng đứng trên mặt phẳng P–Q.
                Quy đổi: VA thứ cấp = W sơ cấp × 110 / 15750 / 10000; 1 VA thứ cấp ứng với {fmt(c.k, 3)} MW sơ cấp.
                Dòng lấy ở TI trung tính 10000/1, áp lấy ở TU901 (TU9H1) 15750/110, dùng chung với 21, 40, 78.
                Biên bản thử H1 (mục 2.5): bơm 0,1 A ∠0°, ∠120°, ∠−120°, góc 180°: tác động 10,2 V (tính 10,233 V, sai số −0,32 %), thời gian 0,533 s; thử khóa với U &lt; 5 %: tốt.
                Nguồn: {s32.nguon}. Sửa trị số thật trong Biên soạn → Rơ le.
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
