// GĐ30–31 – Mô phỏng hệ thống kích từ UNITROL 5000, Đồng Nai 4: đợt 1 lên máy đến không tải, đợt 2 hòa lưới và điều khiển Q.
// Chỉ để xem và thao tác trực quan; mọi tính toán ở kichTuMoHinh.ts, trị số lấy từ Biên soạn → Kích từ.
import { useCallback, useEffect, useRef, useState } from "react"
import { Pause, Play, FastForward, RotateCcw, ChevronUp, ChevronDown, AlertTriangle, Maximize2, Minimize2, Volume2, VolumeX } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { cn } from "@/lib/utils"
import { api } from "./api"
import {
  MAC_DINH_KT, TEN_LOI, apHL, chay, den, dongCau, dinhGio, giaTriLCP, gocLech, khoiTao, nguonMoi, apDu, thaoTac, ugPu,
  type ThaoTac, type TinhHuong, type TrangThaiKT, type TriSoKT,
} from "./kichTuMoHinh"
import { BieuDoPQ, DongBoKe, OGo, PSettings } from "./KichTuLuoi"
import { XuLySuCo } from "./KichTuSuCo"
import { BoGioiHan, SuKien } from "./KichTuGioiHan"
import { DaoDongP } from "./KichTuPss"
import { TruotCuc } from "./KichTuTruot"
import { AmThanh, VONG_DM, docCaiAm, luuCaiAm, type CaiAm } from "./KichTuAmThanh"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { KhungMoPhong, NutSangToi, useCheDoMP } from "./mpGiaoDien"

const VIEN_KHUNG = "[--vien-the:var(--khung-vien)]"
const DAU_KHUNG = "border-b border-(--khung-vien) bg-(--khung-dau) px-4 py-2.5"
const TEN_KHUNG = "t-the text-(--khung-chu)"
const DO = "var(--kt-dc2626)"
// màu đồ thị Diễn biến: đỏ sẫm cho dòng kích từ (đỏ tươi để cho "có điện" và cảnh báo), nâu ô liu cho áp kích từ (cam để cho sự kiện / giới hạn)
const M_IE = "var(--kt-991b1b)", M_UE = "var(--kt-0891b2)", M_P = "var(--kt-15803d)"
const M_UL = "var(--kt-172554)", M_C1 = "var(--kt-4f46e5)", M_C2 = "var(--kt-be185d)" // dòng cầu 1, cầu 2 (F184)
const XAM = "var(--kt-94a3b8)"
const so = (v: number, le = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: le, maximumFractionDigits: le })
type Den = ReturnType<typeof den>
type Lam = (t: ThaoTac) => void

function Khung({ ten, phu, children, className, phongTo }: { ten: string; phu?: string; children: React.ReactNode; className?: string; phongTo?: React.ReactNode }) {
  // phongTo: có thì hiện nút toàn màn hình; nội dung là dải điều khiển hiện khi đang phóng to
  const goc = useRef<HTMLDivElement>(null)
  const noi = useRef<HTMLDivElement>(null)
  const [toan, setToan] = useState(false)
  const [w0, setW0] = useState(0)
  const [k, setK] = useState(1)
  const [h0, setH0] = useState(0)
  useEffect(() => {
    const doi = () => setToan(document.fullscreenElement === goc.current && goc.current != null)
    document.addEventListener("fullscreenchange", doi)
    return () => document.removeEventListener("fullscreenchange", doi)
  }, [])
  // phóng to: giữ nguyên bố cục (bề rộng cũ), rồi phóng đều cả hình lẫn chữ cho vừa màn hình
  useEffect(() => {
    if (!toan || !noi.current) return
    const el = noi.current
    const tinh = () => {
      const dau = goc.current?.firstElementChild as HTMLElement | null
      const rongMH = window.innerWidth - 32, caoMH = window.innerHeight - (dau?.offsetHeight ?? 50) - 40
      setH0(el.offsetHeight)
      setK(Math.max(1, Math.min(rongMH / el.offsetWidth, caoMH / el.offsetHeight)))
    }
    tinh()
    const ro = new ResizeObserver(tinh); ro.observe(el)
    window.addEventListener("resize", tinh)
    return () => { ro.disconnect(); window.removeEventListener("resize", tinh) }
  }, [toan, w0])
  const bam = () => {
    if (document.fullscreenElement) { document.exitFullscreen(); return }
    setW0(noi.current?.offsetWidth ?? 0)
    goc.current?.requestFullscreen().catch(() => {})
  }
  return (
    <Card ref={goc} className={cn(VIEN_KHUNG, "min-w-0 gap-0 overflow-hidden py-0", toan && "group/toan relative overflow-auto rounded-none", className)}>
      <div className={cn(DAU_KHUNG, "flex items-baseline gap-2")}>
        <span className={TEN_KHUNG}>{ten}</span>
        {phu && <span className="t-ghichu">{phu}</span>}
        {phongTo && (
          <button type="button" onClick={bam} title={toan ? "Thoát toàn màn hình (Esc)" : "Toàn màn hình"} aria-label={toan ? "Thoát toàn màn hình" : "Toàn màn hình"}
            className="ml-auto self-center rounded-md p-1 text-(--chu-phu) hover:bg-slate-100 hover:text-(--chu)">
            {toan ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        )}
      </div>
      {toan ? (
        <div className="flex flex-1 justify-center p-3">
          <div style={{ width: w0 * k, height: h0 * k }}>
            <div ref={noi} className="flex flex-col" style={{ width: w0, transform: `scale(${k})`, transformOrigin: "top left" }}>{children}</div>
          </div>
        </div>
      ) : (
        <div ref={noi} className="flex min-w-0 flex-1 flex-col">{children}</div>
      )}
      {toan && phongTo && (
        <div className="fixed right-3 bottom-3 z-50 opacity-0 transition-opacity group-hover/toan:opacity-100 focus-within:opacity-100">{phongTo}</div>
      )}
    </Card>
  )
}

/** đèn vuông như màn hình máy tính trung tâm: sáng = xanh lá */
function DenVuong({ ten, sang }: { ten: string; sang?: boolean }) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className={cn("size-3 shrink-0 rounded-[2px] border", sang ? "border-transparent bg-green-600" : "border-slate-300 bg-slate-100")} />
      <span className={cn("whitespace-nowrap", sang ? "text-(--chu)" : "text-(--chu-nhat)")}>{ten}</span>
    </div>
  )
}

/** đèn kèm ô lệnh vuông bên cạnh như màn hình H1 OVERVIEW: bấm ô lệnh để ra lệnh từ xa */
function DenLenh({ ten, sang, nhap, onClick, khoa }: { ten: string; sang?: boolean; nhap?: boolean; onClick: () => void; khoa?: string }) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className={cn("size-3 shrink-0 rounded-[2px] border", sang || nhap ? "border-transparent bg-green-600" : "border-slate-300 bg-slate-100", nhap && !sang && "den-nhap")} />
      <button onClick={onClick} title={khoa ?? `Lệnh ${ten}`} aria-label={`Lệnh ${ten}`}
        className={cn("size-4 shrink-0 rounded-[3px] border border-slate-400 bg-gradient-to-b from-white to-slate-200 shadow-sm hover:border-(--kt-1d5fbf) active:from-slate-200 active:to-white", khoa && "opacity-40")} />
      <span className={cn("whitespace-nowrap", sang ? "text-(--chu)" : "text-(--chu-nhat)")}>{ten}</span>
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

function MayTinhTrungTam({ s, d, lam, ts }: { s: TrangThaiKT; d: Den; lam: Lam; ts: TriSoKT }) {
  const dU = s.mc901 ? 0 : s.u - ugPu(s, ts) * 100, dF = s.mc901 ? 0 : (50 * s.toc) / 100 - 50, a = gocLech(s.goc)
  return (
    <Khung ten="Máy tính trung tâm" phu="H1 OVERVIEW" className="flex-1">
      <KhoiCon ten="H1 CONTROL">
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <DenLenh ten="Alarm reset" sang={s.loi != null || s.baoDong != null} onClick={() => lam({ loai: "alarmReset" })} />
          <DenLenh ten="NO VOLT" sang={d.noVolt} nhap={d.nhapNoVolt} onClick={() => lam({ loai: "noVolt" })} />
          <DenVuong ten="Start ready" sang={d.startReady} />
          <DenLenh ten="NO LOAD" sang={d.noLoad} nhap={d.nhapNoLoad} onClick={() => lam({ loai: "noLoad" })} />
          <DenLenh ten="Standstill" sang={d.standstill} nhap={d.nhapStandstill} onClick={() => lam({ loai: "standstill" })} />
          <DenLenh ten="GEN" sang={d.gen} nhap={d.nhapGen} onClick={() => lam({ loai: "gen" })} />
        </div>
      </KhoiCon>
      {(s.hoa || s.mc901) && (
        <KhoiCon ten="SYNCHRONIZING · đồng bộ kế">
          <DongBoKe ts={ts} goc={s.goc} dU={dU} dF={dF} du={s.mc901 || (Math.abs(dU) <= ts.hoaDu && Math.abs(dF) <= ts.hoaDf && Math.abs(a) <= ts.hoaGoc)} />
        </KhoiCon>
      )}
      <KhoiCon ten="GOVERNOR">
        <OSo ten="Unit speed" gt={`${so(s.toc)} % · ${so(s.toc * VONG_DM / 100, 0)}`} dv="v/ph" />
        <OSo ten="Guide vane open degree" gt={so(s.canh)} dv="%" />
        <PSettings pDat={s.pDat} p={s.pe} doi={(x) => lam({ loai: "pDat", huong: x > 0 ? 1 : -1 })} mo={s.mc901 && !s.tach} nhan={(mw) => lam({ loai: "pDatSo", mw })} />
      </KhoiCon>
      <KhoiCon ten="EXCITATION">
        <OSo ten="Reactive power Q" gt={so(s.q, 1)} dv="MVAr" />
        <div className="flex items-center gap-2">
          <div className="flex-1"><OGo ten="Q settings" gt={s.mvar ? s.qDat : null} dv="MVAr" mo={s.mvar} nhan={(v) => lam({ loai: "qDatSo", mvar: v })} goiY={s.mvar ? `Gõ Q đặt (${so(ts.qMin, 0)} đến ${so(ts.qMax, 0)} MVAr) rồi Enter` : "Bật MVar control on để đặt Q"} /></div>
          <div className="flex flex-col">
            <button onClick={() => lam({ loai: "tangGiam", huong: 1, noi: "Trung tâm" })} className="grid h-4 w-7 place-items-center rounded-t border border-slate-300 bg-card hover:bg-slate-50 active:bg-slate-200" aria-label="Tăng điểm đặt"><ChevronUp className="size-3.5" /></button>
            <button onClick={() => lam({ loai: "tangGiam", huong: -1, noi: "Trung tâm" })} className="grid h-4 w-7 place-items-center rounded-b border border-t-0 border-slate-300 bg-card hover:bg-slate-50 active:bg-slate-200" aria-label="Giảm điểm đặt"><ChevronDown className="size-3.5" /></button>
          </div>
        </div>
        <div className="grid grid-cols-[auto_auto] justify-between gap-x-2 gap-y-1.5 pt-1">
          <DenLenh ten="PSS on/off" sang={d.pss} onClick={() => lam({ loai: "pss" })} />
          <DenVuong ten="Local mode" sang={d.local} />
          <DenLenh ten="AVR auto" sang={d.auto} onClick={() => lam({ loai: "avrAuto" })} />
          <DenVuong ten="A-M Trf ready" sang={d.amTrf} />
          <DenVuong ten="AVR manual" sang={d.manual} />
          <DenVuong ten="Max setpoint" sang={d.maxSp} />
          <DenLenh ten="COS-PHI ctrl on" onClick={() => lam({ loai: "khoa", ten: "COS-PHI ctrl on" })} khoa="Không dùng ở Đồng Nai 4" />
          <DenVuong ten="Min setpoint" sang={d.minSp} />
          <DenLenh ten="MVar control on" sang={d.mvar} onClick={() => lam({ loai: "mvar" })} />
          <DenVuong ten="Channel1 on" sang={d.ch1} />
          <span />
          <DenVuong ten="Channel2 on" sang={d.ch2} />
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <OSo ten="Ur" gt={so(s.ue, 0)} dv="V" />
          <OSo ten="Ir" gt={so(s.ie, 0)} dv="A" />
        </div>
      </KhoiCon>
      <KhoiCon ten="GENERATOR">
        <div className="grid grid-cols-2 gap-2">
          <OSo ten="U" gt={so((ts.uDm * s.u) / 100, 2)} dv="kV" />
          <OSo ten="I" gt={so(s.mc901 ? s.iMF : 0, 0)} dv="A" />
          <OSo ten="f" gt={so((50 * s.toc) / 100, 2)} dv="Hz" />
          <OSo ten="cos φ" gt={s.mc901 && Math.hypot(s.pe, s.q) > 1 ? so(s.pe / Math.hypot(s.pe, s.q), 2) : "–"} dv="" />
        </div>
      </KhoiCon>
    </Khung>
  )
}

function trangThaiMach(s: TrangThaiKT) {
  if (s.f02A > 0 || s.f02B > 0) return `F02 dẫn ${s.f02A > 0 && s.f02B > 0 ? "hai chiều" : s.f02A > 0 ? "chiều + (thyristor trái)" : "chiều − (thyristor phải)"} – quá áp rotor`
  if (s.xaF02) return "Xả dòng kích từ qua F02 / R02"
  if (s.dapTu) return "Dập từ: áp âm, dòng giảm dần (cùng chiều)"
  if (s.dangMoiTu) { const ng = nguonMoi(s)
    return ng === "dc" ? "Mồi từ một chiều: Q13 → V03" : ng === "ac" ? "Mồi từ xoay chiều: Q03 → T03 → V01"
      : s.cMoi ? "Đóng mồi từ nhưng mất nguồn" : "Fire all: tự kích bằng từ dư" }
  if (s.excOn) return s.cauHong === 1 ? "Tự nuôi: đầu cực → TE1 → +EG.1 · chạy 1 cầu" : "Tự nuôi: đầu cực → TE1 → +EG.1"
  return "Kích từ tắt"
}

/** sơ đồ mạch kích từ theo bản vẽ ĐN4: rẽ trước 901 → TE1 → +EG.1 → Q02 → cuộn kích từ; tủ mồi từ A03 (Q03/T03, Q13/V03, V01, R01/R03); bộ phóng điện F02 (T1), R02 */
/** Máy cắt như trang Rơ le bảo vệ: đỏ vạch theo dây = đóng, xanh lá vạch chéo = mở; ngang = đặt trên dây nằm ngang */
function MayCat({ x, y, mo, ngang, onClick }: { x: number; y: number; mo: boolean; ngang?: boolean; onClick?: () => void }) {
  const mau = mo ? "var(--kt-16a34a)" : DO
  const w = ngang ? 26 : 22, h = ngang ? 22 : 26
  return (
    <g onClick={onClick} className={onClick ? "cursor-pointer" : undefined}>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={2} fill={mo ? "var(--kt-ecfdf5)" : "var(--kt-fef2f2)"} stroke={mau} strokeWidth={2} />
      {mo ? <line x1={x - 6} y1={y + 8} x2={x + 7} y2={y - 9} stroke={mau} strokeWidth={2.4} />
        : ngang ? <line x1={x - 9} y1={y} x2={x + 9} y2={y} stroke={mau} strokeWidth={2.4} />
        : <line x1={x} y1={y - 9} x2={x} y2={y + 9} stroke={mau} strokeWidth={2.4} />}
    </g>
  )
}

/** mũi tên nhỏ chạy dọc đường dòng điện; nhanh chậm theo độ lớn dòng */
function MuiTenDong({ d, dai, ie }: { d: string; dai: number; ie: number }) {
  if (ie < 5) return null
  const v = Math.round((15 + 55 * Math.min(1, ie / 1430)) / 10) * 10 // px/s, làm tròn để không giật
  const n = Math.max(3, Math.round(dai / 48))
  const dur = dai / v
  return (
    <g pointerEvents="none">
      {Array.from({ length: n }, (_, i) => (
        <path key={`${d}-${v}-${i}`} d="M-2.8,-3.2 L1.6,0 L-2.8,3.2" fill="none" stroke="var(--kt-991b1b)" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          <animateMotion path={d} dur={`${dur.toFixed(2)}s`} begin={`${(-(i * dur) / n).toFixed(2)}s`} repeatCount="indefinite" rotate="auto" />
        </path>
      ))}
    </g>
  )
}

// màu trạng thái tổ máy (máy phát trên sơ đồ)
function mauMay(s: TrangThaiKT, noLoad: boolean) {
  return s.mc901 ? { nen: "var(--kt-ef8a82)", vien: "var(--kt-c8554d)", chu: "#fff", ten: "Đang phát" }
    : noLoad ? { nen: "var(--kt-fbd3dc)", vien: "var(--kt-e0849a)", chu: "var(--kt-9f1239)", ten: "Không tải" }
    : s.toc < 1 ? { nen: "var(--kt-bbf7d0)", vien: "var(--kt-16a34a)", chu: "var(--kt-14532d)", ten: "Dừng" }
    : { nen: "#fff", vien: "var(--kt-94a3b8)", chu: "var(--kt-475569)", ten: s.excOn ? "Đang lên áp" : s.toc >= 95 ? "Không kích từ" : "Đang lên tốc độ" }
}

function SoDoMach({ s, lam, noLoad }: { s: TrangThaiKT; lam: (t: ThaoTac) => void; noLoad: boolean }) {
  const tuNuoi = s.excOn && (!s.dangMoiTu || s.ufCau > 0) // cầu dẫn: tự nuôi, hoặc Fire all khi từ dư đủ (F186)
  const cAC = tuNuoi ? DO : XAM // nhánh tự nuôi: rẽ đầu cực → MBA kích từ → cầu chỉnh lưu
  // F186: mồi từ – nguồn một chiều Q13 → V03, xoay chiều Q03 → T03 → V01, chung qua R01/R03 và công tắc mồi từ vào thanh +
  const ng = nguonMoi(s), dangMoi = ng != null
  const cDCm = ng === "dc" ? DO : XAM, cACm = ng === "ac" ? DO : XAM, cMT = dangMoi ? DO : XAM
  const cDC = (s.excOn && s.fcb && s.ie > 0.5) || dangMoi ? DO : XAM // mạch một chiều sau Q02 tới cuộn kích từ
  const cMF = s.u > 1 ? DO : XAM // máy phát có điện áp
  // màu máy phát (người dùng chốt 29/12/2026): Standstill xanh lá; đang quay chưa kích từ (NO VOLT) trắng;
  // đã kích từ, xác lập không tải (NO LOAD) hồng nhạt; hòa lưới (901 đóng) đỏ như các trang khác
  const mf = mauMay(s, noLoad)
  // F02: hai thyristor song song ngược. Thanh trên (232) là +, thanh dưới (362) là −.
  // con trái (anot phía +, dẫn + → −): quá áp dương > 1000 V; con phải (anot phía −, dẫn − → +): cắt FCB,
  // cuộn rotor giữ chiều dòng, điện áp đảo chiều → dòng vòng rotor → R02 → con phải → rotor
  const cF02A = s.f02A > 0 ? DO : XAM, cF02B = s.xaF02 || s.f02B > 0 ? DO : XAM
  const cF02 = s.xaF02 || s.f02A > 0 || s.f02B > 0 ? DO : XAM // khung, R02 và dây nối của bộ dập từ
  const cCau = tuNuoi || dangMoi ? DO : XAM // mạch một chiều từ cầu tới Q02 (hai cực)
  const cAm = cDC === DO || s.xaF02 ? DO : XAM // dây − phía rotor
  const cRotor = cDC === DO || s.xaF02 ? DO : XAM // cuộn rotor và dây + từ F02 xuống cuộn: có dòng cả khi xả
  const cAmQ02 = cDC // dây − từ tiếp điểm dưới Q02 xuống: FCB mở thì không có dòng
  // đường dòng một chiều: cầu (+) → Q02 → cuộn rotor → dây (−) → Q02 → cầu; khi xả: rotor → F02 / R02 → rotor
  const vongChinh = "M268,232 L526,232 L526,422 L84,422 L84,362 L444,362 L444,258 L268,258"
  const vongXa = "M486,362 L486,301 L500,301 L500,279 L486,279 L486,232 L526,232 L526,422 L84,422 L84,362 Z" // qua con thyristor phải
  // nhánh riêng qua F02 khi FCB còn đóng (trượt cực): chỉ tô đoạn qua thyristor đang dẫn
  const nhanhA = "M486,232 L486,279 L474,279 L474,301 L486,301 L486,362" // con trái, + → −
  const nhanhB = "M486,362 L486,301 L500,301 L500,279 L486,279 L486,232" // con phải, − → +
  // cực tính điện áp rotor lúc F02 dẫn (lấy lần dẫn gần nhất): "duong" = thanh trên +, "am" = thanh trên − (đảo chiều)
  const cuc: "duong" | "am" | null = s.f02A > 0 && s.f02A > s.f02B ? "duong" : s.f02B > 0 || s.xaF02 ? "am" : null
  const dauTren = cuc === "duong" ? "+" : "−", dauDuoi = cuc === "duong" ? "−" : "+"
  const chu = "fill-(--chu) text-[14px] font-semibold"
  const phu = "fill-(--chu-nhat) text-[12.5px]"
  // thyristor: tam giác + vạch, cực điều khiển chéo
  const thyr = (x: number, y: number, c: string) => (
    <g key={`${x}-${y}`} stroke={c} strokeWidth="1.4" fill="none">
      <line x1={x} y1={y - 11} x2={x} y2={y + 11} />
      <path d={`M${x - 6},${y - 5} L${x + 6},${y - 5} L${x},${y + 5} z`} fill="#fff" />
      <line x1={x - 6} y1={y + 5} x2={x + 6} y2={y + 5} />
      <line x1={x + 2} y1={y + 2} x2={x + 7} y2={y + 8} />
    </g>
  )
  return (
    <svg viewBox="0 72 560 368" className="mx-auto max-h-[300px] w-full max-w-[600px]" role="img" aria-label="Sơ đồ mạch kích từ Đồng Nai 4">
      {/* máy phát, thanh dẫn lên 901 */}
      <line x1="50" y1="96" x2="50" y2="370" stroke={cMF} strokeWidth="2.4" />
      <MayCat x={50} y={167} mo={!s.mc901} />
      <text x="70" y="172" className={chu}>901</text>
      <circle cx="50" cy="232" r="4" fill={cMF} />
      <circle cx="50" cy="392" r="24" fill={mf.nen} stroke={mf.vien} strokeWidth="2.4" />
      <text x="50" y="398" textAnchor="middle" className="text-[14px] font-semibold" fill={mf.chu}>3~</text>
      <line x1="50" y1="416" x2="50" y2="428" stroke={XAM} strokeWidth="1.6" />
      <line x1="40" y1="428" x2="60" y2="428" stroke={XAM} strokeWidth="1.6" />
      <text x="22" y="430" className={chu}>G</text>
      {/* cuộn kích từ cạnh máy phát */}
      <path d="M84,377 c10,0 10,10 0,10 c10,0 10,10 0,10 c10,0 10,10 0,10" fill="none" stroke={cRotor} strokeWidth="2" />
      <line x1="84" y1="407" x2="84" y2="422" stroke={cRotor} strokeWidth="2" />
      <line x1="84" y1="377" x2="84" y2="362" stroke={cAm} strokeWidth="2" />
      {/* dây (−): đầu − cuộn rotor → bộ dập từ → cực − của Q02 → cầu chỉnh lưu */}
      <line x1="84" y1="362" x2="486" y2="362" stroke={cAm} strokeWidth="2" />
      <line x1="444" y1="362" x2="444" y2="258" stroke={cAmQ02} strokeWidth="2" />
      <circle cx="444" cy="362" r="3.5" fill={cAm} />
      <text x="94" y="374" className={cn("text-[13px] font-bold", cuc ? "fill-red-700" : "fill-(--chu)")}>{cuc ? dauDuoi : "−"}</text>
      <text x="94" y="418" className={cn("text-[13px] font-bold", cuc ? "fill-red-700" : "fill-(--chu)")}>{cuc ? dauTren : "+"}</text>
      <line x1="84" y1="422" x2="526" y2="422" stroke={cRotor} strokeWidth="2" />
      {/* rẽ sang MBA kích từ */}
      <line x1="50" y1="232" x2="100" y2="232" stroke={cAC} strokeWidth="2" />
      <circle cx="112" cy="232" r="12" fill="none" stroke={cAC} strokeWidth="2" />
      <circle cx="130" cy="232" r="12" fill="none" stroke={cAC} strokeWidth="2" />
      <line x1="142" y1="232" x2="182" y2="232" stroke={cAC} strokeWidth="2" />
      {/* cầu chỉnh lưu +EG.1 */}
      {/* hai cầu song song (F184): cầu 1 trên, cầu 2 dưới; cầu hỏng gạch chéo đỏ */}
      <rect x="182" y="194" width="84" height="76" rx="3" fill="#fff" stroke={tuNuoi ? DO : XAM} strokeWidth="1.6" />
      <line x1="182" x2="266" y1="232" y2="232" stroke="var(--kt-cbd5e1)" strokeDasharray="3 2" />
      {[200, 224, 248].map((x) => [thyr(x, 213, tuNuoi && s.cauHong < 1 ? DO : XAM), thyr(x, 251, tuNuoi && s.cauHong < 2 ? DO : XAM)])}
      {[s.cauHong >= 1 && 213, s.cauHong >= 2 && 251].map((y) => y && (
        <g key={y} stroke={DO} strokeWidth="2.2"><line x1="190" y1={y - 13} x2="258" y2={y + 13} /><line x1="258" y1={y - 13} x2="190" y2={y + 13} /></g>))}
      <text x="176" y="217" textAnchor="end" className="fill-(--chu-nhat) text-[11px]">1</text>
      <text x="176" y="255" textAnchor="end" className="fill-(--chu-nhat) text-[11px]">2</text>
      <text x="224" y="188" textAnchor="middle" className={chu}>+EG.1</text>
      {(() => { const [c1, c2] = dongCau(s); return (
        <text x="224" y="290" textAnchor="middle" className="fill-(--chu-phu) text-[12px]">
          Cầu 1 <tspan className={cn("font-mono font-semibold", s.cauHong >= 1 ? "fill-red-700" : "fill-(--chu)")}>{so(c1, 0)} A</tspan>
          {"  ·  "}Cầu 2 <tspan className={cn("font-mono font-semibold", s.cauHong >= 2 ? "fill-red-700" : "fill-(--chu)")}>{so(c2, 0)} A</tspan>
        </text>) })()}
      <line x1="266" y1="232" x2="416" y2="232" stroke={cCau} strokeWidth="2" />
      <line x1="266" y1="258" x2="417" y2="258" stroke={cCau} strokeWidth="2" />
      <text x="272" y="226" className="fill-(--chu) text-[13px] font-bold">+</text>
      <text x="272" y="274" className="fill-(--chu) text-[13px] font-bold">−</text>
      {/* tủ mồi từ A03 */}
      <rect x="300" y="132.7" width="108" height="76.2" rx="3" fill="none" stroke="var(--kt-94a3b8)" strokeDasharray="4 3" />
      <text x="412" y="139.5" className={chu}>A03</text>
      {/* nhánh Q03 – T03 – V01 (xoay chiều), bấm tay đóng / mở (F186) */}
      <line x1="330" y1="81" x2="330" y2="89.2" stroke={cACm} strokeWidth="1.6" />
      <g onClick={() => lam({ loai: "q03" })} className="cursor-pointer"><title>Q03 – nguồn mồi từ xoay chiều: bấm để đóng / mở</title><rect x="284" y="80" width="56" height="22" fill="transparent" />
        <line x1="330" y1="89.2" x2={s.q03 ? 330 : 340} y2={s.q03 ? 100.1 : 98.7} stroke={s.q03 ? cACm : "var(--kt-16a34a)"} strokeWidth="2.2" /></g>
      <line x1="330" y1="100.1" x2="330" y2="106.8" stroke={cACm} strokeWidth="1.6" />
      <text x="292" y="97.4" className={cn(phu, "cursor-pointer")} onClick={() => lam({ loai: "q03" })}>Q03</text>
      <circle cx="330" cy="112.3" r="5.5" fill="none" stroke={cACm} strokeWidth="1.6" />
      <circle cx="330" cy="119.1" r="5.5" fill="none" stroke={cACm} strokeWidth="1.6" />
      <text x="292" y="119.1" className={phu}>T03</text>
      <line x1="330" y1="124.6" x2="330" y2="145" stroke={cACm} strokeWidth="1.6" />
      <rect x="318" y="145" width="24" height="12.2" fill="#fff" stroke={cACm} strokeWidth="1.4" />
      <path d="M324,147.7 L336,147.7 L330,153.1 z M324,153.1 L336,153.1" fill="none" stroke={cACm} strokeWidth="1.2" />
      <text x="312" y="142.2" textAnchor="end" className={phu}>V01</text>
      <line x1="330" y1="157.2" x2="330" y2="169.4" stroke={cACm} strokeWidth="1.6" />
      {/* nhánh Q13 – V03 (một chiều, ắc quy), tự đóng khi mồi từ, bấm tay được */}
      <line x1="378" y1="81" x2="378" y2="89.2" stroke={cDCm} strokeWidth="1.6" />
      <g onClick={() => lam({ loai: "q13" })} className="cursor-pointer"><title>Q13 – nguồn mồi từ một chiều (ắc quy): tự đóng khi mồi từ, bấm để đóng / mở</title><rect x="368" y="80" width="56" height="22" fill="transparent" />
        <line x1="378" y1="89.2" x2={s.q13 ? 378 : 388} y2={s.q13 ? 100.1 : 98.7} stroke={s.q13 ? cDCm : "var(--kt-16a34a)"} strokeWidth="2.2" /></g>
      <line x1="378" y1="100.1" x2="378" y2="111" stroke={cDCm} strokeWidth="1.6" />
      <text x="390" y="94.6" className={cn(chu, "cursor-pointer")} onClick={() => lam({ loai: "q13" })}>Q13</text>
      <path d="M372,111 L384,111 L378,117.8 z M372,117.8 L384,117.8" fill="#fff" stroke={cDCm} strokeWidth="1.6" />
      <text x="390" y="117.8" className={phu}>V03</text>
      <line x1="378" y1="117.8" x2="378" y2="169.4" stroke={cDCm} strokeWidth="1.6" />
      {/* hai nhánh gặp nhau, qua R01 / R03 và công tắc mồi từ vào thanh + */}
      <line x1="330" y1="169.4" x2="354" y2="169.4" stroke={cACm} strokeWidth="1.6" />
      <line x1="354" y1="169.4" x2="378" y2="169.4" stroke={cDCm} strokeWidth="1.6" />
      <circle cx="354" cy="169.4" r="2.2" fill={cMT} />
      <line x1="354" y1="169.4" x2="354" y2="173.5" stroke={cMT} strokeWidth="1.6" />
      <line x1="348" y1="173.5" x2="362" y2="173.5" stroke={cMT} strokeWidth="1.6" />
      <rect x="344" y="173.5" width="8" height="12.2" fill="#fff" stroke={cMT} strokeWidth="1.4" />
      <rect x="358" y="173.5" width="8" height="12.2" fill="#fff" stroke={cMT} strokeWidth="1.4" />
      <line x1="348" y1="185.7" x2="362" y2="185.7" stroke={cMT} strokeWidth="1.6" />
      <line x1="354" y1="185.7" x2="354" y2="193.9" stroke={cMT} strokeWidth="1.6" />
      <g onClick={() => lam({ loai: "cMoi" })} className="cursor-pointer"><title>Công tắc mồi từ: tự đóng sau Fire all khi từ dư yếu, mở khi điện áp đạt 10 %; bấm để đóng / mở bằng tay</title>
        <rect x="342" y="190" width="28" height="18" fill="transparent" />
        <line x1="354" y1="193.9" x2={s.cMoi ? 354 : 362} y2={s.cMoi ? 204.8 : 203.4} stroke={s.cMoi ? cMT : "var(--kt-16a34a)"} strokeWidth="2.2" /></g>
      <line x1="354" y1="204.8" x2="354" y2="232" stroke={cMT} strokeWidth="1.6" />
      <circle cx="354" cy="232" r="3.5" fill={tuNuoi || dangMoi ? DO : XAM} />
      {/* Q02 – máy cắt kích từ */}
      <line x1="416" y1="232" x2="417" y2="232" stroke={cCau} strokeWidth="2" />
      {/* Q02 – một máy cắt (một ô), hai tiếp điểm trên dây + và dây − */}
      <g onClick={() => lam({ loai: "fcb" })} className="cursor-pointer">
        <rect x="417" y="221" width="24" height="48" rx="2" fill={s.fcb ? "var(--kt-fef2f2)" : "var(--kt-ecfdf5)"} stroke={s.fcb ? DO : "var(--kt-16a34a)"} strokeWidth="2" />
        {[232, 258].map((y) => s.fcb
          ? <line key={y} x1="420" y1={y} x2="438" y2={y} stroke={DO} strokeWidth="2.4" />
          : <line key={y} x1="422" y1={y + 6} x2="436" y2={y - 6} stroke="var(--kt-16a34a)" strokeWidth="2.4" />)}
      </g>
      <line x1="441" y1="232" x2="452" y2="232" stroke={cDC} strokeWidth="2" />
      <line x1="441" y1="258" x2="444" y2="258" stroke={cAmQ02} strokeWidth="2" />
      <text x="416" y="208" className={cn(chu, "cursor-pointer")} onClick={() => lam({ loai: "fcb" })}>Q02 (FCB)</text>
      <line x1="452" y1="232" x2="486" y2="232" stroke={cDC} strokeWidth="2" />
      <line x1="486" y1="232" x2="526" y2="232" stroke={cRotor} strokeWidth="2" />
      <line x1="526" y1="232" x2="526" y2="422" stroke={cRotor} strokeWidth="2" />
      {/* bộ phóng điện F02 (thyristor T1 song song ngược) rẽ từ mạch kích từ, dưới là R02 để hở */}
      <line x1="486" y1="232" x2="486" y2="262" stroke={cF02} strokeWidth="1.6" />
      <rect x="458" y="262" width="56" height="62" rx="3" fill="#fff" stroke={cF02} strokeWidth="1.4" />
      <text x="492" y="257" className={chu}>F02</text>
      <g stroke={cF02} strokeWidth="1.4" fill="none">
        {/* thanh nối khít đầu hai thyristor (thyristor dài từ y 279 đến 301) */}
        <line x1="486" y1="262" x2="486" y2="279" />
        <line x1="474" y1="279" x2="500" y2="279" />
        <line x1="474" y1="301" x2="500" y2="301" />
        <line x1="486" y1="301" x2="486" y2="324" />
      </g>
      <g><title>Thyristor dẫn từ + sang −: mở khi quá áp trên 1000 V, xả năng lượng qua R02</title>{thyr(474, 290, cF02A)}</g>
      <g transform="rotate(180 500 290)"><title>Thyristor dẫn từ − sang +: mở khi cắt FCB, dòng kích từ giữ chiều cũ chạy vòng qua R02</title>{thyr(500, 290, cF02B)}</g>
      <text x="492" y="320" className="fill-(--chu-nhat) text-[11px]">T1</text>
      <line x1="486" y1="324" x2="486" y2="330" stroke={cF02} strokeWidth="1.6" />
      <rect x="480" y="330" width="12" height="24" fill="#fff" stroke={cF02} strokeWidth="1.4" />
      <line x1="476" y1="352" x2="496" y2="332" stroke={XAM} strokeWidth="1.2" />
      <text x="500" y="346" className={phu}>R02</text>
      <line x1="486" y1="354" x2="486" y2="362" stroke={cF02} strokeWidth="1.6" />
      <circle cx="486" cy="362" r="3.5" fill={cAm} />
      <circle cx="486" cy="232" r="3.5" fill={cRotor} />
      {/* cực tính điện áp hai đầu F02 (cũng là hai đầu rotor) khi thyristor dẫn */}
      {cuc && (
        <g className="text-[15px] font-bold" fill="var(--kt-b91c1c)">
          <title>{cuc === "duong" ? "Áp rotor dương: thanh trên +, thanh dưới − → thyristor trái dẫn" : "Áp rotor đảo chiều: thanh trên −, thanh dưới + → thyristor phải dẫn"}</title>
          <text x="476" y="253" textAnchor="middle">{dauTren}</text>
          <text x="466" y="358" textAnchor="middle">{dauDuoi}</text>
        </g>
      )}
      {/* mũi tên chiều dòng điện */}
      {s.xaF02 ? <MuiTenDong d={vongXa} dai={1292} ie={s.ie} />
        : (s.fcb && (s.excOn || s.ie > 0.5)) && <MuiTenDong d={vongChinh} dai={1590} ie={s.ie} />}
      {ng && <MuiTenDong d={ng === "dc" ? "M378,81 L378,169.4 L354,169.4 L354,232" : "M330,81 L330,169.4 L354,169.4 L354,232"} dai={175} ie={Math.max(s.ie, 300)} />}
      {!s.xaF02 && cuc && <MuiTenDong d={cuc === "duong" ? nhanhA : nhanhB} dai={156} ie={Math.max(s.ie, 400)} />}
      {/* nhãn trạng thái */}
      <rect x="110" y="306" width="290" height="26" rx="6" fill="var(--khung-nen)" stroke="var(--khung-vien)" />
      <text x="120" y="323.5" className="text-[12.5px]"><tspan className="fill-(--chu-phu)">Đang: </tspan><tspan className="fill-(--chu) font-semibold">{trangThaiMach(s)}</tspan></text>
    </svg>
  )
}

/** đồ thị đặc tính không tải: điện áp % theo dòng kích từ A; vùng dưới ngưỡng mồi từ tô nhạt */
function DoThiDacTinh({ s, ts }: { s: TrangThaiKT; ts: TriSoKT }) {
  const W = 350, H = 280, L = 38, R = 20, TP = 16, B = 34
  const aMax = Math.max(1400, Math.ceil(ts.dacTinh[ts.dacTinh.length - 1][1] / 200) * 200)
  const x = (a: number) => L + (Math.min(a, aMax) / aMax) * (W - L - R)
  const y = (u: number) => TP + (1 - Math.min(u, 130) / 130) * (H - TP - B)
  const dau = [[apDu(s, ts), 0] as [number, number], ...ts.dacTinh.slice(1)]
  const d = dau.map(([u, a], i) => `${i ? "L" : "M"}${x(a).toFixed(1)},${y(u).toFixed(1)}`).join(" ")
  const ve = s.toc >= 1
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Đặc tính không tải">
      <rect x={L} y={y(ts.moiTuNguong)} width={W - L - R} height={y(0) - y(ts.moiTuNguong)} fill="var(--kt-eff6ff)" />
      <text x={W - R - 6} y={y(ts.moiTuNguong) + 14} textAnchor="end" className="fill-(--kt-1d5fbf) text-[11px]">vùng mồi từ (dưới {so(ts.moiTuNguong, 0)} %)</text>
      {[0, 20, 40, 60, 80, 100, 120].map((u) => (
        <g key={u}>
          <line x1={L} x2={W - R} y1={y(u)} y2={y(u)} stroke="var(--kt-e2e8f0)" />
          <text x={L - 6} y={y(u) + 4} textAnchor="end" className="fill-(--chu-nhat) text-[11px]">{u}</text>
        </g>
      ))}
      {Array.from({ length: aMax / 200 + 1 }, (_, i) => i * 200).map((a) => (
        <g key={a}>
          <line y1={TP} y2={H - B} x1={x(a)} x2={x(a)} stroke="var(--kt-f1f5f9)" />
          <text x={x(a)} y={H - B + 14} textAnchor="middle" className="fill-(--chu-nhat) text-[11px]">{a}</text>
        </g>
      ))}
      <text x={L} y={TP - 3} className="fill-(--chu-phu) text-[11px]">Điện áp đầu cực (%)</text>
      <text x={W - R} y={H - 4} textAnchor="end" className="fill-(--chu-phu) text-[11px]">Dòng kích từ (A)</text>
      <path d={d} fill="none" stroke="var(--kt-1d5fbf)" strokeWidth="2" />
      {ts.dacTinh.filter(([, a]) => a > 0).map(([u, a]) => <circle key={a} cx={x(a)} cy={y(u)} r="2.5" fill="var(--kt-1d5fbf)" />)}
      {ve && (
        <>
          <line x1={x(s.ie)} x2={x(s.ie)} y1={y(s.u)} y2={y(0)} stroke={DO} strokeDasharray="3 3" />
          <line x1={L} x2={x(s.ie)} y1={y(s.u)} y2={y(s.u)} stroke={DO} strokeDasharray="3 3" />
          <circle cx={x(s.ie)} cy={y(s.u)} r="6" fill={DO} stroke="#fff" strokeWidth="2" />
          {/* điện áp thấp (vùng mồi từ): ghi chữ phía trên điểm để không đè số trục */}
          <text x={Math.min(x(s.ie) + 10, W - R - 90)} y={s.u < 20 ? y(s.u) - 10 : y(s.u) + 16} className="fill-(--chu) text-[12px] font-semibold" stroke="#fff" strokeWidth="3" paintOrder="stroke">{so(s.u)} % · {so(s.ie, 0)} A</text>
        </>
      )}
    </svg>
  )
}

/** 4 giá trị hiện mặc định (có thanh): điện áp máy phát, dòng kích từ, áp kích từ, điểm đặt AVR */
const LCP_4 = [0, 2, 3, 7]

/** bảng LCP trên mặt tủ, theo ảnh tủ ĐN4 */
function BangLCP({ s, d, lam, ts }: { s: TrangThaiKT; d: Den; lam: Lam; ts: TriSoKT }) {
  const [tamDong, setTamDong] = useState(false) // mặc định 4 dòng có thanh; [123] → 8 dòng số, ▬ → 4 dòng
  const [xemLoi, setXemLoi] = useState(false)
  const [thuDen, setThuDen] = useState(false)
  const giu = useRef<{ phim: string; luc: number; hen?: number } | null>(null)
  const v = giaTriLCP(s, ts)
  const dau = (x: number) => (x < 0 ? "-" : "+")
  const dong: [string, string, number][] = [
    ["01 Generator voltage", `${so(v.uMF, 2)} kV`, s.u],
    ["02 Generator current", `${so(v.iMF, 0)} A`, 0],
    ["03 Field current", `${so(v.ie, 0)} A`, (v.ie / 1430) * 100],
    ["04 Field voltage", `${so(Math.abs(v.ue), 0)} V`, (Math.abs(v.ue) / 344) * 100],
    ["05 Active power", `${so(v.p, 1)} MW`, 0],
    ["06 Reactive power", `${so(v.q, 1)} MVAr`, 0],
    ["07 Frequency", `${so(v.f, 2)} Hz`, v.f * 2],
    ["08 AVR setpoint", `${so(v.sp, 1)} %`, v.sp],
  ]
  const dauSo = (i: number) => (i === 3 ? dau(v.ue) : "+")
  const nhan = (phim: string) => {
    if (phim === "Reset" || phim === "RAISE" || phim === "LOWER" || phim === "LAMP\nTEST") {
      giu.current = { phim, luc: performance.now() }
      if (phim === "RAISE" || phim === "LOWER") {
        const h = phim === "RAISE" ? 1 : -1
        lam({ loai: "tangGiam", huong: h, noi: "Tủ" })
        giu.current.hen = window.setTimeout(() => lam({ loai: "giu", huong: h }), 600)
      }
      if (phim === "LAMP\nTEST") setThuDen(true)
    }
  }
  const nha = () => {
    const g = giu.current
    if (!g) return
    giu.current = null
    if (g.hen) window.clearTimeout(g.hen)
    if (g.phim === "RAISE" || g.phim === "LOWER") lam({ loai: "giu", huong: 0 })
    if (g.phim === "Reset") { lam({ loai: "reset", giu: performance.now() - g.luc >= 1000 }); setXemLoi(false) }
    if (g.phim === "LAMP\nTEST") setThuDen(false)
  }
  const bam = (phim: string) => {
    switch (phim) {
      case "123": setTamDong(true); setXemLoi(false); break
      case "▬": setTamDong(false); setXemLoi(false); break
      case "⚠": setXemLoi((x) => !x); break
      case "EXC.\nON": lam({ loai: "excOn" }); break
      case "EXC.\nOFF": lam({ loai: "excOff" }); break
      case "AUTO": lam({ loai: "che", auto: true }); break
      case "MANUAL": lam({ loai: "che", auto: false }); break
      case "EXC.CH.\nSELECT": lam({ loai: "kenh", phim: "EXC.CH.SELECT" }); break
      case "EXC.CH.\nOFF": lam({ loai: "kenh", phim: "EXC.CH.OFF" }); break
      case "CHANNEL\nON": lam({ loai: "kenh", phim: "CHANNEL ON" }); break
      case "OTH.CH.\nON": lam({ loai: "kenh", phim: "OTH.CH.ON" }); break
      case "LOCAL\nCONTR.": lam({ loai: "quyen", local: true }); break
      case "REMOTE\nCONTR.": lam({ loai: "quyen", local: false }); break
      case "Cos.Cont.\nON": lam({ loai: "cosCont", on: true }); break
      case "Cos.Cont.\nOFF": lam({ loai: "cosCont", on: false }); break
      case "RELEASE": lam({ loai: "release" }); break
    }
  }
  const phimMH = ["Reset", "⚠", "123", "▬", "↓#", "↑", "↓", "⇈", "⇊", "In"]
  const phim: [string, boolean][] = [
    ["EXC.CH.\nSELECT", d.ch1 || d.ch2], ["EXC.\nON", s.excOn], ["CHANNEL\nON", true], ["AUTO", d.auto], ["Cos.Cont.\nON", false], ["RAISE", s.giuPhim === 1], ["LOCAL\nCONTR.", d.local], ["LAMP\nTEST", false],
    ["EXC.CH.\nOFF", false], ["EXC.\nOFF", !s.excOn], ["OTH.CH.\nON", d.ch2], ["MANUAL", d.manual], ["Cos.Cont.\nOFF", true], ["LOWER", s.giuPhim === -1], ["REMOTE\nCONTR.", !d.local], ["RELEASE", false],
  ]
  return (
    <div className="rounded-xl bg-(--kt-2f3437) p-3" onPointerUp={nha} onPointerLeave={nha}>
      <div className="rounded-md bg-(--kt-9ccf6a) px-2.5 py-2 font-mono text-[12px] leading-[17px] text-(--kt-1f3b14) shadow-inner">
        {xemLoi
          ? (s.loi != null || s.baoDong
              ? <>
                  {s.loi != null && <div className="flex justify-between gap-2"><span>01 FAULT {s.loi}</span><span className="truncate">{TEN_LOI[s.loi]?.[0] ?? ""}</span></div>}
                  {s.baoDong && <div className="flex justify-between gap-2"><span>{s.loi != null ? "02" : "01"} ALARM</span><span className="truncate">{s.baoDong}</span></div>}
                  <div>{s.loi != null ? `${TEN_LOI[s.loi]?.[1] ?? "Có lỗi"} – giữ Reset hơn 1 s để xóa` : "Giữ Reset hơn 1 s để xóa"}</div>
                </>
              : <div>Không có lỗi</div>)
          : tamDong
            ? dong.map(([ten, gt], i) => (
                <div key={ten} className="flex justify-between gap-2"><span className="truncate">{ten}</span><span className="tabular-nums">{dauSo(i)} {gt}</span></div>
              ))
            : dong.filter((_, i) => LCP_4.includes(i)).map(([ten, gt, pt]) => (
                <div key={ten}>
                  <div className="flex justify-between gap-2"><span className="truncate">{ten}</span><span className="tabular-nums">{ten.startsWith("04") ? dau(v.ue) : "+"} {gt}</span></div>
                  <div className="mb-1 h-1.5 rounded-sm bg-(--kt-7fb34f)"><div className="h-1.5 rounded-sm bg-(--kt-1f3b14)" style={{ width: `${Math.max(0, Math.min(100, pt))}%` }} /></div>
                </div>
              ))}
      </div>
      <div className="mt-2.5 grid grid-cols-10 gap-1">
        {phimMH.map((t) => {
          const sang = thuDen || (t === "123" && tamDong && !xemLoi) || (t === "▬" && !tamDong && !xemLoi) || (t === "⚠" && (s.loi != null || s.baoDong != null))
          return (
            <button key={t} onClick={() => bam(t)} onPointerDown={() => nhan(t)} title={t === "Reset" ? "Bấm: xóa hiển thị lỗi; giữ hơn 1 s: xóa lỗi trong bộ xử lý" : undefined}
              className={cn("relative h-7 overflow-hidden rounded border border-(--kt-b9bdb4) bg-(--kt-e7e9e2) px-0 text-[9.5px] font-semibold tracking-tighter text-(--kt-2f3437) hover:bg-white active:bg-(--kt-cfd3c8)", t === "⚠" && "text-red-700")}>
              {t}
              {(t === "123" || t === "▬" || t === "⚠") && <span className={cn("absolute right-0.5 top-0.5 size-1.5 rounded-full", sang ? (t === "⚠" ? "animate-pulse bg-red-500" : "bg-amber-400") : "bg-slate-400")} />}
            </button>
          )
        })}
      </div>
      <div className="mt-3 grid grid-cols-8 gap-1.5">
        {phim.map(([t, sang]) => (
          <button key={t} onClick={() => bam(t)} onPointerDown={() => nhan(t)}
            className="relative flex aspect-square max-h-12 items-center justify-center overflow-hidden whitespace-pre-line rounded border border-(--kt-b9bdb4) bg-(--kt-e7e9e2) px-0 pt-1 text-[7.5px] font-semibold leading-[9px] tracking-tighter text-(--kt-2f3437) hover:bg-white active:bg-(--kt-cfd3c8)">
            {t}
            <span className={cn("absolute right-1 top-0.5 size-1.5 rounded-full", sang || thuDen ? "bg-amber-400 shadow-[0_0_4px_var(--kt-fbbf24)]" : "bg-slate-400")} />
          </button>
        ))}
      </div>
    </div>
  )
}

/** đồ thị theo thời gian: trên tốc độ % và điện áp %, dưới dòng kích từ A và áp kích từ V */
// số thứ tự các mốc bộ giới hạn / sự kiện: dùng chung cho đồ thị và nhật ký
function soMoc(nk: TrangThaiKT["nhatKy"]) {
  let n = 0
  return nk.map((d) => (d.vach ? ++n : 0))
}
const MAU_MOC = "var(--kt-ea580c)"

function DoThiThoiGian({ s, ts }: { s: TrangThaiKT; ts: TriSoKT }) {
  const W = 540, H = 150, L = 40, R = 40, TP = 10, B = 22
  const KHUNG = 180 // s, quá thì trượt theo thời gian
  const tMax = s.t <= KHUNG ? Math.max(45, Math.ceil(s.t / 15) * 15) : s.t
  const t0 = Math.max(0, tMax - KHUNG)
  const x = (t: number) => L + ((t - t0) / (tMax - t0)) * (W - L - R)
  const ds = s.mau.filter((p) => p.t >= t0)
  const h = H - TP - B
  const duong = (k: "toc" | "u" | "ie" | "ue" | "p" | "q" | "c1" | "c2" | "ul", min: number, max: number) =>
    ds.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${(TP + (1 - (Math.min(max, Math.max(min, (p[k] ?? 230))) - min) / (max - min)) * h).toFixed(1)}`).join(" ")
  const truc = (nhan: number[], min: number, max: number, ben: "trai" | "phai", mau: string) =>
    nhan.map((v) => (
      <text key={ben + v} x={ben === "trai" ? L - 5 : W - R + 5} y={TP + (1 - (v - min) / (max - min)) * h + 4} textAnchor={ben === "trai" ? "end" : "start"} className="text-[10px]" fill={mau}>{v}</text>
    ))
  const buocNhan = (tMax - t0) <= 60 ? 10 : 30
  const nhanT = Array.from({ length: Math.floor((tMax - t0) / buocNhan) + 1 }, (_, i) => Math.ceil(t0 / buocNhan) * buocNhan + i * buocNhan).filter((t) => t <= tMax)
  const so_ = soMoc(s.nhatKy)
  const moc = s.nhatKy.map((d, i) => ({ d, n: so_[i] }))
    .filter(({ d }) => (d.nd.startsWith("EXC ON") || d.nd.startsWith("Đóng 901") || d.nd.startsWith("Cắt 901") || d.nd.includes("Đóng mồi từ") || d.nd.startsWith("Ngắt mồi từ") || d.vach) && d.t >= t0)
    .map(({ d, n }) => ({ t: d.t, ten: d.vach ? d.nd : d.nd.startsWith("EXC ON") ? (d.nd.includes("Fire all") ? "Fire all" : "EXC ON")
      : d.nd.includes("Đóng mồi từ") ? (d.nd.includes("Q03 → T03") ? "Mồi từ (Q03)" : d.nd.includes("không có dòng") ? "Mồi từ (mất nguồn)" : "Mồi từ (Q13)")
      : d.nd.startsWith("Ngắt mồi từ") ? "Ngắt mồi từ" : d.nd.startsWith("Đóng") ? "Đóng 901" : "Cắt 901", gh: !!d.vach, n }))
  // dải số tròn phía trên đồ thị dòng kích từ: hai tầng so le khi các mốc sát nhau
  // nhãn mốc (EXC ON, Đóng 901, Cắt 901) ở ô trên: mốc sát nhau thì xuống dòng dưới để chữ không đè
  const hangNhan: number[] = []
  { const cuoi: number[] = []; for (const m of moc) { if (m.gh) { hangNhan.push(0); continue }
    const xx = x(m.t); let h = 0; while (h < 3 && cuoi[h] != null && xx - cuoi[h] < 60) h++
    if (h === 3) h = 0; cuoi[h] = xx; hangNhan.push(h) } }
  const mocGh = moc.filter((m) => m.gh)
  const tang: number[] = []
  { const cuoi = [-1e9, -1e9]; for (const m of mocGh) { const xx = x(m.t); const l = xx - cuoi[0] >= 15 ? 0 : xx - cuoi[1] >= 15 ? 1 : 0; cuoi[l] = xx; tang.push(l) } }
  const HD = mocGh.length ? 30 : 0
  const coLuoi = s.mau.some((m) => m.t >= t0 && (m.p > 0.01 || Math.abs(m.q) > 0.01)) || s.mc901
  const ieMax = coLuoi ? (ds.some((m) => m.ie > 1900) || s.suKien?.loai === "sut" ? 3000 : 2000) : 1000
  const yIe = (a: number) => TP + (1 - a / ieMax) * h
  // hai cầu không chia đều trong khoảng đang xem thì hiện thêm dòng từng cầu (F184)
  const coCau = ds.some((m) => Math.abs((m.c1 ?? 0) - (m.c2 ?? 0)) > 1)
  const ueMax = ds.some((m) => Math.abs(m.ue) > 520) ? 1000 : 500 // F185: áp rotor tới ngưỡng F02 ±1000 V
  return (
    <div className="space-y-1 p-3">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        {[["Tốc độ (%)", "var(--kt-64748b)"], ["Điện áp đầu cực (%)", "var(--kt-1d5fbf)"], [`Điện áp lưới (kV) ${so(apHL(s), 0)}`, M_UL, "dut"], ["Dòng kích từ (A)", M_IE], ["Áp kích từ (V)", M_UE], ...(coCau ? [["Dòng cầu 1 (A)", M_C1], ["Dòng cầu 2 (A)", M_C2]] : []), ...(coLuoi ? [["P (MW)", M_P], ["Q (MVAr)", "var(--kt-7c3aed)"]] : [])].map(([t, m, dut]) => (
          <span key={t} className="flex items-center gap-1.5"><span className="h-0 w-4 border-t-2" style={{ borderColor: m, borderStyle: dut ? "dashed" : "solid" }} />{t}</span>
        ))}
      </div>
      <div className="grid gap-x-6 @min-[900px]:grid-cols-2">
        {(coLuoi ? [0, 1, 2] : [0, 1]).map((k) => (
          <div key={k}>
          {/* hai cột: chừa khoảng bằng dải số để trục thời gian hai đồ thị thẳng hàng */}
          {k === 0 && HD > 0 && <svg viewBox={`0 0 ${W} ${HD}`} className="hidden w-full @min-[900px]:block" aria-hidden />}
          {k === 1 && HD > 0 && (
            <svg viewBox={`0 0 ${W} ${HD}`} className="w-full" aria-label="Các mốc bộ giới hạn và sự kiện">
              {mocGh.map((m, i) => { const xx = x(m.t), yy = 8 + tang[i] * 13; return (
                <g key={m.n} className="cursor-default">
                  <title>{`${m.n}. ${dinhGio(m.t)} – ${m.ten}`}</title>
                  <line x1={xx} x2={xx} y1={yy + 6} y2={HD} stroke="var(--kt-fdba74)" strokeDasharray="2 2" />
                  <circle cx={xx} cy={yy} r="6.5" fill="#fff" stroke={MAU_MOC} strokeWidth="1.3" />
                  <text x={xx} y={yy + 3} textAnchor="middle" className="text-[8.5px] font-semibold" fill={MAU_MOC}>{m.n}</text>
                </g>) })}
            </svg>
          )}
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
            {[0, 0.25, 0.5, 0.75, 1].map((f) => <line key={f} x1={L} x2={W - R} y1={TP + f * h} y2={TP + f * h} stroke="var(--kt-e2e8f0)" />)}
            {nhanT.map((t) => <text key={t} x={x(t)} y={H - 6} textAnchor="middle" className="fill-(--chu-nhat) text-[10px]">{dinhGio(t)}</text>)}
            {moc.map((m, i) => (
              <g key={i}>
                <line x1={x(m.t)} x2={x(m.t)} y1={TP} y2={TP + h} stroke={m.gh ? "var(--kt-fdba74)" : "var(--kt-94a3b8)"} strokeDasharray="3 3" />
                {k === 0 && !m.gh && <text x={x(m.t) + 4} y={TP + 12 + hangNhan[i] * 12} className="fill-(--chu-nhat) text-[10px]">{m.ten}</text>}
              </g>
            ))}
            {k === 0 ? (
              <>
                {truc([0, 50, 100, 150], 0, 150, "trai", "var(--kt-64748b)")}
                {/* trục phải kV: 230 kV ngang hàng 100 % */}
                {truc([0, 140, 230, 280], 0, 345, "phai", M_UL)}
                <path d={duong("toc", 0, 150)} fill="none" stroke="var(--kt-64748b)" strokeWidth="1.6" />
                <path d={duong("ul", 0, 345)} fill="none" stroke={M_UL} strokeWidth="1.8" strokeDasharray="5 3" />
                <path d={duong("u", 0, 150)} fill="none" stroke="var(--kt-1d5fbf)" strokeWidth="2" />
              </>
            ) : k === 2 ? (
              <>
                {truc([0, 100, 200], 0, 200, "trai", M_P)}
                {truc([-200, 0, 200], -200, 200, "phai", "var(--kt-7c3aed)")}
                <path d={duong("p", 0, 200)} fill="none" stroke={M_P} strokeWidth="2" />
                <path d={duong("q", -200, 200)} fill="none" stroke="var(--kt-7c3aed)" strokeWidth="1.8" />
              </>
            ) : (
              <>
                {coLuoi ? truc([0, 1000, 2000], 0, ieMax, "trai", M_IE) : truc([0, 500, 1000], 0, 1000, "trai", M_IE)}
                {/* mức nhiệt (1301) và mức trần (1303): vạch đứt nét, số ghi ở lề trái cạnh trục */}
                {coLuoi && [ts.ghIeTh, ts.ghIeMax].map((pt) => { const a = (pt / 100) * ts.ieDm; return a <= ieMax && (
                  <g key={pt}><line x1={L} x2={W - R} y1={yIe(a)} y2={yIe(a)} stroke={M_IE} strokeOpacity="0.45" strokeDasharray="5 3" />
                    <text x={L - 5} y={yIe(a) + 3} textAnchor="end" className="text-[8.5px] font-semibold" fill={M_IE}>{so(a, 0)}</text></g>) })}
                {truc([-ueMax, 0, ueMax], -ueMax, ueMax, "phai", M_UE)}
                <path d={duong("ie", 0, ieMax)} fill="none" stroke={M_IE} strokeWidth="2" />
                {coCau && <path d={duong("c1", 0, ieMax)} fill="none" stroke={M_C1} strokeWidth="1.6" strokeDasharray="5 3" />}
                {coCau && <path d={duong("c2", 0, ieMax)} fill="none" stroke={M_C2} strokeWidth="1.6" strokeDasharray="5 3" />}
                <path d={duong("ue", -ueMax, ueMax)} fill="none" stroke={M_UE} strokeWidth="1.6" />
              </>
            )}
            <line x1={x(s.t)} x2={x(s.t)} y1={TP} y2={TP + h} stroke="var(--kt-0f172a)" strokeWidth="1" />
          </svg>
          </div>
        ))}
      </div>
    </div>
  )
}

function NhatKy({ s }: { s: TrangThaiKT }) {
  const cuoi = useRef<HTMLDivElement>(null)
  useEffect(() => { cuoi.current?.scrollTo({ top: cuoi.current.scrollHeight }) }, [s.nhatKy.length])
  const so_ = soMoc(s.nhatKy)
  return (
    <div ref={cuoi} className="max-h-[260px] space-y-1 overflow-auto px-4 py-2.5 text-[13px]">
      {s.nhatKy.map((d, i) => (
        <div key={i} className="flex items-start gap-2">
          <span className="w-11 shrink-0 font-mono tabular-nums text-(--chu-nhat)">{dinhGio(d.t)}</span>
          <span className={cn("h-5 shrink-0 rounded-full px-2 text-[11px] leading-5", d.noi === "Tủ" ? "bg-amber-100 text-amber-900" : d.noi === "Trung tâm" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-700")}>{d.noi}</span>
          <span className={cn(d.loi && "text-red-700")}>
            {so_[i] > 0 && <span className="mr-1.5 inline-flex size-[18px] items-center justify-center rounded-full border border-orange-500 align-[1px] text-[10px] font-semibold text-orange-600">{so_[i]}</span>}
            {d.nd}
          </span>
        </div>
      ))}
    </div>
  )
}

export function KichTu() {
  const [ts, setTs] = useState<TriSoKT>(MAC_DINH_KT)
  const [loiTai, setLoiTai] = useState<string | null>(null)
  const [tinhHuong, setTinhHuong] = useState<TinhHuong>("bt")
  const [s, setS] = useState<TrangThaiKT>(() => khoiTao(MAC_DINH_KT, "bt"))
  const [dung, setDung] = useState(false)
  const [cd, datCd] = useCheDoMP()
  // F187: âm thanh – tạo khi bật lần đầu; theo dõi trạng thái trước để phát tiếng cạch, bụp, còi
  const [cai, setCai] = useState<CaiAm>(docCaiAm)
  const amRef = useRef<AmThanh | null>(null)
  const sTruoc = useRef<TrangThaiKT | null>(null)
  const doiCai = (c: CaiAm) => {
    setCai(c); luuCaiAm(c)
    if (!amRef.current && (c.may || c.thaoTac)) amRef.current = new AmThanh()
    amRef.current?.moKhoa()
  }
  useEffect(() => {
    // trình duyệt chỉ cho phát tiếng sau một cú bấm: mở khóa ở lần bấm đầu tiên trên trang
    const mo = () => { if (!amRef.current && (cai.may || cai.thaoTac)) amRef.current = new AmThanh(); amRef.current?.moKhoa() }
    document.addEventListener("pointerdown", mo, { once: true })
    return () => document.removeEventListener("pointerdown", mo)
  }, [cai.may, cai.thaoTac])
  useEffect(() => () => { amRef.current?.dong(); amRef.current = null }, [])
  const [nhanh, setNhanh] = useState(1)
  const [the, setThe] = useState<"dt" | "pq" | "dao" | "truot">("dt")
  const [theDuoi, setTheDuoi] = useState<"gh" | "sc">("gh")
  // nút Tạm dừng nổi chỉ hiện khi thanh công cụ (đã có nút Tạm dừng) cuộn khuất, để không che nội dung
  const thanhRef = useRef<HTMLDivElement>(null)
  const [thayThanh, setThayThanh] = useState(true)
  useEffect(() => {
    const el = thanhRef.current
    if (!el) return
    const ob = new IntersectionObserver(([e]) => setThayThanh(e.isIntersecting))
    ob.observe(el)
    return () => ob.disconnect()
  }, [])
  const tsRef = useRef(ts)
  tsRef.current = ts

  useEffect(() => {
    api<TriSoKT>("/kich-tu/tri-so")
      .then((t0) => { const t = { ...MAC_DINH_KT, ...t0 }; setTs(t); setS(khoiTao(t, "bt")) })
      .catch((e: Error) => setLoiTai(e.message))
  }, [])

  // đồng hồ mô phỏng: chạy đúng thời gian thật (×5 khi chạy nhanh, ×0,1 khi chạy chậm trong sự cố ngắn mạch gần)
  useEffect(() => {
    if (dung) return
    let truoc = performance.now()
    const id = window.setInterval(() => {
      const bay = performance.now()
      const dt = Math.min(0.5, (bay - truoc) / 1000) * nhanh
      truoc = bay
      setS((x) => chay(x, dt, tsRef.current))
    }, 100)
    return () => window.clearInterval(id)
  }, [dung, nhanh])

  const lam = useCallback<Lam>((t) => {
    // ngắn mạch gần (F185): diễn biến chưa tới 1 s – chạy chậm ×0,1 ngay từ lúc bấm Bắt đầu, mở thẻ Trượt cực
    if (t.loai === "suKien" && t.ten === "nm78") { setNhanh(0.1); setThe("truot") }
    setS((x) => thaoTac(x, t, tsRef.current))
  }, [])
  // phím cách: tạm dừng / chạy tiếp (như trang Rơ le bảo vệ); không bắt khi đang gõ vào ô
  useEffect(() => {
    const phim = (e: KeyboardEvent) => {
      if (e.code !== "Space") return
      const el = e.target as HTMLElement
      if (el.closest("input, textarea, select, [contenteditable=true]")) return
      e.preventDefault(); setDung((x) => !x)
    }
    window.addEventListener("keydown", phim)
    return () => window.removeEventListener("keydown", phim)
  }, [])
  const lamLai = (th: TinhHuong = tinhHuong) => { setS(khoiTao(ts, th)); setDung(false) }
  const d = den(s, ts)
  // đóng 901 thì tự chuyển sang biểu đồ P–Q, mở 901 thì về đặc tính không tải
  const mc901 = s.mc901
  useEffect(() => { setThe((t) => (t === "truot" ? t : mc901 ? "pq" : "dt")) }, [mc901]) // thẻ Trượt cực giữ tới khi bấm tay
  // bắt đầu sự kiện PSS: tắt chạy nhanh, mở thẻ Dao động P (F175, F176)
  const daoT0 = s.dao?.t0
  useEffect(() => { if (daoT0 != null) { setNhanh(1); setThe("dao") } }, [daoT0])
  // bắt đầu sự cố (đợt 5): tắt chạy nhanh, mở thẻ Xử lý sự cố (F178)
  const scT0 = s.sc?.t0
  const scLoai = s.sc?.loai
  useEffect(() => { if (scT0 != null) { if (scLoai !== "nm78") setNhanh(1); setTheDuoi("sc") } }, [scT0, scLoai])
  // hết chạy chậm: 1 s sau khi 78 cắt 901, hoặc hết 3 s khi máy giữ được đồng bộ (hoặc sự cố không bắt đầu được)
  const gt = s.truot, t78 = gt?.t78
  const hetCham = !gt || s.sc?.loai !== "nm78" || s.sc.t0 !== gt.t0 || s.t - gt.t0 > (t78 != null ? t78 + 1 : 3)
  useEffect(() => { if (hetCham) setNhanh((x) => (x < 1 ? 1 : x)) }, [hetCham])

  useEffect(() => {
    const am = amRef.current
    am?.datCai(cai, dung)
    const p = sTruoc.current; sTruoc.current = s
    if (!am || dung) return
    am.capNhat(s)
    am.coi(s.loi != null || s.baoDong != null)
    if (!p || s.t < p.t) return // vừa làm lại: không phát tiếng thao tác
    for (const k of ["mc901", "fcb", "q13", "q03", "cMoi"] as const) if (p[k] !== s[k]) am.cach(!s[k])
    if ((s.f02A > 0 && p.f02A <= 0) || (s.f02B > 0 && p.f02B <= 0) || (s.xaF02 && !p.xaF02)) am.bup()
  }, [s, dung, cai])
  const nutTo = (
    <div className="flex items-center gap-1 rounded-full bg-card/95 px-1.5 py-1 shadow-md ring-1 ring-slate-300">
      <button type="button" onClick={() => setDung((x) => !x)} title="Phím cách: tạm dừng / chạy tiếp"
        className={cn("flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold", dung ? "bg-amber-400 text-amber-950" : "hover:bg-slate-100")}>
        {dung ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}{dung ? "Chạy tiếp" : "Tạm dừng"}
      </button>
      {([[0.1, "×0,1"], [1, "×1"], [5, "×5"]] as const).map(([v, t]) => (
        <button key={v} type="button" onClick={() => setNhanh(v)} aria-pressed={nhanh === v}
          className={cn("rounded-full px-2.5 py-1 text-[13px]", nhanh === v ? "bg-(--kt-1d5fbf) font-semibold text-white" : "hover:bg-slate-100")}>{t}</button>
      ))}
    </div>
  )
  return (
    <KhungMoPhong cd={cd} className="min-w-0 space-y-3 rounded-xl bg-background p-2 text-foreground">
      {!thayThanh && (dung || s.lenh !== "dung" || s.toc > 0.01) && (
        <button type="button" onClick={() => setDung((x) => !x)} title="Phím cách: tạm dừng / chạy tiếp"
          className={cn("fixed right-2 bottom-2 z-40 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold shadow-md ring-1 transition-colors",
            dung ? "bg-amber-400 text-amber-950 ring-amber-500 hover:bg-amber-300" : "bg-card text-slate-800 ring-slate-300 hover:bg-slate-50")}>
          {dung ? <Play className="size-4 fill-current" /> : <Pause className="size-4 fill-current" />}
          {dung ? "Chạy tiếp" : "Tạm dừng"}
        </button>
      )}
      {loiTai && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" />
          Không tải được trị số kích từ ({loiTai}); đang dùng giá trị gốc.
        </div>
      )}
      {/* thanh công cụ */}
      <div ref={thanhRef} className="flex flex-wrap items-center gap-1.5">
        <NativeSelect value={tinhHuong} onChange={(e) => { const th = e.target.value as TinhHuong; setTinhHuong(th); lam({ loai: "tinhHuong", th }) }} size="sm" className="w-52" title="Tình huống" aria-label="Tình huống">
          <NativeSelectOption value="bt">Bình thường</NativeSelectOption>
          <NativeSelectOption value="duYeu">Từ dư yếu</NativeSelectOption>
          <NativeSelectOption value="matDC">Từ dư yếu, mất nguồn DC</NativeSelectOption>
          <NativeSelectOption value="mt">Mồi từ thất bại</NativeSelectOption>
        </NativeSelect>
        <Button size="sm" variant="outline" onClick={() => setDung((x) => !x)}>{dung ? <><Play /> Tiếp tục</> : <><Pause /> Tạm dừng</>}</Button>
        <Button size="sm" variant="outline" className={cn(nhanh > 1 && "border-(--kt-1d5fbf) bg-(--kt-eef4fc) text-(--kt-1d5fbf) hover:bg-(--kt-e2ecfa)")} aria-pressed={nhanh > 1} onClick={() => setNhanh((x) => (x > 1 ? 1 : 5))}><FastForward /> Nhanh ×5</Button>
        {nhanh < 1 && <Button size="sm" variant="outline" className="border-orange-400 bg-orange-50 text-orange-700 hover:bg-orange-100" onClick={() => setNhanh(1)} title="Bấm để chạy lại tốc độ thường">Chạy chậm ×0,1</Button>}
        <Button size="sm" variant="outline" onClick={() => lamLai()}><RotateCcw /> Làm lại</Button>
        <Popover>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline" aria-label="Âm thanh" title="Âm thanh mô phỏng"
              className={cn((cai.may || cai.thaoTac) && "border-(--kt-1d5fbf) bg-(--kt-eef4fc) text-(--kt-1d5fbf) hover:bg-(--kt-e2ecfa)")}>
              {cai.may || cai.thaoTac ? <Volume2 /> : <VolumeX />}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-60 gap-2 text-[13px]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={cai.may} onChange={(e) => doiCai({ ...cai, may: e.target.checked })} className="size-4 accent-(--kt-1d5fbf)" /> Tiếng máy</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={cai.thaoTac} onChange={(e) => doiCai({ ...cai, thaoTac: e.target.checked })} className="size-4 accent-(--kt-1d5fbf)" /> Thao tác, báo động</label>
            <label className="flex items-center gap-2">Âm lượng
              <input type="range" min={0} max={1} step={0.05} value={cai.vol} onChange={(e) => doiCai({ ...cai, vol: +e.target.value })} className="flex-1 accent-(--kt-1d5fbf)" aria-label="Âm lượng" />
            </label>
          </PopoverContent>
        </Popover>
        <label className="flex h-7 items-center gap-2 rounded-md border border-(--khung-vien) bg-card px-2.5 text-[12.5px]">
          Áp lưới
          <input type="range" min={210} max={245} step={1} value={s.apLuoi} disabled={s.apSK != null} onChange={(e) => lam({ loai: "apLuoi", kv: +e.target.value })}
            onPointerUp={(e) => lam({ loai: "apLuoi", kv: +(e.target as HTMLInputElement).value, ghiLai: true })}
            onKeyUp={(e) => lam({ loai: "apLuoi", kv: +(e.target as HTMLInputElement).value, ghiLai: true })}
            className="w-20 accent-(--kt-1d5fbf)" aria-label="Áp lưới" />
          <span className={cn("w-12 font-mono tabular-nums", s.apSK != null && "font-semibold text-orange-700")}>{Math.round(apHL(s))} kV</span>
        </label>
        <SuKien s={s} lam={lam} />
        <NutSangToi cd={cd} dat={datCd} />
        <span className={cn("ml-auto flex h-7 items-center rounded-md border border-(--khung-vien) bg-card px-2.5 font-mono text-[13.5px] tabular-nums", dung && "text-(--chu-nhat)")}>{dinhGio(s.t)}</span>
      </div>
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3 @min-[1080px]:grid-cols-[minmax(250px,0.8fr)_minmax(0,1.5fr)_minmax(330px,1fr)]">
          {/* hai hàng: sơ đồ | LCP ở trên, diễn biến | đặc tính ở dưới, mép trên hàng dưới thẳng nhau */}
          <div className="@min-[1080px]:row-span-2 flex min-w-0 flex-col"><MayTinhTrungTam s={s} d={d} lam={lam} ts={ts} /></div>
          <Khung ten="Mạch kích từ" phu="theo sơ đồ Đồng Nai 4" phongTo={nutTo}>
            <div className="flex flex-1 items-center justify-center p-2"><SoDoMach s={s} lam={lam} noLoad={d.noLoad} /></div>
          </Khung>
          <Khung ten="Tại tủ kích từ" phu="Bảng LCP">
            <div className="flex flex-1 flex-col justify-center p-3"><BangLCP s={s} d={d} lam={lam} ts={ts} /></div>
          </Khung>
          <Khung ten="Diễn biến theo thời gian" phongTo={nutTo}>
            <div className="@container"><DoThiThoiGian s={s} ts={ts} /></div>
          </Khung>
          <Khung ten={the === "pq" ? "Biểu đồ P–Q" : the === "dao" ? "Dao động công suất P" : the === "truot" ? "Trượt cực – F02, bảo vệ 78" : "Đặc tính không tải H1"} phu={the === "pq" ? "GENERATOR POWER CHART" : the === "dao" ? "quanh lúc nhiễu" : the === "truot" ? "1,5 s đầu" : "thí nghiệm 3/2012"} phongTo={nutTo}>
            <div className="flex gap-1 border-b border-(--khung-vien) px-3 pt-2">
              {([["dt", "Không tải"], ["pq", "P–Q"], ["dao", "Dao động P"], ["truot", "Trượt cực"]] as const).map(([k, t]) => (
                <button key={k} onClick={() => setThe(k)} className={cn("rounded-t-md border border-b-0 px-2 py-1 text-[13px] whitespace-nowrap", the === k ? "border-(--khung-vien) bg-card font-medium text-(--chu)" : "border-transparent text-(--chu-phu) hover:text-(--chu)")}>{t}</button>
              ))}
            </div>
            <div className="p-3">{the === "pq" ? <BieuDoPQ s={s} ts={ts} /> : the === "dao" ? <DaoDongP s={s} ts={ts} /> : the === "truot" ? <TruotCuc s={s} /> : <DoThiDacTinh s={s} ts={ts} />}</div>
          </Khung>
        </div>
      </div>
      <div className="grid gap-3 @min-[1080px]:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)] [@media(min-width:1080px)]:grid-cols-[minmax(0,1.7fr)_minmax(360px,1fr)]">
        <Khung ten="Nhật ký sự kiện"><NhatKy s={s} /></Khung>
        <Khung ten={theDuoi === "sc" ? "Xử lý sự cố" : "Bộ giới hạn"} phu={theDuoi === "sc" ? "chấm từng bước" : "tham số 13xx, 14xx, 15xx, 19xx"}>
          <div className="flex gap-1 border-b border-(--khung-vien) px-3 pt-2">
            {([["gh", "Bộ giới hạn"], ["sc", "Xử lý sự cố"]] as const).map(([k, t]) => (
              <button key={k} onClick={() => setTheDuoi(k)} className={cn("relative rounded-t-md border border-b-0 px-3 py-1 text-[13px]", theDuoi === k ? "border-(--khung-vien) bg-card font-medium text-(--chu)" : "border-transparent text-(--chu-phu) hover:text-(--chu)")}>
                {t}{k === "sc" && s.sc && !s.sc.xong && <span className="absolute right-0.5 top-1 size-1.5 rounded-full bg-red-500" />}
              </button>
            ))}
          </div>
          {theDuoi === "sc" ? <XuLySuCo s={s} lam={lam} /> : <BoGioiHan s={s} ts={ts} lam={lam} />}
        </Khung>
      </div>
    </KhungMoPhong>
  )
}
