"""Tiêu chí chấp nhận GĐ1 trên 6 sự cố thử"""


def tim(c, q):
    return c.get("/api/tra-cuu/tim", params={"q": q}).json()["ketQua"]


def dieu_cua(gd1, ids):
    rev = {v: k for k, v in gd1.items()}
    return [rev[i] for i in ids]


def su_co(c, dieu):
    return next(s for s in c.get("/api/tra-cuu").json()["suCo"] if s["dieu"] == dieu)


def test_c1_nhiet_do_o(client, gd1):
    assert sorted(dieu_cua(gd1, tim(client, "nhiệt độ ổ"))) == [112, 169]
    assert tim(client, "nhiet do o") == tim(client, "nhiệt độ ổ")
    assert tim(client, "NHIỆT ĐỘ Ổ") == tim(client, "nhiệt độ ổ")


def test_c2_ap_luc_dau_thap(client, gd1):
    assert sorted(dieu_cua(gd1, tim(client, "áp lực dầu thấp"))) == [121, 187]


def test_c3_mat_kich_tu_va_87g(client, gd1):
    kq = dieu_cua(gd1, tim(client, "mất kích từ"))
    assert kq[0] == 133
    assert dieu_cua(gd1, tim(client, "mat kich tu"))[0] == 133
    assert 89 in dieu_cua(gd1, tim(client, "87G"))
    assert sorted(dieu_cua(gd1, tim(client, "THRBRG PAD"))) == [112, 169]
    assert tim(client, "   ") == []


def test_c4_h1_o_truc(client, gd1):
    data = client.get("/api/tra-cuu").json()
    o_truc = next(h for h in data["heThong"] if h["ten"] == "Ổ trục")
    assert o_truc["thuoc"] == "to-may"
    trong = {s["dieu"]: s["muc"] for s in data["suCo"] if o_truc["id"] in s["heThong"]}
    assert trong == {112: "dung-may", 169: "bao-dong"}
    s = su_co(client, 169)
    assert s["khongTach"] and s["xuLyTiep"] == []
    assert [b["so"] for b in s["xuLyNgay"]] == list(range(1, 8))
    nhan = {b["so"]: b.get("dieuKien") for b in s["xuLyNgay"]}
    assert nhan == {1: None, 2: None, 3: "Nghẹt van", 4: None, 5: None, 6: "Nguyên nhân 3, 4, 5", 7: None}


def test_c5_c6_c7_dieu_112(client, gd1):
    s = su_co(client, 112)
    assert len(s["xuLyNgay"]) == 2
    assert s["xuLyNgay"][0]["text"].startswith("Xác nhận sự cố, reset còi. Theo dõi, hỗ trợ quá trình dừng máy. Báo Điều độ viên Quốc gia")
    assert [b["so"] for b in s["xuLyTiep"]] == [3, 4, 5, 6]
    assert [b["dieuKien"] for b in s["xuLyTiep"]] == ["Nguyên nhân 1", "Nguyên nhân 2", "Nguyên nhân 3", "Nguyên nhân 4, 5, 6"]
    assert any("ĐN3(55oC), ĐN4(70 oC)" in h for h in s["hienTuong"])
    tl = client.get("/api/tra-cuu").json()["taiLieu"][0]
    assert (tl["maHieu"], tl["lan"], s["tu"], s["den"]) == ("QT-VH-09", "04", 100, 101)
    # C6
    bc = s["baoCao"]
    for x in ["Điều độ viên Quốc gia", "Lãnh đạo PXVH", "Lãnh đạo PXSC", "Lãnh đạo P.KTAT", "Lãnh đạo Công ty", "Lãnh đạo Genco1"]:
        assert any(b.startswith(x) for b in bc), x
    assert s["luuY"] == []
    # C7: có file PDF để mở ở trang 100
    assert client.get(f"/api/tai-lieu/{tl['id']}/pdf").status_code == 200


def test_tra_cuu_khong_can_pin_va_chi_ban_da_duyet(client, gd1):
    data = client.get("/api/tra-cuu").json()
    assert len(data["suCo"]) == 6 and all(s["trangThai"] == "da-duyet" for s in data["suCo"])
    assert data["capNhat"]


def test_tu_khoa_lay_tu_ten_su_co():
    """Từ khóa có các cụm kỹ thuật trong tên sự cố; từ khóa cũ giữ nguyên, không trùng"""
    from app.logic import gop_tu_khoa, tu_khoa_tu_ten
    ten = "Nhiệt độ nước làm mát tăng cao “Alarm for high coolant temperate”"
    assert tu_khoa_tu_ten(ten) == ["nhiệt độ", "nước làm mát", "tăng cao", "Alarm for high coolant temperate"]
    assert tu_khoa_tu_ten("Sự cố Trip MC 271 không thành công (50BF)") == ["không thành công"]
    assert gop_tu_khoa(["Diesel", "Nhiệt độ"], ten)[:3] == ["Diesel", "Nhiệt độ", "nước làm mát"]
