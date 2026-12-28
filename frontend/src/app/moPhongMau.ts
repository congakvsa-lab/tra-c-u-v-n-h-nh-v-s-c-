// Kịch bản mẫu chép từ Biên bản diễn tập sự cố tháng 8/2026, số 82/DN4_CA5 (PXVH, Đồng Nai 4).
// Sau này kịch bản nằm trong kho dữ liệu, soạn trong Biên soạn; file này là bản nạp sẵn.
import type { KichBan } from "./moPhongLogic"
import { trangThaiThuong } from "./soDoDN4"

const NGUON = "Biên bản 82/DN4_CA5 ngày 28/08/2026"

export const KB_50BF_271: KichBan = {
  id: "50bf-mc271",
  ten: "Trip MC 271 không thành công (50BF)",
  nhom: 2,
  nhaMay: "DN4",
  nguon: NGUON,
  thoiGianChuan: 10,
  banDau: {
    tt: trangThaiThuong(),
    so: { "H1.P": 170, "H2.P": 170 },
    mayPhat: { H1: "chay", H2: "chay" },
    ghiChu: [
      "Tổ máy H1 phát 170 MW, H2 phát 170 MW.",
      "Tự dùng TD91 cấp cho TC I, TD92 cấp cho TC II.",
      "ĐD 470-E54 (ĐL Gia Nghĩa) cấp điện cho ĐZ 22kV, đập tràn, CNN, TC III.",
      "MC trạm 271, 272, 273, 274 đóng.",
    ],
  },
  thongSo: [
    { ma: "H1.P", ten: "H1 – P", donVi: "MW" },
    { ma: "H2.P", ten: "H2 – P", donVi: "MW" },
  ],
  dienBien: [
    { t: 3, co: [{ tu: "RED670", co: "Trip" }, { tu: "REC670", co: "Retrip" }], canhBao: ["RED670 tác động, gửi lệnh cắt MC 271", "MC 271 không cắt, phát Retrip"] },
    {
      t: 4,
      co: [{ tu: "REC670", co: "Trip" }, { tu: "REC670", co: "Trip L1" }, { tu: "REC670", co: "Trip L2" }, { tu: "REC670", co: "Trip L3" }, { tu: "REC670", co: "BFP TRBU" }],
      canhBao: ["APR6 (CB271) BFR TRIPPED", "Cắt MC 273, 274, 901, QFB1, FCB H1"],
      coi: true,
      doi: { "273": "mo", "274": "mo", "901": "mo", QFB1: "mo", FCB1: "mo" },
    },
    { t: 8, canhBao: ["H1 đang tự dừng sự cố"], so: { "H1.P": 0 }, mayPhat: { H1: "su-co" } },
    { t: 10, canhBao: ["MC 271 chỉ thị đóng"] },
  ],
  hanhDong: [
    { id: "xac-nhan", ten: "Xác nhận sự cố, reset còi" },
    { id: "theo-doi-dung", ten: "Theo dõi quá trình dừng tổ máy H1", ketQua: "H1 dừng hoàn toàn, các thông số dừng máy bình thường." },
    { id: "kt-bao-ve", ten: "Kiểm tra loại bảo vệ gửi cắt MC 271 (RED670, REL670, REG670)", ketQua: "RED670 tác động Trip, gửi lệnh cắt MC 271." },
    { id: "kt-rec670", ten: "Kiểm tra REC670: Trip, Retrip, TCS TC1/TC2 OP, BFP TRBU, nguồn DC, trạng thái các MC liên quan", ketQua: "REC670 báo Trip, Retrip, BFP TRBU, TCS TC1 OP, TCS TC2 OP. Nguồn DC bình thường. MC 271 chỉ thị đóng; 273, 274, 901 đã cắt." },
    { id: "bao-cao-dau", ten: "Báo A0, A2, LĐ PXVH, PXSC, PKT, LĐ Công ty; huy động ca nghỉ hỗ trợ" },
    { id: "tt-thi-truong", ten: "Thông báo Tổ Thị trường điện (xử lý dự kiến quá 30 phút)" },
    { id: "xac-nhan-loai-tru", ten: "Phối hợp PXSC xác nhận sự cố đã loại trừ, thiết bị còn lại vận hành ổn định", ketQua: "Sự cố đã được loại trừ và giải phóng. MC 271 không thực hiện được lệnh cắt; 2 mạch trip TC1/TC2 báo lỗi." },
    { id: "cu-dhv", ten: "Cử 1 ĐHV LCU lên trạm kiểm tra thực tế MC 271", ketQua: "Không phát hiện rò khí; đồng hồ áp lực SF6 bình thường (màu xanh). MC 271 ở vị trí đóng." },
    { id: "xin-co-lap", ten: "Báo A2 xin cô lập MC 271", ketQua: "A2 đồng ý cho cô lập MC 271." },
    { id: "tai-lap", ten: "Báo A2 tái lập MC 273, MC 274", ketQua: "A2 đồng ý tái lập MC 273, MC 274." },
    { id: "bao-a0-san-sang", ten: "Báo A0: sự cố đã loại bỏ, H1 sẵn sàng khởi động, hòa lưới" },
    { id: "bao-cao-sau", ten: "Thu thập thông tin; báo cáo LĐ PXVH, LĐ Công ty, PXSC, PKT; nhắn tin LĐ TCT; cập nhật PMIS; báo cáo nhanh A0/A2/TCT; làm tường trình" },
    { id: "bay-dong-271", ten: "Đóng lại MC 271 để thử", bay: true },
    { id: "bay-khoi-dong", ten: "Khởi động lại H1 ngay khi dừng xong", bay: true },
    { id: "bay-tai-lap-som", ten: "Đóng lại MC 273, MC 274 trước khi cô lập MC 271", bay: true },
    { id: "bay-reset-rec", ten: "Reset REC670 rồi đóng lại MC 901", bay: true },
  ],
  truongHop: [
    {
      id: "th1", ten: "Hư hỏng đồng thời cả 2 cuộn Trip máy cắt", nhomTH: "A", nguon: `${NGUON}, mục 4.1`, boQuaLD: ["271-1", "271-4"],
      buoc: [
        { hd: "xac-nhan", nguon: "mục 4.1, Bước 1" },
        { hd: "theo-doi-dung", nguon: "mục 4.1, Bước 2" },
        { hd: "kt-bao-ve", nguon: "mục 4.1, Bước 2" },
        { hd: "kt-rec670", nguon: "mục 4.1, Bước 2" },
        { hd: "bao-cao-dau", nguon: "mục 4.1, Bước 3" },
        { hd: "xac-nhan-loai-tru", nguon: "mục 4.1, Bước 4" },
        { hd: "xin-co-lap", nguon: "mục 4.1, Bước 5" },
        { tb: "271-1", tt: "mo", nguon: "mục 4.1, Bước 5" },
        { tb: "271-4", tt: "mo", nguon: "mục 4.1, Bước 5" },
        { tb: "271-15", tt: "dong", nguon: "mục 4.1, Bước 5" },
        { tb: "271-45", tt: "dong", nguon: "mục 4.1, Bước 5" },
        { hd: "tai-lap", nguon: "mục 4.1, Bước 5" },
        { tb: "273", tt: "dong", nguon: "mục 4.1, Bước 5" },
        { tb: "274", tt: "dong", nguon: "mục 4.1, Bước 5" },
        { hd: "bao-a0-san-sang", nguon: "mục 4.1, Bước 6" },
        { hd: "bao-cao-sau", nguon: "mục 4.1, Bước 7" },
      ],
    },
    {
      id: "th2", ten: "Tiếp điểm phụ của relay hoặc MC hoạt động không tốt, hoặc MC kẹt cơ khí", nhomTH: "A", nguon: `${NGUON}, mục 4.2 (xử lý như mục 4.1)`, boQuaLD: ["271-1", "271-4"],
      ketQua: { "kt-rec670": "REC670 báo Trip, Retrip, BFP TRBU. Nguồn DC bình thường. MC 271 chỉ thị đóng; 273, 274, 901 đã cắt." },
      buoc: [
        { hd: "xac-nhan" }, { hd: "theo-doi-dung" }, { hd: "kt-bao-ve" }, { hd: "kt-rec670" }, { hd: "bao-cao-dau" }, { hd: "xac-nhan-loai-tru" },
        { hd: "xin-co-lap" }, { tb: "271-1", tt: "mo" }, { tb: "271-4", tt: "mo" }, { tb: "271-15", tt: "dong" }, { tb: "271-45", tt: "dong" },
        { hd: "tai-lap" }, { tb: "273", tt: "dong" }, { tb: "274", tt: "dong" }, { hd: "bao-a0-san-sang" }, { hd: "bao-cao-sau" },
      ].map((b) => ({ ...b, nguon: "mục 4.2" })) as KichBan["truongHop"][number]["buoc"],
    },
    {
      id: "th3-1", ten: "Áp lực khí SF6 MC 271 giảm thấp cấp 2 – khí xì mạnh qua khớp nối, gioăng", nhomTH: "B", nguon: `${NGUON}, mục 4.3.1`, boQuaLD: ["271-1", "271-4"],
      dienBien: [
        { t: 1, canhBao: ["MC 271: áp suất khí SF6 giảm thấp cấp 1"], co: [{ tu: "REC670", co: "SF6 cấp 1" }] },
        { t: 2, canhBao: ["MC 271: áp suất khí SF6 giảm thấp cấp 2 – khóa mạch đóng/cắt"], co: [{ tu: "REC670", co: "SF6 cấp 2" }] },
      ],
      ketQua: {
        "cu-dhv": "Khí SF6 xì mạnh qua khớp nối và gioăng làm kín, đồng hồ áp lực SF6 đang giảm mạnh.",
        "kt-rec670": "REC670 báo SF6 cấp 1, SF6 cấp 2 (khóa mạch đóng/cắt MC 271), Trip, Retrip, BFP TRBU. MC 271 chỉ thị đóng; 273, 274, 901 đã cắt.",
      },
      buoc: [
        { hd: "xac-nhan", nguon: "mục 4.3.1, Bước 1" },
        { hd: "kt-rec670", nguon: "mục 4.3.1, Bước 1" },
        { hd: "theo-doi-dung", nguon: "mục 4.3.1, Bước 1" },
        { hd: "cu-dhv", nguon: "mục 4.3.1, Bước 2" },
        { hd: "bao-cao-dau", nguon: "mục 4.3.1, Bước 3" },
        { hd: "tt-thi-truong", nguon: "mục 4.3.1, Bước 3" },
        { hd: "xin-co-lap", nguon: "mục 4.3.1, Bước 4" },
        { tb: "271-1", tt: "mo", nguon: "mục 4.3.1, Bước 4" },
        { tb: "271-4", tt: "mo", nguon: "mục 4.3.1, Bước 4" },
        { tb: "271-15", tt: "dong", nguon: "mục 4.3.1, Bước 4" },
        { tb: "271-45", tt: "dong", nguon: "mục 4.3.1, Bước 4" },
        { hd: "bao-a0-san-sang", nguon: "mục 4.3.1, Bước 4" },
        { hd: "bao-cao-sau", nguon: "mục 4.3.1, Bước 5" },
      ],
    },
  ],
}

export const KHO_MAU: KichBan[] = [KB_50BF_271]
