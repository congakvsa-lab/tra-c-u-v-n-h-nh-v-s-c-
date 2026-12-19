// GIAO DIỆN MẪU – Diễn tập 7 bước theo trình tự Hiện tượng → Kiểm tra → Nguyên nhân → Hành động (GĐ12).
// Chỉ có trong bản mẫu `npm run mockup`. Dữ liệu là kịch bản 50BF MC 271 kèm mục kiểm tra đề xuất (mục "Cần xác nhận" trong SPEC.md).
import { useMemo, useState } from "react"
import { Check, CircleAlert, Clock, Search, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { KB_50BF_271 as KB } from "./moPhongMau"
import { laTT } from "./moPhongLogic"

const BUOC = ["Tình trạng trước sự cố", "Hiện tượng", "Xử lý ban đầu", "Kiểm tra", "Nguyên nhân", "Hành động", "Rút kinh nghiệm"]
type Cap = "hoc" | "luyen" | "sat-hach"
const CAP: { id: Cap; ten: string }[] = [{ id: "hoc", ten: "Học" }, { id: "luyen", ten: "Luyện" }, { id: "sat-hach", ten: "Sát hạch" }]
type ThId = "th1" | "th2" | "th3-1"

/** Mục kiểm tra đề xuất (chưa có trong biên bản): kiểm tra gì · thông số · vị trí · phút; kết quả và "cần kiểm tra" theo trường hợp */
type MucKT = { id: string; gi: string; thongSo: string; viTri: string; phut: number; kq: Record<ThId, string>; can: ThId[] }
const MUC_KT: MucKT[] = [
  { id: "bao-ve", gi: "Loại bảo vệ gửi lệnh cắt MC 271", thongSo: "Đèn, bản ghi sự kiện RED670, REL670, REG670", viTri: "Tủ bảo vệ ngăn 271 – phòng điều khiển trung tâm", phut: 2,
    kq: { th1: "RED670 tác động Trip, gửi lệnh cắt MC 271.", th2: "RED670 tác động Trip, gửi lệnh cắt MC 271.", "th3-1": "RED670 tác động Trip, gửi lệnh cắt MC 271." }, can: ["th1", "th2", "th3-1"] },
  { id: "rec670", gi: "Rơ-le REC670 ngăn 271", thongSo: "Tín hiệu Trip, Retrip, BFP TRBU, TCS TC1/TC2, SF6", viTri: "Tủ REC670 – phòng điều khiển trung tâm", phut: 2,
    kq: { th1: "Trip, Retrip, BFP TRBU, TCS TC1 OP, TCS TC2 OP.", th2: "Trip, Retrip, BFP TRBU. Không có TCS.", "th3-1": "SF6 cấp 1, SF6 cấp 2 (khóa mạch đóng/cắt), Trip, Retrip, BFP TRBU." }, can: ["th1", "th2", "th3-1"] },
  { id: "trip-coil", gi: "Mạch cuộn cắt Trip 1, Trip 2 MC 271", thongSo: "Điện trở cuộn cắt (Ω)", viTri: "Tủ máy cắt 271 tại trạm 220kV", phut: 5,
    kq: { th1: "Cả hai cuộn Trip đứt mạch.", th2: "Bình thường.", "th3-1": "Bình thường." }, can: ["th1"] },
  { id: "co-cau", gi: "Cơ cấu truyền động và tiếp điểm phụ MC 271", thongSo: "Chỉ thị vị trí, tiếp điểm phụ", viTri: "Tủ máy cắt 271 tại trạm 220kV", phut: 5,
    kq: { th1: "Bình thường.", th2: "Cơ cấu kẹt, tiếp điểm phụ không chuyển.", "th3-1": "Bình thường." }, can: ["th2"] },
  { id: "sf6", gi: "Áp suất khí SF6 MC 271", thongSo: "Đồng hồ áp lực SF6 (MPa)", viTri: "Tủ máy cắt 271 tại trạm 220kV", phut: 5,
    kq: { th1: "Bình thường, kim ở vùng xanh.", th2: "Bình thường, kim ở vùng xanh.", "th3-1": "Giảm mạnh, khí xì qua khớp nối và gioăng." }, can: ["th3-1"] },
  { id: "dc", gi: "Nguồn DC điều khiển MC 271", thongSo: "Điện áp DC (V), aptomat", viTri: "Tủ phân phối DC 220V", phut: 3,
    kq: { th1: "Bình thường, 220 V.", th2: "Bình thường, 220 V.", "th3-1": "Bình thường, 220 V." }, can: [] },
]
const DA_THANH_KT = new Set(["kt-bao-ve", "kt-rec670", "cu-dhv"])
const BAN_DAU = ["xac-nhan", "theo-doi-dung", "bao-cao-dau"]
const tenHd = (id: string) => KB.hanhDong.find((h) => h.id === id)?.ten ?? id
const tenTT = (tb: string, tt: string) => `${tt === "mo" ? "Mở" : "Đóng"} ${tb}`
const khoa = (b: (typeof KB.truongHop)[number]["buoc"][number]) => (laTT(b) ? `tb:${b.tt}:${b.tb}` : `hd:${b.hd}`)
const nhanKhoa = (k: string) => (k.startsWith("tb:") ? tenTT(k.split(":")[2], k.split(":")[1]) : tenHd(k.slice(3)))
const chuan = (th: ThId) => KB.truongHop.find((t) => t.id === th)!.buoc.filter((b) => laTT(b) || !DA_THANH_KT.has(b.hd)).map(khoa)

/** Danh sách hành động bước 6: gộp mọi trường hợp, bỏ hành động ban đầu và hành động đã thành mục kiểm tra, xếp lẫn cố định */
const DS_HD = (() => {
  const s = new Set<string>()
  KB.truongHop.forEach((t) => t.buoc.forEach((b) => { if (!laTT(b) && !DA_THANH_KT.has(b.hd) && !BAN_DAU.includes(b.hd)) s.add(b.hd) }))
  const a = [...s]; let seed = 7
  for (let i = a.length - 1; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; const j = Math.floor((seed / 233280) * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
})()
const DS_TT = [["271-1", "mo"], ["271-4", "mo"], ["271-15", "dong"], ["271-45", "dong"], ["273", "dong"], ["274", "dong"], ["272", "mo"], ["271", "dong"]] as const
const NGUOI_BAO = ["Trưởng ca", "Điều độ viên Quốc gia (A0)", "Điều độ miền (A2)", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"]
const DAP_AN_BAO = ["Trưởng ca", "Điều độ miền (A2)", "Lãnh đạo PXVH", "Lãnh đạo PXSC"]

function lcs(a: string[], b: string[]) {
  const d = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  return d[a.length][b.length]
}

export function DienTap7Mau() {
  const [cap, setCap] = useState<Cap>("luyen")
  const [th, setTh] = useState<ThId>("th1")
  const [buoc, setBuoc] = useState(0)
  const [daKT, setDaKT] = useState<string[]>([])
  const [chon, setChon] = useState<ThId | "">("")
  const [chot, setChot] = useState(false)
  const [lam, setLam] = useState<string[]>([])
  const [tim, setTim] = useState("")
  const [bao, setBao] = useState<string[]>([])

  const lamLai = (c = cap, t = th) => { setCap(c); setTh(t); setBuoc(0); setDaKT([]); setChon(""); setChot(false); setLam([]); setTim(""); setBao([]) }
  const phut = daKT.reduce((s, id) => s + (MUC_KT.find((m) => m.id === id)?.phut ?? 0), 0) + lam.length * 0.5
  const tenTh = (id: ThId) => KB.truongHop.find((t) => t.id === id)!.ten
  const soTh = (id: ThId) => (id === "th1" ? "1" : id === "th2" ? "2" : "3.1")

  const diem = useMemo(() => {
    const ch = chuan(th)
    const canKT = MUC_KT.filter((m) => m.can.includes(th))
    const kt = canKT.length ? (20 * canKT.filter((m) => daKT.includes(m.id)).length) / canKT.length : 20
    const nn = chon === th ? 20 : 0
    const khongThuoc = lam.filter((k) => !ch.includes(k))
    const ttSai = khongThuoc.filter((k) => k.startsWith("tb:")).length
    const hdSai = khongThuoc.length - ttSai
    const hd = Math.max(0, (40 * lcs(lam, ch)) / ch.length - 5 * hdSai - 10 * ttSai)
    const tg = phut <= KB.thoiGianChuan ? 20 : Math.max(0, 20 * (2 - phut / KB.thoiGianChuan))
    const nghiemTrong = lam.includes("tb:dong:271") ? ["Đóng lại MC 271 đang hư hỏng (thao tác nguy hiểm)"] : []
    const tong = Math.round(kt + nn + hd + tg)
    return { kt, nn, hd, tg, tong, dat: tong >= 80 && !nghiemTrong.length, nghiemTrong, ch, khongThuoc }
  }, [th, daKT, chon, lam, phut])

  const baoNgay = cap !== "sat-hach"
  const r1 = (n: number) => Math.round(n * 10) / 10

  return (
    <div className="mx-auto w-full max-w-[1400px] space-y-4 p-4 pb-28">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">Diễn tập sự cố <Badge variant="outline" className="ml-2 align-middle">Giao diện mẫu</Badge></h1>
          <p className="text-[13px] text-muted-foreground">{cap === "sat-hach" ? "Bài sát hạch (không hiện tên kịch bản)" : KB.ten} · {KB.nguon}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border p-0.5">
            {CAP.map((c) => (
              <Button key={c.id} size="sm" variant={cap === c.id ? "default" : "ghost"} onClick={() => lamLai(c.id)}>{c.ten}</Button>
            ))}
          </div>
          {cap === "hoc" && (
            <select className="h-9 rounded-md border bg-card px-2 text-[14px]" value={th} onChange={(e) => lamLai(cap, e.target.value as ThId)} aria-label="Trường hợp">
              {KB.truongHop.map((t) => <option key={t.id} value={t.id}>Trường hợp {soTh(t.id as ThId)}</option>)}
            </select>
          )}
          {cap !== "hoc" && (
            <span className="text-[13px] text-muted-foreground">Bản mẫu bốc: trường hợp {cap === "luyen" ? soTh(th) : "ẩn"} ·{" "}
              <button className="underline" onClick={() => lamLai(cap, th === "th1" ? "th2" : th === "th2" ? "th3-1" : "th1")}>đổi</button>
            </span>
          )}
        </div>
      </div>

      {/* Thanh 7 bước */}
      <ol className="grid grid-cols-7 gap-1 rounded-lg border bg-card p-2">
        {BUOC.map((b, i) => (
          <li key={b} className={cn("rounded-md px-2 py-1.5 text-center text-[12.5px] leading-tight",
            i === buoc ? "bg-primary font-semibold text-primary-foreground" : i < buoc ? "text-foreground" : "text-muted-foreground")}>
            <span className="block text-[11px] opacity-80">Bước {i + 1}</span>{b}
          </li>
        ))}
      </ol>
      {buoc > 0 && buoc < 6 && (
        <div className="flex items-center gap-2 text-[14px]"><Clock className="size-4" />Thời gian mô phỏng: <b>{r1(phut)} phút</b> / chuẩn {KB.thoiGianChuan} phút
          <span className="text-muted-foreground">(minh họa: mục kiểm tra cộng thời gian ghi trên mục, mỗi hành động 0,5 phút)</span></div>
      )}
      {buoc > 0 && buoc < 6 && (
        <p className="rounded-md border border-dashed p-2 text-[13px] text-muted-foreground">Sơ đồ một sợi, cảnh báo, tủ rơ-le và thông số vẫn ở phía trên như bản đang chạy; bản mẫu này chỉ vẽ khung làm việc của từng bước.</p>
      )}

      {buoc === 0 && (
        <Card><CardHeader><CardTitle>Bước 1 – Tình trạng thiết bị trước sự cố</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <ul className="list-disc space-y-1 pl-5 text-[14.5px]">{KB.banDau.ghiChu.map((g) => <li key={g}>{g}</li>)}</ul>
            <Button onClick={() => setBuoc(1)}>Đã nắm tình trạng – Bắt đầu</Button>
          </CardContent></Card>
      )}

      {buoc === 1 && (
        <Card><CardHeader><CardTitle>Bước 2 – Hiện tượng</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <ul className="space-y-1 text-[14.5px]">
              {[...KB.dienBien, ...(KB.truongHop.find((t) => t.id === th)!.dienBien ?? [])].sort((a, b) => a.t - b.t).flatMap((m) => m.canhBao ?? []).map((c) => (
                <li key={c} className="flex gap-2"><CircleAlert className="mt-0.5 size-4 shrink-0 text-red-600" />{c}</li>
              ))}
            </ul>
            <Button onClick={() => setBuoc(2)}>Bắt đầu xử lý</Button>
          </CardContent></Card>
      )}

      {buoc === 2 && (
        <Card><CardHeader><CardTitle>Bước 3 – Xử lý ban đầu và báo cáo sơ bộ</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {BAN_DAU.map((id) => {
                const k = `hd:${id}`, so = lam.indexOf(k)
                return <Button key={id} variant={so >= 0 ? "default" : "outline"} className="h-auto py-2 text-left whitespace-normal" onClick={() => setLam(so >= 0 ? lam.filter((x) => x !== k) : [...lam, k])}>{so >= 0 && <b className="mr-1">{so + 1}.</b>}{tenHd(id)}</Button>
              })}
            </div>
            <div className="flex gap-2"><Button variant="outline">Báo cáo sơ bộ (minh họa)</Button><Button onClick={() => setBuoc(3)}>Sang kiểm tra</Button></div>
          </CardContent></Card>
      )}

      {buoc === 3 && (
        <Card><CardHeader><CardTitle>Bước 4 – Kiểm tra: kiểm tra gì, thông số nào, ở đâu</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              {MUC_KT.map((m) => {
                const da = daKT.includes(m.id)
                return (
                  <div key={m.id} className="rounded-lg border p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold">{m.gi}</div>
                      <Badge variant="outline" className="shrink-0">+{m.phut} phút</Badge>
                    </div>
                    <div className="mt-1 text-[13.5px] text-muted-foreground"><b className="font-medium text-foreground">Thông số:</b> {m.thongSo}</div>
                    <div className="text-[13.5px] text-muted-foreground"><b className="font-medium text-foreground">Vị trí:</b> {m.viTri}</div>
                    {da ? <div className="mt-2 rounded-md bg-muted px-2 py-1.5 text-[14px]"><b>Kết quả:</b> {m.kq[th]}</div>
                      : <Button size="sm" variant="outline" className="mt-2" onClick={() => setDaKT([...daKT, m.id])}><Search />Kiểm tra</Button>}
                  </div>
                )
              })}
            </div>
            <Button onClick={() => setBuoc(4)}>Đã kiểm tra xong</Button>
          </CardContent></Card>
      )}

      {buoc === 4 && (
        <Card><CardHeader><CardTitle>Bước 5 – Xác định nguyên nhân</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <RadioGroup value={chon} onValueChange={(v) => !chot && setChon(v as ThId)} className="gap-2">
              {KB.truongHop.map((t) => (
                <Label key={t.id} className={cn("flex items-center gap-3 rounded-md border p-3 text-[14.5px] font-normal", chon === t.id && "border-primary")}>
                  <RadioGroupItem value={t.id} disabled={chot} />Trường hợp {soTh(t.id as ThId)}: {t.ten}
                </Label>
              ))}
            </RadioGroup>
            <Textarea placeholder="Lý do (không bắt buộc), ví dụ: hai cuộn Trip đứt mạch, SF6 bình thường" disabled={chot} />
            {!chot ? <Button disabled={!chon} onClick={() => setChot(true)}>Chốt nguyên nhân</Button> : (
              <div className="space-y-3">
                {baoNgay ? (chon === th
                  ? <p className="flex items-center gap-2 text-[14.5px]"><Badge className="bg-green-100 text-green-800">Đúng</Badge>Nguyên nhân bạn chọn đúng.</p>
                  : <div className="space-y-1 text-[14.5px]"><p className="flex items-center gap-2"><Badge className="bg-red-100 text-red-800">Chưa đúng</Badge>Nguyên nhân đúng là: <b>{tenTh(th)}</b>.</p>
                    <p className="text-muted-foreground">Kết quả giúp phân biệt: {MUC_KT.filter((m) => m.can.includes(th) && new Set(Object.values(m.kq)).size > 1).map((m) => `${m.gi}: ${m.kq[th]}`).join(" ")} Bạn làm tiếp bước 6 theo nguyên nhân đúng.</p></div>)
                  : <p className="text-[14.5px] text-muted-foreground">Đã ghi nguyên nhân. Kết quả đúng sai hiện ở bước 7.</p>}
                <Button onClick={() => setBuoc(5)}>Sang hành động</Button>
              </div>
            )}
          </CardContent></Card>
      )}

      {buoc === 5 && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <Card><CardHeader><CardTitle>Bước 6 – Hành động theo nguyên nhân</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <p className="text-[13.5px] text-muted-foreground">Bấm các hành động theo thứ tự bạn cho là đúng; bấm lại để bỏ. Danh sách gồm hành động của mọi nguyên nhân trong kịch bản, không có bước bẫy.</p>
              <Input placeholder="Tìm hành động…" value={tim} onChange={(e) => setTim(e.target.value)} className="max-w-sm" />
              <div className="space-y-1.5">
                {DS_HD.filter((id) => tenHd(id).toLowerCase().includes(tim.toLowerCase())).map((id) => {
                  const k = `hd:${id}`, so = lam.indexOf(k)
                  return (
                    <button key={id} onClick={() => setLam(so >= 0 ? lam.filter((x) => x !== k) : [...lam, k])}
                      className={cn("flex w-full items-start gap-2 rounded-md border px-3 py-2 text-left text-[14.5px] hover:bg-muted", so >= 0 && "border-primary bg-primary/5")}>
                      <span className={cn("grid size-6 shrink-0 place-items-center rounded-full border text-[12px]", so >= 0 && "border-primary bg-primary text-primary-foreground")}>{so >= 0 ? so + 1 : ""}</span>{tenHd(id)}
                    </button>
                  )
                })}
              </div>
              <div>
                <div className="mb-1.5 text-[14px] font-semibold">Thao tác trên sơ đồ (minh họa – bản thật bấm thẳng vào thiết bị)</div>
                <div className="flex flex-wrap gap-1.5">
                  {DS_TT.map(([tb, tt]) => {
                    const k = `tb:${tt}:${tb}`, so = lam.indexOf(k)
                    return <Button key={k} size="sm" variant={so >= 0 ? "default" : "outline"} onClick={() => setLam(so >= 0 ? lam.filter((x) => x !== k) : [...lam, k])}>{so >= 0 && <b>{so + 1}.</b>}{tenTT(tb, tt)}</Button>
                  })}
                </div>
              </div>
            </CardContent></Card>
          <Card><CardHeader><CardTitle>Báo cáo kết luận</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-[14px]">
              <div className="text-muted-foreground">Không tính điểm, chỉ để so với đáp án ở bước 7.</div>
              <div className="font-medium">Người được báo</div>
              <div className="grid gap-1.5">
                {NGUOI_BAO.map((n) => (
                  <Label key={n} className="flex items-center gap-2 font-normal"><Checkbox checked={bao.includes(n)} onCheckedChange={(v) => setBao(v ? [...bao, n] : bao.filter((x) => x !== n))} />{n}</Label>
                ))}
              </div>
              <div><b className="font-medium">Nguyên nhân:</b> {chon ? tenTh(chon) : ""}</div>
              <Button className="w-full" onClick={() => setBuoc(6)}>Kết thúc</Button>
            </CardContent></Card>
        </div>
      )}

      {buoc === 6 && (
        <div className="space-y-4">
          <Card><CardHeader><CardTitle>Bước 7 – Rút kinh nghiệm</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-[14.5px]">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[28px] font-bold">{diem.tong}</span><span className="text-muted-foreground">/ 100 điểm</span>
                <Badge className={diem.dat ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}>{diem.dat ? "Đạt" : "Không đạt"}</Badge>
                {diem.nghiemTrong.map((n) => <Badge key={n} className="bg-red-100 text-red-800">Lỗi nghiêm trọng: {n}</Badge>)}
              </div>
              <div className="grid gap-2 sm:grid-cols-4">
                {[["Kiểm tra", diem.kt, 20], ["Nguyên nhân", diem.nn, 20], ["Hành động", diem.hd, 40], ["Thời gian", diem.tg, 20]].map(([t, d, m]) => (
                  <div key={t as string} className="rounded-md border p-2"><div className="text-[13px] text-muted-foreground">{t}</div><b>{r1(d as number)}</b> / {m}</div>
                ))}
              </div>
              <p>Nguyên nhân bạn chọn: <b>{chon ? `Trường hợp ${soTh(chon)}` : "chưa chọn"}</b> · Nguyên nhân đúng: <b>Trường hợp {soTh(th)} – {tenTh(th)}</b> · Thời gian {r1(phut)} / {KB.thoiGianChuan} phút</p>
            </CardContent></Card>

          <Card><CardHeader><CardTitle>Bảng phân biệt nguyên nhân</CardTitle></CardHeader>
            <CardContent>
              <Table><TableHeader><TableRow><TableHead>Mục kiểm tra</TableHead>{KB.truongHop.map((t) => <TableHead key={t.id}>Trường hợp {soTh(t.id as ThId)}</TableHead>)}</TableRow></TableHeader>
                <TableBody>{MUC_KT.map((m) => {
                  const khac = new Set(Object.values(m.kq)).size > 1
                  return (
                    <TableRow key={m.id}>
                      <TableCell className="align-top">
                        <span className="inline-flex items-center gap-1">{daKT.includes(m.id) ? <Check className="size-4 text-green-700" /> : m.can.includes(th) ? <CircleAlert className="size-4 text-red-600" /> : <span className="size-4" />}{m.gi}</span>
                        <div className="text-[12.5px] text-muted-foreground">{m.viTri}</div>
                      </TableCell>
                      {KB.truongHop.map((t) => <TableCell key={t.id} className={cn("align-top whitespace-normal", khac && "font-semibold")}>{m.kq[t.id as ThId]}</TableCell>)}
                    </TableRow>
                  )
                })}</TableBody></Table>
              <p className="mt-2 text-[13px] text-muted-foreground">✓ đã kiểm tra · ! cần kiểm tra mà bỏ sót · chữ đậm: kết quả khác nhau giữa các trường hợp.</p>
            </CardContent></Card>

          <Card><CardHeader><CardTitle>Hành động: bạn đã làm và chuẩn</CardTitle></CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              <div><div className="mb-1 font-semibold">Bạn đã làm</div>
                <ol className="space-y-1 text-[14px]">{lam.map((k, i) => {
                  const thuoc = diem.ch.includes(k)
                  return <li key={k} className="flex gap-2"><span className="w-5 text-right text-muted-foreground">{i + 1}.</span><span className="flex-1">{nhanKhoa(k)}</span>
                    {!thuoc && <Badge className="bg-amber-100 text-amber-900">Không thuộc nguyên nhân này</Badge>}</li>
                })}</ol></div>
              <div><div className="mb-1 font-semibold">Chuẩn (trường hợp {soTh(th)})</div>
                <ol className="space-y-1 text-[14px]">{diem.ch.map((k, i) => (
                  <li key={k} className="flex gap-2"><span className="w-5 text-right text-muted-foreground">{i + 1}.</span><span className="flex-1">{nhanKhoa(k)}</span>
                    {lam.includes(k) ? <Badge className="bg-green-100 text-green-800">Đã làm</Badge> : <Badge className="bg-red-100 text-red-800">Thiếu</Badge>}</li>
                ))}</ol></div>
            </CardContent></Card>

          <Card><CardHeader><CardTitle>Báo cáo kết luận và đáp án tham khảo</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-1.5 text-[14px]">
              {NGUOI_BAO.filter((n) => bao.includes(n) || DAP_AN_BAO.includes(n)).map((n) => {
                const ok = bao.includes(n) && DAP_AN_BAO.includes(n)
                return <Badge key={n} className={ok ? "bg-green-100 text-green-800" : bao.includes(n) ? "bg-amber-100 text-amber-900" : "bg-red-100 text-red-800"}>
                  {ok ? <Check /> : bao.includes(n) ? null : <X />}{n}{ok ? "" : bao.includes(n) ? " (thừa)" : " (thiếu)"}</Badge>
              })}
              <span className="w-full text-[13px] text-muted-foreground">Không tính điểm.</span>
            </CardContent></Card>
          <div className="flex gap-2"><Button onClick={() => lamLai()}>Làm lại</Button><Button variant="outline" onClick={() => lamLai(cap, th === "th1" ? "th2" : th === "th2" ? "th3-1" : "th1")}>Làm lại với nguyên nhân khác</Button></div>
        </div>
      )}
    </div>
  )
}
