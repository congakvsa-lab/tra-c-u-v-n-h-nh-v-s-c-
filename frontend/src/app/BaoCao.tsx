import { FileText } from "lucide-react"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

/** Báo cáo sự cố: mới có mục trên menu; tải lên, tra cứu, xem và tải bản gốc sẽ làm sau khi bổ sung đặc tả */
export function BaoCao() {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-[20px] leading-tight font-semibold">Báo cáo sự cố</h2>
      <Empty className="border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText /></EmptyMedia>
          <EmptyTitle>Chưa có báo cáo nào</EmptyTitle>
          <EmptyDescription>Phần lưu trữ và tra cứu báo cáo sự cố đang được chuẩn bị.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </div>
  )
}
