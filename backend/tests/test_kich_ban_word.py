"""GĐ28: nhập file Word mẫu soạn kịch bản (F135–F137, C147–C150). Không dùng AI."""
import io
import zipfile
from pathlib import Path

FX = Path(__file__).parent / "fixtures"
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
TEN = "Trip MC 271 không thành công (50BF)"


def gui(bs, data: bytes, ten="kich-ban-50bf.docx"):
    return bs.post("/api/bien-soan/kich-ban/tu-word", files={"file": (ten, data, DOCX)})


def doc(ten: str) -> bytes:
    return (FX / ten).read_bytes()


def sua_xml(data: bytes, cu: str, moi: str, lan: int = 1) -> bytes:
    """Đổi lần xuất hiện thứ `lan` của chữ `cu` trong nội dung file Word"""
    vao, ra = zipfile.ZipFile(io.BytesIO(data)), io.BytesIO()
    with zipfile.ZipFile(ra, "w", zipfile.ZIP_DEFLATED) as z:
        for f in vao.infolist():
            b = vao.read(f.filename)
            if f.filename == "word/document.xml":
                s = b.decode("utf-8")
                i = -1
                for _ in range(lan):
                    i = s.index(cu, i + 1)
                b = (s[:i] + moi + s[i + len(cu):]).encode("utf-8")
            z.writestr(f, b)
    return ra.getvalue()


def test_c147_tai_file_mau(client):
    r = client.get("/api/mau-soan-kich-ban.docx")
    assert r.status_code == 200 and r.content[:2] == b"PK"
    assert "Mau-soan-kich-ban-dien-tap.docx" in r.headers["content-disposition"]


def test_c148_doc_file_dien_dung_mau(bs):
    r = gui(bs, doc("mau_word_dien.docx"))
    assert r.status_code == 200, r.text
    x = r.json()
    kb = x["kichBan"]
    assert x["loi"] == []
    # tên trùng với kịch bản mẫu đã có trong kho: ghi chú vàng
    assert x["ghiChuKhac"] == [f"Tên «{TEN}» trùng với kịch bản đã có trong kho. Đổi tên trước khi Lưu."]
    assert kb["ten"] == TEN and kb["nhom"] == 2 and kb["thoiGianChuan"] == 20
    assert kb["banDau"]["mayPhat"] == {"H1": "chay", "H2": "chay"} and kb["banDau"]["so"] == {"H1.P": 170, "H2.P": 170}
    assert kb["banDau"]["tt"]["273"] == "dong" and kb["banDau"]["tt"]["271-15"] == "mo"
    assert [m["t"] for m in kb["dienBien"]] == [3, 4, 8, 10]
    m4 = kb["dienBien"][1]
    assert m4["coi"] is True and m4["doi"] == {"273": "mo", "274": "mo", "901": "mo", "QFB1": "mo", "FCB1": "mo"}
    assert {"tu": "REC670", "co": "BFP TRBU"} in m4["co"] and "APR6 (CB271) BFR TRIPPED" in m4["canhBao"]
    assert kb["dienBien"][2]["so"] == {"H1.P": 0} and kb["dienBien"][2]["mayPhat"] == {"H1": "su-co"}
    assert len(kb["truongHop"]) == 3 and len(kb["mucKiemTra"]) == 4 and len(kb["hanhDong"]) == 6
    th1, th2, th3 = kb["truongHop"]
    assert th1["nhomTH"] == "A" and th3["nhomTH"] == "B" and th1["boQuaLD"] == ["271-1", "271-4"]
    assert len(th1["buoc"]) == 11 and th1["buoc"][2] == {"tb": "271-1", "tt": "mo", "nguon": "mục 4.1, Bước 5"}
    assert len(th2["buoc"]) == 11 and len(th3["buoc"]) == 8
    assert [m["t"] for m in th3["dienBien"]] == [1, 2] and th3["dienBien"][1]["co"] == [{"tu": "REC670", "co": "SF6 cấp 2"}]
    kt = kb["mucKiemTra"][2]
    assert kt["phut"] == 5 and kt["can"] == ["th3"] and kt["ketQua"]["th3"].startswith("Giảm mạnh")
    assert kb["mucKiemTra"][3]["can"] == []

    # Lưu (đổi tên cho khỏi trùng) rồi tập được, làm đúng thì đủ điểm
    kb["ten"] = "Trip MC 271 không thành công (50BF) – từ Word"
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": kb})
    assert r.status_code == 200, r.text
    ma = r.json()["id"]
    moi = bs.get(f"/api/mo-phong/kich-ban/{ma}").json()
    th = moi["truongHop"][0]
    log = [{"s": 10, "loai": "nn", "th": th["id"], "text": ""}] + [
        {"s": 20 + i, "loai": "hd", "hd": b["hd"], "text": ""} if "hd" in b else {"s": 20 + i, "loai": "tt", "tb": b["tb"], "tt": b["tt"], "text": ""}
        for i, b in enumerate(th["buoc"])]
    nv = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": "Người thử"}).json()
    kq = bs.post("/api/dien-tap/nop", json={"nhanVien": nv["id"], "cap": "hoc", "kichBan": ma, "truongHop": th["id"],
                                            "nhatKy": log, "tongGiay": 60}).json()["ketQua"]
    assert kq["nguyenNhan"] == 30 and kq["hanhDong"] == 70
    # chưa lưu thì không có gì vào kho: đọc file không tạo kịch bản
    assert len([k for k in bs.get("/api/mo-phong/kich-ban").json()["kichBan"] if k["ten"].startswith("Trip MC 271")]) == 2


def test_c149_o_sai_ghi_chu_vang(bs):
    r = gui(bs, doc("mau_word_loi.docx"))
    assert r.status_code == 200, r.text
    x = r.json()
    g = x["ghiChuKhac"]
    assert "Phần 3, giây 4: thiết bị «275» không có trên sơ đồ" in g
    assert "Phần 7, TH2, bước 2: hành động «Gọi điện hỏi trưởng ca» không có ở phần 6" in g
    assert "Phần 6, cột TH2: số thứ tự hành động khác các bước ở phần 7, lấy theo phần 7" in g
    kb = x["kichBan"]
    assert "275" not in kb["dienBien"][1]["doi"] and len(kb["truongHop"][1]["buoc"]) == 10
    assert x["loi"] == []


def test_f137_dong_vi_du_bi_sua_va_cot_th_thua(bs):
    data = doc("mau_word_dien.docx")
    # dòng ví dụ nền xám (lần xuất hiện đầu) bị sửa: không lấy, ghi chú vàng
    data = sua_xml(data, "RED670 tác động, gửi lệnh cắt MC 271", "RED670 tác động (đã sửa)", 1)
    # cột Kết quả TH4 ở phần 5 nhưng phần 4 không có TH4
    data = sua_xml(data, "Kết quả TH3", "Kết quả TH4", 1)
    x = gui(bs, data).json()
    assert "Phần 3: dòng ví dụ (nền xám) đã bị sửa, không lấy. Điền vào dòng trắng." in x["ghiChuKhac"]
    assert "Phần 5: có cột Kết quả TH4 nhưng phần 4 không có TH4" in x["ghiChuKhac"]
    assert x["kichBan"]["dienBien"][0]["canhBao"][0] == "RED670 tác động, gửi lệnh cắt MC 271"


def test_f137_khong_co_bang_phan7_lay_theo_phan6(bs):
    data = doc("mau_word_dien.docx")
    data = sua_xml(data, "TH3: Áp lực khí SF6 giảm thấp cấp 2", "Ghi chú TH ba", 1)  # bảng TH3 không còn đoạn tiêu đề
    x = gui(bs, data).json()
    th3 = x["kichBan"]["truongHop"][2]
    assert [b["hd"] for b in th3["buoc"]] == ["hd1", "hd3", "hd5", "hd6"]
    assert any(g.startswith("Phần 7 không có các bước của TH3") for g in x["ghiChuKhac"])


def test_c150_file_khong_dung_mau(bs):
    # file .doc kiểu cũ
    r = gui(bs, b"\xd0\xcf\x11\xe0 cu", "kich-ban.doc")
    assert r.status_code == 400 and r.json()["detail"] == "File .doc là dạng Word cũ. Hãy mở bằng Word và lưu lại dạng .docx"
    # file Word khác (không có tiêu đề mẫu)
    data = sua_xml(doc("mau_word_dien.docx"), "MẪU SOẠN KỊCH BẢN DIỄN TẬP SỰ CỐ", "BIÊN BẢN HỌP", 1)
    r = gui(bs, data, "bien-ban-hop.docx")
    assert r.status_code == 400 and r.json()["detail"] == "File Word không đúng mẫu soạn kịch bản"
    # không phải file Word
    r = gui(bs, b"khong phai word", "x.docx")
    assert r.status_code == 400 and r.json()["detail"] == "File Word không đúng mẫu soạn kịch bản"
    # file mẫu trống: đúng mẫu, mở được biểu mẫu (lỗi thiếu nội dung báo khi Lưu)
    r = gui(bs, (Path(__file__).parents[2] / "docs" / "Mau-soan-kich-ban-dien-tap.docx").read_bytes(), "Mau.docx")
    assert r.status_code == 200 and "Thiếu tên kịch bản" in r.json()["loi"]
