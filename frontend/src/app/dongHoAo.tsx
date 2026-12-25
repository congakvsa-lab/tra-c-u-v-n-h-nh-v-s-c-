// Đồng hồ chung cho các trang mô phỏng rơ le: tạm dừng / chạy tiếp được.
// Mọi hẹn giờ của mô phỏng đi qua đây (chạy ở nhịp 15 ms, không chạy ngay lúc hẹn, giống setTimeout), tính theo "thời gian mô phỏng"; tạm dừng thì thời gian đứng lại,
// chạy tiếp thì các sự kiện xảy ra đúng thứ tự và đúng mốc như không dừng.
import { useEffect, useSyncExternalStore } from "react"
import { Pause, Play } from "lucide-react"

type Viec = { id: number; den: number; f: () => void; lap?: number }

let tichLuy = 0 // ms mô phỏng đã chạy trước lần chạy tiếp gần nhất
let tuLuc = Date.now() // lúc chạy tiếp gần nhất (giờ thật)
let dung = false
let heSo = 1 // tốc độ chạy: 1 = thời gian thật, 10 = tua nhanh (trang 46)
let soId = 0
const viec = new Map<number, Viec>()
const nghe = new Set<() => void>()
let banRonCu = false
const bao = () => nghe.forEach((f) => f())

/** Thời gian mô phỏng hiện tại (ms), dùng thay cho Date.now() */
let dangLam: number | null = null // lúc đang chạy một việc đã hẹn: thời gian lấy đúng mốc hẹn (không lệch theo nhịp 15 ms, kể cả khi tua nhanh)
export const bayGio = () => dangLam ?? tichLuy + (dung ? 0 : (Date.now() - tuLuc) * heSo)

function quay() {
  if (!dung) {
    const t = bayGio()
    // chạy các việc đến hạn theo đúng thứ tự thời gian
    for (;;) {
      let sm: Viec | null = null
      for (const v of viec.values()) if (v.den <= t && (!sm || v.den < sm.den)) sm = v
      if (!sm) break
      if (sm.lap) sm.den += sm.lap
      else viec.delete(sm.id)
      dangLam = sm.den - (sm.lap ?? 0)
      try { sm.f() } finally { dangLam = null }
    }
  }
  // hết việc mà vẫn đang dừng (ví dụ bấm Làm lại lúc đang dừng): tự bỏ dừng để lần chạy sau không bị đứng
  if (dung && viec.size === 0) { tichLuy = bayGio(); tuLuc = Date.now(); dung = false; bao() }
  const br = viec.size > 0
  if (br !== banRonCu) { banRonCu = br; bao() }
}
window.setInterval(quay, 15)

/** Hẹn làm f sau ms (thời gian mô phỏng) */
export function hen(f: () => void, ms: number) { const id = ++soId; viec.set(id, { id, den: bayGio() + ms, f }); return id }
/** Làm f đều đặn mỗi ms (thời gian mô phỏng) */
export function lap(f: () => void, ms: number) { const id = ++soId; viec.set(id, { id, den: bayGio() + ms, f, lap: ms }); return id }
/** Hủy hẹn hoặc lặp */
export function huy(id: number | null | undefined) { if (id != null) viec.delete(id) }

export function tamDung() { if (!dung) { tichLuy = bayGio(); dung = true; bao() } }
export function chayTiep() { if (dung) { tuLuc = Date.now(); dung = false; bao() } }
/** Đổi tốc độ chạy (1 = thời gian thật, 10 = tua nhanh ×10); các mốc đã hẹn vẫn đúng theo thời gian mô phỏng */
export function datTocDo(x: number) { tichLuy = bayGio(); tuLuc = Date.now(); heSo = x; bao() }
export const tocDo = () => heSo
const doi = () => (dung ? chayTiep() : tamDung())

const dangKy = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f) } }
const trangThai = () => (dung ? "dung" : viec.size > 0 ? "chay" : "nghi")

/** Nút Tạm dừng / Chạy tiếp nổi ở góc dưới phải; chỉ hiện khi mô phỏng đang chạy hoặc đang tạm dừng. Phím cách cũng bấm được. */
export function NutTamDung() {
  const tt = useSyncExternalStore(dangKy, trangThai)
  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.code !== "Space" || trangThai() === "nghi") return
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, select, [contenteditable=true]")) return
      e.preventDefault(); doi()
    }
    window.addEventListener("keydown", phim)
    return () => window.removeEventListener("keydown", phim)
  }, [])
  // rời trang thì không để đồng hồ đứng
  useEffect(() => () => chayTiep(), [])
  if (tt === "nghi") return null
  const d = tt === "dung"
  return (
    <button type="button" onClick={doi} title="Phím cách: tạm dừng / chạy tiếp"
      className={"fixed right-6 bottom-6 z-40 flex items-center gap-2 rounded-full px-4 py-2.5 text-[14px] font-semibold shadow-lg ring-1 transition-colors "
        + (d ? "bg-amber-400 text-amber-950 ring-amber-500 hover:bg-amber-300" : "bg-white text-slate-800 ring-slate-300 hover:bg-slate-50")}>
      {d ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
      {d ? "Chạy tiếp" : "Tạm dừng"}
      <span className={"rounded border px-1 text-[11px] font-normal " + (d ? "border-amber-700/40" : "border-slate-300 text-slate-500")}>phím cách</span>
    </button>
  )
}
