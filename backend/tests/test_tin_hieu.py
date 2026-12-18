def test_ready_dn3(client):
    r = client.get("/api/tin-hieu", params={"nhaMay": "dn3", "loai": "ready"})
    assert r.status_code == 200
    d = r.json()
    assert d["nhaMay"] == "Nhà máy Đồng Nai 3" and d["loai"] == "Tín hiệu ready"
    assert d["nguon"] == "Nhà máy Đồng Nai 3. Ready.pdf"
    assert len(d["dong"]) == 118
    dau = d["dong"][0]
    assert dau["tt"] == 1 and dau["tinHieu"] == "GCB open"
    assert dau["viTri"] == "TỦ LCU1(2)-1 teminal TB-A3\ntách chân 24" and dau["ma"] == "S044"
    # tên dài bị che trong ô của bản gốc vẫn được lấy đủ
    assert [x for x in d["dong"] if x["tt"] == 37][0]["tinHieu"] == "Thrust beraing oil tank oil level high"
    tt = [x["tt"] for x in d["dong"]]
    assert 46 not in tt and tt[-1] == 121
    assert d["dong"][2]["tinHieu"] == "Breaker Control voltage failed (Close/Trip I)"
    g = [x for x in d["dong"] if x["tt"] == 72][0]
    assert g["tinHieu"] == "87G action"


def test_chua_co_du_lieu(client):
    d = client.get("/api/tin-hieu", params={"nhaMay": "dn4", "loai": "trip"}).json()
    assert d["loai"] == "Tín hiệu TRIP" and d["dong"] == [] and d["nguon"] is None


def test_muc_khong_co(client):
    assert client.get("/api/tin-hieu", params={"nhaMay": "dn5", "loai": "ready"}).status_code == 404
