// Gọi máy chủ. Lỗi trả về thành câu tiếng Việt để hiện cho người dùng.
const KHOA_PHIEN = "phien-bien-soan"

export const getPhien = () => sessionStorage.getItem(KHOA_PHIEN)
export const setPhien = (t: string | null) => (t ? sessionStorage.setItem(KHOA_PHIEN, t) : sessionStorage.removeItem(KHOA_PHIEN))

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, opts: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> {
  const headers: Record<string, string> = {}
  const phien = getPhien()
  if (phien) headers["X-Phien"] = phien
  let body: BodyInit | undefined
  if (opts.form) body = opts.form
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json"
    body = JSON.stringify(opts.body)
  }
  let res: Response
  try {
    res = await fetch(`/api${path}`, { method: opts.method ?? (body ? "POST" : "GET"), headers, body })
  } catch {
    throw new ApiError("Không kết nối được máy chủ. Kiểm tra wifi nội bộ rồi thử lại.", 0)
  }
  if (!res.ok) {
    let msg = `Máy chủ báo lỗi (${res.status}). Thử lại sau.`
    try {
      const j = await res.json()
      if (typeof j.detail === "string") msg = j.detail
    } catch { /* không phải JSON */ }
    if (res.status === 401 && path.startsWith("/bien-soan")) setPhien(null)
    throw new ApiError(msg, res.status)
  }
  return res.json() as Promise<T>
}

export const pdfUrl = (taiLieuId: number) => `/api/tai-lieu/${taiLieuId}/pdf`
