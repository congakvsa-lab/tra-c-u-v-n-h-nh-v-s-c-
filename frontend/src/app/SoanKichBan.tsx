// Biểu mẫu soạn một kịch bản mô phỏng (F23): điền từng ô, trạng thái ban đầu chọn bằng cách bấm thiết bị trên sơ đồ.
// Máy chủ kiểm tra lại toàn bộ khi lưu (R13) và trả về chỗ sai.
import { useState } from "react"
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { SoDo } from "./MoPhong"
import { NHOM_KB, type Buoc, type HanhDong, type KichBan, type Moc, type ThongSo, type TT, type TTMayPhat, type TruongHop } from "./moPhongLogic"
import { THIET_BI, tenTB, trangThaiThuong } from "./soDoDN4"

const TEN_MF: Record<TTMayPhat, string> = { chay: "Đang phát", dung: "Không chạy", "su-co": "Dừng sự cố" }
const MAY_PHAT = ["H1", "H2"] as const
const maMoi = (dau: string) => `${dau}-${Math.random().toString(36).slice(2, 8)}`

/** Một mốc diễn biến ở dạng chữ để điền; chuyển về dạng lưu khi bấm Lưu */
type MocNhap = { t: string; co: string; canhBao: string; coi: boolean; doi: string; so: string; mayPhat: Partial<Record<"H1" | "H2", TTMayPhat>> }
type BuocNhap = { loai: "hd"; hd: string; nguon: string } | { loai: "tb"; tb: string; tt: TT; nguon: string }
type THNhap = { id: string; ten: string; nhomTH: string; nguon: string; boQuaLD: string; ketQua: { hd: string; text: string }[]; dienBien: MocNhap[]; buoc: BuocNhap[]
  /** phần GĐ12 chưa soạn được ở biểu mẫu này (GĐ13): giữ nguyên khi lưu */
  them?: Pick<TruongHop, "baiHoc" | "dapAnBaoCao" | "nguyHiem"> }
type ThongSoNhap = ThongSo & { giaTri: string }
export type Nhap = {
  ten: string; nhom: 1 | 2 | 3; nguon: string; thoiGianChuan: string; ghiChu: string
  tt: Record<string, TT>; mayPhat: Partial<Record<"H1" | "H2", TTMayPhat>>
  thongSo: ThongSoNhap[]; dienBien: MocNhap[]; hanhDong: HanhDong[]; truongHop: THNhap[]
  them?: Pick<KichBan, "mucKiemTra" | "dapAnBaoCao">
}

const tuMoc = (m: Moc): MocNhap => ({
  t: String(m.t), co: (m.co ?? []).map((c) => `${c.tu}: ${c.co}`).join("\n"), canhBao: (m.canhBao ?? []).join("\n"), coi: !!m.coi,
  doi: Object.entries(m.doi ?? {}).map(([k, v]) => `${k} ${v === "dong" ? "đóng" : "mở"}`).join(", "),
  so: Object.entries(m.so ?? {}).map(([k, v]) => `${k} = ${v}`).join(", "), mayPhat: { ...(m.mayPhat ?? {}) },
})
const mocTrong = (): MocNhap => ({ t: "", co: "", canhBao: "", coi: false, doi: "", so: "", mayPhat: {} })
const thTrong = (): THNhap => ({ id: maMoi("th"), ten: "", nhomTH: "A", nguon: "", boQuaLD: "", ketQua: [], dienBien: [], buoc: [] })

/** Kịch bản đã lưu -> dữ liệu điền */
export function tuKichBan(kb: KichBan): Nhap {
  return {
    ten: kb.ten, nhom: kb.nhom, nguon: kb.nguon, thoiGianChuan: String(kb.thoiGianChuan), ghiChu: kb.banDau.ghiChu.join("\n"),
    tt: { ...trangThaiThuong(), ...kb.banDau.tt }, mayPhat: { ...(kb.banDau.mayPhat ?? {}) },
    thongSo: kb.thongSo.map((t) => ({ ...t, giaTri: kb.banDau.so[t.ma] !== undefined ? String(kb.banDau.so[t.ma]) : "" })),
    dienBien: kb.dienBien.map(tuMoc), hanhDong: kb.hanhDong.map((h) => ({ ...h })),
    truongHop: kb.truongHop.map((th) => ({
      id: th.id, ten: th.ten, nhomTH: th.nhomTH, nguon: th.nguon, boQuaLD: th.boQuaLD.join(", "),
      ketQua: Object.entries(th.ketQua ?? {}).map(([hd, text]) => ({ hd, text })), dienBien: (th.dienBien ?? []).map(tuMoc),
      buoc: th.buoc.map((b): BuocNhap => ("tb" in b ? { loai: "tb", tb: b.tb, tt: b.tt, nguon: b.nguon ?? "" } : { loai: "hd", hd: b.hd, nguon: b.nguon ?? "" })),
      them: { ...(th.baiHoc ? { baiHoc: th.baiHoc } : {}), ...(th.dapAnBaoCao ? { dapAnBaoCao: th.dapAnBaoCao } : {}), ...(th.nguyHiem ? { nguyHiem: th.nguyHiem } : {}) },
    })),
    them: { ...(kb.mucKiemTra ? { mucKiemTra: kb.mucKiemTra } : {}), ...(kb.dapAnBaoCao ? { dapAnBaoCao: kb.dapAnBaoCao } : {}) },
  }
}

export const kichBanTrong = (): Nhap => ({
  ten: "", nhom: 2, nguon: "", thoiGianChuan: "10", ghiChu: "", tt: trangThaiThuong(), mayPhat: { H1: "chay", H2: "chay" },
  thongSo: [{ ma: "H1.P", ten: "H1 – P", donVi: "MW", giaTri: "170" }, { ma: "H2.P", ten: "H2 – P", donVi: "MW", giaTri: "170" }],
  dienBien: [mocTrong()], hanhDong: [{ id: maMoi("hd"), ten: "Xác nhận sự cố, reset còi" }], truongHop: [thTrong()],
})

const soDoc = (x: string) => Number(x.trim().replace(",", "."))

/** Dữ liệu điền -> kịch bản để gửi máy chủ. Lỗi cách ghi (ví dụ "273 mở" viết sai) trả về danh sách. */
export function sangKichBan(n: Nhap): { kb: Omit<KichBan, "id" | "nhaMay">; loi: string[] } {
  const loi: string[] = []
  const moc = (m: MocNhap, noi: string): Moc => {
    const r: Moc = { t: m.t.trim() === "" ? NaN : soDoc(m.t) }
    if (Number.isNaN(r.t)) loi.push(`${noi}: điền số giây`)
    const co = m.co.split("\n").map((x) => x.trim()).filter(Boolean).map((x) => {
      const i = x.indexOf(":")
      if (i < 0) { loi.push(`${noi}: cờ rơ-le «${x}» cần ghi dạng «Tủ: cờ», ví dụ «REC670: Trip»`); return null }
      return { tu: x.slice(0, i).trim(), co: x.slice(i + 1).trim() }
    }).filter((x): x is { tu: string; co: string } => !!x)
    if (co.length) r.co = co
    const cb = m.canhBao.split("\n").map((x) => x.trim()).filter(Boolean)
    if (cb.length) r.canhBao = cb
    if (m.coi) r.coi = true
    const doi: Record<string, TT> = {}
    for (const x of m.doi.split(",").map((y) => y.trim()).filter(Boolean)) {
      const k = x.match(/^(.+?)\s*:?\s*(đóng|mở)$/i)
      if (!k) { loi.push(`${noi}: «${x}» cần ghi dạng «273 mở» hoặc «QFB3 đóng»`); continue }
      doi[k[1].trim()] = k[2].toLowerCase() === "đóng" ? "dong" : "mo"
    }
    if (Object.keys(doi).length) r.doi = doi
    const so: Record<string, number> = {}
    for (const x of m.so.split(",").map((y) => y.trim()).filter(Boolean)) {
      const k = x.match(/^(.+?)\s*[=:]\s*(-?[\d.,]+)$/)
      if (!k) { loi.push(`${noi}: thông số «${x}» cần ghi dạng «H1.P = 0»`); continue }
      so[k[1].trim()] = soDoc(k[2])
    }
    if (Object.keys(so).length) r.so = so
    const mf = Object.fromEntries(Object.entries(m.mayPhat).filter(([, v]) => v)) as Record<string, TTMayPhat>
    if (Object.keys(mf).length) r.mayPhat = mf
    return r
  }
  const soBD: Record<string, number> = {}
  n.thongSo.forEach((t, i) => {
    if (t.giaTri.trim() === "") return
    const v = soDoc(t.giaTri)
    if (Number.isNaN(v)) loi.push(`Thông số dòng ${i + 1}: giá trị ban đầu phải là số`)
    else soBD[t.ma.trim()] = v
  })
  const truongHop: TruongHop[] = n.truongHop.map((th, i) => {
    const noi = `Trường hợp ${i + 1}${th.ten ? ` «${th.ten}»` : ""}`
    const kq = Object.fromEntries(th.ketQua.filter((x) => x.hd && x.text.trim()).map((x) => [x.hd, x.text.trim()]))
    const dbr = th.dienBien.filter((m) => !laMocTrong(m)).map((m, j) => moc(m, `${noi}, diễn biến riêng mốc ${j + 1}`))
    return {
      id: th.id, ten: th.ten.trim(), nhomTH: th.nhomTH.trim(), nguon: th.nguon.trim(),
      boQuaLD: th.boQuaLD.split(",").map((x) => x.trim()).filter(Boolean),
      buoc: th.buoc.map((b): Buoc => (b.loai === "tb" ? { tb: b.tb, tt: b.tt, ...(b.nguon.trim() ? { nguon: b.nguon.trim() } : {}) } : { hd: b.hd, ...(b.nguon.trim() ? { nguon: b.nguon.trim() } : {}) })),
      ...(dbr.length ? { dienBien: dbr } : {}), ...(Object.keys(kq).length ? { ketQua: kq } : {}), ...(th.them ?? {}),
    }
  })
  const tg = soDoc(n.thoiGianChuan)
  return {
    loi,
    kb: {
      ten: n.ten.trim(), nhom: n.nhom, nguon: n.nguon.trim(), thoiGianChuan: tg,
      banDau: { tt: n.tt, so: soBD, ghiChu: n.ghiChu.split("\n").map((x) => x.trim()).filter(Boolean), mayPhat: { ...n.mayPhat } as Record<string, TTMayPhat> },
      thongSo: n.thongSo.filter((t) => t.ma.trim() || t.ten.trim()).map((t) => ({ ma: t.ma.trim(), ten: t.ten.trim(), donVi: t.donVi.trim() })),
      dienBien: n.dienBien.filter((m) => !laMocTrong(m)).map((m, j) => moc(m, `Diễn biến chung, mốc ${j + 1}`)),
      hanhDong: n.hanhDong.map((h) => ({ id: h.id, ten: h.ten.trim(), ...(h.ketQua?.trim() ? { ketQua: h.ketQua.trim() } : {}), ...(h.bay ? { bay: true } : {}), ...(h.banDau ? { banDau: true } : {}) })),
      truongHop, ...(n.them ?? {}),
    },
  }
}
const laMocTrong = (m: MocNhap) => !m.t.trim() && !m.co.trim() && !m.canhBao.trim() && !m.coi && !m.doi.trim() && !m.so.trim() && !Object.values(m.mayPhat).some(Boolean)

function doiCho<T>(a: T[], i: number, j: number) {
  if (j < 0 || j >= a.length) return a
  const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b
}

const O = ({ t, children, className }: { t: string; children: React.ReactNode; className?: string }) => (
  <label className={className ?? "space-y-1"}><span className="block text-[13px] font-medium">{t}</span>{children}</label>
)

/** Ô cần chú ý (do AI điền, F25): khóa "hd:<id>", "buoc:<số trường hợp>:<số bước>", "moc:<số mốc>" → ghi chú */
export type ChuY = Record<string, string>
const VANG = "rounded-md bg-amber-50 ring-1 ring-amber-300"
const GhiChuVang = ({ t }: { t?: string }) => (t ? <p className="col-span-full text-[12px] text-amber-800">⚠ {t}</p> : null)

export function SoanKichBan({ dau, tieuDe, dang, loiMayChu, onLuu, onHuy, onXemThu, chuY = {} }: {
  dau: Nhap; tieuDe: string; dang: boolean; loiMayChu: string[]
  onLuu: (n: Nhap) => void; onHuy: () => void; onXemThu?: () => void; chuY?: ChuY
}) {
  const [n, setN] = useState<Nhap>(dau)
  const set = (p: Partial<Nhap>) => setN((x) => ({ ...x, ...p }))
  const setTH = (i: number, p: Partial<THNhap>) => setN((x) => ({ ...x, truongHop: x.truongHop.map((t, k) => (k === i ? { ...t, ...p } : t)) }))
  const hdDung = n.hanhDong.filter((h) => !h.bay && h.ten.trim())

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{tieuDe}</h2>
        <div className="flex gap-2">
          {onXemThu && <Button variant="outline" onClick={onXemThu}>Xem thử</Button>}
          <Button variant="outline" onClick={onHuy}>Hủy</Button>
          <Button disabled={dang} onClick={() => onLuu(n)}>{dang && <Spinner className="size-4" />}Lưu</Button>
        </div>
      </div>
      {Object.keys(chuY).length > 0 && (
        <Alert className="border-amber-300 bg-amber-50">
          <AlertTitle>AI đã điền sẵn từ biên bản. Kiểm tra {Object.keys(chuY).length} chỗ nền vàng trước khi Lưu.</AlertTitle>
          <AlertDescription>
            Chưa bấm Lưu thì chưa có gì vào kho kịch bản.
            {Object.entries(chuY).filter(([k]) => k.startsWith("khac:")).length > 0 && (
              <ul className="mt-1 list-disc pl-5">{Object.entries(chuY).filter(([k]) => k.startsWith("khac:")).map(([k, v]) => <li key={k}>{v}</li>)}</ul>
            )}
          </AlertDescription>
        </Alert>
      )}
      {loiMayChu.length > 0 && (
        <Alert variant="destructive">
          <AlertTitle>Chưa lưu được. Cần sửa:</AlertTitle>
          <AlertDescription><ul className="list-disc pl-5">{loiMayChu.map((l, i) => <li key={i}>{l}</li>)}</ul></AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Thông tin chung</CardTitle></CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2">
          <O t="Tên kịch bản"><Input value={n.ten} onChange={(e) => set({ ten: e.target.value })} placeholder="Ví dụ: Trip MC 272 không thành công (50BF)" /></O>
          <O t="Nhóm">
            <NativeSelect className="w-full" value={n.nhom} onChange={(e) => set({ nhom: Number(e.target.value) as 1 | 2 | 3 })}>
              {([1, 2, 3] as const).map((k) => <NativeSelectOption key={k} value={k}>{NHOM_KB[k]}</NativeSelectOption>)}
            </NativeSelect>
          </O>
          <O t="Nguồn"><Input value={n.nguon} onChange={(e) => set({ nguon: e.target.value })} placeholder="Ví dụ: Biên bản 82/DN4_CA5 ngày 28/08/2026" /></O>
          <O t="Thời gian chuẩn (phút)"><Input inputMode="decimal" value={n.thoiGianChuan} onChange={(e) => set({ thoiGianChuan: e.target.value })} /></O>
          <O t="Tình huống trước khi xảy ra sự cố (mỗi dòng một ý)" className="space-y-1 sm:col-span-2"><Textarea rows={3} value={n.ghiChu} onChange={(e) => set({ ghiChu: e.target.value })} /></O>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Trạng thái ban đầu</CardTitle>
          <CardDescription>Bấm thiết bị trên sơ đồ để đổi đóng (đỏ) hoặc mở (xanh). Không kiểm tra liên động ở đây.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {MAY_PHAT.map((h) => (
              <O key={h} t={`Máy phát ${h}`} className="flex items-center gap-2">
                <NativeSelect value={n.mayPhat[h] ?? ""} onChange={(e) => set({ mayPhat: { ...n.mayPhat, [h]: (e.target.value || undefined) as TTMayPhat | undefined } })}>
                  <NativeSelectOption value="">Theo công suất</NativeSelectOption>
                  {(Object.keys(TEN_MF) as TTMayPhat[]).map((k) => <NativeSelectOption key={k} value={k}>{TEN_MF[k]}</NativeSelectOption>)}
                </NativeSelect>
              </O>
            ))}
            <Button size="sm" variant="ghost" onClick={() => set({ tt: trangThaiThuong() })}>Đặt về vận hành bình thường</Button>
          </div>
          <div className="rounded-md border"><SoDo tt={n.tt} mf={n.mayPhat as Record<string, TTMayPhat>} doiLuc={{}} onBam={(t) => set({ tt: { ...n.tt, [t.id]: n.tt[t.id] === "dong" ? "mo" : "dong" } })} /></div>
          <div>
            <p className="mb-1 text-[13px] font-medium">Thông số hiển thị (mã dùng trong diễn biến, ví dụ H1.P)</p>
            <div className="space-y-1.5">
              {n.thongSo.map((t, i) => (
                <div key={i} className="grid grid-cols-[1fr_2fr_1fr_1fr_auto] gap-2">
                  <Input aria-label="Mã" placeholder="Mã" value={t.ma} onChange={(e) => set({ thongSo: n.thongSo.map((x, k) => (k === i ? { ...x, ma: e.target.value } : x)) })} />
                  <Input aria-label="Tên" placeholder="Tên" value={t.ten} onChange={(e) => set({ thongSo: n.thongSo.map((x, k) => (k === i ? { ...x, ten: e.target.value } : x)) })} />
                  <Input aria-label="Đơn vị" placeholder="Đơn vị" value={t.donVi} onChange={(e) => set({ thongSo: n.thongSo.map((x, k) => (k === i ? { ...x, donVi: e.target.value } : x)) })} />
                  <Input aria-label="Giá trị ban đầu" placeholder="Ban đầu" value={t.giaTri} onChange={(e) => set({ thongSo: n.thongSo.map((x, k) => (k === i ? { ...x, giaTri: e.target.value } : x)) })} />
                  <Button size="icon" variant="ghost" aria-label="Xóa thông số" onClick={() => set({ thongSo: n.thongSo.filter((_, k) => k !== i) })}><Trash2 className="size-4" /></Button>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => set({ thongSo: [...n.thongSo, { ma: "", ten: "", donVi: "", giaTri: "" }] })}><Plus className="size-4" />Thêm thông số</Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Diễn biến chung (mọi trường hợp)</CardTitle>
          <CardDescription>Mỗi mốc là những gì xảy ra sau bấy nhiêu giây kể từ lúc bắt đầu.</CardDescription>
        </CardHeader>
        <CardContent><DsMoc ds={n.dienBien} chuY={chuY} onDoi={(dienBien) => set({ dienBien })} /></CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Nút hành động</CardTitle>
          <CardDescription>Gồm các bước đúng và vài bước bẫy (đánh dấu Bẫy). Khi tập, các nút hiện lẫn thứ tự. Kết quả (nếu có) hiện ra khi người tập bấm nút.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {n.hanhDong.map((h, i) => (
            <div key={h.id} className={cn("grid gap-2 sm:grid-cols-[2fr_2fr_auto_auto]", chuY[`hd:${h.id}`] && `${VANG} p-1.5`)}>
              <GhiChuVang t={chuY[`hd:${h.id}`]} />
              <Input aria-label="Tên hành động" placeholder="Tên hành động" value={h.ten} onChange={(e) => set({ hanhDong: n.hanhDong.map((x, k) => (k === i ? { ...x, ten: e.target.value } : x)) })} />
              <Input aria-label="Kết quả" placeholder="Kết quả hiện ra (không bắt buộc)" value={h.ketQua ?? ""} onChange={(e) => set({ hanhDong: n.hanhDong.map((x, k) => (k === i ? { ...x, ketQua: e.target.value } : x)) })} />
              <label className="flex items-center gap-1.5 text-[13px]"><Checkbox checked={!!h.bay} onCheckedChange={(v) => set({ hanhDong: n.hanhDong.map((x, k) => (k === i ? { ...x, bay: !!v } : x)) })} />Bẫy</label>
              <Button size="icon" variant="ghost" aria-label="Xóa hành động" onClick={() => set({ hanhDong: n.hanhDong.filter((_, k) => k !== i) })}><Trash2 className="size-4" /></Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => set({ hanhDong: [...n.hanhDong, { id: maMoi("hd"), ten: "" }] })}><Plus className="size-4" />Thêm hành động</Button>
        </CardContent>
      </Card>

      {n.truongHop.map((th, i) => (
        <Card key={th.id}>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle className="text-base">Trường hợp {i + 1}{th.ten && `: ${th.ten}`}</CardTitle>
              <CardDescription>Mỗi lượt tập, ứng dụng bốc ngẫu nhiên một trường hợp. Các trường hợp cùng nhóm tín hiệu thì chọn nguyên nhân nào trong nhóm cũng tính đúng.</CardDescription>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setN((x) => ({ ...x, truongHop: [...x.truongHop.slice(0, i + 1), { ...structuredClone(th), id: maMoi("th"), ten: `${th.ten} (bản sao)` }, ...x.truongHop.slice(i + 1)] }))}><Copy className="size-4" />Nhân bản</Button>
              <Button size="sm" variant="ghost" onClick={() => setN((x) => ({ ...x, truongHop: x.truongHop.filter((_, k) => k !== i) }))}><Trash2 className="size-4" />Xóa</Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-[3fr_1fr_2fr]">
              <O t="Nguyên nhân"><Input value={th.ten} onChange={(e) => setTH(i, { ten: e.target.value })} /></O>
              <O t="Nhóm tín hiệu"><Input value={th.nhomTH} onChange={(e) => setTH(i, { nhomTH: e.target.value })} placeholder="A" /></O>
              <O t="Nguồn"><Input value={th.nguon} onChange={(e) => setTH(i, { nguon: e.target.value })} placeholder="Biên bản 82/DN4_CA5, mục 4.1" /></O>
              <O t="Thiết bị được bỏ qua liên động (cách nhau dấu phẩy)" className="space-y-1 sm:col-span-3"><Input value={th.boQuaLD} onChange={(e) => setTH(i, { boQuaLD: e.target.value })} placeholder="Ví dụ: 271-1, 271-4" /></O>
            </div>

            <div>
              <p className="mb-1 text-[13px] font-medium">Các bước đúng, theo thứ tự</p>
              <div className="space-y-1.5">
                {th.buoc.map((b, j) => (
                  <div key={j} className={cn("grid items-center gap-2 sm:grid-cols-[2rem_9rem_minmax(0,3fr)_minmax(0,2fr)_auto]", chuY[`buoc:${i}:${j}`] && `${VANG} p-1.5`)}>
                    <GhiChuVang t={chuY[`buoc:${i}:${j}`]} />
                    <span className="text-muted-foreground text-[13px]">{j + 1}.</span>
                    <NativeSelect aria-label="Loại bước" value={b.loai} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? (e.target.value === "tb" ? { loai: "tb", tb: THIET_BI[0].id, tt: "mo", nguon: x.nguon } : { loai: "hd", hd: hdDung[0]?.id ?? "", nguon: x.nguon }) : x)) })}>
                      <NativeSelectOption value="hd">Hành động</NativeSelectOption>
                      <NativeSelectOption value="tb">Thao tác thiết bị</NativeSelectOption>
                    </NativeSelect>
                    {b.loai === "hd" ? (
                      <NativeSelect aria-label="Hành động" className="w-full" value={b.hd} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? { ...b, hd: e.target.value } : x)) })}>
                        {!hdDung.some((h) => h.id === b.hd) && <NativeSelectOption value={b.hd}>— chọn hành động —</NativeSelectOption>}
                        {hdDung.map((h) => <NativeSelectOption key={h.id} value={h.id}>{h.ten}</NativeSelectOption>)}
                      </NativeSelect>
                    ) : (
                      <div className="flex gap-2">
                        <NativeSelect aria-label="Đóng hoặc mở" value={b.tt} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? { ...b, tt: e.target.value as TT } : x)) })}>
                          <NativeSelectOption value="dong">Đóng</NativeSelectOption>
                          <NativeSelectOption value="mo">Mở</NativeSelectOption>
                        </NativeSelect>
                        <NativeSelect aria-label="Thiết bị" className="w-full" value={b.tb} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? { ...b, tb: e.target.value } : x)) })}>
                          {THIET_BI.map((t) => <NativeSelectOption key={t.id} value={t.id}>{tenTB(t.id)}</NativeSelectOption>)}
                        </NativeSelect>
                      </div>
                    )}
                    <Input aria-label="Nguồn của bước" placeholder="Nguồn, ví dụ mục 4.1, Bước 5" value={b.nguon} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? { ...x, nguon: e.target.value } : x)) })} />
                    <div className="flex">
                      <Button size="icon" variant="ghost" aria-label="Lên" onClick={() => setTH(i, { buoc: doiCho(th.buoc, j, j - 1) })}><ArrowUp className="size-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label="Xuống" onClick={() => setTH(i, { buoc: doiCho(th.buoc, j, j + 1) })}><ArrowDown className="size-4" /></Button>
                      <Button size="icon" variant="ghost" aria-label="Xóa bước" onClick={() => setTH(i, { buoc: th.buoc.filter((_, k) => k !== j) })}><Trash2 className="size-4" /></Button>
                    </div>
                  </div>
                ))}
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setTH(i, { buoc: [...th.buoc, { loai: "hd", hd: hdDung[0]?.id ?? "", nguon: "" }] })}><Plus className="size-4" />Thêm bước hành động</Button>
                  <Button size="sm" variant="outline" onClick={() => setTH(i, { buoc: [...th.buoc, { loai: "tb", tb: THIET_BI[0].id, tt: "mo", nguon: "" }] })}><Plus className="size-4" />Thêm thao tác thiết bị</Button>
                </div>
              </div>
            </div>

            <div>
              <p className="mb-1 text-[13px] font-medium">Kết quả riêng của trường hợp này (thay cho kết quả chung của nút)</p>
              <div className="space-y-1.5">
                {th.ketQua.map((x, j) => (
                  <div key={j} className="grid gap-2 sm:grid-cols-[2fr_3fr_auto]">
                    <NativeSelect aria-label="Hành động" className="w-full" value={x.hd} onChange={(e) => setTH(i, { ketQua: th.ketQua.map((y, k) => (k === j ? { ...y, hd: e.target.value } : y)) })}>
                      {n.hanhDong.map((h) => <NativeSelectOption key={h.id} value={h.id}>{h.ten || "(chưa đặt tên)"}</NativeSelectOption>)}
                    </NativeSelect>
                    <Input aria-label="Kết quả" value={x.text} onChange={(e) => setTH(i, { ketQua: th.ketQua.map((y, k) => (k === j ? { ...y, text: e.target.value } : y)) })} />
                    <Button size="icon" variant="ghost" aria-label="Xóa kết quả" onClick={() => setTH(i, { ketQua: th.ketQua.filter((_, k) => k !== j) })}><Trash2 className="size-4" /></Button>
                  </div>
                ))}
                <Button size="sm" variant="outline" onClick={() => setTH(i, { ketQua: [...th.ketQua, { hd: n.hanhDong[0]?.id ?? "", text: "" }] })}><Plus className="size-4" />Thêm kết quả riêng</Button>
              </div>
            </div>

            <div>
              <p className="mb-1 text-[13px] font-medium">Diễn biến riêng của trường hợp này (thêm vào diễn biến chung)</p>
              <DsMoc ds={th.dienBien} onDoi={(dienBien) => setTH(i, { dienBien })} />
            </div>
          </CardContent>
        </Card>
      ))}
      <Button variant="outline" onClick={() => set({ truongHop: [...n.truongHop, thTrong()] })}><Plus className="size-4" />Thêm trường hợp nguyên nhân</Button>

      <div className="flex justify-end gap-2 border-t pt-3">
        <Button variant="outline" onClick={onHuy}>Hủy</Button>
        <Button disabled={dang} onClick={() => onLuu(n)}>{dang && <Spinner className="size-4" />}Lưu</Button>
      </div>
    </div>
  )
}

function DsMoc({ ds, onDoi, chuY = {} }: { ds: MocNhap[]; onDoi: (ds: MocNhap[]) => void; chuY?: ChuY }) {
  const doi = (i: number, p: Partial<MocNhap>) => onDoi(ds.map((m, k) => (k === i ? { ...m, ...p } : m)))
  return (
    <div className="space-y-2">
      {ds.map((m, i) => (
        <div key={i} className={cn("grid gap-2 rounded-md border p-2 sm:grid-cols-[5rem_1fr_1fr]", chuY[`moc:${i}`] && VANG)}>
          <GhiChuVang t={chuY[`moc:${i}`]} />
          <O t="Giây"><Input inputMode="decimal" value={m.t} onChange={(e) => doi(i, { t: e.target.value })} /></O>
          <O t="Cờ rơ-le sáng (mỗi dòng «Tủ: cờ»)"><Textarea rows={2} value={m.co} placeholder="REC670: Trip" onChange={(e) => doi(i, { co: e.target.value })} /></O>
          <O t="Cảnh báo (mỗi dòng một cảnh báo)"><Textarea rows={2} value={m.canhBao} onChange={(e) => doi(i, { canhBao: e.target.value })} /></O>
          <label className="flex items-center gap-1.5 self-end pb-2 text-[13px]"><Checkbox checked={m.coi} onCheckedChange={(v) => doi(i, { coi: !!v })} />Còi kêu</label>
          <O t="Thiết bị tự đổi (ví dụ «273 mở, 274 mở»)"><Input value={m.doi} onChange={(e) => doi(i, { doi: e.target.value })} /></O>
          <O t="Thông số đổi (ví dụ «H1.P = 0»)"><Input value={m.so} onChange={(e) => doi(i, { so: e.target.value })} /></O>
          <div className="flex flex-wrap items-end gap-3 sm:col-span-3">
            {MAY_PHAT.map((h) => (
              <O key={h} t={`Máy phát ${h} chuyển sang`} className="space-y-1">
                <NativeSelect value={m.mayPhat[h] ?? ""} onChange={(e) => doi(i, { mayPhat: { ...m.mayPhat, [h]: (e.target.value || undefined) as TTMayPhat | undefined } })}>
                  <NativeSelectOption value="">Không đổi</NativeSelectOption>
                  {(Object.keys(TEN_MF) as TTMayPhat[]).map((k) => <NativeSelectOption key={k} value={k}>{TEN_MF[k]}</NativeSelectOption>)}
                </NativeSelect>
              </O>
            ))}
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => onDoi(ds.filter((_, k) => k !== i))}><Trash2 className="size-4" />Xóa mốc</Button>
          </div>
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => onDoi([...ds, mocTrong()])}><Plus className="size-4" />Thêm mốc</Button>
    </div>
  )
}
