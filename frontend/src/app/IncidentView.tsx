import { Zap } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { Variant } from "@/shell/types"
import { cn } from "@/lib/utils"
import type { Incident } from "./types"
import { heThongTen, MucBadge, sections, SourceButton, Steps, trichDan } from "./common"

const CO_NOI_DUNG = "89, 98, 112, 121, 133, 169, 187, 197"

function Header({ i }: { i: Incident }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-sm">
        <span className="tabular-nums">Điều {i.dieu}</span>
        <span>·</span>
        <span>{[i.heThong, ...(i.heThongPhu ?? [])].map(heThongTen).join(", ")}</span>
      </div>
      <h1 className={cn("font-semibold leading-tight", "text-xl sm:text-2xl")}>{i.ten}</h1>
      <div className="flex flex-wrap items-center gap-2">
        <MucBadge muc={i.muc} />
        <span className="text-muted-foreground text-xs">{trichDan(i)}</span>
        <SourceButton i={i} size="sm" className="ml-auto" />
      </div>
    </div>
  )
}

/** Nội dung một sự cố: Xử lý ngay nổi bật, các mục xếp chồng, thanh nhảy nhanh tới từng mục */
export function IncidentView({ i }: { i: Incident; variant?: Variant }) {
  const d = i.detail
  if (!d) {
    return (
      <div className="flex flex-col gap-4">
        <Header i={i} />
        <Alert><AlertDescription>Bản mẫu chỉ có nội dung đầy đủ cho các Điều {CO_NOI_DUNG}. Bản thật có đủ mọi sự cố đã duyệt.</AlertDescription></Alert>
      </div>
    )
  }
  const secs = sections(i)
  const ngay = (
    <section className={"rounded-xl border-2 border-primary p-4"}>
      <h2 className="text-primary mb-3 flex items-center gap-2 text-lg font-semibold"><Zap className="size-5" /> {d.khongTach ? "Xử lý" : "Xử lý ngay"}</h2>
      {d.khongTach && <p className="text-muted-foreground -mt-2 mb-3 text-xs">Giữ nguyên thứ tự các bước như quy trình gốc</p>}
      <Steps steps={d.xuLyNgay} big />
    </section>
  )

  return (
    <div className="flex flex-col gap-4">
      <Header i={i} />
      <nav className="bg-background/95 sticky top-0 z-10 -mx-1 flex gap-1.5 overflow-x-auto px-1 py-2">
        <a href="#xu-ly-ngay" onClick={(e) => jump(e, "xu-ly-ngay")} className="bg-primary text-primary-foreground shrink-0 rounded-full px-3 py-1 text-xs font-medium">{d.khongTach ? "Xử lý" : "Xử lý ngay"}</a>
        {secs.map((s) => (
          <a key={s.id} href={`#${s.id}`} onClick={(e) => jump(e, s.id)} className="bg-muted shrink-0 rounded-full px-3 py-1 text-xs font-medium">{s.title}</a>
        ))}
      </nav>
      <div id="xu-ly-ngay">{ngay}</div>
      {secs.map((s) => (
        <Card key={s.id} id={s.id} className="gap-3 py-4">
          <CardHeader className="px-4"><CardTitle className="flex items-center gap-2 text-base">{s.icon}{s.title}</CardTitle></CardHeader>
          <CardContent className="px-4">{s.body}</CardContent>
        </Card>
      ))}
    </div>
  )
}

// Cuộn tới mục mà không đổi địa chỉ (địa chỉ dùng để chuyển màn hình)
function jump(e: React.MouseEvent, id: string) {
  e.preventDefault()
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
}
