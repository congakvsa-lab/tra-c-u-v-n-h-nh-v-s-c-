// GĐ9 – Hỏi đáp (F27, M10): khung chat ở góc dưới phải, mở được ở mọi trang.
// Máy chủ tìm mục liên quan, AI trả lời từ tài liệu của ứng dụng kèm số nguồn. Không lưu câu hỏi.
import { useEffect, useRef, useState } from "react"
import { Bot, MessageCircle, Plus, Send, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import { go } from "@/shell/types"
import { api } from "./api"
import { openIncident } from "./store"

type Mo = { loai: "su-co" | "bao-cao"; id: number } | { loai: "lien-dong"; thietBi: string } | { loai: "kich-ban"; ma: string }
type Nguon = { so: number; nhan: string; mo: Mo }
type Tin = { ai: boolean; text: string; nguon?: Nguon[]; goiY?: string[]; loi?: boolean }
type KetQua = { traLoi: string; nguon: Nguon[]; goiY: string[]; conLai: number }

const GOI_Y = [
  "Muốn đóng 271-1 cần điều kiện gì?",
  "Nhiệt độ nước làm mát động cơ diesel tăng cao xử lý thế nào?",
  "Có báo cáo sự cố nào về máy cắt 271 không?",
]

function moNguon(m: Mo) {
  if (m.loai === "kich-ban") { sessionStorage.setItem("mo-phong-xem-thu", m.ma); go("mo-phong") }
  else if (m.loai === "lien-dong") { sessionStorage.setItem("lien-dong-tim", m.thietBi); go("lien-dong") }
  else if (m.loai === "su-co") openIncident(m.id)
  else { sessionStorage.setItem("bao-cao-mo", String(m.id)); go("bao-cao") }
}

export function HoiDap() {
  const [mo, setMo] = useState(false)
  const [tin, setTin] = useState<Tin[]>([])
  const [q, setQ] = useState("")
  const [dang, setDang] = useState(false)
  const [con, setCon] = useState<number | null>(null)
  const cuoi = useRef<HTMLDivElement>(null)
  useEffect(() => { cuoi.current?.scrollIntoView({ behavior: "smooth" }) }, [tin, dang])
  useEffect(() => {
    if (mo) api<{ conLai: number }>("/hoi-dap/trang-thai").then((r) => setCon(r.conLai)).catch(() => {})
  }, [mo])

  const gui = (cau: string) => {
    const c = cau.trim()
    if (!c || dang) return
    if (c.length > 1000) { setTin((t) => [...t, { ai: true, loi: true, text: "Câu hỏi dài quá 1.000 ký tự. Rút gọn rồi gửi lại." }]); return }
    const lichSu = tin.filter((t) => !t.loi).map((t) => ({ ai: t.ai, text: t.text }))
    setTin((t) => [...t, { ai: false, text: c }]); setQ(""); setDang(true)
    api<KetQua>("/hoi-dap", { body: { cauHoi: c, lichSu } })
      .then((r) => { setTin((t) => [...t, { ai: true, text: r.traLoi, nguon: r.nguon, goiY: r.goiY }]); setCon(r.conLai) })
      .catch((e: Error) => setTin((t) => [...t, { ai: true, loi: true, text: e.message }]))
      .finally(() => setDang(false))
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
              <p className="text-muted-foreground text-[12px]">{con !== null && `Còn ${con} câu hỏi hôm nay · `}trả lời từ tài liệu của ứng dụng</p>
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
                        <button key={j} type="button" onClick={() => moNguon(n.mo)} className="text-primary block text-left text-[13px] underline-offset-2 hover:underline">[{n.so}] {n.nhan}</button>
                      ))}
                    </div>
                  )}
                  {!!t.goiY?.length && (
                    <p className="text-muted-foreground mt-2 text-[12px]">Thử tìm ở ô Tra cứu: {t.goiY.join(", ")}</p>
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
            <p className="text-muted-foreground text-[11px]">AI có thể diễn đạt sai. Khi xử lý thật, đối chiếu nguồn.</p>
          </div>
        </aside>
      )}
    </>
  )
}
