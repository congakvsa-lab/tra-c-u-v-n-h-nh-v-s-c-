"""GĐ3: Lưu trữ và tra cứu báo cáo sự cố (C18–C25). File thử được tạo ngay trong test, theo nội dung báo cáo mẫu 232M."""
import io
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import pymupdf as fitz
import pytest

from app import bao_cao as bc

DONG_MAU = [
    "TỔNG CÔNG TY PHÁT ĐIỆN 1", "CÔNG TY THỦY ĐIỆN ĐỒNG NAI", "Số: /KT",
    "V/v báo cáo sự cố đo đếm điện năng", "điểm đo 232M – NMTĐ Đồng Nai 4",
    "CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", "Lâm Đồng, ngày tháng 10 năm 2025",
    "BÁO CÁO SỰ CỐ ĐO ĐẾM ĐIỆN NĂNG ĐIỂM ĐO 232M", "NMTĐ ĐỒNG NAI 4",
    "Thời điểm xuất hiện sự cố: Từ 15h30 ngày 22/9/2025 đến 01h30 ngày 29/9/2025.",
    "Phần tử bị sự cố : Công tơ 232M – NMTĐ Đồng Nai 4",
    "1. Tình hình vận hành thiết bị trước sự cố:",
    "Tổ máy H1 – NMTĐ Đồng Nai 4 đang vận hành theo yêu cầu của hệ thống.",
    "Tổ máy H2 – NMTĐ Đồng Nai 4 đang tiểu tu.",
    "4. Đánh giá sơ bộ Nguyên nhân sự cố:",
    "Cầu chì cấp nguồn cho công tơ 232M – NMTĐ Đồng Nai 4 không vận hành đúng trạng thái (bị OFF) khi tái lập MBA T2.",
    "Số: 1237/KT Lâm Đồng, ngày 07 tháng 10 năm 2025",
]
TEN_MAU = "Báo cáo sự cố đo đếm điện năng điểm đo 232M – NMTĐ Đồng Nai 4"


_PDF_CACHE: dict = {}


def pdf_mau(dong=DONG_MAU) -> bytes:
    """Cùng nội dung thì trả đúng cùng một file (PDF mới tạo mỗi lần mang mã khác nhau)"""
    key = tuple(dong)
    if key not in _PDF_CACHE:
        _PDF_CACHE[key] = _tao_pdf(dong)
    return _PDF_CACHE[key]


def _tao_pdf(dong) -> bytes:
    doc = fitz.open()
    doc.new_page().insert_htmlbox(fitz.Rect(40, 40, 560, 800), "".join(f"<p>{escape(d)}</p>" for d in dong))
    doc.new_page()
    doc.new_page()
    data = doc.tobytes()
    doc.close()
    return data


def docx_mau(dong=DONG_MAU) -> bytes:
    """File Word tối giản: các đoạn chữ và một bảng"""
    p = "".join(f"<w:p><w:r><w:t xml:space=\"preserve\">{escape(d)}</w:t></w:r></w:p>" for d in dong)
    o = lambda t: f"<w:tc><w:p><w:r><w:t>{escape(t)}</w:t></w:r></w:p></w:tc>"  # noqa: E731
    bang = f"<w:tbl><w:tr>{o('Điểm đo')}{o('Chu kỳ 32')}</w:tr><w:tr>{o('DN4_232B')}{o('19.200')}</w:tr></w:tbl>"
    doc = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
           '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
           f"<w:body>{p}{bang}</w:body></w:document>")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        z.writestr("[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
                   '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
                   '<Default Extension="xml" ContentType="application/xml"/>'
                   '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
        z.writestr("_rels/.rels", '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
                   '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>')
        z.writestr("word/document.xml", doc)
    return buf.getvalue()


def tai(client, *files):
    r = client.post("/api/bao-cao", files=[("files", f) for f in files])
    assert r.status_code == 200, r.text
    return r.json()["ketQua"]


def tim(client, q):
    return client.get("/api/bao-cao/tim", params={"q": q}).json()["ketQua"]


PDF = ("20251007_KT_Bao cao 232M.pdf",)


@pytest.fixture
def pdf232(client):
    k = tai(client, (PDF[0], pdf_mau(), "application/pdf"))[0]
    assert k["trangThai"] == "da-luu", k
    return k["baoCao"]


def test_c18_doc_thong_tin_pdf(pdf232):
    b = pdf232
    assert b["ten"] == TEN_MAU
    assert b["soVanBan"] == "1237/KT"
    assert b["ngayBaoCao"] == "07/10/2025"
    assert b["ngayXayRa"] == "22/09/2025"
    assert b["thietBi"] == "Công tơ 232M – NMTĐ Đồng Nai 4"
    assert b["nhaMay"] == "ĐN4"
    # điểm đo 232M thuộc trạm phân phối; đã có ngày và phân hệ nên không thiếu thông tin dù chưa rõ tổ máy
    assert b["toMay"] == [] and b["phanHe"] == ["tram"] and b["canBoSung"] is False
    assert b["loai"] == "pdf" and b["soTrang"] == 3


def test_c19_bo_sung_to_may_va_loc(client, pdf232):
    sua = {"ten": pdf232["ten"], "soVanBan": "1237/KT", "ngayBaoCao": "07/10/2025", "ngayXayRa": "22/09/2025",
           "thietBi": pdf232["thietBi"], "toMay": ["dn4-h1"]}
    r = client.put(f"/api/bao-cao/{pdf232['id']}", json=sua)
    assert r.status_code == 200, r.text
    assert r.json()["canBoSung"] is False
    ds = client.get("/api/bao-cao").json()
    b = next(x for x in ds if x["id"] == pdf232["id"])
    # lọc theo năm, tháng làm trên màn hình từ ngày xảy ra; ở đây kiểm tra dữ liệu đủ để lọc
    assert b["ngayXayRa"].endswith("/09/2025") and "dn4-h1" in b["toMay"]
    assert client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "toMay": ["h9"]}).status_code == 400
    assert client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "ngayXayRa": "31/02/2025"}).status_code == 400
    # chọn "Trạm 220kV" và "Khác" cùng lúc, lưu theo đúng thứ tự trên màn hình
    r = client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "toMay": ["khac", "chung"]})
    assert r.status_code == 200, r.text
    assert r.json()["toMay"] == ["chung", "khac"]


def test_c20_tim_theo_noi_dung(client, pdf232):
    assert tim(client, "cau chi") == [pdf232["id"]]
    assert tim(client, "Cầu chì cấp nguồn") == [pdf232["id"]]
    assert tim(client, "232M") == [pdf232["id"]]
    assert tim(client, "may cat 901") == []


def test_c21_tai_ban_goc_dung_file(client, pdf232):
    goc = pdf_mau()
    r = client.get(f"/api/bao-cao/{pdf232['id']}/file", params={"tai": 1})
    assert r.status_code == 200
    assert r.content == goc
    assert "attachment" in r.headers["content-disposition"] and "232M.pdf" in r.headers["content-disposition"]
    assert "inline" in client.get(f"/api/bao-cao/{pdf232['id']}/file").headers["content-disposition"]


def test_c22_trung_file(client, pdf232):
    k = tai(client, ("ten-khac.pdf", pdf_mau(), "application/pdf"), ("moi.docx", docx_mau(), "application/octet-stream"))
    assert k[0]["trangThai"] == "trung" and TEN_MAU in k[0]["lyDo"] and k[0]["id"] == pdf232["id"]
    assert k[1]["trangThai"] == "da-luu"  # file khác trong cùng lượt vẫn lưu
    assert len(client.get("/api/bao-cao").json()) == 2


def test_c23_c24_word_doc_xem_xoa(client, pdf232):
    k = tai(client, ("Bao cao 232M.docx", docx_mau(), "application/vnd.openxmlformats-officedocument.wordprocessingml.document"))[0]
    assert k["trangThai"] == "da-luu", k
    b = k["baoCao"]
    assert (b["ten"], b["soVanBan"], b["ngayXayRa"], b["thietBi"], b["nhaMay"], b["loai"]) == \
        (TEN_MAU, "1237/KT", "22/09/2025", "Công tơ 232M – NMTĐ Đồng Nai 4", "ĐN4", "docx")
    chi_tiet = client.get(f"/api/bao-cao/{b['id']}").json()
    assert "<table>" in chi_tiet["html"] and "DN4_232B" in chi_tiet["html"] and "Cầu chì cấp nguồn" in chi_tiet["html"]
    assert sorted(tim(client, "cau chi")) == sorted([pdf232["id"], b["id"]])
    r = client.get(f"/api/bao-cao/{b['id']}/file", params={"tai": 1})
    assert r.content == docx_mau() and ".docx" in r.headers["content-disposition"]
    # C24: xóa hẳn — chỉ người đã nhập mã PIN biên soạn mới xóa được
    assert client.delete(f"/api/bao-cao/{b['id']}").status_code == 401
    assert client.get(f"/api/bao-cao/{b['id']}").status_code == 200
    client.headers["X-Phien"] = client.post("/api/pin", json={"pin": "1234"}).json()["token"]
    assert client.delete(f"/api/bao-cao/{b['id']}").status_code == 200
    assert tim(client, "cau chi") == [pdf232["id"]]
    assert client.get(f"/api/bao-cao/{b['id']}").status_code == 404
    assert client.get(f"/api/bao-cao/{b['id']}/file").status_code == 404


def test_c25_khong_nhan_doc_cu_va_anh(client):
    k = tai(client, ("cu.doc", b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1" + b"0" * 100, "application/msword"),
            ("anh.jpg", b"\xff\xd8\xff\xe0" + b"0" * 100, "image/jpeg"))
    assert k[0]["trangThai"] == "khong-nhan" and ".docx" in k[0]["lyDo"]
    assert k[1]["trangThai"] == "khong-nhan" and "PDF hoặc Word" in k[1]["lyDo"]
    assert client.get("/api/bao-cao").json() == []


def test_r9_qua_30mb():
    with pytest.raises(bc.KhongNhan, match="30 MB"):
        bc.doc_file(b"%PDF" + b"0" * (30 * 1024 * 1024), "lon.pdf")


def test_r10_ban_scan_khong_co_chu(client):
    doc = fitz.open()
    doc.new_page().draw_rect(fitz.Rect(50, 50, 300, 300), color=(0, 0, 0), fill=(0.5, 0.5, 0.5))
    k = tai(client, ("Bao cao MBA T2 (ban scan).pdf", doc.tobytes(), "application/pdf"))[0]
    b = k["baoCao"]
    assert k["trangThai"] == "da-luu" and b["coChu"] is False
    assert b["ten"] == "Bao cao MBA T2 (ban scan)" and b["ngayXayRa"] is None and b["canBoSung"] is True


def test_doan_to_may_khi_ghi_ro():
    tt = bc.doc_thong_tin("Phần tử bị sự cố: Máy cắt 901 tổ máy H1 – NMTĐ Đồng Nai 3\n", "x.pdf")
    assert (tt.nha_may, tt.to_may) == ("ĐN3", ["dn3-h1"])
    # thân báo cáo nhắc cả H1 và H2: không đoán
    assert bc.doc_thong_tin(DONG_MAU and "\n".join(DONG_MAU), "x.pdf").to_may == []


def test_ten_lay_tieu_de_khi_khong_co_vv():
    chu = "\n".join(d for d in DONG_MAU if not d.startswith(("V/v", "điểm đo")))
    assert bc.doc_thong_tin(chu, "x.pdf").ten == "Báo cáo sự cố đo đếm điện năng điểm đo 232M NMTĐ Đồng Nai 4"


MAU_THAT = Path(__file__).resolve().parents[2] / "samples" / "bao-cao"


@pytest.mark.skipif(not MAU_THAT.is_dir(), reason="Không có file báo cáo mẫu")
def test_file_mau_that():
    f = next(MAU_THAT.glob("*.pdf"))
    d = bc.doc_file(f.read_bytes(), f.name)
    tt = bc.doc_thong_tin(d.chu, f.name)
    assert (tt.ten, tt.so_van_ban, str(tt.ngay_xay_ra), tt.thiet_bi, tt.nha_may, tt.to_may) == \
        (TEN_MAU, "1237/KT", "2025-09-22", "Công tơ 232M – NMTĐ Đồng Nai 4", "ĐN4", [])


def test_tieu_de_hai_dong_ve_viec():
    """Báo cáo viết 'BÁO CÁO' rồi dòng 'Về việc …': tên lấy đủ; ngày báo cáo là ngày ký, không phải ngày sự cố"""
    chu = "\n".join([
        "TỔNG CÔNG TY PHÁT ĐIỆN 1", "Số:      /BC-TĐĐN", "Lâm Đồng, ngày      tháng 09 năm 2025",
        "BÁO CÁO ", "Về việc sự cố máy biến áp TD91 NMTĐ Đồng Nai 3 ", "Kính gửi: Tổng công ty Phát điện 1 ",
        "Thời điểm xuất hiện sự cố: 14h08 ngày 17 tháng 09 năm 2025. ", "Phần tử bị sự cố ", "         : Máy biến áp tự dùng TD91 ",
        "Số: 957/BC-TĐĐN", "Lâm Đồng, ngày 18 tháng 9 năm 2025",
    ])
    tt = bc.doc_thong_tin(chu, "x.pdf")
    assert tt.ten == "Báo cáo về việc sự cố máy biến áp TD91 NMTĐ Đồng Nai 3"
    assert (str(tt.ngay_xay_ra), str(tt.ngay_bao_cao)) == ("2025-09-17", "2025-09-18")
    assert (tt.so_van_ban, tt.thiet_bi, tt.nha_may) == ("957/BC-TĐĐN", "Máy biến áp tự dùng TD91", "ĐN3")


def test_vv_xuong_dong_bat_dau_bang_so():
    chu = "V/v báo cáo sự cố Trip máy cắt 271, \n273 Đồng Nai 3 ngày 16/5/2024. \nCỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM \n"
    assert bc.doc_thong_tin(chu, "x.pdf").ten == "Báo cáo sự cố Trip máy cắt 271, 273 Đồng Nai 3 ngày 16/5/2024"


def test_mau_pxvh_thoi_gian_dia_diem_va_tieu_de_ngoac():
    """Mẫu BM-QT-VH-09-02: tên trong ngoặc dưới 'BÁO CÁO'; ngày sự cố ở dòng sau '1. Thời gian, địa điểm:'"""
    chu = "\n".join([
        "PHÂN XƯỞNG VẬN HÀNH ", "Số:     /BC-PXVH ", "Lâm Đồng, ngày 17 tháng 05 năm 2024 ", " ",
        "BÁO CÁO  ", "(Sự cố bật máy cắt 271, 273 trạm 220k Nhà máy Đồng Nai 3)  ", " ",
        "A. Quá trình phát hiện và xử lý sự cố: ", "1. Thời gian, địa điểm: ",
        "08 giờ 08 phút ngày 16/05/2024 tại Nhà máy thủy điện Đồng Nai 3. ", "Số: 57/VHDN3",
    ])
    tt = bc.doc_thong_tin(chu, "x.pdf")
    assert tt.ten == "Báo cáo sự cố bật máy cắt 271, 273 trạm 220k Nhà máy Đồng Nai 3"
    assert (str(tt.ngay_xay_ra), str(tt.ngay_bao_cao), tt.so_van_ban) == ("2024-05-16", "2024-05-17", "57/VHDN3")


def test_khong_co_ngay_su_co_thi_lay_ngay_bao_cao():
    chu = "Bảo Lộc, ngày 17 tháng 05 năm 2024\nBÁO CÁO\nNội dung không ghi thời điểm sự cố.\n"
    tt = bc.doc_thong_tin(chu, "x.pdf")
    assert str(tt.ngay_xay_ra) == str(tt.ngay_bao_cao) == "2024-05-17"


def test_phan_he_sua_va_thieu_thong_tin(client, pdf232):
    sua = {"ten": pdf232["ten"], "ngayXayRa": "22/09/2025", "toMay": [], "phanHe": ["dap-tran", "tram"]}
    r = client.put(f"/api/bao-cao/{pdf232['id']}", json=sua)
    assert r.status_code == 200, r.text
    assert r.json()["phanHe"] == ["tram", "dap-tran"]
    assert client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "phanHe": ["nha-may"]}).status_code == 400
    # bỏ hết phân hệ thì thành thiếu thông tin
    assert client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "phanHe": []}).json()["canBoSung"] is True
    # không gửi phân hệ thì giữ nguyên
    client.put(f"/api/bao-cao/{pdf232['id']}", json={**sua, "phanHe": ["chung"]})
    r = client.put(f"/api/bao-cao/{pdf232['id']}", json={k: v for k, v in sua.items() if k != "phanHe"})
    assert r.json()["phanHe"] == ["chung"]


def test_doan_phan_he():
    d = bc.doan_phan_he
    assert d("Báo cáo sự cố Trip máy cắt 271, 273 Đồng Nai 3", None) == ["tram"]
    assert d("Bao cao su co MBA tu dung TD91 DN3", None) == ["chung"]
    assert d("Báo cáo sự cố cháy tu C41", "Hệ thống đường dây tự dùng 22kV Đồng Nai 4") == ["chung"]
    assert d("Bao cao XLSC May phat Diesel NM DN3", None) == ["chung"]
    assert d("Bao cao su co dung to may H2 DN3", None) == ["to-may"]
    assert d("cv 315 Su co cau truc chan de Dap tran DN4", None) == ["dap-tran"]
    # tên không nói gì: theo tổ máy đã chọn, rồi theo đầu nội dung
    assert d("Báo cáo", None, "", ["dn3-h1"]) == ["to-may"]
    assert d("Báo cáo", None, "Sự cố đường dây 274 Đồng Nai 4") == ["tram"]
    assert d("Phan tich su co", None) == []
