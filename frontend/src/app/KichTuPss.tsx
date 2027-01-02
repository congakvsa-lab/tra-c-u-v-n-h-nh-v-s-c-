// GĐ34 – thẻ "Dao động P" (F176): P trong 10 s quanh lúc nhiễu, lần trước nét đứt mờ. Mọi tính toán ở kichTuMoHinh.ts.
import { pssTrangThai, soDao, TEN_SU_KIEN, type DaoDong, type TrangThaiKT, type TriSoKT } from "./kichTuMoHinh"

const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })
const XANH = "var(--kt-1d5fbf)", XAM = "var(--kt-94a3b8)", CAM = "var(--kt-ea580c)"

function moTa(d: DaoDong) {
  const m = soDao(d)
  if (!m.xong) return "Đang ghi…"
  if (m.bien < 0.3) return "Gần như không dao động."
  return `Lần đầu ±${so(m.bien)} MW · ${m.nhip} nhịp · tắt sau ${so(m.tat)} s.`
}

export function DaoDongP({ s, ts }: { s: TrangThaiKT; ts: TriSoKT }) {
  const d = s.dao, tr = s.daoTruoc
  const dai = d?.dai ?? 10
  const W = 350, H = 250, L = 36, R = 10, TP = 16, B = 30
  let bien = 2
  for (const x of [d, tr]) if (x) for (const [t, p] of x.mau) if (t <= dai) bien = Math.max(bien, Math.abs(p))
  const buoc = bien > 40 ? 20 : bien > 16 ? 10 : bien > 8 ? 4 : bien > 4 ? 2 : 1
  const tran = Math.ceil((bien * 1.1) / buoc) * buoc
  const x = (t: number) => L + (t / dai) * (W - L - R)
  const y = (dp: number) => TP + ((tran - dp) / (2 * tran)) * (H - TP - B)
  const duong = (k: DaoDong) => k.mau.filter(([t]) => t <= dai).map(([t, p], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(p).toFixed(1)}`).join(" ")
  const vach: number[] = []
  for (let v = -tran; v <= tran + 1e-9; v += buoc) vach.push(v)
  const giay = Array.from({ length: dai / (dai > 10 ? 2 : 1) + 1 }, (_, k) => k * (dai > 10 ? 2 : 1))
  return (
    <div className="space-y-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Dao động công suất P">
        {vach.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? XAM : "var(--kt-f1f5f9)"} />
            <text x={L - 4} y={y(v) + 4} textAnchor="end" className="fill-(--chu-nhat) text-[11px]">{v > 0 ? `+${v}` : v}</text>
          </g>
        ))}
        {giay.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={TP} y2={H - B} stroke="var(--kt-f1f5f9)" />
            <text x={x(t)} y={H - B + 14} textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">{t}</text>
          </g>
        ))}
        <text x={L} y={TP - 5} className="fill-(--chu-phu) text-[11px]">P lệch so với P tuabin (MW)</text>
        <text x={W - R} y={H - 4} textAnchor="end" className="fill-(--chu-phu) text-[11px]">thời gian (s)</text>
        {d?.loai === "buoc" && <line x1={x(10)} x2={x(10)} y1={TP} y2={H - B} stroke={XAM} strokeDasharray="3 3" />}
        {tr && <path d={duong(tr)} fill="none" stroke={CAM} strokeWidth="1.5" strokeDasharray="4 3" />}
        {d && <path d={duong(d)} fill="none" stroke={XANH} strokeWidth="1.6" />}
        {!d && <text x={W / 2} y={H / 2} textAnchor="middle" className="fill-(--chu-nhat) text-[12px]">Chưa có lần đo</text>}
      </svg>
      <div className="space-y-1 text-[12.5px] leading-snug">
        <p><span className="font-medium text-(--chu)">PSS lúc này: {pssTrangThai(s, ts)}</span></p>
        {d ? (
          <p className="flex gap-2">
            <span className="mt-1.5 h-0.5 w-4 shrink-0" style={{ background: XANH }} />
            <span>Lần này – {TEN_SU_KIEN[d.loai]}, P {so(d.p0, 0)} MW, PSS: {d.pss}. <span className="text-(--chu-phu)">{moTa(d)}</span></span>
          </p>
        ) : (
          <p className="t-ghichu">Đã hòa lưới, AUTO: chọn sự kiện Xung điện áp, Bước điện áp hoặc Sự cố lưới thoáng qua rồi bấm Bắt đầu.</p>
        )}
        {tr && (
          <p className="flex gap-2">
            <span className="mt-1.5 h-0 w-4 shrink-0 border-t-[1.5px] border-dashed" style={{ borderColor: CAM }} />
            <span className="text-(--chu-phu)">Lần trước – {TEN_SU_KIEN[tr.loai]}, P {so(tr.p0, 0)} MW, PSS: {tr.pss}. {moTa(tr)}</span>
          </p>
        )}
        {d?.loai === "buoc" && <p className="t-ghichu">Bước điện áp ghi 20 s: vạch đứt ở giây 10 là lúc điểm đặt về.</p>}
      </div>
    </div>
  )
}
