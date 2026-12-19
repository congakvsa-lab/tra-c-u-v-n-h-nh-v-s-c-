def test_ready_dn3(client):
    r = client.get("/api/tin-hieu", params={"nhaMay": "dn3", "loai": "ready"})
    assert r.status_code == 200
    d = r.json()
    assert d["nhaMay"] == "Nhà máy Đồng Nai 3" and d["loai"] == "Ready tổ máy"
    assert d["nguon"] == "Nhà máy Đồng Nai 3. Ready.pdf"
    assert len(d["dong"]) == 118
    dau = d["dong"][0]
    assert dau["tt"] == 1 and dau["tinHieu"] == "GCB open"
    assert dau["viTri"] == "TỦ LCU1(2)-1 terminal TB-A3\ntách chân 24" and dau["ma"] == "S044"
    # tên dài bị che trong ô của bản gốc vẫn được lấy đủ
    assert [x for x in d["dong"] if x["tt"] == 37][0]["tinHieu"] == "Thrust beraing oil tank oil level high"
    tt = [x["tt"] for x in d["dong"]]
    assert 46 not in tt and tt[-1] == 121
    assert d["dong"][2]["tinHieu"] == "Breaker Control voltage failed (Close/Trip I)"
    g = [x for x in d["dong"] if x["tt"] == 72][0]
    assert g["tinHieu"] == "87G action"


def test_chua_co_du_lieu(client):
    d = client.get("/api/tin-hieu", params={"nhaMay": "dn4", "loai": "trip"}).json()
    assert d["loai"] == "TRIP tổ máy" and d["dong"] == [] and d["nguon"] is None


def test_muc_khong_co(client):
    assert client.get("/api/tin-hieu", params={"nhaMay": "dn5", "loai": "ready"}).status_code == 404


import os  # noqa: E402

import pymupdf  # noqa: E402
import pytest  # noqa: E402

# chữ tiếng Việt có dấu cần một font đủ chữ; máy không có thì bỏ qua các bài thử nạp PDF
FONT = next((f for f in ("C:/Windows/Fonts/arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf") if os.path.exists(f)), None)

DN3 = {"nhaMay": "dn3", "loai": "ready"}


def _pdf_bang(hang: list[list[str]], trang2: list[list[str]] | None = None) -> bytes:
    """PDF có một bảng kẻ ô (hàng đầu là tiêu đề), để thử nạp bảng tín hiệu; trang2 là phần tiếp theo không có tiêu đề"""
    doc = pymupdf.open()
    xs = [40, 80, 260, 320, 520, 700, 780]
    y0, h = 40, 30
    for bang in [hang] + ([trang2] if trang2 else []):
        p = doc.new_page(width=842, height=595)
        p.insert_font(fontname="vn", fontfile=FONT)
        for i, r in enumerate(bang):
            y = y0 + i * h
            for j, ch in enumerate(r):
                p.insert_textbox(pymupdf.Rect(xs[j] + 2, y + 2, xs[j + 1] - 2, y + h - 2), ch, fontsize=8, fontname="vn")
        for i in range(len(bang) + 1):
            p.draw_line((xs[0], y0 + i * h), (xs[-1], y0 + i * h))
        for x in xs:
            p.draw_line((x, y0), (x, y0 + len(bang) * h))
    data = doc.tobytes()
    doc.close()
    return data


def test_them_sua_xoa_can_pin(client):
    body = {**DN3, "tt": 200, "tinHieu": "Thử tín hiệu", "trangThai": "Not", "chuThich": "", "viTri": "TỦ A\ntách chân 1", "ma": "X999"}
    assert client.post("/api/bien-soan/tin-hieu", json=body).status_code == 401


def test_them_sua_xoa(bs):
    body = {**DN3, "tt": 200, "tinHieu": "  Thử tín hiệu ", "trangThai": "Not", "chuThich": "Ghi chú", "viTri": "TỦ A\n\ntách chân 1 ", "ma": "X999"}
    r = bs.post("/api/bien-soan/tin-hieu", json=body)
    assert r.status_code == 200, r.text
    d = r.json()
    assert (d["tinHieu"], d["viTri"], d["ma"]) == ("Thử tín hiệu", "TỦ A\ntách chân 1", "X999")
    ds = bs.get("/api/tin-hieu", params=DN3).json()["dong"]
    assert len(ds) == 119 and ds[-1]["tt"] == 200
    # trùng số TT trong cùng bảng thì báo
    r2 = bs.post("/api/bien-soan/tin-hieu", json={**body, "tinHieu": "Khác"})
    assert r2.status_code == 400 and "200" in r2.json()["detail"]
    # sửa
    r3 = bs.put(f"/api/bien-soan/tin-hieu/{d['id']}", json={**body, "tt": 5, "tinHieu": "Đã sửa"})
    assert r3.status_code == 400  # TT 5 đã có
    r3 = bs.put(f"/api/bien-soan/tin-hieu/{d['id']}", json={**body, "tinHieu": "Đã sửa"})
    assert r3.json()["tinHieu"] == "Đã sửa"
    # xóa
    assert bs.delete(f"/api/bien-soan/tin-hieu/{d['id']}").status_code == 200
    assert len(bs.get("/api/tin-hieu", params=DN3).json()["dong"]) == 118


def test_sua_nguon(bs):
    assert bs.put("/api/bien-soan/tin-hieu-nguon", json={"nhaMay": "dn4", "loai": "trip", "nguon": "TRIP ĐN4.pdf"}).status_code == 200
    assert bs.get("/api/tin-hieu", params={"nhaMay": "dn4", "loai": "trip"}).json()["nguon"] == "TRIP ĐN4.pdf"


@pytest.mark.skipif(not FONT, reason="không có font tiếng Việt")
def test_nap_pdf(bs):
    pdf = _pdf_bang([
        ["TT", "TÍN HIỆU ĐÁP ỨNG", "TRẠNG THÁI", "CHÚ THÍCH", "VỊ TRÍ LÀM", "Mã"],
        ["1", "GCB trip ( test)", "Not", "Máy cắt cắt", "TỦ LCU1-1 teminal TB-A1\ntách chân 2", "S001"],
        ["2", "87G action", "Not", "Tín hiệu bảo vệ so lệch", "", ""],
    ])
    r = bs.post("/api/bien-soan/tin-hieu-nap", data={"nhaMay": "dn4", "loai": "trip"}, files={"file": ("TRIP ĐN4.pdf", pdf, "application/pdf")})
    assert r.status_code == 200, r.text
    assert r.json()["soDong"] == 2
    d = bs.get("/api/tin-hieu", params={"nhaMay": "dn4", "loai": "trip"}).json()
    assert d["nguon"] == "TRIP ĐN4.pdf"
    assert [(x["tt"], x["tinHieu"], x["trangThai"], x["ma"]) for x in d["dong"]] == [(1, "GCB trip (test)", "Not", "S001"), (2, "87G action", "Not", "")]
    assert d["dong"][0]["viTri"] == "TỦ LCU1-1 terminal TB-A1\ntách chân 2"
    # nạp lại thì thay toàn bộ, bảng khác không đổi
    r = bs.post("/api/bien-soan/tin-hieu-nap", data={"nhaMay": "dn4", "loai": "trip"}, files={"file": ("x.pdf", _pdf_bang([["TT", "TÍN HIỆU ĐÁP ỨNG", "TRẠNG THÁI", "CHÚ THÍCH", "VỊ TRÍ LÀM", "Mã"], ["9", "Một dòng", "", "", "", ""]]), "application/pdf")})
    assert r.json()["soDong"] == 1
    assert len(bs.get("/api/tin-hieu", params=DN3).json()["dong"]) == 118


def test_nap_pdf_loi(bs):
    r = bs.post("/api/bien-soan/tin-hieu-nap", data=DN3, files={"file": ("a.txt", b"hello", "text/plain")})
    assert r.status_code == 400
    doc = pymupdf.open(); doc.new_page().insert_text((72, 72), "Không có bảng"); data = doc.tobytes()
    r = bs.post("/api/bien-soan/tin-hieu-nap", data=DN3, files={"file": ("b.pdf", data, "application/pdf")})
    assert r.status_code == 400 and "Không tìm thấy bảng" in r.json()["detail"]
    assert len(bs.get("/api/tin-hieu", params=DN3).json()["dong"]) == 118


def test_xem_truoc_nap(bs):
    if not FONT:
        pytest.skip("không có font")
    # bảng hiện có: TT 1 (sẽ đổi), TT 2 (giữ nguyên), TT 9 (sẽ mất)
    for tt, ten, vt in [(1, "GCB cũ", "TỦ A"), (2, "Same", "TỦ B"), (9, "Bỏ đi", "")]:
        assert bs.post("/api/bien-soan/tin-hieu", json={"nhaMay": "dn4", "loai": "phu-dich", "tt": tt, "tinHieu": ten,
                                                         "trangThai": "", "chuThich": "", "viTri": vt, "ma": ""}).status_code == 200
    pdf = _pdf_bang([
        ["TT", "TÍN HIỆU ĐÁP ỨNG", "TRẠNG THÁI", "CHÚ THÍCH", "VỊ TRÍ LÀM", "MÃ"],
        ["1", "GCB mới", "", "", "TỦ A", ""],
        ["2", "Same", "", "", "TỦ B", ""],
        ["3", "Thêm vào", "", "", "", ""],
    ])
    r = bs.post("/api/bien-soan/tin-hieu-nap-xem", data={"nhaMay": "dn4", "loai": "phu-dich"},
                files={"file": ("x.pdf", pdf, "application/pdf")})
    assert r.status_code == 200, r.text
    x = r.json()
    assert x["soDong"] == 3 and x["giuNguyen"] == 1
    assert [d["tt"] for d in x["them"]] == [3]
    assert [(d["tt"], d["cot"]) for d in x["sua"]] == [(1, ["tinHieu"])]
    assert [d["tinHieu"] for d in x["xoa"]] == ["Bỏ đi"]
    # xem trước không lưu gì
    assert len(bs.get("/api/tin-hieu?nhaMay=dn4&loai=phu-dich").json()["dong"]) == 3


def test_doc_pdf_kieu_trip():
    """Kiểu bảng TRIP ĐN3: tiêu đề STT, trạng thái viết NOT, vị trí ngăn bằng dấu ":", dòng trống gộp với dòng trên,
    trang 2 không có hàng tiêu đề"""
    if not FONT:
        pytest.skip("không có font")
    from app import tin_hieu
    pdf = _pdf_bang([
        ["STT", "TÍN HIỆU ĐÁP ỨNG", "TRẠNG THÁI active", "CHÚ THÍCH", "VỊ TRÍ LÀM", "Mã"],
        ["1", "U1 TRIP", "NOT", "Dừng", "TỦ LCU 1(2)-1 : teminal TB6 : tách chân 67", ""],
        ["2", "", "", "", "", ""],
    ], trang2=[
        ["3", "U1 RJ1A 27 ACTION", "NOT", "", "", ""],
        ["4", "U1 RJ1A 50BF ACTION", "NOT", "", "", ""],
    ])
    d = tin_hieu.doc_pdf(pdf)
    assert [x["tt"] for x in d] == [1, 3, 4]
    assert d[0] == {"tt": 1, "nhom": "", "tinHieu": "U1 TRIP", "trangThai": "Not", "chuThich": "Dừng",
                    "viTri": "TỦ LCU1(2)-1 terminal TB-6\ntách chân 67", "ma": ""}
    assert d[1] == {"tt": 3, "nhom": "", "tinHieu": "U1 RJ1A 27 ACTION", "trangThai": "Not", "chuThich": "", "viTri": "", "ma": ""}


def test_muc_mbt_tram(client, bs):
    r = client.get("/api/tin-hieu?nhaMay=dn4&loai=mbt-tram")
    assert r.status_code == 200 and r.json()["loai"] == "MBT và trạm" and r.json()["dong"] == []
    assert bs.post("/api/bien-soan/tin-hieu", json={"nhaMay": "dn4", "loai": "mbt-tram", "tt": 1, "tinHieu": "T1 87T ACTION",
                                                     "trangThai": "", "chuThich": "", "viTri": "", "ma": ""}).status_code == 200
    assert len(client.get("/api/tin-hieu?nhaMay=dn4&loai=mbt-tram").json()["dong"]) == 1
    # bảng Đồng Nai 3 chép sẵn: MBT và 11 mục của trạm
    d = client.get("/api/tin-hieu?nhaMay=dn3&loai=mbt-tram").json()["dong"]
    assert len(d) == 227 and d[0]["nhom"] == "MBT" and d[0]["ma"] == "X239"


def _them(bs, **k):
    b = {"nhaMay": "dn4", "loai": "phu-dich", "tt": None, "nhom": "", "tinHieu": "x", "trangThai": "", "chuThich": "", "viTri": "", "ma": ""}
    b.update(k)
    return bs.post("/api/bien-soan/tin-hieu", json=b)


def test_nhom_va_dong_khong_tt(client, bs):
    """Bảng chia nhóm: TT chỉ cần không trùng trong nhóm; dòng không có TT; thêm dòng thì đứng đúng chỗ trong nhóm"""
    assert _them(bs, nhom="Kích từ", tt=1, tinHieu="FCB closed").status_code == 200
    assert _them(bs, nhom="Kích từ", tt=3, tinHieu="AVR auto").status_code == 200
    assert _them(bs, nhom="Nước kỹ thuật", tt=1, tinHieu="Flow switch").status_code == 200  # TT 1 ở nhóm khác: được
    r = _them(bs, nhom="Kích từ", tt=1, tinHieu="Trùng")
    assert r.status_code == 400 and "nhóm Kích từ" in r.json()["detail"]
    assert _them(bs, nhom="Kích từ", tt=2, tinHieu="FCB opened").status_code == 200  # chen giữa TT 1 và 3
    assert _them(bs, nhom="Kích từ", tinHieu="PSS on").status_code == 200  # không có TT: cuối nhóm
    ds = client.get("/api/tin-hieu?nhaMay=dn4&loai=phu-dich").json()["dong"]
    assert [(d["nhom"], d["tt"], d["tinHieu"]) for d in ds] == [
        ("Kích từ", 1, "FCB closed"), ("Kích từ", 2, "FCB opened"), ("Kích từ", 3, "AVR auto"), ("Kích từ", None, "PSS on"),
        ("Nước kỹ thuật", 1, "Flow switch")]


def test_nap_pdf_vao_nhom(client, bs):
    """Nạp PDF vào một nhóm: chỉ thay nhóm đó, giữ chỗ của nhóm; phần con trong file thành "<nhóm> – <phần>";
    file không có cột STT vẫn đọc được"""
    if not FONT:
        pytest.skip("không có font")
    _them(bs, nhom="Kích từ", tt=1, tinHieu="FCB closed")
    _them(bs, nhom="Điều tốc", tt=1, tinHieu="Cũ")
    _them(bs, nhom="Tự dùng", tt=1, tinHieu="UPS I alarm")
    pdf = _pdf_bang([
        ["STT", "TÍN HIỆU ĐÁP ỨNG", "TRẠNG THÁI active", "CHÚ THÍCH", "VỊ TRÍ LÀM", "Mã"],
        ["", "GOVERNOR SYSTEM ALARM", "", "HỆ THỐNG ĐIỀU TỐC BÁO LỖI", "", ""],
        ["1", "Governor error", "Not", "Lỗi", "TỦ LCU1(2)-2 - Teminal TB-C7 tách chân 10", ""],
        ["", "MODBUS", "Not", "MODBUS", "", ""],
        ["1", "Gov module fault", "Not", "", "", ""],
    ])
    r = bs.post("/api/bien-soan/tin-hieu-nap-xem", data={"nhaMay": "dn4", "loai": "phu-dich", "nhom": "Điều tốc"},
                files={"file": ("dt.pdf", pdf, "application/pdf")})
    x = r.json()
    assert x["soDong"] == 2 and len(x["them"]) == 2 and [d["tinHieu"] for d in x["xoa"]] == ["Cũ"]
    r = bs.post("/api/bien-soan/tin-hieu-nap", data={"nhaMay": "dn4", "loai": "phu-dich", "nhom": "Điều tốc"},
                files={"file": ("dt.pdf", pdf, "application/pdf")})
    assert r.status_code == 200, r.text
    ds = client.get("/api/tin-hieu?nhaMay=dn4&loai=phu-dich").json()["dong"]
    assert [(d["nhom"], d["tt"], d["tinHieu"]) for d in ds] == [
        ("Kích từ", 1, "FCB closed"), ("Điều tốc – Hệ thống điều tốc báo lỗi", 1, "Governor error"),
        ("Điều tốc – MODBUS", 1, "Gov module fault"), ("Tự dùng", 1, "UPS I alarm")]
    assert ds[1]["viTri"] == "TỦ LCU1(2)-2 terminal TB-C7 tách chân 10"



def test_tim_tin_hieu_moi_bang(client, bs):
    """Ô tìm chung: tìm tín hiệu trong mọi bảng theo mã, tên, vị trí; không phân biệt dấu; khớp đúng mã đứng đầu"""
    _them(bs, nhaMay="dn4", loai="ready", tt=1, tinHieu="Breaker zeta voltage failed", chuThich="Mất điện áp zeta",
          viTri="TỦ LCU9-9 terminal TB-Q9\ntách chân 2", ma="Q9Z1")
    _them(bs, nhaMay="dn4", loai="trip", tt=1, tinHieu="Q9Z1 relay trip", ma="")
    r = client.get("/api/tin-hieu/tim?q=q9z1").json()["ketQua"]
    assert [d["tinHieu"] for d in r] == ["Breaker zeta voltage failed", "Q9Z1 relay trip"]
    assert r[0]["tenBang"] == "Ready tổ máy – Đồng Nai 4" and r[0]["ma"] == "Q9Z1"
    assert [d["ma"] for d in client.get("/api/tin-hieu/tim?q=dien ap zeta").json()["ketQua"]] == ["Q9Z1"]
    assert len(client.get("/api/tin-hieu/tim?q=TB-Q9 chân 2").json()["ketQua"]) == 1
    assert client.get("/api/tin-hieu/tim?q=").json()["ketQua"] == []


def test_tin_hieu_lien_quan_cua_su_co(client):
    """Sự cố nhắc tên tín hiệu (đủ dài) hoặc mã tín hiệu thì tín hiệu đó hiện trong mục Tín hiệu liên quan"""
    from app import tin_hieu
    from app.database import SessionLocal
    with SessionLocal() as db:
        tin_hieu.thay_bang(db, "dn4", "trip", [
            {"tt": 1, "tinHieu": "Q9Z GEN DIFF ACTION", "trangThai": "Not", "chuThich": "", "viTri": "TỦ A", "ma": "Q9Z1"},
            {"tt": 2, "tinHieu": "Q9Z OTHER", "trangThai": "", "chuThich": "", "viTri": "", "ma": "Q9Z2"},
            {"tt": 3, "tinHieu": "Q9Z OIL LEVEL LOW ALARM", "trangThai": "", "chuThich": "", "viTri": "", "ma": ""},
        ], None)
        db.commit()
        kq = tin_hieu.lien_quan(db, "Bảo vệ so lệch", ["U1 Q9Z GEN DIFF ACTION"], ["Có mã Q9Z2 trên màn hình"])
    assert sorted(x["ma"] for x in kq) == ["Q9Z1", "Q9Z2"] and kq[0]["tenBang"] == "TRIP tổ máy – Đồng Nai 4"
    assert client.get("/api/su-co/999999/tin-hieu").status_code == 404


def test_luot_xem_dem_chung(client, gd1):
    sid = next(iter(gd1.values()))
    assert client.post(f"/api/su-co/{sid}/xem").json() == {"so": 1}
    assert client.post(f"/api/su-co/{sid}/xem").json() == {"so": 2}
    assert client.get("/api/luot-xem").json() == {str(sid): 2}
    assert client.post("/api/su-co/999999/xem").status_code == 404
