"""GĐ8 – Tạo kịch bản từ biên bản diễn tập PDF bằng AI (F25, R14). Không gọi AI thật: dùng câu trả lời lưu sẵn."""
import json
from pathlib import Path

import pymupdf
import pytest

from app import ai_kich_ban, ai_soan

FIX = json.loads((Path(__file__).parent / "fixtures" / "ai_bien_ban_82.json").read_text(encoding="utf-8"))


def pdf(trang: int = 5, chu: bool = True) -> bytes:
    d = pymupdf.open()
    for i in range(trang):
        p = d.new_page()
        if chu:
            p.insert_text((50, 80), f"BIEN BAN DIEN TAP SU CO - So 82/DN4_CA5 - trang {i + 1}", fontsize=11)
            p.insert_text((50, 110), "IV. NOI DUNG DIEN TAP: 1. Tinh huong gia thiet truoc khi dien tap; 4. Xu ly: co lap MC 271", fontsize=9)
    return d.tobytes()


def gui(bs, data: bytes, ten="bien-ban-82.pdf"):
    return bs.post("/api/bien-soan/kich-ban/tu-pdf", files={"file": (ten, data, "application/pdf")})


@pytest.fixture
def ai_gia(monkeypatch):
    goi = {}

    def gia(system, noi_dung, schema, **kw):
        assert kw.get("strict") is False  # khuôn quá lớn để ép khuôn
        goi["noi_dung"] = noi_dung
        return json.loads(json.dumps(FIX))
    monkeypatch.setattr(ai_kich_ban, "goi_json", gia)
    return goi


def test_can_pin(client):
    assert gui(client, pdf()).status_code == 401


def test_c43_dien_san_khong_luu(bs, ai_gia):
    truoc = len(bs.get("/api/bien-soan/kich-ban").json())
    r = gui(bs, pdf())
    assert r.status_code == 200, r.text
    d = r.json()
    kb = d["kichBan"]
    assert "MC 271" in kb["ten"] and "50BF" in kb["ten"] and kb["nhom"] == 2 and "Biên bản 82" in kb["nguon"]
    assert len(kb["truongHop"]) == 3 and any("SF6" in t["ten"] for t in kb["truongHop"])
    tb1 = [(b["tb"], b["tt"]) for b in kb["truongHop"][0]["buoc"] if "tb" in b]
    assert tb1[:4] == [("271-1", "mo"), ("271-4", "mo"), ("271-15", "dong"), ("271-45", "dong")]
    # vận hành bình thường: máy cắt đóng, tiếp địa mở
    assert kb["banDau"]["tt"]["271"] == "dong" and kb["banDau"]["tt"]["271-15"] == "mo" and kb["banDau"]["tt"]["QFB5"] == "mo"
    assert d["loi"] == []
    # chưa lưu gì
    assert len(bs.get("/api/bien-soan/kich-ban").json()) == truoc
    # gửi AI đủ danh sách thiết bị và tủ rơ-le, kèm chữ biên bản
    chu = ai_gia["noi_dung"][1]["text"]
    assert "271-45" in chu and "REC670" in chu and "BIEN BAN DIEN TAP" in chu


def test_c44_o_can_chu_y_va_luu(bs, ai_gia):
    d = gui(bs, pdf()).json()
    cy = d["chuY"]
    bay = [h["id"] for h in d["kichBan"]["hanhDong"] if h.get("bay")]
    assert bay and all(f"hd:{h}" in cy for h in bay)
    assert "moc:0" in cy and "giây" in cy["moc:0"]
    vi_tri = [j for j, b in enumerate(d["kichBan"]["truongHop"][0]["buoc"]) if b.get("tb", "").startswith("271-")]
    assert all(f"buoc:0:{j}" in cy and "cô lập" in cy[f"buoc:0:{j}"] for j in vi_tri)
    # sửa sai thiết bị: không lưu được
    kb = json.loads(json.dumps(d["kichBan"]))
    kb["truongHop"][0]["buoc"][vi_tri[0]]["tb"] = "999"
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": kb})
    assert r.status_code == 400 and "«999» không có trên sơ đồ" in r.json()["detail"]
    # lưu bản đúng: có trong Mô phỏng
    kb2 = {**d["kichBan"], "ten": d["kichBan"]["ten"] + " (từ PDF)"}
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": kb2})
    assert r.status_code == 200, r.text
    assert any(k["ten"] == kb2["ten"] for k in bs.get("/api/mo-phong/kich-ban").json()["kichBan"])


def test_ai_dung_thiet_bi_la_bao_loi(bs, monkeypatch):
    sai = json.loads(json.dumps(FIX))
    sai["truongHop"][0]["buoc"].append({"hd": "", "tb": "271-9", "tt": "mo", "nguon": "", "ghiChu": ""})
    monkeypatch.setattr(ai_kich_ban, "goi_json", lambda *a, **k: sai)
    d = gui(bs, pdf()).json()
    assert any("«271-9» không có trên sơ đồ" in x for x in d["loi"])


def test_c45_file_khong_doc_duoc(bs, ai_gia):
    r = gui(bs, pdf(chu=False), "scan.pdf")
    assert r.status_code == 400 and "bản scan" in r.json()["detail"]
    r = gui(bs, b"khong phai pdf", "a.docx")
    assert r.status_code == 400 and "không phải PDF" in r.json()["detail"]
    r = gui(bs, pdf(31))
    assert r.status_code == 400 and "quá 30 trang" in r.json()["detail"]
    assert "noi_dung" not in ai_gia  # không gọi AI


def test_c45_chua_co_khoa(bs, monkeypatch):
    monkeypatch.setenv("ANTHROPIC_MODEL", "claude-opus-5-5")

    def khong_khoa():
        raise TypeError("Could not resolve authentication method")
    monkeypatch.setattr(ai_soan, "_client", khong_khoa)
    r = gui(bs, pdf())
    assert r.status_code == 503 and "Chưa có khóa AI" in r.json()["detail"]


def test_khong_phai_bien_ban(bs, monkeypatch):
    monkeypatch.setattr(ai_kich_ban, "goi_json", lambda *a, **k: {**FIX, "laBienBan": False})
    r = gui(bs, pdf())
    assert r.status_code == 400 and "không thấy nội dung diễn tập" in r.json()["detail"]


def _hop(x, s, duong="$"):
    """Kiểm tra gọn theo SCHEMA (đủ cho các kiểu dùng ở đây)"""
    t = s.get("type")
    if t == "object":
        assert isinstance(x, dict), duong
        assert set(x) == set(s["required"]) == set(s["properties"]), (duong, set(x) ^ set(s["properties"]))
        for k, v in x.items():
            _hop(v, s["properties"][k], f"{duong}.{k}")
    elif t == "array":
        assert isinstance(x, list), duong
        for i, v in enumerate(x):
            _hop(v, s["items"], f"{duong}[{i}]")
    else:
        kieu = {"string": str, "boolean": bool, "integer": int, "number": (int, float)}[t]
        assert isinstance(x, kieu) and not (t in ("integer", "number") and isinstance(x, bool)), duong
        if "enum" in s:
            assert x in s["enum"], (duong, x)


def test_cau_tra_loi_luu_san_dung_dang():
    _hop(FIX, ai_kich_ban.SCHEMA)


def test_doc_json_bo_chu_thua():
    from app.ai_soan import doc_json, LoiAI
    assert doc_json('```json\n{"a": 1}\n```') == {"a": 1}
    assert doc_json('Đây là kết quả: {"a": {"b": 2}} xong.') == {"a": {"b": 2}}
    for xau in ("không có json", "[1, 2]", '{"a": '):
        with pytest.raises(LoiAI):
            doc_json(xau)


def test_ai_thieu_truong_van_doc_duoc(monkeypatch):
    monkeypatch.setattr(ai_kich_ban, "goi_json", lambda *a, **k: {"laBienBan": True, "truongHop": [{"buoc": [{"tb": "271-1"}]}], "hanhDong": [{"ten": "x"}]})
    kq = ai_kich_ban.tao_tu_bien_ban(pdf())
    assert kq["kichBan"]["truongHop"][0]["buoc"][0] == {"tb": "271-1", "tt": "mo"}


def test_gui_ca_file_pdf_cho_ai(monkeypatch):
    nhan = {}

    def gia(system, noi_dung, schema, **kw):
        nhan["nd"] = noi_dung
        return FIX
    monkeypatch.setattr(ai_kich_ban, "goi_json", gia)
    ai_kich_ban.tao_tu_bien_ban(pdf())
    assert nhan["nd"][0]["type"] == "document" and nhan["nd"][0]["source"]["media_type"] == "application/pdf"
    assert "<bien_ban>" in nhan["nd"][1]["text"]


def test_bao_thieu_bay_ten_dai_nut_thua(monkeypatch):
    ai = json.loads(json.dumps(FIX))
    ai["hanhDong"] = [h for h in ai["hanhDong"] if not h["bay"]]
    ai["hanhDong"][0]["ten"] = "x" * 80
    ai["hanhDong"].append({"id": "thua", "ten": "Nút thừa", "ketQua": "", "bay": False, "ghiChu": ""})
    monkeypatch.setattr(ai_kich_ban, "goi_json", lambda *a, **k: ai)
    kq = ai_kich_ban.tao_tu_bien_ban(pdf())
    assert any("0 bước bẫy" in g for g in kq["ghiChuKhac"])
    assert "rút gọn" in kq["chuY"][f"hd:{ai['hanhDong'][0]['id']}"]
    assert "không nằm trong bước nào" in kq["chuY"]["hd:thua"]
