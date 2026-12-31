"""GĐ30: trị số mô phỏng hệ thống kích từ (F151, C166)."""


def test_tri_so_mac_dinh(client):
    r = client.get("/api/kich-tu/tri-so")
    assert r.status_code == 200
    d = r.json()
    assert [100, 785] in d["dacTinh"] and d["dacTinh"][0] == [0, 0]
    assert d["rKt"] == 0.18 and d["td0"] == 6.0 and d["khoiDongMem"] == 8.0
    assert d["spMin"] == 90.0 and d["spMax"] == 105.0 and d["buoc"] == 1.0
    assert d["moiTuNguong"] == 10.0 and d["moiTuToiDa"] == 10.0 and d["uDu"] == 0.6
    assert "2020" in d["nguon"]


def test_sua_can_pin_va_khoi_phuc(client, bs):
    d = client.get("/api/kich-tu/tri-so").json()
    d["dacTinh"] = [[u, 800 if u == 100 else a] for u, a in d["dacTinh"]]
    assert client.put("/api/bien-soan/tri-so-kich-tu", json=d, headers={"X-Phien": "sai"}).status_code == 401
    r = bs.put("/api/bien-soan/tri-so-kich-tu", json=d)
    assert r.status_code == 200, r.json()
    assert [100, 800] in client.get("/api/kich-tu/tri-so").json()["dacTinh"]
    assert client.delete("/api/bien-soan/tri-so-kich-tu", headers={"X-Phien": "sai"}).status_code == 401
    r = bs.delete("/api/bien-soan/tri-so-kich-tu")
    assert r.status_code == 200 and [100, 785] in r.json()["dacTinh"]


def test_sua_bao_loi(client, bs):
    goc = client.get("/api/kich-tu/tri-so").json()
    for sua, chu in [
        (("dacTinh", [[0, 0], [50, 400], [40, 500], [110, 900]]), "tăng dần"),
        (("dacTinh", [[0, 0], [50, 340], [100, 785]]), "105 %"),
        (("dacTinh", [[5, 0], [50, 340], [110, 942]]), "0 % – 0 A"),
        (("rKt", 0), "Điện trở"),
        (("td0", 0.1), "Hằng số thời gian"),
        (("spMin", 100), "Giới hạn điểm đặt"),
        (("buoc", 0), "Bước"),
        (("xq", 1.2), "Điện kháng"),
        (("pMax", 250), "Công suất tuabin"),
        (("hoaGoc", 0), "Góc hòa"),
        (("truotHoa", 0.3), "Độ trượt"),
        (("docTai", 0), "Tốc độ tăng giảm tải"),
        (("buocLuoi", 0), "Bước tăng giảm khi đã hòa"),
        (("uLuoiChuan", 50), "Áp lưới quy chuẩn"),
        (("manMax", 0), "Dải điểm đặt MANUAL"),
        (("manMax", 30), "Giới hạn trên MANUAL"),
        (("docGiuMan", 1), "MANUAL khi giữ phím"),
        (("ghIeTh", 200), "Mức nhiệt dòng kích từ phải nhỏ hơn mức trần"),
        (("ghIEq", 100), "Mức nhiệt dòng stator phải nhỏ hơn"),
        (("ghIeT", 0), "1305"),
        (("qp25", -45), "đi lên hoặc bằng"),
        (("qp0", 10), "1501–1505"),
        (("vhzMax", 100), "1913"),
        (("ghIeMin", 120), "1507"),
        (("qToc", 0), "Tốc độ giữ Q"),
        (("qMin", 110), "Dải Q đặt"),
        (("qBuoc", 0), "Bước Q"),
        (("pssKs1", 100), "KS1"),
        (("pssUMin", 120), "Dải điện áp PSS"),
        (("hQt", 0.5), "quán tính"),
        (("scTocMax", 100), "Tốc độ vọt"),
        (("scTocVe", 0), "kéo tốc độ"),
        (("bv40Tre", 20), "bảo vệ 40"),
        (("skSut", 100), "sự cố lưới thoáng qua"),
    ]:
        d = dict(goc)
        d[sua[0]] = sua[1]
        r = bs.put("/api/bien-soan/tri-so-kich-tu", json=d)
        assert r.status_code == 400, sua
        assert chu in r.json()["detail"], (sua, r.json())
    assert client.get("/api/kich-tu/tri-so").json() == goc


def test_tri_so_hoa_luoi_gd31(client, bs):
    """GĐ31: trị số hòa lưới có mặc định, sửa và khôi phục được (C174)."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert d["uLuoiChuan"] == 230.0 and d["hoaGoc"] == 30.0 and d["hoaDf"] == 0.25 and d["hoaDu"] == 10.0
    assert d["docTai"] == 3.0 and d["buocLuoi"] == 0.45 and d["pMax"] == 170.0 and d["xd"] == 1.0
    assert d["manMin"] == 0.0 and d["manMax"] == 110.0 and d["docGiuMan"] == 300.0
    d["docTai"] = 5
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["docTai"] == 5.0
    assert bs.delete("/api/bien-soan/tri-so-kich-tu").json()["docTai"] == 3.0
    # bản cũ không gửi trị số GĐ31 vẫn lưu được, các trị số đó về mặc định
    cu = {k: v for k, v in d.items() if k not in ("docTai", "buocLuoi", "hoaGoc")}
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=cu).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["buocLuoi"] == 0.45


def test_tri_so_gioi_han_gd32(client, bs):
    """GĐ32: trị số bộ giới hạn theo sổ setting 2025, sửa và khôi phục được (C182)."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert (d["ghIeTh"], d["ghIeMax"], d["ghIeT"], d["ghIeTc"], d["ghIeNguoi"]) == (110, 200, 10, 1, 100)
    assert (d["ghITh"], d["ghIEq"], d["ghIT"], d["ghITc"], d["ghINguoi"]) == (105, 130, 10, 1, 100)
    assert [d[k] for k in ("qp0", "qp25", "qp50", "qp75", "qp100")] == [-40, -40, -36, -28, -20]
    assert (d["ghIeMin"], d["vhzDoc"], d["vhzU"], d["vhzMax"], d["vhzTre"]) == (0, 105, 105, 115, 0)
    d["ghIeT"] = 5
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["ghIeT"] == 5.0
    assert bs.delete("/api/bien-soan/tri-so-kich-tu").json()["ghIeT"] == 10.0


def test_tri_so_giu_q_gd33(client, bs):
    """GĐ33: trị số MVar control (tốc độ 2 MVAr/s, dải −104…104, bước 5), sửa và khôi phục được."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert (d["qToc"], d["qMin"], d["qMax"], d["qBuoc"]) == (2, -104, 104, 5)
    d["qToc"] = 4
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["qToc"] == 4.0
    assert bs.delete("/api/bien-soan/tri-so-kich-tu").json()["qToc"] == 2.0


def test_tri_so_pss_gd34(client, bs):
    """GĐ34: trị số PSS theo sổ setting 2025 (C194), sửa và khôi phục được."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert (d["pssKs1"], d["pssPMin"], d["pssUMin"], d["pssUMax"], d["pssTOn"], d["pssGh"]) == (14, 50, 90, 110, 5, 5)
    assert (d["hQt"], d["skSut"]) == (3.3, 60)
    d["pssKs1"] = 0
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["pssKs1"] == 0.0
    assert bs.delete("/api/bien-soan/tri-so-kich-tu").json()["pssKs1"] == 14.0


def test_tri_so_su_co_gd35(client, bs):
    """GĐ35: trị số sự cố (C200), sửa và khôi phục được."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert (d["scTocMax"], d["scTocVe"], d["bv40Tre"]) == (150.7, 30, 0.5)
    d["scTocMax"] = 130
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["scTocMax"] == 130.0
    assert bs.delete("/api/bien-soan/tri-so-kich-tu").json()["scTocMax"] == 150.7


def test_tri_so_fire_all_gd35(client, bs):
    """F186: thời gian Fire all trước khi mồi từ (tham số 311) = 5 s, sửa được và có kiểm tra."""
    d = client.get("/api/kich-tu/tri-so").json()
    assert d["tFireAll"] == 5.0
    d["tFireAll"] = 99
    r = bs.put("/api/bien-soan/tri-so-kich-tu", json=d)
    assert r.status_code == 400 and "Fire all" in r.json()["detail"]
    d["tFireAll"] = 3
    assert bs.put("/api/bien-soan/tri-so-kich-tu", json=d).status_code == 200
    assert client.get("/api/kich-tu/tri-so").json()["tFireAll"] == 3.0
