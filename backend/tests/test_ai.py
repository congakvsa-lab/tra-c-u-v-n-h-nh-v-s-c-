"""GĐ2: AI soạn nháp (dùng câu trả lời lưu sẵn, không gọi AI thật) và kiểm tra R1–R4"""
import json
from pathlib import Path
from types import SimpleNamespace

import pytest

from app import ai_soan
from app.pdf_text import Dieu, chuan_hoa_dau, doc_trang, tach_dieu

FIX = Path(__file__).parent / "fixtures"
ROOT = Path(__file__).resolve().parents[2]
MAU = sorted((ROOT / "samples").glob("*QT-VH-09*.pdf"))


def goc(n: int) -> tuple[Dieu, str]:
    j = json.loads((FIX / f"goc_dieu_{n}.json").read_text(encoding="utf-8"))
    return Dieu(**j["dieu"]), j["chu_trang"]


def tra_loi(n: int) -> dict:
    return json.loads((FIX / f"ai_dieu_{n}.json").read_text(encoding="utf-8"))


def trang_gia(*so: int) -> list[str]:
    """Chữ các trang (trang 1 ở vị trí 0) dựng từ chữ gốc của vài điều, có tiêu đề trang lặp lại"""
    trang = [""] * 172
    for n in so:
        d, _ = goc(n)
        trang[d.trang_tu - 1] += "\n" + d.van_ban
    return trang


def fake_ai(d: Dieu, ds_he_thong: list[str]) -> dict:
    """Câu trả lời lưu sẵn nếu có, không thì bản nháp tối thiểu lấy chữ từ bản gốc"""
    f = FIX / f"ai_dieu_{d.so}.json"
    if f.exists():
        return json.loads(f.read_text(encoding="utf-8"))
    la = not d.ten.startswith("Định nghĩa")
    return {"la_su_co": la, "ten": d.ten, "muc": "bao-dong", "he_thong": ds_he_thong[:1], "tin_hieu": [], "hien_tuong": [],
            "nguyen_nhan": [], "buoc": [{"so": 1, "text": "x", "dieu_kien": "", "nguon": "x"}] if la else [],
            "luu_y": [], "bao_cao": [], "tu_khoa": []}


@pytest.fixture
def soan(bs, tai_lieu, monkeypatch):
    """Chạy AI soạn (đồng bộ, câu trả lời lưu sẵn) trên trang giả gồm các điều mẫu"""
    def run(so=(98, 112, 121, 169, 196), goi=fake_ai, tu=83, den=162):
        monkeypatch.setattr(ai_soan, "doc_trang", lambda path: trang_gia(*so))
        monkeypatch.setattr(ai_soan, "bat_dau", lambda lan_id: ai_soan.chay_lan_soan(lan_id, goi))
        r = bs.post("/api/bien-soan/ai-soan", json={"taiLieuId": tai_lieu["id"], "tu": tu, "den": den})
        assert r.status_code == 200, r.text
        return bs.get(f"/api/bien-soan/ai-soan/{r.json()['id']}").json()
    return run


def nhap(bs, dieu):
    return next(x for x in bs.get("/api/bien-soan/su-co").json() if x["dieu"] == dieu)


# ---------- Đọc PDF ----------

def test_chuan_hoa_dau_tach_roi():
    assert chuan_hoa_dau("dâ`u") == "dầu"
    assert chuan_hoa_dau("nhờ") == "nhờ"


def test_tach_dieu_tu_chu_trang():
    ds = tach_dieu(trang_gia(112, 121), 100, 111)
    assert [d.so for d in ds] == [112, 121]
    d112 = ds[0]
    assert (d112.trang_tu, d112.so_buoc_goc) == (100, 6)


@pytest.mark.skipif(not MAU, reason="Không có file PDF mẫu trong samples/")
def test_pdf_mau_du_116_dieu():
    ds = tach_dieu(doc_trang(MAU[0]), 83, 162)
    assert [d.so for d in ds] == list(range(89, 205))
    d = {x.so: x for x in ds}
    assert (d[112].trang_tu, d[112].trang_den, d[112].so_buoc_goc) == (100, 101, 6)
    assert d[169].so_buoc_goc == 7 and d[197].so_buoc_goc is None
    assert any("EV14" in x for x in d[112].dien_bien_nhom)


# ---------- Lượt soạn ----------

def test_soan_bao_cao_va_bo_qua_dinh_nghia(bs, soan):  # C11 (trên trang giả)
    lan = soan()
    assert lan["trangThai"] == "xong" and lan["loi"] is None
    kq = lan["ketQua"]
    assert kq["soan"] == [98, 112, 121, 169] and kq["khong_phai_su_co"] == [196]
    assert lan["daXuLy"] == lan["tong"] == 5
    ds = bs.get("/api/bien-soan/su-co").json()
    assert sorted(x["dieu"] for x in ds) == [98, 112, 121, 169]
    assert all(x["trangThai"] == "nhap" and x["doAi"] for x in ds)
    # Bản nháp chưa hiện ở tra cứu
    assert bs.get("/api/tra-cuu").json()["suCo"] == []


def test_dieu_nhay_coc_bao_bo_sot(soan):
    kq = soan(so=(112, 121))["ketQua"]
    assert {x["dieu"] for x in kq["bo_sot"]} == set(range(113, 121))


def test_chay_lai_bo_qua_dieu_da_co(soan):
    soan()
    kq = soan()["ketQua"]
    assert kq["soan"] == [] and kq["da_co"] == [98, 112, 121, 169]


def test_loi_ai_dung_luot_khong_mat_ban_da_soan(bs, soan):
    def goi(d, ds):
        if d.so == 121:
            raise ai_soan.LoiAI("Tài khoản AI đã hết tiền.", True)
        return fake_ai(d, ds)
    monkey = soan(goi=goi)
    assert monkey["trangThai"] == "loi" and "hết tiền" in monkey["loi"]
    assert 121 in {x["dieu"] for x in monkey["ketQua"]["bo_sot"]}
    # Các điều đã soạn xong trước đó vẫn còn
    assert set(monkey["ketQua"]["soan"]) <= {x["dieu"] for x in bs.get("/api/bien-soan/su-co").json()}


def test_khong_chay_hai_luot_cung_luc(bs, tai_lieu, monkeypatch):
    monkeypatch.setattr(ai_soan, "bat_dau", lambda lan_id: None)  # để lượt đầu ở trạng thái đang chạy
    assert bs.post("/api/bien-soan/ai-soan", json={"taiLieuId": tai_lieu["id"], "tu": 83, "den": 162}).status_code == 200
    assert bs.post("/api/bien-soan/ai-soan", json={"taiLieuId": tai_lieu["id"], "tu": 83, "den": 162}).status_code == 409
    assert bs.post("/api/bien-soan/ai-soan", json={"taiLieuId": tai_lieu["id"], "tu": 90, "den": 500}).status_code == 400


# ---------- Nội dung bản nháp ----------

def test_c12_dieu_121_va_98(bs, soan):
    soan()
    s = nhap(bs, 121)
    assert len(s["nguyenNhan"]) == 3
    assert [b["dieuKien"] for b in s["xuLyTiep"]] == ["Nguyên nhân 1, 2", "Nguyên nhân 3"]
    assert "01D63-03(02D63-03)" in s["xuLyTiep"][1]["text"]
    assert len(s["xuLyNgay"]) == 1 and not s["khongTach"]
    assert any("Loss of exc. trip" in t for t in nhap(bs, 98)["tinHieu"])
    s169 = nhap(bs, 169)
    assert s169["khongTach"] and len(s169["xuLyNgay"]) == 7
    s112 = nhap(bs, 112)
    assert s112["tu"] == 100


def test_ban_sach_khong_co_dau(bs, soan):
    soan()
    for n in (112, 121, 169):
        assert nhap(bs, n)["dau"] == [], n


def test_r1_dong_khong_co_trong_ban_goc(bs, soan):
    soan()
    s = nhap(bs, 112)
    s["luuY"] = [{"text": "Mang găng tay cách điện khi thao tác.", "boSung": False}]
    s = bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).json()
    assert [(d["kind"], d["field"]) for d in s["dau"]] == [("khong_co_nguon", "luuY")]
    # Ghi rõ là bổ sung thì không đòi nguồn
    s["luuY"][0]["boSung"] = True
    assert bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).json()["dau"] == []


def test_c13_sua_so_lieu_chan_duyet_den_khi_da_soat(bs, soan):
    soan()
    s = nhap(bs, 121)
    s["hienTuong"][0] = s["hienTuong"][0].replace("4,7 MPa", "4,5 MPa")
    s = bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).json()
    so_lieu = [d for d in s["dau"] if d["kind"] == "so_lieu_la"]
    assert len(so_lieu) == 1 and so_lieu[0]["field"] == "hienTuong" and so_lieu[0]["index"] == 0
    assert "4,5" in so_lieu[0]["note"]
    r = bs.post(f"/api/bien-soan/su-co/{s['id']}/duyet", json={"nguoi": "Trần Văn Bình"})
    assert r.status_code == 400 and "Đã soát" in r.json()["detail"]
    for d in s["dau"]:
        s = bs.post(f"/api/bien-soan/su-co/{s['id']}/da-soat", json={"key": d["key"]}).json()
    assert all(d["daSoat"] for d in s["dau"])
    assert bs.post(f"/api/bien-soan/su-co/{s['id']}/duyet", json={"nguoi": "Trần Văn Bình"}).status_code == 200


def test_c14_xoa_buoc_canh_bao_thieu_buoc(bs, soan):
    soan()
    s = nhap(bs, 112)
    s["xuLyTiep"] = s["xuLyTiep"][:-1]
    s = bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).json()
    thieu = [d for d in s["dau"] if d["kind"] == "thieu_buoc"]
    assert len(thieu) == 1 and "5 bước" in thieu[0]["note"] and "6 bước" in thieu[0]["note"]


def test_da_soat_khoa_sai(bs, soan):
    soan()
    s = nhap(bs, 112)
    assert bs.post(f"/api/bien-soan/su-co/{s['id']}/da-soat", json={"key": "khong-co"}).status_code == 400


def test_nhap_tay_khong_kiem_r1_r3(bs, gd1):
    assert all(x["dau"] == [] for x in bs.get("/api/bien-soan/su-co").json())


@pytest.mark.skipif(not MAU, reason="Không có file PDF mẫu trong samples/")
def test_c11_pdf_mau_115_ban_nhap(bs, tai_lieu, monkeypatch):
    monkeypatch.setattr(ai_soan, "doc_trang", lambda path: doc_trang(MAU[0]))
    monkeypatch.setattr(ai_soan, "bat_dau", lambda lan_id: ai_soan.chay_lan_soan(lan_id, fake_ai))
    lan = bs.post("/api/bien-soan/ai-soan", json={"taiLieuId": tai_lieu["id"], "tu": 83, "den": 162}).json()
    kq = bs.get(f"/api/bien-soan/ai-soan/{lan['id']}").json()["ketQua"]
    assert kq["soan"] == list(range(89, 196)) + list(range(197, 205))
    assert kq["khong_phai_su_co"] == [196] and kq["bo_sot"] == []
    assert len(bs.get("/api/bien-soan/su-co").json()) == 115


# ---------- Gọi AI ----------

class _Client:
    def __init__(self, msg):
        self.msg = msg
        stream = lambda **kw: SimpleNamespace(__enter__=None)  # noqa: E731
        del stream

    @property
    def messages(self):
        return self

    @property
    def beta(self):
        return self

    def stream(self, **kw):
        msg = self.msg

        class _S:
            def __enter__(self):
                return SimpleNamespace(get_final_message=lambda: msg)

            def __exit__(self, *a):
                return False
        return _S()


def test_goi_ai_doc_json(monkeypatch):
    d, _ = goc(121)
    msg = SimpleNamespace(stop_reason="end_turn", content=[SimpleNamespace(type="text", text=json.dumps(tra_loi(121)))])
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-opus-5-5")
    monkeypatch.setattr(ai_soan, "_client", lambda: _Client(msg))
    assert ai_soan.goi_ai(d, ["Điều tốc và dầu điều tốc"])["ten"].startswith("Áp lực dầu")


def test_goi_ai_tu_choi_va_thieu_model(monkeypatch):
    d, _ = goc(121)
    msg = SimpleNamespace(stop_reason="refusal", content=[])
    monkeypatch.setattr(ai_soan, "_client", lambda: _Client(msg))
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-opus-5-5")
    with pytest.raises(ai_soan.LoiAI, match="từ chối"):
        ai_soan.goi_ai(d, [])
    monkeypatch.setenv("ANTHROPIC_MODEL", "")
    with pytest.raises(ai_soan.LoiAI) as e:
        ai_soan.goi_ai(d, [])
    assert e.value.dung_ca_luot
