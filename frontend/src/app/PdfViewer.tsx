import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react"
import * as pdfjs from "pdfjs-dist"
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { pdfUrl } from "./api"

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl

// Mỗi file chỉ tải một lần trong phiên
const docs = new Map<string, Promise<PDFDocumentProxy>>()
function loadDoc(url: string) {
  let p = docs.get(url)
  if (!p) {
    p = pdfjs.getDocument({
      url,
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      cMapUrl: "/pdfjs/cmaps/",
      cMapPacked: true,
      wasmUrl: "/pdfjs/wasm/",
      iccUrl: "/pdfjs/iccs/",
    }).promise
    p.catch(() => docs.delete(url))
    docs.set(url, p)
  }
  return p
}

/** Xem file PDF gốc, mở sẵn ở trang `page`, có nút sang trang trước / sau.
 *  Truyền `taiLieuId` (quy trình) hoặc `url` (file khác, ví dụ báo cáo sự cố) */
export function PdfViewer({ taiLieuId, url, page, className }: { taiLieuId?: number; url?: string; page: number; className?: string }) {
  const src = url ?? pdfUrl(taiLieuId ?? 0)
  const [p, setP] = useState(page)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [width, setWidth] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => setP(page), [page, src])

  useEffect(() => {
    let alive = true
    setDoc(null)
    setErr(null)
    loadDoc(src).then(
      (d) => alive && setDoc(d),
      () => alive && setErr("Không mở được file PDF gốc. Kiểm tra kết nối rồi thử lại."),
    )
    return () => { alive = false }
  }, [src])

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setWidth(el.clientWidth))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!doc || !width || !canvas.current) return
    let task: RenderTask | null = null
    let alive = true
    setBusy(true)
    doc.getPage(Math.min(Math.max(1, p), doc.numPages)).then((pg) => {
      if (!alive || !canvas.current) return
      const base = pg.getViewport({ scale: 1 })
      const scale = (width - 2) / base.width
      const ratio = window.devicePixelRatio || 1
      const vp = pg.getViewport({ scale: scale * ratio })
      const c = canvas.current
      c.width = vp.width
      c.height = vp.height
      c.style.width = `${vp.width / ratio}px`
      c.style.height = `${vp.height / ratio}px`
      task = pg.render({ canvas: c, viewport: vp })
      task.promise.then(() => alive && setBusy(false), () => undefined)
    })
    return () => { alive = false; task?.cancel() }
  }, [doc, p, width])

  const total = doc?.numPages ?? 0
  return (
    <div className={cn("bg-muted flex flex-col overflow-hidden rounded-lg border", className)}>
      <div className="bg-card flex items-center gap-2 border-b px-2 py-1.5">
        <Button size="icon-sm" variant="ghost" aria-label="Trang trước" disabled={p <= 1} onClick={() => setP(p - 1)}><ChevronLeft /></Button>
        <span className="text-sm tabular-nums">Trang {p}{total ? ` / ${total}` : ""}</span>
        <Button size="icon-sm" variant="ghost" aria-label="Trang sau" disabled={!total || p >= total} onClick={() => setP(p + 1)}><ChevronRight /></Button>
        {p !== page && <Button size="sm" variant="ghost" onClick={() => setP(page)}>Về trang {page}</Button>}
        <Button size="sm" variant="ghost" className="ml-auto" asChild>
          <a href={`${src}#page=${p}`} target="_blank" rel="noreferrer"><ExternalLink /> Mở cả file</a>
        </Button>
      </div>
      <div ref={box} className="relative min-h-0 flex-1 overflow-auto">
        {err ? (
          <p className="p-4 text-sm text-red-800">{err}</p>
        ) : (
          <>
            {(busy || !doc) && <div className="absolute inset-x-0 top-6 flex justify-center"><Spinner className="size-6" /></div>}
            <canvas ref={canvas} className="mx-auto block bg-white" aria-label={`Trang ${p} của bản gốc`} />
          </>
        )}
      </div>
    </div>
  )
}
