// Dữ liệu giả cho trang Báo cáo sự cố (giao diện mẫu, chưa nối máy chủ).
// Dòng đầu lấy đúng theo file mẫu samples/bao-cao/…232M Dong Nai 4.pdf; các dòng sau là dữ liệu thử để thấy đủ trạng thái.

export type ToMayBC = "dn3-h1" | "dn3-h2" | "dn4-h1" | "dn4-h2" | "chung"
export const TO_MAY_BC: { id: ToMayBC; label: string }[] = [
  { id: "dn3-h1", label: "ĐN3 – H1" },
  { id: "dn3-h2", label: "ĐN3 – H2" },
  { id: "dn4-h1", label: "ĐN4 – H1" },
  { id: "dn4-h2", label: "ĐN4 – H2" },
  { id: "chung", label: "Chung / Trạm phân phối" },
]

export type BaoCaoSuCo = {
  id: number
  ten: string
  soVanBan: string | null
  ngayBaoCao: string | null // dd/mm/yyyy
  ngayXayRa: string | null // dd/mm/yyyy
  thietBi: string | null
  nhaMay: "ĐN3" | "ĐN4" | null
  toMay: ToMayBC[]
  loai: "pdf" | "docx"
  tenFile: string
  soTrang: number | null
  coChu: boolean
  nguoiTai: string | null
  ngayTai: string
  noiDung: { tieuDe?: string; doan: string[] }[]
}

export const canBoSung = (b: BaoCaoSuCo) => !b.ngayXayRa || b.toMay.length === 0

export const BAO_CAO: BaoCaoSuCo[] = [
  {
    id: 1,
    ten: "Báo cáo sự cố đo đếm điện năng điểm đo 232M – NMTĐ Đồng Nai 4",
    soVanBan: "1237/KT",
    ngayBaoCao: "07/10/2025",
    ngayXayRa: "22/09/2025",
    thietBi: "Công tơ 232M – NMTĐ Đồng Nai 4",
    nhaMay: "ĐN4",
    toMay: [],
    loai: "pdf",
    tenFile: "20251007_KT_Bao cao su co do dem dien nang diem do 232M Dong Nai 4.pdf",
    soTrang: 3,
    coChu: true,
    nguoiTai: null,
    ngayTai: "12/12/2026",
    noiDung: [
      { doan: ["Thời điểm xuất hiện sự cố: Từ 15h30 ngày 22/9/2025 đến 01h30 ngày 29/9/2025.", "Phần tử bị sự cố: Công tơ 232M – NMTĐ Đồng Nai 4"] },
      { tieuDe: "1. Tình hình vận hành thiết bị trước sự cố", doan: ["Tổ máy H1 – NMTĐ Đồng Nai 4 đang vận hành theo yêu cầu của hệ thống.", "Tổ máy H2 – NMTĐ Đồng Nai 4 đang tiểu tu (thời gian bắt đầu từ ngày 11/9/2025 đến 22h26 ngày 27/9/2025).", "Các công tơ liên quan tổ máy H2 đang OFF (232M, 232B, MFH2, TD92)."] },
      { tieuDe: "2. Diễn biến sự cố", doan: ["Trong khoảng thời gian từ 15h30 đến 16h00 ngày 22/9/2025, trưởng ca nhà máy thực hiện thao tác đóng điện MBA T2 sau sữa chữa lớn và tái lập các công tơ liên quan (232M, 232B, MFH2, TD92).", "Từ lúc đóng AB TU2T2, sản lượng công tơ chính 232M không có sản lượng, công tơ dự phòng 1 (232B) vẫn có số liệu bình thường.", "Ngày 28/9/2025, từ 21h47 đến 22h17, tổ máy H2 phát công suất 170MW theo lệnh điều độ của NSMO. Sản lượng không được ghi nhận của công tơ 232M trong thời gian này là 98,9 MWh."] },
      { tieuDe: "3. Quá trình xử lý", doan: ["Ngày 01/10/2025, P.KTAT phát hiện điểm đo 232M – NMTĐ Đồng Nai 4 thiếu sản lượng trong các chu kỳ từ chu kỳ 32 ngày 22/9/2025 đến chu kỳ 03 ngày 29/9/2025."] },
      { tieuDe: "4. Đánh giá sơ bộ nguyên nhân sự cố", doan: ["Cầu chì cấp nguồn cho công tơ 232M – NMTĐ Đồng Nai 4 không vận hành đúng trạng thái (bị OFF) khi tái lập MBA T2."] },
      { tieuDe: "5. Kết luận", doan: ["Ca ngày 22/9/2025 khi đóng AB TU2T2 không kiểm tra tình trạng làm việc của công tơ 232M."] },
    ],
  },
  {
    id: 2,
    ten: "Báo cáo sự cố nhảy máy cắt 901 tổ máy H1 – NMTĐ Đồng Nai 3 (dữ liệu thử)",
    soVanBan: "0815/VH",
    ngayBaoCao: "20/06/2025",
    ngayXayRa: "14/06/2025",
    thietBi: "Máy cắt đầu cực 901",
    nhaMay: "ĐN3",
    toMay: ["dn3-h1"],
    loai: "docx",
    tenFile: "Bao cao su co MC 901 H1 DN3.docx",
    soTrang: null,
    coChu: true,
    nguoiTai: "Công",
    ngayTai: "12/12/2026",
    noiDung: [
      { doan: ["Thời điểm xuất hiện sự cố: 09h12 ngày 14/6/2025.", "Phần tử bị sự cố: Máy cắt đầu cực 901 tổ máy H1"] },
      { tieuDe: "2. Diễn biến sự cố", doan: ["Tổ máy H1 đang phát 80 MW thì máy cắt 901 cắt, tín hiệu 87G tác động. (Nội dung minh họa.)"] },
    ],
  },
  {
    id: 3,
    ten: "Bao cao su co MBA T2 (ban scan)",
    soVanBan: null,
    ngayBaoCao: null,
    ngayXayRa: null,
    thietBi: null,
    nhaMay: null,
    toMay: [],
    loai: "pdf",
    tenFile: "Bao cao su co MBA T2 (ban scan).pdf",
    soTrang: 4,
    coChu: false,
    nguoiTai: null,
    ngayTai: "12/12/2026",
    noiDung: [],
  },
]
