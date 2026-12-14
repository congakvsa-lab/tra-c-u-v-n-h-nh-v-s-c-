# Trang chủ phải luôn được trình duyệt hỏi lại, để thấy ngay bản mới sau mỗi lần cập nhật
from app import main


def test_trang_chu_khong_giu_ban_cu(client, tmp_path, monkeypatch):
    (tmp_path / "assets").mkdir()
    (tmp_path / "index.html").write_text("<html></html>", encoding="utf-8")
    (tmp_path / "assets" / "index-abc.js").write_text("x", encoding="utf-8")
    monkeypatch.setattr(main, "DIST", tmp_path)
    for duong in ("/", "/index.html", "/lien-dong"):
        r = client.get(duong)
        assert r.status_code == 200
        assert r.headers["cache-control"] == "no-cache"
    r = client.get("/assets/index-abc.js")
    assert "immutable" in r.headers["cache-control"]
