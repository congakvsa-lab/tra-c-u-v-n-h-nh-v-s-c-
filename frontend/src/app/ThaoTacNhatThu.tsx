// Trang Thao tác nhất thứ (GĐ36, M15): sơ đồ một sợi toàn Nhà máy Đồng Nai 4 + khung Trạm Đắk Nông,
// thao tác có kiểm tra liên động theo bảng Liên động thiết bị, tô điện, số đo gắn sát thiết bị, nhật ký và cảnh báo.
import { useEffect, useMemo, useRef, useState } from "react"
import { Info, Maximize2, Minimize2, RotateCcw, X } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useLienDong } from "./lienDongData"
import {
  DAY, DOAN_BAO, KHUNG_DK, KHUNG_H, KHUNG_W, MAU, NHANH22, Y22, TB_THEO_ID, TEN_TINH_HUONG, TEN_TU, THIET_BI, TU_TU, Y_TU,
  capCua, coHaiCach, conLuoi, kiemTraBang, kiemTraDakNong, lanDien, nutNoiDat, tenDayDu, tinhSoDo, trangThaiDau,
  type KetQuaLD, type TB, type TT, type TinhHuong, type TrangThai,
} from "./nhatThuDN4"

type Dong = { t: number; tb: string; viec: string; cach?: string; kq: "Thực hiện" | "Bị chặn"; loi?: string[] }
type Chon = { loai: "tb"; id: string } | { loai: "may"; h: "H1" | "H2" } | { loai: "diesel" }

const so = (x: number, n = 1) => x.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n })
const dinhGio = (s: number) => [s / 3600, (s / 60) % 60, s % 60].map((v) => String(Math.floor(v)).padStart(2, "0")).join(":")
const THOI_GIAN_DAO = 3000, THOI_GIAN_DIESEL = 10000

export function ThaoTacNhatThu() {
  const { data: ld, loi: loiLD } = useLienDong()
  const rows = useMemo(() => ld?.dong ?? [], [ld])
  const [th, setTh] = useState<TinhHuong>("bt")
  const [s, setS] = useState<TrangThai>(() => trangThaiDau("bt"))
  const [dangChay, setDangChay] = useState<Record<string, TT>>({})
  const [vuong, setVuong] = useState<string[]>([])
  const [chon, setChon] = useState<Chon | null>(null)
  const [cach, setCach] = useState<"xa" | "tai">("xa")
  const [ketQua, setKetQua] = useState<KetQuaLD | null>(null)
  const [nhatKy, setNhatKy] = useState<Dong[]>([])
  const [canhBao, setCanhBao] = useState<{ t: number; ndung: string }[]>([])
  const [batDau, setBatDau] = useState(() => Date.now())
  const [bayGio, setBayGio] = useState(() => Date.now())
  const [hoi, setHoi] = useState<TinhHuong | null>(null)
  const [toan, setToan] = useState(false)
  const goc = useRef<HTMLDivElement>(null)
  const hen = useRef<number[]>([])

  const giay = Math.max(0, Math.floor((bayGio - batDau) / 1000))
  const co = useMemo(() => lanDien(s), [s])
  const dat = useMemo(() => nutNoiDat(s), [s])
  const sd = useMemo(() => tinhSoDo(s, co), [s, co])

  useEffect(() => { const id = window.setInterval(() => setBayGio(Date.now()), 500); return () => window.clearInterval(id) }, [])
  useEffect(() => {
    const doi = () => setToan(document.fullscreenElement === goc.current && goc.current != null)
    document.addEventListener("fullscreenchange", doi)
    return () => document.removeEventListener("fullscreenchange", doi)
  }, [])

  // cảnh báo: đoạn chuyển từ có điện sang mất điện
  const coTruoc = useRef<Set<string>>(co)
  const giayRef = useRef(giay); giayRef.current = giay
  useEffect(() => {
    const mat = DOAN_BAO.filter(([n]) => coTruoc.current.has(n) && !co.has(n)).map(([, ten]) => `${ten} mất điện`)
    coTruoc.current = co
    if (mat.length) setCanhBao((c) => [...mat.map((ndung) => ({ t: giayRef.current, ndung })), ...c])
  }, [co])
  // tổ máy đang phát mà mất đường ra lưới: máy cắt đầu cực tự cắt, về không tải
  useEffect(() => {
    for (const h of ["H1", "H2"] as const) {
      if (s.may[h] !== "phat" || conLuoi(s, h)) continue
      const mc = h === "H1" ? "901" : "902"
      setS((x) => ({ ...x, tb: { ...x.tb, [mc]: "mo" }, may: { ...x.may, [h]: "khongTai" } }))
      setCanhBao((c) => [{ t: giayRef.current, ndung: `${h}: mất lưới, ${mc} cắt` }, ...c])
    }
  }, [s])

  const ghi = (d: Omit<Dong, "t">) => setNhatKy((n) => [{ t: giayRef.current, ...d }, ...n])

  function datLai(t: TinhHuong) {
    hen.current.forEach((x) => window.clearTimeout(x)); hen.current = []
    const st = trangThaiDau(t)
    coTruoc.current = lanDien(st)
    setTh(t); setS(st); setDangChay({}); setVuong([]); setChon(null); setKetQua(null)
    setNhatKy([]); setCanhBao([]); setBatDau(Date.now()); setBayGio(Date.now())
  }

  function thaoTac(id: string, tt: TT) {
    const t = TB_THEO_ID.get(id)!
    const viec = tt === "dong" ? "Đóng" : "Mở"
    const haiCach = coHaiCach(rows, id)
    const cachGhi = haiCach ? (cach === "xa" ? "Từ xa" : "Tại chỗ") : undefined
    let kq: KetQuaLD = t.khu === "dk" ? kiemTraDakNong(id, tt, s, co) : kiemTraBang(rows, id, tt, haiCach ? cach : "xa", s, co)
    // máy cắt đầu cực: hòa đồng bộ
    const h = id === "901" ? "H1" : id === "902" ? "H2" : null
    if (kq.dat && h && tt === "dong") {
      if (s.may[h] === "dung") kq = { dat: false, loi: [`${h} đang dừng`], vuong: [] }
      else if (!conLuoi(s, h)) kq = { dat: false, loi: ["Không có điện lưới để hòa"], vuong: [] }
    }
    setKetQua(kq)
    if (!kq.dat) {
      setVuong(kq.vuong)
      const x = window.setTimeout(() => setVuong([]), 5000); hen.current.push(x)
      ghi({ tb: tenDayDu(id), viec, cach: cachGhi, kq: "Bị chặn", loi: kq.loi })
      return
    }
    setVuong([])
    ghi({ tb: tenDayDu(id), viec, cach: cachGhi, kq: "Thực hiện" })
    const lam = () => setS((x) => {
      const m = { ...x.may }
      if (h && tt === "dong") m[h] = "phat"
      if (h && tt === "mo" && x.may[h] === "phat") m[h] = "khongTai"
      return { ...x, tb: { ...x.tb, [id]: tt }, may: m }
    })
    if (t.loai === "mc" || t.loai === "fco") { lam(); return }
    setDangChay((d) => ({ ...d, [id]: tt }))
    const x = window.setTimeout(() => { lam(); setDangChay((d) => { const n = { ...d }; delete n[id]; return n }) }, THOI_GIAN_DAO)
    hen.current.push(x)
  }

  function lamMay(h: "H1" | "H2", viec: "khongTai" | "dung") {
    setS((x) => ({ ...x, may: { ...x.may, [h]: viec } }))
    ghi({ tb: h, viec: viec === "khongTai" ? "Lên không tải" : "Dừng máy", kq: "Thực hiện" })
  }
  function lamDiesel(viec: "khoiDong" | "dung") {
    ghi({ tb: "Diesel", viec: viec === "khoiDong" ? "Khởi động" : "Dừng", kq: "Thực hiện" })
    setS((x) => ({ ...x, diesel: viec }))
    if (viec === "khoiDong") {
      const x = window.setTimeout(() => setS((y) => (y.diesel === "khoiDong" ? { ...y, diesel: "chay" } : y)), THOI_GIAN_DIESEL)
      hen.current.push(x)
    }
  }

  const phongTo = () => {
    if (document.fullscreenElement) { void document.exitFullscreen(); return }
    goc.current?.requestFullscreen().catch(() => {})
  }

  const mauNut = (n: string) => (co.has(n) ? MAU.cap[capCua(n)] : MAU.matDien)

  return (
    <div ref={goc} className={cn("flex flex-col gap-2 rounded-xl p-2", toan && "h-screen overflow-hidden rounded-none")} style={{ background: MAU.nen, color: MAU.chu }}>
      {/* thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2 text-[13.5px]">
        <NativeSelect value={th} onChange={(e) => setHoi(e.target.value as TinhHuong)} size="sm" className="w-56 border-[#2b3746] bg-[#1a232e] text-[#e9e4d8]" aria-label="Tình huống ban đầu" title="Tình huống ban đầu">
          {(Object.keys(TEN_TINH_HUONG) as TinhHuong[]).map((k) => <NativeSelectOption key={k} value={k} className="bg-[#1a232e]">{TEN_TINH_HUONG[k]}</NativeSelectOption>)}
        </NativeSelect>
        <NutToi onClick={() => setHoi(th)}><RotateCcw className="size-4" />Làm lại</NutToi>
        <Popover>
          <PopoverTrigger asChild><NutToi><Info className="size-4" />Chú giải</NutToi></PopoverTrigger>
          <PopoverContent className="w-80 border-[#2b3746] bg-[#1a232e] text-[#e9e4d8]"><ChuGiai /></PopoverContent>
        </Popover>
        <NutToi onClick={phongTo} title={toan ? "Thoát toàn màn hình (Esc)" : "Toàn màn hình"}>{toan ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</NutToi>
        {loiLD && <span className="text-[13px]" style={{ color: MAU.canhBao }}>Chưa tải được bảng liên động: {loiLD}</span>}
        {!ld && !loiLD && <span className="text-[13px]" style={{ color: MAU.chuPhu }}>Đang tải bảng liên động…</span>}
        <span className="ml-auto font-mono tabular-nums">F <b className="font-semibold" style={{ color: MAU.mo }}>50,00</b> Hz</span>
        <span className="rounded-md border px-2.5 py-0.5 font-mono tabular-nums" style={{ borderColor: MAU.vien, background: MAU.khung }}>{dinhGio(giay)}</span>
      </div>

      {/* sơ đồ */}
      <div className={cn("relative", toan && "min-h-0 flex-1")}>
        <svg viewBox={`0 0 ${KHUNG_W} ${KHUNG_H}`} className={cn("block w-full select-none", toan && "h-full")} preserveAspectRatio="xMidYMid meet" style={{ fontFamily: "Roboto, sans-serif" }}>
          <style>{`.nhap{animation:nt-nhap .5s steps(2,start) infinite}@keyframes nt-nhap{to{visibility:hidden}}`}</style>
          {/* khung các vùng */}
          <KhungVung x={20} y={14} w={1010} h={340} ten="" />
          <text x={142} y={346} fontSize={12} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>TRẠM 220 kV ĐỒNG NAI 4</text>
          <KhungVung x={KHUNG_DK.x} y={KHUNG_DK.y} w={KHUNG_DK.w} h={KHUNG_DK.h} ten="TRẠM 500 kV ĐẮK NÔNG – phía 220 kV" />
          <Chu x={1392} y={488} t="Xem toàn trạm (đợt sau)" giua nho mo />
          <KhungVung x={236} y={420} w={604} h={420} ten="" />
          <text x={828} y={438} textAnchor="end" fontSize={12} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>TỰ DÙNG 0,4 kV</text>
          <ChoSau x={236} y={850} w={604} h={42} t="Hệ thống điện một chiều · Hệ thống nghịch lưu (đợt sau)" />

          {/* dây */}
          {DAY.map((d, i) => <path key={i} d={d.d} fill="none" stroke={mauNut(d.nut)} strokeWidth={d.day ?? 2} strokeLinecap="round" />)}
          {/* tên thanh cái, đường dây */}
          <NhanSo x={40} y={84} ten="C22" gt={sd.u.C22 ? "230 kV" : "0 kV"} />
          <NhanSo x={796} y={104} ten="C21" gt={sd.u.C21 ? "230 kV" : "0 kV"} />
          <Chu x={1219} y={62} t="C21" /><Chu x={1219} y={92} t="C22" /><Chu x={1219} y={392} t="C29" />
          <Chu x={XB(279)} y={58} t="279 · ĐZ 273" giua dam /><Chu x={XB(278)} y={58} t="278 · ĐZ 274" giua dam />
          <Chu x={990} y={30} t="ĐZ 273 · 11,4 km" dam /><Chu x={990} y={182} t="ĐZ 274 · 11,4 km" dam />
          <SoDuongDay x={990} y={48} gt={sd.dz["273"]} ten="ĐZ 273" />
          <SoDuongDay x={990} y={200} gt={sd.dz["274"]} ten="ĐZ 274" />
          {/* tổ máy */}
          <NhanSo x={142} y={512} ten="" gt={sd.u.U2 ? "15,75 kV" : "0 kV"} />
          <NhanSo x={902} y={512} ten="" gt={sd.u.U1 ? "15,75 kV" : "0 kV"} />
          <SoMba x={142} y={445} ten="T2" gt={sd.mba.T2} />
          <SoMba x={902} y={445} ten="T1" gt={sd.mba.T1} />
          <MayPhat x={120} y={810} h="H2" s={s} sd={sd} mau={mauNut("nH2")} onClick={() => { setChon({ loai: "may", h: "H2" }); setKetQua(null) }} />
          <MayPhat x={880} y={810} h="H1" s={s} sd={sd} mau={mauNut("nH1")} onClick={() => { setChon({ loai: "may", h: "H1" }); setKetQua(null) }} />
          {/* tự dùng */}
          <NhanSo x={312} y={632} ten="TC II" gt={sd.u.TCII ? "0,4 kV" : "0 kV"} />
          <NhanSo x={600} y={632} ten="TC I" gt={sd.u.TCI ? "0,4 kV" : "0 kV"} />
          <NhanSo x={358} y={566} ten="TC III" gt={sd.u.TCIII ? "0,4 kV" : "0 kV"} />
          {TU_TU.map((x, i) => {
            const n = `P_${TEN_TU[i]}`
            return (
              <g key={x}>
                <rect x={x - 32} y={Y_TU} width={64} height={36} rx={4} fill={MAU.khung} stroke={mauNut(n)} strokeWidth={1.6} />
                <text x={x} y={Y_TU + 23} textAnchor="middle" fontSize={13} fontWeight={600} fill={co.has(n) ? MAU.chu : MAU.matDien}>{TEN_TU[i]}</text>
              </g>
            )
          })}
          <g className="cursor-pointer" onClick={() => { setChon({ loai: "diesel" }); setKetQua(null) }}>
            <title>{`Diesel – ${s.diesel === "chay" ? "Đang chạy" : s.diesel === "khoiDong" ? "Đang khởi động" : "Dừng"}`}</title>
            <circle cx={475} cy={488} r={17} fill={MAU.nen} stroke={mauNut("DIESEL")} strokeWidth={2} className={s.diesel === "khoiDong" ? "nhap" : undefined} />
            <text x={475} y={493} textAnchor="middle" fontSize={13} fontWeight={600} fill={mauNut("DIESEL")}>G</text>
            <text x={452} y={493} textAnchor="end" fontSize={12} fill={MAU.chu}>Diesel</text>
          </g>
          <Chu x={540} y={407} t="ĐZ 22 kV" nho />
          <text x={1590} y={Y22 + 20} textAnchor="end" fontSize={12} fontWeight={600} fill={MAU.chu}>22 kV Đắk Nông ◀</text>
          {NHANH22.map(({ x, ma, tai }) => {
            const n = `f${ma}l`
            return (
              <g key={ma}>
                <rect x={x - 58} y={Y22 + 180} width={116} height={32} rx={4} fill={MAU.khung} stroke={mauNut(n)} strokeWidth={1.6} />
                <text x={x} y={Y22 + 200} textAnchor="middle" fontSize={12} fontWeight={600} fill={co.has(n) ? MAU.chu : MAU.matDien}>{tai}</text>
              </g>
            )
          })}
          <g>
            <title>Diesel đập tràn</title>
            <circle cx={NHANH22[3].x + 30} cy={Y22 + 123} r={12} fill={MAU.nen} stroke={MAU.matDien} strokeWidth={1.8} />
            <text x={NHANH22[3].x + 30} y={Y22 + 127} textAnchor="middle" fontSize={11} fontWeight={600} fill={MAU.matDien}>G</text>
            <text x={NHANH22[3].x + 47} y={Y22 + 127} fontSize={11.5} fill={MAU.chu}>Diesel</text>
          </g>
          {/* thiết bị */}
          {THIET_BI.map((t) => (
            <KyHieu key={t.id} t={t} tt={s.tb[t.id]} chay={dangChay[t.id] != null} vuong={vuong.includes(t.id)} chon={chon?.loai === "tb" && chon.id === t.id}
              mauA={mauNut(t.a)} mauB={t.b ? mauNut(t.b) : MAU.matDien} datNut={dat.has(t.a)}
              onClick={t.loai === "mba" ? undefined : () => { setChon({ loai: "tb", id: t.id }); setKetQua(null); setCach("xa") }} />
          ))}
        </svg>
        {chon && (
          <KhungNho chon={chon} s={s} onDong={() => { setChon(null); setKetQua(null) }}>
            {chon.loai === "tb" && (
              <KhungTB id={chon.id} tt={s.tb[chon.id]} chay={dangChay[chon.id]} haiCach={coHaiCach(rows, chon.id)} cach={cach} setCach={setCach}
                ketQua={ketQua} onLam={(tt) => thaoTac(chon.id, tt)} />
            )}
            {chon.loai === "may" && <KhungMay h={chon.h} s={s} setP={(p) => setS((x) => ({ ...x, p: { ...x.p, [chon.h]: p } }))} onLam={(v) => lamMay(chon.h, v)} />}
            {chon.loai === "diesel" && <KhungDiesel s={s} onLam={lamDiesel} />}
          </KhungNho>
        )}
      </div>

      {/* nhật ký | cảnh báo */}
      <div className={cn("grid gap-2 text-[13px] md:grid-cols-[3fr_2fr]", toan ? "h-32" : "h-40")}>
        <Bang ten="Nhật ký thao tác">
          {nhatKy.length === 0 && <div style={{ color: MAU.chuPhu }}>Chưa có thao tác.</div>}
          {nhatKy.map((d, i) => (
            <div key={i} className="flex gap-2">
              <span className="w-16 shrink-0 font-mono tabular-nums" style={{ color: MAU.chuPhu }}>{dinhGio(d.t)}</span>
              <span className="min-w-0">
                {d.tb} – {d.viec}{d.cach ? ` – ${d.cach}` : ""} – <b className="font-semibold" style={{ color: d.kq === "Bị chặn" ? MAU.dong : MAU.mo }}>{d.kq}</b>
                {d.loi && <span style={{ color: MAU.chuPhu }}>: {d.loi.join("; ")}</span>}
              </span>
            </div>
          ))}
        </Bang>
        <Bang ten="Cảnh báo">
          {canhBao.length === 0 && <div style={{ color: MAU.chuPhu }}>Không có cảnh báo.</div>}
          {canhBao.map((c, i) => (
            <div key={i} className="flex gap-2">
              <span className="w-16 shrink-0 font-mono tabular-nums" style={{ color: MAU.chuPhu }}>{dinhGio(c.t)}</span>
              <span style={{ color: MAU.canhBao }}>{c.ndung}</span>
            </div>
          ))}
        </Bang>
      </div>

      <AlertDialog open={hoi != null} onOpenChange={(o) => !o && setHoi(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{hoi === th ? "Làm lại từ đầu?" : `Chuyển sang "${hoi ? TEN_TINH_HUONG[hoi] : ""}"?`}</AlertDialogTitle>
            <AlertDialogDescription>Sơ đồ về trạng thái ban đầu của tình huống, nhật ký và cảnh báo bị xóa.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Thôi</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (hoi) datLai(hoi); setHoi(null) }}>Đồng ý</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

const XB = (n: 279 | 278) => (n === 279 ? 1310 : 1470)

function NutToi({ children, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} className={cn("inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 hover:brightness-125 disabled:opacity-40", className)}
      style={{ borderColor: MAU.vien, background: MAU.khung, color: MAU.chu }}>{children}</button>
  )
}

function Bang({ ten, children }: { ten: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-col rounded-lg border" style={{ borderColor: MAU.vien, background: MAU.khung }}>
      <div className="border-b px-3 py-1 text-[13px] font-semibold" style={{ borderColor: MAU.vien, color: MAU.chuPhu }}>{ten}</div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-auto px-3 py-1.5">{children}</div>
    </div>
  )
}

function KhungVung({ x, y, w, h, ten }: { x: number; y: number; w: number; h: number; ten: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={MAU.khung} fillOpacity={0.45} stroke={MAU.vien} />
      <text x={x + 12} y={y + 18} textAnchor="start" fontSize={12} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>{ten}</text>
    </g>
  )
}

function Chu({ x, y, t, giua, dam, nho, mo }: { x: number; y: number; t: string; giua?: boolean; dam?: boolean; nho?: boolean; mo?: boolean }) {
  return <text x={x} y={y} textAnchor={giua ? "middle" : "start"} fontSize={nho ? 11.5 : 13} fontWeight={dam ? 600 : 400} fill={mo ? MAU.matDien : MAU.chu}>{t}</text>
}

function ChoSau({ x, y, w, h, t }: { x: number; y: number; w: number; h: number; t: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill="none" stroke={MAU.vien} strokeDasharray="5 4" />
      <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={12} fill={MAU.matDien}>{t}</text>
    </g>
  )
}

function NhanSo({ x, y, ten, gt }: { x: number; y: number; ten: string; gt: string }) {
  return (
    <text x={x} y={y} fontSize={12.5} fill={MAU.chu}>
      {ten && <tspan fontWeight={600}>{ten} </tspan>}
      <tspan fontFamily="JetBrains Mono, monospace" fontSize={11.5} fill={MAU.chuPhu}>{gt}</tspan>
    </text>
  )
}

function SoDuongDay({ x, y, gt, ten }: { x: number; y: number; ten: string; gt: { u: number; p: number; q: number } }) {
  const tx = `${so(gt.u, 0)} kV  ${so(gt.p)} MW${gt.p > 0 ? "  ▶" : ""}`
  return (
    <g>
      <title>{ten}</title>
      <rect x={x - 4} y={y - 12} width={124} height={16} rx={3} fill={MAU.nen} fillOpacity={0.9} />
      <text x={x} y={y} fontSize={11.5} fontFamily="JetBrains Mono, monospace" fill={gt.u ? MAU.chu : MAU.matDien}>{tx}</text>
    </g>
  )
}

function SoMba({ x, y, ten, gt }: { x: number; y: number; ten: string; gt: { p: number; q: number } }) {
  return (
    <text x={x} y={y} fontSize={12.5} fill={MAU.chu}>
      <tspan fontWeight={600}>{ten}</tspan>
      <tspan x={x} dy={16} fontFamily="JetBrains Mono, monospace" fontSize={11.5} fill={MAU.chuPhu}>{`${so(gt.p)} MW`}</tspan>
    </text>
  )
}

function MayPhat({ x, y, h, s, sd, mau, onClick }: { x: number; y: number; h: "H1" | "H2"; s: TrangThai; sd: ReturnType<typeof tinhSoDo>; mau: string; onClick: () => void }) {
  const tt = s.may[h], m = sd.may[h]
  const ten = tt === "phat" ? "Đang phát" : tt === "khongTai" ? "Không tải" : "Dừng"
  return (
    <g className="cursor-pointer" onClick={onClick}>
      <title>{`${h} – ${ten}`}</title>
      <circle cx={x} cy={y} r={24} fill={MAU.nen} stroke={mau} strokeWidth={2.5} />
      <path d={`M${x - 12} ${y} q6 -10 12 0 t12 0`} fill="none" stroke={mau} strokeWidth={2.2} />
      <text x={x} y={y + 42} textAnchor="middle" fontSize={15} fontWeight={600} fill={MAU.chu}>{h} <tspan fontSize={12} fontWeight={400} fill={tt === "phat" ? MAU.dong : tt === "khongTai" ? MAU.canhBao : MAU.chuPhu}>{ten}</tspan></text>
      <text x={x} y={y + 58} textAnchor="middle" fontSize={11.5} fontFamily="JetBrains Mono, monospace" fill={MAU.chuPhu}>{`${so(m.u, 2)} kV · ${so(m.i, 0)} A`}</text>
      <text x={x} y={y + 73} textAnchor="middle" fontSize={11.5} fontFamily="JetBrains Mono, monospace" fill={MAU.chuPhu}>{`${so(m.p)} MW`}</text>
    </g>
  )
}

/** Ký hiệu thiết bị: máy cắt ô vuông, dao cách ly / dao nối đất vòng tròn có vạch; đỏ = đóng, xanh lá = mở */
function KyHieu({ t, tt, chay, vuong, chon, mauA, mauB, datNut, onClick }: {
  t: TB; tt: TT | undefined; chay: boolean; vuong: boolean; chon: boolean; mauA: string; mauB: string; datNut: boolean; onClick?: () => void
}) {
  const mauTT = tt === "dong" ? MAU.dong : MAU.mo
  const ten = `${tenDayDu(t.id)} – ${tt === "dong" ? "Đóng" : "Mở"}`
  if (t.loai === "mba") {
    const r = t.nho ? 10 : 15, d = t.nho ? 7 : 11
    const [c1, c2] = t.ngang ? [[t.x + d, t.y], [t.x - d, t.y]] : [[t.x, t.y - d], [t.x, t.y + d]]
    return (
      <g>
        <title>{t.id}</title>
        <circle cx={c1[0]} cy={c1[1]} r={r} fill="none" stroke={mauA} strokeWidth={2} />
        <circle cx={c2[0]} cy={c2[1]} r={r} fill="none" stroke={mauB} strokeWidth={2} />
        {!t.ngang && <text x={t.x + (t.nho ? 16 : 22)} y={t.y + 4} fontSize={t.nho ? 12 : 13} fontWeight={600} fill={MAU.chu}>{t.nho ? t.id : ""}</text>}
        {t.ngang && <text x={t.x} y={t.y - 16} textAnchor="middle" fontSize={11.5} fill={MAU.chu}>{t.id}</text>}
      </g>
    )
  }
  const nhap = chay ? "nhap" : undefined
  let x = t.x, y = t.y
  let nhanh: React.ReactNode = null
  if (t.loai === "dtd") {
    const [dx, dy] = { t: [-1, 0], p: [1, 0], tr: [0, -1], d: [0, 1] }[t.nhanh ?? "t"]
    x = t.x + dx * 15; y = t.y + dy * 15
    const ex = t.x + dx * 27, ey = t.y + dy * 27
    const doc = dx !== 0 // dây nhánh nằm ngang thì vạch đất đứng
    const mauDat = tt === "dong" ? MAU.dat : MAU.matDien
    nhanh = (
      <g>
        <line x1={t.x} y1={t.y} x2={x} y2={y} stroke={mauA} strokeWidth={1.6} />
        <line x1={x + dx * 8} y1={y + dy * 8} x2={ex} y2={ey} stroke={tt === "dong" && datNut ? MAU.dat : MAU.matDien} strokeWidth={1.6} />
        {[6, 4, 2].map((l, i) => {
          const px = ex + dx * i * 3, py = ey + dy * i * 3
          return doc ? <line key={i} x1={px} y1={py - l} x2={px} y2={py + l} stroke={mauDat} strokeWidth={1.6} />
            : <line key={i} x1={px - l} y1={py} x2={px + l} y2={py} stroke={mauDat} strokeWidth={1.6} />
        })}
      </g>
    )
  }
  // vạch trong vòng tròn: dọc theo dây = đóng, ngang dây = mở
  const theoDay = t.loai === "dtd" ? (t.nhanh === "t" || t.nhanh === "p") : !!t.ngang
  const vachNgang = tt === "dong" ? theoDay : !theoDay
  const ma = t.nho ? 5 : 7
  // vị trí tên
  const ben = t.nhan ?? (t.loai === "dtd" ? (t.nhanh === "tr" ? "tr" : t.nhanh === "d" ? "d" : t.nhanh === "p" ? "p" : "t") : "p")
  const lechDat = t.loai === "dtd" ? 22 : 0
  const nhan = {
    p: { x: x + (t.loai === "mc" ? 14 : 13) + (t.loai === "dtd" && t.nhanh === "p" ? lechDat : 0), y: y + 4, a: "start" as const },
    t: { x: x - (t.loai === "mc" ? 14 : 13) - (t.loai === "dtd" && t.nhanh === "t" ? lechDat : 0), y: y + 4, a: "end" as const },
    tr: { x, y: y - (t.loai === "dtd" && t.nhanh === "tr" ? 26 : 13), a: "middle" as const },
    d: { x, y: y + (t.loai === "dtd" && t.nhanh === "d" ? 40 : 22), a: "middle" as const },
  }[ben]
  return (
    <g className={onClick ? "cursor-pointer" : undefined} onClick={onClick}>
      <title>{ten}</title>
      {nhanh}
      {/* vùng bấm rộng hơn ký hiệu */}
      <rect x={x - 11} y={y - 11} width={22} height={22} fill="transparent" />
      {t.loai === "fco"
        ? (
          // cầu chì tự rơi: đóng = thân nằm dọc theo dây (tô đỏ), mở = thân rơi nghiêng (viền xanh)
          <g transform={`translate(${x} ${y}) rotate(${t.ngang ? 90 : 0})`}>
            <rect x={-8} y={-11} width={16} height={22} fill={MAU.nen} />
            <circle cx={0} cy={-10} r={1.8} fill={mauTT} />
            {tt === "dong"
              ? <rect x={-3.5} y={-9} width={7} height={18} rx={1.5} fill={mauTT} />
              : <rect x={-3.5} y={-9} width={7} height={18} rx={1.5} fill="none" stroke={mauTT} strokeWidth={1.6} transform="rotate(-35 0 -9)" />}
          </g>
        )
        : t.loai === "mc"
        ? <rect x={x - ma} y={y - ma} width={ma * 2} height={ma * 2} fill={mauTT} className={nhap} />
        : (
          <g className={nhap}>
            <circle cx={x} cy={y} r={7.5} fill={MAU.nen} stroke={mauTT} strokeWidth={1.8} />
            {vachNgang ? <line x1={x - 7.5} y1={y} x2={x + 7.5} y2={y} stroke={mauTT} strokeWidth={1.8} /> : <line x1={x} y1={y - 7.5} x2={x} y2={y + 7.5} stroke={mauTT} strokeWidth={1.8} />}
          </g>
        )}
      {(vuong || chon) && <rect x={x - 11} y={y - 11} width={22} height={22} rx={3} fill="none" stroke={vuong ? MAU.dong : MAU.chu} strokeWidth={vuong ? 2.2 : 1.2} strokeDasharray={chon && !vuong ? "3 2" : undefined} className={vuong ? "nhap" : undefined} />}
      {!t.anNhan && <text x={nhan.x} y={nhan.y} textAnchor={nhan.a} fontSize={t.loai === "mc" && !t.nho ? 13.5 : 11.5} fontWeight={t.loai === "mc" && !t.nho ? 600 : 400} fill={MAU.chu}>{t.id}</text>}
    </g>
  )
}

/** Khung nhỏ cạnh thiết bị (đặt theo tọa độ sơ đồ, quy ra phần trăm) */
function KhungNho({ chon, s, onDong, children }: { chon: Chon; s: TrangThai; onDong: () => void; children: React.ReactNode }) {
  void s
  const [x, y] = chon.loai === "tb" ? [TB_THEO_ID.get(chon.id)!.x, TB_THEO_ID.get(chon.id)!.y] : chon.loai === "may" ? [chon.h === "H1" ? 880 : 120, 810] : [475, 488]
  const phai = x < KHUNG_W * 0.62
  const duoi = y < KHUNG_H * 0.55
  return (
    <div className="absolute z-10 w-64 rounded-lg border p-3 text-[13px] shadow-xl"
      style={{
        borderColor: MAU.vien, background: "#202b38", color: MAU.chu,
        left: phai ? `calc(${(x / KHUNG_W) * 100}% + 18px)` : undefined, right: phai ? undefined : `calc(${100 - (x / KHUNG_W) * 100}% + 18px)`,
        top: duoi ? `${(y / KHUNG_H) * 100}%` : undefined, bottom: duoi ? undefined : `${100 - (y / KHUNG_H) * 100}%`,
      }}>
      <button type="button" onClick={onDong} aria-label="Đóng khung" className="absolute right-2 top-2 rounded p-0.5 hover:bg-white/10"><X className="size-4" /></button>
      {children}
    </div>
  )
}

function KhungTB({ id, tt, chay, haiCach, cach, setCach, ketQua, onLam }: {
  id: string; tt: TT; chay: TT | undefined; haiCach: boolean; cach: "xa" | "tai"; setCach: (c: "xa" | "tai") => void; ketQua: KetQuaLD | null; onLam: (tt: TT) => void
}) {
  const ttMoi: TT = tt === "dong" ? "mo" : "dong"
  return (
    <div className="space-y-2">
      <div className="pr-6 text-[15px] font-semibold">{tenDayDu(id)}</div>
      <div>Trạng thái: <b className="font-semibold" style={{ color: tt === "dong" ? MAU.dong : MAU.mo }}>{tt === "dong" ? "Đóng" : "Mở"}</b>
        {chay && <span style={{ color: MAU.canhBao }}> · đang {chay === "dong" ? "đóng" : "mở"}…</span>}</div>
      {haiCach && (
        <div className="flex gap-1">
          {(["xa", "tai"] as const).map((c) => (
            <button key={c} type="button" onClick={() => setCach(c)} className="rounded-md border px-2 py-0.5"
              style={{ borderColor: cach === c ? MAU.chu : MAU.vien, background: cach === c ? "#2f3d4f" : "transparent" }}>{c === "xa" ? "Từ xa" : "Tại chỗ"}</button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        {(["dong", "mo"] as const).map((v) => (
          <button key={v} type="button" disabled={v !== ttMoi || !!chay} onClick={() => onLam(v)}
            className="flex-1 rounded-md px-3 py-1.5 font-semibold text-white disabled:opacity-30"
            style={{ background: v === "dong" ? "#b91c1c" : "#15803d" }}>{v === "dong" ? "Đóng" : "Mở"}</button>
        ))}
      </div>
      {ketQua && !ketQua.dat && (
        <div className="rounded-md border p-2" style={{ borderColor: MAU.dong, background: "#3a1d22" }}>
          <div className="font-semibold" style={{ color: "#fca5a5" }}>Bị chặn – điều kiện chưa thỏa:</div>
          <ul className="mt-1 list-disc pl-4">{ketQua.loi.map((l) => <li key={l}>{l}</li>)}</ul>
        </div>
      )}
      {ketQua?.dat && <div style={{ color: MAU.mo }}>Đạt liên động.</div>}
    </div>
  )
}

function KhungMay({ h, s, setP, onLam }: { h: "H1" | "H2"; s: TrangThai; setP: (p: number) => void; onLam: (v: "khongTai" | "dung") => void }) {
  const tt = s.may[h], mc = h === "H1" ? "901" : "902"
  const mcDong = s.tb[mc] === "dong"
  return (
    <div className="space-y-2">
      <div className="pr-6 text-[15px] font-semibold">Tổ máy {h}</div>
      <div>Trạng thái: <b className="font-semibold">{tt === "phat" ? "Đang phát" : tt === "khongTai" ? "Không tải" : "Dừng"}</b></div>
      {tt === "phat" && (
        <label className="flex items-center gap-2">P đặt
          <input type="number" min={0} max={170} step={5} value={s.p[h]} onChange={(e) => setP(Math.max(0, Math.min(170, Number(e.target.value) || 0)))}
            className="w-20 rounded border bg-transparent px-1.5 py-0.5 text-right font-mono" style={{ borderColor: MAU.vien }} /> MW
        </label>
      )}
      <div className="flex gap-2">
        <button type="button" disabled={tt !== "dung"} onClick={() => onLam("khongTai")} className="flex-1 rounded-md border px-2 py-1.5 disabled:opacity-30" style={{ borderColor: MAU.vien }}>Lên không tải</button>
        <button type="button" disabled={tt !== "khongTai" || mcDong} onClick={() => onLam("dung")} className="flex-1 rounded-md border px-2 py-1.5 disabled:opacity-30" style={{ borderColor: MAU.vien }}>Dừng máy</button>
      </div>
      {tt === "phat" && <div style={{ color: MAU.chuPhu }}>Mở MC {mc} trước khi dừng máy.</div>}
      {tt === "khongTai" && <div style={{ color: MAU.chuPhu }}>Đóng MC {mc} để hòa lưới.</div>}
      <a href="#kich-tu" className="block underline" style={{ color: MAU.cap["500"] }}>Mở trang Hệ thống kích từ</a>
    </div>
  )
}

function KhungDiesel({ s, onLam }: { s: TrangThai; onLam: (v: "khoiDong" | "dung") => void }) {
  return (
    <div className="space-y-2">
      <div className="pr-6 text-[15px] font-semibold">Máy phát diesel</div>
      <div>Trạng thái: <b className="font-semibold">{s.diesel === "chay" ? "Đang chạy" : s.diesel === "khoiDong" ? "Đang khởi động…" : "Dừng"}</b></div>
      <div className="flex gap-2">
        <button type="button" disabled={s.diesel !== "dung"} onClick={() => onLam("khoiDong")} className="flex-1 rounded-md border px-2 py-1.5 disabled:opacity-30" style={{ borderColor: MAU.vien }}>Khởi động</button>
        <button type="button" disabled={s.diesel === "dung"} onClick={() => onLam("dung")} className="flex-1 rounded-md border px-2 py-1.5 disabled:opacity-30" style={{ borderColor: MAU.vien }}>Dừng</button>
      </div>
    </div>
  )
}

function ChuGiai() {
  const dong = (mau: string, ten: string) => (
    <div className="flex items-center gap-2"><span className="h-1 w-6 rounded" style={{ background: mau }} />{ten}</div>
  )
  return (
    <div className="space-y-2 text-[13px]">
      <div className="font-semibold">Ký hiệu</div>
      <div className="flex items-center gap-2"><span className="size-3" style={{ background: MAU.dong }} />Máy cắt đóng <span className="ml-3 size-3" style={{ background: MAU.mo }} />Máy cắt mở</div>
      <div className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="-9 -9 18 18"><circle r="7" fill="none" stroke={MAU.dong} strokeWidth="1.8" /><line x1="0" y1="-7" x2="0" y2="7" stroke={MAU.dong} strokeWidth="1.8" /></svg>Dao đóng (vạch dọc theo dây)
      </div>
      <div className="flex items-center gap-2">
        <svg width="18" height="18" viewBox="-9 -9 18 18"><circle r="7" fill="none" stroke={MAU.mo} strokeWidth="1.8" /><line x1="-7" y1="0" x2="7" y2="0" stroke={MAU.mo} strokeWidth="1.8" /></svg>Dao mở (vạch ngang dây)
      </div>
      <div className="flex items-center gap-2"><span className="h-1 w-6 rounded" style={{ background: MAU.dat }} />Đang nối đất</div>
      <div className="pt-1 font-semibold">Màu dây khi có điện</div>
      {dong(MAU.cap["500"], "500 kV")}{dong(MAU.cap["220"], "220 kV")}{dong(MAU.cap["22"], "35 kV, 22 kV")}{dong(MAU.cap["15"], "15,75 kV")}{dong(MAU.cap["04"], "0,4 kV")}{dong(MAU.matDien, "Mất điện")}
    </div>
  )
}
