import { useEffect, useState } from "react"
import { Sparkles, TriangleAlert } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { api, ApiError } from "./api"
import { handleErr, loadBS, useBS } from "./bienSoan"
import type { LanSoan } from "./types"

/** Gộp dãy số điều thành khoảng: 89–195, 197–204 */
export function khoang(ds: number[]) {
  const a = [...ds].sort((x, y) => x - y)
  const out: string[] = []
  for (let k = 0; k < a.length; ) {
    let j = k
    while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++
    out.push(j > k ? `${a[k]}–${a[j]}` : `${a[k]}`)
    k = j + 1
  }
  return out.join(", ")
}

export function AiDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { taiLieu } = useBS()
  const [tlId, setTlId] = useState("")
  const [tu, setTu] = useState("")
  const [den, setDen] = useState("")
  const [err, setErr] = useState("")
  const [lan, setLan] = useState<LanSoan | null>(null)
  const [starting, setStarting] = useState(false)
  const chon = tlId || (taiLieu.length ? String(taiLieu[taiLieu.length - 1].id) : "")
  const tl = taiLieu.find((t) => String(t.id) === chon)

  // Mở lại hộp thoại thì xem lượt soạn gần nhất (nếu đang chạy)
  useEffect(() => {
    if (!open) return
    api<LanSoan | null>("/bien-soan/ai-soan/moi-nhat").then((x) => setLan(x && x.trangThai === "dang-chay" ? x : null), () => undefined)
  }, [open])

  // Đang chạy thì hỏi tiến độ mỗi 2 giây
  const id = lan?.id
  const running = lan?.trangThai === "dang-chay"
  useEffect(() => {
    if (!id || !running) return
    const t = setInterval(() => {
      api<LanSoan>(`/bien-soan/ai-soan/${id}`).then((x) => {
        setLan(x)
        if (x.trangThai !== "dang-chay") void loadBS()
      }, () => undefined)
    }, 2000)
    return () => clearInterval(t)
  }, [id, running])

  const start = async () => {
    const a = Number(tu || 1), b = Number(den || tl?.soTrang)
    if (!tl) return setErr("Chưa có tài liệu gốc")
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b > tl.soTrang || a > b) return setErr(`Khoảng trang phải nằm trong 1–${tl.soTrang}`)
    setStarting(true)
    try {
      setLan(await api<LanSoan>("/bien-soan/ai-soan", { body: { taiLieuId: tl.id, tu: a, den: b } }))
    } catch (e) {
      if (e instanceof ApiError && e.status !== 401) setErr(e.message)
      else handleErr(e)
    } finally {
      setStarting(false)
    }
  }
  const close = (o: boolean) => { onOpenChange(o); if (!o) { setErr(""); if (!running) setLan(null) } }
  const kq = lan?.ketQua ?? {}
  const pct = lan && lan.tong ? Math.round((lan.daXuLy / lan.tong) * 100) : 0

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>AI soạn nháp từ PDF</DialogTitle>
          <DialogDescription>AI chỉ chép và sắp xếp lại nội dung có trong quy trình. Bản nháp chưa hiện cho anh em tra cứu cho đến khi được duyệt.</DialogDescription>
        </DialogHeader>

        {!lan && (
          taiLieu.length === 0 ? (
            <p className="text-sm">Chưa có tài liệu gốc. Hãy tải file PDF quy trình lên ở thẻ "Tài liệu gốc" trước.</p>
          ) : (
            <FieldGroup className="gap-4">
              <Field>
                <FieldLabel>Tài liệu gốc</FieldLabel>
                <Select value={chon} onValueChange={setTlId}>
                  <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>{taiLieu.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.maHieu} lần {t.lan} ({t.soTrang} trang)</SelectItem>)}</SelectContent>
                </Select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field><FieldLabel htmlFor="ai-tu">Từ trang</FieldLabel><Input id="ai-tu" type="number" min={1} placeholder="1" value={tu} onChange={(e) => { setTu(e.target.value); setErr("") }} /></Field>
                <Field><FieldLabel htmlFor="ai-den">Đến trang</FieldLabel><Input id="ai-den" type="number" min={1} placeholder={String(tl?.soTrang ?? "")} value={den} onChange={(e) => { setDen(e.target.value); setErr("") }} /></Field>
              </div>
              <FieldDescription>Chọn các trang có phần xử lý sự cố (với QT-VH-09 lần 4 là Chương VII và VIII, trang 83–162). Sự cố đã có (cùng số điều) sẽ được bỏ qua. Mỗi điều AI đọc một lần, có tính phí; cả quy trình mất khoảng 15–30 phút. Trong lúc đó vẫn đóng hộp thoại và làm việc khác được.</FieldDescription>
              {err && <FieldError>{err}</FieldError>}
            </FieldGroup>
          )
        )}

        {lan && running && (
          <div className="flex flex-col gap-2 py-2">
            <p className="text-sm">{lan.tong ? `Đã xử lý ${lan.daXuLy} / ${lan.tong} điều · đã soạn ${kq.soan?.length ?? 0} bản nháp…` : "Đang đọc chữ trong file PDF…"}</p>
            <Progress value={pct} />
          </div>
        )}

        {lan && !running && (
          <div className="flex flex-col gap-3 text-sm">
            {lan.loi && (
              <div className="flex gap-2 rounded-md bg-red-100 p-3 text-red-800"><TriangleAlert className="mt-0.5 size-4 shrink-0" /><span>Lượt soạn đã dừng: {lan.loi}</span></div>
            )}
            <p className="font-medium">
              {kq.soan?.length ? `Đã soạn ${kq.soan.length} bản nháp (Điều ${khoang(kq.soan)}).` : "Không soạn thêm bản nháp nào."}
              {" "}{kq.bo_sot?.length ? "" : "Không bỏ sót điều nào."}
            </p>
            {!!kq.khong_phai_su_co?.length && <p className="text-muted-foreground">Không tạo sự cố cho Điều {khoang(kq.khong_phai_su_co)} vì không phải sự cố (ví dụ phần định nghĩa).</p>}
            {!!kq.da_co?.length && <p className="text-muted-foreground">Bỏ qua Điều {khoang(kq.da_co)} vì đã có.</p>}
            {!!kq.bo_sot?.length && (
              <div className="rounded-md bg-amber-100 p-3 text-amber-900">
                <p className="mb-1 font-medium">Bỏ sót {kq.bo_sot.length} điều:</p>
                <ul className="flex max-h-40 list-disc flex-col gap-0.5 overflow-auto pl-5">
                  {kq.bo_sot.map((x) => <li key={x.dieu}>Điều {x.dieu}: {x.ly_do}</li>)}
                </ul>
                <p className="mt-1">Chạy lại để soạn tiếp các điều này (điều đã có được bỏ qua).</p>
              </div>
            )}
            <p className="text-muted-foreground">Mở từng bản nháp để đối chiếu với bản gốc. Dòng có <Badge className="bg-amber-100 text-amber-900">dấu cần soát</Badge> cần xem kỹ và bấm "Đã soát" trước khi duyệt.</p>
          </div>
        )}

        <DialogFooter>
          {!lan && <><Button variant="outline" onClick={() => close(false)}>Hủy</Button>{taiLieu.length > 0 && <Button disabled={starting} onClick={() => void start()}>{starting ? <Spinner /> : <Sparkles />} Bắt đầu soạn</Button>}</>}
          {lan && running && <Button variant="outline" onClick={() => close(false)}>Đóng, chạy tiếp ở nền</Button>}
          {lan && !running && <Button onClick={() => close(false)}>Xong</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
