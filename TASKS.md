# Việc cần làm

## GĐ1. Tra cứu và biên soạn tay — xong
- [x] Dựng khung máy chủ, cơ sở dữ liệu, bảng và migration (tài liệu gốc, hệ thống, sự cố, cài đặt)
- [x] F5, R7: Mã PIN vào Biên soạn, sai 5 lần khóa 5 phút, đổi PIN, số ngày nhắc cập nhật
- [x] F5, R4, R5: Thêm, sửa sự cố; duyệt (tên, ngày), thu hồi, hết hiệu lực, dùng lại; chặn trùng điều, chặn duyệt khi thiếu
- [x] F6: Tải PDF quy trình lên, ghi mã hiệu, lần ban hành, ngày hiệu lực; trả file PDF
- [x] F7: Sửa danh mục hệ thống (danh mục ban đầu theo đặc tả)
- [x] F1, F2, F3: Dữ liệu tra cứu (chỉ bản đã duyệt), tìm có dấu/không dấu, xếp hạng
- [x] Nhập 6 sự cố thử (Điều 89, 112, 121, 133, 169, 187) và file PDF mẫu
- [x] Giao diện: nối Tra cứu, Sự cố, Biên soạn, Soát và duyệt với máy chủ
- [x] F4: Xem bản gốc bằng PDF.js, mở đúng trang
- [x] Build và chạy cả ứng dụng

## GĐ2. AI soạn nháp từ quy trình PDF — đang làm
- [x] F8: Đọc chữ PDF, bỏ tiêu đề trang, chuẩn hóa dấu, tách từng điều, nhóm, trang, số bước gốc
- [x] F8: Bảng và migration cho lượt soạn, nguồn từng dòng, dòng đã soát
- [x] R1, R2, R3, R4: Kiểm tra tự động (không thấy trong bản gốc, số liệu lạ, thiếu bước), chặn duyệt khi chưa soát
- [x] F8: Gọi AI soạn từng điều (chạy nền, báo tiến độ, báo điều bỏ sót), xử lý lỗi AI
- [x] F9: Giao diện AI soạn từ PDF, màn hình soát có dấu cần chú ý và nút "Đã soát", lọc dòng cần soát
- [ ] Chạy thật trên file mẫu (cần khóa AI trong .env), build và chạy cả ứng dụng
## GĐ3. Lưu trữ và tra cứu báo cáo sự cố — xong
- [x] F12, R8, R9, R10: Bảng báo cáo, tải lên nhiều file PDF/.docx, đọc thông tin, chặn trùng và file không nhận
- [x] F13: Tìm theo nội dung (có dấu/không dấu), lọc năm, tháng, tổ máy, Cần bổ sung
- [x] F14, F15: Xem PDF/Word trên web, tải bản gốc, sửa thông tin, xóa
- [x] Giao diện: nối trang Báo cáo sự cố với máy chủ

## GĐ4. Tra cứu liên động thiết bị — xong
- [x] Bảng liên động trong cơ sở dữ liệu, nạp sẵn 2 bảng (Trạm 220kV 54 dòng, Tự dùng 26 dòng), API tra cứu và sửa (F16, F17)
- [x] Trang Liên động thiết bị nối API; thẻ "Liên động" trong Biên soạn (F16, F17)
- [x] Build, kiểm tra C26–C32, đưa lên web chạy thật
## GĐ5. Mô phỏng sự cố (Đào tạo vận hành) – khung và kịch bản mẫu ĐN4 — xong
- [x] Lưu kịch bản mô phỏng và cài đặt chấm điểm; nạp sẵn kịch bản 50BF MC 271 (biên bản 82); API đọc danh sách, một kịch bản, cài đặt (F19, F22)
- [x] Kiểm tra liên động và chấm điểm phía máy chủ, có test theo C34–C37 (F20, F21, R11, R12)
- [x] Màn hình Mô phỏng sự cố nối với dữ liệu thật: sơ đồ ĐN4, tủ rơ-le, cảnh báo, còi, đồng hồ, hành động, nguyên nhân, nhật ký, kết quả, in (F18–F21, M7)
- [x] Sửa cài đặt chấm điểm trong Biên soạn (cần PIN) (F21)
## GĐ6. Soạn kịch bản, nhập và xuất file — xong
- [x] Máy chủ: thêm, sửa, nhân bản, ẩn, xóa, kiểm tra hợp lệ, xuất và nhập file .json (F23, R13)
- [x] Thẻ Kịch bản trong Biên soạn: biểu mẫu soạn, xem thử, nhân bản, ẩn, xóa, xuất và nhập file (F23, M8)
## GĐ7. Sát hạch ngẫu nhiên và tổng hợp kết quả — đang làm
- [x] Máy chủ: nhân viên, bốc đề, nộp bài và lưu kết quả, tổng hợp có lọc, xuất Excel (F24)
- [x] Danh sách nhân viên, sát hạch bốc đề ngẫu nhiên, lưu kết quả (F24, M9)
- [x] Trang Tổng hợp (cần PIN), lọc, xuất Excel (F24, M9)
## GĐ8. Tạo kịch bản từ biên bản diễn tập PDF bằng AI — đang làm
- [x] Máy chủ: đọc PDF có chữ, gọi AI, trả kịch bản nháp kèm ô cần chú ý, báo lỗi rõ (F25, R14)
- [x] Biên soạn → Kịch bản: nút Nhập file nhận thêm PDF biên bản, biểu mẫu điền sẵn có nền vàng (F25, M8)
## GĐ9. Hỏi đáp bằng AI (chatbox) — đang làm
- [x] Máy chủ: danh mục ngắn các nguồn, AI chọn mục cần đọc rồi trả lời có số nguồn; giới hạn câu/ngày, cài đặt trong Biên soạn (F27, R15)
- [x] Giao diện: nút tròn góc dưới phải, khung chat, nguồn bấm mở đúng mục, Cuộc mới, báo lỗi rõ (F27, M10)

## GĐ10. Dùng không mạng trên điện thoại và mã QR — chưa làm

## GĐ11. Tín hiệu tổ máy — đang làm
- [x] Dữ liệu: chép bảng Tín hiệu ready ĐN3 từ PDF, máy chủ trả bảng theo nhà máy và loại (F28)
- [x] Giao diện: menu TÀI LIỆU → Tín hiệu tổ máy → nhà máy → 3 loại; trang bảng có ô tìm (F28, M11)
- [x] Biên soạn: thẻ Tín hiệu thêm, sửa, xóa dòng, sửa tài liệu nguồn, nạp bảng từ PDF (F28)
- [x] Chép bảng Tín hiệu TRIP ĐN3 (95 tín hiệu); bộ đọc PDF nhận thêm kiểu trang sau không có tiêu đề, trạng thái NOT, vị trí ngăn bằng ":" (F28)
- [x] Bảng chia nhóm, dòng không có TT, nạp PDF vào một nhóm; chép Tín hiệu HT phụ dịch ĐN3 từ 7 tài liệu (271 tín hiệu) (F28)

## GĐ12. Diễn tập 7 bước (Hiện tượng → Kiểm tra → Nguyên nhân → Hành động), người tập và lịch ôn trên máy chủ — xong
- [x] Dữ liệu: lượt diễn tập theo người, lịch ôn, cài đặt chấm điểm mới; chuyển kết quả sát hạch cũ ("Chấm theo cách cũ") (F37)
- [x] Kịch bản 50BF: mục kiểm tra (kiểm tra gì, thông số, vị trí, phút, kết quả theo trường hợp), hành động ban đầu, đáp án hình thức báo cáo (F32, F31, F34)
- [x] Chấm điểm R16 (Kiểm tra 20, Nguyên nhân 20, Hành động 40, Thời gian 20), bốc trường hợp R18, lịch ôn R19
- [x] Giao diện: thanh 7 bước, bước Kiểm tra, bảng chọn nguyên nhân (báo ngay ở Học/Luyện), bảng hành động không có bước bẫy, báo cáo kết luận (F29–F34)
- [x] Giao diện: Rút kinh nghiệm, ba cấp Học/Luyện/Sát hạch, chọn người tập, Tổng hợp (F35–F37)

## GĐ13. Soạn kịch bản theo bảng kiểm tra và bảng hành động — xong
- [x] Biên soạn: bảng kiểm tra, bảng hành động, đáp án báo cáo, bài học; "Kiểm tra phân biệt" (F38, R17); xuất/nhập file

## GĐ14. Học rơ le 87G (Đồng Nai 4) — xong
- [x] Lưu trị số rơ le trên máy chủ, nạp sẵn số 87G, 87T/87GT (F47)
- [x] Biên soạn → thẻ Rơ le: sửa trị số, cần PIN (F47)
- [x] Trang Học rơ le 87G theo bản xem thử: sơ đồ, vùng bảo vệ, 5 điểm sự cố, diễn biến và máy cắt mở (F39, F40, F41)
- [x] Thẻ đặc tính, véc tơ, thứ tự nghịch, bảng tín hiệu, trị số; bơm dòng thử; sửa thử trị số (F42, F43)
- [x] Đơn vị dòng điện, lọc nhật ký, thanh chọn bảo vệ, menu ĐÀO TẠO dưới Sát hạch (F44, F45, F46)

## GĐ15. Bảo vệ khoảng cách 21 (Đồng Nai 4) — xong
- [x] Lưu trị số 21 (bán kính, thời gian, góc, hệ số quy đổi, tổng trở T1, Xd", nguồn) cùng trị số rơ le; API đọc/sửa (cần PIN) (F54)
- [x] Biên soạn → Rơ le: thêm phần sửa trị số 21 (F54)
- [x] Trang Rơ le: nút 21 hiện trong ứng dụng thật, lấy trị số 21 từ máy chủ (F48–F53)
- [x] Nút Chỉ bảo vệ đang chọn / Tất cả bảo vệ cho 87 và 21 (F55)
- [x] Test, build, kiểm tra theo C78–C83

## GĐ16. Bảo vệ mất kích từ 40 (Đồng Nai 4) — xong
- [x] Lưu trị số 40 (ZB, offset, đường kính, thời gian, Xd, X'd, Xq, T'd0, T1, lưới, nguồn) cùng trị số rơ le; API đọc/sửa (cần PIN) (F61)
- [x] Biên soạn → Rơ le: thêm phần sửa trị số 40 (F61)
- [x] Trang Rơ le: nút 40 hiện trong ứng dụng thật, lấy trị số 40 từ máy chủ (F56–F60)
- [x] Test, build, kiểm tra theo C84–C88

## GĐ17. Bảo vệ mất đồng bộ 78 (Đồng Nai 4) — xong
- [x] Máy chủ lưu và kiểm tra trị số 78 (db, nguon78) cùng trị số rơ le, có test (F67)
- [x] Biên soạn → Rơ le: phần trị số 78 lưu thật (F67)
- [x] Trang Rơ le: nút BV 78 hiện trên bản thật; hình thoi, điểm ⑦, bơm thử G → C → H, Diễn biến, Tín hiệu, Trị số (F62–F66)
- [x] Build, khởi động lại, kiểm tra C89–C94

## GĐ18. Bảo vệ chạm đất stato 64S (Đồng Nai 4) — xong
- [x] Lưu trị số 64S cùng trị số rơ le (59N, UNFund>, Beta, UN3rdH<, UT3BlkLevel, t3rdH, điện áp cơ sở, E3, a, nguồn), kiểm tra hợp lệ, sửa cần PIN, test (F74)
- [x] Trang 64S lấy trị số thật từ máy chủ thay số mặc định (F70–F73)
- [x] Biên soạn → Rơ le: thêm phần 64S để sửa trị số (F74)
- [x] Build, chạy thử, đối chiếu C96–C102 (người dùng thử C101, C102 đạt)

## GĐ19. Bảo vệ công suất ngược 32 (Đồng Nai 4) — xong
- [x] Lưu trị số 32 cùng trị số rơ le (ngưỡng % SB, IB, UB, thời gian, mức khóa, nguồn), kiểm tra hợp lệ, sửa cần PIN, test (F79)
- [x] Trang 32 lấy trị số thật từ máy chủ thay số mặc định (F75–F78)
- [x] Biên soạn → Rơ le: thêm phần 32 để sửa trị số (F79)
- [x] Build, chạy thử, đối chiếu C103–C107 (người dùng thử C107 đạt)

## GĐ20. Bảo vệ dòng thứ tự nghịch 46 (Đồng Nai 4) — xong
- [x] Trang 46 (bản xem thử đã duyệt): đồ thị thời gian theo dòng nghịch, tình huống ⑩, ①–⑤, bơm thử, tín hiệu, trị số, tua nhanh ×10 (F80–F83)
- [x] Lưu trị số 46 cùng trị số rơ le, kiểm tra hợp lệ, sửa cần PIN, test (F84)
- [x] Trang 46 lấy trị số thật từ máy chủ; Biên soạn → Rơ le thêm phần 46 (F84)
- [x] Build, chạy thử, đối chiếu C108–C112

## GĐ21. Bảo vệ quá điện áp 59 (Đồng Nai 4) — xong
- [x] Lưu trị số 59 cùng trị số rơ le, kiểm tra hợp lệ, sửa cần PIN, test (F89)
- [x] Trang 59 lấy trị số thật từ máy chủ; Biên soạn → Rơ le thêm phần 59 (F85–F89)
- [x] Build, chạy thử, đối chiếu C113–C117

## GĐ22. Bảo vệ kém điện áp 27 (Đồng Nai 4) — xong
- [x] Lưu trị số 27 (UB, ngưỡng, thời gian, mức khóa, IntBlkStVal1, tBlkUV1, nguồn) cùng trị số rơ le, kiểm tra hợp lệ, test (F96)
- [x] Trang 27 lấy trị số thật; Biên soạn → Rơ le thêm phần 27 (F90–F96)
- [x] Build, chạy thử, đối chiếu C118–C122

## GĐ23. Bảo vệ tần số 81H / 81L (Đồng Nai 4) — xong
- [x] Lưu trị số 81 (81H ba cấp, 81L ba cấp, mức khóa áp, ghi chú nguồn) + kiểm tra hợp lệ + test (F104)
- [x] Trang 81 dùng trị số thật; thêm mục 81 trong Biên soạn (F97–F104)
- [x] Build, thử, đối chiếu C123–C127

## GĐ24. Bảo vệ quá kích từ 24G (Đồng Nai 4) — xong
- [x] Máy chủ lưu trị số 24G (ts24, nguon24), kiểm tra giá trị hợp lệ, test (F112)
- [x] Biên soạn → Rơ le thêm phần 24G; trang 24G lấy số đã lưu (F105–F112)
- [x] Dựng, chạy thử và đối chiếu C128–C132

## GĐ25. Bảo vệ chạm đất rotor 64R (Đồng Nai 4) — xong
- [x] Máy chủ lưu trị số 64R (ts64r, nguon64r), kiểm tra giá trị hợp lệ, test (F120)
- [x] Biên soạn → Rơ le thêm phần 64R; trang 64R lấy số đã lưu (F113–F120)
- [x] Dựng, chạy thử và đối chiếu C133–C137

## GĐ26. Bảo vệ quá dòng kiểm tra áp 27/50 (Đồng Nai 4) — xong
- [x] Máy chủ lưu trị số 27/50 (ts50, nguon50), kiểm tra giá trị hợp lệ, test (F127)
- [x] Biên soạn → Rơ le thêm phần 27/50; trang 27/50 lấy số đã lưu (F121–F127)
- [x] Dựng, chạy thử và đối chiếu C138, C139, C141, C142

## GĐ27. Bảo vệ so lệch ngang máy phát 51GN (Đồng Nai 4) — xong
- [x] Máy chủ lưu trị số 51GN (ts51gn, nguon51gn), kiểm tra giá trị hợp lệ, test (F134)
- [x] Biên soạn → Rơ le thêm phần 51GN; trang 51GN lấy số đã lưu (F128–F134)
- [x] Dựng, chạy thử và đối chiếu C143, C144, C145, C146

## GĐ28. Nhập file Word mẫu soạn kịch bản — xong
- [x] Máy chủ đọc file Word mẫu (.docx) thành bản nháp kịch bản kèm ghi chú vàng, phục vụ file mẫu để tải, test (F135–F137)
- [x] Biên soạn → Kịch bản: Nhập file nhận .docx, nút Tải file mẫu Word (F135)
- [x] Dựng, chạy thử và đối chiếu C147, C148, C149, C150

## GĐ29. Sát hạch lý thuyết – thi trắc nghiệm — xong
- [x] Máy chủ: bảng bộ đề, câu hỏi, bài thi; đọc file Excel ngân hàng câu hỏi (R20–R23), xem trước, lưu thay toàn bộ; cài đặt bộ đề; bốc đề, chấm, lưu bài thi; test (F139–F142)
- [x] Sát hạch: hai thẻ Thực hành | Lý thuyết; làm bài Luyện tập / Thi, đồng hồ, lưới số câu, kết quả (F138–F141)
- [x] Biên soạn → Sát hạch → Lý thuyết: nhập Excel, xem trước, cài đặt, kết quả thi (F142)
- [x] Dựng, chạy thử và đối chiếu C151–C158 (người dùng thử C151–C158 đạt)

## GĐ30. Mô phỏng hệ thống kích từ UNITROL 5000 – đợt 1: lên máy đến không tải — xong
- [x] Lưu trị số cài kích từ (bảng cài đặt, API đọc/ghi, mặc định từ báo cáo 2020) và Biên soạn → Kích từ có PIN (F151)
- [x] Bộ tính mô phỏng: tuabin lên tốc độ, mồi từ, tự nuôi, khởi động mềm, AVR / MANUAL, dập từ theo đặc tính không tải (F147–F149)
- [x] Máy tính trung tâm: ô lệnh cạnh đèn, đèn, số đo; quyền LOCAL / REMOTE (F144)
- [x] Sơ đồ mạch kích từ chạy theo trạng thái, bấm Q02 đóng/cắt FCB, bấm Q13 (F145)
- [x] Bảng LCP: phím, đèn, màn hình 4 / 8 dòng (F146)
- [x] Đồ thị đặc tính không tải có chấm làm việc, diễn biến theo thời gian, nhật ký (M14)
- [x] Tạm dừng, chạy nhanh ×5, làm lại; tình huống mồi từ thất bại (F150)

## GĐ31. Mô phỏng hệ thống kích từ – đợt 2: hòa lưới và điều khiển Q — xong
- [x] Trị số mới (Xd, Xq, T1 + lưới, điều kiện hòa, tăng giảm tải, bước khi hòa, áp lưới quy chuẩn, hệ số Ie) lưu và kiểm tra ở backend, test (F159)
- [x] Bộ tính: hòa đồng bộ tự động, đồng bộ kế, đóng 901 (F152, F153)
- [x] Bộ tính: P theo bộ điều tốc, áp lưới, AVR giữ áp → Q, Ie, dòng máy phát; MANUAL khi nối lưới (F154, F155, F156)
- [x] Bộ tính: cảnh báo ngoài biểu đồ P–Q; tách lưới NO LOAD / Standstill (F157, F158)
- [x] Giao diện: GEN mở khóa, đồng bộ kế, P settings, thanh kéo áp lưới, thẻ P–Q, đồ thị P/Q, LCP số thật (F152–F159)
- [x] Biên soạn → Kích từ thêm các trị số mới (F159)
- [x] Thử các tình huống C167–C174, build

## GĐ32. Mô phỏng hệ thống kích từ – đợt 3: các bộ giới hạn — xong
- [x] Trị số bộ giới hạn (1301–1307, 1401–1406, 1501–1507, 1911–1914) trong thông số kích từ, kiểm tra hợp lệ, test (F161–F164, F167)
- [x] Mô hình: dòng kích từ lớn nhất, dòng stator, thiếu kích từ Q(P), dòng kích từ nhỏ nhất, V/Hz; chỉ AUTO; công tắc bật/tắt; ưu tiên nhóm (F160–F164)
- [x] Sự kiện: sụt áp lưới 60 % 30 s, áp lưới 250 kV 60 s, tần số thấp khi không tải (F165)
- [x] Khung Bộ giới hạn (trạng thái, thanh nhiệt), đường giới hạn tô cam trên P–Q, vạch trên đồ thị dòng kích từ, nhật ký (F166)
- [x] Biên soạn → Kích từ: nhóm Bộ giới hạn (đợt 3) (F167)
- [x] Chạy thử C175–C182, build

## GĐ33. Kích từ – đặt P và Q trực tiếp — xong
- [x] Trị số: tốc độ giữ Q, dải Q đặt, bước Q; kiểm tra hợp lệ, test (F172)
- [x] Mô hình: P đặt gõ số; MVar control giữ Q, tự tắt; COS-PHI khóa (F168–F171)
- [x] Giao diện: ô P settings, ô Q settings gõ được, ô lệnh MVar control on; Biên soạn (F168, F169, F172)
- [x] Chạy thử C184–C188, build

## GĐ34. Kích từ – đợt 4: PSS — xong
- [x] Trị số PSS (KS1, P nhỏ nhất, điện áp, chờ vào, giới hạn, H, mức sụt áp), kiểm tra hợp lệ, test (F177)
- [x] Mô hình: dao động góc rotor / P sau hòa lưới, PSS bật sẵn, điều kiện tác động, ba sự kiện (F173–F175)
- [x] Giao diện: ô PSS on/off, thẻ Dao động P (10 s, lần trước nét đứt, số đo), Biên soạn nhóm PSS (F174, F176, F177)
- [x] Chạy thử C189–C194, build

## GĐ35. Kích từ – đợt 5: sự cố — xong
- [x] Trị số sự cố (tốc độ vọt, thời gian kéo về, trễ bảo vệ 40), kiểm tra hợp lệ, test (F183)
- [x] Mô hình: hỏng kênh 1 (120/107), hỏng cầu (1 cầu / lỗi 43), mất kích từ + bảo vệ 40, tốc độ khi cắt 901, chấm các bước (F178–F181a)
- [x] Giao diện: bốn sự cố trong ô Sự kiện, thẻ Xử lý sự cố, nút Đã kiểm tra / Đã sửa xong, Biên soạn nhóm Sự cố (F178, F182, F183)
- [x] Chạy thử C195–C200, build
- [x] Dòng từng cầu chỉnh lưu: sơ đồ hai cầu ghi dòng, hai đường Dòng cầu 1 / 2 trên đồ thị (F184, C201)
- [x] Thay Mất kích từ (FCB nhảy) bằng Áp lưới vọt cao – 40 cắt 901 (về không tải còn kích từ) và Lỗi nặng kích từ 106 (cắt 901 + FCB + dừng) (F181, F181b, C199, C202)
- [x] Ngắn mạch gần cắt chậm: trượt cực, F02 dẫn hai chiều (ngưỡng ±1000 V), bảo vệ 78 cắt 901, chấm 3 bước (F185, C203)
- [x] Lên điện áp bằng từ dư (Fire all), mồi từ DC Q13 tự động, AC Q03 bấm tay, bốn tình huống, sơ đồ A03 nối kín (F186, C204, C205)
- [x] Âm thanh mô phỏng hai nhóm (tiếng máy; thao tác, báo động), mặc định tắt, độ ồn theo thực tế (F187, C206)

## GĐ36. Thao tác nhất thứ – đợt 1: Nhà máy Đồng Nai 4 và khung Trạm Đắk Nông — đang làm
- [x] Trang, menu Mô phỏng → Thao tác nhất thứ, sơ đồ theo bản in, màu SCADA, nền xám than (F188, F189, F189a)
- [x] Bấm thẳng thiết bị để đổi trạng thái, kiểm tra liên động theo bảng và luật chung Đắk Nông, dải kết quả (F190, C209, C210)
- [x] Tô điện, tổ máy (chạy đỏ / dừng xanh / sửa chữa trắng), tủ tự dùng có tự động chuyển đổi, đường dây 22 kV và FCO (F191, C211)
- [x] TU đủ theo bản in, cầu chì TU thao tác được, TE song song máy phát (F192a)
- [x] Không thông số; tình huống ban đầu; nhật ký, cảnh báo (F192, F193, F194, C207, C208, C212, C213)
- [ ] Người dùng thử toàn bộ (C214)

## GĐ37. Giao diện tối – nút chung, trang Hệ thống kích từ và Thao tác nhất thứ — xong
- [x] Lựa chọn Sáng / Tối chung cho nhóm Mô phỏng, nhớ trên máy, mặc định tối (F195)
- [x] Bộ màu chung sáng / tối; trang kích từ: nền, khung, sơ đồ mạch, đồ thị, P–Q theo nền tối (F196, C215, C216)
- [x] Trang Thao tác nhất thứ có bản sáng (F196, C217)
- [x] Thống nhất thanh công cụ, ô nhật ký hai trang (F197, C218)
- [x] Người dùng thử cả hai trang ở hai chế độ

## GĐ38. Giao diện tối – các trang Rơ le bảo vệ — đang làm
- [x] 14 trang rơ le: nút Sáng / Tối, hình và đồ thị theo nền tối, bố cục giữ nguyên (F195 – F197, C219)
- [x] Trang ngoài nhóm Mô phỏng vẫn sáng (C220)
- [x] Ký hiệu máy phát trên các trang rơ le vẽ như trang Thao tác nhất thứ (người dùng yêu cầu 02/01/2027)
- [ ] Người dùng thử 14 trang rơ le ở hai chế độ
