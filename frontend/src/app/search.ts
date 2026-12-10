import type { Incident } from "./types"

/** Bỏ dấu, chữ thường: "Nhiệt độ ổ" -> "nhiet do o" */
export const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase()

const words = (s: string) => norm(s).split(/[^a-z0-9]+/).filter(Boolean)

/** Mọi chữ gõ vào phải khớp một chữ trong nội dung (chữ ngắn khớp nguyên chữ, chữ dài khớp đầu chữ) */
function hit(tokens: string[], text: string) {
  const w = words(text)
  return tokens.every((t) => w.some((x) => (t.length <= 2 ? x === t : x.startsWith(t))))
}

/** Thứ tự ưu tiên: từ khóa > tên > tín hiệu > hiện tượng */
export function search(list: Incident[], q: string) {
  const tokens = words(q)
  if (!tokens.length) return []
  const scored = list.map((i) => {
    const d = i.detail
    let score = 0
    if (d?.tuKhoa?.some((k) => hit(tokens, k))) score = 4
    else if (hit(tokens, `Điều ${i.dieu} ${i.ten}`)) score = 3
    else if (d && hit(tokens, d.tinHieu.join(" "))) score = 2
    else if (d && hit(tokens, d.hienTuong.join(" "))) score = 1
    return { i, score }
  })
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.i.dieu - b.i.dieu).map((x) => x.i)
}
