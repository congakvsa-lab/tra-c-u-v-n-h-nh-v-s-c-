// Biểu mẫu soạn một kịch bản mô phỏng (F23, F38): điền từng ô, trạng thái ban đầu chọn bằng cách bấm thiết bị trên sơ đồ.
// Bảng kiểm tra (mục × trường hợp), bảng hành động (hành động × trường hợp, ô là số thứ tự bước), thao tác nguy hiểm,
// đáp án báo cáo, bài học. Máy chủ kiểm tra lại toàn bộ khi lưu (R13) và cảnh báo trường hợp chưa phân biệt được (R17).
import { useState } from "react"
import { ArrowDown, ArrowUp, Copy, ListChecks, Plus, Trash2 } from "lucide-react"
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
import { HINH_THUC_BAO_CAO, NHOM_KB, type Buoc, type DapAnBaoCao, type HanhDong, type KichBan, type Moc, type MucKiemTra, type ThongSo, type TT, type TTMayPhat, type TruongHop } from "./moPhongLogic"
import { THIET_BI, tenTB, trangThaiThuong } from "./soDoDN4"

const TEN_MF: Record<TTMayPhat, string> = { chay: "Đang phát", dung: "Không chạy", "su-co": "Dừng sự cố" }
const MAY_PHAT = ["H1", "H2"] as const
const maMoi = (dau: string) => `${dau}-${Math.random().toString(36).slice(2, 8)}`

/** Một mốc diễn biến ở dạng chữ để điền; chuyển về dạng lưu khi bấm Lưu */
type MocNhap = { t: string; co: string; canhBao: string; coi: boolean; doi: string; so: string; mayPhat: Partial<Record<"H1" | "H2", TTMayPhat>> }
type BuocNhap = { loai: "hd"; hd: string; nguon: string } | { loai: "tb"; tb: string; tt: TT; nguon: string }
type THNhap = { id: string; ten: string; nhomTH: string; nguon: string; boQuaLD: string; ketQua: { hd: string; text: string }[]; dienBien: MocNhap[]; buoc: BuocNhap[]
  baiHoc: string
  /** null: dùng đáp án báo cáo chung */
  dapAnRieng: string[] | null
  /** phần đáp án cũ không còn soạn ở đây (tình trạng, khả năng, thủ tục): giữ nguyên khi lưu */
  dapAnGoc?: DapAnBaoCao }
type ThongSoNhap = ThongSo & { giaTri: string }
type MucNhap = Omit<MucKiemTra, "phut"> & { phut: string }
/** Một thao tác nguy hiểm và các trường hợp mà thao tác đó là nguy hiểm */
type NguyHiemNhap = { tb: string; tt: TT; th: string[] }
export type Nhap = {
  ten: string; nhom: 1 | 2 | 3; nguon: string; thoiGianChuan: string; ghiChu: string
  tt: Record<string, TT>; mayPhat: Partial<Record<"H1" | "H2", TTMayPhat>>
  thongSo: ThongSoNhap[]; dienBien: MocNhap[]; hanhDong: HanhDong[]; truongHop: THNhap[]
  mucKiemTra: MucNhap[]; hinhThuc: string[]; dapAnGoc?: DapAnBaoCao; nguyHiem: NguyHiemNhap[]
}

const tuMoc = (m: Moc): MocNhap => ({
  t: String(m.t), co: (m.co ?? []).map((c) => `${c.tu}: ${c.co}`).join("\n"), canhBao: (m.canhBao ?? []).join("\n"), coi: !!m.coi,
  doi: Object.entries(m.doi ?? {}).map(([k, v]) => `${k} ${v === "dong" ? "đóng" : "mở"}`).join(", "),
  so: Object.entries(m.so ?? {}).map(([k, v]) => `${k} = ${v}`).join(", "), mayPhat: { ...(m.mayPhat ?? {}) },
})
const mocTrong = (): MocNhap => ({ t: "", co: "", canhBao: "", coi: false, doi: "", so: "", mayPhat: {} })
const thTrong = (): THNhap => ({ id: maMoi("th"), ten: "", nhomTH: "A", nguon: "", boQuaLD: "", ketQua: [], dienBien: [], buoc: [], baiHoc: "", dapAnRieng: null })
const mucTrong = (): MucNhap => ({ id: maMoi("kt"), gi: "", thongSo: "", viTri: "", phut: "2", ketQua: {}, can: [] })
const khoaNH = (x: { tb: string; tt: TT }) => `${x.tt}:${x.tb}`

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
      baiHoc: th.baiHoc ?? "", dapAnRieng: th.dapAnBaoCao ? [...th.dapAnBaoCao.hinhThuc] : null, dapAnGoc: th.dapAnBaoCao,
    })),
    mucKiemTra: (kb.mucKiemTra ?? []).map((m) => ({ ...m, phut: String(m.phut), ketQua: { ...m.ketQua }, can: [...m.can] })),
    hinhThuc: [...(kb.dapAnBaoCao?.hinhThuc ?? [])], dapAnGoc: kb.dapAnBaoCao,
    nguyHiem: kb.truongHop.reduce<NguyHiemNhap[]>((ds, th) => {
      for (const x of th.nguyHiem ?? []) {
        const co = ds.find((y) => khoaNH(y) === khoaNH(x))
        if (co) co.th.push(th.id)
        else ds.push({ tb: x.tb, tt: x.tt, th: [th.id] })
      }
      return ds
    }, []),
  }
}

export const kichBanTrong = (): Nhap => ({
  ten: "", nhom: 2, nguon: "", thoiGianChuan: "10", ghiChu: "", tt: trangThaiThuong(), mayPhat: { H1: "chay", H2: "chay" },
  thongSo: [{ ma: "H1.P", ten: "H1 – P", donVi: "MW", giaTri: "170" }, { ma: "H2.P", ten: "H2 – P", donVi: "MW", giaTri: "170" }],
  dienBien: [mocTrong()], hanhDong: [{ id: maMoi("hd"), ten: "Xác nhận sự cố, reset còi", banDau: true }], truongHop: [thTrong()],
  mucKiemTra: [], hinhThuc: [], nguyHiem: [],
})

/** Đáp án báo cáo để lưu: hình thức đã chọn, giữ các phần cũ; không còn gì thì bỏ */
const dapAn = (hinhThuc: string[], goc?: DapAnBaoCao): DapAnBaoCao | undefined => {
  const d = { tinhTrang: "", khaNang: "", thuTuc: [], ...goc, hinhThuc: HINH_THUC_BAO_CAO.filter((h) => hinhThuc.includes(h)) }
  return d.hinhThuc.length || d.tinhTrang || d.khaNang || d.thuTuc.length ? d : undefined
}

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
  const maTH = new Set(n.truongHop.map((t) => t.id))
  const truongHop: TruongHop[] = n.truongHop.map((th, i) => {
    const noi = `Trường hợp ${i + 1}${th.ten ? ` «${th.ten}»` : ""}`
    const rieng = th.dapAnRieng ? dapAn(th.dapAnRieng, th.dapAnGoc) : undefined
    const nh = n.nguyHiem.filter((x) => x.th.includes(th.id)).map((x) => ({ tb: x.tb, tt: x.tt }))
    const kq = Object.fromEntries(th.ketQua.filter((x) => x.hd && x.text.trim()).map((x) => [x.hd, x.text.trim()]))
    const dbr = th.dienBien.filter((m) => !laMocTrong(m)).map((m, j) => moc(m, `${noi}, diễn biến riêng mốc ${j + 1}`))
    return {
      id: th.id, ten: th.ten.trim(), nhomTH: th.nhomTH.trim(), nguon: th.nguon.trim(),
      boQuaLD: th.boQuaLD.split(",").map((x) => x.trim()).filter(Boolean),
      buoc: th.buoc.map((b): Buoc => (b.loai === "tb" ? { tb: b.tb, tt: b.tt, ...(b.nguon.trim() ? { nguon: b.nguon.trim() } : {}) } : { hd: b.hd, ...(b.nguon.trim() ? { nguon: b.nguon.trim() } : {}) })),
      ...(dbr.length ? { dienBien: dbr } : {}), ...(Object.keys(kq).length ? { ketQua: kq } : {}),
      ...(th.baiHoc.trim() ? { baiHoc: th.baiHoc.trim() } : {}), ...(rieng ? { dapAnBaoCao: rieng } : {}), ...(nh.length ? { nguyHiem: nh } : {}),
    }
  })
  const mucKiemTra: MucKiemTra[] = n.mucKiemTra.map((m, i) => {
    const phut = m.phut.trim() === "" ? NaN : soDoc(m.phut)
    if (Number.isNaN(phut) || phut < 0) loi.push(`Bảng kiểm tra dòng ${i + 1}: thời gian phải là số phút từ 0 trở lên`)
    return {
      id: m.id, gi: m.gi.trim(), thongSo: m.thongSo.trim(), viTri: m.viTri.trim(), phut: Number.isNaN(phut) ? 0 : phut,
      ketQua: Object.fromEntries(Object.entries(m.ketQua).map(([k, v]) => [k, v.trim()]).filter(([k, v]) => v && maTH.has(k))),
      can: m.can.filter((k) => maTH.has(k)),
    }
  })
  const daChung = dapAn(n.hinhThuc, n.dapAnGoc)
  const tg = soDoc(n.thoiGianChuan)
  return {
    loi,
    kb: {
      ten: n.ten.trim(), nhom: n.nhom, nguon: n.nguon.trim(), thoiGianChuan: tg,
      banDau: { tt: n.tt, so: soBD, ghiChu: n.ghiChu.split("\n").map((x) => x.trim()).filter(Boolean), mayPhat: { ...n.mayPhat } as Record<string, TTMayPhat> },
      thongSo: n.thongSo.filter((t) => t.ma.trim() || t.ten.trim()).map((t) => ({ ma: t.ma.trim(), ten: t.ten.trim(), donVi: t.donVi.trim() })),
      dienBien: n.dienBien.filter((m) => !laMocTrong(m)).map((m, j) => moc(m, `Diễn biến chung, mốc ${j + 1}`)),
      hanhDong: n.hanhDong.map((h) => ({ id: h.id, ten: h.ten.trim(), ...(h.ketQua?.trim() ? { ketQua: h.ketQua.trim() } : {}), ...(h.bay ? { bay: true } : {}), ...(h.banDau ? { banDau: true } : {}) })),
      truongHop, mucKiemTra, ...(daChung ? { dapAnBaoCao: daChung } : {}),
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

export function SoanKichBan({ dau, tieuDe, dang, loiMayChu, onLuu, onHuy, onXemThu, onPhanBiet, chuY = {} }: {
  dau: Nhap; tieuDe: string; dang: boolean; loiMayChu: string[]
  onLuu: (n: Nhap) => void; onHuy: () => void; onXemThu?: () => void; chuY?: ChuY
  /** R17: trả về danh sách cảnh báo (rỗng là phân biệt được hết) */
  onPhanBiet?: (n: Nhap) => Promise<string[] | null>
}) {
  const [n, setN] = useState<Nhap>(dau)
  const [pb, setPb] = useState<{ dang: boolean; ds: string[] | null }>({ dang: false, ds: null })
  const set = (p: Partial<Nhap>) => setN((x) => ({ ...x, ...p }))
  const setTH = (i: number, p: Partial<THNhap>) => setN((x) => ({ ...x, truongHop: x.truongHop.map((t, k) => (k === i ? { ...t, ...p } : t)) }))
  const hdDung = n.hanhDong.filter((h) => !h.bay && h.ten.trim())
  const kiemTraPB = async () => {
    if (!onPhanBiet) return
    setPb({ dang: true, ds: pb.ds })
    setPb({ dang: false, ds: await onPhanBiet(n) })
  }
  /** Nhân bản trường hợp: chép cả kết quả kiểm tra, dấu cần kiểm tra, thao tác nguy hiểm sang mã mới */
  const nhanBanTH = (i: number) => setN((x) => {
    const th = x.truongHop[i], id = maMoi("th")
    return {
      ...x,
      truongHop: [...x.truongHop.slice(0, i + 1), { ...structuredClone(th), id, ten: `${th.ten} (bản sao)` }, ...x.truongHop.slice(i + 1)],
      mucKiemTra: x.mucKiemTra.map((m) => ({ ...m, ketQua: th.id in m.ketQua ? { ...m.ketQua, [id]: m.ketQua[th.id] } : m.ketQua, can: m.can.includes(th.id) ? [...m.can, id] : m.can })),
      nguyHiem: x.nguyHiem.map((h) => (h.th.includes(th.id) ? { ...h, th: [...h.th, id] } : h)),
    }
  })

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

      <BangKiemTra n={n} set={set} pb={pb} onPhanBiet={onPhanBiet ? () => void kiemTraPB() : undefined} />

      <BangHanhDong n={n} set={set} setTH={setTH} chuY={chuY} />

      <BangNguyHiem n={n} set={set} />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Đáp án tham khảo phần Báo cáo</CardTitle>
          <CardDescription>Các hình thức báo cáo cần làm. Hiện cạnh lựa chọn của người tập ở bước 7, không tính điểm. Trường hợp nào khác thì đánh dấu riêng ở thẻ trường hợp đó.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2 sm:grid-cols-2">
          {HINH_THUC_BAO_CAO.map((h) => (
            <label key={h} className="flex items-center gap-2 text-[14px]">
              <Checkbox checked={n.hinhThuc.includes(h)} onCheckedChange={(v) => set({ hinhThuc: bat(n.hinhThuc, h, !!v) })} />{h}
            </label>
          ))}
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
              <Button size="sm" variant="ghost" onClick={() => nhanBanTH(i)}><Copy className="size-4" />Nhân bản</Button>
              <Button size="sm" variant="ghost" onClick={() => setN((x) => ({ ...x, truongHop: x.truongHop.filter((_, k) => k !== i), nguyHiem: x.nguyHiem.map((h) => ({ ...h, th: h.th.filter((t) => t !== th.id) })) }))}><Trash2 className="size-4" />Xóa</Button>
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
              <p className="mb-1 text-[13px] font-medium">Các bước đúng, theo thứ tự (hành động thêm nhanh ở Bảng hành động; thao tác thiết bị thêm ở đây)</p>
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
                        <NativeSelect aria-label="Đóng hoặc mở" className="w-24 shrink-0" value={b.tt} onChange={(e) => setTH(i, { buoc: th.buoc.map((x, k) => (k === j ? { ...b, tt: e.target.value as TT } : x)) })}>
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

            <div className="grid gap-3 lg:grid-cols-2">
              <O t="Bài học chính (hiện ở bước 7)"><Textarea rows={3} value={th.baiHoc} onChange={(e) => setTH(i, { baiHoc: e.target.value })} placeholder="Ví dụ: Kiểm tra mạch giám sát cuộn cắt (TCS) định kỳ" /></O>
              <div className="space-y-1.5">
                <label className="flex items-center gap-2 text-[13px] font-medium">
                  <Checkbox checked={th.dapAnRieng !== null} onCheckedChange={(v) => setTH(i, { dapAnRieng: v ? [...n.hinhThuc] : null })} />
                  Đáp án báo cáo của trường hợp này khác đáp án chung
                </label>
                {th.dapAnRieng !== null && (
                  <div className="grid gap-1.5 pl-6">
                    {HINH_THUC_BAO_CAO.map((h) => (
                      <label key={h} className="flex items-center gap-2 text-[14px]">
                        <Checkbox checked={th.dapAnRieng!.includes(h)} onCheckedChange={(v) => setTH(i, { dapAnRieng: bat(th.dapAnRieng!, h, !!v) })} />{h}
                      </label>
                    ))}
                  </div>
                )}
              </div>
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

const bat = (ds: string[], x: string, co: boolean) => (co ? (ds.includes(x) ? ds : [...ds, x]) : ds.filter((y) => y !== x))
const nhanTH = (i: number) => `TH${i + 1}`

type SetNhap = (p: Partial<Nhap>) => void

/** F38(a): mỗi mục kiểm tra một khối; trong khối, mỗi trường hợp một ô kết quả kèm dấu "Cần kiểm tra" */
function BangKiemTra({ n, set, pb, onPhanBiet }: { n: Nhap; set: SetNhap; pb: { dang: boolean; ds: string[] | null }; onPhanBiet?: () => void }) {
  const doi = (i: number, p: Partial<MucNhap>) => set({ mucKiemTra: n.mucKiemTra.map((m, k) => (k === i ? { ...m, ...p } : m)) })
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle className="text-base">Bảng kiểm tra</CardTitle>
          <CardDescription>Bước 4: người tập chọn mục để kiểm tra, xem kết quả của trường hợp đang tập. Ô để trống tính là «Bình thường.». Đánh dấu «Cần kiểm tra» ở mục giúp nhận ra trường hợp đó.</CardDescription>
        </div>
        {onPhanBiet && <Button size="sm" variant="outline" disabled={pb.dang} onClick={onPhanBiet}>{pb.dang ? <Spinner className="size-4" /> : <ListChecks className="size-4" />}Kiểm tra phân biệt</Button>}
      </CardHeader>
      <CardContent className="space-y-3">
        {pb.ds && (pb.ds.length
          ? <Alert className="border-amber-300 bg-amber-50"><AlertTitle>Cần xem lại (vẫn lưu được)</AlertTitle><AlertDescription><ul className="list-disc pl-5">{pb.ds.map((x) => <li key={x}>{x}</li>)}</ul></AlertDescription></Alert>
          : <Alert className="border-green-300 bg-green-50"><AlertDescription className="text-[#15803D]">Các trường hợp cùng nhóm tín hiệu đều phân biệt được bằng mục kiểm tra; trường hợp nào cũng có mục cần kiểm tra.</AlertDescription></Alert>)}
        {n.mucKiemTra.map((m, i) => (
          <div key={m.id} className="space-y-2 rounded-md border p-2.5">
            <div className="grid gap-2 sm:grid-cols-[2rem_minmax(0,3fr)_minmax(0,3fr)_minmax(0,3fr)_5rem_auto] sm:items-end">
              <span className="text-muted-foreground pb-2 text-[13px]">{i + 1}.</span>
              <O t="Kiểm tra gì"><Input value={m.gi} onChange={(e) => doi(i, { gi: e.target.value })} placeholder="Mạch cuộn cắt Trip 1, Trip 2 MC 271" /></O>
              <O t="Thông số / dấu hiệu"><Input value={m.thongSo} onChange={(e) => doi(i, { thongSo: e.target.value })} placeholder="Tín hiệu TCS TC1/TC2" /></O>
              <O t="Vị trí"><Input value={m.viTri} onChange={(e) => doi(i, { viTri: e.target.value })} placeholder="Tủ máy cắt 271 tại trạm" /></O>
              <O t="Phút"><Input inputMode="decimal" value={m.phut} onChange={(e) => doi(i, { phut: e.target.value })} /></O>
              <div className="flex pb-0.5">
                <Button size="icon" variant="ghost" aria-label="Lên" onClick={() => set({ mucKiemTra: doiCho(n.mucKiemTra, i, i - 1) })}><ArrowUp className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Xuống" onClick={() => set({ mucKiemTra: doiCho(n.mucKiemTra, i, i + 1) })}><ArrowDown className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Xóa mục kiểm tra" onClick={() => set({ mucKiemTra: n.mucKiemTra.filter((_, k) => k !== i) })}><Trash2 className="size-4" /></Button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(15rem,1fr))]">
              {n.truongHop.map((th, j) => (
                <div key={th.id} className={cn("space-y-1 rounded-md p-1.5", m.can.includes(th.id) ? "bg-[#EFF6FF] ring-1 ring-[#93C5FD]" : "bg-muted/40")}>
                  <div className="flex items-center justify-between gap-2 text-[12.5px]">
                    <span className="truncate font-medium" title={th.ten}>{nhanTH(j)}{th.ten && ` · ${th.ten}`}</span>
                    <label className="flex shrink-0 items-center gap-1"><Checkbox checked={m.can.includes(th.id)} onCheckedChange={(v) => doi(i, { can: bat(m.can, th.id, !!v) })} />Cần kiểm tra</label>
                  </div>
                  <Textarea rows={2} aria-label={`Kết quả ${nhanTH(j)}`} placeholder="Bình thường." value={m.ketQua[th.id] ?? ""} onChange={(e) => doi(i, { ketQua: { ...m.ketQua, [th.id]: e.target.value } })} />
                </div>
              ))}
            </div>
          </div>
        ))}
        <Button size="sm" variant="outline" onClick={() => set({ mucKiemTra: [...n.mucKiemTra, mucTrong()] })}><Plus className="size-4" />Thêm mục kiểm tra</Button>
      </CardContent>
    </Card>
  )
}

/** F38(b): hàng là hành động, cột là trường hợp; ô ghi số thứ tự bước, bấm để thêm vào cuối hoặc bỏ khỏi trường hợp */
function BangHanhDong({ n, set, setTH, chuY }: { n: Nhap; set: SetNhap; setTH: (i: number, p: Partial<THNhap>) => void; chuY: ChuY }) {
  const doi = (i: number, p: Partial<HanhDong>) => set({ hanhDong: n.hanhDong.map((h, k) => (k === i ? { ...h, ...p } : h)) })
  const bam = (h: HanhDong, j: number) => {
    const th = n.truongHop[j]
    const co = th.buoc.some((b) => b.loai === "hd" && b.hd === h.id)
    setTH(j, { buoc: co ? th.buoc.filter((b) => !(b.loai === "hd" && b.hd === h.id)) : [...th.buoc, { loai: "hd", hd: h.id, nguon: "" }] })
  }
  const xoa = (i: number) => {
    const id = n.hanhDong[i].id
    set({ hanhDong: n.hanhDong.filter((_, k) => k !== i), truongHop: n.truongHop.map((t) => ({ ...t, buoc: t.buoc.filter((b) => !(b.loai === "hd" && b.hd === id)) })) })
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Bảng hành động</CardTitle>
        <CardDescription>Ô ở cột trường hợp ghi số thứ tự của hành động trong các bước đúng; bấm ô trống để thêm vào cuối, bấm ô có số để bỏ. Sắp lại thứ tự ở thẻ từng trường hợp. Đánh dấu «Xử lý ban đầu» cho hành động làm ngay ở bước 3. Kết quả (nếu có) hiện ra khi người tập bấm nút.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full text-[13px]">
            <thead className="bg-muted/50 text-left">
              <tr>
                <th className="px-2 py-1.5 font-semibold">Hành động</th>
                <th className="px-2 py-1.5 font-semibold">Kết quả hiện ra</th>
                <th className="w-px px-2 py-1.5 font-semibold whitespace-nowrap">Xử lý ban đầu</th>
                {n.truongHop.map((th, j) => <th key={th.id} className="w-12 px-1 py-1.5 text-center font-semibold" title={th.ten}>{nhanTH(j)}</th>)}
                <th className="w-px" />
              </tr>
            </thead>
            <tbody>
              {n.hanhDong.map((h, i) => (
                <tr key={h.id} className={cn("border-t align-top", chuY[`hd:${h.id}`] && "bg-amber-50")}>
                  <td className="min-w-56 px-2 py-1">
                    <Input aria-label="Tên hành động" placeholder="Tên hành động" value={h.ten} onChange={(e) => doi(i, { ten: e.target.value })} />
                    {h.bay && <p className="text-muted-foreground mt-0.5 text-[12px]">Bước bẫy của kịch bản cũ: không hiện khi diễn tập.</p>}
                    <GhiChuVang t={chuY[`hd:${h.id}`]} />
                  </td>
                  <td className="min-w-48 px-2 py-1"><Input aria-label="Kết quả" placeholder="Không bắt buộc" value={h.ketQua ?? ""} onChange={(e) => doi(i, { ketQua: e.target.value })} /></td>
                  <td className="px-2 py-1 text-center"><Checkbox className="mt-2" aria-label="Xử lý ban đầu" checked={!!h.banDau} onCheckedChange={(v) => doi(i, { banDau: !!v })} /></td>
                  {n.truongHop.map((th, j) => {
                    const so = th.buoc.findIndex((b) => b.loai === "hd" && b.hd === h.id)
                    return (
                      <td key={th.id} className="px-1 py-1 text-center">
                        <button type="button" disabled={!!h.bay || !h.ten.trim()} onClick={() => bam(h, j)}
                          aria-label={so >= 0 ? `Bỏ khỏi ${nhanTH(j)}` : `Thêm vào ${nhanTH(j)}`}
                          className={cn("mt-0.5 h-8 w-10 rounded-md border text-[13px] tabular-nums disabled:opacity-40",
                            so >= 0 ? "border-[#0284C7] bg-[#EFF6FF] font-semibold text-[#1E3A8A]" : "text-muted-foreground border-dashed hover:bg-muted")}>
                          {so >= 0 ? so + 1 : "+"}
                        </button>
                      </td>
                    )
                  })}
                  <td className="px-1 py-1"><Button size="icon" variant="ghost" aria-label="Xóa hành động" onClick={() => xoa(i)}><Trash2 className="size-4" /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button size="sm" variant="outline" onClick={() => set({ hanhDong: [...n.hanhDong, { id: maMoi("hd"), ten: "" }] })}><Plus className="size-4" />Thêm hành động</Button>
      </CardContent>
    </Card>
  )
}

/** C67: thao tác trên sơ đồ mà làm là lỗi nghiêm trọng, đánh dấu theo từng trường hợp */
function BangNguyHiem({ n, set }: { n: Nhap; set: SetNhap }) {
  const doi = (i: number, p: Partial<NguyHiemNhap>) => set({ nguyHiem: n.nguyHiem.map((h, k) => (k === i ? { ...h, ...p } : h)) })
  const tatCa = n.truongHop.map((t) => t.id)
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Thao tác nguy hiểm</CardTitle>
        <CardDescription>Người tập làm thao tác này trên sơ đồ ở trường hợp được đánh dấu là lỗi nghiêm trọng: Không đạt dù điểm cao.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {n.nguyHiem.length > 0 && (
          <div className="overflow-x-auto rounded-md border">
            <table className="w-full text-[13px]">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-2 py-1.5 font-semibold">Thao tác</th>
                  {n.truongHop.map((th, j) => <th key={th.id} className="w-12 px-1 py-1.5 text-center font-semibold" title={th.ten}>{nhanTH(j)}</th>)}
                  <th className="w-px" />
                </tr>
              </thead>
              <tbody>
                {n.nguyHiem.map((h, i) => (
                  <tr key={i} className="border-t">
                    <td className="px-2 py-1">
                      <div className="flex gap-2">
                        <NativeSelect aria-label="Đóng hoặc mở" className="w-24 shrink-0" value={h.tt} onChange={(e) => doi(i, { tt: e.target.value as TT })}>
                          <NativeSelectOption value="dong">Đóng</NativeSelectOption>
                          <NativeSelectOption value="mo">Mở</NativeSelectOption>
                        </NativeSelect>
                        <NativeSelect aria-label="Thiết bị" value={h.tb} onChange={(e) => doi(i, { tb: e.target.value })}>
                          {THIET_BI.map((t) => <NativeSelectOption key={t.id} value={t.id}>{tenTB(t.id)}</NativeSelectOption>)}
                        </NativeSelect>
                        <Button size="sm" variant="ghost" onClick={() => doi(i, { th: h.th.length === tatCa.length ? [] : tatCa })}>{h.th.length === tatCa.length ? "Bỏ hết" : "Mọi trường hợp"}</Button>
                      </div>
                    </td>
                    {n.truongHop.map((th, j) => (
                      <td key={th.id} className="px-1 py-1 text-center"><Checkbox aria-label={`Nguy hiểm ở ${nhanTH(j)}`} checked={h.th.includes(th.id)} onCheckedChange={(v) => doi(i, { th: bat(h.th, th.id, !!v) })} /></td>
                    ))}
                    <td className="px-1 py-1"><Button size="icon" variant="ghost" aria-label="Xóa thao tác nguy hiểm" onClick={() => set({ nguyHiem: n.nguyHiem.filter((_, k) => k !== i) })}><Trash2 className="size-4" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Button size="sm" variant="outline" onClick={() => set({ nguyHiem: [...n.nguyHiem, { tb: THIET_BI[0].id, tt: "dong", th: tatCa }] })}><Plus className="size-4" />Thêm thao tác nguy hiểm</Button>
      </CardContent>
    </Card>
  )
}
