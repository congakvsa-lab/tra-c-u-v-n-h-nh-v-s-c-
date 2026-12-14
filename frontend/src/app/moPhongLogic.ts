// Mô phỏng sự cố (Đào tạo vận hành): kiểu dữ liệu kịch bản, kiểm tra liên động, chấm điểm.
// Phần này chạy hoàn toàn trên trình duyệt; máy chủ chỉ lưu kịch bản và cài đặt.
import { tach } from "./lienDongData"

export type TT = "dong" | "mo"
export type CoRele = { tu: string; co: string }
/** Một mốc diễn biến: sau t giây kể từ lúc bắt đầu */
export type Moc = { t: number; co?: CoRele[]; canhBao?: string[]; coi?: boolean; doi?: Record<string, TT>; so?: Record<string, number> }
export type HanhDong = { id: string; ten: string; ketQua?: string; bay?: boolean }
/** Một bước chuẩn: hoặc một hành động (hd), hoặc một thao tác thiết bị (tb, tt) */
export type Buoc = { hd: string; nguon?: string } | { tb: string; tt: TT; nguon?: string }
export type TruongHop = {
  id: string; ten: string
  /** Các trường hợp cùng nhóm tín hiệu thì chọn trường hợp nào trong nhóm cũng tính đúng */
  nhomTH: string
  nguon: string
  dienBien?: Moc[]
  /** Kết quả riêng của hành động ở trường hợp này (ghi đè kết quả chung) */
  ketQua?: Record<string, string>
  buoc: Buoc[]
  /** Thiết bị được bỏ qua liên động ở trường hợp này */
  boQuaLD: string[]
}
export type ThongSo = { ma: string; ten: string; donVi: string }
export type KichBan = {
  id: string; ten: string; nhom: 1 | 2 | 3; nhaMay: "DN4"; nguon: string
  banDau: { tt: Record<string, TT>; so: Record<string, number>; ghiChu: string[] }
  thongSo: ThongSo[]
  dienBien: Moc[]
  hanhDong: HanhDong[]
  truongHop: TruongHop[]
  /** phút */
  thoiGianChuan: number
}
export type CaiDat = { trinhTu: number; thaoTac: number; thoiGian: number; dat: number; truSaiTB: number; truBay: number; truNguyenNhan: number }
export const CAI_DAT_MAC_DINH: CaiDat = { trinhTu: 50, thaoTac: 30, thoiGian: 20, dat: 80, truSaiTB: 10, truBay: 5, truNguyenNhan: 10 }

export const NHOM_KB: Record<1 | 2 | 3, string> = {
  1: "Nhóm 1 – Tổ máy và hệ thống phụ trợ",
  2: "Nhóm 2 – Máy biến áp và Trạm 220kV",
  3: "Nhóm 3 – Tự dùng và mất điện toàn nhà máy",
}

/** Nhật ký thao tác của người tập; s là số giây kể từ lúc bắt đầu */
export type NhatKy =
  | { s: number; loai: "hd"; hd: string; text: string }
  | { s: number; loai: "tt"; tb: string; tt: TT; text: string; viPham?: string }
  | { s: number; loai: "nn"; th: string; text: string }

export type DongLDTho = { bang: string; thietBi: string; thaoTac: string; dieuKien: string[] }

/** Kiểm tra liên động khi đổi thiết bị tb sang trạng thái tt. Trả về điều kiện chưa thỏa, hoặc null nếu được phép.
 *  Máy cắt dùng điều kiện "Đóng – từ xa". Thiết bị không có trên sơ đồ, điều kiện bằng lời, điều kiện của Đồng Nai 3 thì bỏ qua. */
export function kiemTraLD(rows: DongLDTho[], tb: string, tt: TT, st: Record<string, TT>): string | null {
  const ops = tt === "dong" ? ["Đóng – từ xa", "Đóng – từ xa/ tại chỗ", "Đóng/ mở"] : ["Mở", "Đóng/ mở"]
  for (const r of rows.filter((x) => x.thietBi === tb && ops.includes(x.thaoTac))) {
    // tách các nhóm thay thế bởi dòng "hoặc"
    const nhom: string[][] = [[]]
    for (const dk of r.dieuKien) dk.trim() === "hoặc" ? nhom.push([]) : nhom[nhom.length - 1].push(dk)
    let loiDau: string | null = null
    const coNhomDat = nhom.some((g) => {
      const loi = g.find((dk) => !datDK(dk, st))
      if (loi && loiDau === null) loiDau = loi
      return !loi
    })
    if (!coNhomDat) return loiDau
  }
  return null
}

function datDK(dk: string, st: Record<string, TT>) {
  const t = tach(dk)
  if (!t) return true
  if (t.nm && t.nm !== "Đồng Nai 4") return true
  const can: TT = t.tt.includes("đóng") ? "dong" : "mo"
  const ds = t.ds.filter((x) => x !== "hoặc").filter((x) => x in st)
  if (!ds.length) return true
  return t.ds.includes("hoặc") ? ds.some((x) => st[x] === can) : ds.every((x) => st[x] === can)
}

/** Độ dài dãy chung dài nhất (giữ đúng thứ tự tương đối) */
function lcs(a: string[], b: string[]) {
  const d = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1])
  return d[a.length][b.length]
}

const khoaTT = (tb: string, tt: TT) => `${tb}:${tt}`
export const laTT = (b: Buoc): b is { tb: string; tt: TT; nguon?: string } => "tb" in b

export type KetQua = {
  trinhTu: number; thaoTac: number; thoiGian: number; tong: number; dat: boolean
  buocDung: number; buocChuan: number; ttDung: number; ttChuan: number
  bay: string[]; saiTB: NhatKy[]; nguyenNhanDung: boolean; nguyenNhanChon: string | null
  phanHoi: number | null; tongGiay: number
}

/** Chấm điểm theo R12 */
export function chamDiem(kb: KichBan, th: TruongHop, log: NhatKy[], tongGiay: number, coiLuc: number | null, cd: CaiDat): KetQua {
  const bayIds = new Set(kb.hanhDong.filter((h) => h.bay).map((h) => h.id))
  const hdChuan = th.buoc.filter((b) => !laTT(b)).map((b) => (b as { hd: string }).hd)
  const hdLam = log.filter((x) => x.loai === "hd" && !bayIds.has(x.hd)).map((x) => (x as { hd: string }).hd)
  const bay = log.filter((x) => x.loai === "hd" && bayIds.has(x.hd)).map((x) => x.text)
  const ttChuan = th.buoc.filter(laTT).map((b) => khoaTT(b.tb, b.tt))
  const ttLog = log.filter((x): x is Extract<NhatKy, { loai: "tt" }> => x.loai === "tt")
  const ttLam = ttLog.map((x) => khoaTT(x.tb, x.tt))
  const chuanSet = new Set(ttChuan)
  const saiTB = ttLog.filter((x) => !chuanSet.has(khoaTT(x.tb, x.tt)) || x.viPham)
  const nnLog = log.filter((x): x is Extract<NhatKy, { loai: "nn" }> => x.loai === "nn")
  const nnChon = nnLog.length ? nnLog[nnLog.length - 1].th : null
  const thChon = kb.truongHop.find((x) => x.id === nnChon)
  const nguyenNhanDung = !!thChon && thChon.nhomTH === th.nhomTH

  const buocDung = lcs(hdLam, hdChuan)
  const ttDung = lcs(ttLam, ttChuan)
  const trinhTu = Math.max(0, cd.trinhTu * (hdChuan.length ? buocDung / hdChuan.length : 1) - cd.truBay * bay.length - (nguyenNhanDung ? 0 : cd.truNguyenNhan))
  const thaoTac = Math.max(0, cd.thaoTac * (ttChuan.length ? ttDung / ttChuan.length : 1) - cd.truSaiTB * saiTB.length)
  const chuan = kb.thoiGianChuan * 60
  const thoiGian = tongGiay <= chuan ? cd.thoiGian : Math.max(0, cd.thoiGian * (1 - (tongGiay - chuan) / chuan))
  const r = (x: number) => Math.round(x * 10) / 10
  const tong = r(trinhTu + thaoTac + thoiGian)
  const dauTien = log.length ? log[0].s : null
  return {
    trinhTu: r(trinhTu), thaoTac: r(thaoTac), thoiGian: r(thoiGian), tong, dat: tong >= cd.dat,
    buocDung, buocChuan: hdChuan.length, ttDung, ttChuan: ttChuan.length,
    bay, saiTB, nguyenNhanDung, nguyenNhanChon: thChon?.ten ?? null,
    phanHoi: coiLuc !== null && dauTien !== null ? Math.max(0, dauTien - coiLuc) : null, tongGiay,
  }
}

/** Gộp diễn biến chung và diễn biến riêng của trường hợp, xếp theo thời gian */
export const dienBienDayDu = (kb: KichBan, th: TruongHop) => [...kb.dienBien, ...(th.dienBien ?? [])].sort((a, b) => a.t - b.t)

export const fmtGiay = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`
