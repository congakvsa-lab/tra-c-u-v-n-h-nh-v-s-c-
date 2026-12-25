// Nút Bơm dùng chung cho các trang bảo vệ: chưa bơm thì màu chính "Bơm"; đang bơm thì sáng xanh lá "Đang bơm · Dừng", bấm tiếp để dừng.
import { Square, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function NutBom({ dang, onBom, onDung, disabled, nhan = "Bơm", className, size }: {
  dang: boolean; onBom: () => void; onDung: () => void; disabled?: boolean; nhan?: string; className?: string; size?: "sm" | "default"
}) {
  return (
    <Button size={size} disabled={!dang && disabled} onClick={dang ? onDung : onBom} title={dang ? "Đang bơm, bấm để dừng bơm" : undefined}
      className={cn(dang && "bg-green-600 text-white hover:bg-green-700 animate-pulse [animation-duration:2s]", className)}>
      {dang ? <><Square className="size-3.5 fill-current" />Đang bơm · Dừng</> : <><Zap className="size-4" />{nhan}</>}
    </Button>
  )
}
