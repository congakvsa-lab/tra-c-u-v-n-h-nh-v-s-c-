// GĐ35 – thẻ "Trượt cực" (F185): 1,5 s đầu của sự cố ngắn mạch gần cắt chậm. Lần trước nét đứt cam để so.
// Ba ô chung trục thời gian: áp rotor (ngưỡng F02 ±1000 V), góc rotor (180° đếm trượt, 280° cắt 901), P.
import { TRUOT_DAI, type GhiTruot, type TrangThaiKT } from "./kichTuMoHinh"

const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })
const XANH = "var(--kt-1d5fbf)", XAM = "var(--kt-94a3b8)", CAM = "var(--kt-ea580c)", DO = "var(--kt-dc2626)", NGAN_MACH = 0.3

type O = { ten: string; ct: number; min: number; max: number; vach: { v: number; nhan: string; mau: string }[]; nhan: number[] }
const O_DS: O[] = [
  { ten: "Áp rotor (V)", ct: 1, min: -1200, max: 1200, nhan: [-1000, 0, 1000], vach: [{ v: 1000, nhan: "F02 +", mau: DO }, { v: -1000, nhan: "F02 −", mau: DO }] },
  { ten: "Góc rotor (°)", ct: 2, min: 0, max: 300, nhan: [0, 90, 180, 280], vach: [{ v: 180, nhan: "trượt", mau: XAM }, { v: 280, nhan: "78 cắt", mau: DO }] },
  { ten: "P (MW)", ct: 3, min: -500, max: 500, nhan: [-400, 0, 400], vach: [] },
]

function moTa(g: GhiTruot) {
  if (g.t78 != null) return `mất đồng bộ, góc vượt 180°, bảo vệ 78 cắt 901 sau ${so(g.t78, 2)} s`
  const xong = g.mau.length && g.mau[g.mau.length - 1][0] >= TRUOT_DAI - 0.02
  return xong ? `giữ được đồng bộ, góc lớn nhất ${so(g.gocMax, 0)}°` : "đang ghi…"
}

export function TruotCuc({ s }: { s: TrangThaiKT }) {
  const g = s.truot, tr = s.truotTruoc
  const W = 350, L = 40, R = 34, H1 = 78, KC = 8, TP = 6, B = 26
  const H = TP + O_DS.length * H1 + (O_DS.length - 1) * KC + B
  const x = (t: number) => L + (t / TRUOT_DAI) * (W - L - R)
  const top = (i: number) => TP + i * (H1 + KC)
  const y = (o: O, i: number, v: number) => top(i) + (1 - (Math.max(o.min, Math.min(o.max, v)) - o.min) / (o.max - o.min)) * H1
  const duong = (k: GhiTruot, o: O, i: number) => {
    let d = "", moi = true
    for (const m of k.mau) {
      const v = m[o.ct]
      if (!Number.isFinite(v) || m[0] > TRUOT_DAI) { moi = true; continue }
      d += `${moi ? "M" : "L"}${x(m[0]).toFixed(1)},${y(o, i, v).toFixed(1)} `; moi = false
    }
    return d
  }
  // các đoạn F02 dẫn (áp rotor chạm ngưỡng) của lần này: tô nền đỏ nhạt ở ô áp rotor
  const doan: [number, number, 1 | -1][] = []
  if (g) for (const m of g.mau) {
    const c = m[1] >= 999 ? 1 : m[1] <= -999 ? -1 : 0
    const cuoi = doan[doan.length - 1]
    if (c && cuoi && cuoi[2] === c && m[0] - cuoi[1] < 0.03) cuoi[1] = m[0]
    else if (c) doan.push([m[0], m[0], c])
  }
  const giay = [0, 0.3, 0.6, 0.9, 1.2, 1.5]
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Trượt cực: áp rotor, góc rotor, P">
        {/* khoảng ngắn mạch 0–0,3 s */}
        <rect x={x(0)} y={TP} width={x(NGAN_MACH) - x(0)} height={H - TP - B} fill="var(--kt-f1f5f9)" />
        <text x={(x(0) + x(NGAN_MACH)) / 2} y={H - B + 24} textAnchor="middle" className="fill-(--chu-nhat) text-[9.5px]">ngắn mạch</text>
        {giay.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={TP} y2={H - B} stroke="var(--kt-e2e8f0)" strokeDasharray={t ? undefined : "0"} />
            <text x={x(t)} y={H - B + 12} textAnchor="middle" className="fill-(--chu-nhat) text-[10px]">{so(t, 1)}</text>
          </g>
        ))}
        {O_DS.map((o, i) => (
          <g key={o.ten}>
            <rect x={L} y={top(i)} width={W - L - R} height={H1} fill="none" stroke="var(--kt-e2e8f0)" />
            {i === 0 && doan.map(([a, b, c], k) => (
              <rect key={k} x={x(a)} y={top(0)} width={Math.max(1.5, x(b) - x(a))} height={H1} fill={c > 0 ? "var(--kt-fee2e2)" : "var(--kt-fce7f3)"} opacity="0.9" />
            ))}
            {o.nhan.map((v) => <text key={v} x={L - 4} y={y(o, i, v) + 3.5} textAnchor="end" className="fill-(--chu-nhat) text-[9.5px]">{v}</text>)}
            {o.min < 0 && <line x1={L} x2={W - R} y1={y(o, i, 0)} y2={y(o, i, 0)} stroke="var(--kt-cbd5e1)" />}
            {o.vach.map((v) => (
              <g key={v.v}>
                <line x1={L} x2={W - R} y1={y(o, i, v.v)} y2={y(o, i, v.v)} stroke={v.mau} strokeOpacity="0.55" strokeDasharray="4 3" />
                <text x={W - R + 3} y={y(o, i, v.v) + 3.5} className="text-[9px]" fill={v.mau}>{v.nhan}</text>
              </g>
            ))}
            <text x={L + 4} y={top(i) + 11} className="fill-(--chu-phu) text-[10px]">{o.ten}</text>
            {tr && <path d={duong(tr, o, i)} fill="none" stroke={CAM} strokeWidth="1.3" strokeDasharray="4 3" />}
            {g && <path d={duong(g, o, i)} fill="none" stroke={XANH} strokeWidth="1.6" />}
          </g>
        ))}
        {/* lúc 78 cắt 901 */}
        {g?.t78 != null && g.t78 <= TRUOT_DAI && (
          <g>
            <line x1={x(g.t78)} x2={x(g.t78)} y1={TP} y2={H - B} stroke={DO} strokeDasharray="2 2" />
            <text x={x(g.t78) + 3} y={top(1) + 22} className="text-[9.5px] font-semibold" fill={DO}>78 cắt</text>
          </g>
        )}
        <text x={W - R} y={H - 2} textAnchor="end" className="fill-(--chu-phu) text-[10px]">thời gian từ lúc ngắn mạch (s)</text>
        {!g && <text x={W / 2} y={H / 2} textAnchor="middle" className="fill-(--chu-nhat) text-[12px]">Chưa có lần thử</text>}
      </svg>
      <div className="space-y-1 text-[12.5px] leading-snug">
        {g ? (
          <p className="flex gap-2">
            <span className="mt-1.5 h-0.5 w-4 shrink-0" style={{ background: XANH }} />
            <span>Lần này – P {so(g.p0, 0)} MW: <span className="text-(--chu-phu)">{moTa(g)}.</span></span>
          </p>
        ) : (
          <p className="t-ghichu">Đang phát: chọn sự kiện "Ngắn mạch gần cắt chậm" rồi bấm Bắt đầu.</p>
        )}
        {tr && (
          <p className="flex gap-2">
            <span className="mt-1.5 h-0 w-4 shrink-0 border-t-2 border-dashed" style={{ borderColor: CAM }} />
            <span>Lần trước – P {so(tr.p0, 0)} MW: <span className="text-(--chu-phu)">{moTa(tr)}.</span></span>
          </p>
        )}
      </div>
    </div>
  )
}
