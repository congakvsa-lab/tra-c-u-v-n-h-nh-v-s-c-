// Biên soạn → Kích từ (GĐ30 F151, GĐ31 F159): sửa trị số dùng cho trang Mô phỏng nguyên lý → Hệ thống kích từ.
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Plus, RefreshCw, RotateCcw, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { api } from "./api"
import type { TriSoKT } from "./kichTuMoHinh"

type SoKT = Exclude<keyof TriSoKT, "dacTinh" | "nguon">
const O: [SoKT, string, string][] = [
  ["uDm", "Điện áp định mức máy phát", "kV"],
  ["rKt", "Điện trở cuộn kích từ", "Ω"],
  ["td0", "Hằng số thời gian cuộn kích từ khi không tải (T'd0)", "s"],
  ["moiTuNguong", "Ngắt mồi từ khi điện áp đạt (304 FLASH OFF LEVEL)", "%"],
  ["moiTuToiDa", "Mồi từ tối đa (305 FLASH MAX TIME, quá thì báo lỗi 28)", "s"],
  ["tFireAll", "Fire all trước khi mồi từ (311 t FIREALL FLASH)", "s"],
  ["khoiDongMem", "Khởi động mềm (SOFTSTART RAMP)", "s"],
  ["spMin", "Giới hạn dưới điểm đặt", "%"],
  ["spMax", "Giới hạn trên điểm đặt (REF UMAX fNOM)", "%"],
  ["buoc", "Mỗi lần bấm tăng / giảm", "%"],
  ["docGiu", "Giữ phím: chạy hết dải điểm đặt trong", "s"],
  ["uDu", "Điện áp dư sau dập từ", "%"],
  ["tLenToc", "Tuabin từ 0 lên tốc độ định mức", "s"],
  ["manMin", "MANUAL: điểm đặt dòng thấp nhất (2105, % dòng kích từ định mức)", "%"],
  ["manMax", "MANUAL: điểm đặt dòng cao nhất (2106)", "%"],
  ["docGiuMan", "MANUAL: giữ phím chạy hết dải trong (2103)", "s"],
]
/** GĐ31 – hòa lưới và điều khiển Q */
const O2: [SoKT, string, string][] = [
  ["sDm", "Công suất biểu kiến định mức", "MVA"],
  ["pMax", "Công suất tuabin tối đa", "MW"],
  ["iDm", "Dòng stator định mức", "A"],
  ["ieDm", "Dòng kích từ định mức (giới hạn phát nóng rotor)", "A"],
  ["xd", "Điện kháng đồng bộ dọc trục Xd", "đvtđ"],
  ["xq", "Điện kháng đồng bộ ngang trục Xq", "đvtđ"],
  ["xe", "Điện kháng T1 + lưới tương đương", "đvtđ"],
  ["heSoIe", "Hệ số dòng kích từ theo sức điện động", "A"],
  ["uLuoiChuan", "Áp lưới quy chuẩn (nấc T1, ứng với 15,75 kV)", "kV"],
  ["hoaGoc", "Điều kiện hòa: góc lệch δ ≤", "°"],
  ["hoaDf", "Điều kiện hòa: lệch tần số Δf ≤", "Hz"],
  ["hoaDu", "Điều kiện hòa: lệch áp ΔU ≤", "%"],
  ["tDongMC", "Thời gian đóng máy cắt 901", "s"],
  ["truotHoa", "Độ trượt đích của bộ hòa", "Hz"],
  ["docTai", "Tốc độ tăng / giảm tải", "MW/s"],
  ["buocLuoi", "Mỗi lần bấm tăng / giảm khi đã hòa lưới", "%"],
  ["qToc", "MVar control: tốc độ giữ Q", "MVAr/s"],
  ["qMin", "MVar control: Q đặt nhỏ nhất", "MVAr"],
  ["qMax", "MVar control: Q đặt lớn nhất", "MVAr"],
  ["qBuoc", "MVar control: bước Q mỗi lần ▲▼", "MVAr"],
]
const O3: [SoKT, string, string][] = [
  ["ghIeTh", "Dòng kích từ: mức bắt đầu tích nhiệt (1301)", "% Ie đm"],
  ["ghIeMax", "Dòng kích từ: mức trần (1303)", "% Ie đm"],
  ["ghIeT", "Dòng kích từ: thời gian cho phép ở trần (1305)", "s"],
  ["ghIeTc", "Dòng kích từ: hằng số tác động (1306)", "s"],
  ["ghIeNguoi", "Dòng kích từ: thời gian nguội (1307)", "s"],
  ["ghITh", "Dòng stator: mức bắt đầu tích nhiệt (1401)", "% I đm"],
  ["ghIEq", "Dòng stator: mức quy đổi (1403)", "% I đm"],
  ["ghIT", "Dòng stator: thời gian ở mức quy đổi (1404)", "s"],
  ["ghITc", "Dòng stator: hằng số tác động (1405)", "s"],
  ["ghINguoi", "Dòng stator: thời gian nguội (1406)", "s"],
  ["qp0", "Thiếu kích từ: Q ở P = 0 (1501)", "% S đm"],
  ["qp25", "Thiếu kích từ: Q ở P = 25 % (1502)", "% S đm"],
  ["qp50", "Thiếu kích từ: Q ở P = 50 % (1503)", "% S đm"],
  ["qp75", "Thiếu kích từ: Q ở P = 75 % (1504)", "% S đm"],
  ["qp100", "Thiếu kích từ: Q ở P = 100 % (1505)", "% S đm"],
  ["ghIeMin", "Dòng kích từ nhỏ nhất (1507)", "% Ie đm"],
  ["vhzDoc", "V/Hz: độ dốc (1911)", "%"],
  ["vhzU", "V/Hz: điện áp ở 50 Hz (1912)", "%"],
  ["vhzMax", "V/Hz: điện áp lớn nhất (1913)", "%"],
  ["vhzTre", "V/Hz: thời gian trễ (1914)", "s"],
]
/** GĐ34 – PSS (sổ setting 2025) */
const O4: [SoKT, string, string][] = [
  ["pssKs1", "PSS: hệ số khuếch đại KS1 (2003)", ""],
  ["pssPMin", "PSS: P nhỏ nhất để làm việc (2019)", "% S đm"],
  ["pssUMin", "PSS: điện áp nhỏ nhất (2021)", "%"],
  ["pssUMax", "PSS: điện áp lớn nhất (2020)", "%"],
  ["pssTOn", "PSS: thời gian chờ vào (2032)", "s"],
  ["pssGh", "PSS: giới hạn tín hiệu (2023)", "%"],
  ["hQt", "Hằng số quán tính tổ máy H", "s"],
  ["skSut", "Sự cố lưới thoáng qua: áp lưới còn", "%"],
]
/** GĐ35 – sự cố (đợt 5) */
const O5: [SoKT, string, string][] = [
  ["scTocMax", "Tốc độ vọt tối đa khi cắt 901 ở 170 MW", "%"],
  ["scTocVe", "Thời gian bộ điều tốc kéo tốc độ về 100 %", "s"],
  ["bv40Tre", "Trễ bảo vệ 40", "s"],
]
const TAT_CA = [...O, ...O2, ...O3, ...O4, ...O5]
const vn = (x: number) => String(Math.round(x * 10000) / 10000).replace(".", ",")
type Chu = { so: Record<string, string>; dt: [string, string][]; nguon: string }
const sangChu = (t: TriSoKT): Chu => ({
  so: Object.fromEntries(TAT_CA.map(([k]) => [k, vn(t[k])])),
  dt: t.dacTinh.map(([u, a]) => [vn(u), vn(a)]),
  nguon: t.nguon,
})
const so = (s: string) => Number(s.trim().replace(",", "."))

export function KichTuBienSoan() {
  const [goc, setGoc] = useState<TriSoKT | null>(null)
  const [c, setC] = useState<Chu | null>(null)
  const [loiTai, setLoiTai] = useState<string | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [dang, setDang] = useState(false)
  const tai = useCallback(() => {
    setLoiTai(null)
    api<TriSoKT>("/kich-tu/tri-so").then((t) => { setGoc(t); setC(sangChu(t)) }).catch((e: Error) => setLoiTai(e.message))
  }, [])
  useEffect(tai, [tai])

  if (loiTai) return (
    <Alert variant="destructive"><AlertTitle>Không tải được trị số kích từ</AlertTitle>
      <AlertDescription className="flex items-center gap-2">{loiTai}<Button size="sm" variant="outline" onClick={tai}><RefreshCw /> Thử lại</Button></AlertDescription></Alert>
  )
  if (!goc || !c) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>

  const doi = sangChu(goc)
  const coSua = JSON.stringify(c) !== JSON.stringify(doi)
  const luu = async () => {
    setLoi(null)
    const body = {
      ...Object.fromEntries(TAT_CA.map(([k]) => [k, so(c.so[k] ?? "")])),
      dacTinh: c.dt.map(([u, a]) => [so(u), so(a)]),
      nguon: c.nguon.trim(),
    }
    if ([...TAT_CA.map(([k]) => so(c.so[k] ?? "")), ...body.dacTinh.flat()].some((v) => Number.isNaN(v))) { setLoi("Mỗi ô phải là một con số"); return }
    setDang(true)
    try {
      const t = await api<TriSoKT>("/bien-soan/tri-so-kich-tu", { method: "PUT", body })
      setGoc(t); setC(sangChu(t)); toast.success("Đã lưu trị số kích từ")
    } catch (e) { setLoi((e as Error).message) } finally { setDang(false) }
  }
  const khoiPhuc = async () => {
    setLoi(null); setDang(true)
    try {
      const t = await api<TriSoKT>("/bien-soan/tri-so-kich-tu", { method: "DELETE" })
      setGoc(t); setC(sangChu(t)); toast.success("Đã khôi phục giá trị gốc")
    } catch (e) { setLoi((e as Error).message) } finally { setDang(false) }
  }
  const datDt = (i: number, j: 0 | 1, v: string) => setC({ ...c, dt: c.dt.map((r, k) => (k === i ? (j ? [r[0], v] : [v, r[1]]) : r)) })
  const vienDt = (i: number, j: 0 | 1) => (doi.dt[i]?.[j] !== c.dt[i][j] ? " border-blue-500" : "")

  const oSo = (ds: [SoKT, string, string][]) => (
    <div className="grid max-w-4xl gap-x-6 gap-y-2 sm:grid-cols-2">
      {ds.map(([k, t, hau]) => (
        <label key={k} className="flex items-center justify-between gap-2 text-[13px]">
          <span>{t}</span>
          <div className="flex items-center gap-1.5">
            <Input value={c.so[k] ?? ""} onChange={(e) => setC({ ...c, so: { ...c.so, [k]: e.target.value } })} inputMode="decimal"
              className={"h-8 w-24 text-right" + (c.so[k] !== doi.so[k] ? " border-blue-500" : "")} />
            <span className="w-9 text-[12px] text-muted-foreground">{hau}</span>
          </div>
        </label>
      ))}
    </div>
  )

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="t-the">Trị số mô phỏng hệ thống kích từ UNITROL 5000 – Đồng Nai 4, tổ máy H1</CardTitle>
          <CardDescription>Dùng ở Đào tạo và diễn tập → Mô phỏng nguyên lý → Hệ thống kích từ. Điện áp đầu cực luôn lấy theo đặc tính không tải bên dưới; dòng kích từ không tải là dòng ở điểm 100 %.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="t-muc">Lên máy đến không tải (đợt 1)</div>
          {oSo(O)}
          <div className="t-muc">Hòa lưới và điều khiển Q (đợt 2)</div>
          {oSo(O2)}
          <div className="t-muc">Các bộ giới hạn (đợt 3, sổ setting 2025)</div>
          {oSo(O3)}
          <div className="t-muc">PSS (đợt 4, sổ setting 2025)</div>
          {oSo(O4)}
          <div className="t-muc">Sự cố (đợt 5)</div>
          {oSo(O5)}
          <div className="space-y-2">
            <div className="t-muc">Đặc tính không tải (điện áp đầu cực % – dòng kích từ A)</div>
            <div className="grid max-w-3xl grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-3">
              {c.dt.map(([u, a], i) => (
                <div key={i} className="flex items-center gap-1.5 text-[13px]">
                  <Input value={u} disabled={i === 0} onChange={(e) => datDt(i, 0, e.target.value)} inputMode="decimal" className={"h-8 w-16 text-right" + vienDt(i, 0)} />
                  <span className="text-muted-foreground">%</span>
                  <Input value={a} disabled={i === 0} onChange={(e) => datDt(i, 1, e.target.value)} inputMode="decimal" className={"h-8 w-20 text-right" + vienDt(i, 1)} />
                  <span className="text-muted-foreground">A</span>
                  {i > 0 && <Button size="icon" variant="ghost" className="size-7" aria-label="Xóa điểm" onClick={() => setC({ ...c, dt: c.dt.filter((_, k) => k !== i) })}><Trash2 className="size-3.5" /></Button>}
                </div>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => setC({ ...c, dt: [...c.dt, ["", ""]] })}><Plus /> Thêm điểm</Button>
          </div>
          <label className="block max-w-3xl space-y-1 text-[13px]">
            <span>Nguồn số liệu</span>
            <Textarea rows={3} value={c.nguon} onChange={(e) => setC({ ...c, nguon: e.target.value })} />
          </label>
        </CardContent>
      </Card>
      {loi && <Alert variant="destructive"><AlertTitle>Chưa lưu</AlertTitle><AlertDescription>{loi}</AlertDescription></Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={dang || !coSua} onClick={() => void luu()}>{dang && <Spinner className="size-4" />}Lưu trị số</Button>
        <Button variant="outline" disabled={dang || !coSua} onClick={() => { setC(doi); setLoi(null) }}>Bỏ thay đổi</Button>
        <Button variant="outline" disabled={dang} onClick={() => void khoiPhuc()}><RotateCcw /> Khôi phục giá trị gốc</Button>
        {coSua && <span className="text-[13px] text-blue-700">Có thay đổi chưa lưu (ô viền xanh)</span>}
      </div>
    </div>
  )
}
