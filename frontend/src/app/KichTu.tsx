// GĐ30 – Mô phỏng hệ thống kích từ UNITROL 5000, đợt 1 (lên máy đến không tải).
// BẢN XEM THỬ BỐ CỤC: số liệu đứng yên ở trạng thái không tải (lấy trong kichTuMau.ts), các nút chưa chạy.
import { Pause, FastForward, RotateCcw, ChevronUp, ChevronDown, Info } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { DAC_TINH, NHAT_KY, TRANG_THAI as T, duongThoiGian } from "./kichTuMau"

const VIEN_KHUNG = "[--vien-the:var(--khung-vien)]"
const DAU_KHUNG = "border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-2.5"
const TEN_KHUNG = "t-the text-(--khung-chu)"
const DO = "#dc2626"
const XAM = "#94a3b8"
const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })

function Khung({ ten, phu, children, className }: { ten: string; phu?: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn(VIEN_KHUNG, "min-w-0 gap-0 overflow-hidden py-0", className)}>
      <div className={cn(DAU_KHUNG, "flex items-baseline gap-2")}>
        <span className={TEN_KHUNG}>{ten}</span>
        {phu && <span className="t-ghichu">{phu}</span>}
      </div>
      {children}
    </Card>
  )
}

/** đèn vuông như màn hình máy tính trung tâm: sáng = xanh lá */
function Den({ ten, sang, mau = "bg-green-600" }: { ten: string; sang?: boolean; mau?: string }) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className={cn("size-3 shrink-0 rounded-[2px] border", sang ? cn(mau, "border-transparent") : "border-slate-300 bg-slate-100")} />
      <span className={sang ? "text-(--chu)" : "text-(--chu-nhat)"}>{ten}</span>
    </div>
  )
}

/** đèn kèm ô lệnh vuông bên cạnh như màn hình H1 OVERVIEW: bấm ô lệnh để ra lệnh từ xa */
function DenLenh({ ten, sang, khoa }: { ten: string; sang?: boolean; khoa?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className={cn("size-3 shrink-0 rounded-[2px] border", sang ? "border-transparent bg-green-600" : "border-slate-300 bg-slate-100")} />
      <button disabled={khoa} title={khoa ? "Dùng ở đợt 2" : `Lệnh ${ten}`} className="size-4 shrink-0 rounded-[3px] border border-slate-400 bg-gradient-to-b from-white to-slate-200 shadow-sm hover:border-[#1D5FBF] disabled:opacity-40" />
      <span className={sang ? "text-(--chu)" : "text-(--chu-nhat)"}>{ten}</span>
    </div>
  )
}

function OSo({ ten, gt, dv }: { ten: string; gt: string; dv: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-(--khung-vien) bg-(--khung-nen) px-2.5 py-1 text-[13px]">
      <span className="text-(--chu-phu)">{ten}</span>
      <span className="font-mono tabular-nums">{gt} <span className="text-(--chu-nhat)">{dv}</span></span>
    </div>
  )
}

function KhoiCon({ ten, children }: { ten: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2 border-b border-(--khung-vien) px-4 py-3 last:border-b-0">
      <div className="t-muc text-(--khung-chu)">{ten}</div>
      {children}
    </div>
  )
}

function MayTinhTrungTam() {
  return (
    <Khung ten="Máy tính trung tâm" phu="H1 OVERVIEW">
      <KhoiCon ten="H1 CONTROL">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <DenLenh ten="Alarm reset" />
          <DenLenh ten="NO VOLT" sang={T.den.noVolt} />
          <Den ten="Start ready" sang={T.den.startReady} />
          <DenLenh ten="NO LOAD" sang={T.den.noLoad} />
          <DenLenh ten="Standstill" sang={T.den.standstill} />
          <DenLenh ten="GEN" sang={T.den.gen} khoa />
        </div>
        <p className="t-ghichu">Bấm ô vuông cạnh đèn để ra lệnh: NO VOLT – lên tốc độ, chưa kích từ; NO LOAD – lên không tải có kích từ; Standstill – dừng máy.</p>
      </KhoiCon>
      <KhoiCon ten="GOVERNOR">
        <OSo ten="Unit speed" gt={so(T.tocDo)} dv="%" />
        <OSo ten="Guide vane open degree" gt={so(T.canhHuong)} dv="%" />
      </KhoiCon>
      <KhoiCon ten="EXCITATION">
        <OSo ten="Reactive power Q" gt={so(T.q, 2)} dv="MVAr" />
        <div className="flex items-center gap-2">
          <div className="flex-1"><OSo ten="Q settings" gt="—" dv="MVAr" /></div>
          <div className="flex flex-col">
            <button className="grid h-4 w-7 place-items-center rounded-t border border-slate-300 bg-white hover:bg-slate-50" aria-label="Tăng"><ChevronUp className="size-3.5" /></button>
            <button className="grid h-4 w-7 place-items-center rounded-b border border-t-0 border-slate-300 bg-white hover:bg-slate-50" aria-label="Giảm"><ChevronDown className="size-3.5" /></button>
          </div>
        </div>
        <p className="t-ghichu">Chưa hòa lưới: ▲▼ tăng/giảm điểm đặt điện áp. Ô Q settings dùng khi đã hòa lưới (đợt 2).</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 pt-1">
          <DenLenh ten="PSS on/off" sang={T.den.pss} khoa />
          <Den ten="Local mode" sang={T.den.local} />
          <DenLenh ten="AVR auto" sang={T.den.auto} />
          <Den ten="A-M Trf ready" sang={T.den.amTrf} />
          <Den ten="AVR manual" sang={T.den.manual} />
          <Den ten="Max setpoint" sang={T.den.maxSp} />
          <DenLenh ten="COS-PHI ctrl on" sang={T.den.cosPhi} khoa />
          <Den ten="Min setpoint" sang={T.den.minSp} />
          <DenLenh ten="MVar control on" sang={T.den.mvar} khoa />
          <Den ten="Channel1 on" sang={T.den.ch1} />
          <span />
          <Den ten="Channel2 on" sang={T.den.ch2} />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <OSo ten="Ur" gt={so(T.ue, 0)} dv="V" />
          <OSo ten="Ir" gt={so(T.ie, 0)} dv="A" />
        </div>
      </KhoiCon>
    </Khung>
  )
}

/** sơ đồ mạch kích từ: đầu cực → TE1 → 2 cầu chỉnh lưu → FCB → rotor; nhánh mồi từ Q13; crowbar F02 */
function SoDoMach() {
  const tuNuoi = !T.dangMoiTu && T.excOn
  const cTN = tuNuoi ? DO : XAM // màu nhánh tự nuôi
  const cMT = T.dangMoiTu ? DO : XAM // màu nhánh mồi từ
  const cRotor = T.excOn ? DO : XAM
  return (
    <svg viewBox="0 0 520 300" className="w-full" role="img" aria-label="Sơ đồ mạch kích từ">
      <defs>
        <marker id="mt" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={DO} /></marker>
      </defs>
      {/* thanh cái đầu cực */}
      <line x1="40" y1="24" x2="200" y2="24" stroke={DO} strokeWidth="4" />
      <text x="40" y="16" className="fill-(--chu-phu) text-[12px]">Đầu cực máy phát 15,75 kV</text>
      {/* xuống TE1 */}
      <line x1="120" y1="24" x2="120" y2="52" stroke={cTN} strokeWidth="2" />
      <circle cx="120" cy="64" r="12" fill="none" stroke={cTN} strokeWidth="2" />
      <circle cx="120" cy="80" r="12" fill="none" stroke={cTN} strokeWidth="2" />
      <text x="140" y="70" className="fill-(--chu) text-[13px] font-semibold">TE1</text>
      <text x="140" y="85" className="fill-(--chu-nhat) text-[11px]">15,75 / 0,7 kV · 1700 kVA</text>
      <line x1="120" y1="92" x2="120" y2="112" stroke={cTN} strokeWidth="2" />
      <line x1="70" y1="112" x2="170" y2="112" stroke={cTN} strokeWidth="2" />
      {/* 2 cầu chỉnh lưu */}
      {[{ x: 70, ten: "Kênh 1", on: T.den.ch1 }, { x: 170, ten: "Kênh 2", on: T.den.ch2 }].map((k) => (
        <g key={k.ten}>
          <line x1={k.x} y1="112" x2={k.x} y2="124" stroke={cTN} strokeWidth="2" />
          <rect x={k.x - 26} y="124" width="52" height="36" rx="4" fill="#fff" stroke={k.on && tuNuoi ? DO : XAM} strokeWidth="2" />
          <path d={`M${k.x - 8},134 L${k.x + 8},134 L${k.x},148 z M${k.x - 8},148 L${k.x + 8},148`} fill="none" stroke={k.on && tuNuoi ? DO : XAM} strokeWidth="1.6" />
          <text x={k.x + 30} y="146" className="fill-(--chu-phu) text-[11px]">{k.ten}</text>
          <line x1={k.x} y1="160" x2={k.x} y2="190" stroke={k.on && tuNuoi ? DO : XAM} strokeWidth="2" />
        </g>
      ))}
      <line x1="70" y1="190" x2="250" y2="190" stroke={cTN} strokeWidth="2" markerEnd={tuNuoi ? "url(#mt)" : undefined} />
      {/* FCB */}
      <rect x="250" y="180" width="20" height="20" fill={T.fcb ? DO : "#fff"} stroke={T.fcb ? DO : "#16a34a"} strokeWidth="2" />
      <text x="260" y="174" textAnchor="middle" className="fill-(--chu) text-[13px] font-semibold">FCB</text>
      <text x="260" y="214" textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">Q02</text>
      <text x="260" y="228" textAnchor="middle" className="fill-[#1D5FBF] text-[10px]">bấm để đóng/cắt từ xa</text>
      <line x1="270" y1="190" x2="400" y2="190" stroke={cRotor} strokeWidth="2" />
      {/* crowbar F02 */}
      <line x1="340" y1="190" x2="340" y2="222" stroke={XAM} strokeWidth="1.6" />
      <rect x="330" y="222" width="20" height="22" fill="#fff" stroke={XAM} strokeWidth="1.6" />
      <text x="356" y="238" className="fill-(--chu-nhat) text-[11px]">F02</text>
      <line x1="340" y1="244" x2="340" y2="270" stroke={XAM} strokeWidth="1.6" />
      {/* rotor */}
      <line x1="400" y1="190" x2="440" y2="190" stroke={cRotor} strokeWidth="2" />
      <path d="M440,190 c8,-14 16,-14 24,0 c8,-14 16,-14 24,0 c8,-14 16,-14 24,0" fill="none" stroke={cRotor} strokeWidth="2.4" transform="translate(-30,0)" />
      <line x1="482" y1="190" x2="500" y2="190" stroke={cRotor} strokeWidth="2" />
      <line x1="500" y1="190" x2="500" y2="270" stroke={cRotor} strokeWidth="2" />
      <line x1="340" y1="270" x2="500" y2="270" stroke={cRotor} strokeWidth="2" />
      <text x="452" y="166" textAnchor="middle" className="fill-(--chu) text-[13px] font-semibold">Rotor</text>
      {/* nhánh mồi từ */}
      <line x1="420" y1="60" x2="420" y2="190" stroke={cMT} strokeWidth="2" strokeDasharray={T.dangMoiTu ? undefined : "5 4"} />
      <rect x="400" y="36" width="40" height="24" rx="3" fill="#fff" stroke={cMT} strokeWidth="2" />
      <text x="420" y="52" textAnchor="middle" className="fill-(--chu) text-[11px]">DC</text>
      <text x="446" y="52" className="fill-(--chu-nhat) text-[11px]">Ắc quy</text>
      <rect x="410" y="96" width="20" height="20" fill={T.q13 ? DO : "#fff"} stroke={T.q13 ? DO : "#16a34a"} strokeWidth="2" />
      <text x="438" y="111" className="fill-(--chu) text-[13px] font-semibold">Q13</text>
      <text x="438" y="126" className="fill-(--chu-nhat) text-[11px]">mồi từ</text>
      {/* nhãn trạng thái */}
      <rect x="40" y="226" width="220" height="44" rx="6" fill="var(--khung-nen)" stroke="var(--khung-vien)" />
      <text x="52" y="244" className="fill-(--chu-phu) text-[12px]">Đang:</text>
      <text x="52" y="262" className="fill-(--chu) text-[13px] font-semibold">{T.dangMoiTu ? "Mồi từ (nguồn ắc quy)" : tuNuoi ? "Tự nuôi từ TE1 qua kênh 1" : "Kích từ tắt"}</text>
    </svg>
  )
}

/** đồ thị đặc tính không tải: điện áp % theo dòng kích từ A; vùng 0–30 % là vùng mồi từ */
function DoThiDacTinh() {
  const W = 520, H = 250, L = 44, R = 12, TP = 14, B = 34
  const x = (a: number) => L + (a / 1400) * (W - L - R)
  const y = (u: number) => TP + (1 - u / 130) * (H - TP - B)
  const d = DAC_TINH.map((p, i) => `${i ? "L" : "M"}${x(p.a).toFixed(1)},${y(p.u).toFixed(1)}`).join(" ")
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Đặc tính không tải">
      <rect x={L} y={y(30)} width={W - L - R} height={y(0) - y(30)} fill="#EFF6FF" />
      <text x={W - R - 6} y={y(30) + 14} textAnchor="end" className="fill-[#1D5FBF] text-[11px]">vùng mồi từ (dưới 30 %)</text>
      {[0, 20, 40, 60, 80, 100, 120].map((u) => (
        <g key={u}>
          <line x1={L} x2={W - R} y1={y(u)} y2={y(u)} stroke="#E2E8F0" />
          <text x={L - 6} y={y(u) + 4} textAnchor="end" className="fill-(--chu-nhat) text-[11px]">{u}</text>
        </g>
      ))}
      {[0, 200, 400, 600, 800, 1000, 1200, 1400].map((a) => (
        <g key={a}>
          <line y1={TP} y2={H - B} x1={x(a)} x2={x(a)} stroke="#F1F5F9" />
          <text x={x(a)} y={H - B + 14} textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">{a}</text>
        </g>
      ))}
      <text x={L} y={TP - 3} className="fill-(--chu-phu) text-[11px]">Điện áp đầu cực (%)</text>
      <text x={W - R} y={H - 4} textAnchor="end" className="fill-(--chu-phu) text-[11px]">Dòng kích từ (A)</text>
      <path d={d} fill="none" stroke="#1D5FBF" strokeWidth="2" />
      {DAC_TINH.filter((p) => p.a > 0).map((p) => <circle key={p.a} cx={x(p.a)} cy={y(p.u)} r="2.5" fill="#1D5FBF" />)}
      <line x1={x(T.ie)} x2={x(T.ie)} y1={y(T.u)} y2={y(0)} stroke={DO} strokeDasharray="3 3" />
      <line x1={L} x2={x(T.ie)} y1={y(T.u)} y2={y(T.u)} stroke={DO} strokeDasharray="3 3" />
      <circle cx={x(T.ie)} cy={y(T.u)} r="6" fill={DO} stroke="#fff" strokeWidth="2" />
      <text x={x(T.ie) + 10} y={y(T.u) + 16} className="fill-(--chu) text-[12px] font-semibold">{so(T.u)} % · {so(T.ie, 0)} A</text>
    </svg>
  )
}

const DONG_LCP = [
  ["01 Generator voltage", `${so(T.u * 0.1575, 2)} kV`, T.u],
  ["02 Generator current", `${so(T.ig, 0)} A`, 0],
  ["03 Field current", `${so(T.ie, 0)} A`, (T.ie / 1430) * 100],
  ["04 Field voltage", `${so(T.ue, 0)} V`, (T.ue / 344) * 100],
  ["05 Active power", `${so(T.p, 1)} MW`, 0],
  ["06 Reactive power", `${so(T.q, 1)} MVAr`, 0],
  ["07 Frequency", `${so(T.f, 2)} Hz`, 0],
  ["08 AVR setpoint", `${so(T.diemDat, 1)} %`, T.diemDat],
] as const

/** bảng LCP trên mặt tủ, theo ảnh tủ ĐN4 */
function BangLCP() {
  const phimMH = ["Reset", "⚠", "123", "▬", "↓#", "↑", "↓", "⇈", "⇊", "In"]
  const phim: [string, boolean][] = [
    ["EXC.CH.\nSELECT", T.den.ch1], ["EXC.\nON", T.excOn], ["CHANNEL\nON", T.den.ch1], ["AUTO", T.den.auto], ["Cos.Cont.\nON", false], ["RAISE", false], ["LOCAL\nCONTR.", T.den.local], ["LAMP\nTEST", false],
    ["EXC.CH.\nOFF", false], ["EXC.\nOFF", !T.excOn], ["OTH.CH.\nON", T.den.ch2], ["MANUAL", T.den.manual], ["Cos.Cont.\nOFF", true], ["LOWER", false], ["REMOTE\nCONTR.", !T.den.local], ["RELEASE", false],
  ]
  return (
    <div className="rounded-xl bg-[#2f3437] p-3">
      <div className="rounded-md bg-[#9ccf6a] px-2.5 py-2 font-mono text-[12px] leading-[17px] text-[#1f3b14] shadow-inner">
        {DONG_LCP.map(([ten, gt, pt]) => (
          <div key={ten}>
            <div className="flex justify-between gap-2"><span className="truncate">{ten}</span><span className="tabular-nums">+ {gt}</span></div>
            <div className="mb-0.5 h-1 rounded-sm bg-[#7fb34f]"><div className="h-1 rounded-sm bg-[#1f3b14]" style={{ width: `${Math.min(100, pt)}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="mt-2.5 grid grid-cols-10 gap-1">
        {phimMH.map((t) => (
          <button key={t} className={cn("relative h-7 rounded border border-[#b9bdb4] bg-[#e7e9e2] text-[11px] font-semibold text-[#2f3437] hover:bg-white", t === "⚠" && "text-red-700")}>
            {t}
            {(t === "123" || t === "⚠") && <span className={cn("absolute right-0.5 top-0.5 size-1.5 rounded-full", t === "123" ? "bg-amber-400" : "bg-slate-400")} />}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-8 gap-1.5">
        {phim.map(([t, sang]) => (
          <button key={t} className="relative h-12 whitespace-pre-line rounded border border-[#b9bdb4] bg-[#e7e9e2] px-0 pt-2 text-[8.5px] font-semibold leading-[10px] tracking-tight text-[#2f3437] hover:bg-white">
            {t}
            <span className={cn("absolute right-1 top-0.5 size-1.5 rounded-full", sang ? "bg-amber-400 shadow-[0_0_4px_#fbbf24]" : "bg-slate-400")} />
          </button>
        ))}
      </div>
    </div>
  )
}

function TaiTu() {
  return (
    <Khung ten="Tại tủ kích từ" phu="Bảng LCP">
      <div className="space-y-3 p-3">
        <BangLCP />
        <div className="flex items-center justify-between gap-3 rounded-lg border border-(--khung-vien) bg-(--khung-nen) px-3 py-2">
          <div>
            <div className="t-muc">Công tắc FCB tại tủ</div>
            <div className="t-ghichu">Chỉ dùng được khi tủ ở LOCAL</div>
          </div>
          <div className="flex overflow-hidden rounded-md border border-slate-300 text-[13px]">
            <button className={cn("px-3 py-1.5", T.fcb ? "bg-red-600 text-white" : "bg-white")}>ĐÓNG</button>
            <button className={cn("px-3 py-1.5", !T.fcb ? "bg-green-600 text-white" : "bg-white")}>CẮT</button>
          </div>
        </div>
      </div>
    </Khung>
  )
}

/** đồ thị theo thời gian: trên tốc độ % và điện áp %, dưới dòng kích từ A và áp kích từ V */
function DoThiThoiGian() {
  const W = 640, H = 150, L = 40, R = 40, TP = 10, B = 22, TMAX = 45
  const x = (t: number) => L + (t / TMAX) * (W - L - R)
  const ds = duongThoiGian(T.t)
  const duong = (k: "toc" | "u" | "ie" | "ue", max: number, y0: number, h: number) =>
    ds.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${(y0 + (1 - p[k] / max) * h).toFixed(1)}`).join(" ")
  const truc = (y0: number, h: number, nhan: number[], max: number, ben: "trai" | "phai", mau: string) =>
    nhan.map((v) => (
      <text key={ben + v} x={ben === "trai" ? L - 5 : W - R + 5} y={y0 + (1 - v / max) * h + 4} textAnchor={ben === "trai" ? "end" : "start"} className="text-[10px]" fill={mau}>{v}</text>
    ))
  const h = H - TP - B
  return (
    <div className="@container space-y-1 p-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {[["Tốc độ (%)", "#64748b"], ["Điện áp đầu cực (%)", "#1D5FBF"], ["Dòng kích từ (A)", DO], ["Áp kích từ (V)", "#d97706"]].map(([t, m]) => (
          <span key={t} className="flex items-center gap-1.5"><span className="h-0.5 w-4" style={{ background: m }} />{t}</span>
        ))}
      </div>
      <div className="grid gap-x-6 @min-[900px]:grid-cols-2">
      {[0, 1].map((k) => (
        <svg key={k} viewBox={`0 0 ${W} ${H}`} className="w-full">
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={L} x2={W - R} y1={TP + f * h} y2={TP + f * h} stroke="#E2E8F0" />)}
          {[0, 10, 20, 30, 40].map((t) => <text key={t} x={x(t)} y={H - 6} textAnchor="middle" className="fill-(--chu-nhat) text-[10px]">{t} s</text>)}
          {k === 0 ? (
            <>
              {truc(TP, h, [0, 60, 120], 120, "trai", "#64748b")}
              <path d={duong("toc", 120, TP, h)} fill="none" stroke="#64748b" strokeWidth="1.6" />
              <path d={duong("u", 120, TP, h)} fill="none" stroke="#1D5FBF" strokeWidth="2" />
              <line x1={x(28.7)} x2={x(28.7)} y1={TP} y2={TP + h} stroke="#94a3b8" strokeDasharray="3 3" />
              <text x={x(28.7) + 4} y={TP + 12} className="fill-(--chu-nhat) text-[10px]">95 % · EXC ON</text>
            </>
          ) : (
            <>
              {truc(TP, h, [0, 500, 1000], 1000, "trai", DO)}
              {truc(TP, h, [0, 250, 500], 500, "phai", "#d97706")}
              <path d={duong("ie", 1000, TP, h)} fill="none" stroke={DO} strokeWidth="2" />
              <path d={duong("ue", 500, TP, h)} fill="none" stroke="#d97706" strokeWidth="1.6" />
            </>
          )}
          <line x1={x(T.t)} x2={x(T.t)} y1={TP} y2={TP + h} stroke="#0F172A" strokeWidth="1" />
        </svg>
      ))}
      </div>
    </div>
  )
}

function NhatKy() {
  return (
    <div className="max-h-[340px] space-y-1 overflow-auto px-4 py-2.5 text-[13px] @min-[1080px]:max-h-none">
      {NHAT_KY.map((d, i) => (
        <div key={i} className="flex gap-2">
          <span className="w-11 shrink-0 font-mono tabular-nums text-(--chu-nhat)">{d.gio}</span>
          <span className={cn("h-5 shrink-0 rounded-full px-2 text-[11px] leading-5", d.noi === "Tủ" ? "bg-amber-100 text-amber-900" : d.noi === "Trung tâm" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700")}>{d.noi}</span>
          <span className={cn(d.loi && "text-red-700")}>{d.nd}</span>
        </div>
      ))}
    </div>
  )
}

export function KichTu() {
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
        <Info className="mt-0.5 size-4 shrink-0" />
        Bản xem thử bố cục: số liệu đứng yên ở thời điểm 41 s sau khi ra lệnh NO LOAD (đã lên không tải). Các nút chưa chạy.
      </div>
      {/* thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect defaultValue="bt" className="w-52">
          <NativeSelectOption value="bt">Tình huống: Bình thường</NativeSelectOption>
          <NativeSelectOption value="mt">Tình huống: Mồi từ thất bại</NativeSelectOption>
        </NativeSelect>
        <Button variant="outline"><Pause /> Tạm dừng</Button>
        <Button variant="outline"><FastForward /> Chạy nhanh ×5</Button>
        <Button variant="outline"><RotateCcw /> Làm lại</Button>
        <span className="ml-auto rounded-md border border-(--khung-vien) bg-white px-3 py-1.5 font-mono text-[15px] tabular-nums">00:{String(T.t).padStart(2, "0")}</span>
      </div>
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @min-[1080px]:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.5fr)_minmax(330px,1fr)]">
          <MayTinhTrungTam />
          <Khung ten="Mạch kích từ" phu="TE1 → chỉnh lưu → FCB → rotor">
            <div className="p-3"><SoDoMach /></div>
            <div className="border-t border-(--khung-vien) px-3 pt-2.5 pb-1">
              <div className="t-muc text-(--khung-chu)">Đặc tính không tải H1 (thí nghiệm 3/2012)</div>
            </div>
            <div className="px-3 pb-3"><DoThiDacTinh /></div>
          </Khung>
          <div className="flex min-w-0 flex-col gap-3">
            <TaiTu />
            <Khung ten="Nhật ký sự kiện" className="min-h-0 flex-1"><NhatKy /></Khung>
          </div>
        </div>
      </div>
      <Khung ten="Diễn biến theo thời gian"><DoThiThoiGian /></Khung>
    </div>
  )
}
