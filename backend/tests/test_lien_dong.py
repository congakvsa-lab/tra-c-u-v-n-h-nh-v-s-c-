"""GĐ4 – Tra cứu liên động thiết bị (C26–C32, phần máy chủ)"""
from app import logic


def _ds(client):
    return client.get("/api/lien-dong").json()


def _dong(data, bang, tb):
    return [d for d in data["dong"] if d["bang"] == bang and d["thietBi"] == tb]


def test_nap_du_hai_bang(client):
    """C28, C31: đủ 46 thiết bị / 54 dòng (Trạm 220kV) và 14 thiết bị / 26 dòng (Tự dùng)"""
    data = _ds(client)
    tram = [d for d in data["dong"] if d["bang"] == "tram-220"]
    tu = [d for d in data["dong"] if d["bang"] == "tu-dung"]
    assert (len(tram), len({d["thietBi"] for d in tram})) == (54, 46)
    assert (len(tu), len({d["thietBi"] for d in tu})) == (26, 14)
    assert set(data["bang"]) == {"tram-220", "tu-dung"}
    # loại thiết bị: Trạm 220kV có 4 máy cắt, 16 dao cách ly, 26 dao tiếp địa
    loai = {}
    for d in tram:
        loai[d["thietBi"]] = d["loai"]
    assert sorted(list(loai.values()).count(x) for x in ("may-cat", "dcl", "dtd")) == [4, 16, 26]


def test_may_cat_271(client):
    """C26"""
    ds = {d["thaoTac"]: d["dieuKien"] for d in _dong(_ds(client), "tram-220", "271")}
    assert ds == {"Đóng – từ xa": ["271-1, 271-4: đóng"], "Đóng – tại chỗ": ["271-1, 271-4: mở"], "Mở": []}


def test_dao_tiep_dia_271_14(client):
    """C27"""
    (d,) = _dong(_ds(client), "tram-220", "271-14")
    assert (d["thaoTac"], d["dieuKien"], d["loai"]) == ("Đóng/ mở", ["271-1, 273-1, 231-3: mở"], "dtd")


def test_cac_cho_da_sua(client):
    """C28: 902-3 ghi 902; 274-7 ghi 271-44; không còn "tại chổ" """
    data = _ds(client)
    assert _dong(data, "tram-220", "902-3")[0]["dieuKien"][0] == "902: mở"
    assert _dong(data, "tram-220", "274-7")[0]["dieuKien"] == ["271, 274: mở", "274-76, 271-44, 274-44: mở"]
    assert "chổ" not in str(data)


def test_bang_tu_dung(client):
    """C31"""
    data = _ds(client)
    d483 = _dong(data, "tu-dung", "483")[0]
    assert d483["ghiChu"] == "483: Đồng Nai 3" and d483["dieuKien"] == ["483-38: mở", "483: mở", "QFB4: đóng"]
    assert "QFB7 hoặc QFB8: đóng" in _dong(data, "tu-dung", "485")[0]["dieuKien"]
    assert _dong(data, "tu-dung", "QFB5")[0]["dieuKien"] == ["QFB1, QFB9: mở", "hoặc", "QFB2, QFB10: mở"]
    assert _dong(data, "tu-dung", "QFB4")[0]["dieuKien"] == ["[Đồng Nai 3] 483, 483-38: mở", "[Đồng Nai 4] 485, QFB3: mở"]
    assert {d["loai"] for d in data["dong"] if d["bang"] == "tu-dung" and d["thietBi"].startswith("QFB")} == {"may-cat"}


def test_941_3_co_o_hai_bang(client):
    """C32"""
    data = _ds(client)
    for b in ("tram-220", "tu-dung"):
        (d,) = _dong(data, b, "941-3")
        assert d["dieuKien"] == ["QFB1: mở", "941-38: mở"]


def test_sua_can_pin(client):
    """C30: chưa nhập PIN thì không sửa, không thêm, không xóa được"""
    d = _dong(_ds(client), "tram-220", "271-15")[0]
    body = {"bang": "tram-220", "thietBi": "271-15", "thaoTac": "Đóng/ mở", "dieuKien": ["x: mở"]}
    assert client.put(f"/api/bien-soan/lien-dong/{d['id']}", json=body).status_code == 401
    assert client.post("/api/bien-soan/lien-dong", json=body).status_code == 401
    assert client.delete(f"/api/bien-soan/lien-dong/{d['id']}").status_code == 401


def test_sua_them_xoa(bs):
    """C30: sửa thấy ngay khi tra; thêm dòng tự xếp loại; xóa mất dòng"""
    d = _dong(_ds(bs), "tram-220", "271-15")[0]
    r = bs.put(f"/api/bien-soan/lien-dong/{d['id']}", json={"bang": "tram-220", "thietBi": "271-15", "thaoTac": "Đóng/ mở",
                                                          "dieuKien": ["271-1, 271-4, 273-1: mở", "  "]})
    assert r.status_code == 200, r.text
    assert _dong(_ds(bs), "tram-220", "271-15")[0]["dieuKien"] == ["271-1, 271-4, 273-1: mở"]

    r = bs.post("/api/bien-soan/lien-dong", json={"bang": "tu-dung", "thietBi": " 943-3 ", "thaoTac": "Đóng/ mở", "dieuKien": ["QFB11: mở"]})
    assert r.status_code == 200, r.text
    moi = r.json()
    assert (moi["thietBi"], moi["loai"]) == ("943-3", "dcl")
    assert _ds(bs)["dong"][-1]["id"] == moi["id"]  # thêm vào cuối bảng

    assert bs.delete(f"/api/bien-soan/lien-dong/{moi['id']}").status_code == 200
    assert not _dong(_ds(bs), "tu-dung", "943-3")


def test_thieu_ten_thiet_bi(bs):
    r = bs.post("/api/bien-soan/lien-dong", json={"bang": "tram-220", "thietBi": "  ", "thaoTac": "Mở"})
    assert r.status_code == 400 and "tên thiết bị" in r.json()["detail"]


def test_xoa_het_khong_nap_lai(bs):
    """Nạp ban đầu chỉ một lần: xóa hết rồi khởi động lại cũng không tự nạp lại"""
    for d in _ds(bs)["dong"]:
        bs.delete(f"/api/bien-soan/lien-dong/{d['id']}")
    from app.database import SessionLocal
    with SessionLocal() as db:
        logic.tao_mac_dinh(db)
    assert _ds(bs)["dong"] == []


def test_loai_thiet_bi():
    assert [logic.loai_thiet_bi(x) for x in ("271", "QFB10", "271-1", "901-3", "271-14", "901-05", "273-76")] == \
        ["may-cat", "may-cat", "dcl", "dcl", "dtd", "dtd", "dtd"]
