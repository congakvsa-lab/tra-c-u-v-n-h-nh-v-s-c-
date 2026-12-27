// Biên soạn → Rơ le (GĐ14 F47, GĐ15 F54, GĐ16 F61, GĐ17 F67, GĐ18 F74, GĐ19 F79): sửa trị số chỉnh định thật dùng cho trang Mô phỏng Rơ le (87, 21, 40, 78, 64S, 32).
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { RefreshCw } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api } from "./api"
import { NHAN_SO, type So21, type So40, type SoBV, type TriSo } from "./roLe87"
import { MAC_DINH_21 } from "./roLe21"
import { MAC_DINH_40 } from "./roLe40"
import { layS78, type TriSo78 } from "./roLe78"
import { layS64, type TriSo64 } from "./roLe64"
import { layS32, tinh32, type TriSo32 } from "./roLe32"
import { giay, layS46, tCat46, tinh46, type TriSo46 } from "./roLe46"
import { layS59, tinh59, type TriSo59 } from "./roLe59"
import { layS27, tinh27, type TriSo27 } from "./roLe27"
import { layS81, tinh81, type TriSo81 } from "./roLe81"
import { layS24, tCap2, uDm24, type TriSo24 } from "./roLe24"
import { iRL, layS64R, type TriSo64R } from "./roLe64R"
import { layS50, tinh50, type TriSo50 } from "./roLe50"
import { layS51, vongCat, type TriSo51 } from "./roLe51gn"

type Chu = Record<string, string>
const laDoc = (k: keyof SoBV) => k === "s2" || k === "s3"
const vn = (x: number) => String(Math.round(x * 10000) / 10000).replace(".", ",")
const BEN = [["ben15", "Phía 15,75 kV"], ["ben220", "Phía 220 kV (TI 271, TI 273)"]] as const
const KC: [keyof So21, string, string][] = [
  ["z1", "Bán kính vùng 1", "Ω sơ cấp"], ["z2", "Bán kính vùng 2", "Ω sơ cấp"],
  ["t1", "Thời gian trễ vùng 1", "s"], ["t2", "Thời gian trễ vùng 2", "s"],
  ["g1", "Góc đặc tính vùng 1", "°"], ["g2", "Góc đặc tính vùng 2", "°"],
  ["k", "Hệ số quy đổi (Ω thứ cấp = Ω sơ cấp × hệ số)", ""],
  ["zT1", "Tổng trở MBA T1", "Ω sơ cấp"], ["zMF", "Xd\" máy phát", "Ω sơ cấp"],
]
const kcCua = (ts: TriSo): So21 => ts.kc ?? MAC_DINH_21
const KT: [keyof So40, string, string][] = [
  ["zb", "Tổng trở cơ sở ZB", "Ω thứ cấp"], ["t", "Thời gian trễ", "s"],
  ["off", "Offset (đỉnh vòng tròn)", "% ZB"], ["dk", "Đường kính", "% ZB"],
  ["xd", "Xd máy phát", "tương đối"], ["xdp", "X'd máy phát", "tương đối"],
  ["xq", "Xq máy phát", "tương đối"], ["td0", "T'd0 (giả định)", "s"],
  ["xt", "MBA T1", "tương đối"], ["xs", "Lưới 220 kV tương đương (giả định)", "tương đối"],
]
const ktCua = (ts: TriSo): So40 => ts.kt ?? MAC_DINH_40
const CO78 = true // GĐ17: phần 78 đã lưu thật trên máy chủ
const DB: [keyof TriSo78, string, string][] = [
  ["zbase", "Tổng trở cơ sở ZBase", "Ω thứ cấp"], ["za", "ZA (phía lưới)", "% ZBase"],
  ["zb", "ZB (phía máy phát)", "% ZBase"], ["zc", "ZC (ranh giới vùng 1)", "% ZBase"],
  ["sa", "Góc khởi động StartAngle", "°"], ["ta", "Góc cắt TripAngle", "°"],
  ["n1", "Số lần trượt vùng 1 (N1Limit)", "lần"], ["n2", "Số lần trượt vùng 2 (N2Limit)", "lần"],
  ["h", "Hằng số quán tính H (giả định)", "s"], ["xdd", "Đường dây tới điểm ⑦ (giả định)", "tương đối"],
  ["ke", "Áp máy phát / áp lưới khi bơm dao động (giả định)", "lần"],
]

const CD: [Exclude<keyof TriSo64, "nguon">, string, string][] = [
  ["u59", "59N: ngưỡng (cuộn tam giác hở TU901)", "% áp pha"], ["t59", "59N: thời gian", "s"],
  ["uf", "64N sóng cơ bản UNFund>", "% áp pha"], ["tf", "64N sóng cơ bản tUNFund", "s"],
  ["beta", "64N hài bậc 3: Beta", ""], ["t3", "64N hài bậc 3: t3rdH (chỉ báo)", "s"],
  ["ut3blk", "UT3BlkLevel (dưới thì khóa)", "%"], ["un3", "UN3rdH< (chỉ ghi, không dùng)", "%"],
  ["ubN", "Áp pha cơ sở phía trung tính", "V thứ cấp"], ["ubTD", "Áp pha cơ sở tam giác hở", "V thứ cấp"],
  ["ubT3", "Áp pha cơ sở hài bậc 3 đầu cực", "V thứ cấp"],
  ["e3", "Hài bậc 3 lúc bình thường (ước lượng)", "% áp pha"], ["a", "Phần hài bậc 3 ở trung tính (ước lượng)", "%"],
]

const CS: [Exclude<keyof TriSo32, "nguon" | "tu" | "ti">, string, string][] = [
  ["pct", "Ngưỡng công suất ngược", "% SB"], ["t", "Thời gian trễ", "s"],
  ["ib", "Dòng định mức tính SB", "A sơ cấp"], ["ub", "Áp định mức tính SB", "V"],
  ["khoa", "Khóa khi dòng hoặc áp nhỏ hơn", "% định mức"],
]

const NS: [Exclude<keyof TriSo46, "nguon" | "ti">, string, string][] = [
  ["ib", "Dòng định mức IB", "A sơ cấp"], ["aPct", "Cấp 1 báo động – ngưỡng", "% IB"], ["aT", "Cấp 1 báo động – thời gian", "s"],
  ["tPct", "Cấp 2 cắt – ngưỡng", "% IB"], ["A", "Hệ số A", ""], ["P", "Số mũ P", ""], ["B", "Hệ số B", ""], ["C", "Hệ số C", ""], ["K", "Hệ số K", ""],
]

const QA: [Exclude<keyof TriSo59, "nguon">, string, string][] = [
  ["pct", "Ngưỡng tác động", "% UB"], ["ub", "Điện áp định mức UB", "V"], ["t", "Thời gian trễ", "s"],
]

const KA: [Exclude<keyof TriSo27, "nguon">, string, string][] = [
  ["pct", "Ngưỡng tác động", "% UB"], ["t", "Thời gian trễ", "s"], ["khoa", "Mức khóa (bất kỳ pha nào dưới)", "% UB"],
  ["ub", "Điện áp định mức UB", "V"], ["blk", "Khóa chức năng – mức", "% UB"], ["tBlk", "Khóa chức năng – thời gian", "s"],
]

const TS81: [Exclude<keyof TriSo81, "nguon">, string, string][] = [
  ["hF1", "81H cấp 1 – ngưỡng", "Hz"], ["hT1", "81H cấp 1 – thời gian", "s"],
  ["hF2", "81H cấp 2 – ngưỡng", "Hz"], ["hT2", "81H cấp 2 – thời gian", "s"],
  ["hF3", "81H cấp 3 – ngưỡng", "Hz"], ["hT3", "81H cấp 3 – thời gian", "s"],
  ["lF1", "81L cấp 1 – ngưỡng", "Hz"], ["lT1", "81L cấp 1 – thời gian", "s"],
  ["lF2", "81L cấp 2 – ngưỡng", "Hz"], ["lT2", "81L cấp 2 – thời gian", "s"],
  ["lF3", "81L cấp 3 – ngưỡng", "Hz"], ["lT3", "81L cấp 3 – thời gian", "s"],
  ["khoa", "Mức khóa (áp thứ tự thuận dưới)", "% UB"], ["ub", "Điện áp định mức UB", "V"],
]

const TS64R: [Exclude<keyof TriSo64R, "nguon">, string, string][] = [
  ["r1", "Cấp 1 – ngưỡng điện trở (báo tín hiệu)", "kΩ"], ["t1", "Cấp 1 – thời gian", "s"],
  ["r2", "Cấp 2 – ngưỡng điện trở (cắt)", "kΩ"], ["t2", "Cấp 2 – thời gian", "s"],
  ["rp", "Điện trở ngoài Rp (RJ1D)", "Ω"], ["r", "Điện trở R trong RXTTE4", "Ω"],
  ["c", "Tụ chặn C", "µF"], ["uBom", "Áp bơm vào mạch rotor", "V"],
]
const TS50: [Exclude<keyof TriSo50, "nguon">, string, string][] = [
  ["iPct", "Ngưỡng dòng I>", "% IB"], ["ib", "Dòng cơ bản IB", "A"],
  ["uMo", "U< – dưới mức này cho phép", "% UB"], ["uKhoa", "U> – trên mức này khóa", "% UB"],
  ["t", "Thời gian", "s"], ["ub", "Điện áp định mức UB", "V"],
]
const TS51: [Exclude<keyof TriSo51, "nguon">, string, string][] = [
  ["a", "Ngưỡng cắt I>", "A sơ cấp"], ["ct", "Tỷ số TI 21TA0", "A / 1 A"],
  ["t", "Thời gian cài đặt", "s"], ["tThuc", "Thời gian thực đo (dùng mô phỏng)", "s"],
]
const TS24: [Exclude<keyof TriSo24, "nguon">, string, string][] = [
  ["a1", "Cấp 1 – ngưỡng (báo động)", "% UB/f"], ["t1", "Cấp 1 – thời gian", "s"],
  ["vLo", "Cấp 2 – điểm 1: mức", "% UB/f"], ["p1", "Cấp 2 – điểm 1: thời gian", "s"],
  ["x2", "Cấp 2 – điểm 2: mức", "% UB/f"], ["p2", "Cấp 2 – điểm 2: thời gian", "s"],
  ["x3", "Cấp 2 – điểm 3: mức", "% UB/f"], ["p3", "Cấp 2 – điểm 3: thời gian", "s"],
  ["x4", "Cấp 2 – điểm 4: mức", "% UB/f"], ["p4", "Cấp 2 – điểm 4: thời gian", "s"],
  ["x5", "Cấp 2 – điểm 5: mức", "% UB/f"], ["p5", "Cấp 2 – điểm 5: thời gian", "s"],
  ["vHi", "Cấp 2 – điểm 6: mức (V/Hz >>)", "% UB/f"], ["p6", "Cấp 2 – điểm 6: thời gian", "s"],
  ["tMin", "Từ điểm 6 trở lên: thời gian cắt", "s"], ["tMax", "tMax (thời gian dài nhất)", "s"],
  ["ub", "Điện áp định mức UB", "V"],
]

function sangChu(ts: TriSo): Chu {
  const c: Chu = { nguon: ts.nguon }
  for (const r of ["g", "t"] as const) for (const [k] of NHAN_SO) c[`${r}.${k}`] = vn(laDoc(k) ? ts[r][k] * 100 : ts[r][k])
  for (const [b] of BEN) { c[`${b}.inPrim`] = vn(ts[b].inPrim); c[`${b}.ct`] = vn(ts[b].ct) }
  for (const [k] of KC) c[`kc.${k}`] = vn(kcCua(ts)[k])
  c.nguon21 = ts.nguon21 ?? MAC_DINH_21.nguon
  for (const [k] of KT) c[`kt.${k}`] = vn(ktCua(ts)[k])
  c.nguon40 = ts.nguon40 ?? MAC_DINH_40.nguon
  if (CO78) {
    const d = layS78(ts)
    for (const [k] of DB) c[`db.${k}`] = vn(d[k] as number)
    c["db.v2"] = d.v2 ? "1" : "0"
    c.nguon78 = d.nguon
  }
  const s64 = layS64(ts)
  for (const [k] of CD) c[`cd.${k}`] = vn(s64[k])
  c.nguon64 = s64.nguon
  const s32 = layS32(ts)
  for (const [k] of CS) c[`cs.${k}`] = vn(s32[k])
  c.nguon32 = s32.nguon
  const s46 = layS46(ts)
  for (const [k] of NS) c[`ns.${k}`] = vn(s46[k])
  c.nguon46 = s46.nguon
  const s59 = layS59(ts)
  for (const [k] of QA) c[`qa.${k}`] = vn(s59[k])
  c.nguon59 = s59.nguon
  const s27 = layS27(ts)
  for (const [k] of KA) c[`ka.${k}`] = vn(s27[k])
  c.nguon27 = s27.nguon
  const s81 = layS81(ts)
  for (const [k] of TS81) c[`ts81.${k}`] = vn(s81[k])
  c.nguon81 = s81.nguon
  const s24 = layS24(ts)
  for (const [k] of TS24) c[`ts24.${k}`] = vn(s24[k])
  c.nguon24 = s24.nguon
  const s64r = layS64R(ts)
  for (const [k] of TS64R) c[`ts64r.${k}`] = vn(s64r[k])
  c.nguon64r = s64r.nguon
  const s50 = layS50(ts)
  for (const [k] of TS50) c[`ts50.${k}`] = vn(s50[k])
  c.nguon50 = s50.nguon
  const s51 = layS51(ts)
  for (const [k] of TS51) c[`ts51gn.${k}`] = vn(s51[k])
  c.nguon51gn = s51.nguon
  return c
}

export function RoLeBienSoan() {
  const [goc, setGoc] = useState<TriSo | null>(null)
  const [c, setC] = useState<Chu>({})
  const [loiTai, setLoiTai] = useState<string | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [dang, setDang] = useState(false)
  const tai = useCallback(() => {
    setLoiTai(null)
    api<TriSo>("/hoc-ro-le/tri-so").then((t) => { setGoc(t); setC(sangChu(t)) }).catch((e: Error) => setLoiTai(e.message))
  }, [])
  useEffect(tai, [tai])

  if (loiTai) return (
    <Alert variant="destructive"><AlertTitle>Không tải được trị số rơ le</AlertTitle>
      <AlertDescription className="flex items-center gap-2">{loiTai}<Button size="sm" variant="outline" onClick={tai}><RefreshCw /> Thử lại</Button></AlertDescription></Alert>
  )
  if (!goc) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>

  const doi = sangChu(goc)
  const coSua = Object.keys(c).some((k) => c[k] !== doi[k])
  const so = (k: string) => Number((c[k] ?? "").trim().replace(",", "."))
  const luu = async () => {
    setLoi(null)
    const bv = (r: "g" | "t") => Object.fromEntries(NHAN_SO.map(([k]) => [k, laDoc(k) ? so(`${r}.${k}`) / 100 : so(`${r}.${k}`)]))
    const body = {
      g: bv("g"), t: bv("t"),
      ben15: { inPrim: so("ben15.inPrim"), ct: so("ben15.ct") }, ben220: { inPrim: so("ben220.inPrim"), ct: so("ben220.ct") },
      nguon: c.nguon.trim(),
      kc: Object.fromEntries(KC.map(([k]) => [k, so(`kc.${k}`)])),
      nguon21: (c.nguon21 ?? "").trim(),
      kt: Object.fromEntries(KT.map(([k]) => [k, so(`kt.${k}`)])),
      nguon40: (c.nguon40 ?? "").trim(),
      cd: Object.fromEntries(CD.map(([k]) => [k, so(`cd.${k}`)])),
      nguon64: (c.nguon64 ?? "").trim(),
      cs: Object.fromEntries(CS.map(([k]) => [k, so(`cs.${k}`)])),
      nguon32: (c.nguon32 ?? "").trim(),
      ns: Object.fromEntries(NS.map(([k]) => [k, so(`ns.${k}`)])),
      nguon46: (c.nguon46 ?? "").trim(),
      qa: Object.fromEntries(QA.map(([k]) => [k, so(`qa.${k}`)])),
      nguon59: (c.nguon59 ?? "").trim(),
      ka: Object.fromEntries(KA.map(([k]) => [k, so(`ka.${k}`)])),
      nguon27: (c.nguon27 ?? "").trim(),
      ts81: Object.fromEntries(TS81.map(([k]) => [k, so(`ts81.${k}`)])),
      nguon81: (c.nguon81 ?? "").trim(),
      ts24: Object.fromEntries(TS24.map(([k]) => [k, so(`ts24.${k}`)])),
      nguon24: (c.nguon24 ?? "").trim(),
      ts64r: Object.fromEntries(TS64R.map(([k]) => [k, so(`ts64r.${k}`)])),
      nguon64r: (c.nguon64r ?? "").trim(),
      ts50: Object.fromEntries(TS50.map(([k]) => [k, so(`ts50.${k}`)])),
      nguon50: (c.nguon50 ?? "").trim(),
      ts51gn: Object.fromEntries(TS51.map(([k]) => [k, so(`ts51gn.${k}`)])),
      nguon51gn: (c.nguon51gn ?? "").trim(),
      ...(CO78 ? { db: { ...Object.fromEntries(DB.map(([k]) => [k, so(`db.${k}`)])), v2: c["db.v2"] === "1" }, nguon78: (c.nguon78 ?? "").trim() } : {}),
    }
    const tatCa = [...Object.values(body.g), ...Object.values(body.t), body.ben15.inPrim, body.ben15.ct, body.ben220.inPrim, body.ben220.ct, ...Object.values(body.kc), ...Object.values(body.kt), ...Object.values(body.cd), ...Object.values(body.cs), ...Object.values(body.ns), ...Object.values(body.qa), ...Object.values(body.ka), ...Object.values(body.ts81), ...Object.values(body.ts24), ...Object.values(body.ts64r), ...Object.values(body.ts50), ...Object.values(body.ts51gn), ...(CO78 ? DB.map(([k]) => so(`db.${k}`)) : [])]
    if (tatCa.some((v) => Number.isNaN(v))) { setLoi("Mỗi ô phải là một con số"); return }
    setDang(true)
    try {
      const t = await api<TriSo>("/bien-soan/tri-so-ro-le", { method: "PUT", body })
      setGoc(t); setC(sangChu(t)); toast.success("Đã lưu trị số chỉnh định rơ le")
    } catch (e) { setLoi((e as Error).message) } finally { setDang(false) }
  }
  const o = (k: string, hau?: string) => (
    <div className="flex items-center gap-1.5">
      <Input value={c[k] ?? ""} onChange={(e) => setC({ ...c, [k]: e.target.value })} inputMode="decimal"
        className={"h-8 w-24 text-right" + (c[k] !== doi[k] ? " border-blue-500" : "")} />
      {hau && <span className="text-[12px] text-muted-foreground">{hau}</span>}
    </div>
  )

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số chỉnh định rơ le so lệch – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở Đào tạo và diễn tập → Mô phỏng nguyên lý → Rơ le: đồ thị đặc tính, kết quả các điểm sự cố, bơm dòng thử và nút "Về số chỉnh định thật" đều lấy số ở đây. Người học sửa thử trên trang học không ảnh hưởng số này.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full max-w-2xl text-[14px]">
              <thead><tr className="border-b text-left text-[13px] text-muted-foreground">
                <th className="py-2 pr-3 font-medium">Trị số</th><th className="py-2 pr-3 font-medium">87G (RJ1A)</th><th className="py-2 font-medium">87T / 87GT (RJ1A, RJ1B)</th>
              </tr></thead>
              <tbody>
                {NHAN_SO.map(([k, t]) => (
                  <tr key={k} className="border-b last:border-0">
                    <td className="py-1.5 pr-3">{t}</td>
                    <td className="py-1.5 pr-3">{o(`g.${k}`, laDoc(k) ? "%" : "× In")}</td>
                    <td className="py-1.5">{o(`t.${k}`, laDoc(k) ? "%" : "× In")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grid max-w-2xl gap-3 sm:grid-cols-2">
            {BEN.map(([b, t]) => (
              <div key={b} className="space-y-1.5 rounded-lg border p-3">
                <div className="text-[13px] font-semibold">{t}</div>
                <label className="flex items-center justify-between gap-2 text-[13px]">Dòng định mức sơ cấp (In){o(`${b}.inPrim`, "A")}</label>
                <label className="flex items-center justify-between gap-2 text-[13px]">Tỉ số CT{o(`${b}.ct`, "/1")}</label>
              </div>
            ))}
          </div>
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu (hiện dưới tiêu đề trang học)</span>
            <Textarea rows={2} value={c.nguon ?? ""} onChange={(e) => setC({ ...c, nguon: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ khoảng cách 21 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "21 · Khoảng cách": hai vòng tròn trên mặt phẳng R–X, thời gian cắt, kết quả các điểm sự cố và bơm thử. Dòng lấy từ CT trung tính, áp lấy từ TU901.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {KC.map(([k, t, hau]) => {
              const th = (k === "z1" || k === "z2") && !Number.isNaN(so(`kc.${k}`) * so("kc.k"))
              return (
                <label key={k} className={"flex items-center justify-between gap-2 text-[13px]" + (k === "k" ? " sm:col-span-2" : "")}>
                  <span>{t}{th && <span className="block text-[12px] text-muted-foreground">= {vn(Math.round(so(`kc.${k}`) * so("kc.k") * 100) / 100)} Ω thứ cấp</span>}</span>
                  {o(`kc.${k}`, hau)}
                </label>
              )
            })}
          </div>
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 21</span>
            <Textarea rows={2} value={c.nguon21 ?? ""} onChange={(e) => setC({ ...c, nguon21: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ mất kích từ 40 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "40 · Mất kích từ": vòng tròn trên mặt phẳng R–X, thời gian cắt, bơm thử và đường đi của tổng trở khi mất kích từ (tính từ Xd, X'd, Xq, T'd0, T1, lưới). Hệ số quy đổi Ω dùng chung với 21.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {KT.map(([k, t, hau]) => {
              const zb = so("kt.zb"), th = (k === "off" || k === "dk") && !Number.isNaN(so(`kt.${k}`) * zb)
              return (
                <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                  <span>{t}{th && <span className="block text-[12px] text-muted-foreground">= {vn(Math.round(so(`kt.${k}`) * zb) / 100)} Ω thứ cấp</span>}</span>
                  {o(`kt.${k}`, hau)}
                </label>
              )
            })}
          </div>
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 40</span>
            <Textarea rows={2} value={c.nguon40 ?? ""} onChange={(e) => setC({ ...c, nguon40: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      {CO78 && (
        <Card>
          <CardHeader>
            <CardTitle className="t-the">Trị số bảo vệ mất đồng bộ 78 – Đồng Nai 4, tổ máy H1</CardTitle>
            <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "78": hình thoi trên mặt phẳng R–X, đếm số lần trượt cực, bơm dao động và tình huống ⑦ (ngắn mạch lưới cắt chậm). Hệ số quy đổi Ω dùng chung với 21.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
              {DB.map(([k, t, hau]) => {
                const zb = so("db.zbase"), th = (k === "za" || k === "zb" || k === "zc") && !Number.isNaN(so(`db.${k}`) * zb)
                return (
                  <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                    <span>{t}{th && <span className="block text-[12px] text-muted-foreground">= {vn(Math.round(so(`db.${k}`) * zb) / 100)} Ω thứ cấp</span>}</span>
                    {o(`db.${k}`, hau)}
                  </label>
                )
              })}
              <label className="flex items-center justify-between gap-2 text-[13px]">
                <span>Vùng 2 (đoạn C–A)</span>
                <span className="flex items-center gap-1.5">
                  <input type="checkbox" className="size-4" checked={c["db.v2"] === "1"} onChange={(e) => setC({ ...c, "db.v2": e.target.checked ? "1" : "0" })} />
                  <span className="text-[12px] text-muted-foreground">{c["db.v2"] === "1" ? "Bật" : "Tắt"}</span>
                </span>
              </label>
            </div>
            <label className="block max-w-2xl space-y-1 text-[13px]">
              <span>Nguồn số liệu 78</span>
              <Textarea rows={2} value={c.nguon78 ?? ""} onChange={(e) => setC({ ...c, nguon78: e.target.value })} />
            </label>
          </CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ chạm đất stato 64S (59N + 64N) – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "64S": cuộn stato, hai thước điện áp sóng cơ bản và biểu đồ sóng hài bậc 3. Ngưỡng ghi theo % điện áp pha; số V thứ cấp tự tính bên dưới.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {CD.map(([k, t, hau]) => {
              const coSo = k === "u59" ? so("cd.ubTD") : k === "uf" || k === "un3" ? so("cd.ubN") : k === "ut3blk" ? so("cd.ubT3") : NaN
              const v = (so(`cd.${k}`) / 100) * coSo
              return (
                <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                  <span>{t}{!Number.isNaN(v) && <span className="block text-[12px] text-muted-foreground">= {vn(Math.round(v * 1000) / 1000)} V thứ cấp</span>}</span>
                  {o(`cd.${k}`, hau)}
                </label>
              )
            })}
          </div>
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 64S</span>
            <Textarea rows={2} value={c.nguon64 ?? ""} onChange={(e) => setC({ ...c, nguon64: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ công suất ngược 32 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "32": mặt phẳng P–Q, tình huống ⑧, ⑨ và bơm thử. TU 15750/110, TI 10000/1 cố định; số MW sơ cấp, VA thứ cấp tự tính bên dưới.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {CS.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`cs.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            const v = { ...layS32(goc), ...Object.fromEntries(CS.map(([k]) => [k, so(`cs.${k}`)])) } as TriSo32
            const r = tinh32(v)
            return CS.some(([k]) => Number.isNaN(so(`cs.${k}`))) ? null
              : <p className="text-[12px] text-muted-foreground">SB = {vn(Math.round(r.sb * 100) / 100)} MVA · ngưỡng = {vn(Math.round(r.pTrip * 100) / 100)} MW sơ cấp = {vn(Math.round(r.vaTrip * 100) / 100)} VA thứ cấp · khóa khi dòng &lt; {vn(Math.round(r.iKhoa * 10000) / 10000)} A hoặc áp &lt; {vn(Math.round(r.uKhoa * 100) / 100)} V thứ cấp</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 32</span>
            <Textarea rows={2} value={c.nguon32 ?? ""} onChange={(e) => setC({ ...c, nguon32: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ dòng thứ tự nghịch 46 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "46": đồ thị thời gian theo dòng nghịch, tình huống ⑩ và bơm thử. TI trung tính 10000/1 cố định. Cấp 2: t = (A / ((I2 / I2đặt)^P − C) + B) · K, không giới hạn thời gian lớn nhất.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {NS.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ns.${k}`, hau || undefined)}
              </label>
            ))}
          </div>
          {(() => {
            if (NS.some(([k]) => Number.isNaN(so(`ns.${k}`)))) return null
            const v = { ...layS46(goc), ...Object.fromEntries(NS.map(([k]) => [k, so(`ns.${k}`)])) } as TriSo46
            const r = tinh46(v), t = tCat46(v, 0.095)
            return <p className="text-[12px] text-muted-foreground">Báo động từ {vn(r.aA)} A thứ cấp ({vn(Math.round(r.aA * v.ti))} A sơ cấp) · cắt từ {vn(r.tA)} A thứ cấp ({vn(Math.round(r.tA * v.ti))} A sơ cấp) · ví dụ bơm 0,095 A: {t != null ? `cắt sau ${giay(t)}` : "không cắt"}</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 46</span>
            <Textarea rows={2} value={c.nguon46 ?? ""} onChange={(e) => setC({ ...c, nguon46: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ quá điện áp 59 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "59": đồ thị điện áp theo thời gian, tình huống ⑪ và bơm thử. Một cấp, thời gian độc lập; áp lấy TU901 (TU9H1) 15750/100 V.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {QA.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`qa.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (QA.some(([k]) => Number.isNaN(so(`qa.${k}`)))) return null
            const v = { ...layS59(goc), ...Object.fromEntries(QA.map(([k]) => [k, so(`qa.${k}`)])) } as TriSo59
            const r = tinh59(v)
            return <p className="text-[12px] text-muted-foreground">Ngưỡng cắt {vn(r.vTrip)} V thứ cấp (pha) · {vn(Math.round(r.kvTrip * 100) / 100)} kV sơ cấp (dây) · cắt sau {vn(v.t)} s</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 59</span>
            <Textarea rows={2} value={c.nguon59 ?? ""} onChange={(e) => setC({ ...c, nguon59: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ kém điện áp 27 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "27": đồ thị điện áp theo thời gian, tình huống ⑪, các điểm ngắn mạch và bơm thử. Một cấp, thời gian độc lập, chỉ làm việc khi MC 901 đóng có tải; áp lấy TU901 (TU9H1) 15750/100 V.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {KA.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ka.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (KA.some(([k]) => Number.isNaN(so(`ka.${k}`)))) return null
            const v = { ...layS27(goc), ...Object.fromEntries(KA.map(([k]) => [k, so(`ka.${k}`)])) } as TriSo27
            const r = tinh27(v)
            return <p className="text-[12px] text-muted-foreground">Ngưỡng cắt {vn(r.vTrip)} V thứ cấp (pha) · {vn(Math.round(r.kvTrip * 100) / 100)} kV sơ cấp (dây) · cắt sau {vn(v.t)} s · khóa dưới {vn(r.vKhoa)} V · khóa chức năng dưới {vn(r.vBlk)} V quá {vn(v.tBlk)} s</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 27</span>
            <Textarea rows={2} value={c.nguon27 ?? ""} onChange={(e) => setC({ ...c, nguon27: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ tần số 81H / 81L – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "81": đồ thị tần số theo thời gian, tình huống ⑫ ⑬, các điểm ngắn mạch và bơm thử. Mỗi chức năng ba cấp, thời gian độc lập; các cấp trùng ngưỡng và thời gian được gộp làm một. Áp lấy TU901 (TU9H1) 15750/110 V.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {TS81.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ts81.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (TS81.some(([k]) => Number.isNaN(so(`ts81.${k}`)))) return null
            const v = { ...layS81(goc), ...Object.fromEntries(TS81.map(([k]) => [k, so(`ts81.${k}`)])) } as TriSo81
            const r = tinh81(v)
            return <p className="text-[12px] text-muted-foreground">Khóa khi áp thứ tự thuận dưới {vn(r.vKhoa)} V thứ cấp · {vn(Math.round(r.kvKhoa * 1000) / 1000)} kV sơ cấp (pha)</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 81</span>
            <Textarea rows={2} value={c.nguon81 ?? ""} onChange={(e) => setC({ ...c, nguon81: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ quá kích từ 24G (V/Hz) – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "24G": đồ thị V/Hz, đặc tuyến cấp 2, tình huống 14 ⑮, các điểm ngắn mạch và bơm thử. V/Hz = (U/UB) : (f/50). Cấp 2 đếm cộng dồn theo sáu điểm đặc tuyến (nối thẳng, không lâu hơn tMax); từ điểm 6 trở lên cắt sau thời gian riêng. Áp lấy TU901 (TU9H1) 15750/110 V.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {TS24.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ts24.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (TS24.some(([k]) => Number.isNaN(so(`ts24.${k}`)))) return null
            const v = { ...layS24(goc), ...Object.fromEntries(TS24.map(([k]) => [k, so(`ts24.${k}`)])) } as TriSo24
            const V = (x: number) => vn(Math.round(uDm24(v) * x) / 100)
            const t128 = tCap2(v, 128)
            return <p className="text-[12px] text-muted-foreground">Ở 50 Hz: cấp 1 {V(v.a1)} V; điểm 6 {V(v.vHi)} V (pha thứ cấp){t128 != null ? ` · ví dụ 128 % cắt sau ${vn(Math.round(t128))} s` : ""}</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 24G</span>
            <Textarea rows={2} value={c.nguon24 ?? ""} onChange={(e) => setC({ ...c, nguon24: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ chạm đất rotor 64R – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "64R": sơ đồ mạch rotor, đồ thị điện trở, tình huống 16 17 và bơm thử. Bộ bơm RXTTE4 + REG670, nguồn bơm lấy từ TU9T1 (luôn có áp). Cấp 1 chỉ báo tín hiệu; cấp 2 cắt MC 901, FCB và dừng máy.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {TS64R.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ts64r.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (TS64R.some(([k]) => Number.isNaN(so(`ts64r.${k}`)))) return null
            const v = { ...layS64R(goc), ...Object.fromEntries(TS64R.map(([k]) => [k, so(`ts64r.${k}`)])) } as TriSo64R
            return <p className="text-[12px] text-muted-foreground">Dòng rơ le đo (qua biến dòng 1:10): cấp 1 {vn(Math.round(iRL(v, v.r1)))} mA · cấp 2 {vn(Math.round(iRL(v, v.r2)))} mA · chạm đất chết {vn(Math.round(iRL(v, 0)))} mA</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 64R</span>
            <Textarea rows={2} value={c.nguon64r ?? ""} onChange={(e) => setC({ ...c, nguon64r: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ quá dòng kiểm tra áp 27/50 (chết máy) – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "27/50": tình huống 18 đóng nhầm MC 901, ngắn mạch và bơm thử. Cắt khi dòng lớn hơn I{">"} trong lúc rơ le cho phép (áp dây lớn nhất dưới U{"<"}; lên trên U{">"} thì khóa). Dòng lấy TI trung tính 10000/1, áp lấy TU9H1 (TU901) 15750/110 V. Chỉ cắt MC 901.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {TS50.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ts50.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (TS50.some(([k]) => Number.isNaN(so(`ts50.${k}`)))) return null
            const v = { ...layS50(goc), ...Object.fromEntries(TS50.map(([k]) => [k, so(`ts50.${k}`)])) } as TriSo50
            const q = tinh50(v)
            return <p className="text-[12px] text-muted-foreground">Thứ cấp: dòng cắt {vn(q.aTrip)} A · cho phép dưới {vn(q.vMo)} V · khóa trên {vn(q.vKhoa)} V (áp pha khi bơm 3 pha)</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 27/50</span>
            <Textarea rows={2} value={c.nguon50 ?? ""} onChange={(e) => setC({ ...c, nguon50: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số bảo vệ so lệch ngang máy phát 51GN – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở trang Mô phỏng Rơ le khi chọn "51GN": tình huống 19 chập vòng, 20 chạm giữa hai nhánh, ngắn mạch và bơm thử. Cắt khi dòng qua TI 21TA0 (đặt trên đường nối các điểm trung tính) từ ngưỡng trở lên; mô phỏng dùng thời gian thực đo nếu lớn hơn thời gian cài. Cắt MC 901, MC FCB, dừng máy.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid max-w-2xl gap-x-6 gap-y-2 sm:grid-cols-2">
            {TS51.map(([k, t, hau]) => (
              <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
                <span>{t}</span>
                {o(`ts51gn.${k}`, hau)}
              </label>
            ))}
          </div>
          {(() => {
            if (TS51.some(([k]) => Number.isNaN(so(`ts51gn.${k}`)))) return null
            const v = { ...layS51(goc), ...Object.fromEntries(TS51.map(([k]) => [k, so(`ts51gn.${k}`)])) } as TriSo51
            return <p className="text-[12px] text-muted-foreground">Thứ cấp: ngưỡng {vn(v.a / v.ct)} A · ước lượng cắt từ {vongCat(v, 3) ?? "—"} vòng chập (nhánh nối N3), {vongCat(v, 1) ?? "—"} vòng (nhánh khác)</p>
          })()}
          <label className="block max-w-2xl space-y-1 text-[13px]">
            <span>Nguồn số liệu 51GN</span>
            <Textarea rows={2} value={c.nguon51gn ?? ""} onChange={(e) => setC({ ...c, nguon51gn: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      {loi && <Alert variant="destructive"><AlertTitle>Chưa lưu</AlertTitle><AlertDescription>{loi}</AlertDescription></Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={dang || !coSua} onClick={() => void luu()}>{dang && <Spinner className="size-4" />}Lưu trị số</Button>
        <Button variant="outline" disabled={dang || !coSua} onClick={() => { setC(doi); setLoi(null) }}>Bỏ thay đổi</Button>
        {coSua && <span className="text-[13px] text-blue-700">Có thay đổi chưa lưu (ô viền xanh)</span>}
      </div>
    </div>
  )
}
