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
}
let state: State = {
  data: null, loading: false, error: null, online: navigator.onLine,
  id: Number(sessionStorage.getItem("su-co-dang-mo")) || null, toMay: "to-may", heThong: null, query: "", loc: "tat-ca", unlocked: !!getPhien(),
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
export const pick = (id: number) => { sessionStorage.setItem("su-co-dang-mo", String(id)); set({ id }) }
/** Bỏ chọn sự cố đang xem */
export const unpick = () => { sessionStorage.removeItem("su-co-dang-mo"); set({ id: null }) }
export const openIncident = (id: number) => { pick(id); go("su-co") }
export const openReview = (id: number) => { pick(id); go("soat") }
