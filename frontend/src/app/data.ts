// Dữ liệu giả cho giao diện mẫu. Nội dung chép từ QT-VH-09 lần 4 để thấy đúng cách trình bày.
import { LIST } from "./list"
import type { Detail, Flag, HeThong, Incident, TrangThai } from "./types"

export const TAI_LIEU = {
  ten: "Quy trình vận hành và xử lý sự cố tổ máy Nhà máy Thủy điện Đồng Nai 3, 4",
  maHieu: "QT-VH-09",
  lan: "04",
  hieuLuc: "29/08/2025",
  soTrang: 172,
  file: "20250829_Quyet dinh ban hanh QT-VH-09 (Lan 4).pdf",
}

export const HE_THONG: HeThong[] = [
  { id: "tuabin", ten: "Tuabin và van chính", thuoc: "to-may" },
  { id: "o-truc", ten: "Ổ trục", thuoc: "to-may" },
  { id: "may-phat", ten: "Máy phát", thuoc: "to-may" },
  { id: "kich-tu", ten: "Kích từ", thuoc: "to-may" },
  { id: "dieu-toc", ten: "Điều tốc và dầu điều tốc", thuoc: "to-may" },
  { id: "mba", ten: "Máy biến áp chính", thuoc: "to-may" },
  { id: "may-cat", ten: "Máy cắt đầu cực", thuoc: "to-may" },
  { id: "bao-ve", ten: "Bảo vệ và điều khiển", thuoc: "to-may" },
  { id: "nuoc", ten: "Nước kỹ thuật (làm mát)", thuoc: "to-may" },
  { id: "tu-dung", ten: "Tự dùng", thuoc: "chung" },
  { id: "khi-nen", ten: "Khí nén", thuoc: "chung" },
  { id: "tieu-thao", ten: "Tiêu thấm và tháo cạn", thuoc: "chung" },
  { id: "khan-cap", ten: "Khẩn cấp toàn nhà máy", thuoc: "chung" },
]

const BAO_DU = ["Điều độ viên Quốc gia (A0)", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"]

const NHOM_I = [
  "Máy cắt đầu cực máy phát 901 (902): cắt;",
  "Máy cắt kích từ FCB: cắt;",
  "Tác động Điều tốc: Tác động van Emergency EV14;",
  "Dừng tổ máy.",
]
const NHOM_III = [
  "Bộ Điều tốc turbine: Dừng nhanh điều tốc bằng van dừng khẩn cấp “EV14”;",
  "Khi Cánh hướng đóng hoàn toàn: Máy cắt đầu cực máy phát 901 (902): cắt; Máy cắt kích từ FCB: cắt;",
  "Tổ máy tiếp tục dừng.",
]

const DETAILS: Record<number, Detail> = {
  89: {
    tinHieu: ["U1(2) RJ1A 87G ACTION", "U1(2) ELECTRIC TRIP", "87G", "GCB TRIP", "FIELD CB TRIP", "SHUT DOWN"],
    hienTuong: [
      "Tác động, sáng đèn sự cố ‘GCB TRIP’, ‘FIELD CB TRIP’ và ‘SHUT DOWN’ của Relay REG670 tại tủ bảo vệ RJ1A phòng LCU;",
      "Sáng đèn sự cố nhóm 101 ‘Electric fault’ tại màn hình LCU;",
      "Báo biến sự cố “U1(2) RJ1A 87G ACTION”, “U1(2) ELECTRIC TRIP” tại máy tính phòng CCR và tại màn hình LCU1(2);",
      "Tổ máy tự động dừng nhanh. Báo còi.",
    ],
    nguyenNhan: [
      "Chạm đất cuộn dây Stator máy phát;",
      "Ngắn mạch giữa các cuộn dây Stator Máy phát;",
      "Chạm đất, ngắn mạch thanh dẫn 15,75 kV nằm trong vùng bảo vệ của relay so lệch máy phát 87G.",
    ],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Theo dõi và hỗ trợ quá trình dừng Tổ máy. Báo Điều độ viên Quốc gia;" },
      { so: 2, text: "Kiểm tra tình trạng Máy phát, thanh dẫn dòng 15,75 kV và các biến dòng liên quan nằm trong vùng bảo vệ so lệch;" },
      { so: 3, text: "Sau khi dừng hoàn toàn án động Tổ máy. Báo Điều độ viên Quốc gia; Phân xưởng Sửa chữa. Lãnh đạo phân xưởng Vận hành, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
      { so: 4, text: "Chỉ tái lập sau khi đã tiến hành các thử nghiệm đạt yêu cầu & được sự chấp thuận của Phó giám đốc kỹ thuật." },
    ],
    xuLyTiep: [],
    dienBienNhom: NHOM_I,
    baoCao: ["Điều độ viên Quốc gia (A0)", "Phân xưởng Sửa chữa", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"],
    tuKhoa: ["so lệch máy phát", "differential"],
  },
  98: {
    tinHieu: ["U1(2) EXCT MAJOR FAULT TRIP", "U1(2) ELECTRIC TRIP", "Excitation major fault trip", "1 COB power fail", "2 Inst.exc.over current", "5 Loss of exc. trip", "14 Loss of exc. Channel", "29 Exciter undervoltage", "31 Not in synchronism", "60 Fieldbus timeout"],
    hienTuong: [
      "Báo biến sự cố nặng kích từ kèm theo số như bảng liệt kê trên;",
      "Tác động, sáng đèn sự cố ‘GCB TRIP’, ‘FIELD CB TRIP’ và ‘SHUT DOWN’ của relay REG670 tại tủ bảo vệ RJ1B phòng LCU;",
      "Sáng đèn sự cố nhóm 108 ‘Excitation major fault trip’ tại màn hình LCU;",
      "Báo biến sự cố “U1(2) EXCT MAJOR FAULT TRIP” và “U1(2) ELECTRIC TRIP” tại máy tính phòng CCR và tại LCU1(2);",
      "Tổ máy tự động dừng nhanh. Báo còi.",
    ],
    nguyenNhan: ["Do xảy ra sự cố từ một hoặc nhiều lỗi của hệ thống kích từ."],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia; Báo cáo Lãnh đạo Công ty;" },
      { so: 2, text: "Sau khi máy dừng hoàn toàn án động tổ máy, kiểm tra tình trạng các thiết bị liên quan đến kích từ;" },
      { so: 3, text: "Phối hợp cùng PXSC kiểm tra và xử lý, nếu hư hỏng hệ thống kích từ thì án động để sửa chữa. Nếu sự cố thoáng qua hoặc không phát hiện bất thường trong quá trình kiểm tra thì báo Lãnh đạo xin khởi động tổ máy đến Noload để kiểm tra đánh giá." },
      { so: 4, text: "Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
    ],
    xuLyTiep: [],
    dienBienNhom: NHOM_I,
    baoCao: BAO_DU,
    tuKhoa: ["lỗi kích từ", "excitation"],
  },
  112: {
    tinHieu: ["U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH", "Thrust bearing pad 1 –>4 temperature", "Unit faults shutdown", "UNIT FAULT", "1WDX –> 4WDX"],
    hienTuong: [
      "Nhiệt độ ổ đỡ Máy phát tăng cao cấp 2: ĐN3(55oC), ĐN4(70 oC) (trước đó có thể xảy ra và báo sự cố cấp 1 “U1(2) THRBRG PAD 1 TEMP HIGH”;",
      "Sáng đèn sự cố nhóm 8 ‘Thrust bearing pad 1 –>4 temperature’ và đèn ‘Unit faults shutdown’ tại màn hình LCU;",
      "Báo sự cố “U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH” tại máy tính phòng CCR và tại LCU1(2);",
      "Tác động relay và sáng đèn Sự cố tổ máy “UNIT FAULT” tại tủ LCU1(2) phòng LCU, tổ máy tự động giảm tải về 0 và dừng nhanh. Báo còi.",
    ],
    nguyenNhan: [
      "Lưu lượng nước làm mát ổ đỡ bị giảm do xì, vật lạ gây nghẹt ống dẫn, van chưa mở hết, đĩa van bị rớt;",
      "Các bộ làm mát bẩn làm hiệu suất làm mát bị giảm thấp;",
      "Bơm nước làm mát bị sự cố và Jetpump dự phòng không kịp thời đưa vào;",
      "Dầu bôi trơn bị lẫn nước, bị bẩn, lượng dầu bị thiếu;",
      "Cách điện của các segment đỡ bị hỏng;",
      "Do độ di, đảo trục lớn.",
    ],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia;" },
      { so: 2, text: "Kiểm tra tại chỗ: Nhiệt độ dầu ổ đỡ, áp lực, lưu lượng nước làm mát;" },
    ],
    xuLyTiep: [
      { so: 3, dieuKien: "Nguyên nhân 1", text: "Cô lập hệ thống nước, kiểm tra xử lý van bị hỏng (rơi cùi van gây nghẹt ống). Kiểm tra các van tay liên quan, mở các van hoàn toàn; Nếu tốt cho phép giải trừ sự cố đưa tổ máy về dự phòng, báo Điều độ viên Quốc gia. Nếu xử lý không được thì án động tổ máy, báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo lãnh đạo Genco1." },
      { so: 4, dieuKien: "Nguyên nhân 2", text: "Phải súc rửa các bộ làm mát nếu đã bẩn nhiều, kiểm tra súc rửa các bộ lọc thô;" },
      { so: 5, dieuKien: "Nguyên nhân 3", text: "Kiểm tra Bơm nước làm mát, reset chạy lại nếu không thành công kiểm tra chạy Jetpump dự phòng. Khi hệ thống nước chạy ổn định đưa tổ máy về dự phòng báo A0. Báo Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo lãnh đạo Genco1." },
      { so: 6, dieuKien: "Nguyên nhân 4, 5, 6", text: "Sau khi máy dừng hoàn toàn án động Tổ máy. Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
    ],
    dienBienNhom: NHOM_III,
    baoCao: BAO_DU,
    tuKhoa: ["nhiệt độ ổ đỡ", "thrust bearing"],
  },
  121: {
    tinHieu: ["U1(2) OIL PRESSURE TOO LOW TRIP", "U1(2) GOV OIL PRESSURE LOW", "Pressure too low of oil pressure tank", "UNIT FAULT", "63Q-3"],
    hienTuong: [
      "Áp lực dầu điều khiển Điều tốc giảm đến 4,7 MPa, (trước đó xảy ra và báo sự cố cấp 1 “U1(2) GOV OIL PRESSURE LOW”;",
      "Sáng đèn sự cố nhóm 12 ‘Pressure too low of oil pressure tank’ và đèn ‘Unit faults shutdown’ tại màn hình LCU;",
      "Báo sự cố “U1(2) OIL PRESSURE TOO LOW TRIP” tại máy tính phòng CCR và tại LCU1(2) phòng LCU;",
      "Tác động relay và sáng đèn Sự cố cơ tổ máy “UNIT FAULT” tại tủ LCU1(2) phòng LCU, tổ máy tự động giảm tải về 0 và dừng nhanh. Báo còi.",
    ],
    nguyenNhan: [
      "Sự cố mạch động lực, điều khiển của hệ thống bơm dầu Điều tốc;",
      "Áp lực dầu giảm thấp nhưng relay áp lực dầu không hoạt động;",
      "Nứt Bể tại các ống dầu điều khiển hoặc bị xì dầu mạnh ở các Servo cánh hướng.",
    ],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia, báo Phân xưởng Sửa chữa;" },
    ],
    xuLyTiep: [
      { so: 2, dieuKien: "Nguyên nhân 1, 2", text: "Kiểm tra nguồn động lực, điều khiển và relay áp lực dầu. Nếu Relay nhiệt tác động hoặc relay áp lực dầu không tác động thì tiến hành reset và chạy bơm dầu bằng tay, khôi phục áp lực dầu, đưa tổ máy về dự phòng, báo Điều độ viên Quốc gia tiến hành khởi động hòa lưới tổ máy, đồng thời tiếp tục theo dõi sự làm việc của bơm dầu điều tốc, áp lực dầu tại đồng hồ để hỗ trợ vận hành bơm bằng tay. Báo Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
      { so: 3, dieuKien: "Nguyên nhân 3", text: "Nhanh chóng đóng van dầu tổng 01D63-03(02D63-03), đóng van chính kịp thời nếu điều tốc không đóng hoàn toàn cánh hướng, tìm vị trí sự cố và cô lập vùng sự cố (nếu được). Sau khi máy dừng hoàn toàn, án động Tổ máy. Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
    ],
    dienBienNhom: NHOM_III,
    baoCao: ["Điều độ viên Quốc gia (A0)", "Phân xưởng Sửa chữa", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"],
    tuKhoa: ["áp lực dầu điều tốc"],
  },
  133: {
    tinHieu: ["U1(2) RJ1A 40 ACTION", "U1(2) RJ1B 40 ACTION", "GCB TRIP", "(40)"],
    hienTuong: [
      "Do dòng điện kích thích Máy phát đột nhiên giảm thấp hoặc mất hẳn. Máy phát nhận công suất vô công rất nhiều. Máy phát mất đồng bộ;",
      "Tác động, sáng đèn sự cố ‘GCB TRIP’ của relay REG670 tại 2 tủ bảo vệ RJ1A và RJ1B phòng LCU;",
      "Báo biến sự cố “U1(2) RJ1A 40 ACTION” và “U1(2) RJ1B 40 ACTION” tại máy tính phòng CCR và tại LCU1(2);",
      "Cắt máy cắt 901 (902), tổ máy trở về trạng thái không tải có kích từ. Báo còi.",
    ],
    nguyenNhan: ["Do dao động lưới;", "Hư hỏng hệ thống kích từ."],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Theo dõi tình trạng tổ máy. Báo Điều độ viên Quốc gia;" },
    ],
    xuLyTiep: [
      { so: 2, dieuKien: "Nguyên nhân 1", text: "Báo điều độ cho phép hòa lại tổ máy vào lưới, theo dõi chặt chẽ các thông số tổ máy;" },
      { so: 3, dieuKien: "Nguyên nhân 2", text: "Báo Điều độ viên Quốc gia xin dừng và án động tổ máy. Báo Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
    ],
    dienBienNhom: ["Máy cắt đầu cực máy phát 901(902): cắt."],
    baoCao: BAO_DU,
    tuKhoa: ["mất kích từ", "loss of excitation", "thiếu kích từ"],
  },
  169: {
    tinHieu: ["U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH", "1WDX -> 4WDX"],
    hienTuong: [
      "Nhiệt độ ổ đỡ Máy phát tăng cao cấp 1 ĐN3 (50oC), ĐN4 (65 oC), đồng hồ nhiệt độ dầu ổ đỡ chỉ đến giá trị báo động (tủ Unit Instrument Cabinet);",
      "Báo sự cố “U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH” tại máy tính phòng CCR và tại LCU1(2). Báo còi.",
    ],
    nguyenNhan: [
      "Lưu lượng nước làm mát ổ đỡ bị giảm do xì, vật lạ gây nghẹt ống dẫn, van chưa mở hết;",
      "Các bộ làm mát bẩn làm hiệu suất làm mát bị giảm thấp;",
      "Dầu bôi trơn bị lẫn nước, bị bẩn, lượng dầu bị thiếu;",
      "Cách điện của các segment đỡ bị hỏng;",
      "Do độ di, đảo trục lớn.",
    ],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi;" },
      { so: 2, text: "Kiểm tra tại chỗ: Nhiệt độ dầu ổ đỡ, áp lực, lưu lượng nước làm mát;" },
      { so: 3, dieuKien: "Nghẹt van", text: "Nếu do nguyên nhân nghẹt van thì thực hiện đảo vài lần van 4 ngã, nếu tốt thì tiếp tục vận hành, nếu không tốt phải có kế hoạch dừng xử lý;" },
      { so: 4, text: "Kiểm tra trạng thái mở van hoàn toàn của các van nước liên quan ổ đỡ và tiếp tục theo dõi các thông số;" },
      { so: 5, text: "Phải súc rửa các bộ làm mát nếu đã bẩn nhiều, kiểm tra súc rửa các bộ lọc thô;" },
      { so: 6, dieuKien: "Nguyên nhân 3, 4, 5", text: "Báo Phân xưởng Sửa chữa để sớm có kế hoạch sử lý. Trong khi chờ xử lý. Khi nhiệt độ segment có khuynh hướng gia tăng và có thể đến giá trị tác động cấp 2 thì xin A0 cho giảm công suất dừng và án động tổ máy;" },
      { so: 7, text: "Báo Điều độ viên Quốc gia; Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty." },
    ],
    xuLyTiep: [],
    khongTach: true,
    baoCao: ["Điều độ viên Quốc gia (A0)", "Phân xưởng Sửa chữa", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty"],
    tuKhoa: ["nhiệt độ ổ đỡ cấp 1"],
  },
  187: {
    tinHieu: ["U1(2) GOV OIL PRESSURE LOW"],
    hienTuong: [
      "Đồng hồ áp lực bình dầu điều khiển áp lực hệ thống điều tốc giảm thấp hơn 5.3 Mpa;",
      "Báo sự cố “U1(2) GOV OIL PRESSURE LOW” tại máy tính phòng CCR và tại Unit LCU1(2) phòng LCU. Báo còi.",
    ],
    nguyenNhan: [
      "Trục trặc relay áp lực dầu;",
      "Trục trặc bơm dầu hoặc hệ điều chỉnh áp lực tự động của bơm đang vận hành;",
      "Xì dầu điều khiển qua hệ thống ống dẫn, van.",
    ],
    xuLyNgay: [
      { so: 1, text: "Kiểm tra áp lực chỉ bởi đồng hồ tại Bình dầu điều khiển áp lực, nếu bình thường thì relay bị hỏng hoặc van tay bị khóa. nếu trục trặc relay này cho phép tiếp tục vận hành;" },
    ],
    xuLyTiep: [
      { so: 2, dieuKien: "Nguyên nhân 1, 2", text: "nhanh chóng chạy bơm dầu bằng tay, theo dõi thường xuyên mức dầu và áp lực để hổ trợ vận hành bằng tay;" },
      { so: 3, dieuKien: "Nguyên nhân 3", text: "nhanh chóng cô lập điểm xì dầu, Nếu cô lập ảnh hưởng đến sự cận hành của tổ máy thì Dừng ngay tổ máy và báo Điều độ viên Quốc gia. Báo Lãnh đạo PXVH, Lãnh đạo PXSC, Lãnh đạo P KTAT, Lãnh đạo Công ty. Báo cáo Lãnh đạo Genco1." },
    ],
    baoCao: BAO_DU,
  },
  // Bản nháp do AI soạn, còn dấu cần soát (minh họa R1–R3)
  188: {
    tinHieu: ["U1(2) GOV OIL LEVEL ABNOMAL"],
    hienTuong: [
      "Mức dầu trong bình dầu điều khiển áp lực tăng cao đến 800 mm hoặc giảm thấp 300 mm;",
      "Báo sự cố “U1(2) GOV OIL LEVEL ABNOMAL” tại máy tính phòng CCR và tại Unit LCU1(2) phòng LCU, Báo còi.",
    ],
    nguyenNhan: [
      "Bơm dầu không tự động ngừng hoạt động khi áp lực dầu đã đạt giá trị cài đặt để dừng bơm dầu;",
      "Van nạp khí không tự ngắt khi quá trình nạp khí tự động hoặc do bị xì dầu mà bơm không chạy;",
      "Do relay mức dầu tác động nhầm.",
    ],
    xuLyNgay: [
      { so: 1, text: "Xác nhận sự cố, reset còi. Kiểm tra tại các bình dầu điều khiển áp lực: áp lực dầu, mức dầu và sự hoạt động của các bơm để xác định nguyên nhân sự cố;" },
    ],
    xuLyTiep: [
      { so: 2, dieuKien: "Nguyên nhân 1", text: "nhanh chóng chuyển qua nút lựa chọn bơm qua OFF để ngừng hoạt động bơm dầu áp lực, theo dõi thường xuyên mức dầu và áp lực để hỗ trợ vận hành bằng tay;" },
      { so: 3, dieuKien: "Nguyên nhân 2", text: "nhanh chóng đóng van xả khí tự động nạp thêm dầu xả bớt khí bằng van tay. OFF chế độ nạp khí tự động chuyển qua chế độ bằng tay, theo dõi thường xuyên mức dầu và áp lực để hỗ trợ vận hành bằng tay;" },
    ],
    luuY: ["Mang găng tay chịu dầu khi thao tác van tay tại bình dầu."],
    baoCao: ["Phân xưởng Sửa chữa"],
    tuKhoa: ["mức dầu điều tốc"],
  },
  197: {
    tinHieu: ["Mất điện toàn nhà máy"],
    hienTuong: [],
    nguyenNhan: [],
    xuLyNgay: [
      { so: 1, text: "Kiểm tra xác nhận nhanh sự cố tại nhà máy hay do sự cố từ lưới đồng thời khởi động ngay máy phát diesel để cấp lại nguồn điện tự dùng" },
      { so: 2, text: "Tiến hành cắt toàn bộ các máy cắt trong trạm điện. Hỗ trợ các tổ máy dừng sự cố an toàn" },
      { so: 3, text: "Báo cáo ngay về cấp điều độ có quyền điều khiển trạng thái của các máy cắt, tình trạng các tổ máy phát điện, báo cáo Lãnh đạo Công ty tình trạng thiết bị và sơ bộ nguyên nhân sự cố, đề nghị Lãnh Đạo cử CBCNV kịp thời vào nhà máy để hỗ trợ và xử lý sự cố nếu sự cố xẩy ra tại trạm hoặc nhà máy." },
      { so: 4, text: "Kiểm tra tình trạng các thiết bị trong nhà máy điện, tình trạng các tổ máy phát điện." },
      { so: 5, text: "Đảm bảo các thiết bị, các tổ máy không bị sự cố sẵn sàng hoà điện lại." },
      { so: 6, text: "Đề nghị Cấp điều độ có quyền điều khiển thao tác cô lập đường dây, thiết bị bị sự cố (nếu có)." },
      { so: 7, dieuKien: "Sự cố từ hệ thống điện", text: "Trường hợp sự cố từ hệ thống điện, sau khi kiểm tra, xác nhận các tổ máy và thiết đủ điều kiện vận hành sẵn sàng phát điện lại thì báo cáo cấp điều độ có quyền điều khiển cho phép khôi phục lại trạm và hòa lưới tổ máy" },
      { so: 8, dieuKien: "Sự cố trong trạm điện hoặc nhà máy", text: "Đề nghị cấp điều độ có quyền điều khiển tiến hành thao tác cô lập thiết bị, tổ máy bị sự cố, và khôi phục lại các tổ máy không bị sự cố. Nếu quá trình khắc phục sự cố lâu hoặc sự cố từ hệ thống điện kéo dài chủ động phối hợp với Điều độ điện B45 chuyển đổi tự dùng lấy từ đường dây 22kV Đắk Nông" },
      { so: 9, text: "Báo cáo chi tiết toàn bộ quá trình xử lý cho Lãnh đạo công ty và thiệt hại, ảnh hưởng do sự cố." },
    ],
    xuLyTiep: [],
    khongTach: true,
    baoCao: ["Cấp điều độ có quyền điều khiển", "Lãnh đạo Công ty", "Điều độ điện B45"],
    tuKhoa: ["mất điện toàn bộ", "blackout", "diesel"],
  },
}

const NHAP = new Set([113, 147, 188, 202, 203])
const HET = new Set([136])
const FLAGS: Record<number, Flag[]> = {
  188: [
    { field: "hienTuong", index: 0, kind: "so-lieu", note: "Bản gốc ghi 850 mm, bản nháp ghi 800 mm" },
    { field: "luuY", index: 0, kind: "khong-nguon", note: "Không tìm thấy câu này trong Điều 188" },
    { field: "xuLyTiep", kind: "thieu-buoc", note: "Bản nháp có 3 bước, bản gốc có 4 bước" },
  ],
  113: [{ field: "xuLyTiep", index: 1, kind: "khong-nguon", note: "Không tìm thấy câu này trong Điều 113" }],
  202: [{ field: "xuLyNgay", kind: "thieu-buoc", note: "Bản nháp có 6 bước, bản gốc có 8 bước" }],
}

export const INCIDENTS: Incident[] = LIST.map((x) => {
  const trangThai: TrangThai = NHAP.has(x.dieu) ? "nhap" : HET.has(x.dieu) ? "het-hieu-luc" : "da-duyet"
  return {
    ...x,
    heThongPhu: x.dieu === 112 || x.dieu === 169 ? ["nuoc"] : undefined,
    detail: DETAILS[x.dieu],
    trangThai,
    nguoiDuyet: trangThai === "da-duyet" ? "Trần Văn Bình" : undefined,
    ngayDuyet: trangThai === "da-duyet" ? "05/12/2026" : undefined,
    flags: FLAGS[x.dieu],
  }
})

export const CAP_NHAT = "07:42 10/12/2026"
