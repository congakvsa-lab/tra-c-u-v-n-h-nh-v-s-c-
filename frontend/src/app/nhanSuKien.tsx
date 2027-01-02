// Nhãn sự kiện dùng chung cho nhật ký các trang Mô phỏng Rơ le (87, 21, 40, 78, 64S).
// Mỗi loại sự kiện một màu và một biểu tượng; độ đậm theo mức quan trọng: Cắt đậm nhất, Sự cố viền đỏ.
// Tên sự kiện trong mã vẫn viết hoa (dùng để lọc nhóm); chỉ đổi cách hiển thị sang chữ thường viết hoa đầu.
import {
  Activity, Bell, CircleCheck, CircleOff, Flag, Hand, Lock, Play, Power, TriangleAlert, Undo2, Zap, type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

type Kieu = { mau: string; icon: LucideIcon | null }
const CAT: Kieu = { mau: "border-red-700 bg-red-600 text-white", icon: Zap }
const KIEU: Record<string, Kieu> = {
  "CẮT": CAT, "KHÓA": { mau: "border-red-700 bg-red-600 text-white", icon: Lock },
  "SỰ CỐ": { mau: "border-red-400 bg-white text-red-700", icon: TriangleAlert },
  "SHUT DOWN": { mau: "border-red-200 bg-red-50 text-red-800", icon: Power },
  "KHỞI ĐỘNG": { mau: "border-amber-200 bg-amber-50 text-amber-900", icon: Play },
  "ĐẾM": { mau: "border-amber-200 bg-amber-50 text-amber-900", icon: Play },
  "BÁO ALARM": { mau: "border-amber-500 bg-amber-400 text-amber-950", icon: Bell },
  "MỞ": { mau: "border-violet-200 bg-violet-50 text-violet-800", icon: CircleOff },
  "TRỞ VỀ": { mau: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: Undo2 },
  "KHÔNG TÁC ĐỘNG": { mau: "border-slate-200 bg-slate-50 text-slate-600", icon: null },
  "KHÔNG CẮT": { mau: "border-slate-200 bg-slate-50 text-slate-600", icon: null },
  "KHÔNG ĐẾM": { mau: "border-slate-200 bg-slate-50 text-slate-600", icon: null },
  "ĐANG TẮT": { mau: "border-slate-200 bg-slate-50 text-slate-600", icon: null },
  "CHO PHÉP": { mau: "border-orange-200 bg-orange-50 text-orange-800", icon: CircleCheck },
  "ĐÓNG": { mau: "border-rose-300 bg-rose-50 text-rose-800", icon: Power },
  "KÍCH TỪ": { mau: "border-sky-200 bg-sky-50 text-sky-800", icon: Zap },
  "BỊ KHÓA": { mau: "border-slate-300 bg-slate-100 text-slate-700", icon: Lock },
  "KẾT THÚC": { mau: "border-slate-300 bg-white text-slate-600", icon: Flag },
  "BƠM": { mau: "border-sky-200 bg-sky-50 text-sky-800", icon: Activity },
  "THÔI BƠM": { mau: "border-sky-200 bg-sky-50 text-sky-800", icon: Activity },
  "NGỪNG BƠM": { mau: "border-sky-200 bg-sky-50 text-sky-800", icon: Activity },
  "CẮT SỰ CỐ": { mau: "border-sky-200 bg-sky-50 text-sky-800", icon: CircleCheck },
  "NGUY HIỂM": { mau: "border-amber-400 bg-amber-100 text-amber-900", icon: TriangleAlert },
}
const NGUOI_HOC: Kieu = { mau: "border-indigo-200 bg-indigo-50 text-indigo-800", icon: Hand }
const CHU: Record<string, string> = { "BÁO ALARM": "Báo Alarm", "SHUT DOWN": "Shutdown", "GIẢI TRỪ 86": "Giải trừ 86" }

export const chuSuKien = (ev: string) => CHU[ev] ?? ev.charAt(0) + ev.slice(1).toLocaleLowerCase("vi")
/** Hàng mốc chính (cắt) được tô nền đỏ nhạt cả hàng */
export const hangSuKien = (ev: string) => (ev === "CẮT" || ev === "KHÓA" ? "hang-cat bg-red-50 hover:bg-red-100/70" : "")

// nhóm màu cho trang mô phỏng (index.css, lớp nhan-sk): nền tô nhạt cùng màu, chữ sáng cùng màu, Cắt nổi nhất
const NHOM_MAU: Record<string, string> = {"CẮT": "cat", "KHÓA": "cat", "SỰ CỐ": "do", "SHUT DOWN": "do", "KHỞI ĐỘNG": "vang", "ĐẾM": "vang", "BÁO ALARM": "vang", "NGUY HIỂM": "vang", "MỞ": "tim", "TRỞ VỀ": "xanh", "KHÔNG TÁC ĐỘNG": "xam", "KHÔNG CẮT": "xam", "KHÔNG ĐẾM": "xam", "ĐANG TẮT": "xam", "BỊ KHÓA": "xam", "KẾT THÚC": "xam", "CHO PHÉP": "cam", "ĐÓNG": "hong", "KÍCH TỪ": "lam", "BƠM": "lam", "THÔI BƠM": "lam", "NGỪNG BƠM": "lam", "CẮT SỰ CỐ": "lam"}

export function NhanSuKien({ ev }: { ev: string }) {
  const k = KIEU[ev] ?? NGUOI_HOC
  const I = k.icon
  return (
    <span data-mau={NHOM_MAU[ev] ?? "cham"} className={cn("nhan-sk inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[12px] font-semibold", k.mau)}>
      {I && <I className="size-3.5 shrink-0" aria-hidden />}{chuSuKien(ev)}
    </span>
  )
}
