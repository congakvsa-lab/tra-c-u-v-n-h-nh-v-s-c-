// Tiếng "cạch" máy cắt dùng chung cho trang Rơ le bảo vệ và Thao tác nhất thứ, cùng kiểu tiếng của trang Hệ thống kích từ.
// Theo lựa chọn "Thao tác, báo động" và âm lượng chung (lưu trên máy, trang kích từ cũng dùng).
import { useEffect, useState } from "react"
import { docCaiAm, luuCaiAm, type CaiAm } from "./KichTuAmThanh"

const SU_KIEN = "am-thanh-doi"
let ctx: AudioContext | null = null
let nhieu: AudioBuffer | null = null

function layCtx(): AudioContext | null {
  if (!ctx) {
    try { ctx = new AudioContext() } catch { return null }
    const n = ctx.sampleRate
    nhieu = ctx.createBuffer(1, n, ctx.sampleRate)
    const d = nhieu.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  }
  if (ctx.state === "suspended") void ctx.resume()
  return ctx
}

// trình duyệt chỉ cho phát tiếng sau một cú bấm: chuẩn bị sẵn ở mỗi lần bấm khi đang bật tiếng
if (typeof document !== "undefined") document.addEventListener("pointerdown", () => { if (docCaiAm().thaoTac) layCtx() })

/** tiếng "cạch" máy cắt; cắt mạnh hơn đóng */
export function tiengMayCat(manh: boolean) {
  const c = docCaiAm()
  if (!c.thaoTac || c.vol <= 0) return
  const a = layCtx()
  if (!a || !nhieu) return
  const t = a.currentTime, v = c.vol * 0.8
  const n = a.createBufferSource(); n.buffer = nhieu
  const hp = a.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1200
  const g = a.createGain(); g.gain.setValueAtTime((manh ? 0.9 : 0.5) * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + (manh ? 0.09 : 0.06))
  n.connect(hp); hp.connect(g); g.connect(a.destination); n.start(t); n.stop(t + 0.12)
  const o = a.createOscillator(); o.frequency.setValueAtTime(manh ? 140 : 180, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.12)
  const go = a.createGain(); go.gain.setValueAtTime((manh ? 0.8 : 0.45) * v, t); go.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
  o.connect(go); go.connect(a.destination); o.start(t); o.stop(t + 0.16)
}

/** so hai tập máy cắt đang mở: có cái mới mở thì tiếng cắt, có cái mới đóng thì tiếng đóng */
export function soMayCat(truoc: Set<string> | null, nay: Set<string>) {
  if (!truoc) return
  if ([...nay].some((k) => !truoc.has(k))) tiengMayCat(true)
  else if ([...truoc].some((k) => !nay.has(k))) tiengMayCat(false)
}

/** bật / tắt tiếng thao tác (dùng cho nút loa trên thanh tiêu đề) */
export function useCaiAm(): [CaiAm, (c: CaiAm) => void] {
  const [c, setC] = useState<CaiAm>(docCaiAm)
  useEffect(() => {
    const doi = () => setC(docCaiAm())
    window.addEventListener(SU_KIEN, doi); window.addEventListener("storage", doi)
    return () => { window.removeEventListener(SU_KIEN, doi); window.removeEventListener("storage", doi) }
  }, [])
  const dat = (x: CaiAm) => { luuCaiAm(x); setC(x); window.dispatchEvent(new Event(SU_KIEN)); if (x.thaoTac) layCtx() }
  return [c, dat]
}
