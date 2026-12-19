"""GĐ14: trị số chỉnh định rơ le cho trang Học rơ le 87G (F47, C77)."""


def test_tri_so_mac_dinh(client):
    r = client.get("/api/hoc-ro-le/tri-so")
    assert r.status_code == 200
    d = r.json()
    assert d["g"] == {"idmin": 0.2, "e1": 0.5, "e2": 3.0, "s2": 0.3, "s3": 0.8, "unr": 10.0}
    assert d["t"] == {"idmin": 0.5, "e1": 1.25, "e2": 3.0, "s2": 0.5, "s3": 0.8, "unr": 6.0}
    assert d["ben15"] == {"inPrim": 7331.4, "ct": 10000.0}
    assert d["ben220"] == {"inPrim": 502.0, "ct": 1200.0}
    assert "16/02/2012" in d["nguon"]


def test_sua_tri_so_can_pin(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["g"]["idmin"] = 0.25
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
    assert r.status_code == 200 and r.json()["g"]["idmin"] == 0.25
    # Trang học đọc số mới
    assert client.get("/api/hoc-ro-le/tri-so").json()["g"]["idmin"] == 0.25
    # 87T không đổi
    assert client.get("/api/hoc-ro-le/tri-so").json()["t"]["idmin"] == 0.5


def test_sua_tri_so_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for sua, chu in [
        (("g", "e2", 0.3), "hết đoạn 2"),
        (("t", "idmin", 0), "lớn hơn 0"),
        (("g", "s3", 80), "độ dốc"),
        (("t", "unr", 0.4), "cắt không hãm"),
        (("ben220", "ct", 0), "tỉ số CT"),
    ]:
        d = {k: (dict(v) if isinstance(v, dict) else v) for k, v in goc.items()}
        d[sua[0]][sua[1]] = sua[2]
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, sua
        assert chu in r.json()["detail"], (sua, r.json())
    # Không lưu gì khi lỗi
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc
