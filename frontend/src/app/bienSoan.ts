import { useEffect, useSyncExternalStore } from "react"
import { toast } from "sonner"
import { api, ApiError, setPhien } from "./api"
import { loadTraCuu, set as setMain } from "./store"
import type { HeThong, Incident, TaiLieu } from "./types"

// Dữ liệu phần Biên soạn: mọi sự cố (kể cả nháp, hết hiệu lực), tài liệu gốc, hệ thống
type BS = { suCo: Incident[] | null; taiLieu: TaiLieu[]; heThong: HeThong[]; soNgayNhac: number; hoiDapToiDa: number; loading: boolean; error: string | null }
let bs: BS = { suCo: null, taiLieu: [], heThong: [], soNgayNhac: 7, hoiDapToiDa: 200, loading: false, error: null }
const listeners = new Set<() => void>()
const setBS = (p: Partial<BS>) => { bs = { ...bs, ...p }; listeners.forEach((l) => l()) }
export const useBS = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => bs)

/** Phiên hết hạn hoặc sai: quay lại màn hình nhập PIN */
export function handleErr(e: unknown) {
  if (e instanceof ApiError && e.status === 401) {
    setPhien(null)
    setMain({ unlocked: false })
  }
  toast.error((e as Error).message)
}

export async function loadBS() {
  setBS({ loading: true, error: null })
  try {
    const [suCo, taiLieu, tc, cd] = await Promise.all([
      api<Incident[]>("/bien-soan/su-co"),
      api<TaiLieu[]>("/bien-soan/tai-lieu"),
      api<{ heThong: HeThong[] }>("/tra-cuu"),
      api<{ soNgayNhac: number; hoiDapToiDa: number }>("/bien-soan/cai-dat"),
    ])
    setBS({ suCo, taiLieu, heThong: tc.heThong, soNgayNhac: cd.soNgayNhac, hoiDapToiDa: cd.hoiDapToiDa, loading: false })
  } catch (e) {
    setBS({ loading: false, error: (e as Error).message })
    if (e instanceof ApiError && e.status === 401) handleErr(e)
  }
}

export function useBienSoan() {
  const s = useBS()
  useEffect(() => { void loadBS() }, [])
  return s
}

/** Sau khi lưu một sự cố: cập nhật danh sách và dữ liệu tra cứu */
export function replaceSuCo(x: Incident) {
  const list = bs.suCo ?? []
  setBS({ suCo: list.some((i) => i.id === x.id) ? list.map((i) => (i.id === x.id ? x : i)) : [...list, x] })
  void loadTraCuu()
}

/** Gọi một thao tác đổi trạng thái (duyệt, thu hồi, hết hiệu lực, dùng lại) */
export async function doiTrangThai(id: number, action: "thu-hoi" | "het-hieu-luc" | "dung-lai" | "duyet", nguoi?: string) {
  const x = await api<Incident>(`/bien-soan/su-co/${id}/${action}`, { method: "POST", body: nguoi !== undefined ? { nguoi } : {} })
  replaceSuCo(x)
  return x
}

export const refreshAfterChange = () => { void loadBS(); void loadTraCuu() }
