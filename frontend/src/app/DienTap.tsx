// GIAO DIỆN MẪU – Diễn tập sự cố (M6). Dữ liệu thử trong dienTapMock.ts, chưa nối /api.
import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowDown, ArrowUp, Check, Clock, FileText, GripVertical, Plus, X } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { MucBadge } from "./common"
import { MUC_LABEL } from "./types"
import { CAU_MAU, LICH_SU_MAU, NHAN_VIEN_MAU, ON_LAI_MAU, type CauDT } from "./dienTapMock"

const GIOI_HAN = 60
const PHAM_VI = [
  { id: "tat-ca", label: "Tất cả" }, { id: "to-may", label: "Tổ máy" }, { id: "chung", label: "Hệ thống chung" },
  { id: "tram", label: "Trạm phân phối" }, { id: "dap-tran", label: "Đập tràn" },
]
const bo = (s: string) => s.replace(/;\s*$/, "")

/** Xáo trộn cố định theo hạt giống, để bản mẫu lần nào mở cũng giống nhau */
function tron<T>(a: T[], seed: number): T[] {
  const r = [...a]; let s = seed
  for (let i = r.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [r[i], r[j]] = [r[j], r[i]] }
  return r
}

type The = { key: string; text: string; bay: boolean; viTri: number }
function chuanBi(c: CauDT) {
  const chung = c.buoc.filter((b) => !b.dieuKien)
  const nhanh = c.buoc.filter((b) => b.dieuKien)
  const the: The[] = [
    ...chung.map((b, i) => ({ key: "c" + i, text: b.text, bay: false, viTri: i })),
    ...c.buocBay.map((t, i) => ({ key: "b" + i, text: t, bay: true, viTri: -1 })),
  ]
  return { chung, nhanh, the: tron(the, c.dieu) }
}
/** "Nguyên nhân 1 hoặc 2" / "Nguyên nhân 4, 5, 6" -> [1,2] / [4,5,6] */
const soNN = (dk: string) => (dk.match(/\d+/g) ?? []).map(Number)

type KetQua = { diem: number; giay: number; trinhTu: The[]; ghep: number[][]; dungViTri: boolean[]; dungNhanh: boolean[] }
function cham(c: CauDT, trinhTu: The[], ghep: number[][], giay: number): KetQua {
  const { chung, nhanh } = chuanBi(c)
  const khongBay = trinhTu.filter((t) => !t.bay)
  const dungViTri = trinhTu.map((t) => !t.bay && khongBay.indexOf(t) === t.viTri)
  const dungNhanh = nhanh.map((b, i) => { const a = soNN(b.dieuKien!).sort().join(","), x = [...(ghep[i] ?? [])].sort().join(","); return a === x })
  const tong = chung.length + nhanh.length
  const dung = Math.max(0, dungViTri.filter(Boolean).length + dungNhanh.filter(Boolean).length - trinhTu.filter((t) => t.bay).length)
  return { diem: Math.round((dung / tong) * 100), giay, trinhTu, ghep, dungViTri, dungNhanh }
}

function KetLuan({ kq }: { kq: KetQua }) {
  if (kq.diem === 100 && kq.giay <= GIOI_HAN) return <Badge className="bg-green-100 font-medium text-green-800">Đạt</Badge>
  if (kq.diem === 100) return <Badge className="bg-amber-100 font-medium text-amber-900">Đạt nhưng quá thời gian</Badge>
  return <Badge className="bg-red-100 font-medium text-red-800">Chưa đạt</Badge>
}

export function DienTap() {
  const [nguoi, setNguoi] = useState("1")
  const [buoc, setBuoc] = useState<"dau" | "lam" | "kq" | "het">("dau")
  const [phamVi, setPhamVi] = useState("tat-ca")
  const [muc, setMuc] = useState("tat-ca")
  const [soCau, setSoCau] = useState("5")
  const [i, setI] = useState(0)
  const [ketQua, setKetQua] = useState<KetQua[]>([])
  const bai = CAU_MAU

  const batDau = () => { setI(0); setKetQua([]); setBuoc("lam") }
  const nop = (kq: KetQua) => { setKetQua((k) => [...k, kq]); setBuoc("kq") }
  const tiep = () => { if (i + 1 < bai.length) { setI(i + 1); setBuoc("lam") } else setBuoc("het") }

  return (
    <div className="mx-auto max-w-5xl space-y-4 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[14px] font-medium">Người tập</span>
        <NativeSelect value={nguoi} onChange={(e) => setNguoi(e.target.value)} disabled={buoc !== "dau"} aria-label="Người tập">
          {NHAN_VIEN_MAU.filter((n) => !n.an).map((n) => <NativeSelectOption key={n.id} value={String(n.id)}>{n.ten}</NativeSelectOption>)}
        </NativeSelect>
        <span className="text-muted-foreground text-[13px]">Ứng dụng nhớ tên này trên máy. Giao diện mẫu, dữ liệu thử.</span>
      </div>

      {buoc === "dau" && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-base">Bài mới · Cấp độ 1: Sắp xếp trình tự xử lý</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <label className="block space-y-1"><span className="text-[13px]">Phạm vi</span>
                  <NativeSelect className="w-full" value={phamVi} onChange={(e) => setPhamVi(e.target.value)}>
                    {PHAM_VI.map((p) => <NativeSelectOption key={p.id} value={p.id}>{p.label}</NativeSelectOption>)}
                  </NativeSelect></label>
                <label className="block space-y-1"><span className="text-[13px]">Mức</span>
                  <NativeSelect className="w-full" value={muc} onChange={(e) => setMuc(e.target.value)}>
                    <NativeSelectOption value="tat-ca">Tất cả</NativeSelectOption>
                    {["khan-cap", "dung-may", "khong-tai", "bao-dong"].map((m) => <NativeSelectOption key={m} value={m}>{MUC_LABEL[m as keyof typeof MUC_LABEL]}</NativeSelectOption>)}
                  </NativeSelect></label>
                <label className="block space-y-1"><span className="text-[13px]">Số câu</span>
                  <NativeSelect className="w-full" value={soCau} onChange={(e) => setSoCau(e.target.value)}>
                    <NativeSelectOption value="5">5 câu</NativeSelectOption><NativeSelectOption value="10">10 câu</NativeSelectOption>
                  </NativeSelect></label>
                <p className="text-muted-foreground text-[13px]">Sự cố đến hẹn ôn lại trong phạm vi này được hỏi trước. (Minh họa: bài mẫu luôn gồm 5 sự cố thật có sẵn.)</p>
                <Button className="w-full" onClick={batDau}>Bắt đầu</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">Cần ôn lại</CardTitle>
                <Button variant="outline" size="sm" onClick={batDau}>Ôn ngay (1 đến hẹn)</Button>
              </CardHeader>
              <CardContent className="space-y-2">
                {ON_LAI_MAU.map((o) => (
                  <div key={o.suCo} className="flex items-start justify-between gap-3 border-b pb-2 text-[14px] last:border-0">
                    <span>{o.suCo}</span>
                    <span className="shrink-0 text-right text-[13px]">
                      {o.denHen ? <Badge className="bg-amber-100 font-medium text-amber-900">Đến hẹn hôm nay</Badge> : <>Hẹn {o.hen}</>}
                      <span className="text-muted-foreground block">Đạt liên tiếp {o.dat}/3</span>
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
          <Card>
            <CardHeader><CardTitle className="text-base">Lịch sử các phiên</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Ngày giờ</TableHead><TableHead>Phạm vi</TableHead><TableHead>Mức</TableHead><TableHead className="text-right">Số câu</TableHead><TableHead className="text-right">Câu đạt</TableHead><TableHead className="text-right">Điểm TB</TableHead><TableHead className="text-right">Thời gian</TableHead></TableRow></TableHeader>
                <TableBody>
                  {LICH_SU_MAU.map((l) => (
                    <TableRow key={l.ngay}><TableCell>{l.ngay}</TableCell><TableCell>{l.phamVi}</TableCell><TableCell>{l.muc}</TableCell><TableCell className="text-right">{l.soCau}</TableCell><TableCell className="text-right">{l.dat}/{l.soCau}</TableCell><TableCell className="text-right">{l.diemTB}%</TableCell><TableCell className="text-right">{Math.floor(l.giay / 60)} phút {l.giay % 60} giây</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {(buoc === "lam" || buoc === "kq") && (
        <div className="space-y-1">
          <div className="flex justify-between text-[13px]"><span>Câu {i + 1}/{bai.length}</span><span>{ketQua.length} câu đã nộp</span></div>
          <Progress value={((i + (buoc === "kq" ? 1 : 0)) / bai.length) * 100} />
        </div>
      )}
      {buoc === "lam" && <LamCau key={i} c={bai[i]} onNop={nop} />}
      {buoc === "kq" && <KetQuaCau c={bai[i]} kq={ketQua[i]} cuoi={i + 1 === bai.length} onTiep={tiep} />}
      {buoc === "het" && <TongKet bai={bai} ketQua={ketQua} onXong={() => setBuoc("dau")} />}
    </div>
  )
}

function DongHo({ giay }: { giay: number }) {
  const qua = giay > GIOI_HAN
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-1 text-[14px] font-medium tabular-nums", qua ? "bg-amber-100 text-amber-900" : "bg-muted")}>
      <Clock className="size-4" />{Math.floor(giay / 60)}:{String(giay % 60).padStart(2, "0")}{qua && " · quá thời gian"}
    </span>
  )
}

function LamCau({ c, onNop }: { c: CauDT; onNop: (k: KetQua) => void }) {
  const { nhanh, the } = useMemo(() => chuanBi(c), [c])
  const [trinhTu, setTrinhTu] = useState<The[]>([])
  const [ghep, setGhep] = useState<number[][]>(nhanh.map(() => []))
  const [giay, setGiay] = useState(0)
  const keo = useRef<number | null>(null)
  useEffect(() => { const t = setInterval(() => setGiay((g) => g + 1), 1000); return () => clearInterval(t) }, [])

  const conLai = the.filter((t) => !trinhTu.includes(t))
  const doi = (a: number, b: number) => setTrinhTu((x) => { if (b < 0 || b >= x.length) return x; const y = [...x]; [y[a], y[b]] = [y[b], y[a]]; return y })
  const tha = (den: number) => { const tu = keo.current; keo.current = null; if (tu === null || tu === den) return; setTrinhTu((x) => { const y = [...x]; const [m] = y.splice(tu, 1); y.splice(den, 0, m); return y }) }
  const soNguyenNhan = c.nguyenNhan.length

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-muted-foreground text-[13px]">Tình huống · số Điều và đáp án được ẩn đến khi nộp</p>
            <CardTitle className="text-[20px] leading-snug">{c.ten}</CardTitle>
            <MucBadge muc={c.muc} />
          </div>
          <DongHo giay={giay} />
        </CardHeader>
        <CardContent className="grid gap-4 text-[15px] md:grid-cols-2">
          <div>
            <p className="mb-1 font-semibold">Tín hiệu và hiện tượng</p>
            <ul className="list-disc space-y-1 pl-5">
              {c.tinHieu.map((t) => <li key={t} className="font-mono text-[14px]">{t}</li>)}
              {c.hienTuong.map((t) => <li key={t}>{bo(t)}</li>)}
            </ul>
          </div>
          <div>
            <p className="mb-1 font-semibold">Nguyên nhân có thể</p>
            <ol className="list-decimal space-y-1 pl-5">{c.nguyenNhan.map((t) => <li key={t}>{bo(t)}</li>)}</ol>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Các bước (đã xáo trộn, có bước bẫy)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {conLai.length === 0 && <p className="text-muted-foreground text-[14px]">Đã đưa hết các bước sang trình tự.</p>}
            {conLai.map((t) => (
              <button key={t.key} draggable onDragStart={() => { keo.current = -1; (window as unknown as { _the?: The })._the = t }}
                onClick={() => setTrinhTu((x) => [...x, t])}
                className="hover:bg-muted flex w-full items-start gap-2 rounded-md border p-2 text-left text-[15px]">
                <Plus className="mt-0.5 size-4 shrink-0" /><span>{bo(t.text)}</span>
              </button>
            ))}
            <p className="text-muted-foreground text-[13px]">Bấm vào bước (hoặc kéo sang phải) để thêm vào cuối trình tự. Bước không thuộc sự cố này thì để lại đây.</p>
          </CardContent>
        </Card>
        <Card onDragOver={(e) => e.preventDefault()} onDrop={() => { const w = window as unknown as { _the?: The }; if (keo.current === -1 && w._the) { const t = w._the; setTrinhTu((x) => x.includes(t) ? x : [...x, t]); w._the = undefined; keo.current = null } }}>
          <CardHeader><CardTitle className="text-base">Trình tự của tôi</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {trinhTu.length === 0 && <p className="text-muted-foreground rounded-md border border-dashed p-4 text-center text-[14px]">Kéo hoặc bấm các bước bên trái vào đây theo thứ tự.</p>}
            {trinhTu.map((t, k) => (
              <div key={t.key} draggable onDragStart={() => { keo.current = k }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.stopPropagation(); tha(k) }}
                className="bg-card flex items-start gap-2 rounded-md border p-2 text-[15px]">
                <GripVertical className="text-muted-foreground mt-0.5 size-4 shrink-0 cursor-grab" />
                <span className="w-5 shrink-0 font-semibold">{k + 1}.</span>
                <span className="flex-1">{bo(t.text)}</span>
                <span className="flex shrink-0 gap-0.5">
                  <Button variant="ghost" size="icon" className="size-7" aria-label="Lên" onClick={() => doi(k, k - 1)}><ArrowUp className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-7" aria-label="Xuống" onClick={() => doi(k, k + 1)}><ArrowDown className="size-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-7" aria-label="Bỏ ra" onClick={() => setTrinhTu((x) => x.filter((y) => y !== t))}><X className="size-4" /></Button>
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {nhanh.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Ghép bước với nguyên nhân</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-muted-foreground text-[13px]">Mỗi bước dưới đây chỉ làm khi gặp một số nguyên nhân. Tích các nguyên nhân mà bước đó dùng cho (chọn được nhiều).</p>
            {nhanh.map((b, k) => (
              <div key={k} className="rounded-md border p-3">
                <p className="mb-2 text-[15px]">{bo(b.text)}</p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {Array.from({ length: soNguyenNhan }, (_, n) => n + 1).map((n) => (
                    <label key={n} className="flex items-center gap-1.5 text-[14px]">
                      <Checkbox checked={ghep[k].includes(n)} onCheckedChange={(v) => setGhep((g) => g.map((x, j) => j !== k ? x : v ? [...x, n] : x.filter((y) => y !== n)))} />
                      Nguyên nhân {n}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end"><Button onClick={() => onNop(cham(c, trinhTu, ghep, giay))} disabled={trinhTu.length === 0}>Nộp</Button></div>
    </div>
  )
}

function KetQuaCau({ c, kq, cuoi, onTiep }: { c: CauDT; kq: KetQua; cuoi: boolean; onTiep: () => void }) {
  const { chung, nhanh } = chuanBi(c)
  const vaoOnLai = kq.diem < 100 || kq.giay > GIOI_HAN
  const soDong = Math.max(chung.length, kq.trinhTu.length)
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[13px]">{c.maHieu} lần {c.lan} · Điều {c.dieu} · trang {c.trangTu}{c.trangDen !== c.trangTu ? `–${c.trangDen}` : ""}</p>
            <CardTitle className="text-[20px] leading-snug">{c.ten}</CardTitle>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[28px] font-bold tabular-nums">{kq.diem}%</span>
            <div className="space-y-1 text-[13px]"><KetLuan kq={kq} /><div>{kq.giay} giây (quy định {GIOI_HAN} giây)</div></div>
          </div>
        </CardHeader>
        <CardContent className="space-y-1 text-[14px]">
          {vaoOnLai && <p>Sự cố này đã được thêm vào <b>Cần ôn lại</b>, hẹn hỏi lại vào ngày mai.</p>}
          <Button variant="outline" size="sm"><FileText className="size-4" />Xem bản gốc (minh họa)</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Đối chiếu trình tự</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead className="w-10">#</TableHead><TableHead>Trình tự của bạn</TableHead><TableHead>Quy trình chuẩn</TableHead></TableRow></TableHeader>
            <TableBody>
              {Array.from({ length: soDong }, (_, k) => {
                const t = kq.trinhTu[k]
                return (
                  <TableRow key={k}>
                    <TableCell className="align-top">{k + 1}</TableCell>
                    <TableCell className={cn("align-top whitespace-normal", t && (kq.dungViTri[k] ? "bg-green-50" : "bg-red-50"))}>
                      {t ? <span className="flex gap-1.5">{kq.dungViTri[k] ? <Check className="size-4 shrink-0 text-green-700" /> : <X className="size-4 shrink-0 text-red-700" />}<span>{bo(t.text)}{t.bay && <b className="text-red-800"> (bước bẫy, không thuộc sự cố này)</b>}{!t.bay && !kq.dungViTri[k] && <span className="text-red-800"> (sai vị trí, đúng là bước {t.viTri + 1})</span>}</span></span> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell className="align-top whitespace-normal">{chung[k] ? bo(chung[k].text) : ""}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          {chung.some((_, k) => !kq.trinhTu.some((t) => !t.bay && t.viTri === k)) && (
            <p className="mt-2 text-[14px] text-red-800">Bỏ sót: {chung.map((_b, k) => kq.trinhTu.some((t) => !t.bay && t.viTri === k) ? null : `bước ${k + 1}`).filter(Boolean).join(", ")}.</p>
          )}
        </CardContent>
      </Card>

      {nhanh.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">Đối chiếu ghép nguyên nhân</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {nhanh.map((b, k) => (
              <div key={k} className={cn("rounded-md border p-3 text-[14px]", kq.dungNhanh[k] ? "bg-green-50" : "bg-red-50")}>
                <p className="mb-1 text-[15px]">{bo(b.text)}</p>
                <p>Bạn chọn: {kq.ghep[k].length ? [...kq.ghep[k]].sort().map((n) => `Nguyên nhân ${n}`).join(", ") : "chưa chọn"} · Quy trình: <b>{b.dieuKien}</b></p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
      <div className="flex justify-end"><Button onClick={onTiep}>{cuoi ? "Xem tổng kết" : "Câu tiếp"}</Button></div>
    </div>
  )
}

function TongKet({ bai, ketQua, onXong }: { bai: CauDT[]; ketQua: KetQua[]; onXong: () => void }) {
  const tb = Math.round(ketQua.reduce((s, k) => s + k.diem, 0) / ketQua.length)
  const onLai = bai.filter((_, k) => ketQua[k].diem < 100 || ketQua[k].giay > GIOI_HAN)
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Tổng kết phiên · điểm trung bình {tb}% · đạt {ketQua.filter((k) => k.diem === 100 && k.giay <= GIOI_HAN).length}/{ketQua.length} câu</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <Table>
          <TableHeader><TableRow><TableHead>Sự cố</TableHead><TableHead className="text-right">Điểm</TableHead><TableHead className="text-right">Thời gian</TableHead><TableHead>Kết quả</TableHead></TableRow></TableHeader>
          <TableBody>
            {bai.map((c, k) => (
              <TableRow key={c.id}><TableCell className="whitespace-normal">{c.maHieu} · Điều {c.dieu} · {c.ten}</TableCell><TableCell className="text-right">{ketQua[k].diem}%</TableCell><TableCell className="text-right">{ketQua[k].giay} giây</TableCell><TableCell><KetLuan kq={ketQua[k]} /></TableCell></TableRow>
            ))}
          </TableBody>
        </Table>
        {onLai.length > 0 && <p className="text-[14px]">Vừa vào <b>Cần ôn lại</b>: {onLai.map((c) => `${c.maHieu} Điều ${c.dieu}`).join("; ")}.</p>}
        <div className="flex justify-end"><Button onClick={onXong}>Về trang diễn tập</Button></div>
      </CardContent>
    </Card>
  )
}

