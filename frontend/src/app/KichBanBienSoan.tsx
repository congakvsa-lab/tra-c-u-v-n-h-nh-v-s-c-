// Thẻ "Kịch bản" trong Biên soạn (cần PIN): danh sách kịch bản mô phỏng và cài đặt chấm điểm.
// Thêm, sửa, nhân bản, nhập và xuất file kịch bản làm ở GĐ6.
import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { api } from "./api"
import { NHOM_KB, type CaiDat } from "./moPhongLogic"

type MucKB = { id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: string; nguon: string }
const O: { k: keyof CaiDat; t: string }[] = [
  { k: "trinhTu", t: "Trình tự bước" }, { k: "thaoTac", t: "Thao tác sơ đồ" }, { k: "thoiGian", t: "Thời gian" }, { k: "dat", t: "Mức đạt" },
  { k: "truSaiTB", t: "Trừ mỗi thao tác sai / vi phạm liên động" }, { k: "truBay", t: "Trừ mỗi bước bẫy" }, { k: "truNguyenNhan", t: "Trừ khi sai nguyên nhân" },
]

export function KichBanBienSoan() {
  const [kho, setKho] = useState<MucKB[] | null>(null)
  const [cd, setCd] = useState<Record<keyof CaiDat, string> | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  const [loiLuu, setLoiLuu] = useState<string | null>(null)
  const [dang, setDang] = useState(false)

  const tai = useCallback(async () => {
    setLoi(null)
    try {
      const [ds, c] = await Promise.all([api<{ kichBan: MucKB[] }>("/mo-phong/kich-ban"), api<CaiDat>("/mo-phong/cai-dat")])
      setKho(ds.kichBan)
      setCd(Object.fromEntries(Object.entries(c).map(([k, v]) => [k, String(v)])) as Record<keyof CaiDat, string>)
    } catch (e) { setLoi((e as Error).message) }
  }, [])
  useEffect(() => { void tai() }, [tai])

  if (loi) return <Alert variant="destructive"><AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription></Alert>
  if (!kho || !cd) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>

  const luu = async () => {
    setLoiLuu(null)
    const body = Object.fromEntries(O.map((o) => [o.k, Number(cd[o.k].replace(",", "."))]))
    if (Object.values(body).some((v) => cd && Number.isNaN(v))) { setLoiLuu("Mỗi ô phải là một con số"); return }
    setDang(true)
    try {
      await api("/bien-soan/cai-dat-cham-diem", { method: "PUT", body })
      toast.success("Đã lưu cài đặt chấm điểm")
    } catch (e) { setLoiLuu((e as Error).message) } finally { setDang(false) }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kho kịch bản mô phỏng ({kho.length})</CardTitle>
          <CardDescription>Dùng ở ĐÀO TẠO → Mô phỏng sự cố. Thêm, sửa, nhân bản, nhập và xuất file kịch bản sẽ có ở giai đoạn sau.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Tên</TableHead><TableHead>Nhóm</TableHead><TableHead>Nhà máy</TableHead><TableHead>Nguồn</TableHead></TableRow></TableHeader>
            <TableBody>
              {kho.map((k) => (
                <TableRow key={k.id}>
                  <TableCell className="font-medium whitespace-normal">{k.ten}</TableCell>
                  <TableCell className="whitespace-normal">{NHOM_KB[k.nhom]}</TableCell>
                  <TableCell>{k.nhaMay === "DN4" ? "Đồng Nai 4" : k.nhaMay}</TableCell>
                  <TableCell className="whitespace-normal text-[13px]">{k.nguon}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cài đặt chấm điểm</CardTitle>
          <CardDescription>Áp dụng cho mọi kịch bản. Trình tự + Thao tác + Thời gian phải bằng 100. Đạt khi tổng điểm từ Mức đạt trở lên.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-4">
          {O.map((x) => (
            <label key={x.k} className="space-y-1"><span className="block text-[13px]">{x.t}</span>
              <Input inputMode="decimal" value={cd[x.k]} onChange={(e) => setCd({ ...cd, [x.k]: e.target.value })} /></label>
          ))}
          {loiLuu && <p className="text-destructive text-[13px] sm:col-span-4">{loiLuu}</p>}
          <div className="sm:col-span-4"><Button disabled={dang} onClick={() => void luu()}>{dang && <Spinner className="size-4" />}Lưu cài đặt</Button></div>
        </CardContent>
      </Card>
    </div>
  )
}
