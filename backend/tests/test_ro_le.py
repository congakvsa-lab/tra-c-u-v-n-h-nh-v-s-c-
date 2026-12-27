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


# GĐ15: trị số bảo vệ khoảng cách 21 (F54, C82)
def test_tri_so_21_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["kc"] == {"z1": 0.2, "z2": 0.26, "t1": 2.0, "t2": 2.5, "g1": 80.0, "g2": 85.0,
                       "k": 69.84, "zT1": 0.161, "zMF": 0.223}
    assert "21" in d["nguon21"]


def test_sua_tri_so_21(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["kc"]["z2"] = 0.25
    d["nguon21"] = "  Thử  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
    assert r.status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["kc"]["z2"] == 0.25 and m["nguon21"] == "Thử"
    # 17,46 Ω thứ cấp như C82
    assert round(m["kc"]["z2"] * m["kc"]["k"], 2) == 17.46
    # Trị số 87 không đổi
    assert m["g"]["idmin"] == 0.2 and m["t"]["unr"] == 6.0


def test_sua_87_khong_gui_21_thi_giu_21(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["kc"]["z1"] = 0.19
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    d2 = {k: v for k, v in d.items() if k not in ("kc", "nguon21")}
    d2["g"]["idmin"] = 0.25
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["kc"]["z1"] == 0.19 and m["g"]["idmin"] == 0.25


def test_sua_tri_so_21_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("z1", 0, "lớn hơn 0"), ("z2", 0.1, "vùng 2"), ("t2", 1.0, "thời gian"),
                      ("g1", 120, "góc"), ("k", -1, "lớn hơn 0")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["kc"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


# GĐ16: trị số bảo vệ mất kích từ 40 (F61, C88)
def test_tri_so_40_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["kt"] == {"zb": 86.9, "off": 10.0, "dk": 100.0, "t": 0.5, "xd": 0.8606, "xdp": 0.2548,
                       "xq": 0.6147, "td0": 6.0, "xt": 0.13, "xs": 0.05}
    assert "UEX1" in d["nguon40"]


def test_sua_tri_so_40(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["kt"]["t"] = 1.0
    d["kt"]["td0"] = 8
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["kt"]["t"] == 1.0 and m["kt"]["td0"] == 8.0
    # Trị số 87 và 21 không đổi
    assert m["g"]["idmin"] == 0.2 and m["kc"]["z2"] == 0.26
    # Gửi bản không có phần 40 thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("kt", "nguon40")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["kt"]["t"] == 1.0


def test_sua_tri_so_40_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t", 0, "lớn hơn 0"), ("off", 1000, "% ZB"), ("xdp", 0.9, "X'd"), ("xq", 61.47, "tương đối")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["kt"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


# GĐ17: trị số bảo vệ mất đồng bộ 78 (F67, C94)
def test_tri_so_78_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["db"] == {"za": 22.3, "zb": 28.96, "zc": 14.0, "zbase": 86.903, "sa": 60.0, "ta": 80.0,
                       "n1": 1.0, "v2": False, "n2": 2.0, "h": 3.0, "xdd": 0.06, "ke": 1.1}
    assert "78" in d["nguon78"]


def test_sua_tri_so_78(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["db"]["zc"] = 10
    d["db"]["v2"] = True
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["db"]["zc"] == 10.0 and m["db"]["v2"] is True
    # Trị số 87, 21, 40 không đổi
    assert m["g"]["idmin"] == 0.2 and m["kc"]["z2"] == 0.26 and m["kt"]["t"] == 0.5
    # Gửi bản không có phần 78 thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("db", "nguon78")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["db"]["zc"] == 10.0


def test_sua_tri_so_78_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("h", 0, "lớn hơn 0"), ("za", 223, "% ZBase"), ("zc", 30, "nhỏ hơn ZA"),
                      ("ta", 200, "nhỏ hơn 180"), ("n1", 1.5, "số nguyên"), ("xdd", 6, "tương đối"), ("ke", 3, "0,5 đến 2")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["db"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_64_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["cd"] == {"u59": 10.0, "t59": 2.0, "uf": 5.0, "tf": 0.5, "beta": 1.0, "un3": 2.0, "ut3blk": 4.0, "t3": 3.0,
                       "ubN": 57.918, "ubTD": 36.66, "ubT3": 110.35, "e3": 10.0, "a": 45.0}
    assert "100 % stato" in d["nguon64"]


def test_sua_tri_so_64(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["cd"]["beta"] = 2
    d["nguon64"] = "  Phiếu mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["cd"]["beta"] == 2.0 and m["nguon64"] == "Phiếu mới"
    # Trị số 87, 21, 40, 78 không đổi
    assert m["g"]["idmin"] == 0.2 and m["kc"]["z2"] == 0.26 and m["kt"]["t"] == 0.5 and m["db"]["zc"] == 14.0
    # Gửi bản không có phần 64S thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("cd", "nguon64")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["cd"]["beta"] == 2.0


def test_sua_tri_so_64_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("tf", 0, "lớn hơn 0"), ("u59", 110, "% điện áp pha"), ("t3", 300, "giây"),
                      ("beta", 20, "Beta"), ("ubN", 5790, "V thứ cấp")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["cd"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_32_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["cs"] == {"pct": 2.2, "ib": 7331.0, "ub": 15750.0, "t": 0.5, "khoa": 5.0}
    assert "2.5" in d["nguon32"]


def test_sua_tri_so_32(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["cs"]["pct"] = 3
    d["nguon32"] = "  Phiếu mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["cs"]["pct"] == 3.0 and m["nguon32"] == "Phiếu mới"
    # Trị số các bảo vệ khác không đổi
    assert m["g"]["idmin"] == 0.2 and m["kc"]["z2"] == 0.26 and m["kt"]["t"] == 0.5 and m["db"]["zc"] == 14.0 and m["cd"]["beta"] == 1.0
    # Gửi bản không có phần 32 thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("cs", "nguon32")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["cs"]["pct"] == 3.0


def test_sua_tri_so_32_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t", 0, "lớn hơn 0"), ("pct", 22, "% SB"), ("khoa", 80, "% định mức"),
                      ("t", 500, "giây"), ("ib", 7.3, "A sơ cấp")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["cs"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_46_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["ns"] == {"ib": 7331.0, "aPct": 13.0, "aT": 3.0, "tPct": 10.0, "A": 40.0, "P": 2.0, "B": 0.0, "C": 1.0, "K": 1.0}
    assert "46" in d["nguon46"]


def test_sua_tri_so_46(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ns"]["tPct"] = 12
    d["nguon46"] = "  Phiếu 46 mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ns"]["tPct"] == 12.0 and m["nguon46"] == "Phiếu 46 mới"
    # Trị số các bảo vệ khác không đổi
    assert m["g"]["idmin"] == 0.2 and m["kc"]["z2"] == 0.26 and m["cs"]["pct"] == 2.2 and m["cd"]["beta"] == 1.0
    # Gửi bản không có phần 46 thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("ns", "nguon46")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ns"]["tPct"] == 12.0


def test_sua_tri_so_46_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("aT", 0, "lớn hơn 0"), ("B", -1, "lớn hơn 0"), ("tPct", 150, "% IB"),
                      ("aT", 1000, "giây"), ("P", 20, "số mũ"), ("ib", 7.3, "A sơ cấp")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ns"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_59_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["qa"] == {"pct": 130.0, "ub": 15750.0, "t": 0.5}
    assert "59" in d["nguon59"]


def test_sua_tri_so_59(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["qa"]["pct"] = 105
    d["nguon59"] = "  Phiếu 59 mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["qa"]["pct"] == 105.0 and m["nguon59"] == "Phiếu 59 mới"
    # Trị số các bảo vệ khác không đổi
    assert m["g"]["idmin"] == 0.2 and m["ns"]["tPct"] == 10.0 and m["cs"]["pct"] == 2.2
    # Gửi bản không có phần 59 thì giữ số đã lưu
    d2 = {k: v for k, v in m.items() if k not in ("qa", "nguon59")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["qa"]["pct"] == 105.0


def test_sua_tri_so_59_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t", 0, "lớn hơn 0"), ("pct", 90, "% UB"), ("pct", 250, "% UB"),
                      ("t", 100, "giây"), ("ub", 15.75, "bằng V")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["qa"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_27_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    assert d["ka"] == {"pct": 70.0, "ub": 15750.0, "t": 5.0, "khoa": 20.0, "blk": 10.0, "tBlk": 5.2}
    assert "27" in d["nguon27"]


def test_sua_tri_so_27(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ka"]["khoa"] = 25
    d["nguon27"] = "  Phiếu 27 mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ka"]["khoa"] == 25.0 and m["nguon27"] == "Phiếu 27 mới"
    assert m["qa"]["pct"] == 130.0 and m["ns"]["tPct"] == 10.0
    d2 = {k: v for k, v in m.items() if k not in ("ka", "nguon27")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ka"]["khoa"] == 25.0


def test_sua_tri_so_27_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t", 0, "lớn hơn 0"), ("pct", 120, "nhỏ hơn 100"), ("khoa", 75, "mức khóa"),
                      ("blk", 30, "mức khóa"), ("tBlk", 100, "giây"), ("ub", 15.75, "bằng V")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ka"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_81_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    f = d["ts81"]
    assert f["khoa"] == 50.0 and f["ub"] == 15750.0
    assert (f["hF1"], f["hT1"], f["hF3"], f["hT3"]) == (51.2, 0.5, 51.2, 0.5)
    assert (f["lF1"], f["lT1"], f["lF2"], f["lT2"], f["lF3"], f["lT3"]) == (48.5, 60.0, 47.5, 30.0, 46.0, 0.5)
    assert "81" in d["nguon81"]


def test_sua_tri_so_81(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ts81"]["lF1"] = 49
    d["nguon81"] = "  Phiếu 81 mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ts81"]["lF1"] == 49.0 and m["nguon81"] == "Phiếu 81 mới"
    assert m["ka"]["pct"] == 70.0 and m["qa"]["pct"] == 130.0
    d2 = {k: v for k, v in m.items() if k not in ("ts81", "nguon81")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ts81"]["lF1"] == 49.0


def test_sua_tri_so_81_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("hT1", 0, "lớn hơn 0"), ("hF2", 49.5, "lớn hơn 50"), ("lF1", 50.5, "nhỏ hơn 50"),
                      ("lT1", 1000, "giây"), ("khoa", 120, "mức khóa"), ("ub", 15.75, "bằng V")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ts81"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_24_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    v = d["ts24"]
    assert (v["a1"], v["t1"], v["vLo"], v["vHi"]) == (110.0, 5.0, 110.0, 140.0)
    assert (v["x2"], v["x3"], v["x4"], v["x5"]) == (116.0, 122.0, 128.0, 136.0)
    assert [v[f"p{i}"] for i in range(1, 7)] == [7200.0, 3600.0, 1800.0, 900.0, 450.0, 225.0]
    assert (v["tMin"], v["tMax"], v["ub"]) == (7.0, 1000.0, 15750.0)
    assert "24G" in d["nguon24"]


def test_sua_tri_so_24(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ts24"]["tMax"] = 600
    d["nguon24"] = "  Phiếu 24G mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ts24"]["tMax"] == 600.0 and m["nguon24"] == "Phiếu 24G mới"
    assert m["ts81"]["lF1"] == 48.5 and m["ka"]["pct"] == 70.0
    d2 = {k: v for k, v in m.items() if k not in ("ts24", "nguon24")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ts24"]["tMax"] == 600.0


def test_sua_tri_so_24_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t1", 0, "lớn hơn 0"), ("a1", 95, "cấp 1"), ("x5", 145, "tăng dần"), ("vLo", 100, "tăng dần"),
                      ("p3", 5000, "giảm dần"), ("tMax", 200000, "giây"), ("ub", 15.75, "bằng V")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ts24"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_64r_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    r = d["ts64r"]
    assert (r["r1"], r["t1"], r["r2"], r["t2"]) == (5.0, 2.0, 1.0, 1.0)
    assert (r["rp"], r["r"], r["c"], r["uBom"]) == (220.0, 220.0, 6.8, 41.0)
    assert "RXTTE4" in d["nguon64r"]


def test_sua_tri_so_64r(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ts64r"]["r1"] = 10
    d["nguon64r"] = "  Phiếu 64R mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ts64r"]["r1"] == 10.0 and m["nguon64r"] == "Phiếu 64R mới"
    assert m["ts24"]["tMax"] == 1000.0 and m["ts81"]["lF1"] == 48.5
    d2 = {k: v for k, v in m.items() if k not in ("ts64r", "nguon64r")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ts64r"]["r1"] == 10.0


def test_sua_tri_so_64r_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t1", 0, "lớn hơn 0"), ("r1", 5000, "bằng kΩ"), ("r2", 5, "nhỏ hơn ngưỡng cấp 1"),
                      ("t2", 1000, "giây"), ("rp", 220000, "bằng Ω"), ("c", 6800, "µF"), ("uBom", 4100, "áp bơm")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ts64r"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_50_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    q = d["ts50"]
    assert (q["iPct"], q["ib"], q["uMo"], q["uKhoa"], q["t"], q["ub"]) == (150.0, 7332.0, 70.0, 80.0, 3.0, 15750.0)
    assert "27/50" in d["nguon50"]


def test_sua_tri_so_50(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ts50"]["t"] = 2
    d["nguon50"] = "  Phiếu 27/50 mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ts50"]["t"] == 2.0 and m["nguon50"] == "Phiếu 27/50 mới"
    assert m["ts64r"]["r1"] == 5.0 and m["ts24"]["tMax"] == 1000.0
    d2 = {k: v for k, v in m.items() if k not in ("ts50", "nguon50")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ts50"]["t"] == 2.0


def test_sua_tri_so_50_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("t", 0, "lớn hơn 0"), ("iPct", 90, "% IB"), ("ib", 7.3, "IB"), ("uMo", 85, "nhỏ hơn U>"),
                      ("uKhoa", 120, "nhỏ hơn U>"), ("t", 1000, "giây"), ("ub", 15.75, "bằng V")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ts50"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc


def test_tri_so_51gn_mac_dinh(client):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    q = d["ts51gn"]
    assert (q["a"], q["ct"], q["t"], q["tThuc"]) == (2500.0, 1000.0, 0.0, 0.04)
    assert "51GN" in d["nguon51gn"]


def test_sua_tri_so_51gn(client, bs):
    d = client.get("/api/hoc-ro-le/tri-so").json()
    d["ts51gn"]["a"] = 3000
    d["nguon51gn"] = "  Phiếu 51GN mới  "
    assert client.put("/api/bien-soan/tri-so-ro-le", json=d, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d).status_code == 200
    m = client.get("/api/hoc-ro-le/tri-so").json()
    assert m["ts51gn"]["a"] == 3000.0 and m["nguon51gn"] == "Phiếu 51GN mới"
    assert m["ts50"]["t"] == 3.0 and m["ts64r"]["r1"] == 5.0
    d2 = {k: v for k, v in m.items() if k not in ("ts51gn", "nguon51gn")}
    assert bs.put("/api/bien-soan/tri-so-ro-le", json=d2).status_code == 200
    assert client.get("/api/hoc-ro-le/tri-so").json()["ts51gn"]["a"] == 3000.0


def test_sua_tri_so_51gn_bao_loi(client, bs):
    goc = client.get("/api/hoc-ro-le/tri-so").json()
    for x, v, chu in [("a", 0, "lớn hơn 0"), ("t", -1, "không được âm"), ("a", 2.5, "A sơ cấp"),
                      ("ct", 1, "tỷ số TI"), ("tThuc", 100, "giây")]:
        d = {k: (dict(v2) if isinstance(v2, dict) else v2) for k, v2 in goc.items()}
        d["ts51gn"][x] = v
        r = bs.put("/api/bien-soan/tri-so-ro-le", json=d)
        assert r.status_code == 400, x
        assert chu in r.json()["detail"], (x, r.json())
    assert client.get("/api/hoc-ro-le/tri-so").json() == goc
