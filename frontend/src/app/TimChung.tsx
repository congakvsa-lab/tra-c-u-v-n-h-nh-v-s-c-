// Tra cứu chung: khi gõ ở ô tìm của trang Tra cứu, ngoài sự cố còn tìm trong báo cáo sự cố,
// bảng liên động thiết bị và kịch bản đào tạo. Bấm một kết quả thì mở đúng trang, đúng mục.
import { useEffect, useState, type ReactNode } from "react"
import { Activity, FileText, Link2 } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { go } from "@/shell/types"
import { api } from "./api"
import { chuan, locKhop, type DuLieuLD } from "./lienDongData"

type BC = { id: number; ten: string; ngayXayRa: string | null; ngayBaoCao: string | null }
type KB = { id: string; ten: string; nguon?: string }
type Kho = { bc: BC[]; ld: DuLieuLD; kb: KB[] }

/** bỏ dấu, chữ thường, để tìm có dấu hay không dấu đều được */
export const boDau = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase().trim()

let khoTam: Promise<Kho> | null = null
/** tải một lần mỗi lần mở trang (danh sách báo cáo, bảng liên động, kịch bản) */
function taiKho(): Promise<Kho> {
  khoTam ??= Promise.all([
    api<BC[]>("/bao-cao"), api<DuLieuLD>("/lien-dong"), api<{ kichBan: KB[] }>("/mo-phong/kich-ban"),
  ]).then(([bc, ld, kb]) => ({ bc, ld, kb: kb.kichBan })).catch((e) => { khoTam = null; throw e })
  return khoTam
}

export type KetQuaKhac = { bc: BC[]; ld: { thietBi: string; bang: string }[]; kb: KB[] }

/** Tìm trong báo cáo (máy chủ tìm cả nội dung), liên động và kịch bản */
export function useTimKhac(q: string) {
  const [kq, setKq] = useState<KetQuaKhac | null>(null)
  const [loi, setLoi] = useState<string | null>(null)
  useEffect(() => {
    const s = q.trim()
    if (!s) { setKq(null); setLoi(null); return }
    let alive = true
    setKq(null)
    const t = setTimeout(() => {
      Promise.all([taiKho(), api<{ ketQua: number[] }>(`/bao-cao/tim?q=${encodeURIComponent(s)}`)]).then(([kho, tim]) => {
        if (!alive) return
        const bc = tim.ketQua.map((id) => kho.bc.find((b) => b.id === id)).filter((b): b is BC => !!b)
        const k = chuan(s)
        const ld: { thietBi: string; bang: string }[] = []
        for (const b of Object.keys(kho.ld.bang) as (keyof DuLieuLD["bang"])[]) {
          const ds = [...new Set(kho.ld.dong.filter((d) => d.bang === b).map((d) => d.thietBi))]
          for (const tb of locKhop(ds, k)) ld.push({ thietBi: tb, bang: kho.ld.bang[b].ten })
        }
        const kq = boDau(s)
        const kb = kho.kb.filter((x) => boDau(`${x.ten} ${x.nguon ?? ""}`).includes(kq))
        setKq({ bc, ld, kb }); setLoi(null)
      }, (e: Error) => alive && setLoi(e.message))
    }, 250)
    return () => { alive = false; clearTimeout(t) }
  }, [q])
  return { kq, loi }
}

function Nhom({ icon, tieuDe, so, children }: { icon: ReactNode; tieuDe: string; so: number; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-muted-foreground flex items-center gap-1.5 px-1 text-[13px] font-semibold uppercase tracking-wide">{icon}{tieuDe} ({so})</h3>
      {children}
    </div>
  )
}

const dong = "hover:bg-muted/60 w-full px-3 py-2 text-left text-[14px] first:rounded-t-xl last:rounded-b-xl"

/** Các nhóm kết quả ngoài sự cố, hiện dưới danh sách sự cố */
export function KetQuaKhacView({ q }: { q: string }) {
  const { kq, loi } = useTimKhac(q)
  if (loi) return <p className="text-sm text-red-800">Chưa tìm được trong báo cáo, liên động, kịch bản: {loi}</p>
  if (!kq) return <div className="flex justify-center py-3"><Spinner /></div>
  if (!kq.bc.length && !kq.ld.length && !kq.kb.length) return <p className="text-muted-foreground px-1 text-[13px]">Không có báo cáo sự cố, thiết bị liên động hay kịch bản đào tạo nào khớp.</p>
  return (
    <div className="flex flex-col gap-4">
      {!!kq.bc.length && (
        <Nhom icon={<FileText className="size-3.5" />} tieuDe="Báo cáo sự cố" so={kq.bc.length}>
          <div className="bg-card divide-y rounded-xl border">
            {kq.bc.slice(0, 20).map((b) => (
              <button key={b.id} type="button" className={dong} onClick={() => { sessionStorage.setItem("bao-cao-mo", String(b.id)); go("bao-cao") }}>
                <span className="block">{b.ten}</span>
                <span className="text-muted-foreground text-[13px]">{b.ngayXayRa ? `Xảy ra ${b.ngayXayRa}` : b.ngayBaoCao ? `Báo cáo ${b.ngayBaoCao}` : ""}</span>
              </button>
            ))}
          </div>
        </Nhom>
      )}
      {!!kq.ld.length && (
        <Nhom icon={<Link2 className="size-3.5" />} tieuDe="Liên động thiết bị" so={kq.ld.length}>
          <div className="flex flex-wrap gap-1.5">
            {kq.ld.slice(0, 30).map((x) => (
              <button key={`${x.bang}-${x.thietBi}`} type="button" title={x.bang}
                className="bg-muted hover:bg-primary/15 rounded-full border px-2.5 py-0.5 text-[13px] font-medium"
                onClick={() => { sessionStorage.setItem("lien-dong-tim", x.thietBi); go("lien-dong") }}>
                {x.thietBi} <span className="text-muted-foreground font-normal">· {x.bang}</span>
              </button>
            ))}
          </div>
        </Nhom>
      )}
      {!!kq.kb.length && (
        <Nhom icon={<Activity className="size-3.5" />} tieuDe="Kịch bản đào tạo" so={kq.kb.length}>
          <div className="bg-card divide-y rounded-xl border">
            {kq.kb.map((k) => (
              <button key={k.id} type="button" className={dong} onClick={() => { sessionStorage.setItem("mo-phong-xem-thu", k.id); go("mo-phong") }}>
                {k.ten}
              </button>
            ))}
          </div>
        </Nhom>
      )}
    </div>
  )
}
