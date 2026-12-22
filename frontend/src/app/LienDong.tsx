// Trang Liên động thiết bị (M6): tra cứu điều kiện liên động của hai bảng Trạm 220kV và Tự dùng
import { Fragment, useMemo, useState } from "react"
import { ChevronDown, Search, X } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import { CAC_BANG, LOAI, chuan, locKhop, tach, useLienDong, type BangLD, type DongLD, type DuLieuLD, type Loai } from "./lienDongData"

export function LienDong() {
  const { data, loi, tai } = useLienDong()
  if (loi) return (
    <Alert variant="destructive" className="mx-auto max-w-4xl">
      <AlertTitle>Chưa tải được bảng liên động</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-2">{loi}<Button size="sm" variant="outline" onClick={() => void tai()}>Thử lại</Button></AlertDescription>
    </Alert>
  )
  if (!data) return <div className="flex justify-center p-6"><Spinner className="size-6" /></div>
  return <TraLienDong data={data} />
}

function TraLienDong({ data }: { data: DuLieuLD }) {
  const bang = data.dong
  const BANG_LD = data.bang
  // mở từ Tra cứu chung: điền sẵn thiết bị đã bấm
  const [q, setQ] = useState(() => { const x = sessionStorage.getItem("lien-dong-tim") ?? ""; sessionStorage.removeItem("lien-dong-tim"); return x })
  const [the, setThe] = useState<BangLD>("tram-220")
  const k = chuan(q)
  const tatCa = useMemo(() => new Set(bang.map((d) => d.thietBi)), [bang])
  const co = (x: string) => tatCa.has(x)
  const mo = (tb: string) => { setQ(tb); window.scrollTo({ top: 0, behavior: "smooth" }) }
  const soTB = (b: BangLD) => new Set(bang.filter((d) => d.bang === b).map((d) => d.thietBi)).size
  // Đang tìm: tìm trong cả hai bảng. Không tìm: chỉ bảng của thẻ đang chọn
  const hien = k ? CAC_BANG : [the]
  const soKhop = (b: BangLD) => locKhop([...new Set(bang.filter((d) => d.bang === b).map((d) => d.thietBi))], k).length
  const tong = k ? CAC_BANG.reduce((n, b) => n + soKhop(b), 0) : 0
  // Nút bảng sáng nền: khi không tìm là bảng đang chọn; khi đang tìm là các bảng có thiết bị khớp
  const sang = (b: BangLD) => (k ? soKhop(b) > 0 : the === b)

  return (
    <div className="mx-auto w-full max-w-[1600px] min-w-0 space-y-4 p-4">
      {/* Hàng trên: tên trang + nguồn. Hàng dưới: chọn bảng + ô tìm, dính ở trên khi cuộn */}
      <div>
        <p className="text-muted-foreground text-[13px]">{BANG_LD[the].nguon}</p>
      </div>
      <div className="bg-background sticky top-0 z-10 -mx-1 px-1 py-2">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <div className="flex gap-2" role="tablist">
            {CAC_BANG.map((b) => (
              <Button key={b} role="tab" aria-selected={the === b} variant={sang(b) ? "default" : "outline"} size="sm" className="h-10" onClick={() => { setThe(b); setQ("") }}>
                {BANG_LD[b].ten} ({soTB(b)})
              </Button>
            ))}
          </div>
          <InputGroup className="h-12 max-w-[640px] min-w-0 flex-[1_1_320px] bg-card">
            <InputGroupAddon><Search /></InputGroupAddon>
            <InputGroupInput className="text-base" placeholder="Gõ tên thiết bị, ví dụ 271, 941-3, QFB5" value={q} onChange={(e) => setQ(e.target.value)} />
            {q && <InputGroupAddon align="inline-end"><InputGroupButton aria-label="Xóa" onClick={() => setQ("")}><X /></InputGroupButton></InputGroupAddon>}
          </InputGroup>
        </div>
      </div>
      {q && <p className="text-[14px]">{tong ? `${tong} kết quả khớp "${q}" trong cả hai bảng` : `Không có thiết bị nào khớp "${q}".`}</p>}

      {hien.map((b) => <BangThietBi key={b} b={b} ten={BANG_LD[b].ten} bang={bang} k={k} co={co} onMo={mo} coTieuDe={!!k} />)}

    </div>
  )
}

/** Một phương án điều kiện của một thao tác: các thiết bị cần đóng, cần mở, và điều kiện khác (không phải trạng thái thiết bị).
 *  Mỗi phần tử của dong/mo là một nhóm thiết bị "hoặc" (thường chỉ một mã, ví dụ ["QFB7", "QFB8"] là QFB7 hoặc QFB8). */
type PhuongAn = { nhan?: string; dong: string[][]; mo: string[][]; khac: string[] }

function nhomHoac(ds: string[]) {
  const out: string[][] = []
  for (let i = 0; i < ds.length; i++) {
    if (ds[i] === "hoặc") { if (i + 1 < ds.length) out[out.length - 1]?.push(ds[++i]) } else out.push([ds[i]])
  }
  return out
}

/** Gom điều kiện theo trạng thái cần có. "hoặc" giữa các điều kiện → nhiều cách; "[Đồng Nai 3] …" → mỗi nhà máy một dòng */
function phuongAn(dk: string[]): PhuongAn[] {
  const moi = (nhan?: string): PhuongAn => ({ nhan, dong: [], mo: [], khac: [] })
  const ds: PhuongAn[] = [moi()]
  let coHoac = false
  for (const x of dk) {
    if (x === "hoặc") { coHoac = true; ds.push(moi()); continue }
    const t = tach(x)
    let pa = ds[ds.length - 1]
    if (t?.nm) {
      const cu = ds.find((p) => p.nhan === t.nm)
      if (cu) pa = cu
      else if (!pa.nhan && !pa.dong.length && !pa.mo.length && !pa.khac.length) pa.nhan = t.nm
      else { pa = moi(t.nm); ds.push(pa) }
    }
    if (t && (t.tt === "đóng" || t.tt === "mở")) (t.tt === "đóng" ? pa.dong : pa.mo).push(...nhomHoac(t.ds))
    else pa.khac.push(x)
  }
  if (coHoac) ds.forEach((p, i) => { p.nhan = `Cách ${i + 1}` })
  return ds
}

function BangThietBi({ b, ten, bang, k, co, onMo, coTieuDe }: { b: BangLD; ten: string; bang: DongLD[]; k: string; co: (x: string) => boolean; onMo: (x: string) => void; coTieuDe: boolean }) {
  const [dong, setDong] = useState<Record<string, boolean>>({})
  const rowsB = bang.filter((d) => d.bang === b)
  const khop = locKhop([...new Set(rowsB.map((d) => d.thietBi))], k)
  // Loại lấy theo dữ liệu (người biên soạn sửa được), mặc định xếp theo cách đánh số
  const loaiCua = (tb: string): Loai => rowsB.find((d) => d.thietBi === tb)?.loai ?? "may-cat"
  if (!khop.length) return null
  // Chữ loại (Máy cắt, DCL, DTĐ) chỉ hiện khi kết quả tìm có lẫn nhiều loại
  const hienLoai = !!k && new Set(khop.map(loaiCua)).size > 1
  return (
    <section className="space-y-3">
      {coTieuDe && <h3 className="pt-2 text-[16px] font-semibold">Bảng {ten}</h3>}
      {/* Ba nhóm xếp chồng, mỗi nhóm rộng hết khung; cùng một kiểu cột: Thiết bị · Thao tác · Cần ĐÓNG · Cần MỞ */}
      {(Object.keys(LOAI) as Loai[]).map((l) => {
        const ds = khop.filter((t) => loaiCua(t) === l)
        if (!ds.length) return null
        const thu = !k && dong[l]
        const rowsL = rowsB.filter((d) => ds.includes(d.thietBi))
        // Thao tác "Mở" không có điều kiện ở mọi thiết bị của nhóm: bỏ khỏi bảng, ghi một dòng dưới bảng
        const moTrong = rowsL.some((d) => d.thaoTac === "Mở") && rowsL.filter((d) => d.thaoTac === "Mở").every((d) => d.dieuKien.length === 0)
        const coKhac = rowsL.some((d) => phuongAn(d.dieuKien).some((p) => p.khac.length))
        // Gọn một hàng mỗi thiết bị: mọi thiết bị có cùng các thao tác, mỗi thao tác một phương án, không có điều kiện khác.
        // Khi đó mỗi thao tác là một cột, trong ô có mã cần MỞ (xanh) và cần ĐÓNG (đỏ)
        const rowsTT = rowsL.filter((d) => !(moTrong && d.thaoTac === "Mở"))
        const ops = [...new Set(rowsTT.map((d) => d.thaoTac))]
        const gon = ops.length >= 2 && ds.every((tb) => {
          const r = rowsTT.filter((d) => d.thietBi === tb)
          return r.length === ops.length && ops.every((o) => r.some((d) => d.thaoTac === o)) && r.every((d) => { const p = phuongAn(d.dieuKien); return p.length === 1 && !p[0].nhan && !p[0].khac.length })
        })
        return (
          <Card key={l} className="w-full max-w-full min-w-0 gap-0 overflow-hidden py-0">
            <button className="hover:bg-muted/60 flex w-full items-center gap-2 px-4 py-3 text-left" onClick={() => setDong((x) => ({ ...x, [l]: !x[l] }))} aria-expanded={!thu}>
              <ChevronDown className={cn("size-4 transition-transform", thu && "-rotate-90")} />
              <span className="text-[16px] font-semibold">{LOAI[l].nhom}</span>
              <span className="text-muted-foreground text-[13px]">({ds.length})</span>
            </button>
            {!thu && gon && (
              <div className="overflow-x-auto border-t">
                <table className="w-full table-auto text-[14px]">
                  <thead className="bg-muted/60 text-left text-[13px]">
                    <tr>
                      <th className="w-[120px] py-2 pr-6 pl-4 font-semibold whitespace-nowrap">Thiết bị</th>
                      {ops.map((o) => <th key={o} className="w-[360px] py-2 pr-4 font-semibold whitespace-nowrap">{o}</th>)}
                      <th className="py-2 pr-4 text-right text-[12.5px] font-normal whitespace-nowrap text-[#64748B]">
                        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-green-600" />Cần MỞ</span>
                        <span className="ml-3 inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-red-600" />Cần ĐÓNG</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ds.map((tb) => {
                      const rows = rowsTT.filter((d) => d.thietBi === tb)
                      const ghi = [...new Set(rows.map((d) => d.ghiChu).filter(Boolean))]
                      return (
                        <tr key={tb} className={cn("border-t align-top", k && chuan(tb) === k && "bg-primary/5")}>
                          <td className="py-2 pr-6 pl-4 whitespace-nowrap">
                            {hienLoai && <span className="text-muted-foreground text-[12px]">{LOAI[l].ngan} </span>}<span className="font-semibold">{tb}</span>
                            {ghi.map((g) => <span key={g} className="font-semibold"> ({g})</span>)}
                          </td>
                          {ops.map((o) => {
                            const pa = phuongAn(rows.find((d) => d.thaoTac === o)!.dieuKien)[0]
                            return (
                              <td key={o} className="py-2 pr-4">
                                {pa.mo.length || pa.dong.length
                                  ? <div className="flex flex-wrap items-center gap-1">{pa.mo.length > 0 && <CacMa ds={pa.mo} tt="mở" co={co} onMo={onMo} />}{pa.dong.length > 0 && <CacMa ds={pa.dong} tt="đóng" co={co} onMo={onMo} />}</div>
                                  : <span className="text-muted-foreground text-[13px]">Không có điều kiện</span>}
                              </td>
                            )
                          })}
                          <td aria-hidden />
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {!thu && !gon && (
              <div className="overflow-x-auto border-t">
                <table className="w-full table-auto text-[14px]">
                  <thead className="bg-muted/60 text-left text-[13px]">
                    <tr>
                      <th className="w-[120px] py-2 pr-6 pl-4 font-semibold whitespace-nowrap">Thiết bị</th>
                      <th className="w-[180px] py-2 pr-4 font-semibold whitespace-nowrap">Thao tác</th>
                      <th className="w-[360px] py-2 pr-4 font-semibold"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-green-600" />Cần MỞ</span></th>
                      <th className="w-[360px] py-2 pr-4 font-semibold"><span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-red-600" />Cần ĐÓNG</span></th>
                      {coKhac && <th className="w-[300px] py-2 pr-4 font-semibold">Điều kiện khác</th>}
                      <th aria-hidden />
                    </tr>
                  </thead>
                  {ds.map((tb) => {
                    const rows = rowsB.filter((d) => d.thietBi === tb && !(moTrong && d.thaoTac === "Mở"))
                    const ghi = [...new Set(rows.map((d) => d.ghiChu).filter(Boolean))]
                    const dongs = rows.flatMap((d) => phuongAn(d.dieuKien).map((pa, i) => ({ d, pa, dau: i === 0 })))
                    if (!dongs.length) return null
                    return (
                      <tbody key={tb} className={cn("border-t", k && chuan(tb) === k && "bg-primary/5")}>
                        {dongs.map(({ d, pa, dau }, n) => (
                          <tr key={n} className={cn("align-top", n > 0 && (dau ? "border-t border-dashed" : ""))}>
                            {n === 0 && (
                              <td rowSpan={dongs.length} className="py-1.5 pr-6 pl-4 whitespace-nowrap">
                                {hienLoai && <span className="text-muted-foreground text-[12px]">{LOAI[l].ngan} </span>}<span className="font-semibold">{tb}</span>
                                {ghi.map((g) => <span key={g} className="font-semibold"> ({g})</span>)}
                              </td>
                            )}
                            <td className="py-1.5 pr-4 text-[#334155]">
                              {dau && <span className="block whitespace-nowrap">{d.thaoTac}</span>}
                              {pa.nhan && <span className={cn("block text-[12.5px] font-semibold whitespace-nowrap", pa.nhan.startsWith("Cách") ? "text-[#B45309]" : "text-[#1E3A8A]")}>{pa.nhan.startsWith("Cách") && pa.nhan !== "Cách 1" ? "hoặc " : ""}{pa.nhan}</span>}
                            </td>
                            <td className="py-1.5 pr-4"><CacMa ds={pa.mo} tt="mở" co={co} onMo={onMo} /></td>
                            <td className="py-1.5 pr-4"><CacMa ds={pa.dong} tt="đóng" co={co} onMo={onMo} /></td>
                            {coKhac && <td className="py-1.5 pr-4 text-[13.5px]">{pa.khac.length ? pa.khac.join("; ") : <span className="text-muted-foreground">—</span>}</td>}
                            <td aria-hidden />
                          </tr>
                        ))}
                      </tbody>
                    )
                  })}
                </table>
              </div>
            )}
            {!thu && moTrong && <p className="text-muted-foreground border-t px-4 py-2 text-[13px]">Mở {LOAI[l].nhom.toLowerCase()}: không có điều kiện liên động.</p>}
          </Card>
        )
      })}
    </section>
  )
}

const MA_MAU: Record<"đóng" | "mở", string> = {
  "đóng": "border-red-200 bg-red-50 text-red-800 hover:bg-red-100",
  "mở": "border-green-200 bg-green-50 text-green-800 hover:bg-green-100",
}

/** Các mã thiết bị trong một ô (mã có dòng riêng thì bấm được để tra tiếp) */
function CacMa({ ds, tt, co, onMo }: { ds: string[][]; tt: "đóng" | "mở"; co: (x: string) => boolean; onMo: (x: string) => void }) {
  if (!ds.length) return <span className="text-muted-foreground">—</span>
  const ma = (x: string) => {
    const c = cn("rounded-full border px-2 py-px text-[13px] leading-5 font-medium", MA_MAU[tt])
    return co(x) ? <button key={x} onClick={() => onMo(x)} className={cn(c, "cursor-pointer transition-colors")}>{x}</button> : <span key={x} className={c}>{x}</span>
  }
  return (
    <div className="flex flex-wrap items-center gap-1">
      {ds.map((g, i) => g.length === 1 ? <Fragment key={i}>{ma(g[0])}</Fragment>
        : <span key={i} className="inline-flex flex-wrap items-center gap-1">{g.map((x, j) => <Fragment key={x}>{j > 0 && <span className="text-[12.5px] font-semibold">hoặc</span>}{ma(x)}</Fragment>)}</span>)}
    </div>
  )
}
