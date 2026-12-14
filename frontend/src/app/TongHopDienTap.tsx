// GIAO DIỆN MẪU – Tổng hợp diễn tập (M7), kèm minh họa thẻ "Nhân viên" và cài đặt thời gian (sẽ nằm trong Biên soạn).
import { useMemo, useState } from "react"
import { Download, EyeOff, Eye } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { LUOT_MAU, NHAN_VIEN_MAU } from "./dienTapMock"

const PHAN_HE = ["Tổ máy", "Hệ thống chung", "Trạm phân phối", "Đập tràn"]
const ON_LAI_THEO_NGUOI: Record<string, number> = { "Nguyễn Văn A": 3, "Trần Thị B": 1, "Lê Văn C": 2, "Phạm Văn D": 1 }
const ngayCuaLuot = (s: string) => { const [d, m, y] = s.slice(0, 10).split("/"); return `${y}-${m}-${d}` }

export function TongHopDienTap() {
  const [mo, setMo] = useState(false)
  const [pin, setPin] = useState("")
  const [nguoi, setNguoi] = useState("")
  const [tu, setTu] = useState("")
  const [den, setDen] = useState("")
  const [phanHe, setPhanHe] = useState("")
  const [nv, setNv] = useState(NHAN_VIEN_MAU)
  const [ten, setTen] = useState("")

  const luot = useMemo(() => LUOT_MAU.filter((l) =>
    (!nguoi || l.nguoi === nguoi) && (!phanHe || l.phanHe === phanHe) &&
    (!tu || ngayCuaLuot(l.ngay) >= tu) && (!den || ngayCuaLuot(l.ngay) <= den)), [nguoi, phanHe, tu, den])
  const theoNguoi = useMemo(() => {
    const m = new Map<string, { so: number; tong: number; dat: number }>()
    for (const l of luot) { const x = m.get(l.nguoi) ?? { so: 0, tong: 0, dat: 0 }; x.so++; x.tong += l.diem; if (l.diem === 100 && l.giay <= 60) x.dat++; m.set(l.nguoi, x) }
    return [...m.entries()]
  }, [luot])
  const haySai = useMemo(() => {
    const m = new Map<string, { sai: number; so: number }>()
    for (const l of luot) { const x = m.get(l.suCo) ?? { sai: 0, so: 0 }; x.so++; if (l.diem < 100 || l.giay > 60) x.sai++; m.set(l.suCo, x) }
    return [...m.entries()].filter(([, x]) => x.sai > 0).sort((a, b) => b[1].sai - a[1].sai).slice(0, 5)
  }, [luot])

  if (!mo) return (
    <div className="mx-auto max-w-sm p-4">
      <Card>
        <CardHeader><CardTitle>Tổng hợp diễn tập</CardTitle><CardDescription>Nhập mã PIN của trưởng ca để xem kết quả cả ca.</CardDescription></CardHeader>
        <CardContent className="space-y-3">
          <Input type="password" inputMode="numeric" placeholder="Mã PIN" value={pin} onChange={(e) => setPin(e.target.value)} />
          <Button className="w-full" onClick={() => setMo(true)}>Mở</Button>
          <p className="text-muted-foreground text-[13px]">Minh họa: nhập gì cũng mở được.</p>
        </CardContent>
      </Card>
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl space-y-4 p-4">
      <Card>
        <CardContent className="flex flex-wrap items-end gap-3 pt-6">
          <label className="space-y-1"><span className="block text-[13px]">Người tập</span>
            <NativeSelect value={nguoi} onChange={(e) => setNguoi(e.target.value)}>
              <NativeSelectOption value="">Mọi người</NativeSelectOption>
              {NHAN_VIEN_MAU.map((n) => <NativeSelectOption key={n.id} value={n.ten}>{n.ten}{n.an ? " (đã ẩn)" : ""}</NativeSelectOption>)}
            </NativeSelect></label>
          <label className="space-y-1"><span className="block text-[13px]">Từ ngày</span><Input type="date" value={tu} onChange={(e) => setTu(e.target.value)} /></label>
          <label className="space-y-1"><span className="block text-[13px]">Đến ngày</span><Input type="date" value={den} onChange={(e) => setDen(e.target.value)} /></label>
          <label className="space-y-1"><span className="block text-[13px]">Phân hệ</span>
            <NativeSelect value={phanHe} onChange={(e) => setPhanHe(e.target.value)}>
              <NativeSelectOption value="">Mọi phân hệ</NativeSelectOption>
              {PHAN_HE.map((p) => <NativeSelectOption key={p} value={p}>{p}</NativeSelectOption>)}
            </NativeSelect></label>
          <Button className="ml-auto" onClick={() => alert(`Minh họa: sẽ tải file Excel gồm ${luot.length} lượt đang hiện.`)}><Download className="size-4" />Xuất Excel ({luot.length} lượt)</Button>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <Card>
          <CardHeader><CardTitle className="text-base">Theo người tập</CardTitle><CardDescription>Bấm vào tên để lọc các lượt của người đó.</CardDescription></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Người tập</TableHead><TableHead className="text-right">Số câu</TableHead><TableHead className="text-right">Câu đạt</TableHead><TableHead className="text-right">Điểm TB</TableHead><TableHead className="text-right">Đang cần ôn lại</TableHead></TableRow></TableHeader>
              <TableBody>
                {theoNguoi.map(([n, x]) => (
                  <TableRow key={n} className={cn("cursor-pointer", nguoi === n && "bg-muted")} onClick={() => setNguoi(nguoi === n ? "" : n)}>
                    <TableCell className="font-medium">{n}</TableCell><TableCell className="text-right">{x.so}</TableCell><TableCell className="text-right">{x.dat}</TableCell><TableCell className="text-right">{Math.round(x.tong / x.so)}%</TableCell><TableCell className="text-right">{ON_LAI_THEO_NGUOI[n] ?? 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Sự cố hay sai nhất</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-[14px]">
            {haySai.length === 0 && <p className="text-muted-foreground">Không có lượt sai trong bộ lọc này.</p>}
            {haySai.map(([s, x]) => <div key={s} className="flex justify-between gap-3 border-b pb-2 last:border-0"><span>{s}</span><span className="shrink-0">sai {x.sai}/{x.so} lượt</span></div>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Các lượt làm câu ({luot.length})</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Ngày giờ</TableHead><TableHead>Người tập</TableHead><TableHead>Sự cố</TableHead><TableHead className="text-right">Điểm</TableHead><TableHead className="text-right">Thời gian</TableHead><TableHead className="text-right">Bước sai</TableHead><TableHead>Chọn bước bẫy</TableHead></TableRow></TableHeader>
            <TableBody>
              {luot.map((l) => (
                <TableRow key={l.ngay + l.nguoi}>
                  <TableCell>{l.ngay}</TableCell><TableCell>{l.nguoi}</TableCell><TableCell className="whitespace-normal">{l.suCo}</TableCell>
                  <TableCell className="text-right">{l.diem}%</TableCell>
                  <TableCell className={cn("text-right", l.giay > 60 && "text-amber-800 font-medium")}>{l.giay} giây</TableCell>
                  <TableCell className="text-right">{l.sai}</TableCell>
                  <TableCell>{l.bay ? <Badge className="bg-red-100 font-medium text-red-800">Có</Badge> : "Không"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <p className="text-muted-foreground pt-2 text-[13px]">Hai thẻ dưới đây sẽ nằm trong trang Biên soạn (có PIN). Ở bản mẫu đặt tạm tại đây để bạn xem.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Nhân viên</CardTitle><CardDescription>Người đã ẩn không hiện trong ô chọn người tập, kết quả cũ vẫn giữ.</CardDescription></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex gap-2">
              <Input placeholder="Họ và tên" value={ten} onChange={(e) => setTen(e.target.value)} />
              <Button variant="outline" disabled={!ten.trim()} onClick={() => { setNv((x) => [...x, { id: x.length + 10, ten: ten.trim(), an: false }]); setTen("") }}>Thêm</Button>
            </div>
            {nv.map((n) => (
              <div key={n.id} className="flex items-center justify-between gap-2 border-b py-1.5 text-[14px] last:border-0">
                <span className={cn(n.an && "text-muted-foreground")}>{n.ten}{n.an && " · đã ẩn"}</span>
                <Button variant="ghost" size="sm" onClick={() => setNv((x) => x.map((y) => y.id === n.id ? { ...y, an: !y.an } : y))}>
                  {n.an ? <><Eye className="size-4" />Hiện lại</> : <><EyeOff className="size-4" />Ẩn</>}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Cài đặt diễn tập</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-[14px]">
            <label className="flex items-center gap-2">Thời gian quy định một câu <Input type="number" defaultValue={60} className="w-20" /> giây</label>
            <p className="text-muted-foreground text-[13px]">Câu làm quá thời gian này thì vào "Cần ôn lại", kể cả khi đúng 100%.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
