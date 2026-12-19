import { useEffect, useSyncExternalStore } from "react"
import { api, getPhien, type ApiError } from "./api"
import type { Muc, ToMay, TraCuu } from "./types"
import { go } from "@/shell/types"

// Trạng thái dùng chung giữa các màn hình
type State = {
  data: TraCuu | null // dữ liệu tra cứu (chỉ sự cố đã duyệt)
  loading: boolean
  error: string | null
  online: boolean
  id: number | null // sự cố đang mở
  toMay: ToMay
  heThong: number | null
  query: string
  loc: Muc | "tat-ca" // lọc danh sách hệ thống theo mức sự cố
  unlocked: boolean
  th: TinHieuKQ | null // tín hiệu đang xem ở khung phải (chọn từ kết quả tìm)
  tongQuan: boolean // trang Tra cứu đang ở dạng tổng quan (bấm "Tra cứu" trên menu), chưa chọn phân hệ
}
/** Một tín hiệu trong kết quả tìm chung */
export type TinHieuKQ = { id: number; nhaMay: string; loai: string; tt: number | null; nhom: string; tinHieu: string; trangThai: string; chuThich: string; viTri: string; ma: string; tenBang: string }
let state: State = {
  data: null, loading: false, error: null, online: navigator.onLine,
  id: Number(sessionStorage.getItem("su-co-dang-mo")) || null, toMay: "to-may", heThong: null, query: "", loc: "tat-ca", unlocked: !!getPhien(), th: null, tongQuan: !sessionStorage.getItem("su-co-dang-mo"),
}
const listeners = new Set<() => void>()
export const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state)
export const getState = () => state

window.addEventListener("online", () => { set({ online: true }); void loadTraCuu() })
window.addEventListener("offline", () => set({ online: false }))
// Quay lại cửa sổ ứng dụng thì tải lại dữ liệu, để sự cố vừa duyệt ở nơi khác hiện ngay
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !state.loading) void loadTraCuu() })

export async function loadTraCuu() {
  set({ loading: true, error: null })
  try {
    const data = await api<TraCuu>("/tra-cuu")
    set({ data, loading: false, online: true })
  } catch (e) {
    set({ loading: false, error: (e as Error).message, online: (e as ApiError).status !== 0 })
  }
}

/** Tải dữ liệu tra cứu một lần khi mở màn hình */
export function useTraCuu() {
  const s = useStore()
  useEffect(() => {
    if (!getState().data && !getState().loading) void loadTraCuu()
  }, [])
  return s
}

/** Nhớ sự cố đang mở để tải lại trang vẫn đúng */
export const pick = (id: number) => { sessionStorage.setItem("su-co-dang-mo", String(id)); ghiXem(id); set({ id, th: null }) }
/** Bỏ chọn sự cố (và tín hiệu) đang xem: khung phải trở về trang đầu */
export const unpick = () => { sessionStorage.removeItem("su-co-dang-mo"); set({ id: null, th: null }) }

/** "Xem gần đây": nhớ trên máy này 8 sự cố mở gần nhất, kèm lúc mở */
const KHOA_XEM = "xem-gan-day"
export type DaXem = { id: number; luc: number }
export function docXem(): DaXem[] {
  try { return (JSON.parse(localStorage.getItem(KHOA_XEM) ?? "[]") as DaXem[]).filter((x) => typeof x.id === "number") } catch { return [] }
}
function ghiXem(id: number) {
  try {
    localStorage.setItem(KHOA_XEM, JSON.stringify([{ id, luc: Date.now() }, ...docXem().filter((x) => x.id !== id)].slice(0, 8)))
    const dem = docDemXem()
    dem[id] = (dem[id] ?? 0) + 1
    localStorage.setItem(KHOA_DEM, JSON.stringify(dem))
  } catch { /* bộ nhớ đầy: bỏ qua */ }
}
/** Số lần mở từng sự cố trên máy này (cho "Hay xem nhất") */
const KHOA_DEM = "xem-dem"
export function docDemXem(): Record<number, number> {
  try { return JSON.parse(localStorage.getItem(KHOA_DEM) ?? "{}") as Record<number, number> } catch { return {} }
}
/** Bấm "Tra cứu" trên menu: xóa ô tìm, bỏ sự cố đang xem, cột trái hiện các phân hệ, con trỏ vào ô tìm */
export const veTongQuan = () => {
  sessionStorage.removeItem("su-co-dang-mo")
  set({ tongQuan: true, query: "", id: null, th: null, heThong: null, loc: "tat-ca" })
  go("tra-cuu")
  setTimeout(() => document.querySelector<HTMLInputElement>("#o-tim-tra-cuu")?.focus(), 50)
}
export const openIncident = (id: number) => { pick(id); go("su-co") }
export const openReview = (id: number) => { pick(id); go("soat") }
