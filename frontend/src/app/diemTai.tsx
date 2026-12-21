// Điểm làm việc bình thường trên mặt phẳng R–X (dùng chung cho 21, 40, 78) và nét "nhảy" tới điểm sự cố.
import { useId } from "react"

export type CheDoTai = "dung" | "nhay" | null

/** p: vị trí điểm làm việc bình thường (đã đổi ra điểm ảnh); toi: vị trí điểm sự cố khi cheDo = "nhay".
 *  ngoai: điểm làm việc nằm ngoài khung (đã kẹp vào mép). */
export function DiemTai({ p, toi, cheDo, ngoai, nhan }: {
  p: { x: number; y: number }; toi?: { x: number; y: number } | null; cheDo: CheDoTai; ngoai?: boolean; nhan: string
}) {
  const id = useId().replace(/:/g, "")
  if (!cheDo) return null
  const nhay = cheDo === "nhay" && toi
  let mui: { x1: number; y1: number; x2: number; y2: number; mx: number; my: number; goc: number; co: number } | null = null
  if (nhay) {
    const dx = toi.x - p.x, dy = toi.y - p.y, L = Math.hypot(dx, dy) || 1
    // bắt đầu sau chấm xanh, dừng trước chấm vàng
    mui = { x1: p.x + (dx / L) * 9, y1: p.y + (dy / L) * 9, x2: toi.x - (dx / L) * 12, y2: toi.y - (dy / L) * 12, mx: p.x + dx * 0.5, my: p.y + dy * 0.5, goc: 0, co: 12 }
    // chữ chạy song song với nét đứt (luôn đứng chiều đọc được), cỡ chữ theo độ dài nét: nét ngắn thì chữ nhỏ lại
    let g = (Math.atan2(dy, dx) * 180) / Math.PI
    if (g > 90) g -= 180
    if (g < -90) g += 180
    mui.goc = g; mui.co = Math.max(9, Math.min(13, L / 24))
  }
  const trai = p.x > 420 // nhãn đặt về phía trong khung
  const duoi = p.y < 40 // sát mép trên: ghi chữ xuống dưới chấm
  const y1 = duoi ? p.y + 22 : p.y - 26, y2 = duoi ? p.y + 37 : p.y - 11
  return (
    <g>
      <defs>
        <marker id={"mt" + id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#64748B" />
        </marker>
      </defs>
      {mui && (
        <g>
          <line x1={mui.x1} y1={mui.y1} x2={mui.x2} y2={mui.y2} stroke="#64748B" strokeWidth={1.8} strokeDasharray="6 4" markerEnd={`url(#mt${id})`} />
          <text x={mui.mx} y={mui.my + mui.co + 3} transform={`rotate(${mui.goc.toFixed(1)} ${mui.mx.toFixed(1)} ${mui.my.toFixed(1)})`} textAnchor="middle" fontSize={mui.co} fill="#475569" stroke="#fff" strokeWidth={3} paintOrder="stroke">nhảy tức thời khi ngắn mạch</text>
        </g>
      )}
      <circle cx={p.x} cy={p.y} r={7} fill={nhay ? "#fff" : "#16A34A"} stroke="#15803D" strokeWidth={2} />
      <text x={p.x + (trai ? -12 : 12)} y={y1} textAnchor={trai ? "end" : "start"} fontSize={12} fontWeight={600} fill="#15803D" stroke="#fff" strokeWidth={3} paintOrder="stroke">
        Làm việc bình thường{ngoai ? " (ngoài khung)" : ""}
      </text>
      <text x={p.x + (trai ? -12 : 12)} y={y2} textAnchor={trai ? "end" : "start"} fontSize={11} fill="#15803D" stroke="#fff" strokeWidth={3} paintOrder="stroke">{nhan}</text>
    </g>
  )
}
