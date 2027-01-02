// Trang Thao tác nhất thứ (GĐ36, M15): sơ đồ một sợi toàn Nhà máy Đồng Nai 4 + khung Trạm Đắk Nông,
// thao tác có kiểm tra liên động theo bảng Liên động thiết bị, tô điện, số đo gắn sát thiết bị, nhật ký và cảnh báo.
import { useEffect, useMemo, useRef, useState } from "react"
import { Info, Maximize2, Minimize2, RotateCcw, X } from "lucide-react"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { NutSangToi, useCheDoMP } from "./mpGiaoDien"
import { soMayCat } from "./amMayCat"
import { useLienDong } from "./lienDongData"
import {
  DAY, DOAN_BAO, DS_TU, Y_MP, Y_TE, KHUNG_DK, KHUNG_H, KHUNG_W, MAU, NHANH22, Y22, TB_THEO_ID, TEN_TINH_HUONG, TEN_TU, THIET_BI, TU_TU, Y_TU,
  capCua, coHaiCach, conLuoi, kiemTraBang, kiemTraDakNong, lanDien, nutNoiDat, tenDayDu, trangThaiDau, TEN_TT_MAY,
  type KetQuaLD, type TB, type TUVe, laTUPhanAp, TU_PA, type TT, type TinhHuong, type TrangThai,
} from "./nhatThuDN4"

type Dong = { t: number; tb: string; viec: string; cach?: string; kq: "Thực hiện" | "Bị chặn"; loi?: string[] }
type Chon = { loai: "tb"; id: string } | { loai: "may"; h: "H1" | "H2" } | { loai: "diesel" }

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
  const [ketQua, setKetQua] = useState<{ id: string; tt: TT; kq: KetQuaLD } | null>(null)
  const [nhatKy, setNhatKy] = useState<Dong[]>([])
  const [canhBao, setCanhBao] = useState<{ t: number; ndung: string }[]>([])
  const [batDau, setBatDau] = useState(() => Date.now())
  const [bayGio, setBayGio] = useState(() => Date.now())
  const [hoi, setHoi] = useState<TinhHuong | null>(null)
  const [toan, setToan] = useState(false)
  const goc = useRef<HTMLDivElement>(null)
  const [cd, datCd] = useCheDoMP()
  const hen = useRef<number[]>([])

  const giay = Math.max(0, Math.floor((bayGio - batDau) / 1000))
  const co = useMemo(() => lanDien(s), [s])
  const dat = useMemo(() => nutNoiDat(s), [s])

  useEffect(() => { const id = window.setInterval(() => setBayGio(Date.now()), 500); return () => window.clearInterval(id) }, [])
  useEffect(() => {
    const doi = () => setToan(document.fullscreenElement === goc.current && goc.current != null)
    document.addEventListener("fullscreenchange", doi)
    return () => document.removeEventListener("fullscreenchange", doi)
  }, [])

  // tiếng máy cắt: máy cắt (kể cả áp tô mát tủ tự dùng) vừa đổi trạng thái; dao cách ly, cầu chì không kêu
  const mcTruoc = useRef<Set<string> | null>(null)
  useEffect(() => {
    const nay = new Set(Object.entries(s.tb).filter(([id, v]) => v === "mo" && TB_THEO_ID.get(id)?.loai === "mc").map(([id]) => id))
    soMayCat(mcTruoc.current, nay); mcTruoc.current = nay
  }, [s.tb])

  // cảnh báo: đoạn chuyển từ có điện sang mất điện
  const coTruoc = useRef<Set<string>>(co)
  const giayRef = useRef(giay); giayRef.current = giay
  useEffect(() => {
    const mat = DOAN_BAO.filter(([n]) => coTruoc.current.has(n) && !co.has(n)).map(([, ten]) => `${ten} mất điện`)
    coTruoc.current = co
    if (mat.length) setCanhBao((c) => [...mat.map((ndung) => ({ t: giayRef.current, ndung })), ...c])
  }, [co])
  // tổ máy đang phát mà mất đường ra lưới: máy cắt đầu cực tự cắt, tổ máy dừng
  useEffect(() => {
    for (const h of ["H1", "H2"] as const) {
      if (s.may[h] !== "phat" || conLuoi(s, h)) continue
      const mc = h === "H1" ? "901" : "902"
      setS((x) => ({ ...x, tb: { ...x.tb, [mc]: "mo" }, may: { ...x.may, [h]: "dung" } }))
      setCanhBao((c) => [{ t: giayRef.current, ndung: `${h}: mất lưới, ${mc} cắt, tổ máy dừng` }, ...c])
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
      if (s.may[h] === "dung" || s.may[h] === "suaChua") kq = { dat: false, loi: [`${h} ${s.may[h] === "dung" ? "đang dừng" : "đang sửa chữa"}`], vuong: [] }
      else if (!conLuoi(s, h)) kq = { dat: false, loi: ["Không có điện lưới để hòa"], vuong: [] }
    }
    setKetQua({ id, tt, kq })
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
      // mở máy cắt đầu cực khi đang phát: tổ máy dừng (người dùng chốt 31/12/2026)
      if (h && tt === "mo" && x.may[h] === "phat") m[h] = "dung"
      return { ...x, tb: { ...x.tb, [id]: tt }, may: m }
    })
    if (t.loai === "mc" || t.loai === "fco") { lam(); return }
    setDangChay((d) => ({ ...d, [id]: tt }))
    const x = window.setTimeout(() => { lam(); setDangChay((d) => { const n = { ...d }; delete n[id]; return n }) }, THOI_GIAN_DAO)
    hen.current.push(x)
  }

  function lamMay(h: "H1" | "H2", viec: "khongTai" | "dung" | "suaChua") {
    setS((x) => ({ ...x, may: { ...x.may, [h]: viec } }))
    ghi({ tb: h, viec: viec === "khongTai" ? "Lên không tải" : viec === "dung" ? "Dừng máy" : "Đưa vào sửa chữa", kq: "Thực hiện" })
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
    <div ref={goc} className={cn("mp-khung flex flex-col gap-2 rounded-xl p-2", cd === "toi" && "mp-toi dark", toan && "h-screen overflow-hidden rounded-none")} style={{ background: MAU.nen, color: MAU.chu }}>
      {/* thanh công cụ */}
      <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
        <NativeSelect value={th} onChange={(e) => setHoi(e.target.value as TinhHuong)} size="sm" className="w-52 bg-card text-[12.5px]" aria-label="Tình huống ban đầu" title="Tình huống ban đầu">
          {(Object.keys(TEN_TINH_HUONG) as TinhHuong[]).map((k) => <NativeSelectOption key={k} value={k} >{TEN_TINH_HUONG[k]}</NativeSelectOption>)}
        </NativeSelect>
        <NutToi onClick={() => setHoi(th)}><RotateCcw className="size-4" />Làm lại</NutToi>
        <Popover>
          <PopoverTrigger asChild><NutToi><Info className="size-4" />Chú giải</NutToi></PopoverTrigger>
          <PopoverContent className="w-80"><ChuGiai /></PopoverContent>
        </Popover>
        <div className="flex overflow-hidden rounded-md border" style={{ borderColor: MAU.vien }} title="Cách thao tác (chỉ có tác dụng với thiết bị mà bảng liên động phân biệt từ xa / tại chỗ)">
          {(["xa", "tai"] as const).map((c) => (
            <button key={c} type="button" onClick={() => setCach(c)} className="px-2.5 py-0.5"
              style={{ background: cach === c ? MAU.nutChon : MAU.khung, color: cach === c ? MAU.chu : MAU.chuPhu, fontWeight: cach === c ? 600 : 400 }}>{c === "xa" ? "Từ xa" : "Tại chỗ"}</button>
          ))}
        </div>
        {/* nút Sáng / Tối nằm trên thanh tiêu đề trang; khi toàn màn hình thanh tiêu đề bị che nên hiện tại đây */}
        {toan && <NutSangToi cd={cd} dat={datCd} />}
        <NutToi onClick={phongTo} title={toan ? "Thoát toàn màn hình (Esc)" : "Toàn màn hình"}>{toan ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</NutToi>
        {loiLD && <span className="text-[13px]" style={{ color: MAU.canhBao }}>Chưa tải được bảng liên động: {loiLD}</span>}
        {!ld && !loiLD && <span className="text-[13px]" style={{ color: MAU.chuPhu }}>Đang tải bảng liên động…</span>}
        <span className="ml-auto font-mono tabular-nums">F <b className="font-semibold" style={{ color: MAU.mo }}>50,00</b> Hz</span>
        <span className="rounded-md border px-2.5 py-0.5 font-mono tabular-nums" style={{ borderColor: MAU.vien, background: MAU.khung }}>{dinhGio(giay)}</span>
      </div>

      {/* dải trạng thái thao tác: không che sơ đồ */}
      <DaiThaoTac chon={chon} s={s} ketQua={ketQua} dangChay={dangChay} onDong={() => setChon(null)} onMay={lamMay} onDiesel={lamDiesel} />

      {/* sơ đồ */}
      <div className={cn("relative", toan && "min-h-0 flex-1")}>
        <svg viewBox={`0 0 ${KHUNG_W} ${KHUNG_H}`} className={cn("block w-full select-none", toan && "h-full")} preserveAspectRatio="xMidYMid meet" style={{ fontFamily: "Roboto, sans-serif" }}>
          <style>{`.nhap{animation:nt-nhap .5s steps(2,start) infinite}@keyframes nt-nhap{to{visibility:hidden}}.nt-tb:hover .nt-vung{stroke:var(--nt-chu);stroke-opacity:.5}`}</style>
          {/* khung các vùng */}
          <KhungVung x={20} y={14} w={1165} h={340} ten="" />
          <text x={32} y={33} fontSize={CO.khung} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>TRẠM 220 kV ĐỒNG NAI 4</text>
          <KhungVung x={KHUNG_DK.x} y={KHUNG_DK.y} w={KHUNG_DK.w} h={KHUNG_DK.h} ten="TRẠM 500 kV ĐẮK NÔNG – PHÍA 220 kV" />
          <KhungVung x={236} y={420} w={580} h={420} ten="" />
          <text x={804} y={440} textAnchor="end" fontSize={CO.khung} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>TỰ DÙNG 0,4 kV</text>

          {/* dây */}
          {/* dây có điện: màu theo cấp điện áp; mất điện: xám, nét liền cùng độ to */}
          {DAY.map((d, i) => co.has(d.nut)
            ? <path key={i} d={d.d} fill="none" stroke={mauNut(d.nut)} strokeWidth={d.day ?? 2} strokeLinecap="round" />
            : <path key={i} d={d.d} fill="none" stroke={MAU.dayMat} strokeWidth={d.day ?? 2} strokeLinecap="round" />)}
          {/* tên thanh cái, đường dây */}
          <NhanSo x={40} y={84} ten="C22" />
          <NhanSo x={796} y={104} ten="C21" />
          <Chu x={1219} y={62} t="C21" /><Chu x={1219} y={92} t="C22" /><Chu x={1219} y={392} t="C29" />
          <Chu x={XB(279)} y={58} t="279 · ĐZ 273" giua dam /><Chu x={XB(278)} y={58} t="278 · ĐZ 274" giua dam />
          <Chu x={1072} y={30} t="ĐZ 273 · 11,4 km" dam dau /><Chu x={1052} y={182} t="ĐZ 274 · 11,4 km" dam dau />
          {/* tổ máy */}
          <NhanSo x={142} y={445} ten="T2" />
          <NhanSo x={902} y={445} ten="T1" />
          {DS_TU.map((u) => <KyHieuTU key={u.ten} u={u} mau={mauNut(u.nut)} mauTU={mauNut(u.cc ? `TU_${u.ten}` : u.nut)} />)}
          <KichTuTE x={120} ten="TE2" mau={mauNut("nH2")} />
          <KichTuTE x={880} ten="TE1" mau={mauNut("nH1")} />
          <MayPhat x={120} y={Y_MP} h="H2" s={s} onClick={() => { setChon({ loai: "may", h: "H2" }); setKetQua(null) }} />
          <MayPhat x={880} y={Y_MP} h="H1" s={s} onClick={() => { setChon({ loai: "may", h: "H1" }); setKetQua(null) }} />
          {/* tự dùng */}
          <NhanSo x={312} y={632} ten="TC II" />
          <NhanSo x={600} y={632} ten="TC I" />
          <NhanSo x={576} y={565} ten="TC III" />
          {/* QFB6, QFB5: tên dưới dây nối hai thanh cái */}
          <text x={475} y={707} textAnchor="middle" fontSize={CO.chinh} fontWeight={600} fill={MAU.chu}>QFB6</text>
          <text x={525} y={707} textAnchor="middle" fontSize={CO.chinh} fontWeight={600} fill={MAU.chu}>QFB5</text>
          {TU_TU.map((x, i) => {
            const n = `P_${TEN_TU[i]}`
            return (
              <g key={x}>
                <rect x={x - 30} y={Y_TU} width={60} height={36} rx={4} fill={MAU.khung} stroke={mauNut(n)} strokeWidth={1.6} />
                <text x={x} y={Y_TU + 23} textAnchor="middle" fontSize={CO.giua} fontWeight={600} fill={co.has(n) ? MAU.chu : MAU.matDien}>{TEN_TU[i]}</text>
              </g>
            )
          })}
          <g className="cursor-pointer" onClick={() => { setChon({ loai: "diesel" }); setKetQua(null) }}>
            <title>{`Diesel – ${s.diesel === "chay" ? "Đang chạy" : s.diesel === "khoiDong" ? "Đang khởi động" : "Dừng"}`}</title>
            <circle cx={475} cy={488} r={17} fill={MAU.nen} stroke={mauNut("DIESEL")} strokeWidth={2} className={s.diesel === "khoiDong" ? "nhap" : undefined} />
            <text x={475} y={493} textAnchor="middle" fontSize={13} fontWeight={600} fill={mauNut("DIESEL")}>G</text>
            <text x={451} y={493} textAnchor="end" fontSize={CO.phu} fill={MAU.chu}>Diesel</text>
          </g>
          <Chu x={540} y={407} t="ĐZ 22 kV" nho />
          <text x={1590} y={Y22 - 10} textAnchor="end" fontSize={CO.giua} fontWeight={600} fill={MAU.chu}>22 kV Đắk Nông ◀</text>
          {NHANH22.map(({ x, ma, tai }) => {
            const n = `f${ma}l`
            return (
              <g key={ma}>
                <rect x={x - 65} y={Y22 + 157} width={130} height={34} rx={4} fill={MAU.khung} stroke={mauNut(n)} strokeWidth={1.6} />
                <text x={x} y={Y22 + 178} textAnchor="middle" fontSize={CO.phu} fontWeight={500} fill={co.has(n) ? MAU.chu : MAU.matDien}>{tai}</text>
              </g>
            )
          })}
          <g>
            <title>Diesel đập tràn</title>
            <circle cx={NHANH22[3].x + 30} cy={Y22 + 123} r={12} fill={MAU.nen} stroke={MAU.matDien} strokeWidth={1.8} />
            <text x={NHANH22[3].x + 30} y={Y22 + 127} textAnchor="middle" fontSize={11} fontWeight={600} fill={MAU.matDien}>G</text>
            <text x={NHANH22[3].x + 47} y={Y22 + 127} fontSize={CO.phu} fill={MAU.chu}>Diesel</text>
          </g>
          {/* thiết bị */}
          {THIET_BI.map((t) => (
            <KyHieu key={t.id} t={t} tt={s.tb[t.id]} chay={dangChay[t.id] != null} vuong={vuong.includes(t.id)} chon={chon?.loai === "tb" && chon.id === t.id}
              mauA={mauNut(t.a)} mauB={t.b ? mauNut(t.b) : MAU.matDien} datNut={dat.has(t.a)}
              onClick={t.loai === "mba" ? undefined : () => { setChon(null); if (dangChay[t.id]) return; thaoTac(t.id, s.tb[t.id] === "dong" ? "mo" : "dong") }} />
          ))}
        </svg>
      </div>

      {/* nhật ký | cảnh báo */}
      <div className={cn("grid gap-2 text-[12.5px] md:grid-cols-[3fr_2fr]", toan ? "h-28" : "h-36")}>
        <Bang ten="Nhật ký thao tác">
          {nhatKy.length === 0 && <div style={{ color: MAU.chuPhu }}>Chưa có thao tác.</div>}
          {nhatKy.map((d, i) => (
            <div key={i} className="flex gap-2">
              <span className="w-16 shrink-0 font-mono tabular-nums" style={{ color: MAU.chuPhu }}>{dinhGio(d.t)}</span>
              <span className="min-w-0" style={{ color: MAU.chuPhu }}>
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

/** cỡ chữ trên sơ đồ (đơn vị sơ đồ rộng 1600): tên khung viết hoa; thiết bị chính (máy cắt, máy biến áp, thanh cái, TE) đậm;
 *  thiết bị phụ (dao, TU, cầu chì) thường; tên đường dây, phụ tải cỡ giữa */
const CO = { khung: 14, chinh: 16, giua: 14.5, phu: 13.5, may: 18 }

const XB = (n: 279 | 278) => (n === 279 ? 1310 : 1470)

function NutToi({ children, className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button type="button" size="sm" variant="outline" {...p} className={cn("text-[12.5px]", className)}>{children}</Button>
  )
}

function Bang({ ten, children }: { ten: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-0 flex-col rounded-lg border" style={{ borderColor: MAU.vien, background: MAU.khung }}>
      <div className="border-b px-3 py-1 text-[12.5px] font-semibold" style={{ borderColor: MAU.vien, color: MAU.chuPhu }}>{ten}</div>
      <div className="min-h-0 flex-1 space-y-0.5 overflow-auto px-3 py-1.5">{children}</div>
    </div>
  )
}

function KhungVung({ x, y, w, h, ten }: { x: number; y: number; w: number; h: number; ten: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={MAU.khung} fillOpacity={0.45} stroke={MAU.vien} />
      <text x={x + 12} y={y + 19} textAnchor="start" fontSize={CO.khung} fontWeight={600} letterSpacing={0.6} fill={MAU.chuPhu}>{ten}</text>
    </g>
  )
}

function Chu({ x, y, t, giua, dam, nho, mo, dau }: { x: number; y: number; t: string; giua?: boolean; dam?: boolean; nho?: boolean; mo?: boolean; dau?: boolean }) {
  // dau: canh phải (chữ kết thúc tại x)
  return <text x={x} y={y} textAnchor={giua ? "middle" : dau ? "end" : "start"} fontSize={nho ? CO.phu : CO.giua} fontWeight={dam ? 600 : 400} fill={mo ? MAU.matDien : MAU.chu}>{t}</text>
}

function NhanSo({ x, y, ten }: { x: number; y: number; ten: string }) {
  return <text x={x} y={y} fontSize={CO.chinh} fontWeight={600} fill={MAU.chu}>{ten}</text>
}

// màu máy phát theo trạng thái: chạy máy (không tải, đang phát) đỏ, dừng dự phòng xanh lá, sửa chữa trắng
function MayPhat({ x, y, h, s, onClick }: { x: number; y: number; h: "H1" | "H2"; s: TrangThai; onClick: () => void }) {
  const tt = s.may[h]
  const ten = TEN_TT_MAY[tt]
  const mau = tt === "dung" ? MAU.mo : tt === "suaChua" ? MAU.suaChua : MAU.dong
  return (
    <g className="cursor-pointer" onClick={onClick}>
      <title>{`${h} – ${ten}`}</title>
      <circle cx={x} cy={y} r={24} fill={MAU.nen} stroke={mau} strokeWidth={2.5} />
      <path d={`M${x - 12} ${y} q6 -10 12 0 t12 0`} fill="none" stroke={mau} strokeWidth={2.2} />
      <text x={x - 28} y={y + 5} textAnchor="end" fontSize={CO.may} fontWeight={600} fill={MAU.chu}>{h}</text>
    </g>
  )
}

/** Máy biến áp kích từ TE (theo bản in): rẽ từ thanh dẫn trên máy phát, đặt song song bên phải máy phát,
 *  cuộn sao (15,75 kV) trên, tam giác (0,7 kV) dưới, xuống bộ chỉnh lưu, dây một chiều màu cam về cuộn kích từ cạnh máy phát */
function KichTuTE({ x, ten, mau }: { x: number; ten: string; mau: string }) {
  const co = mau !== MAU.matDien
  const cam = co ? "#f97316" : MAU.matDien
  const xt = x + 68, xc = x + 38 // cột TE, cột cuộn kích từ
  const y1 = Y_MP - 7, y2 = Y_MP + 12, r = 9.5 // tâm cuộn sao, cuộn tam giác
  const yCl = Y_MP + 32 // đỉnh bộ chỉnh lưu
  const yDay = Y_MP + 56
  const cuon = Array(3).fill("a6 6 0 0 0 0 -12").join(" ")
  return (
    <g>
      <title>{`${ten} – máy biến áp kích từ 15,75/0,7 kV`}</title>
      <circle cx={x} cy={Y_TE} r={2.4} fill={mau} />
      <path d={`M${x} ${Y_TE} H${xt} V${y1 - r}`} fill="none" stroke={mau} strokeWidth={1.6} />
      <circle cx={xt} cy={y1} r={r} fill={MAU.nen} stroke={mau} strokeWidth={1.6} />
      <path d={`M${xt} ${y1 + 1} V${y1 + 4.5} M${xt} ${y1 + 1} L${xt - 3.5} ${y1 - 3} M${xt} ${y1 + 1} L${xt + 3.5} ${y1 - 3}`} stroke={mau} strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={xt} cy={y2} r={r} fill={MAU.nen} stroke={cam} strokeWidth={1.6} />
      <path d={`M${xt} ${y2 - 4.5} L${xt + 4.5} ${y2 + 3.5} H${xt - 4.5} Z`} fill="none" stroke={cam} strokeWidth={1.4} strokeLinejoin="round" />
      {/* bộ chỉnh lưu: tam giác chĩa xuống có vạch */}
      <line x1={xt} y1={y2 + r} x2={xt} y2={yCl} stroke={cam} strokeWidth={1.6} />
      <path d={`M${xt - 5.5} ${yCl} H${xt + 5.5} L${xt} ${yCl + 11} Z`} fill={MAU.nen} stroke={cam} strokeWidth={1.5} strokeLinejoin="round" />
      <line x1={xt - 5.5} y1={yCl + 11} x2={xt + 5.5} y2={yCl + 11} stroke={cam} strokeWidth={1.5} />
      {/* dây một chiều về cuộn kích từ */}
      <path d={`M${xt} ${yCl + 11} V${yDay} H${xc} V${Y_MP + 18} ${cuon} V${Y_MP - 26}`} fill="none" stroke={cam} strokeWidth={1.6} strokeLinejoin="round" />
      <text x={xt + 15} y={Y_MP + 6} fontSize={CO.chinh} fontWeight={600} fill={MAU.chu}>{ten}</text>
    </g>
  )
}

/** TU: nhánh rẽ ngắn, hai vòng tròn nhỏ chồng nhau, tên bên cạnh; TU trung tính có ký hiệu đất */
function KyHieuTU({ u, mau, mauTU }: { u: TUVe; mau: string; mauTU: string }) {
  const r = 5
  const vong = (cx: number, cy: number) => <circle cx={cx} cy={cy} r={r} fill={MAU.nen} stroke={mauTU} strokeWidth={1.5} />
  if (u.huong === "d") {
    // TU trung tính máy phát: nối thẳng, nối đất phía dưới
    const y0 = u.y
    return (
      <g>
        <title>{u.ten}</title>
        <line x1={u.x} y1={y0} x2={u.x} y2={y0 + 11} stroke={mau} strokeWidth={1.6} />
        {vong(u.x, y0 + 16)}
        {vong(u.x, y0 + 24)}
        <line x1={u.x} y1={y0 + 29} x2={u.x} y2={y0 + 34} stroke={MAU.matDien} strokeWidth={1.5} />
        {[6, 4, 2].map((l, i) => <line key={i} x1={u.x - l} y1={y0 + 34 + i * 3} x2={u.x + l} y2={y0 + 34 + i * 3} stroke={MAU.matDien} strokeWidth={1.5} />)}
        <text x={u.x} y={y0 + 53} textAnchor="middle" fontSize={CO.phu} fill={MAU.chu}>{u.ten}</text>
      </g>
    )
  }
  const k = u.huong === "p" ? 1 : -1
  if (laTUPhanAp(u)) {
    // TU phân áp: dây – tụ – điểm giữa – tụ – đất; từ điểm giữa lên cầu chì rồi cụm cuộn dây (ba vòng)
    const X = (d: number) => u.x + k * d
    const g = TU_PA.giua, yc = u.y - TU_PA.cum
    const tu = (d: number) => (
      <>
        <line x1={X(d - 2.5)} y1={u.y - 6} x2={X(d - 2.5)} y2={u.y + 6} stroke={mau} strokeWidth={1.8} />
        <line x1={X(d + 2.5)} y1={u.y - 6} x2={X(d + 2.5)} y2={u.y + 6} stroke={mau} strokeWidth={1.8} />
      </>
    )
    return (
      <g>
        <title>{`${u.ten} – TU phân áp`}</title>
        <line x1={u.x} y1={u.y} x2={X(11.5)} y2={u.y} stroke={mau} strokeWidth={1.6} />
        {tu(14)}
        <line x1={X(16.5)} y1={u.y} x2={X(35.5)} y2={u.y} stroke={mau} strokeWidth={1.6} />
        {tu(38)}
        <line x1={X(40.5)} y1={u.y} x2={X(47)} y2={u.y} stroke={MAU.matDien} strokeWidth={1.5} />
        {[6, 4, 2].map((l, i) => <line key={i} x1={X(47 + i * 3)} y1={u.y - l} x2={X(47 + i * 3)} y2={u.y + l} stroke={MAU.matDien} strokeWidth={1.5} />)}
        <line x1={X(g)} y1={u.y} x2={X(g)} y2={u.y - TU_PA.cc} stroke={mau} strokeWidth={1.6} />
        <line x1={X(g)} y1={u.y - TU_PA.cc} x2={X(g)} y2={yc + 7.5} stroke={mauTU} strokeWidth={1.6} />
        <circle cx={X(g) - 5} cy={yc + 2} r={5.5} fill="none" stroke={mauTU} strokeWidth={1.4} />
        <circle cx={X(g) + 5} cy={yc + 2} r={5.5} fill="none" stroke={mauTU} strokeWidth={1.4} />
        <circle cx={X(g)} cy={yc - 6.5} r={5.5} fill="none" stroke={mauTU} strokeWidth={1.4} />
        <text x={X(g + 10)} y={u.y - TU_PA.cc + 4} textAnchor={k > 0 ? "start" : "end"} fontSize={CO.phu} fill={MAU.chu}>{u.ten}</text>
      </g>
    )
  }
  const o = u.cc ? 18 : 0
  if (u.cc) {
    // TU 15,75 kV theo bản in: chấm nối, ba vòng chồng nhau; hai vòng dưới sao, vòng trên tam giác hở
    const R = 8, d1 = 27 + R, X = (d: number) => u.x + k * d
    const c1 = { x: X(d1), y: u.y }, c2 = { x: X(d1 + 12), y: u.y }, c3 = { x: X(d1 + 6), y: u.y - 10.4 }
    const sao = (c: { x: number; y: number }) => {
      const l = 4.6
      return (
        <g stroke={mauTU} strokeWidth={1.2} strokeLinecap="round">
          <line x1={c.x} y1={c.y} x2={c.x - l} y2={c.y} />
          <line x1={c.x} y1={c.y} x2={c.x + l * 0.5} y2={c.y - l * 0.87} />
          <line x1={c.x} y1={c.y} x2={c.x + l * 0.5} y2={c.y + l * 0.87} />
          <line x1={c.x - l} y1={c.y - 1.8} x2={c.x - l} y2={c.y + 1.8} />
        </g>
      )
    }
    const l = 4.3
    return (
      <g>
        <title>{u.ten}</title>
        <circle cx={u.x} cy={u.y} r={2.4} fill={mau} />
        <line x1={u.x} y1={u.y} x2={X(14)} y2={u.y} stroke={mau} strokeWidth={1.6} />
        <line x1={X(14)} y1={u.y} x2={X(d1 - R)} y2={u.y} stroke={mauTU} strokeWidth={1.6} />
        {[c1, c2, c3].map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={R} fill="none" stroke={mauTU} strokeWidth={1.4} />)}
        {sao(c1)}
        {sao(c2)}
        {/* tam giác hở ở vòng trên */}
        <path d={`M${c3.x + l * 0.9} ${c3.y - l * 0.75} H${c3.x - l * 0.6} L${c3.x - l * 0.6} ${c3.y + l * 0.75} H${c3.x + l * 0.5}`} fill="none" stroke={mauTU} strokeWidth={1.2} strokeLinejoin="round" />
        <text
          x={u.nhan === "ben" ? u.x - k * 7 : u.nhan === "duoi" ? X(d1 + 6) : X(d1 + 12 + R + 4)}
          y={u.nhan === "duoi" ? u.y + 23 : u.y + 4}
          textAnchor={u.nhan === "duoi" ? "middle" : (u.nhan === "ben") === k > 0 ? "end" : "start"} fontSize={CO.phu} fill={MAU.chu}>{u.ten}</text>
      </g>
    )
  }
  return (
    <g>
      <title>{u.ten}</title>
      <line x1={u.x} y1={u.y} x2={u.x + k * (u.cc ? 18 : 17)} y2={u.y} stroke={mau} strokeWidth={1.6} />
      {u.cc && <line x1={u.x + k * 18} y1={u.y} x2={u.x + k * (17 + o)} y2={u.y} stroke={mauTU} strokeWidth={1.6} />}
      {vong(u.x + k * (22 + o), u.y)}
      {vong(u.x + k * (30 + o), u.y)}
      <text x={u.x + k * (41 + o)} y={u.y + 4} textAnchor={k > 0 ? "start" : "end"} fontSize={CO.phu} fill={MAU.chu}>{u.ten}</text>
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
    // hai vòng tròn chồng nhau, mỗi vòng có ký hiệu tổ đấu dây (Y sao, Δ tam giác);
    // dây nối vẽ từ tâm ra quá mép vòng một đoạn ngắn để luôn khít với dây ngoài, phần trong vòng bị nền che
    const r = t.nho ? 10 : 15, d = t.nho ? 7 : 11, le = 6
    const noi = t.noi ?? "DY"
    const [ux, uy] = t.ngang ? [-1, 0] : [0, -1] // hướng về phía a
    const c1 = [t.x + ux * d, t.y + uy * d], c2 = [t.x - ux * d, t.y - uy * d]
    const kh = (cx: number, cy: number, loai: string, mau: string) => {
      const k = r * 0.52
      if (loai === "Y") {
        return <g stroke={mau} strokeWidth={1.3} strokeLinecap="round">
          {[90, 210, 330].map((g) => <line key={g} x1={cx} y1={cy} x2={cx + k * Math.cos((g * Math.PI) / 180)} y2={cy - k * Math.sin((g * Math.PI) / 180)} />)}
        </g>
      }
      const p = [90, 210, 330].map((g) => `${cx + k * Math.cos((g * Math.PI) / 180)},${cy - k * Math.sin((g * Math.PI) / 180)}`).join(" ")
      return <polygon points={p} fill="none" stroke={mau} strokeWidth={1.3} strokeLinejoin="round" />
    }
    return (
      <g>
        <title>{`${t.id} – ${noi === "YD" ? "sao / tam giác" : "tam giác / sao"}`}</title>
        <line x1={c1[0]} y1={c1[1]} x2={c1[0] + ux * (r + le)} y2={c1[1] + uy * (r + le)} stroke={mauA} strokeWidth={2} />
        <line x1={c2[0]} y1={c2[1]} x2={c2[0] - ux * (r + le)} y2={c2[1] - uy * (r + le)} stroke={mauB} strokeWidth={2} />
        <circle cx={c1[0]} cy={c1[1]} r={r} fill={MAU.nen} />
        <circle cx={c2[0]} cy={c2[1]} r={r} fill={MAU.nen} />
        <circle cx={c1[0]} cy={c1[1]} r={r} fill="none" stroke={mauA} strokeWidth={2} />
        <circle cx={c2[0]} cy={c2[1]} r={r} fill="none" stroke={mauB} strokeWidth={2} />
        {kh(c1[0], c1[1] - (t.nho ? 0 : 2), noi[0], mauA)}
        {kh(c2[0], c2[1] + (t.nho ? 0 : 2), noi[1], mauB)}
        {!t.ngang && <text x={t.x + (t.nho ? 16 : 22)} y={t.y + 4} fontSize={t.nho ? CO.giua : CO.chinh} fontWeight={600} fill={MAU.chu}>{t.nho ? t.id : ""}</text>}
        {t.ngang && <text x={t.x} y={t.y - 16} textAnchor="middle" fontSize={CO.phu} fill={MAU.chu}>{t.id}</text>}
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
  // máy cắt trạm, đầu cực, 22 kV: hình chữ nhật dài theo dây (QFB và máy cắt cấp tủ giữ ô vuông)
  const lon = t.loai === "mc" && !t.nho && !t.id.startsWith("QFB")
  const [hw, hh] = lon ? (t.ngang ? [13, 8] : [8, 13]) : [ma, ma]
  const [vw, vh] = [Math.max(11, hw + 4), Math.max(11, hh + 4)] // nửa vùng bấm / viền
  // vị trí tên
  const ben = t.nhan ?? (t.loai === "dtd" ? (t.nhanh === "tr" ? "tr" : t.nhanh === "d" ? "d" : t.nhanh === "p" ? "p" : "t") : "p")
  const lechDat = t.loai === "dtd" ? 22 : 0
  const nhan = {
    p: { x: x + (t.loai === "mc" ? hw + 7 : 13) + (t.loai === "dtd" && t.nhanh === "p" ? lechDat : 0), y: y + 4, a: "start" as const },
    t: { x: x - (t.loai === "mc" ? hw + 7 : 13) - (t.loai === "dtd" && t.nhanh === "t" ? lechDat : 0), y: y + 4, a: "end" as const },
    tr: { x, y: y - (t.loai === "dtd" && t.nhanh === "tr" ? 26 : lon ? hh + 6 : 13), a: "middle" as const },
    d: { x, y: y + (t.loai === "dtd" && t.nhanh === "d" ? 40 : 22), a: "middle" as const },
  }[ben]
  return (
    <g className={onClick ? "nt-tb cursor-pointer" : undefined} onClick={onClick}>
      <title>{`${ten} – bấm để ${tt === "dong" ? "mở" : "đóng"}`}</title>
      {nhanh}
      {/* vùng bấm rộng hơn ký hiệu; rê chuột thì hiện viền mờ */}
      <rect className="nt-vung" x={x - vw} y={y - vh} width={vw * 2} height={vh * 2} rx={3} fill="transparent" stroke="none" strokeWidth={1} />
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
        ? <rect x={x - hw} y={y - hh} width={hw * 2} height={hh * 2} rx={lon ? 1.5 : 0} fill={mauTT} className={nhap} />
        : (
          <g className={nhap}>
            <circle cx={x} cy={y} r={7.5} fill={MAU.nen} stroke={mauTT} strokeWidth={1.8} />
            {vachNgang ? <line x1={x - 7.5} y1={y} x2={x + 7.5} y2={y} stroke={mauTT} strokeWidth={1.8} /> : <line x1={x} y1={y - 7.5} x2={x} y2={y + 7.5} stroke={mauTT} strokeWidth={1.8} />}
          </g>
        )}
      {(vuong || chon) && <rect x={x - vw} y={y - vh} width={vw * 2} height={vh * 2} rx={3} fill="none" stroke={vuong ? MAU.dong : MAU.chu} strokeWidth={vuong ? 2.2 : 1.2} strokeDasharray={chon && !vuong ? "3 2" : undefined} className={vuong ? "nhap" : undefined} />}
      {!t.anNhan && <text x={nhan.x} y={nhan.y} textAnchor={nhan.a} fontSize={t.loai === "mc" && !t.nho ? CO.chinh : CO.phu} fontWeight={t.loai === "mc" && !t.nho ? 600 : 400} fill={MAU.chu}>{t.id}</text>}
    </g>
  )
}

/** Dải mảnh dưới thanh công cụ: kết quả thao tác gần nhất, hoặc nút của tổ máy / diesel đang chọn */
function DaiThaoTac({ chon, s, ketQua, dangChay, onDong, onMay, onDiesel }: {
  chon: Chon | null; s: TrangThai; ketQua: { id: string; tt: TT; kq: KetQuaLD } | null; dangChay: Record<string, TT>
  onDong: () => void; onMay: (h: "H1" | "H2", v: "khongTai" | "dung" | "suaChua") => void; onDiesel: (v: "khoiDong" | "dung") => void
}) {
  const nut = (ten: string, bat: boolean, lam: () => void) => (
    <button type="button" disabled={!bat} onClick={lam} className="rounded border px-2 py-0.5 hover:bg-white/5 disabled:opacity-30" style={{ borderColor: MAU.vien }}>{ten}</button>
  )
  let noiDung: React.ReactNode
  if (chon?.loai === "may") {
    const h = chon.h, tt = s.may[h], mc = h === "H1" ? "901" : "902"
    noiDung = <>
      <b className="font-semibold">Tổ máy {h}</b>
      <span style={{ color: tt === "dung" ? MAU.mo : tt === "suaChua" ? MAU.suaChua : MAU.dong }}>{TEN_TT_MAY[tt]}</span>
      <span className="mx-1 h-4 w-px" style={{ background: MAU.vien }} />
      {nut("Lên không tải", tt === "dung", () => onMay(h, "khongTai"))}
      {nut("Dừng máy", tt === "khongTai" && s.tb[mc] !== "dong", () => onMay(h, "dung"))}
      {nut("Đưa vào sửa chữa", tt === "dung", () => onMay(h, "suaChua"))}
      <span style={{ color: MAU.chuPhu }}>{tt === "phat" ? `Mở MC ${mc} thì tổ máy dừng.` : tt === "khongTai" ? `Đóng MC ${mc} để hòa lưới.` : tt === "suaChua" ? "Làm lại hoặc chọn tình huống khác để kết thúc sửa chữa." : ""}</span>
      <a href="#kich-tu" className="underline" style={{ color: MAU.cap["500"] }}>Trang Hệ thống kích từ</a>
    </>
  } else if (chon?.loai === "diesel") {
    noiDung = <>
      <b className="font-semibold">Máy phát diesel</b>
      <span style={{ color: s.diesel === "dung" ? MAU.mo : MAU.dong }}>{s.diesel === "chay" ? "Đang chạy" : s.diesel === "khoiDong" ? "Đang khởi động…" : "Dừng"}</span>
      <span className="mx-1 h-4 w-px" style={{ background: MAU.vien }} />
      {nut("Khởi động", s.diesel === "dung", () => onDiesel("khoiDong"))}
      {nut("Dừng", s.diesel !== "dung", () => onDiesel("dung"))}
    </>
  } else if (ketQua) {
    const ten = `${tenDayDu(ketQua.id)} – ${ketQua.tt === "dong" ? "Đóng" : "Mở"}`
    const chay = dangChay[ketQua.id]
    noiDung = ketQua.kq.dat
      ? <><span style={{ color: MAU.mo }}>✓</span><b className="font-semibold">{ten}</b><span style={{ color: chay ? MAU.canhBao : MAU.mo }}>{chay ? "đang thao tác…" : "Thực hiện"}</span></>
      : <><span style={{ color: MAU.dong }}>✕</span><b className="font-semibold">{ten}</b><span style={{ color: MAU.dong }}>Bị chặn:</span><span>{ketQua.kq.loi.join("; ")}</span></>
  } else {
    noiDung = <span style={{ color: MAU.chuPhu }}>Bấm vào thiết bị để đổi trạng thái: đang đóng thì mở, đang mở thì đóng. Bấm máy phát hoặc diesel để khởi động, dừng.</span>
  }
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1 rounded-md border px-3 py-1 text-[12.5px]" style={{ borderColor: MAU.vien, background: MAU.khung }}>
      {noiDung}
      {chon && <button type="button" onClick={onDong} aria-label="Đóng" className="ml-auto rounded p-0.5 hover:bg-white/10"><X className="size-3.5" /></button>}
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
      {dong(MAU.cap["500"], "500 kV")}{dong(MAU.cap["220"], "220 kV")}{dong(MAU.cap["22"], "35 kV, 22 kV")}{dong(MAU.cap["15"], "15,75 kV")}{dong(MAU.cap["04"], "0,4 kV")}<div className="flex items-center gap-2"><svg width="24" height="6"><line x1="0" y1="3" x2="24" y2="3" stroke={MAU.dayMat} strokeWidth="1.6" /></svg>Mất điện</div>
    </div>
  )
}
