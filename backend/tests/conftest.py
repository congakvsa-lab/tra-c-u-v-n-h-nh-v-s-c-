import json
import os
import tempfile
from pathlib import Path

_tmp = Path(tempfile.mkdtemp())
os.environ["DATABASE_URL"] = "sqlite:///" + (_tmp / "test.db").as_posix()
os.environ["PDF_DIR"] = str(_tmp / "pdfs")
os.environ["BAO_CAO_DIR"] = str(_tmp / "bao-cao")
os.environ["PIN_BAN_DAU"] = "1234"

import pymupdf as fitz  # noqa: E402
import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app import logic, models  # noqa: E402,F401
from app.database import Base, SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402

GD1 = json.loads((Path(__file__).resolve().parents[1] / "scripts" / "du_lieu_thu_gd1.json").read_text(encoding="utf-8"))
SLUG = {"may-phat": "Máy phát", "o-truc": "Ổ trục", "nuoc": "Nước kỹ thuật (làm mát)",
        "dieu-toc": "Điều tốc và dầu điều tốc", "kich-tu": "Kích từ"}


def pdf_bytes(so_trang=172) -> bytes:
    doc = fitz.open()
    for k in range(so_trang):
        doc.new_page().insert_text((72, 72), f"Trang {k + 1}")
    data = doc.tobytes()
    doc.close()
    return data


@pytest.fixture
def client():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        logic.tao_mac_dinh(db)
    return TestClient(app)


@pytest.fixture
def bs(client):
    """Client đã nhập đúng mã PIN"""
    token = client.post("/api/pin", json={"pin": "1234"}).json()["token"]
    client.headers["X-Phien"] = token
    return client


@pytest.fixture
def tai_lieu(bs):
    r = bs.post("/api/bien-soan/tai-lieu", files={"file": ("QT-VH-09.pdf", pdf_bytes(), "application/pdf")},
                data={"ten": "Quy trình vận hành và xử lý sự cố tổ máy", "ma_hieu": "QT-VH-09", "lan": "04", "hieu_luc": "29/08/2025"})
    assert r.status_code == 200, r.text
    return r.json()


def body_tu_mau(item: dict, tl_id: int, he: dict) -> dict:
    b = {k: v for k, v in item.items() if k != "heThong"}
    b["taiLieuId"] = tl_id
    b["heThong"] = [he[SLUG[x]] for x in item["heThong"]]
    return b


@pytest.fixture
def gd1(bs, tai_lieu):
    """6 sự cố thử, đã duyệt. Trả về {điều: id}"""
    he = {h["ten"]: h["id"] for h in bs.get("/api/tra-cuu").json()["heThong"]}
    ids = {}
    for item in GD1:
        r = bs.post("/api/bien-soan/su-co", json=body_tu_mau(item, tai_lieu["id"], he))
        assert r.status_code == 200, r.text
        ids[item["dieu"]] = r.json()["id"]
        assert bs.post(f"/api/bien-soan/su-co/{ids[item['dieu']]}/duyet", json={"nguoi": "Trần Văn Bình"}).status_code == 200
    return ids
