from datetime import datetime, timedelta

from app import logic


def test_sai_pin_khong_vao_duoc(client):  # C8
    r = client.post("/api/pin", json={"pin": "0000"})
    assert r.status_code == 401
    assert "không đúng" in r.json()["detail"]
    assert client.get("/api/bien-soan/su-co").status_code == 401
    assert client.get("/api/bien-soan/su-co", headers={"X-Phien": "bia"}).status_code == 401


def test_dung_pin_vao_duoc(client):  # C8
    token = client.post("/api/pin", json={"pin": "1234"}).json()["token"]
    assert client.get("/api/bien-soan/su-co", headers={"X-Phien": token}).status_code == 200


def test_sai_5_lan_khoa_5_phut(client, monkeypatch):  # R7
    for _ in range(4):
        assert client.post("/api/pin", json={"pin": "9"}).status_code == 401
    r = client.post("/api/pin", json={"pin": "9"})
    assert r.status_code == 423
    # Đang khóa: PIN đúng cũng không vào được
    assert client.post("/api/pin", json={"pin": "1234"}).status_code == 423
    sau = datetime.now() + timedelta(minutes=5, seconds=5)
    monkeypatch.setattr(logic, "now", lambda: sau)
    assert client.post("/api/pin", json={"pin": "1234"}).status_code == 200


def test_dung_giua_chung_thi_dem_lai(client):
    for _ in range(4):
        client.post("/api/pin", json={"pin": "9"})
    assert client.post("/api/pin", json={"pin": "1234"}).status_code == 200
    for _ in range(4):
        assert client.post("/api/pin", json={"pin": "9"}).status_code == 401


def test_doi_pin_va_cai_dat(bs):
    assert bs.post("/api/bien-soan/doi-pin", json={"pinCu": "1111", "pinMoi": "5678"}).status_code == 400
    assert bs.post("/api/bien-soan/doi-pin", json={"pinCu": "1234", "pinMoi": "12"}).status_code == 400
    assert bs.post("/api/bien-soan/doi-pin", json={"pinCu": "1234", "pinMoi": "5678"}).status_code == 200
    assert bs.post("/api/pin", json={"pin": "1234"}).status_code == 401
    assert bs.post("/api/pin", json={"pin": "5678"}).status_code == 200
    assert bs.get("/api/bien-soan/cai-dat").json() == {"soNgayNhac": 7, "hoiDapToiDa": 200}
    assert bs.put("/api/bien-soan/cai-dat", json={"soNgayNhac": 10}).status_code == 200
    assert bs.get("/api/tra-cuu").json()["soNgayNhac"] == 10
    assert bs.put("/api/bien-soan/cai-dat", json={"soNgayNhac": 0}).status_code == 422
