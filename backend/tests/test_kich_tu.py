"""GĐ30: trị số mô phỏng hệ thống kích từ (F151, C166)."""


def test_tri_so_mac_dinh(client):
    r = client.get("/api/kich-tu/tri-so")
    assert r.status_code == 200
    d = r.json()
    assert [100, 785] in d["dacTinh"] and d["dacTinh"][0] == [0, 0]
    assert d["rKt"] == 0.18 and d["td0"] == 6.0 and d["khoiDongMem"] == 8.0
    assert d["spMin"] == 90.0 and d["spMax"] == 105.0 and d["buoc"] == 1.0
    assert d["moiTuNguong"] == 30.0 and d["moiTuToiDa"] == 10.0 and d["uDu"] == 0.6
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
    ]:
        d = dict(goc)
        d[sua[0]] = sua[1]
        r = bs.put("/api/bien-soan/tri-so-kich-tu", json=d)
        assert r.status_code == 400, sua
        assert chu in r.json()["detail"], (sua, r.json())
    assert client.get("/api/kich-tu/tri-so").json() == goc
