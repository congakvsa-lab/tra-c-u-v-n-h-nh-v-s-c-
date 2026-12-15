"""GĐ9 – Hỏi đáp bằng AI (F27, R15, C46–C49). Không gọi AI thật: thay bằng câu trả lời lưu sẵn."""
from app import hoi_dap, ai_soan


def gia_ai(monkeypatch, *tra_ve):
    """Thay AI bằng các câu trả lời lần lượt; ghi lại những gì đã gửi."""
    da_gui = []
    con = list(tra_ve)

    def goi(system, noi_dung, schema, **kw):
        da_gui.append({"system": system, "noi_dung": noi_dung})
        return con.pop(0)

    monkeypatch.setattr(hoi_dap, "goi_json", goi)
    return da_gui


def test_nguon_du_bon_loai(client, gd1):
    from app.database import SessionLocal
    with SessionLocal() as db:
        ma = list(hoi_dap.nguon_tat_ca(db))
    assert any(m.startswith("sc:") for m in ma)
    assert "ld:tram-220:271-1" in ma
    assert any(m.startswith("kb:") for m in ma)


def test_c46_tra_loi_lien_dong_271_1(client, monkeypatch):
    da_gui = gia_ai(monkeypatch,
                    {"chon": ["ld:tram-220:271-1", "ma-la"]},
                    {"traLoi": "Đóng/mở 271-1 cần 271 mở và 271-14, 271-15, 273-14 mở [1].", "nguon": [1, 7], "khongCo": False, "goiY": []})
    r = client.post("/api/hoi-dap", json={"cauHoi": "Điều kiện thao tác 271-1?", "lichSu": []})
    assert r.status_code == 200, r.text
    kq = r.json()
    assert "271-14" in kq["traLoi"]
    assert len(kq["nguon"]) == 1  # số 7 không có thì bỏ
    assert kq["nguon"][0]["mo"] == {"loai": "lien-dong", "thietBi": "271-1"}
    assert kq["conLai"] == 199
    # nguồn gửi cho AI có đúng điều kiện thật trong bảng
    assert "271-14, 271-15, 273-14" in da_gui[1]["noi_dung"]


def test_c47_khong_co_trong_tai_lieu(client, monkeypatch):
    gia_ai(monkeypatch, {"chon": []})
    kq = client.post("/api/hoi-dap", json={"cauHoi": "Giá vàng hôm nay?"}).json()
    assert kq["traLoi"] == hoi_dap.KHONG_CO and kq["nguon"] == []


def test_ai_bao_khong_co(client, monkeypatch):
    gia_ai(monkeypatch, {"chon": ["ld:tram-220:271-1"]},
           {"traLoi": "", "nguon": [1], "khongCo": True, "goiY": ["271-1", "liên động"]})
    kq = client.post("/api/hoi-dap", json={"cauHoi": "Lịch trực tuần sau?"}).json()
    assert kq["traLoi"] == hoi_dap.KHONG_CO and kq["nguon"] == [] and kq["goiY"] == ["271-1", "liên động"]


def test_c48_het_luot_trong_ngay(bs, monkeypatch):
    assert bs.put("/api/bien-soan/cai-dat", json={"hoiDapToiDa": 1}).status_code == 200
    assert bs.get("/api/hoi-dap/trang-thai").json() == {"conLai": 1, "toiDa": 1}
    gia_ai(monkeypatch, {"chon": []}, {"chon": []})
    assert bs.post("/api/hoi-dap", json={"cauHoi": "a"}).status_code == 200
    r = bs.post("/api/hoi-dap", json={"cauHoi": "b"})
    assert r.status_code == 429 and "hết" in r.json()["detail"].lower()


def test_cau_hoi_rong_hoac_qua_dai(client):
    assert client.post("/api/hoi-dap", json={"cauHoi": "  "}).status_code == 400
    assert client.post("/api/hoi-dap", json={"cauHoi": "x" * 1001}).status_code == 400
    assert client.get("/api/hoi-dap/trang-thai").json()["conLai"] == 200  # không trừ lượt


def test_c49_khong_co_khoa_ai(client, monkeypatch):
    monkeypatch.delenv("ANTHROPIC_API_KEY", raising=False)

    def hong():
        raise TypeError("no key")
    monkeypatch.setattr(ai_soan, "_client", hong)
    r = client.post("/api/hoi-dap", json={"cauHoi": "271-1?"})
    assert r.status_code == 503
    assert r.json()["detail"]


def test_cai_dat_gioi_han_can_pin(client):
    assert client.put("/api/bien-soan/cai-dat", json={"hoiDapToiDa": 5}).status_code in (401, 403)
