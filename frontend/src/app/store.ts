import { useSyncExternalStore } from "react"
import { INCIDENTS } from "./data"
import type { Incident, ToMay } from "./types"
import { go } from "@/shell/types"

// Kho dữ liệu tạm trong trình duyệt để thử thao tác trên giao diện mẫu (tải lại trang là mất)
type State = {
  incidents: Incident[]
  dieu: number // sự cố đang mở
  toMay: ToMay
  heThong: string | null
  query: string
  unlocked: boolean
  offline: boolean
}
let state: State = { incidents: INCIDENTS, dieu: 112, toMay: "H1", heThong: null, query: "", unlocked: false, offline: false }
const listeners = new Set<() => void>()
export const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach((l) => l())
}
export const useStore = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => state)
export const getState = () => state

export const openIncident = (dieu: number) => { set({ dieu }); go("su-co") }
export const openReview = (dieu: number) => { set({ dieu }); go("soat") }
export const updateIncident = (dieu: number, patch: Partial<Incident>) =>
  set({ incidents: state.incidents.map((i) => (i.dieu === dieu ? { ...i, ...patch } : i)) })

/** Sự cố hiện ở phần tra cứu: chỉ bản đã duyệt */
export const usePublished = () => useStore().incidents.filter((i) => i.trangThai === "da-duyet")
