---
status: approved
---
# Tra cứu xử lý sự cố tổ máy

## Mục tiêu
Nhân viên vận hành tra nhanh các bước xử lý sự cố trên điện thoại, kể cả ở khu vực tổ máy hoặc hầm không có sóng. Có thể tìm theo tín hiệu báo động, hoặc chọn theo tổ máy và hệ thống. Nội dung lấy từ quy trình gốc (QT-VH-09 lần 4). AI soạn bản nháp, người biên soạn đối chiếu với bản PDF gốc rồi duyệt; chỉ bản đã duyệt mới hiện cho anh em tra cứu.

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
| Cài đặt | Mã PIN biên soạn | Có | Đổi được trong phần Biên soạn |

Danh mục hệ thống ban đầu, theo các chương của quy trình:
- Theo từng tổ máy: Tuabin và van chính; Ổ trục; Máy phát; Kích từ; Điều tốc và dầu điều tốc; Máy biến áp chính; Máy cắt đầu cực; Bảo vệ và điều khiển; Nước kỹ thuật (làm mát).
- Chung toàn nhà máy: Tự dùng (MBA tự dùng, nguồn); Khí nén cao áp và hạ áp; Tiêu thấm và tháo cạn; Tình huống khẩn cấp toàn nhà máy (Chương VIII).

## Màn hình
- M1. **Tra cứu** (trang đầu, thiết kế cho điện thoại): ô tìm lớn ở trên. Bên dưới chọn tổ máy H1 / H2 / Chung, chọn xong hiện lưới các hệ thống kèm số sự cố của mỗi hệ thống, bấm vào hệ thống thì ra danh sách sự cố nhóm theo mức. Mỗi dòng gồm điều, tên, nhãn mức. Trên cùng có dòng "Dữ liệu cập nhật lúc …" và nhãn "Không có mạng" khi mất kết nối.
- M2. **Sự cố** (mở từ M1 hoặc từ mã QR): tên, nhãn mức, nút "Xem bản gốc", rồi các mục theo F3. Mục "Xử lý ngay" luôn mở sẵn và chữ to; các mục khác thu gọn được.
- M3. **Biên soạn** (nhập PIN): ba thẻ. Thẻ "Sự cố": danh sách mọi sự cố, lọc theo trạng thái và hệ thống, có số dòng cần chú ý; nút chính "AI soạn từ PDF" và nút "Thêm sự cố". Thẻ "Tài liệu gốc": danh sách file PDF và nút tải lên. Thẻ "Mã QR và cài đặt": sửa danh mục hệ thống, xem và in mã QR, đổi mã PIN, sửa số ngày nhắc cập nhật (R6).
- M4. **Soát và duyệt sự cố** (mở từ M3): biểu mẫu các mục bên trái, trang PDF gốc bên phải (trên điện thoại thì xếp trên dưới). Dòng bị đánh dấu có nút "Đã soát". Các nút: Lưu nháp, Duyệt, Thu hồi về nháp, Hết hiệu lực hoặc Dùng lại.

## Quy tắc kiểm tra
- R1 (`khong_co_nguon`). Một dòng do AI soạn mà đoạn nguyên văn của nó không tìm thấy trong chữ của các trang được trích (so sánh bỏ qua khoảng trắng, xuống dòng và tiêu đề trang) thì đánh dấu **"Không thấy trong bản gốc"**.
- R2 (`so_lieu_la`). Một con số, đơn vị hoặc mã thiết bị trong bản nháp (ví dụ 4,7 MPa, 55oC, 01D63-03, 87G) không có trong chữ của điều đó ở bản gốc thì đánh dấu **"Số liệu không khớp bản gốc"**.
- R3 (`thieu_buoc`). Tổng số bước ở Xử lý ngay và Xử lý tiếp theo khác số bước đánh số trong mục "c) Xử lý" của bản gốc thì cảnh báo **"Có thể thiếu bước"**. Áp dụng cho các điều có mục c).
- R4 (`chan_duyet`). Còn dòng bị đánh dấu ở R1–R3 chưa bấm "Đã soát", hoặc thiếu tên, điều, hệ thống, mức hay bước xử lý ngay: chặn Duyệt và chỉ ra chỗ thiếu.
- R5 (`trung_dieu`). Trong cùng một tài liệu gốc đã có sự cố mang số điều này: chặn lưu, báo trùng.
- R6 (`du_lieu_cu`). Dữ liệu trên điện thoại cập nhật đã quá 7 ngày: hiện nhắc "Vào wifi nội bộ để cập nhật". Có mạng mà máy chủ đang có bản mới hơn: tự cập nhật và báo "Đã cập nhật".
- R7 (`pin`). Nhập sai mã PIN thì không vào được Biên soạn. Sai 5 lần liền thì khóa 5 phút.

## Cần xác nhận
- Nhóm Chung gồm: Tự dùng, Khí nén, Tiêu thấm và tháo cạn, Khẩn cấp toàn nhà máy. (Máy biến áp chính tính theo từng tổ máy: đã xác nhận.)
- Thời hạn nhắc cập nhật dữ liệu là 7 ngày (R6), sửa được trong Biên soạn.
- Muốn dùng không mạng trên điện thoại thì địa chỉ ứng dụng phải là địa chỉ bảo mật (https). Trong mạng nội bộ, việc này cần bộ phận IT cấp chứng chỉ, hoặc cài một chứng chỉ tự tạo lên từng điện thoại một lần. Xem Ghi chú kỹ thuật.

## Dùng AI
- Đầu vào: file PDF quy trình (có lớp chữ), chỉ phần Chương VII và VIII (trang 83–162 của QT-VH-09 lần 4).
- AI trả về: mỗi điều một sự cố, đủ các mục ở Dữ liệu, kèm đoạn nguyên văn làm nguồn cho từng dòng, số trang, hệ thống, mức, từ khóa gợi ý.
- AI không được tự thêm nội dung không có trong bản gốc. Mục nào bản gốc không có thì để trống.
- Người duyệt: người biên soạn soát từng sự cố ở M4 và bấm Duyệt. Trước khi duyệt, bản nháp không hiện ở phần Tra cứu.

## Ghi chú kỹ thuật
- File mẫu `QT-VH-09 (Lần 4).pdf`: 172 trang, **bản đánh máy có lớp chữ** (không phải bản scan) nên đọc chữ trực tiếp được, không cần nhận dạng ảnh. Mỗi trang lặp lại tiêu đề ("QUY TRÌNH VẬN HÀNH…", "Mã hiệu", "Trang/Tổng số"); phần này phải bỏ trước khi gửi cho AI và trước khi so nguồn ở R1. Một điều có thể kéo sang trang sau. Chữ tiếng Việt lấy ra từ PDF lưu dấu tách rời khỏi chữ cái (ví dụ "dâ`u"), nên phải chuẩn hóa về dạng dấu liền trước khi tìm kiếm, so nguồn (R1) và hiển thị.
- Cấu trúc: Chương VII "Xử lý sự cố có mạch bảo vệ" gồm Điều 89–195, chia 8 nhóm (I–VIII; nhóm VIII gồm A. báo động về điện, B. báo động về cơ). Chương VIII "Xử lý các tình huống khẩn cấp" gồm Điều 196–204; Điều 196 chỉ là định nghĩa, không phải sự cố. Ứng với khoảng 115 sự cố.
- Điều trong Chương VII theo khung a) Hiện tượng, b) Nguyên nhân, c) Xử lý. Điều trong Chương VIII chỉ có các bước đánh số, không có a/b/c.
- Đầu mỗi nhóm có đoạn mô tả trình tự tự động (ví dụ nhóm III: "Bộ điều tốc dừng nhanh bằng van EV14; cánh hướng đóng hoàn toàn thì cắt 901 (902), cắt FCB"). Đoạn này gắn vào mục "Diễn biến tự động của nhóm" cho mọi sự cố trong nhóm.
- Điều 98 có bảng mã lỗi nặng hệ thống kích từ (ví dụ "5 Loss of exc. trip"). Khi tách chữ, bảng bị vỡ thành từng dòng; AI phải ghép lại thành từng mã lỗi và đưa vào Tín hiệu báo động để tìm được.
- Tìm kiếm chạy ngay trên điện thoại, không cần máy chủ, nhờ toàn bộ sự cố đã duyệt được lưu sẵn trong máy (khoảng 115 sự cố, vài trăm KB, cộng file PDF 4,4 MB).
- Mã QR chứa địa chỉ ứng dụng kèm tổ máy và hệ thống. Camera điện thoại mở địa chỉ đó; nếu ứng dụng đã được lưu vào máy thì mở được cả khi không có mạng.

### Đã thống nhất với người dùng
- Ngưỡng ghi theo nhà máy (ví dụ Điều 112 "ĐN3(55oC), ĐN4(70 oC)") giữ nguyên văn cả hai giá trị.
- Lời các bước giữ nguyên văn quy trình, chỉ tách dòng và đánh số.
- Lưu ý an toàn chỉ hiện khi quy trình có, hoặc khi người biên soạn bổ sung (ghi rõ "Bổ sung, không có trong quy trình gốc").
- Máy biến áp chính tính theo từng tổ máy.
- Điều có bước làm chung xen sau bước có điều kiện (Điều 169, 197) không chia Xử lý ngay / Xử lý tiếp theo.
- Máy chạy ứng dụng trong nhà máy ra được Internet, AI đọc PDF ngay trên máy đó. Đơn vị cần cho phép gửi nội dung quy trình tới dịch vụ AI.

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

## Giai đoạn
### GĐ1. Tra cứu và biên soạn tay
- Chức năng: F1, F2, F3, F4, F5, F6, F7
- Hoàn thành khi: C1, C2, C3, C4, C5, C6, C7, C8, C9, C10

### GĐ2. AI soạn nháp từ quy trình PDF
- Chức năng: F8, F9
- Hoàn thành khi: C11, C12, C13, C14

### GĐ3. Dùng không mạng trên điện thoại và mã QR
- Chức năng: F10, F11
- Hoàn thành khi: C15, C16, C17

## Để sau
- Đánh dấu sự cố hay gặp.
- Ghi nhận các lần sự cố thực tế để rút kinh nghiệm.
- Tài khoản riêng cho từng người, phân quyền.
- Tra cứu các phần vận hành (Chương III–VI: khởi động, dừng máy, vận hành phụ dịch), thông số kỹ thuật (Chương II), phụ lục sơ đồ.
- Khi có quy trình lần ban hành mới: so sánh với lần cũ và chỉ ra sự cố nào thay đổi.
