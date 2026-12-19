// ĐÀO TẠO → Học rơ le 87G (GĐ14, F39–F46). Chỉ học trực quan: không chấm điểm, không lưu kết quả.
import { useCallback, useEffect, useReducer, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Slider } from "@/components/ui/slider"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { api } from "./api"
import {
  BV, CAT, FAULTS, LAMPS, NHAN_SO, TENMC, TMO, T_RELAY, T_UNR, donVi, fmt, judge, opLimit, tinhSuCo,
  type DV, type DonVi, type Fault, type KQ3, type RL, type SoBV, type TriSo,
} from "./roLe87"
import { DoThi, ROA, SoDo, ThuTuNghich, VecTo, type DongCT } from "./HocRoLeHinh"

type Cls = "redsolid" | "red" | "amber" | "green" | "grey" | "blue"
const MAU: Record<Cls, string> = {
  redsolid: "bg-red-600 text-white", red: "bg-red-100 text-red-800", amber: "bg-amber-100 text-amber-900",
  green: "bg-green-100 text-green-800", grey: "bg-muted text-muted-foreground", blue: "bg-blue-100 text-blue-800",
}
type Ev = { t: number; src: string; ev: string; cls: Cls; det: string | ((d: DonVi) => string); act?: () => void }
type Diem = { ib: number; id: number; bom?: boolean; a?: number; b?: number; rl?: RL; huong?: number }

type M = {
  S: { g: SoBV; t: SoBV }; fault: Fault | null; k: number; diem: Diem | null
  ack: boolean; lampTest: boolean; lock86: boolean; mo: Set<string>; kq: KQ3 | null; rl: RL; dv: DV
  events: Ev[]; lampsOn: Set<string>; dangBom: boolean; ctThu: boolean; locLog: string; a: number; b: number; huong: number
}

const NHOM_LOG: [string, string][] = [["all", "Tất cả"], ["sc", "Sự cố, bơm dòng"], ["bv", "Bảo vệ"], ["mc", "86 và máy cắt"], ["nh", "Người học thao tác"]]
const nhomEv = (e: Ev) => e.src === "Người học" ? "nh" : ["SỰ CỐ", "BƠM", "KẾT THÚC"].includes(e.ev) ? "sc" : ["KHỞI ĐỘNG", "CẮT", "ĐỨNG YÊN"].includes(e.ev) ? "bv" : "mc"
const chep = (s: { g: SoBV; t: SoBV }) => ({ g: { ...s.g }, t: { ...s.t } })

export function HocRoLe() {
  const [ts, setTs] = useState<TriSo | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const tai = useCallback(() => {
    setLoi(null)
    api<TriSo>("/hoc-ro-le/tri-so").then(setTs).catch((e: Error) => setLoi(e.message))
  }, [])
  useEffect(tai, [tai])
  if (loi) return (
    <Alert variant="destructive" className="mx-auto max-w-4xl">
      <AlertTitle>Không tải được trị số chỉnh định</AlertTitle>
      <AlertDescription className="flex items-center gap-3">{loi}<Button size="sm" variant="outline" onClick={tai}>Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (!ts) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  return <TrangHoc ts={ts} />
}

function TrangHoc({ ts }: { ts: TriSo }) {
  const [, ve] = useReducer((x: number) => x + 1, 0)
  const ref = useRef<M>({
    S: chep(ts), fault: null, k: 1, diem: null, ack: false, lampTest: false, lock86: false, mo: new Set(), kq: null,
    rl: "g", dv: "pu", events: [], lampsOn: new Set(), dangBom: false, ctThu: false, locLog: "all", a: 1, b: 1, huong: 180,
  })
  const m = ref.current
  const hen = useRef<number[]>([])
  useEffect(() => () => hen.current.forEach(clearTimeout), [])

  const dv = donVi(m.dv, ts)
  const SR = () => m.S[m.rl]
  const tenRL = () => (m.rl === "g" ? "87G" : "87T")
  const r = m.fault ? tinhSuCo(m.S, m.fault, m.k) : null
  const lastT = () => (m.events.length ? m.events[m.events.length - 1].t + 1 : 0)
  const ghi = (src: string, ev: string, cls: Cls, det: string) => { m.events.push({ t: lastT(), src, ev, cls, det }); ve() }

  /* ---------- Diễn biến ---------- */
  const dungPhat = () => { hen.current.forEach(clearTimeout); hen.current = [] }
  const moi = () => { dungPhat(); m.lock86 = false; m.mo = new Set(); m.ack = false; m.events = []; m.lampsOn = new Set(); m.kq = null }
  const lenhCat = (ds: Ev[], k: KQ3, t0: number) => {
    const cat: string[] = []; let dau: number | null = null
    ;([[k.g, "g"], [k.tr, "t"], [k.gt, "t"]] as const).forEach(([j, l]) => {
      if (j.trip) { dau = dau == null ? j.t : Math.min(dau, j.t); CAT[l].forEach((b) => { if (!cat.includes(b)) cat.push(b) }) }
    })
    if (dau == null) { ds.push({ t: t0 + 40, src: "Mô phỏng", ev: "KẾT THÚC", cls: "grey", det: "Không bảo vệ so lệch nào tác động, các máy cắt vẫn đóng" }); return }
    const t1: number = dau
    ds.push({ t: t1 + 2, src: "86", ev: "KHÓA", cls: "red", det: "Rơ le khóa 86 tác động, phát lệnh cắt: " + cat.map((b) => TENMC[b]).join(", "),
      act: () => { m.lock86 = true; LAMPS.forEach((L) => { if (L.on(k)) m.lampsOn.add(L.k) }) } })
    cat.forEach((b) => ds.push({ t: t1 + TMO[b], src: TENMC[b], ev: "MỞ", cls: "green", det: "Máy cắt đã mở (thời gian minh họa)", act: () => m.mo.add(b) }))
    ds.push({ t: t1 + 100, src: "LCU", ev: "SHUT DOWN", cls: "amber", det: "Lệnh dừng tổ máy" })
  }
  /** Phát lần lượt theo thời gian, chậm lại 14 lần để nhìn thấy máy cắt mở */
  const phat = (ds: Ev[]) => {
    ds.sort((a, b) => a.t - b.t); const t0 = ds[0].t; ve()
    ds.forEach((e, i) => hen.current.push(window.setTimeout(() => {
      m.events.push(e); e.act?.(); if (i === ds.length - 1) hen.current = []; ve()
    }, (e.t - t0) * 14)))
  }
  const chonSuCo = (f: Fault) => {
    moi(); m.fault = f; m.diem = null; m.dangBom = false; m.ctThu = false
    if (m.rl !== "g") m.rl = "g"
    const kq = tinhSuCo(m.S, f, m.k); m.kq = kq
    const ds: Ev[] = [{ t: 0, src: "Mô phỏng", ev: "SỰ CỐ", cls: "redsolid", det: `${f.ten} (mức dòng ${fmt(m.k, 1)}×)` }]
    ;([["87G", kq.g], ["87T", kq.tr], ["87GT", kq.gt]] as const).forEach(([n, j]) => {
      if (j.trip) {
        ds.push({ t: 5, src: n, ev: "KHỞI ĐỘNG", cls: "amber", det: (d) => `Id = ${d.D(j.id)} > ngưỡng ${d.D(j.lim)}` })
        ds.push({ t: j.t, src: n, ev: "CẮT", cls: "red", det: j.kind === "unr" ? "Cắt không hãm (Id ≥ ngưỡng cắt nhanh)" : "Cắt có hãm (điểm làm việc trong vùng cắt)" })
      } else ds.push({ t: 5, src: n, ev: "ĐỨNG YÊN", cls: "grey", det: (d) => `Id = ${d.D(j.id)} ≤ ngưỡng ${d.D(j.lim)}` })
    })
    lenhCat(ds, kq, 0); phat(ds)
  }

  /* ---------- Bơm dòng thử ---------- */
  const giaTriBom = () => { const { a, b, huong } = m; return { a, b, huong, id: huong === 180 ? Math.abs(a - b) : a + b, ib: Math.max(a, b) } }
  const chayBom = (moiLan: boolean) => {
    const v = giaTriBom(), j = judge(SR(), v.id, v.ib)
    if (moiLan) { moi(); m.fault = null }
    const t0 = moiLan ? 0 : lastT(), n = tenRL(), tt = j.kind === "unr" ? T_UNR : T_RELAY
    const ds: Ev[] = [{ t: t0, src: "Bơm dòng", ev: "BƠM", cls: "blue", det: (d) => `${n}: Id ${d.D(v.id)}, Ibias ${d.D(v.ib)}, ngưỡng ${d.D(j.lim)}` }]
    if (j.trip) {
      ds.push({ t: t0 + 5, src: n, ev: "KHỞI ĐỘNG", cls: "amber", det: "Dòng so lệch vượt ngưỡng" })
      ds.push({ t: t0 + tt, src: n, ev: "CẮT", cls: "red", det: j.kind === "unr" ? "Cắt không hãm" : "Cắt có hãm (điểm làm việc trong vùng cắt)" })
      const k: KQ3 = { g: { trip: false, t: 0 }, tr: { trip: false, t: 0 }, gt: { trip: false, t: 0 } }
      if (m.rl === "g") k.g = { trip: true, t: t0 + tt }; else k.tr = { trip: true, t: t0 + tt }
      m.kq = k; lenhCat(ds, k, t0)
    } else ds.push({ t: t0 + 5, src: n, ev: "ĐỨNG YÊN", cls: "grey", det: "Điểm làm việc trong vùng hãm, rơ le không cắt" })
    phat(ds)
  }
  const bom = () => {
    const v = giaTriBom(), j = judge(SR(), v.id, v.ib)
    m.diem = { ib: v.ib, id: v.id, bom: true, a: v.a, b: v.b, rl: m.rl, huong: v.huong }
    // đang bơm mà điểm làm việc đi vào vùng cắt: rơ le tác động ngay
    if (m.dangBom && j.trip && !m.lock86 && !m.mo.size && !hen.current.length) chayBom(false)
    ve()
  }
  const doiBom = (p: Partial<Pick<M, "a" | "b" | "huong">>) => { Object.assign(m, p); if (m.dangBom) bom(); else ve() }
  const chonRL = (id: RL) => { if (m.rl === id) return; m.rl = id; m.fault = null; m.diem = null; m.dangBom = false; moi(); ve() }
  const doiSo = (k: keyof SoBV, chu: string) => {
    const v = Number(chu.replace(",", "."))
    if (Number.isNaN(v) || v < 0) { ve(); return }
    const s = SR(); s[k] = v; if (s.e2 < s.e1) s.e2 = s.e1
    if (m.dangBom) bom(); else ve()
  }
  const veSoThat = () => { m.S[m.rl] = { ...ts[m.rl] }; if (m.dangBom) bom(); else ve() }
  const lamLai = () => { moi(); m.fault = null; m.diem = null; m.dangBom = false; ve() }

  /* ---------- Số liệu để vẽ ---------- */
  const k3 = m.kq ?? r
  const vung = { g: !!k3?.g.trip, t: !!k3?.tr.trip, gt: !!k3?.gt.trip }
  const dong: DongCT = m.diem?.bom
    ? (m.diem.rl === "g" ? { tt: m.diem.a, dc87g: m.diem.b, bom: true } : { h220: m.diem.a, dc87t: m.diem.b, bom: true })
    : m.fault ? { tt: m.fault.n[0] * m.k, dc87g: m.fault.t[0] * m.k, dc87t: m.fault.t[0] * m.k, h220: (m.fault.dT > 1 ? m.fault.dT - m.fault.t[0] : m.fault.t[0]) * m.k, bom: false } : null
  const diem = m.diem ?? (r && m.rl === "g" ? { ib: r.ib, id: r.id } : null)
  const jDiem = diem ? judge(SR(), diem.id, diem.ib) : null
  const tim = (f: (e: Ev) => boolean) => m.events.find(f)?.t ?? null
  const bd = m.events.filter((e) => e.ev === "SỰ CỐ" || e.ev === "BƠM").map((e) => e.t)
  const t0 = bd.length ? Math.max(...bd) : 0
  // Dải diễn biến thời gian: rơ le cắt → 86 khóa → từng máy cắt mở (gộp máy cắt mở cùng lúc)
  const dbt: [number, string][] = []
  const cat = tim((e) => e.ev === "CẮT"); if (cat != null) dbt.push([cat - t0, "Rơ le 87 cắt"])
  const khoa = tim((e) => e.ev === "KHÓA"); if (khoa != null) dbt.push([khoa - t0, "86 khóa"])
  m.events.filter((e) => e.ev === "MỞ").forEach((e) => {
    const x = dbt.find(([t, n]) => t === e.t - t0 && n.startsWith("MC")); const ten = e.src.replace(" (FCB)", "").replace(" (400 V)", "")
    if (x) x[1] += ", " + ten.replace(/^MC /, ""); else dbt.push([e.t - t0, ten])
  })
  const coDen = m.lampsOn.size > 0
  const v = giaTriBom()
  const jBom = judge(SR(), v.id, v.ib)
  const benA = m.rl === "g" ? "15" : "220"

  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-[20px] leading-tight font-semibold">Học rơ le 87G – So lệch máy phát</h2>
        </div>
      </div>

      {/* Thanh chọn bảo vệ, đơn vị và dải diễn biến thời gian */}
      <Card className="gap-0 py-0">
        <CardContent className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <span className="text-[13px] text-muted-foreground">Bảo vệ:</span>
          {BV.filter((b) => b.co).map((b) => (
            <Button key={b.id} size="sm" variant={m.rl === b.id ? "default" : "outline"} className="rounded-full" onClick={() => chonRL(b.id as RL)}>
              <b>{b.ten}</b> · {b.moTa}
            </Button>
          ))}
          <span className="text-[12px] text-muted-foreground" title="Chừa chỗ sẵn, sẽ thêm khi có phiếu chỉnh định">Sắp có: {BV.filter((b) => !b.co).map((b) => b.ten).join(", ")}</span>
          <div className="flex-1" />
          <span className="text-[13px] text-muted-foreground">Đơn vị:</span>
          <div className="inline-flex overflow-hidden rounded-lg border">
            {([["pu", "× In"], ["so", "Ampe sơ cấp"], ["th", "Ampe thứ cấp"]] as const).map(([k, t]) => (
              <button key={k} type="button" onClick={() => { m.dv = k; ve() }}
                className={cn("px-3 py-1 text-[13px] not-first:border-l", m.dv === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
            ))}
          </div>
        </CardContent>
        {dbt.length > 0 && (
          <CardContent className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t px-4 py-2 text-[13px]">
            <span className="text-muted-foreground">Diễn biến (ms):</span>
            <span className="font-mono">0</span><span>sự cố</span>
            {dbt.map(([t, n]) => (
              <span key={t + n} className="inline-flex items-center gap-1.5"><span className="text-muted-foreground">→</span>
                <b className="font-mono text-primary">{fmt(t, 0)}</b><span>{n}</span></span>
            ))}
          </CardContent>
        )}
      </Card>

      <div className="grid gap-3 xl:grid-cols-[minmax(420px,4fr)_6fr]">
        {/* Sơ đồ */}
        <Card className="gap-0 py-0">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b py-3">
            <CardTitle className="text-[15px]">Sơ đồ một sợi và vùng bảo vệ</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12px] text-muted-foreground">Dòng trên CT:</span>
              <div className="inline-flex overflow-hidden rounded-lg border">
                {([[false, "Sơ cấp"], [true, "Thứ cấp"]] as const).map(([k, t]) => (
                  <button key={t} type="button" onClick={() => { m.ctThu = k; ve() }}
                    className={cn("px-2.5 py-1 text-[12px] not-first:border-l", m.ctThu === k ? "bg-blue-100 font-semibold text-blue-800" : "bg-background text-muted-foreground hover:bg-muted")}>{t}</button>
                ))}
              </div>
              <Badge className={m.lock86 ? MAU.redsolid : MAU.grey}>{m.lock86 ? "86 KHÓA" : "86 bình thường"}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 px-4 pt-2 pb-3">
            <SoDo mo={m.mo} vung={vung} dong={dong} dv={dv} suCo={m.fault?.id ?? null} onSuCo={chonSuCo} thuCap={m.ctThu} />
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
              <span><i className="mr-1 inline-block w-4 border-t-2 border-dashed border-[#2563EB] align-middle" />Vùng 87G</span>
              <span><i className="mr-1 inline-block w-4 border-t-2 border-dashed border-[#0D9488] align-middle" />Vùng 87T</span>
              <span><i className="mr-1 inline-block w-4 border-t-2 border-dashed border-[#9333EA] align-middle" />Vùng 87GT (hệ II)</span>
              <span>Bấm điểm đỏ để tạo sự cố</span>
              <span><b className="text-blue-700">Số xanh</b>: dòng khi sự cố · <b className="text-orange-800">số cam</b>: dòng khi bơm thử</span>
            </div>
          </CardContent>
          <CardContent className="space-y-3 border-t px-4 py-3">
            <div className="grid gap-1.5 sm:grid-cols-2">
              {FAULTS.map((f) => (
                <button key={f.id} type="button" onClick={() => chonSuCo(f)}
                  className={cn("rounded-lg border px-3 py-1.5 text-left text-[13px] hover:border-primary", m.fault?.id === f.id && "border-red-600 bg-red-50")}>
                  <b className="block font-medium">{f.id}. {f.ten}</b><span className="text-[12px] text-muted-foreground">{f.goiY}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[13px] text-muted-foreground">Mức dòng sự cố</span>
              <Slider className="w-40" min={0.5} max={2} step={0.1} value={[m.k]} onValueChange={([x]) => { m.k = x; if (m.fault) chonSuCo(m.fault); else ve() }} />
              <span className="font-mono text-[13px]">{fmt(m.k, 1)}×</span>
              <div className="flex-1" />
              <Button variant="outline" size="sm" disabled={!m.fault && !m.diem} onClick={() => {
                const coDenTruoc = m.lampsOn.size > 0
                m.fault = null; m.diem = null
                if (coDenTruoc) ghi("Người học", "XÓA SỰ CỐ", "grey", "Giả định sự cố đã được xử lý"); else ve()
              }}>Xóa sự cố</Button>
            </div>
          </CardContent>
        </Card>

        {/* Bên phải */}
        <Card className="gap-0 py-0">
          <Tabs defaultValue="ch" className="gap-0">
            <div className="overflow-x-auto border-b px-2 pt-2">
              <TabsList variant="line">
                <TabsTrigger value="ch">Đặc tính</TabsTrigger>
                <TabsTrigger value="vec">Véc tơ</TabsTrigger>
                <TabsTrigger value="neg">Thứ tự nghịch</TabsTrigger>
                <TabsTrigger value="ann">Tín hiệu</TabsTrigger>
                <TabsTrigger value="set">Trị số</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="ch" className="space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted-foreground">
                {diem && jDiem ? <Badge className={jDiem.trip ? MAU.red : MAU.green}>{jDiem.kind === "unr" ? "Cắt không hãm" : jDiem.trip ? "Vùng cắt" : "Vùng hãm"}</Badge>
                  : <Badge className={MAU.grey}>Chưa có sự cố</Badge>}
                {diem && jDiem && <span>Id = {dv.D(diem.id)} · Ibias = {dv.D(diem.ib)} · ngưỡng tại điểm này = {dv.D(jDiem.lim)}{m.diem ? (m.diem.bom ? " · (bơm dòng thử)" : " · (đang khám phá)") : ""}</span>}
                <span className="ml-auto">Kéo trên đồ thị để khám phá vùng hãm, vùng cắt</span>
              </div>
              <DoThi s={SR()} diem={diem} dv={dv} onKeo={(p) => { m.diem = p; ve() }} />
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                {diem && jDiem ? (m.diem?.bom
                  ? <>Bơm dòng thử: {m.diem.rl === "g" ? "trung tính" : "phía 220 kV"} {dv.D(m.diem.a!, m.diem.rl === "g" ? "15" : "220")}, {m.diem.rl === "g" ? "đầu cực" : "phía 15,75 kV"} {dv.D(m.diem.b!)}, {m.diem.huong === 180 ? "ngược chiều" : "cùng chiều"}. Dòng so lệch <b>{dv.D(diem.id)}</b> {jDiem.trip ? "lớn hơn" : "không vượt"} ngưỡng <b>{dv.D(jDiem.lim)}</b>, nên {tenRL()} <b>{jDiem.kind === "unr" ? "cắt không hãm" : jDiem.trip ? "tác động" : "đứng yên"}</b>.</>
                  : m.diem
                    ? <>Bạn đang khám phá: với dòng hãm <b>{dv.D(diem.ib)}</b>, {tenRL()} chỉ cắt khi dòng so lệch lớn hơn <b>{dv.D(jDiem.lim)}</b>. Dòng xuyên qua càng lớn thì ngưỡng càng cao, để sai số CT khi có sự cố ngoài vùng không làm rơ le cắt nhầm.</>
                    : <><b>{m.fault!.ten}.</b> {m.fault!.why}</>)
                  : <>Chọn một điểm sự cố trên sơ đồ, hoặc kéo trên đồ thị để xem điểm làm việc rơi vào <b>vùng hãm</b> hay <b>vùng cắt</b>. Đường đặc tính gồm 3 đoạn: đoạn 1 nằm ngang ở {dv.D(SR().idmin)} (nhạy nhất), đoạn 2 dốc {Math.round(SR().s2 * 100)}%, đoạn 3 dốc {Math.round(SR().s3 * 100)}% để chịu được bão hòa CT khi dòng xuyên qua rất lớn. Trên vạch đỏ đậm là vùng cắt không hãm.</>}
              </div>

              <section className="space-y-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-[14px] font-semibold">Trị số chỉnh định {m.rl === "g" ? "87G" : "87T / 87GT"} (sửa để thử, không lưu)</h3>
                  <div className="flex-1" />
                  <Button size="sm" variant="outline" onClick={veSoThat}><RotateCcw className="size-4" />Về số chỉnh định thật</Button>
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {NHAN_SO.map(([k, t]) => (
                    <label key={m.rl + k} className="flex items-center justify-between gap-2 text-[13px]">
                      <span>{t}</span>
                      <Input key={m.rl + k + SR()[k]} type="number" step="0.05" min="0" defaultValue={SR()[k]} onBlur={(e) => doiSo(k, e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") doiSo(k, (e.target as HTMLInputElement).value) }}
                        className={cn("h-8 w-20 text-right", SR()[k] !== ts[m.rl][k] && "border-orange-400 bg-orange-50")} />
                    </label>
                  ))}
                </div>
                <p className="text-[12px] text-muted-foreground">Ô viền cam là số bạn đã sửa. Đồ thị, bảng điểm và kết quả các điểm sự cố đều tính lại theo số mới. Tải lại trang là về số chỉnh định thật.</p>
              </section>

              <section className="space-y-3 rounded-lg border p-3">
                <h3 className="text-[14px] font-semibold">Bơm dòng thử vào rơ le {tenRL()}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-2 text-[13px]">
                    <span>{m.rl === "g" ? "Dòng phía trung tính máy phát" : "Dòng phía 220 kV: TI 271 + TI 273 (đã quy đổi)"}: <b className="font-mono">{dv.D(m.a, benA)}</b></span>
                    <Slider min={0} max={6} step={0.01} value={[m.a]} onValueChange={([x]) => doiBom({ a: x })} />
                  </label>
                  <label className="space-y-2 text-[13px]">
                    <span>{m.rl === "g" ? "Dòng phía đầu cực máy phát" : "Dòng phía 15,75 kV (đã quy đổi)"}: <b className="font-mono">{dv.D(m.b)}</b></span>
                    <Slider min={0} max={6} step={0.01} value={[m.b]} onValueChange={([x]) => doiBom({ b: x })} />
                  </label>
                  <label className="space-y-1 text-[13px]">
                    <span>Chiều hai dòng điện</span>
                    <NativeSelect value={String(m.huong)} onChange={(e) => doiBom({ huong: Number(e.target.value) })}>
                      <NativeSelectOption value="180">Ngược chiều – dòng xuyên qua (sự cố ngoài vùng)</NativeSelectOption>
                      <NativeSelectOption value="0">Cùng chiều – cùng chảy vào vùng bảo vệ (sự cố trong vùng)</NativeSelectOption>
                    </NativeSelect>
                  </label>
                  <div className="flex items-end gap-2">
                    <Button onClick={() => { m.dangBom = true; m.ctThu = true; chayBom(true); bom() }}>Bơm dòng</Button>
                    <Button variant="outline" disabled={!m.dangBom} onClick={() => { m.dangBom = false; m.diem = null; ve() }}>Thôi bơm</Button>
                  </div>
                </div>
                <div className="rounded-lg bg-muted/40 px-3 py-2 text-[13px]">
                  {m.dangBom ? <><Badge className={jBom.trip ? MAU.red : MAU.green}>{jBom.kind === "unr" ? "Cắt không hãm" : jBom.trip ? "Tác động" : "Đứng yên"}</Badge>{" "}
                    {tenRL()} · Ibias <b className="font-mono">{dv.D(v.ib)}</b> · Id <b className="font-mono">{dv.D(v.id)}</b> · Ngưỡng <b className="font-mono">{dv.D(jBom.lim)}</b></>
                    : <>Kéo hai thanh rồi bấm <b>Bơm dòng</b>: chấm vàng trên đồ thị sẽ nhảy đến điểm làm việc.</>}
                </div>
                <p className="text-[12px] text-muted-foreground">Điểm làm việc rơi vào vùng cắt thì rơ le tác động, rơ le 86 khóa và các máy cắt trên sơ đồ lần lượt mở ra. Đang bơm mà kéo thanh vào vùng cắt cũng vậy. Mỗi lần bấm <b>Bơm dòng</b> là một lần thử mới: máy cắt đóng lại, nhật ký cũ được xóa.</p>
                <p className="text-[12px] text-muted-foreground">Cách tính: dòng so lệch Id = độ lớn tổng hai dòng (ngược chiều thì trừ nhau, cùng chiều thì cộng). Dòng hãm Ibias = dòng lớn hơn trong hai dòng (đúng theo tài liệu REG670, công thức 2, và khớp các điểm thí nghiệm trong biên bản 16/02/2012).</p>
              </section>

              <section className="space-y-2 rounded-lg border p-3">
                <h3 className="text-[14px] font-semibold">Các điểm gãy của đặc tính</h3>
                <Table>
                  <TableHeader><TableRow><TableHead>Điểm</TableHead><TableHead>Dòng hãm Ibias</TableHead><TableHead>Dòng so lệch Id</TableHead></TableRow></TableHeader>
                  <TableBody>
                    {([["1 · Khởi động", 0, SR().idmin], ["2 · Hết đoạn 1", SR().e1, opLimit(SR(), SR().e1)], ["3 · Hết đoạn 2", SR().e2, opLimit(SR(), SR().e2)], ["4 · Cắt không hãm", null, SR().unr]] as const).map(([n, x, y]) => (
                      <TableRow key={n}><TableCell>{n}</TableCell><TableCell className="font-mono">{x == null ? "mọi giá trị" : dv.D(x)}</TableCell><TableCell className="font-mono">{dv.D(y)}</TableCell></TableRow>
                    ))}
                  </TableBody>
                </Table>
              </section>
            </TabsContent>

            <TabsContent value="vec" className="p-4">
              <div className="grid items-start gap-4 md:grid-cols-[340px_1fr]">
                <VecTo r={r} />
                <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                  {!r || !m.fault ? <>Chọn một điểm sự cố. Hai mũi tên là dòng pha A đo ở <b>phía trung tính</b> và <b>phía đầu cực</b> máy phát, cả hai quy ước hướng <b>vào</b> máy phát. Dòng so lệch là tổng của hai mũi tên.</>
                    : m.fault.neg === 0
                      ? <><b>Hai véc tơ gần như cùng chiều.</b> {m.fault.why}<br /><br />Dòng so lệch Id = {dv.D(r.id)} {r.g.trip ? <>vượt ngưỡng, <b>87G cắt</b>.</> : "chưa vượt ngưỡng."}</>
                      : <><b>Hai véc tơ ngược chiều.</b> {m.fault.why}<br /><br />Dòng so lệch chỉ còn {dv.D(r.id)}, {r.g.trip ? <>vượt ngưỡng {dv.D(r.g.lim)}, <b>87G cắt</b>.</> : <>nhỏ hơn ngưỡng {dv.D(r.g.lim)}, nên <b>87G đứng yên</b>.</>}</>}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="neg" className="p-4">
              <div className="grid items-start gap-4 md:grid-cols-[340px_1fr]">
                <ThuTuNghich goc={m.fault ? m.fault.neg : null} />
                <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                  {!m.fault ? <>Rơ le so sánh <b>góc lệch</b> giữa dòng thứ tự nghịch ở hai đầu cuộn stato. Sự cố <b>trong vùng</b>: hai dòng cùng chiều, góc gần 0°. Sự cố <b>ngoài vùng</b>: ngược chiều, góc gần 180°. Đây là tiêu chí phụ giúp 87G cắt rất nhanh và không cắt nhầm khi CT bão hòa.</>
                    : Math.abs(m.fault.neg) <= ROA
                      ? <>Góc lệch <b>{m.fault.neg}°</b>, nằm trong ±{ROA}°, nên rơ le kết luận <b>sự cố trong vùng</b>. Khi đó các tín hiệu chặn (nếu có) bị bỏ qua và 87G cắt ngay.</>
                      : <>Góc lệch <b>{m.fault.neg}°</b>, nằm ngoài ±{ROA}°, nên rơ le kết luận <b>sự cố ngoài vùng</b> và chặn lệnh cắt, kể cả khi CT bão hòa làm xuất hiện dòng so lệch giả.</>}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="ann" className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LAMPS.map((L) => {
                  const on = m.lampTest || m.lampsOn.has(L.k)
                  return <div key={L.k} className={cn("flex min-h-12 items-center justify-center rounded-md border px-1.5 py-2 text-center font-mono text-[11px] font-semibold",
                    on ? (L.amber ? "border-amber-400 bg-amber-400 text-amber-950" : "border-red-600 bg-red-600 text-white") : "bg-muted/40 text-muted-foreground",
                    on && !m.ack && !m.lampTest && "animate-pulse")}>{L.t}</div>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" disabled={!coDen || m.ack} onClick={() => { m.ack = true; ghi("Người học", "XÁC NHẬN", "grey", "Đèn chuyển sáng cố định") }}>Xác nhận</Button>
                <Button size="sm" variant="outline" onClick={() => { m.lampTest = true; ve(); window.setTimeout(() => { m.lampTest = false; ve() }, 1500) }}>Thử đèn</Button>
                <Button size="sm" variant="outline" disabled={!coDen || !m.ack || m.fault != null} onClick={() => { m.lampsOn.clear(); ghi("Người học", "GIẢI TRỪ ĐÈN", "grey", "Tắt đèn tín hiệu") }}>Giải trừ đèn</Button>
                <Button size="sm" variant="outline" disabled={!m.lock86 || m.fault != null} onClick={() => { m.lock86 = false; ghi("Người học", "GIẢI TRỪ 86", "green", "Rơ le 86 trở về") }}>Giải trừ 86</Button>
                <Button size="sm" disabled={!m.mo.size || m.lock86} onClick={() => {
                  const ds = [...m.mo].map((b) => TENMC[b]).join(", "); m.mo = new Set(); m.kq = null
                  ghi("Người học", "ĐÓNG LẠI", "green", "Đóng lại " + ds + " (minh họa)")
                }}>Đóng lại các máy cắt</Button>
              </div>
              <div className="rounded-lg border bg-muted/40 px-3 py-2 text-[13px] leading-relaxed">
                {!coDen && !m.mo.size ? "Chưa có tín hiệu. Tạo sự cố trên sơ đồ hoặc bơm dòng để xem đèn nào sáng."
                  : coDen && !m.ack ? <>Đèn đang <b>nhấp nháy</b>: bấm <b>Xác nhận</b> để chuyển sang sáng cố định (đã ghi nhận).</>
                  : coDen && m.fault ? <>Đã xác nhận. Trong thực tế phải kiểm tra, tìm và xử lý nguyên nhân trước. Ở đây bấm <b>Xóa sự cố</b> (dưới sơ đồ) để giả định đã xử lý xong.</>
                  : coDen ? <>Sự cố đã xử lý. Bấm <b>Giải trừ đèn</b>, sau đó <b>Giải trừ 86</b>.</>
                  : m.lock86 ? <>Đèn đã tắt nhưng <b>rơ le 86 vẫn khóa</b>: chưa đóng lại được máy cắt. Bấm <b>Giải trừ 86</b>.</>
                  : "86 đã giải trừ. Bây giờ mới đóng lại được các máy cắt."}
                <br /><span className="text-[12px] text-muted-foreground">Trình tự này để minh họa nguyên lý; thao tác thật theo quy trình vận hành của nhà máy.</span>
              </div>
            </TabsContent>

            <TabsContent value="set" className="space-y-2 p-4">
              <Table>
                <TableHeader><TableRow><TableHead>Trị số</TableHead><TableHead>87G (RJ1A)</TableHead><TableHead>87T (RJ1A)</TableHead><TableHead>87GT (RJ1B)</TableHead></TableRow></TableHeader>
                <TableBody className="text-[13px]">
                  {([["Ngưỡng cắt nhạy (IdMin)", "idmin"], ["Hết đoạn 1 (EndSection1)", "e1"], ["Hết đoạn 2 (EndSection2)", "e2"], ["Cắt không hãm", "unr"]] as const).map(([t, k]) => (
                    <TableRow key={k}><TableCell>{t}</TableCell><TableCell>{fmt(ts.g[k], 2)} × In</TableCell><TableCell>{fmt(ts.t[k], 2)} × In</TableCell><TableCell>{fmt(ts.t[k], 2)} × In</TableCell></TableRow>
                  ))}
                  <TableRow><TableCell>Độ dốc đoạn 2 / đoạn 3</TableCell>
                    <TableCell>{Math.round(ts.g.s2 * 100)}% / {Math.round(ts.g.s3 * 100)}%</TableCell>
                    <TableCell>{Math.round(ts.t.s2 * 100)}% / {Math.round(ts.t.s3 * 100)}%</TableCell>
                    <TableCell>{Math.round(ts.t.s2 * 100)}% / {Math.round(ts.t.s3 * 100)}%</TableCell></TableRow>
                  <TableRow><TableCell>Chặn hài bậc 2 / bậc 5</TableCell><TableCell /><TableCell>15% / 25%</TableCell><TableCell>15% / 25%</TableCell></TableRow>
                  <TableRow><TableCell>Thời gian cắt đo được (T&gt; / T&gt;&gt;)</TableCell><TableCell>30 / 20 ms</TableCell><TableCell>30 / 20 ms</TableCell><TableCell>30 / 20 ms</TableCell></TableRow>
                  <TableRow><TableCell>CT</TableCell><TableCell className="font-mono whitespace-normal">TT 10000/1 · đầu cực 10000/1</TableCell>
                    <TableCell className="font-mono whitespace-normal">TI 271 + TI 273 (1200/1) · đầu cực 10000/1 · TD 500/1</TableCell>
                    <TableCell className="font-mono whitespace-normal">TI 271 + TI 273 (1200/1) · TT 10000/1 · TD 500/1</TableCell></TableRow>
                  <TableRow><TableCell>Cắt</TableCell><TableCell className="whitespace-normal">901 + MC kích từ + Shut down</TableCell>
                    <TableCell colSpan={2} className="whitespace-normal">271 + 273 + 901 + QFB1 (phía 400 V) + MC kích từ + Shut down</TableCell></TableRow>
                </TableBody>
              </Table>
              <p className="text-[12px] text-muted-foreground">
                Quy đổi: 1 × In phía 15,75 kV ≈ {fmt(ts.ben15.inPrim, 0)} A sơ cấp = {fmt(ts.ben15.inPrim / ts.ben15.ct, 2)} A thứ cấp CT {fmt(ts.ben15.ct, 0)}/1.
                1 × In phía 220 kV ≈ {fmt(ts.ben220.inPrim, 0)} A sơ cấp = {fmt(ts.ben220.inPrim / ts.ben220.ct, 2)} A thứ cấp CT {fmt(ts.ben220.ct, 0)}/1.
                Dòng phía 220 kV vào rơ le 87T, 87GT là tổng dòng của TI 271 và TI 273 (đặt giữa dao cách ly 271-1, 273-1 và máy cắt), nên vùng 87T, 87GT bao cả thanh cái C21. TI231 ở ngăn T1 chỉ dùng cho đo đếm.
                Khi sự cố, mỗi TI được ghi một nửa tổng dòng (giả thiết hai mạch chia đều). Dòng sự cố của 5 điểm và thời gian máy cắt mở là số ước lượng để thấy nguyên lý.
                Ranh giới thứ tự nghịch dùng mặc định hãng ±{ROA}°. Sửa trị số thật trong Biên soạn → Rơ le. Đây là công cụ học nguyên lý, không thay phiếu chỉnh định chính thức.
              </p>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Nhật ký */}
      <Card className="gap-0 py-0">
        <CardHeader className="flex flex-row flex-wrap items-center gap-2 border-b py-3">
          <CardTitle className="text-[15px]">Nhật ký sự kiện</CardTitle>
          <Badge className={MAU.grey}>{m.locLog === "all" ? m.events.length : `${m.events.filter((e) => nhomEv(e) === m.locLog).length} / ${m.events.length}`}</Badge>
          <div className="ml-2 flex flex-wrap gap-1.5">
            {NHOM_LOG.map(([k, t]) => {
              const n = k === "all" ? m.events.length : m.events.filter((e) => nhomEv(e) === k).length
              return <Button key={k} size="sm" variant={m.locLog === k ? "default" : "outline"} className="h-7 rounded-full" onClick={() => { m.locLog = k; ve() }}>
                {t}<span className="ml-1 rounded-full bg-black/10 px-1.5 text-[11px]">{n}</span></Button>
            })}
          </div>
          <div className="flex-1" />
          <Button size="sm" variant="outline" onClick={lamLai}><RotateCcw className="size-4" />Làm lại từ đầu</Button>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader><TableRow><TableHead className="w-28 pl-4">Thời gian (ms)</TableHead><TableHead className="w-36">Nguồn</TableHead><TableHead className="w-32">Sự kiện</TableHead><TableHead>Chi tiết</TableHead></TableRow></TableHeader>
            <TableBody>
              {(() => {
                const ds = m.events.filter((e) => m.locLog === "all" || nhomEv(e) === m.locLog)
                if (!ds.length) return <TableRow><TableCell colSpan={4} className="pl-4 text-muted-foreground">{m.events.length ? "Không có sự kiện nào thuộc nhóm này." : "Chưa có sự kiện. Bấm một điểm sự cố hoặc bơm dòng thử."}</TableCell></TableRow>
                return ds.map((e, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-4 font-mono">{fmt(e.t, 1)}</TableCell><TableCell>{e.src}</TableCell>
                    <TableCell><Badge className={MAU[e.cls]}>{e.ev}</Badge></TableCell>
                    <TableCell className="whitespace-normal">{typeof e.det === "function" ? e.det(dv) : e.det}</TableCell>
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
