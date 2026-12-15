// GIAO DIỆN MẪU (GĐ9 – Hỏi đáp): khung chat ở góc dưới phải, câu trả lời là dữ liệu giả để minh họa.
// Bản thật: máy chủ tìm mục liên quan, AI trả lời từ tài liệu kèm số nguồn.
import { useEffect, useRef, useState } from "react"
import { Bot, MessageCircle, Plus, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { go } from "@/shell/types"
import { set } from "./store"

type Nguon = { nhan: string; mo: () => void }
type Tin = { ai: boolean; text: string; nguon?: Nguon[]; loi?: boolean }

const GOI_Y = [
  "Muốn đóng 271-1 cần điều kiện gì?",
  "Nhiệt độ nước làm mát động cơ diesel tăng cao xử lý thế nào?",
  "Có báo cáo sự cố nào về van chính không?",
  "Giá điện bậc thang năm nay bao nhiêu?",
]
const moLienDong = (tb: string) => () => { sessionStorage.setItem("lien-dong-tim", tb); go("lien-dong") }
const moTraCuu = (q: string) => () => { set({ query: q }); go("tra-cuu") }

/** câu trả lời giả cho bản mẫu */
function traLoiMau(q: string): Tin {
  const k = q.toLowerCase()
  if (k.includes("271-1")) return {
    ai: true,
    text: "Đóng hoặc mở dao cách ly 271-1 cần đủ các điều kiện [1]:\n• Máy cắt 271 ở trạng thái mở.\n• Dao tiếp địa 271-14, 271-15 và 273-14 ở trạng thái mở.",
    nguon: [{ nhan: "Liên động 271-1 – Trạm 220kV", mo: moLienDong("271-1") }],
  }
  if (k.includes("làm mát") || k.includes("lam mat")) return {
    ai: true,
    text: "Khi có cảnh báo nhiệt độ nước làm mát động cơ diesel cao [1]:\n1. Giảm tải hoặc dừng máy phát diesel nếu nhiệt độ tiếp tục tăng.\n2. Kiểm tra mức nước làm mát, quạt két nước và dây đai [1].\n3. Nếu nhiệt độ tăng cao làm máy dừng, kiểm tra rò rỉ trước khi khởi động lại [2].",
    nguon: [
      { nhan: "Điều 11 – QT-VH-11: Nhiệt độ nước làm mát cao", mo: moTraCuu("làm mát") },
      { nhan: "Điều 24 – QT-VH-11: Nhiệt độ nước làm mát cho động cơ tăng cao", mo: moTraCuu("làm mát") },
    ],
  }
  if (k.includes("van chính") || k.includes("van chinh")) return {
    ai: true,
    text: "Có 1 kịch bản diễn tập về van chính [1]: van chính H1 mất tín hiệu mở hoàn toàn khi lên máy, với 3 nguyên nhân: lỗi tín hiệu điều khiển, lỗi tín hiệu phản hồi, lock van chính bị kẹt. Không thấy báo cáo sự cố nào về van chính.",
    nguon: [{ nhan: "Kịch bản: Van chính H1 mất tín hiệu mở hoàn toàn khi lên máy", mo: () => go("mo-phong") }],
  }
  return { ai: true, text: "Không có trong tài liệu của ứng dụng.\nThử tìm ở ô Tra cứu với từ khóa ngắn hơn, ví dụ tên thiết bị hoặc mã bảo vệ." }
}

export function HoiDapMau() {
  const [mo, setMo] = useState(false)
  const [tin, setTin] = useState<Tin[]>([])
  const [q, setQ] = useState("")
  const [dang, setDang] = useState(false)
  const [con, setCon] = useState(200)
  const cuoi = useRef<HTMLDivElement>(null)
  useEffect(() => { cuoi.current?.scrollIntoView({ behavior: "smooth" }) }, [tin, dang])

  const gui = (cau: string) => {
    const c = cau.trim()
    if (!c || dang) return
    if (c.length > 1000) { setTin((t) => [...t, { ai: true, loi: true, text: "Câu hỏi dài quá 1.000 ký tự. Rút gọn rồi gửi lại." }]); return }
    setTin((t) => [...t, { ai: false, text: c }]); setQ(""); setDang(true)
    setTimeout(() => { setTin((t) => [...t, traLoiMau(c)]); setDang(false); setCon((n) => n - 1) }, 1200)
  }

  return (
    <>
      {!mo && (
        <Button size="icon" aria-label="Mở Hỏi đáp" title="Hỏi đáp" onClick={() => setMo(true)}
          className="fixed right-5 bottom-5 z-40 size-14 rounded-full shadow-lg"><MessageCircle className="size-6" /></Button>
      )}
      {mo && (
        <aside className="bg-card fixed inset-0 z-40 flex flex-col border-l shadow-2xl sm:inset-y-0 sm:right-0 sm:left-auto sm:w-[420px]" aria-label="Hỏi đáp">
          <div className="flex items-center gap-2 border-b px-4 py-3">
            <Bot className="text-primary size-5" />
            <div className="flex-1">
              <p className="font-semibold">Hỏi đáp</p>
              <p className="text-muted-foreground text-[12px]">Còn {con} câu hỏi hôm nay · trả lời từ tài liệu của ứng dụng</p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => setTin([])} disabled={!tin.length || dang}><Plus className="size-4" />Cuộc mới</Button>
            <Button size="icon" variant="ghost" aria-label="Đóng" onClick={() => setMo(false)}><X className="size-4" /></Button>
          </div>
          <div className="flex-1 space-y-3 overflow-auto px-4 py-3">
            {!tin.length && (
              <div className="space-y-2">
                <p className="text-muted-foreground text-[13px]">Hỏi về sự cố, báo cáo sự cố, liên động thiết bị hay kịch bản diễn tập. Ví dụ:</p>
                {GOI_Y.map((g) => (
                  <button key={g} type="button" onClick={() => gui(g)} className="hover:bg-muted w-full rounded-lg border px-3 py-2 text-left text-[14px]">{g}</button>
                ))}
              </div>
            )}
            {tin.map((t, i) => (
              <div key={i} className={cn("flex", t.ai ? "justify-start" : "justify-end")}>
                <div className={cn("max-w-[90%] rounded-2xl px-3 py-2 text-[14px] whitespace-pre-line",
                  t.ai ? (t.loi ? "bg-red-50 text-red-800" : "bg-muted") : "bg-primary text-primary-foreground")}>
                  {t.text}
                  {!!t.nguon?.length && (
                    <div className="mt-2 space-y-1 border-t pt-2">
                      <p className="text-muted-foreground text-[12px] font-semibold">Nguồn</p>
                      {t.nguon.map((n, j) => (
                        <button key={j} type="button" onClick={n.mo} className="text-primary block text-left text-[13px] underline-offset-2 hover:underline">[{j + 1}] {n.nhan}</button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {dang && <div className="text-muted-foreground flex items-center gap-2 text-[13px]"><Spinner className="size-4" />Đang tìm trong tài liệu…</div>}
            <div ref={cuoi} />
          </div>
          <div className="space-y-1.5 border-t px-4 py-3">
            <div className="flex items-end gap-2">
              <Textarea rows={2} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ câu hỏi…" className="min-h-0 resize-none text-[14px]"
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); gui(q) } }} />
              <Button size="icon" aria-label="Gửi" disabled={!q.trim() || dang} onClick={() => gui(q)}><Send className="size-4" /></Button>
            </div>
            <p className="text-muted-foreground text-[11px]">AI có thể diễn đạt sai. Khi xử lý thật, đối chiếu nguồn. (Bản mẫu: câu trả lời là minh họa.)</p>
          </div>
        </aside>
      )}
    </>
  )
}
