/** Giao diện Sáng / Tối cho nhóm Mô phỏng (F195 – F197): một lựa chọn chung, máy nhớ cho lần sau, mặc định tối.
 *  Chỉ đổi màu: bọc trang trong KhungMoPhong; bảng màu nằm trong index.css (lớp mp-khung, mp-toi). */
import { useEffect, useState } from "react"
import { Moon, Sun, Volume2, VolumeX } from "lucide-react"
import { useCaiAm } from "./amMayCat"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export type CheDoMP = "toi" | "sang"
const KHOA = "mo-phong-che-do"
const SU_KIEN = "mo-phong-che-do"

export function docCheDoMP(): CheDoMP {
  try { return localStorage.getItem(KHOA) === "sang" ? "sang" : "toi" } catch { return "toi" }
}

export function useCheDoMP(): [CheDoMP, (c: CheDoMP) => void] {
  const [cd, setCd] = useState<CheDoMP>(docCheDoMP)
  useEffect(() => {
    const doi = () => setCd(docCheDoMP())
    window.addEventListener(SU_KIEN, doi)
    window.addEventListener("storage", doi)
    return () => { window.removeEventListener(SU_KIEN, doi); window.removeEventListener("storage", doi) }
  }, [])
  // hộp thoại, ô nổi hiện ngoài khung trang: theo chế độ đang chọn
  useEffect(() => {
    document.body.dataset.mp = cd
    return () => { delete document.body.dataset.mp }
  }, [cd])
  const dat = (c: CheDoMP) => {
    try { localStorage.setItem(KHOA, c) } catch { /* không lưu được thì chỉ đổi lần này */ }
    setCd(c)
    window.dispatchEvent(new Event(SU_KIEN))
  }
  return [cd, dat]
}

/** Khung bọc trang mô phỏng: nền và bảng màu theo chế độ */
export function KhungMoPhong({ cd, className, children, ...p }: { cd: CheDoMP } & React.HTMLAttributes<HTMLDivElement>) {
  return <div {...p} className={cn("mp-khung", cd === "toi" && "mp-toi dark", className)}>{children}</div>
}

/** Nút Sáng / Tối đặt trên thanh tiêu đề trang (góc phải trên cùng) */
export function NutSangToiTieuDe() {
  const [cd, dat] = useCheDoMP()
  return <NutSangToi cd={cd} dat={dat} />
}

/** Nút loa + Sáng / Tối trên thanh tiêu đề: trang Rơ le và Thao tác nhất thứ (tiếng máy cắt; trang kích từ có nút âm thanh riêng) */
export function NutAmVaSangToiTieuDe() {
  const [c, dat] = useCaiAm()
  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={() => dat({ ...c, thaoTac: !c.thaoTac })}
        title={c.thaoTac ? "Tắt tiếng máy cắt" : "Bật tiếng máy cắt"} aria-label={c.thaoTac ? "Tắt tiếng máy cắt" : "Bật tiếng máy cắt"} aria-pressed={c.thaoTac}>
        {c.thaoTac ? <Volume2 /> : <VolumeX />}
      </Button>
      <NutSangToiTieuDe />
    </div>
  )
}

/** Nút Sáng / Tối trên thanh công cụ */
export function NutSangToi({ cd, dat }: { cd: CheDoMP; dat: (c: CheDoMP) => void }) {
  const toi = cd === "toi"
  return (
    <Button size="sm" variant="outline" className="w-[4.6rem]" onClick={() => dat(toi ? "sang" : "toi")} title={toi ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"} aria-label={toi ? "Giao diện sáng" : "Giao diện tối"}>
      {toi ? <Sun /> : <Moon />}{toi ? "Sáng" : "Tối"}
    </Button>
  )
}
