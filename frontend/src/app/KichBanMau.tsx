// M8 (giao diện mẫu): Biên soạn → thẻ "Kịch bản". Danh sách kịch bản, biểu mẫu soạn, cài đặt chấm điểm.
// MINH HỌA: chưa lưu được; phần soạn và nhập/xuất file làm ở GĐ6, cài đặt chấm điểm làm ở GĐ5.
import { useState } from "react"
import { Copy, Download, Plus, Upload } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { CAI_DAT_MAC_DINH, NHOM_KB, laTT, type CaiDat } from "./moPhongLogic"
import { KHO_MAU } from "./moPhongMau"
import { tenTB } from "./soDoDN4"

const minhHoa = () => toast("Minh họa: chức năng này làm ở giai đoạn sau")

export function KichBanMau() {
  const [cd, setCd] = useState<CaiDat>(CAI_DAT_MAC_DINH)
  const kb = KHO_MAU[0]
  const th = kb.truongHop[0]
  const o: { k: keyof CaiDat; t: string }[] = [
    { k: "trinhTu", t: "Trình tự bước" }, { k: "thaoTac", t: "Thao tác sơ đồ" }, { k: "thoiGian", t: "Thời gian" }, { k: "dat", t: "Mức đạt" },
    { k: "truSaiTB", t: "Trừ mỗi thao tác sai / vi phạm liên động" }, { k: "truBay", t: "Trừ mỗi bước bẫy" }, { k: "truNguyenNhan", t: "Trừ khi sai nguyên nhân" },
  ]
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Kịch bản mô phỏng</h1>
        <p className="text-muted-foreground text-[13px]">Trong ứng dụng thật, phần này là thẻ "Kịch bản" trong Biên soạn (cần PIN). Bản mẫu: chỉ để xem, chưa lưu.</p>
      </div>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Kho kịch bản ({KHO_MAU.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <Button onClick={minhHoa}><Plus className="size-4" />Thêm kịch bản</Button>
            <Button variant="outline" onClick={minhHoa}><Upload className="size-4" />Nhập file</Button>
            <Button variant="outline" onClick={minhHoa}><Download className="size-4" />Xuất file</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Tên</TableHead><TableHead>Nhóm</TableHead><TableHead>Trường hợp</TableHead><TableHead>Nguồn</TableHead><TableHead>Trạng thái</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>
              {KHO_MAU.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium whitespace-normal">{k.ten}</TableCell>
                  <TableCell>{k.nhom}</TableCell>
                  <TableCell>{k.truongHop.length}</TableCell>
                  <TableCell className="whitespace-normal text-[13px]">{k.nguon}</TableCell>
                  <TableCell><Badge className="bg-green-100 text-green-800">Đang dùng</Badge></TableCell>
                  <TableCell><Button size="sm" variant="ghost" onClick={minhHoa}><Copy className="size-4" />Nhân bản</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Soạn kịch bản: {kb.ten}</CardTitle>
          <CardDescription>Biểu mẫu điền từng ô (minh họa, làm ở GĐ6). Trạng thái ban đầu chọn bằng cách bấm thiết bị trên sơ đồ.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1"><span className="block text-[13px]">Tên kịch bản</span><Input defaultValue={kb.ten} /></label>
          <label className="space-y-1"><span className="block text-[13px]">Nhóm</span>
            <NativeSelect className="w-full" defaultValue={kb.nhom}>{([1, 2, 3] as const).map((n) => <NativeSelectOption key={n} value={n}>{NHOM_KB[n]}</NativeSelectOption>)}</NativeSelect></label>
          <label className="space-y-1"><span className="block text-[13px]">Nguồn</span><Input defaultValue={kb.nguon} /></label>
          <label className="space-y-1"><span className="block text-[13px]">Thời gian chuẩn (phút)</span><Input type="number" defaultValue={kb.thoiGianChuan} /></label>
          <label className="space-y-1 sm:col-span-2"><span className="block text-[13px]">Tình huống ban đầu (mỗi dòng một ý)</span><Textarea rows={4} defaultValue={kb.banDau.ghiChu.join("\n")} /></label>
          <div className="sm:col-span-2">
            <p className="mb-1 text-[13px]">Diễn biến theo thời gian</p>
            <Table>
              <TableHeader><TableRow><TableHead className="w-16">Giây</TableHead><TableHead>Cờ rơ-le</TableHead><TableHead>Cảnh báo</TableHead><TableHead>Thiết bị tự đổi</TableHead></TableRow></TableHeader>
              <TableBody>
                {kb.dienBien.map((m, i) => (
                  <TableRow key={i}>
                    <TableCell>{m.t}</TableCell>
                    <TableCell className="whitespace-normal text-[13px]">{m.co?.map((c) => `${c.tu}: ${c.co}`).join("; ")}</TableCell>
                    <TableCell className="whitespace-normal text-[13px]">{m.canhBao?.join("; ")}{m.coi && " · còi"}</TableCell>
                    <TableCell className="whitespace-normal text-[13px]">{Object.entries(m.doi ?? {}).map(([k, v]) => `${v === "dong" ? "Đóng" : "Mở"} ${tenTB(k)}`).join(", ")}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="sm:col-span-2">
            <p className="mb-1 text-[13px]">Trường hợp "{th.ten}" (nhóm tín hiệu {th.nhomTH}) – các bước đúng theo thứ tự</p>
            <ol className="list-decimal space-y-0.5 pl-6 text-[14px]">
              {th.buoc.map((b, i) => <li key={i}>{laTT(b) ? <b>{`${b.tt === "dong" ? "Đóng" : "Mở"} ${tenTB(b.tb)}`}</b> : kb.hanhDong.find((h) => h.id === b.hd)?.ten} <span className="text-muted-foreground text-[12px]">{b.nguon}</span></li>)}
            </ol>
            <p className="text-muted-foreground mt-1 text-[13px]">Bỏ qua liên động: {th.boQuaLD.join(", ")}. Bước bẫy: {kb.hanhDong.filter((h) => h.bay).map((h) => h.ten).join("; ")}.</p>
          </div>
          <div className="flex gap-2 sm:col-span-2"><Button onClick={minhHoa}>Lưu</Button><Button variant="outline" onClick={minhHoa}>Xem thử</Button></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cài đặt chấm điểm</CardTitle>
          <CardDescription>Áp dụng cho mọi kịch bản. Ba phần Trình tự, Thao tác, Thời gian cộng lại là thang điểm tối đa.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          {o.map((x) => (
            <label key={x.k} className="space-y-1"><span className="block text-[13px]">{x.t}</span>
              <Input type="number" value={cd[x.k]} onChange={(e) => setCd({ ...cd, [x.k]: Number(e.target.value) })} /></label>
          ))}
          <div className="sm:col-span-4"><Button onClick={minhHoa}>Lưu cài đặt</Button></div>
        </CardContent>
      </Card>
    </div>
  )
}
