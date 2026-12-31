// GĐ35 – thẻ Xử lý sự cố (đợt 5): danh sách bước, thao tác sai, nút Đã kiểm tra / Đã sửa xong. Mọi tính toán ở kichTuMoHinh.ts.
import { CheckCircle2, Circle, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TEN_SU_KIEN, type LoaiSC, type ThaoTac, type TrangThaiKT } from "./kichTuMoHinh"

type Lam = (t: ThaoTac) => void

const MA: Record<LoaiSC, string> = {
  kenh1: "Lỗi 120 – Machine PT fail",
  cau1: "Converter alarm – cầu 1",
  cau2: "Lỗi 43 – Converter failure",
  apCao40: "Áp lưới 280 kV – bảo vệ 40",
  nm78: "Ngắn mạch gần – bảo vệ 78",
  loi106: "Lỗi 106 – OC1 inverse time",
}
const so1 = (x: number) => x.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export function XuLySuCo({ s, lam }: { s: TrangThaiKT; lam: Lam }) {
  const sc = s.sc
  if (!sc) return <div className="t-ghichu px-4 py-3">Chưa có sự cố. Chọn sự cố trong ô Sự kiện khi đang phát.</div>
  const hong = s.hongK1 || s.cauHong > 0 || s.mat106
  const nSai = sc.sai.length
  return (
    <div className="space-y-2.5 px-4 py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="text-[13.5px] font-semibold text-(--chu)">{TEN_SU_KIEN[sc.loai]}</div>
          <div className={cn("font-mono text-[12px]", sc.khongCham ? "text-(--chu-phu)" : "text-red-700")}>
            {sc.khongCham ? "Giữ đồng bộ – 901 vẫn đóng, bảo vệ 78 không tác động" : MA[sc.loai]}{sc.t40 != null && <span className="text-(--chu-phu)"> · {sc.loai === "nm78" ? 78 : 40} cắt 901 sau {so1(sc.t40)} s</span>}
          </div>
        </div>
        <span className={cn("h-5 shrink-0 rounded-full px-2 text-[11px] leading-5",
          !sc.xong ? "bg-amber-100 text-amber-900" : sc.khongCham ? "bg-slate-100 text-slate-700" : nSai ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800")}>
          {!sc.xong ? "Đang xử lý" : sc.khongCham ? "Giữ đồng bộ – không chấm" : nSai ? "Chưa đạt" : "Đạt"}
        </span>
      </div>
      {sc.khongCham ? (
        <div className="rounded-md border border-(--khung-vien) bg-(--khung-nen) px-2.5 py-2 text-[13px] text-(--chu-phu)">
          Máy vẫn phát, không có bước nào phải làm. Muốn thấy trượt cực và bảo vệ 78 cắt 901 thì tăng P từ khoảng 155 MW trở lên rồi chạy lại sự cố.
        </div>
      ) : <>
      <ol className="space-y-1">
        {sc.buoc.map((b, i) => (
          <li key={b.k} className="flex items-start gap-2 text-[13px]">
            {b.xong ? <CheckCircle2 className="mt-px size-4 shrink-0 text-green-700" /> : <Circle className="mt-px size-4 shrink-0 text-slate-300" />}
            <span className={cn(b.xong ? "text-(--chu)" : "text-(--chu-phu)")}>{i + 1}. {b.ten}</span>
          </li>
        ))}
      </ol>
      {nSai > 0 && (
        <ul className="space-y-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1.5">
          {sc.sai.map((x, i) => (
            <li key={i} className="flex items-start gap-2 text-[12.5px] text-red-800">
              <XCircle className="mt-px size-3.5 shrink-0" />{x.nd}
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-1.5">
        <Button size="sm" variant="outline" disabled={sc.xong} onClick={() => lam({ loai: "daKiemTra" })}>Đã kiểm tra</Button>
        {(sc.loai === "kenh1" || sc.loai === "cau1" || hong) && (
          <Button size="sm" variant="outline" disabled={!hong || s.daSua} onClick={() => lam({ loai: "daSua" })}>
            {s.daSua ? "Đã sửa – chờ Reset LCP" : "Đã sửa xong"}
          </Button>
        )}
      </div>
      </>}
    </div>
  )
}
