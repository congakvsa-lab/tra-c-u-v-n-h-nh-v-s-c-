---
status: approved
---
# Tra cứu xử lý sự cố tổ máy

## Mục tiêu
Nhân viên vận hành tra nhanh các bước xử lý sự cố trên điện thoại, kể cả ở khu vực tổ máy hoặc hầm không có sóng. Có thể tìm theo tín hiệu báo động, hoặc chọn theo tổ máy và hệ thống. Nội dung lấy từ quy trình gốc (QT-VH-09 lần 4). AI soạn bản nháp, người biên soạn đối chiếu với bản PDF gốc rồi duyệt; chỉ bản đã duyệt mới hiện cho anh em tra cứu. Ngoài ra có phần Đào tạo vận hành: mô phỏng sự cố theo kịch bản trên sơ đồ một sợi Nhà máy Đồng Nai 4 để luyện tập và sát hạch.

## Chức năng
- F1. Tìm theo tín hiệu báo động: gõ vài chữ, có dấu hay không dấu đều được (ví dụ "nhiệt độ ổ", "mat kich tu", "87G", "THRBRG PAD"). Ứng dụng tìm trong tên sự cố, tín hiệu báo động, mã bảo vệ, hiện tượng và từ khóa. Sự cố khớp ở tên hoặc tín hiệu xếp lên đầu.
- F2. Tìm theo thiết bị: chọn tổ máy (H1, H2 hoặc Chung toàn nhà máy), rồi chọn hệ thống, ra danh sách sự cố. Danh sách nhóm theo mức: Dừng máy, Về không tải, Báo động, Khẩn cấp.
- F3. Trang xử lý sự cố gồm các mục: Tín hiệu báo động và hiện tượng; Nguyên nhân có thể (đánh số như bản gốc); **Xử lý ngay** (các bước đánh số, chữ to); Xử lý tiếp theo (các bước còn lại, giữ đúng thứ tự và số bước như bản gốc; bước chỉ áp dụng cho một nguyên nhân thì có nhãn, ví dụ "Nguyên nhân 1"). Điều có bước làm chung nằm xen sau bước có điều kiện (như Điều 169, 197) thì không chia: chỉ có một mục **Xử lý** gồm mọi bước theo thứ tự gốc, bước có điều kiện vẫn có nhãn; Diễn biến tự động của nhóm (nếu quy trình có ghi); Lưu ý an toàn (chỉ hiện khi có); Báo cáo cho ai; Trích dẫn (mã quy trình, lần ban hành, điều, trang).
- F4. Nút "Xem bản gốc" mở file PDF ngay đúng trang của điều đó.
- F5. Phần Biên soạn vào bằng một mã PIN chung. Người biên soạn được thêm và sửa sự cố bằng tay, duyệt (ghi tên người duyệt và ngày), thu hồi về bản nháp, chuyển sang "Hết hiệu lực" hoặc cho dùng lại. Không có chức năng xóa sự cố.
- F6. Quản lý tài liệu gốc: tải file PDF quy trình lên, ghi mã hiệu, lần ban hành, ngày hiệu lực.
- F7. Sửa danh mục hệ thống: tên hệ thống, thuộc tổ máy hay thuộc nhóm Chung.
- F8. AI đọc file PDF và soạn nháp toàn bộ các sự cố (Chương VII, VIII). Mỗi sự cố được tách đủ các mục ở F3, kèm hệ thống, mức, từ khóa gợi ý và đoạn nguyên văn làm nguồn cho từng dòng. Soạn xong báo đã soạn những điều nào và bỏ sót những điều nào.
- F9. Màn hình soát và duyệt: bản nháp bên trái, trang PDF gốc bên phải. Các dòng bị kiểm tra tự động đánh dấu (R1–R3) được tô dấu cần chú ý.
- F10. Dùng trên điện thoại khi không có mạng. Khi vào wifi nội bộ, ứng dụng tự tải và lưu toàn bộ sự cố đã duyệt cùng file PDF gốc vào máy. Luôn hiện thời điểm dữ liệu trên máy được cập nhật lần cuối.
- F12. Lưu trữ báo cáo sự cố: ai cũng tải lên được, chọn một hoặc nhiều file cùng lúc, nhận file PDF và Word (.docx). Ứng dụng tự đọc các thông tin trong báo cáo (tên, số văn bản, ngày xảy ra sự cố, thiết bị, nhà máy) và lưu ngay; ai cũng sửa lại được các thông tin này. Báo cáo thiếu ngày xảy ra hoặc chưa chọn tổ máy có nhãn "Thiếu thông tin".
- F13. Tra cứu báo cáo sự cố: lọc theo năm, tháng (theo ngày xảy ra sự cố), theo nhà máy và tổ máy; gõ tìm chữ bất kỳ, có dấu hay không dấu đều được, tìm trong tên, thiết bị và toàn bộ nội dung báo cáo. Cập nhật 19/12/2026 (theo yêu cầu người dùng): mỗi báo cáo có thêm "Phân hệ" (Tổ máy, Hệ thống chung, Trạm phân phối, Đập tràn; chọn được nhiều), ứng dụng tự đoán theo tên, thiết bị, tổ máy đã chọn rồi đến đầu nội dung, người dùng sửa được; vẫn giữ tổ máy (ĐN3 – H1 … ĐN4 – H2). Bộ lọc gồm một ô "Năm" (chỉ lọc theo năm, không lọc tháng — theo yêu cầu người dùng) và một ô "Phân hệ" (bên dưới Tổ máy có từng tổ máy). "Thiếu thông tin" là báo cáo chưa có ngày xảy ra hoặc chưa có phân hệ, là nút lọc bật/tắt. Danh sách mới nhất lên đầu, chưa có ngày xuống cuối.
- F14. Đọc báo cáo ngay trên web: PDF hiện đúng như bản in; Word hiện phần chữ và bảng (ảnh trong file Word không hiện). Có nút "Tải bản gốc" tải về đúng file đã đưa lên. Cập nhật 19/12/2026: khung xem PDF có nút thu nhỏ (−), phóng to (+) từ 50% đến 300% (100% là vừa bề ngang khung), và nút "Vừa khung"; mức đã chọn được nhớ trên máy đó. Áp dụng cho mọi chỗ xem PDF (báo cáo sự cố, bản gốc quy trình).
- F15. Xóa báo cáo: ai cũng xóa được, có hỏi lại trước khi xóa; xóa là mất hẳn cả file. Cập nhật 19/12/2026 (theo yêu cầu người dùng): chỉ người đã nhập mã PIN biên soạn mới xóa được; nút Xóa nằm trong menu "⋯" cạnh nút Tải bản gốc, người chưa nhập PIN không thấy; luôn hỏi lại kèm tên báo cáo.
- F16. Tra cứu điều kiện liên động thiết bị, gồm hai bảng: Trạm 220kV và Tự dùng (Đồng Nai 3, Đồng Nai 4): gõ tên thiết bị (ví dụ "271", "271-14", "901-05"), gõ một phần cũng được. Mỗi thiết bị hiện từng thao tác (Đóng – từ xa, Đóng – tại chỗ, Mở, Đóng/ mở) và điều kiện liên động cần có. Tên thiết bị trong điều kiện bấm vào được để chuyển sang thiết bị đó (nếu thiết bị đó có dòng riêng trong bảng).
- F17. Sửa bảng liên động trong Biên soạn (cần PIN): thêm, sửa, xóa từng dòng (thiết bị, thao tác, điều kiện, ghi chú); xóa có hỏi lại. Tra cứu thấy thay đổi ngay.
- F18. Mô phỏng sự cố (Đào tạo vận hành) cho Nhà máy Đồng Nai 4: một màn hình cố định gồm sơ đồ một sợi, mặt tủ rơ-le REC670, RED670, REL670, REG670, bảng thông số do kịch bản khai (ví dụ P của H1, H2), danh sách cảnh báo theo giờ, còi báo động và đồng hồ. Chọn kịch bản theo nhóm (1 – Tổ máy và hệ thống phụ trợ; 2 – Máy biến áp và Trạm 220kV; 3 – Tự dùng và mất điện toàn nhà máy) hoặc bấm "Ngẫu nhiên". Đây là mô phỏng theo kịch bản soạn sẵn: diễn biến do kịch bản ghi, ứng dụng không tự tính dòng, áp, công suất.
- F19. Khi bắt đầu, ứng dụng đặt trạng thái ban đầu của kịch bản (máy cắt, dao đóng hay mở; P, Q; ghi chú vận hành như "TD91 cấp TC I"), bốc ngẫu nhiên một trường hợp nguyên nhân của kịch bản, rồi phát lần lượt diễn biến theo thời gian: bật cờ rơ-le, thêm cảnh báo, kêu còi, tự đổi trạng thái thiết bị (ví dụ 50BF cắt 271, 273, 274, 901, QFB1, FCB H1), đổi thông số.
- F20. Người tập xử lý bằng ba cách, mọi thao tác ghi vào nhật ký kèm giờ: (1) bấm nút hành động trong danh sách (gồm các bước đúng của kịch bản và vài bước bẫy, xếp lẫn thứ tự); (2) bấm thiết bị trên sơ đồ để đóng hoặc mở; (3) chọn nguyên nhân phán đoán (đổi được đến lúc kết thúc). Một số hành động có kết quả trả về do kịch bản ghi (ví dụ "Cử ĐHV LCU lên trạm kiểm tra MC 271" thì hiện "Khí SF6 xì mạnh qua khớp nối, đồng hồ áp lực giảm mạnh"). Thao tác thiết bị được kiểm tra theo bảng liên động (F16): sai điều kiện thì vẫn cho làm nhưng báo đỏ "Vi phạm liên động" và tính lỗi, trừ thiết bị kịch bản ghi là được bỏ qua liên động.
- F21. Chấm điểm khi bấm "Kết thúc" (thang 100, các con số sửa được trong Biên soạn): Trình tự bước 50, Thao tác sơ đồ 30, Thời gian 20. Đạt từ 80 điểm. Màn hình kết quả: điểm từng phần, thời gian phản hồi (từ lúc còi kêu đến thao tác đầu tiên), tổng thời gian, nguyên nhân chọn so với đáp án, bảng đối chiếu "Thao tác của bạn" và "Quy trình chuẩn" kèm nguồn (ví dụ "Biên bản 82/DN4_CA5, mục 4.1, Bước 5"), nhật ký thao tác; có nút In. Đợt này chưa lưu kết quả.
- F22. Kho kịch bản nạp sẵn từ biên bản diễn tập 82/DN4_CA5 (Sự cố trip máy cắt 271 không thành công – 50BF), gồm các trường hợp 1 (hỏng đồng thời 2 cuộn Trip), 2 (tiếp điểm phụ hoặc MC kẹt cơ khí), 3.1 (SF6 xì mạnh qua khớp nối, gioăng).
- F23. Soạn kịch bản trong Biên soạn (cần PIN): biểu mẫu điền từng ô (tên, nhóm, nguồn, trạng thái ban đầu chọn trên sơ đồ, diễn biến theo thời gian, các trường hợp nguyên nhân, các bước đúng, bước bẫy, dãy thao tác thiết bị đúng và thiết bị bỏ qua liên động, thời gian chuẩn); xem thử kịch bản; nhân bản một kịch bản có sẵn; ẩn hoặc xóa kịch bản. Nút "Xuất file" tải một hoặc nhiều kịch bản thành file .json; nút "Nhập file" nạp file .json từ máy khác.
- F24. Sát hạch ngẫu nhiên: chọn người thi trong danh sách nhân viên (sửa trong Biên soạn), bốc ngẫu nhiên một kịch bản trong nhóm đã chọn hoặc trong cả kho, không hiện tên kịch bản và không có gợi ý. Lưu kết quả mỗi lượt (người, ngày giờ, kịch bản, điểm từng phần, thời gian, bước sai). Trang tổng hợp (cần PIN) lọc theo người, khoảng ngày, nhóm; xuất Excel theo bộ lọc đang xem.
- F25. Tạo kịch bản từ biên bản diễn tập PDF (cần PIN): trong thẻ Kịch bản bấm **Nhập file** và chọn file PDF có chữ (nút này nhận cả file .json như F23 và file PDF biên bản). AI đọc biên bản và điền sẵn vào biểu mẫu Soạn kịch bản (F23): tên, nhóm, nguồn (số và ngày biên bản), tình huống ban đầu, trạng thái thiết bị và máy phát, thông số, diễn biến theo giây, nút hành động, các trường hợp nguyên nhân với tín hiệu riêng, bước xử lý theo thứ tự (ghi mục biên bản, ví dụ "mục 4.1"), thiết bị được bỏ qua liên động. AI đề xuất 2–3 bước bẫy. Ô nào AI không chắc (giây diễn biến, bước bẫy, thiết bị suy ra từ lời văn) thì tô vàng kèm ghi chú. Người soạn sửa, bấm Xem thử, rồi bấm Lưu; chưa bấm Lưu thì không có gì vào kho.
- F26. Tra cứu chung (theo yêu cầu người dùng, 15/12/2026): mục menu "Tra cứu sự cố" đổi tên thành "Tra cứu". Gõ vào ô tìm của trang này thì ngoài sự cố còn hiện kết quả trong báo cáo sự cố (tìm cả nội dung), liên động thiết bị (theo tên thiết bị, cả hai bảng) và kịch bản đào tạo (theo tên, nguồn), mỗi loại một nhóm có số lượng. Bấm một kết quả thì mở đúng trang và đúng mục: báo cáo đó, bảng liên động đã điền sẵn thiết bị, Mô phỏng với kịch bản đó. Bổ sung 18/12/2026 (theo yêu cầu người dùng): ô tìm tìm cả tín hiệu tổ máy ở mọi bảng (mã như X065, tên, chú thích, vị trí như TB-C9), nhóm "Tín hiệu" hiện ngay sau sự cố; kết quả sự cố ghi kèm bước xử lý đầu tiên; bấm một tín hiệu thì chi tiết (tên, trạng thái, mã, chú thích, vị trí, nút mở bảng) hiện ở khung phải, danh sách bên trái giữ nguyên; trên điện thoại thì mở thẳng bảng tín hiệu và tìm sẵn. Khi chưa chọn gì, khung phải là trang đầu: ba thẻ Khẩn cấp, Dừng máy, Về không tải có số sự cố (bấm thì liệt kê sự cố mức đó ở mọi phân hệ), "Xem gần đây" (8 sự cố mở gần nhất, nhớ trên máy đang dùng, kèm lúc mở) và "Mới duyệt" (8 sự cố duyệt gần nhất, kèm ngày). Khi đang xem sự cố hoặc tín hiệu có nút "Trang đầu" để quay lại. Bấm "Tra cứu" trên menu (theo yêu cầu người dùng): xóa ô tìm, bỏ sự cố đang xem, đặt con trỏ vào ô tìm; trang xếp một cột từ trên xuống: tiêu đề "Tra cứu nhanh", ô tìm kéo hết bề ngang, ba thẻ mức, một hàng 4 ô phân hệ nhỏ (Tổ máy, Hệ thống chung, Trạm phân phối, Đập tràn, kèm số sự cố; bấm thì vào phân hệ đó), rồi "Xem gần đây" và "Mới duyệt" (mỗi bên 5 sự cố) cạnh nhau; gõ vào ô tìm hoặc chọn một sự cố thì chuyển sang hai cột (kết quả bên trái, chi tiết bên phải), con trỏ vẫn ở ô tìm; nhóm PHÂN HỆ THIẾT BỊ trên menu thu gọn; chỉ mục "Tra cứu" sáng nền. Trang tổng quan: thẻ mức đỏ (Khẩn cấp), cam (Dừng máy), vàng (Về không tải), ghi "N sự cố", có mũi tên và nổi lên khi rê chuột; ô phân hệ cũng vậy, kèm ghi chú khi tổng các ô lớn hơn số sự cố (do một sự cố thuộc hai phân hệ); hai danh sách có chấm màu theo mức và "Xem tất cả →"; Mới duyệt ghi ngày chung ở tiêu đề, mỗi dòng ghi giờ duyệt. Trang một phân hệ (19/12/2026): nút lọc mức có chấm màu và số sự cố đếm trong phân hệ; ô tìm ghi "Tìm trong <phân hệ>…" và chỉ tìm sự cố của phân hệ đó (có nút "Tìm cả nhà máy →"); khung phải khi chưa chọn sự cố có câu hướng dẫn và 5 sự cố hay mở nhất của phân hệ (đếm chung mọi người dùng trên máy chủ; chưa có lượt xem thì hiện các sự cố Khẩn cấp của phân hệ); tiêu đề "<phân hệ> · N sự cố" đứng trên ô tìm, không có thẻ mức và Mới duyệt. Trang sự cố có "Tín hiệu liên quan trong bảng tín hiệu" (tên tín hiệu hoặc mã được nhắc trong sự cố), bấm thì mở bảng tín hiệu. Trang phân hệ (19/12/2026): 5 nút lọc nằm trên một hàng, chấm "Báo động" màu xanh dương nhạt; "Hay xem nhất" chỉ ghi số lượt xem khi từ 5 lượt trở lên, chưa đủ 5 sự cố thì thêm sự cố Khẩn cấp của phân hệ cho đủ 5.
- F27. Hỏi đáp (chatbox): nút tròn ở góc dưới bên phải, có ở mọi trang; bấm thì khung chat trượt ra bên phải, đóng lại vẫn giữ cuộc trò chuyện cho đến khi tải lại trang hoặc bấm "Cuộc mới". Ai mở ứng dụng cũng hỏi được, không cần PIN. Người dùng gõ câu hỏi bằng lời thường; AI chỉ trả lời từ dữ liệu của ứng dụng: sự cố đã duyệt, báo cáo sự cố (phần chữ), bảng liên động thiết bị, kịch bản diễn tập (không dùng hiểu biết chung). Mỗi ý trong câu trả lời có số nguồn [1], [2]…; dưới câu trả lời là danh sách nguồn (ví dụ "Điều 11 – QT-VH-11", "Báo cáo 22/09/2025 – 232M", "Liên động 271-1 – Trạm 220kV", "Kịch bản: Trip MC 271 không thành công"); bấm nguồn thì mở đúng mục đó ở trang phía sau. Không tìm thấy thì trả lời "Không có trong tài liệu của ứng dụng" và gợi ý vài từ khóa để tìm ở ô Tra cứu. Có câu gợi ý mẫu khi khung còn trống. Không lưu câu hỏi, câu trả lời trên máy chủ. Toàn ứng dụng tối đa 200 câu hỏi mỗi ngày (người có PIN sửa được trong Biên soạn); hết lượt thì báo, các phần khác vẫn dùng bình thường. Dòng nhắc cố định dưới khung: "AI có thể diễn đạt sai. Khi xử lý thật, đối chiếu nguồn."
- F28. Tín hiệu tổ máy (theo yêu cầu người dùng, 18/12/2026): menu TÀI LIỆU → Tín hiệu tổ máy, mở ra Nhà máy Đồng Nai 3 và Nhà máy Đồng Nai 4, mỗi nhà máy có 4 mục: Ready tổ máy, TRIP tổ máy, HT Phụ dịch, MBT và trạm (mục thứ 4 thêm, tên các mục đổi theo yêu cầu người dùng). Mỗi mục là một bảng chép từ tài liệu (TT, Tín hiệu đáp ứng, Trạng thái, Chú thích, Vị trí làm, Mã nếu tài liệu có), có ô tìm theo chữ bất kỳ. Mục chưa có tài liệu ghi "Chưa có dữ liệu". Người có PIN sửa trong Biên soạn, thẻ "Tín hiệu" (theo yêu cầu người dùng): chọn nhà máy và loại; thêm, sửa, xóa từng dòng (xóa có hỏi lại); sửa tên tài liệu nguồn; nạp cả bảng từ file PDF có chữ: trước khi thay, hiện xem trước so với bảng đang có theo số TT (số dòng thêm, đổi nội dung, sẽ mất, giữ nguyên, kèm danh sách); bấm Nạp mới thay toàn bộ bảng đang chọn. Nút Xóa màu xám, chuyển đỏ khi rê chuột; hỏi lại kèm mã và tên tín hiệu; sau khi xóa có nút Hoàn tác trong 8 giây. Ở trang Biên soạn ẩn nút Hỏi đáp. Chữ "teminal" trong tài liệu gốc được sửa thành "terminal". Khi đọc PDF: trang sau không có hàng tiêu đề thì khớp cột theo vị trí ngang; trạng thái "NOT" ghi thành "Not"; vị trí kiểu "TỦ LCU 1(2)-1 : terminal TB6 : tách chân 67" ghi thành "TỦ LCU1(2)-1 terminal TB-6" và "tách chân 67" (xuống dòng); dòng trống (ô gộp với dòng trên) bỏ qua. Số TT trùng trong cùng bảng (hoặc cùng nhóm, nếu bảng chia nhóm) thì báo lỗi. Bảng có thể chia nhóm (theo yêu cầu người dùng, cho Tín hiệu HT phụ dịch ĐN3 chép từ 7 tài liệu: Kích từ, Nước kỹ thuật, Bơm tiêu thấm, tháo cạn, Dầu van chính, Điều tốc, Máy nén khí, Tự dùng – 271 tín hiệu): trang tra cứu có hàng tên nhóm và nút lọc theo nhóm; Điều tốc là một nhóm, không chia phần con, đánh số 1–27 liên tục (người dùng xác nhận); Dầu van chính đánh số 1–37 theo thứ tự (tài liệu gốc không có số); tủ ghi "LCU13-1" trong tài liệu gốc sửa thành LCU3-1; cột Trạng thái của Tự dùng giữ tên thiết bị như bản gốc (người dùng xác nhận). Khi nạp PDF vào một nhóm, phần con trong file ghi thành "<nhóm> – <phần>". Dòng không có số TT ghi "—". Trong Biên soạn: mỗi dòng có ô Nhóm và ô TT để trống được; nạp PDF hỏi trước nạp vào nhóm nào: chọn nhóm thì chỉ thay nhóm đó, giữ chỗ của nhóm trong bảng; để trống thì thay cả bảng. MBT và trạm ĐN3 (18/12/2026): 227 tín hiệu từ hai file MBT và Trạm, chia 12 nhóm (MBT; MC 273, 272, 271, 274 gồm cả bảo vệ APR5/APR6 của máy cắt; APR1–APR4; APR7 gồm RSS1, RSS2; APR8; LCU5); APR7, APR8, LCU5 chép hai lần trong file gốc được gộp còn một; nhãn CB chép nhầm trong mục được sửa theo mục; cột "Vị trí khác" đọc là cột Mã. Người dùng xác nhận: MC 273 dòng MCB-DC TRIP 2 OFF chú thích là "Nguồn DC cuộn TRIP 2 mở"; mã S009 giữ nguyên; màu vàng trong file gốc không có ý nghĩa.
- F11. Mã QR: in mã cho từng cặp tổ máy và hệ thống (ví dụ "H1 – Điều tốc"), và cho từng hệ thống của nhóm Chung. Quét bằng camera điện thoại thì mở ra danh sách sự cố của thiết bị đó.

## Dữ liệu
| Loại thông tin | Các mục cần lưu | Bắt buộc | Ghi chú |
|---|---|---|---|
| Tài liệu gốc | Tên, mã hiệu, lần ban hành, ngày hiệu lực, file PDF | Có | Ví dụ: QT-VH-09, lần 04, hiệu lực 29/08/2025, 172 trang |
| Tổ máy | Tên | Có | H1, H2. Ngoài ra có nhóm "Chung toàn nhà máy" |
| Hệ thống | Tên, thuộc tổ máy hay thuộc nhóm Chung, thứ tự hiện | Có | Danh mục ban đầu: xem bảng dưới. Sửa được (F7) |
| Sự cố | Điều (số), tên sự cố | Có | Ví dụ: Điều 112, "Nhiệt độ ổ đỡ máy phát tăng cao cấp 2 (1WDX → 4WDX)" |
| | Nhóm theo quy trình | Có | Ví dụ: "III. Nhóm sự cố nặng phần cơ tổ máy" |
| | Mức | Có | Dừng máy / Về không tải (NOLOAD, NOVOLT) / Báo động / Khẩn cấp |
| | Hệ thống | Có | Một hoặc nhiều hệ thống |
| | Tín hiệu báo động | Không | Mỗi tín hiệu một dòng, giữ nguyên chữ trên màn hình. Ví dụ "U1(2) THRBRG PAD 1 TEMP HIGH", mã bảo vệ "87G" |
| | Hiện tượng | Không | Danh sách đánh số như bản gốc |
| | Nguyên nhân | Không | Danh sách đánh số như bản gốc |
| | Xử lý ngay | Có | Các bước đứng trước bước "Nếu do nguyên nhân…" hoặc "Trường hợp…" đầu tiên. Với điều không chia thì đây là toàn bộ các bước, hiện với tên "Xử lý" |
| | Không chia bước | Tự tính | Có khi sau bước có điều kiện đầu tiên còn bước không có điều kiện. Người biên soạn sửa được |
| | Xử lý tiếp theo | Không | Các bước còn lại theo đúng thứ tự gốc. Mỗi bước gồm số bước gốc, lời bước và điều kiện nếu có (ví dụ "Nguyên nhân 4, 5, 6", "Nghẹt van") |
| | Diễn biến tự động của nhóm | Không | Đoạn mô tả chung ở đầu nhóm, ví dụ trình tự dừng nhanh của nhóm sự cố nặng phần cơ |
| | Lưu ý an toàn | Không | Chỉ ghi khi quy trình có. Người biên soạn bổ sung thì ghi rõ "Bổ sung, không có trong quy trình gốc" |
| | Báo cáo cho | Không | Danh sách theo thứ tự xuất hiện trong bản gốc, ví dụ: Điều độ viên Quốc gia (A0); Lãnh đạo PXVH; Lãnh đạo PXSC; Lãnh đạo P.KTAT; Lãnh đạo Công ty; Lãnh đạo Genco1 |
| | Từ khóa tìm kiếm | Không | Ví dụ "mất kích từ, loss of excitation" cho Điều 133 |
| | Trích dẫn | Có | Tài liệu gốc, trang bắt đầu và trang kết thúc |
| | Nguồn từng dòng | Có khi AI soạn | Đoạn nguyên văn trong PDF ứng với dòng đó (dùng cho R1) |
| | Trạng thái | Có | Nháp / Đã duyệt / Hết hiệu lực |
| | Người duyệt, ngày duyệt | Khi duyệt | Người duyệt gõ tên khi bấm Duyệt |
| Báo cáo sự cố | Tên báo cáo | Có | Lấy từ dòng "V/v …", không có thì lấy tiêu đề lớn, không có nữa thì lấy tên file. Ví dụ: "Báo cáo sự cố đo đếm điện năng điểm đo 232M – NMTĐ Đồng Nai 4" |
| | Số văn bản, ngày báo cáo | Không | Ví dụ: 1237/KT, ngày 07/10/2025 |
| | Ngày xảy ra sự cố | Không đọc được thì lấy ngày báo cáo | Ngày đầu tiên ở dòng "Thời điểm xuất hiện sự cố" (hoặc dòng sau "Thời gian, địa điểm"); không có thì lấy ngày báo cáo. Ví dụ: "Từ 15h30 ngày 22/9/2025 đến 01h30 ngày 29/9/2025" → 22/09/2025. Dùng để lọc năm, tháng |
| | Thiết bị | Không | Dòng "Phần tử bị sự cố". Ví dụ: "Công tơ 232M – NMTĐ Đồng Nai 4" |
| | Nhà máy và tổ máy | Thiếu thông tin nếu không có | Chọn một hoặc nhiều: ĐN3 – H1, ĐN3 – H2, ĐN4 – H1, ĐN4 – H2, Trạm 220kV, Khác |
| | File gốc | Có | PDF hoặc Word (.docx), tối đa 30 MB. Giữ nguyên file để tải về |
| | Nội dung chữ | Tự lấy | Chữ đọc ra từ file, dùng để tìm và để hiện file Word trên web |
| | Người tải lên, ngày tải lên | Ngày: tự ghi | Người tải lên gõ tên nếu muốn |
| Tín hiệu tổ máy | Nhà máy, loại | Có | ĐN3 hoặc ĐN4; ready, TRIP hoặc HT phụ dịch |
| | TT, Tín hiệu đáp ứng, Trạng thái, Chú thích, Vị trí làm, Mã | Chép từ tài liệu | Giữ nguyên số TT và cách ghi như bản gốc; ô trống thì để trống |
| Cài đặt | Mã PIN biên soạn | Có | Đổi được trong phần Biên soạn |
| Liên động thiết bị | Bảng | Có | Trạm 220kV hoặc Tự dùng. Một thiết bị có thể có ở cả hai bảng (ví dụ 941-3) |
| | Thiết bị | Có | Ví dụ "271", "271-14", "901-05" |
| | Thao tác | Có | Đóng – từ xa / Đóng – tại chỗ / Đóng – từ xa/ tại chỗ / Mở / Đóng/ mở |
| | Điều kiện liên động | Không có thì ghi "Không" | Mỗi điều kiện một dòng, dạng "danh sách thiết bị: trạng thái" (ví dụ "271-1, 271-4: đóng") hoặc lời (ví dụ "Máy phát H1 không điện"). "QFB7 hoặc QFB8: đóng" là một trong hai; dòng "hoặc" giữa hai điều kiện là chỉ cần một trong hai nhóm (ví dụ QFB5); "[Đồng Nai 3] …" là điều kiện riêng của nhà máy đó (ví dụ QFB4). Bỏ chữ "MC", "DNĐ" đứng trước mã |
| | Loại thiết bị | Tự tính, sửa được | Máy cắt (tên không có gạch nối, ví dụ 271), Dao cách ly (sau gạch nối 1 chữ số, ví dụ 271-1), Dao tiếp địa (sau gạch nối 2 chữ số, ví dụ 271-14, 901-05, 273-76) |
| | Ghi chú, thứ tự | Không | Thứ tự như bảng gốc |
| Kịch bản mô phỏng | Tên, nhóm (1, 2, 3), nhà máy, nguồn | Có | Ví dụ "Trip MC 271 không thành công (50BF)", nhóm 2, ĐN4, "Biên bản 82/DN4_CA5 ngày 28/08/2026" |
| | Trạng thái ban đầu | Có | Trạng thái từng thiết bị trên sơ đồ; P, Q của H1, H2; các dòng ghi chú vận hành |
| | Diễn biến chung | Có | Danh sách mốc thời gian (giây), mỗi mốc gồm: cờ rơ-le bật (tủ, tên cờ), cảnh báo, còi, thiết bị tự đổi trạng thái, thông số thay đổi |
| | Trường hợp nguyên nhân | Có, ít nhất 1 | Mỗi trường hợp: tên, nhóm tín hiệu (các trường hợp cùng nhóm có tín hiệu giống nhau, chọn trường hợp nào trong nhóm cũng tính đúng), diễn biến thêm (nếu có), các bước đúng theo thứ tự, kết quả trả về của từng hành động (nếu có), dãy thao tác thiết bị đúng, thiết bị được bỏ qua liên động |
| | Bước bẫy | Không | Các hành động sai trộn vào danh sách |
| | Thời gian chuẩn | Có | Số phút; mặc định 10 |
| | Trạng thái | Có | Đang dùng / Ẩn |
| Cài đặt chấm điểm | Trình tự, Thao tác, Thời gian, mức đạt, trừ khi sai thiết bị hoặc vi phạm liên động, trừ khi bấm bước bẫy, trừ khi chọn sai nguyên nhân | Có | Mặc định 50, 30, 20, 80, 10, 5, 10 |
| Nhân viên (GĐ7) | Họ tên, chức danh, đang làm hay đã nghỉ | Có | Người đã nghỉ thì ẩn, giữ kết quả cũ |
| Kết quả sát hạch (GĐ7) | Người, ngày giờ, kịch bản, trường hợp, điểm từng phần, tổng, đạt hay không, thời gian phản hồi, tổng thời gian, nhật ký thao tác | Có | |

Danh mục hệ thống ban đầu, theo các chương của quy trình:
- Theo từng tổ máy: Tuabin và van chính; Ổ trục; Máy phát; Kích từ; Điều tốc và dầu điều tốc; Máy biến áp chính; Máy cắt đầu cực; Bảo vệ và điều khiển; Nước kỹ thuật (làm mát).
- Chung toàn nhà máy: Tự dùng (MBA tự dùng, nguồn); Khí nén cao áp và hạ áp; Tiêu thấm và tháo cạn; Tình huống khẩn cấp toàn nhà máy (Chương VIII).

- Hỏi đáp (GĐ9): cài đặt "Số câu hỏi tối đa mỗi ngày" (mặc định 200) và bộ đếm số câu đã hỏi trong ngày (theo ngày giờ máy chủ, về 0 lúc 0 giờ). Không lưu nội dung câu hỏi, câu trả lời.

## Màn hình
- M1. **Tra cứu** (trang đầu, thiết kế cho điện thoại): ô tìm lớn ở trên. Bên dưới chọn tổ máy H1 / H2 / Chung, chọn xong hiện lưới các hệ thống kèm số sự cố của mỗi hệ thống, bấm vào hệ thống thì ra danh sách sự cố nhóm theo mức. Mỗi dòng gồm điều, tên, nhãn mức. Trên cùng có dòng "Dữ liệu cập nhật lúc …" và nhãn "Không có mạng" khi mất kết nối.
- M2. **Sự cố** (mở từ M1 hoặc từ mã QR): tên, nhãn mức, nút "Xem bản gốc", rồi các mục theo F3. Mục "Xử lý ngay" luôn mở sẵn và chữ to; các mục khác thu gọn được.
- M3. **Biên soạn** (nhập PIN): ba thẻ. Thẻ "Sự cố": danh sách mọi sự cố, lọc theo trạng thái và hệ thống, có số dòng cần chú ý; nút chính "AI soạn từ PDF" và nút "Thêm sự cố". Thẻ "Tài liệu gốc": danh sách file PDF và nút tải lên. Thẻ "Mã QR và cài đặt": sửa danh mục hệ thống, xem và in mã QR, đổi mã PIN, sửa số ngày nhắc cập nhật (R6).
- M5. **Báo cáo sự cố** (menu TÀI LIỆU → Báo cáo sự cố): ô tìm ở trên; hàng lọc Năm, Tháng, Tổ máy và nút "Thiếu thông tin" (ẩn khi không có báo cáo nào thiếu); nút chính "Tải báo cáo lên". Danh sách mỗi dòng gồm tên, số văn bản, ngày xảy ra, thiết bị, tổ máy, loại file (PDF/Word), nhãn "Thiếu thông tin" nếu có. Bấm vào một báo cáo thì bên phải (trên điện thoại: trang riêng) hiện thông tin (sửa được), nút "Tải bản gốc", nút "Xóa", và nội dung báo cáo để đọc. Cập nhật 19/12/2026: thứ tự từ trên xuống là tiêu đề "Báo cáo sự cố · số lượng" kèm nút Tải báo cáo lên, ô tìm, hai ô lọc Năm và Phân hệ, nút lọc Thiếu thông tin; mỗi dòng có biểu tượng loại file (PDF đỏ, Word xanh) bên trái và ngày xảy ra ở góc phải. Cập nhật 19/12/2026 (lần 2): bỏ nhãn "Thiếu thông tin" ở từng dòng; thay bằng một dòng báo phía trên danh sách "N báo cáo chưa có ngày hoặc phân hệ · Bổ sung ngay →", bấm thì chỉ hiện các báo cáo đó, mỗi dòng ghi rõ thiếu gì ("Thiếu ngày", "Thiếu phân hệ"). Khung phải khi chưa chọn báo cáo: khung hướng dẫn ("Nội dung báo cáo hiện ở đây: đọc ngay trên web, tải bản gốc") và danh sách 6 báo cáo mới tải lên.
- M6. **Liên động thiết bị** (menu TÀI LIỆU → Liên động thiết bị): thứ tự từ trên xuống: tiêu đề, dòng nguồn tài liệu của bảng đang xem (chữ nhỏ màu xám), hai nút chọn bảng "Trạm 220kV (46)" và "Tự dùng (14)", ô tìm tên thiết bị (dính ở trên khi cuộn). Khi gõ tìm thì tìm trong cả hai bảng, kết quả chia theo bảng có tiêu đề "Bảng Trạm 220kV", "Bảng Tự dùng"; nút của bảng có thiết bị khớp sáng nền (ví dụ gõ "QFB5" thì nút "Tự dùng" sáng, gõ "941-3" thì cả hai nút sáng). Thiết bị chia 3 nhóm thu gọn hoặc mở ra được: Máy cắt, Dao cách ly, Dao tiếp địa. Mỗi nhóm là một bảng gọn, mỗi thiết bị một hàng, chỉ ghi tên (ví dụ 271, 901-3); chữ loại ("Máy cắt", "DCL", "DTĐ") chỉ hiện trước tên khi kết quả tìm có lẫn nhiều loại. Nhóm Máy cắt có cột theo thao tác của bảng (Trạm 220kV: Đóng – từ xa / Đóng – tại chỗ; Tự dùng: Đóng – từ xa/ tại chỗ), dưới bảng ghi "Mở máy cắt: không có điều kiện liên động" (khi không máy cắt nào có điều kiện mở; có thì hiện lại cột Mở); hai nhóm còn lại một cột "Điều kiện để đóng/ mở". Mã thiết bị trong điều kiện là nút bo tròn nền xám nhạt (mọi mã cùng một kiểu), bấm thì tìm thiết bị đó (mã không có dòng riêng trong bảng nào, như 901, 902, thì không bấm được); trạng thái là nhãn màu: đóng màu đỏ, mở màu xanh lá. Ghi chú của thiết bị (ví dụ "483: Đồng Nai 3") hiện nhỏ dưới tên. Một thiết bị có nhiều điều kiện thì nối trên cùng một dòng, ngăn bằng chữ "và" (hoặc "hoặc" khi chỉ cần một trong hai nhóm); điều kiện riêng từng nhà máy mỗi cái một dòng có ghi tên nhà máy (ví dụ "901 phải mở và 901-05, 901-38, 231-38 phải mở"). Không có điều kiện thì ghi "—" màu xám. Khi gõ tìm, chỉ hiện hàng khớp, thiết bị trùng tên đúng được tô nền. Trong M3 có thêm thẻ "Liên động" để sửa bảng. Cập nhật 19/12/2026 (theo yêu cầu người dùng): ba nhóm Máy cắt, Dao cách ly, Dao tiếp địa xếp chồng, mỗi nhóm rộng hết khung, cùng một kiểu cột: Thiết bị · Thao tác · Cần ĐÓNG (mã màu đỏ) · Cần MỞ (mã màu xanh lá) · Điều kiện khác (chỉ khi có, ví dụ "Máy phát H1 không điện"). Nhóm không có điều kiện "cần đóng" nào (dao cách ly, dao tiếp địa) thì không có cột Cần ĐÓNG. Độ rộng cột cố định: Thiết bị 120px, Thao tác 180px, Cần ĐÓNG và Cần MỞ mỗi cột 360px (Điều kiện khác 300px); bảng không có độ rộng tối thiểu: màn hình hẹp thì hai cột điều kiện co lại, mã thiết bị xuống dòng trong đúng cột, không có thanh cuộn ngang. Đầu trang hai hàng: tên trang và nguồn ở trên; nút chọn bảng và ô tìm ở dưới, phần thừa để trống bên phải; mỗi dòng thấp gọn để thấy được nhiều thiết bị. Điều kiện có nhiều cách ("hoặc") hoặc riêng từng nhà máy thì mỗi cách / mỗi nhà máy một dòng, ghi "Cách 1", "hoặc Cách 2", "Đồng Nai 3", "Đồng Nai 4" ở cột Thao tác.
- M7. **Mô phỏng sự cố** (menu ĐÀO TẠO → Mô phỏng sự cố): thanh trên cùng gồm ô chọn kịch bản (nhóm theo 3 nhóm), nút "Ngẫu nhiên", nút Bắt đầu / Kết thúc, đồng hồ, nút còi. Giữa là sơ đồ một sợi ĐN4 vẽ gọn: 4 thanh cái 220kV C21–C24 nối vòng qua 4 máy cắt (271 giữa C21 và C24, 273 giữa C21 và C23, 272 giữa C22 và C23, 274 giữa C22 và C24), các dao cách ly và dao tiếp địa theo bảng liên động, T1 qua 231-3 vào C21, T2 qua 232-3 vào C22, đường dây 273 (Đắk Nông I) qua 273-7 vào C23, đường dây 274 (Đắk Nông II) qua 274-7 vào C24, máy cắt đầu cực 901, 902, H1, H2 (có FCB), TD91, TD92 qua 941-3, 942-3, thanh cái tự dùng TC I, TC II, TC III với QFB1–QFB10, MC 485 và Diesel. Thiết bị đóng màu đỏ, mở màu xanh; vừa đổi trạng thái thì nhấp nháy. Máy phát (hình tròn) tô màu theo trạng thái do kịch bản ghi: đỏ là đang phát, xanh là không chạy, vàng là dừng sự cố; kịch bản không ghi thì có công suất là đang phát, không có là không chạy. Bên phải: Cảnh báo (mới nhất ở trên), Mặt tủ rơ-le (4 tủ, cờ sáng đỏ), Thông số. Phía dưới: Nguyên nhân phán đoán, nút Hành động, Nhật ký. Bấm Kết thúc thì hiện màn hình kết quả (F21).
- M8. **Kịch bản mô phỏng** (Biên soạn, thẻ "Kịch bản"; từ GĐ8 nút Nhập file nhận thêm file PDF biên bản theo F25): danh sách kịch bản theo nhóm, nút Thêm, Nhân bản, Xuất file, Nhập file; biểu mẫu soạn theo F23; mục cài đặt chấm điểm.
- M9. **Sát hạch** (menu ĐÀO TẠO → Sát hạch) và **Tổng hợp sát hạch** (cần PIN): theo F24.
- M10. **Hỏi đáp** (GĐ9; nút tròn góc dưới phải ở mọi trang): khung chat trượt ra bên phải (trên điện thoại chiếm cả màn hình). Trên cùng: tiêu đề "Hỏi đáp", số câu còn lại hôm nay, nút "Cuộc mới", nút đóng. Giữa: các tin nhắn; câu trả lời có danh sách nguồn bấm được. Dưới: ô gõ câu hỏi, nút Gửi, dòng nhắc đối chiếu nguồn. Khi trống hiện 3–4 câu gợi ý bấm được.
- M11. **Tín hiệu tổ máy** (menu TÀI LIỆU → Tín hiệu tổ máy → nhà máy → loại tín hiệu): tiêu đề (ví dụ "Tín hiệu ready – Nhà máy Đồng Nai 3"), dòng nguồn tài liệu, ô tìm; bảng 5 cột (thêm cột Mã khi tài liệu có); thanh tiêu đề, ô tìm và hàng tiêu đề cột dính ở trên khi cuộn; chữ thân bảng nhỏ, dòng gọn để thấy nhiều tín hiệu; chỉ cột Tín hiệu đáp ứng in đậm; cột Vị trí làm: phần tủ (lặp lại) màu xám, phần thay đổi (terminal, chân) màu đậm, các chi tiết nối bằng " · " trên cùng dòng; hai dòng "Alarm/Trip thì tách chân số … ở đồng hồ" hiện gọn "tách chân ở đồng hồ: Alarm 4-5 · Trip 6-7" (dữ liệu gốc giữ nguyên); cột Mã là ô nền nhạt chữ đều nét, bấm để chép mã. Rê chuột qua dòng thì dòng tô nền xanh nhạt; khi tìm, chỗ trùng từ khóa được tô vàng và dòng nguồn ghi số kết quả, ví dụ "17 / 118 tín hiệu".
- M4. **Soát và duyệt sự cố** (mở từ M3): biểu mẫu các mục bên trái, trang PDF gốc bên phải (trên điện thoại thì xếp trên dưới). Dòng bị đánh dấu có nút "Đã soát". Các nút: Lưu nháp, Duyệt, Thu hồi về nháp, Hết hiệu lực hoặc Dùng lại.

## Quy tắc kiểm tra
- R1 (`khong_co_nguon`). Một dòng do AI soạn mà đoạn nguyên văn của nó không tìm thấy trong chữ của các trang được trích (so sánh bỏ qua khoảng trắng, xuống dòng và tiêu đề trang) thì đánh dấu **"Không thấy trong bản gốc"**.
- R2 (`so_lieu_la`). Một con số, đơn vị hoặc mã thiết bị trong bản nháp (ví dụ 4,7 MPa, 55oC, 01D63-03, 87G) không có trong chữ của điều đó ở bản gốc thì đánh dấu **"Số liệu không khớp bản gốc"**.
- R3 (`thieu_buoc`). Tổng số bước ở Xử lý ngay và Xử lý tiếp theo khác số bước đánh số trong mục "c) Xử lý" của bản gốc thì cảnh báo **"Có thể thiếu bước"**. Áp dụng cho các điều có mục c).
- R4 (`chan_duyet`). Còn dòng bị đánh dấu ở R1–R3 chưa bấm "Đã soát", hoặc thiếu tên, điều, hệ thống, mức hay bước xử lý ngay: chặn Duyệt và chỉ ra chỗ thiếu.
- R5 (`trung_dieu`). Trong cùng một tài liệu gốc đã có sự cố mang số điều này: chặn lưu, báo trùng.
- R6 (`du_lieu_cu`). Dữ liệu trên điện thoại cập nhật đã quá 7 ngày: hiện nhắc "Vào wifi nội bộ để cập nhật". Có mạng mà máy chủ đang có bản mới hơn: tự cập nhật và báo "Đã cập nhật".
- R8 (`trung_bao_cao`). Tải lên một file giống hệt (cùng nội dung) file đã có thì không lưu, báo "File này đã có: <tên báo cáo>" kèm nút mở báo cáo đó. Các file khác trong cùng lượt vẫn lưu.
- R9 (`loai_file`). File không phải PDF hoặc .docx (ví dụ .doc đời cũ, ảnh), hoặc lớn hơn 30 MB thì không nhận và nói lý do. Với .doc: "Mở file bằng Word, chọn Lưu thành .docx rồi tải lại".
- R10 (`khong_co_chu`). PDF không đọc được chữ (bản scan, bản chụp) vẫn lưu, xem và tải được, nhưng có nhãn "Không tìm được theo nội dung" và mọi thông tin phải tự nhập.
- R11 (`vi_pham_lien_dong`). Người tập đóng hoặc mở một thiết bị mà điều kiện trong bảng liên động (Trạm 220kV, Tự dùng) chưa thỏa với trạng thái hiện tại trên sơ đồ: báo "Vi phạm liên động: <điều kiện chưa thỏa>", vẫn đổi trạng thái, trừ điểm Thao tác. Máy cắt dùng điều kiện "Đóng – từ xa". Thiết bị kịch bản ghi là "bỏ qua liên động" thì không báo.
- R12 (`cham_diem`). Trình tự = Trình tự × (số bước đúng giữ đúng thứ tự tương đối, tính theo dãy chung dài nhất ÷ số bước chuẩn), trừ 5 mỗi bước bẫy đã bấm, trừ 10 nếu nguyên nhân chọn khác nhóm tín hiệu đáp án hoặc không chọn. Thao tác = Thao tác × (số thao tác đúng giữ đúng thứ tự ÷ số thao tác chuẩn), trừ 10 mỗi lần đóng/mở thiết bị không có trong dãy chuẩn hoặc vi phạm liên động. Thời gian = đủ điểm nếu tổng thời gian ≤ thời gian chuẩn, giảm đều về 0 khi bằng 2 lần thời gian chuẩn. Mỗi phần không âm. Đạt khi tổng ≥ mức đạt.
- R13 (`kich_ban_hop_le`). Lưu hoặc nhập kịch bản thiếu tên, nhóm, trạng thái ban đầu, trường hợp nguyên nhân hoặc bước đúng; có tên thiết bị không có trên sơ đồ; hoặc file .json sai mẫu: không lưu, chỉ ra chỗ sai. Nhập file có kịch bản trùng tên với kịch bản đã có thì hỏi: ghi đè, lưu thành bản mới, hay bỏ qua.
- R14 (`doc_bien_ban`). Tạo kịch bản từ PDF: file không phải PDF, PDF không có chữ (bản scan) hoặc quá 30 trang thì báo rõ lý do và không gọi AI. Chưa có khóa AI, AI lỗi, mất mạng, hết tiền: báo bằng tiếng Việt, biểu mẫu giữ nguyên. Thiết bị AI ghi mà không có trên sơ đồ ĐN4 thì ô đó báo đỏ như R13, chưa sửa thì không lưu được. Không lấy tên người trong phần thành phần tham gia.
- R15 (`hoi_dap`). Câu trả lời chỉ được dùng nội dung ứng dụng gửi kèm; mọi nguồn AI ghi phải nằm trong danh sách mục đã gửi, nguồn lạ thì ứng dụng bỏ đi. Câu hỏi rỗng hoặc dài quá 1.000 ký tự thì không gửi. Hết lượt trong ngày, chưa có khóa AI, AI lỗi hoặc mất mạng thì báo rõ bằng tiếng Việt trong khung chat, không làm hỏng các phần khác.
- R7 (`pin`). Nhập sai mã PIN thì không vào được Biên soạn. Sai 5 lần liền thì khóa 5 phút.

## Cần xác nhận
- (GĐ8) Biên bản chỉ ghi "cô lập MC X" (không ghi tên dao): AI diễn ra thành mở hai dao cách ly hai phía MC X, rồi đóng hai dao tiếp địa hai phía MC X (như kịch bản 50BF đã xác nhận), tô vàng để người soạn kiểm tra. Áp dụng cho mọi máy cắt 271–274.
- Muốn dùng không mạng trên điện thoại thì địa chỉ ứng dụng phải là địa chỉ bảo mật (https). Trong mạng nội bộ, việc này cần bộ phận IT cấp chứng chỉ, hoặc cài một chứng chỉ tự tạo lên từng điện thoại một lần. Xem Ghi chú kỹ thuật.
- Mô phỏng: trường hợp 3.2 (relay áp lực SF6 làm việc không chính xác) có hai nhánh tùy kết quả PXSC xử lý, nên chưa đưa vào kịch bản mẫu; người soạn thêm ở GĐ6.
- Mô phỏng: các bước bẫy của kịch bản mẫu do mình đề xuất (ví dụ "Đóng lại MC 271 để thử", "Khởi động lại H1 ngay khi dừng xong", "Đóng lại MC 273, 274 trước khi cô lập MC 271"). Người soạn sửa được.

## Dùng AI
- Đầu vào: file PDF quy trình (có lớp chữ), chỉ phần Chương VII và VIII (trang 83–162 của QT-VH-09 lần 4).
- AI trả về: mỗi điều một sự cố, đủ các mục ở Dữ liệu, kèm đoạn nguyên văn làm nguồn cho từng dòng, số trang, hệ thống, mức, từ khóa gợi ý.
- AI không được tự thêm nội dung không có trong bản gốc. Mục nào bản gốc không có thì để trống.
- Người duyệt: người biên soạn soát từng sự cố ở M4 và bấm Duyệt. Trước khi duyệt, bản nháp không hiện ở phần Tra cứu.
- (GĐ8) Biên bản diễn tập: đầu vào là file PDF có chữ của một biên bản. AI trả về một kịch bản đúng khung kịch bản (như file .json xuất ra ở F23), kèm danh sách ô cần chú ý và lý do. AI chỉ dùng thiết bị có trên sơ đồ ĐN4, không tự thêm bước không có trong biên bản, trừ hai loại luôn tô vàng: bước bẫy, và thao tác sơ đồ diễn ra từ lời văn (ví dụ "cô lập MC 271" thành mở 271-1, 271-4 rồi đóng 271-15, 271-45 theo sơ đồ). Người duyệt: người biên soạn, ở biểu mẫu Soạn kịch bản, trước khi bấm Lưu.
- (GĐ9) Hỏi đáp: đầu vào là câu hỏi và vài câu trước đó trong cuộc trò chuyện. AI trả về câu trả lời ngắn gọn bằng tiếng Việt, mỗi ý gắn số nguồn, và danh sách nguồn đã dùng. Không có bước duyệt; người dùng tự đối chiếu nguồn.

## Ghi chú kỹ thuật
- Bảng liên động `interlock.pdf` (Trạm 220kV): 3 trang, bản đánh máy có lớp chữ, 46 thiết bị, 54 dòng thao tác. Bảng `tự dùng interlock.pdf` (Tự dùng): 1 trang có lớp chữ, 14 thiết bị (bản gốc đánh số đến 13 vì trùng số 3), 26 dòng. Chép một lần vào ứng dụng bằng tay (không cần AI); sau đó sửa trong Biên soạn.
- File mẫu `QT-VH-09 (Lần 4).pdf`: 172 trang, **bản đánh máy có lớp chữ** (không phải bản scan) nên đọc chữ trực tiếp được, không cần nhận dạng ảnh. Mỗi trang lặp lại tiêu đề ("QUY TRÌNH VẬN HÀNH…", "Mã hiệu", "Trang/Tổng số"); phần này phải bỏ trước khi gửi cho AI và trước khi so nguồn ở R1. Một điều có thể kéo sang trang sau. Chữ tiếng Việt lấy ra từ PDF lưu dấu tách rời khỏi chữ cái (ví dụ "dâ`u"), nên phải chuẩn hóa về dạng dấu liền trước khi tìm kiếm, so nguồn (R1) và hiển thị.
- Cấu trúc: Chương VII "Xử lý sự cố có mạch bảo vệ" gồm Điều 89–195, chia 8 nhóm (I–VIII; nhóm VIII gồm A. báo động về điện, B. báo động về cơ). Chương VIII "Xử lý các tình huống khẩn cấp" gồm Điều 196–204; Điều 196 chỉ là định nghĩa, không phải sự cố. Ứng với khoảng 115 sự cố.
- Điều trong Chương VII theo khung a) Hiện tượng, b) Nguyên nhân, c) Xử lý. Điều trong Chương VIII chỉ có các bước đánh số, không có a/b/c.
- Đầu mỗi nhóm có đoạn mô tả trình tự tự động (ví dụ nhóm III: "Bộ điều tốc dừng nhanh bằng van EV14; cánh hướng đóng hoàn toàn thì cắt 901 (902), cắt FCB"). Đoạn này gắn vào mục "Diễn biến tự động của nhóm" cho mọi sự cố trong nhóm.
- Điều 98 có bảng mã lỗi nặng hệ thống kích từ (ví dụ "5 Loss of exc. trip"). Khi tách chữ, bảng bị vỡ thành từng dòng; AI phải ghép lại thành từng mã lỗi và đưa vào Tín hiệu báo động để tìm được.
- Tìm kiếm chạy ngay trên điện thoại, không cần máy chủ, nhờ toàn bộ sự cố đã duyệt được lưu sẵn trong máy (khoảng 115 sự cố, vài trăm KB, cộng file PDF 4,4 MB).
- Báo cáo sự cố (file mẫu `samples/bao-cao/20251007_KT_…232M Dong Nai 4.pdf`): 3 trang, **có lớp chữ**, đọc chữ trực tiếp được, không cần AI. Các thông tin nằm ở dòng có nhãn cố định: "V/v …" (tên, có thể xuống dòng), "Số: …", "…, ngày … tháng … năm …" (ngày báo cáo), "Thời điểm xuất hiện sự cố: …", "Phần tử bị sự cố: …". Ô "Số:" có hai lớp chữ (bản trống "/KT" và số đã điền "1237/KT"); lấy lớp có chữ số. Ảnh chụp bảng trong báo cáo không đọc chữ được; vẫn hiện khi xem PDF.
- Nhà máy đoán từ tên và dòng "Phần tử bị sự cố" ("Đồng Nai 4" → ĐN4). Tổ máy chỉ đoán khi hai dòng này ghi rõ H1 hoặc H2; không đoán từ phần thân vì thân báo cáo thường nhắc cả hai tổ máy (file mẫu nhắc cả H1 và H2; người dùng xác nhận báo cáo này thuộc ĐN4 – H1). Không đoán được thì để trống và gắn nhãn "Thiếu thông tin".
- File Word đọc phần chữ và bảng ngay trên máy chủ, đổi sang dạng trang web để xem. Không cần cài thêm phần mềm.
- Tìm theo nội dung dùng cùng cách tìm có dấu/không dấu như phần sự cố.
- Mã QR chứa địa chỉ ứng dụng kèm tổ máy và hệ thống. Camera điện thoại mở địa chỉ đó; nếu ứng dụng đã được lưu vào máy thì mở được cả khi không có mạng.

- Biên bản diễn tập (file mẫu `samples/ots/bien-ban-82-DN4-CA5.pdf`): 5 trang, **có lớp chữ**. Khung: I. Thời gian và địa điểm; II. Thành phần tham gia (tên người – không lấy); III. Chủ đề; IV. Nội dung: 1. Tình huống giả thiết trước khi diễn tập, 2. Hiện tượng, 3. Nguyên nhân, 4. Xử lý chia theo trường hợp (4.1, 4.2, 4.3.1, 4.3.2…). Mỗi trường hợp thành một trường hợp nguyên nhân trong kịch bản; trường hợp có tín hiệu giống nhau thì cùng nhóm tín hiệu. Biên bản không ghi giây của diễn biến nên AI ước lượng và tô vàng. Mỗi lần đọc một biên bản 5 trang tốn khoảng vài nghìn đồng.

- Tín hiệu tổ máy: tài liệu là PDF có chữ, dạng bảng; đọc bằng cách tách bảng (pymupdf). Dòng bị xuống hàng trong ô được nối lại; bỏ khoảng trắng thừa ngay sau "(" và trước ")" (ví dụ "( Close/Trip I)" thành "(Close/Trip I)"); ô Vị trí làm giữ xuống dòng khi dòng sau bắt đầu bằng chữ hoa (ví dụ "Alarm thì…", "Trip thì…").

### Đã thống nhất với người dùng
- Liên động: bảng dùng cho Trạm 220kV Đồng Nai 3, Đồng Nai 4. Khi chép đã sửa 3 chỗ bản gốc ghi nhầm: dòng 902-3 "901: mở" thành "902: mở"; dòng 274-7 "272-44" thành "271-44"; "tại chổ" thành "tại chỗ". Bảng Tự dùng: 941-3, 942-3 thì cả hai điều kiện (QFB1/QFB2 mở và 941-38/942-38 mở) áp dụng cho cả đóng và mở, giống bảng Trạm 220kV; điều kiện đóng QFB4 hiểu theo từng nhà máy (Đồng Nai 3: 483, 483-38 mở; Đồng Nai 4: 485, QFB3 mở); hai bảng chọn bằng hai nút phía trên. Loại thiết bị xếp theo cách đánh số (không gạch nối: máy cắt; 1 chữ số sau gạch nối: dao cách ly; 2 chữ số: dao tiếp địa) đã được xác nhận. Trạng thái có màu theo quy ước SCADA: đóng đỏ, mở xanh lá (đã xác nhận). Đặt ở menu TÀI LIỆU; sửa trong Biên soạn có PIN; không hiện phần tra ngược (thiết bị khác cần thiết bị này).
- Ngưỡng ghi theo nhà máy (ví dụ Điều 112 "ĐN3(55oC), ĐN4(70 oC)") giữ nguyên văn cả hai giá trị.
- Lời các bước giữ nguyên văn quy trình, chỉ tách dòng và đánh số.
- Lưu ý an toàn chỉ hiện khi quy trình có, hoặc khi người biên soạn bổ sung (ghi rõ "Bổ sung, không có trong quy trình gốc").
- Máy biến áp chính tính theo từng tổ máy. Nhóm Chung gồm: Tự dùng, Khí nén, Tiêu thấm và tháo cạn, Khẩn cấp toàn nhà máy.
- Điện thoại không cập nhật dữ liệu quá 7 ngày thì ứng dụng nhắc (R6); số ngày sửa được trong Biên soạn.
- Điều có bước làm chung xen sau bước có điều kiện (Điều 169, 197) không chia Xử lý ngay / Xử lý tiếp theo.
- Báo cáo sự cố: lọc năm, tháng theo ngày xảy ra sự cố, lấy ngày đầu khi ghi "từ … đến …" (file mẫu: tháng 9/2025); tên lấy từ dòng "V/v" hoặc tiêu đề chính; tổ máy không ghi rõ thì để trống, người tải lên chọn (file mẫu: ĐN4 – H1); File Word hiện chữ và bảng, tải được bản gốc; ai cũng tải lên và xóa được (có hỏi lại); tải trùng file thì báo trùng, không lưu.
- Máy chạy ứng dụng trong nhà máy ra được Internet, AI đọc PDF ngay trên máy đó. Đơn vị cần cho phép gửi nội dung quy trình tới dịch vụ AI.

- (GĐ9) Hỏi đáp: dữ liệu quá nhiều để gửi hết mỗi câu (238 sự cố khoảng 330.000 ký tự, 58 báo cáo khoảng 155.000 ký tự), nên làm hai bước. Bước 1: ứng dụng gửi AI câu hỏi kèm **danh mục ngắn** (tên và mã của mọi sự cố đã duyệt, báo cáo, thiết bị liên động, kịch bản), cộng thêm kết quả của ô Tra cứu chung cho câu hỏi; AI chọn tối đa khoảng 8 mục cần đọc. Bước 2: ứng dụng gửi nội dung đầy đủ của các mục đó; AI viết câu trả lời có số nguồn. Danh mục ngắn giữ nguyên giữa các câu nên được AI nhớ tạm, đỡ tốn tiền. Ước chừng vài trăm đến khoảng một nghìn đồng mỗi câu, mất vài giây đến khoảng 20 giây.

## Tiêu chí chấp nhận
Dữ liệu thử: các sự cố AI soạn từ file mẫu QT-VH-09 lần 4 và đã duyệt. Riêng GĐ1 dùng 6 sự cố nhập tay: Điều 89, 112, 121, 133, 169, 187.

- [ ] C1. Gõ "nhiệt độ ổ" thì ra Điều 112 và Điều 169; gõ "nhiet do o" (không dấu) thì ra cùng kết quả.
- [ ] C2. Gõ "áp lực dầu thấp" thì ra Điều 121 và Điều 187, không ra Điều 112.
- [ ] C3. Gõ "mất kích từ" thì Điều 133 "Kích từ máy phát giảm thấp (40)" nằm đầu danh sách (nhờ từ khóa). Gõ "87G" thì ra Điều 89.
- [ ] C4. Chọn H1 → Ổ trục thì thấy Điều 112 trong nhóm "Dừng máy" và Điều 169 trong nhóm "Báo động". Mở Điều 169: chỉ có một mục "Xử lý" gồm 7 bước đúng thứ tự gốc; bước 3 có nhãn "Nghẹt van", bước 6 có nhãn "Nguyên nhân 3, 4, 5", các bước khác không có nhãn.
- [ ] C5. Mở Điều 112: Xử lý ngay có 2 bước, bước 1 là "Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia". Xử lý tiếp theo có 4 bước (bước 3–6) với nhãn lần lượt: Nguyên nhân 1; Nguyên nhân 2; Nguyên nhân 3; Nguyên nhân 4, 5, 6. Hiện tượng có "ĐN3(55oC), ĐN4(70 oC)". Trích dẫn ghi "QT-VH-09 lần 04 · Điều 112 · trang 100–101".
- [ ] C6. Ở Điều 112, mục Báo cáo cho gồm: Điều độ viên Quốc gia; Lãnh đạo PXVH; Lãnh đạo PXSC; Lãnh đạo P.KTAT; Lãnh đạo Công ty; Lãnh đạo Genco1. Không có mục Lưu ý an toàn.
- [ ] C7. Bấm "Xem bản gốc" ở Điều 112 thì PDF mở ở trang 100.
- [ ] C8. Nhập sai PIN thì không vào được Biên soạn; nhập đúng thì vào được.
- [ ] C9. Thêm sự cố nhập tay với số Điều 112 thì bị chặn vì trùng. Bản nháp chưa duyệt không hiện ở phần Tra cứu; duyệt (gõ tên) xong thì hiện, kèm tên người duyệt và ngày duyệt. Thu hồi về nháp thì biến khỏi Tra cứu.
- [ ] C10. Chuyển Điều 169 sang "Hết hiệu lực" thì tìm "nhiệt độ ổ" không còn ra Điều 169, nhưng trong Biên soạn vẫn thấy.
- [ ] C11. Cho AI soạn từ file mẫu: được 115 bản nháp (Điều 89–195 và 197–204), báo không bỏ sót điều nào. Điều 196 không bị tạo thành sự cố.
- [ ] C12. Bản nháp Điều 121: nguyên nhân có 3 mục; Xử lý tiếp theo có 2 bước với nhãn "Nguyên nhân 1, 2" và "Nguyên nhân 3"; bước có nhãn "Nguyên nhân 3" chứa mã van "01D63-03(02D63-03)". Bản nháp Điều 98 có mã lỗi "Loss of exc. trip" trong Tín hiệu báo động.
- [ ] C13. Sửa trong bản nháp Điều 121 "4,7 MPa" thành "4,5 MPa" thì dòng đó bị đánh dấu "Số liệu không khớp bản gốc", và nút Duyệt bị chặn đến khi bấm "Đã soát".
- [ ] C14. Xóa bớt một bước của Điều 112 trong bản nháp thì hiện cảnh báo "Có thể thiếu bước" (5 bước so với 6 trong bản gốc).
- [ ] C15. Điện thoại vào wifi nội bộ, mở ứng dụng một lần, rồi tắt wifi và dữ liệu di động: vẫn tìm được "nhiệt độ ổ", mở được Điều 112 và trang PDF gốc. Màn hình hiện "Không có mạng" và thời điểm cập nhật.
- [ ] C16. Duyệt sửa một sự cố trên máy tính, điện thoại vào lại wifi thì tự cập nhật và báo "Đã cập nhật".
- [ ] C17. In trang mã QR, quét mã "H1 – Ổ trục" bằng camera điện thoại thì mở danh sách sự cố Ổ trục của H1, kể cả khi điện thoại đang không có mạng.

- [ ] C18. Tải file báo cáo mẫu (PDF 232M) lên: danh sách có thêm một dòng tên "Báo cáo sự cố đo đếm điện năng điểm đo 232M – NMTĐ Đồng Nai 4", số 1237/KT, ngày xảy ra 22/09/2025, thiết bị "Công tơ 232M – NMTĐ Đồng Nai 4", nhà máy ĐN4, tổ máy để trống và có nhãn "Thiếu thông tin".
- [ ] C19. Chọn tổ máy ĐN4 – H1 cho báo cáo đó và lưu: nhãn "Thiếu thông tin" mất. Lọc Năm 2025, Tháng 9, ĐN4 – H1 thì thấy báo cáo; đổi sang Tháng 10 thì không thấy.
- [ ] C20. Gõ "cau chi" (không dấu) thì ra báo cáo 232M (nội dung có "Cầu chì cấp nguồn"); gõ "232M" cũng ra.
- [ ] C21. Mở báo cáo 232M: đọc được đủ 3 trang trên web, thấy cả ảnh bảng số liệu. Bấm "Tải bản gốc" thì tải về file PDF đúng tên và đúng dung lượng file đã đưa lên.
- [ ] C22. Tải lại đúng file mẫu một lần nữa: báo "File này đã có", danh sách không thêm dòng.
- [ ] C23. Tải một báo cáo Word (.docx; dữ liệu thử: nội dung file mẫu 232M lưu sang Word): ứng dụng đọc được các thông tin như C18; mở ra đọc được chữ và bảng; gõ "cau chi" ra cả báo cáo này; "Tải bản gốc" ra file .docx.
- [ ] C24. Bấm Xóa báo cáo Word ở C23: hỏi lại; đồng ý thì báo cáo biến khỏi danh sách và tìm "cau chi" chỉ còn ra báo cáo PDF.
- [ ] C25. Tải một file .doc đời cũ hoặc một ảnh: không lưu, báo lý do và cách lưu sang .docx.

- [ ] C26. Mở Liên động thiết bị: có 3 nhóm Máy cắt (4), Dao cách ly (16), Dao tiếp địa (26). Gõ "271": hàng đầu là "Máy cắt 271" (tô nền; có chữ loại vì kết quả lẫn máy cắt và dao) với Đóng – từ xa "271-1, 271-4 phải đóng", Đóng – tại chỗ "271-1, 271-4 phải mở"; dưới bảng máy cắt ghi "Mở máy cắt: không có điều kiện liên động". Khi chưa gõ gì, các hàng chỉ ghi tên (271, 901-3…).
- [ ] C27. Gõ "271-14": thẻ đầu là 271-14 với thao tác Đóng/ mở, điều kiện "271-1, 273-1, 231-3: mở". Gõ "27" thì ra các thiết bị bắt đầu bằng 27 (271, 272, 273, 274, 271-1…).
- [ ] C28. Thẻ 902-3 có điều kiện "902: mở"; thẻ 274-7 có "274-76, 271-44, 274-44: mở"; không còn chữ "tại chổ". Bảng đủ 46 thiết bị, 54 dòng.
- [ ] C29. Ở thẻ 271 bấm "271-1" trong điều kiện: chuyển sang thẻ 271-1. Bấm "901" hoặc "902" (không có dòng riêng trong bảng nào) thì không có gì xảy ra.
- [ ] C30. Chưa nhập PIN thì không sửa được bảng. Trong Biên soạn sửa điều kiện của 271-15 thành "271-1, 271-4, 273-1: mở" rồi lưu: tra 271-15 thấy điều kiện mới. Xóa dòng có hỏi lại.
- [ ] C31. Bấm nút "Tự dùng (14)": thấy Máy cắt (12: 483, 485, QFB1–QFB10) và Dao cách ly (2: 941-3, 942-3); dòng nguồn đổi thành bảng tự dùng. 483 hiện là "483 (ĐN3)", 485 là "485 (ĐN4)", cột Đóng – từ xa/ tại chỗ "483-38 phải mở và 483 phải mở và QFB4 phải đóng". 485 có "QFB7 hoặc QFB8 phải đóng". QFB5 ghi "QFB1, QFB9 phải mở hoặc QFB2, QFB10 phải mở". QFB4 có hai dòng "Đồng Nai 3: 483, 483-38 phải mở" và "Đồng Nai 4: 485, QFB3 phải mở".
- [ ] C32. Gõ "941-3": kết quả có cả "Bảng Trạm 220kV" và "Bảng Tự dùng", mỗi bảng một dòng 941-3 với "QFB1 phải mở và 941-38 phải mở". Ở bảng Trạm 220kV bấm "QFB1" thì tìm ra QFB1 ở bảng Tự dùng.

- [ ] C33. Mở ĐÀO TẠO → Mô phỏng sự cố, chọn "Trip MC 271 không thành công (50BF)", bấm Bắt đầu: sơ đồ hiện 271, 272, 273, 274, 901, 902 đóng (đỏ); P của H1 và H2 là 170 MW. Trong vài giây: tủ REC670 sáng "Trip", "Trip L1", "Trip L2", "Trip L3", "BFP TRBU"; cảnh báo "APR6 (CB271) BFR TRIPED"; còi kêu; 273, 274, 901, QFB1, FCB H1 chuyển mở (xanh); 271 vẫn đỏ; P của H1 về 0.
- [ ] C34. Trong lượt đó, bấm mở 271-1 trước khi xin A2: không báo vi phạm liên động (271-1 được bỏ qua liên động trong kịch bản) nhưng nhật ký ghi thao tác; bấm đóng 271-14 khi 271-1 còn đóng: báo "Vi phạm liên động: 271-1, 273-1, 231-3 phải mở".
- [ ] C35. Làm đúng trường hợp 1: chọn nguyên nhân "Hư hỏng đồng thời cả 2 cuộn Trip máy cắt" (hoặc trường hợp 2), bấm đủ các bước đúng theo thứ tự, thao tác mở 271-1, 271-4, đóng 271-15, 271-45, đóng 273, 274, xong trong thời gian chuẩn: được 100 điểm, Đạt. Bảng đối chiếu ghi nguồn "Biên bản 82/DN4_CA5, mục 4.1".
- [ ] C36. Cùng lượt như C35 nhưng bấm thêm một bước bẫy và mở nhầm 272: Trình tự 45, Thao tác 20, tổng 85, vẫn Đạt. Nếu làm hết 15 phút (thời gian chuẩn 10 phút): phần Thời gian còn 10.
- [ ] C37. Lượt bốc vào trường hợp 3.1: trước khi trip có cảnh báo SF6 MC 271 giảm thấp cấp 1 rồi cấp 2; bấm "Cử ĐHV LCU lên trạm kiểm tra MC 271" thì hiện kết quả "khí xì mạnh qua khớp nối và gioăng làm kín, đồng hồ áp lực SF6 đang giảm mạnh"; chọn nguyên nhân trường hợp 1 thì bị trừ 10 ở phần Trình tự.
- [ ] C38. Trong Biên soạn sửa điểm đạt thành 90 rồi làm lại lượt như C36: kết quả Không đạt.
- [ ] C39. (GĐ6) Trong Biên soạn nhân bản kịch bản 50BF MC 271, đổi tên, đổi thành MC 272 (các thiết bị tương ứng), lưu: kịch bản mới có trong ô chọn ở Mô phỏng và chạy được. Xóa tên rồi lưu: báo thiếu tên.
- [ ] C40. (GĐ6) Xuất kịch bản mới ra file .json, xóa kịch bản đó, nhập lại file: kịch bản có lại, chạy giống hệt. Nhập lại lần nữa: hỏi ghi đè, lưu bản mới hay bỏ qua.
- [ ] C41. (GĐ7) Sát hạch: chọn người thi, bấm Bốc đề: không hiện tên kịch bản. Làm xong: kết quả được lưu, có ở trang Tổng hợp (cần PIN); lọc theo người đó ra đúng lượt; xuất Excel ra đúng các lượt đang lọc.
- [ ] C42. (GĐ7) Ẩn một nhân viên: tên không còn trong danh sách chọn người thi, kết quả cũ vẫn ở trang Tổng hợp.
- [ ] C43. (GĐ8) Biên soạn → Kịch bản → Nhập file, chọn biên bản 82 (PDF): biểu mẫu hiện ra đã điền tên có "MC 271" và "50BF", nhóm 2, nguồn ghi "Biên bản 82", có các trường hợp 1, 2 và trường hợp SF6; trường hợp 1 có bước mở 271-1, 271-4, đóng 271-15, 271-45, các bước này nền vàng vì biên bản chỉ ghi "cô lập MC 271". Chưa bấm Lưu thì danh sách kịch bản không thêm dòng nào.
- [ ] C44. (GĐ8) Ở biểu mẫu vừa tạo, các ô AI không chắc (bước bẫy, giây diễn biến) có nền vàng kèm ghi chú. Sửa một ô thiết bị thành "999": báo thiết bị không có trên sơ đồ, không lưu được. Sửa lại đúng, bấm Lưu: kịch bản có trong Mô phỏng và chạy được.
- [ ] C45. (GĐ8) Chọn một PDF scan (không có chữ): báo "bản scan, chưa đọc được", không gọi AI. Xóa khóa AI trong .env rồi thử lại với biên bản 82: báo chưa có khóa AI, không mất gì.
- [ ] C46. (GĐ9) Ở trang bất kỳ, bấm nút tròn góc dưới phải, hỏi "Muốn đóng 271-1 cần điều kiện gì?": câu trả lời nêu 271 phải mở và 271-14, 271-15, 273-14 phải mở, có nguồn "Liên động 271-1 – Trạm 220kV"; bấm nguồn thì mở trang Liên động đã điền sẵn 271-1.
- [ ] C47. (GĐ9) Hỏi "Nhiệt độ nước làm mát động cơ diesel tăng cao xử lý thế nào?": câu trả lời có các bước xử lý, nguồn ghi Điều 11 hoặc Điều 24 – QT-VH-11; bấm nguồn mở đúng sự cố đó. Đóng khung chat rồi mở lại: cuộc trò chuyện vẫn còn; bấm "Cuộc mới" thì trống.
- [ ] C48. (GĐ9) Hỏi điều không có trong dữ liệu (ví dụ "Giá điện bậc thang năm nay bao nhiêu?"): trả lời "Không có trong tài liệu của ứng dụng", không có nguồn.
- [ ] C49. (GĐ9) Trong Biên soạn đặt giới hạn 1 câu/ngày, hỏi 2 câu: câu thứ hai báo đã hết số câu hỏi hôm nay; Tra cứu vẫn dùng bình thường. Xóa khóa AI rồi hỏi: báo chưa có khóa AI trong khung chat.
- [ ] C50. (GĐ11) Bấm TÀI LIỆU → Tín hiệu tổ máy → Nhà máy Đồng Nai 3 → Tín hiệu ready: bảng có 118 tín hiệu, hàng đầu TT 1 "GCB open", Vị trí làm "TỦ LCU1(2)-1 teminal TB-A3 / tách chân 24", Mã S044; hàng 37 ghi đủ "Thrust beraing oil tank oil level high"; gõ "87G" còn hàng TT 72.
- [ ] C51. (GĐ11) Bấm Nhà máy Đồng Nai 4 → Tín hiệu TRIP (chưa có tài liệu): trang ghi "Chưa có dữ liệu".
- [ ] C52. (GĐ11) Biên soạn → thẻ Tín hiệu, chọn ĐN4 / Tín hiệu TRIP, bấm Thêm dòng, nhập TT 1 "GCB trip", Lưu: trang TÀI LIỆU → Tín hiệu tổ máy → ĐN4 → Tín hiệu TRIP hiện 1 tín hiệu. Thêm dòng TT 1 lần nữa thì báo "Số TT 1 đã có trong bảng này".
- [ ] C53. (GĐ11) Biên soạn → thẻ Tín hiệu, chọn ĐN3 / Tín hiệu ready, bấm Nạp từ file PDF, chọn file "Nhà máy Đồng Nai 3. Ready.pdf", bấm Nạp và thay bảng: báo đã nạp 118 tín hiệu; chọn file scan hoặc file không có bảng thì báo lỗi và bảng cũ giữ nguyên.

## Giai đoạn
### GĐ1. Tra cứu và biên soạn tay
- Chức năng: F1, F2, F3, F4, F5, F6, F7
- Hoàn thành khi: C1, C2, C3, C4, C5, C6, C7, C8, C9, C10

### GĐ2. AI soạn nháp từ quy trình PDF
- Chức năng: F8, F9
- Hoàn thành khi: C11, C12, C13, C14

### GĐ3. Lưu trữ và tra cứu báo cáo sự cố
- Chức năng: F12, F13, F14, F15
- Hoàn thành khi: C18, C19, C20, C21, C22, C23, C24, C25

### GĐ4. Tra cứu liên động thiết bị
- Chức năng: F16, F17
- Hoàn thành khi: C26, C27, C28, C29, C30, C31, C32

### GĐ5. Mô phỏng sự cố (Đào tạo vận hành) – khung và kịch bản mẫu ĐN4
- Chức năng: F18, F19, F20, F21, F22
- Hoàn thành khi: C33, C34, C35, C36, C37, C38

### GĐ6. Soạn kịch bản, nhập và xuất file
- Chức năng: F23
- Hoàn thành khi: C39, C40

### GĐ7. Sát hạch ngẫu nhiên và tổng hợp kết quả
- Chức năng: F24
- Hoàn thành khi: C41, C42

### GĐ8. Tạo kịch bản từ biên bản diễn tập PDF bằng AI
- Chức năng: F25
- Hoàn thành khi: C43, C44, C45

### GĐ9. Hỏi đáp bằng AI (chatbox)
- Chức năng: F27
- Hoàn thành khi: C46, C47, C48, C49

### GĐ10. Dùng không mạng trên điện thoại và mã QR
- Chức năng: F10, F11
- Hoàn thành khi: C15, C16, C17

### GĐ11. Tín hiệu tổ máy (làm trước GĐ10 theo yêu cầu người dùng)
- Chức năng: F28
- Hoàn thành khi: C50, C51, C52, C53

## Để sau
- Đánh dấu sự cố hay gặp.
- Ghi nhận các lần sự cố thực tế để rút kinh nghiệm.
- Tài khoản riêng cho từng người, phân quyền.
- Tra cứu các phần vận hành (Chương III–VI: khởi động, dừng máy, vận hành phụ dịch), thông số kỹ thuật (Chương II), phụ lục sơ đồ.
- Báo cáo sự cố: đọc chữ trong bản scan, bản chụp; gắn báo cáo với sự cố trong quy trình (ví dụ trang Điều 112 hiện "Báo cáo đã xảy ra"); xem file Word giống hệt bản in kèm ảnh; đưa báo cáo vào phần dùng không mạng.
- Khi có quy trình lần ban hành mới: so sánh với lần cũ và chỉ ra sự cố nào thay đổi.
- Mô phỏng: sơ đồ Nhà máy Đồng Nai 3; AI soạn nháp kịch bản từ quy trình (biên bản diễn tập làm ở GĐ8); đọc biên bản scan hoặc Word; danh mục "Cần ôn lại" (ý tưởng cũ ở docs/dien-tap-nhap.md); mô phỏng vật lý (thông số tự tính theo thao tác).
- Liên động: bảng liên động của tổ máy, đập tràn; kiểm tra phiếu thao tác theo trình tự.
