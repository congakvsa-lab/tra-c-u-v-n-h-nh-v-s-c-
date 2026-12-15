// M8 (giao diện mẫu): Biên soạn → thẻ "Kịch bản". Danh sách kịch bản, biểu mẫu soạn, cài đặt chấm điểm.
// MINH HỌA: chưa lưu được; phần soạn và nhập/xuất file làm ở GĐ6, cài đặt chấm điểm làm ở GĐ5.
import { useState } from "react"
import { Copy, Download, Plus, Sparkles, Upload } from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { CAI_DAT_MAC_DINH, NHOM_KB, laTT, type CaiDat } from "./moPhongLogic"
import { KB_50BF_271, KHO_MAU } from "./moPhongMau"
import { SoanKichBan, tuKichBan, type ChuY } from "./SoanKichBan"
import { tenTB } from "./soDoDN4"

const minhHoa = () => toast("Minh họa: chức năng này làm ở giai đoạn sau")

// Ô AI không chắc khi đọc biên bản 82 (minh họa F25)
const CHU_Y_MAU: ChuY = {
  "moc:0": "Biên bản không ghi giây; AI ước lượng 4 giây sau khi bắt đầu.",
  "moc:1": "Biên bản không ghi giây; AI ước lượng.",
  "hd:bay-dong-271": "AI đề xuất bước bẫy, không có trong biên bản.",
  "hd:bay-khoi-dong": "AI đề xuất bước bẫy, không có trong biên bản.",
  "buoc:0:7": "Biên bản ghi \"cô lập MC 271\"; AI diễn ra thành mở 271-1.",
  "buoc:0:8": "Diễn ra từ \"cô lập MC 271\": mở 271-4.",
  "buoc:0:9": "Diễn ra từ \"cô lập MC 271\": đóng tiếp địa 271-15.",
  "buoc:0:10": "Diễn ra từ \"cô lập MC 271\": đóng tiếp địa 271-45.",
}

export function KichBanMau() {
  const [tuPdf, setTuPdf] = useState<"chon" | "doc" | "xong" | null>(null)
  if (tuPdf) return <TaoTuPdfMau buoc={tuPdf} setBuoc={setTuPdf} />
  return <KhoMau onTuPdf={() => setTuPdf("chon")} />
}

function TaoTuPdfMau({ buoc, setBuoc }: { buoc: "chon" | "doc" | "xong"; setBuoc: (b: "chon" | "doc" | "xong" | null) => void }) {
  if (buoc === "xong") return (
    <div className="mx-auto max-w-5xl">
      <SoanKichBan dau={{ ...tuKichBan(KB_50BF_271), ten: "Sự cố trip máy cắt 271 không thành công (50BF)" }} tieuDe="Kịch bản mới từ biên bản 82/DN4_CA5" dang={false} loiMayChu={[]}
        chuY={CHU_Y_MAU} onLuu={minhHoa} onHuy={() => setBuoc(null)} onXemThu={minhHoa} />
    </div>
  )
  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tạo kịch bản từ biên bản diễn tập PDF</CardTitle>
          <CardDescription>Chọn file PDF có chữ (xuất từ Word), tối đa 30 trang. AI đọc biên bản và điền sẵn vào biểu mẫu; bạn kiểm tra các chỗ nền vàng rồi mới Lưu. Mỗi lần đọc tốn khoảng vài nghìn đồng.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {buoc === "chon" ? <>
            <div className="rounded-md border border-dashed p-4 text-center text-[14px]">bien-ban-82-DN4-CA5.pdf · 5 trang <span className="text-muted-foreground">(minh họa)</span></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setBuoc(null)}>Hủy</Button>
              <Button onClick={() => { setBuoc("doc"); setTimeout(() => setBuoc("xong"), 1500) }}><Sparkles className="size-4" />Đọc biên bản</Button>
            </div>
          </> : <p className="flex items-center gap-2 text-[14px]"><Spinner className="size-4" />AI đang đọc biên bản… (thường khoảng nửa phút đến một phút)</p>}
        </CardContent>
      </Card>
    </div>
  )
}

function KhoMau({ onTuPdf }: { onTuPdf: () => void }) {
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
            <Button variant="outline" onClick={onTuPdf}><Sparkles className="size-4" />Nhập file PDF biên bản</Button>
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
