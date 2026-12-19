"""GĐ7 – Sát hạch ngẫu nhiên, danh sách nhân viên, tổng hợp và xuất Excel"""
from io import BytesIO

from openpyxl import load_workbook

from tests.test_mo_phong import KB, nhat_ky_dung


def them_nv(bs, ten, chuc="ĐHV"):
    r = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": ten, "chucDanh": chuc})
    assert r.status_code == 200, r.text
    return r.json()


def nop(client, nv_id, kb, th="th1", log=None, tong=300, cap="sat-hach"):
    r = client.post("/api/dien-tap/nop", json={"nhanVien": nv_id, "cap": cap, "kichBan": kb["id"], "truongHop": th,
                                              "nhatKy": log if log is not None else nhat_ky_dung(kb, th), "tongGiay": tong})
    assert r.status_code == 200, r.text
    return r.json()


def test_nhan_vien_can_pin(client):
    assert client.get("/api/bien-soan/nhan-vien").status_code == 401
    assert client.post("/api/bien-soan/nhan-vien", json={"hoTen": "A"}).status_code == 401
    assert client.get("/api/bien-soan/sat-hach").status_code == 401
    assert client.get("/api/bien-soan/sat-hach/xuat").status_code == 401


def test_nhan_vien_trung_va_thieu_ten(bs):
    them_nv(bs, "Nguyễn Văn An")
    r = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": "  nguyễn  văn an "})
    assert r.status_code == 400 and "Đã có nhân viên" in r.json()["detail"]
    r = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": "  "})
    assert r.status_code == 400 and r.json()["detail"] == "Thiếu họ tên"


def test_boc_de_khong_lo_ten(client):
    r = client.post("/api/sat-hach/boc-de", json={"nhom": None})
    assert r.status_code == 200
    kb = r.json()
    assert kb["ten"] == "Đề sát hạch" and kb["nguon"] == ""
    assert kb["truongHopBoc"] in {t["id"] for t in kb["truongHop"]}
    assert all(t["nguon"] == "" and all(b["nguon"] == "" for b in t["buoc"]) for t in kb["truongHop"])
    assert client.post("/api/sat-hach/boc-de", json={"nhom": 2}).json()["id"] == KB
    r = client.post("/api/sat-hach/boc-de", json={"nhom": 1})
    assert r.status_code == 404 and "Chưa có kịch bản" in r.json()["detail"]


def test_boc_de_bo_qua_kich_ban_an(bs):
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}/an", json={"an": True}).status_code == 200
    assert bs.post("/api/sat-hach/boc-de", json={"nhom": None}).status_code == 404


def test_c41_luu_loc_va_xuat_excel(bs):
    a = them_nv(bs, "Nguyễn Văn An")
    b = them_nv(bs, "Trần Thị Bình", "Trưởng ca")
    assert {x["hoTen"] for x in bs.get("/api/sat-hach/nhan-vien").json()} == {"Nguyễn Văn An", "Trần Thị Bình"}
    kb = bs.post("/api/sat-hach/boc-de", json={"nhom": None}).json()
    r1 = nop(bs, a["id"], kb)
    assert r1["ketQua"]["tong"] == 100 and r1["ketQua"]["dat"]
    assert r1["kichBan"]["ten"] == "Trip MC 271 không thành công (50BF)"  # lộ tên sau khi nộp để đối chiếu
    # lượt thứ hai của An: chọn nhầm nguyên nhân SF6, bỏ bước cuối
    log = [x if x["loai"] != "nn" else {**x, "th": "th3-1"} for x in nhat_ky_dung(kb, "th1")[:-1]]
    r2 = nop(bs, a["id"], kb, log=log)
    nop(bs, b["id"], kb, th="th2")
    ds = bs.get("/api/bien-soan/sat-hach").json()
    assert len(ds) == 3
    cua_an = bs.get("/api/bien-soan/sat-hach", params={"nhanVien": a["id"]}).json()
    assert [x["id"] for x in cua_an] == [r2["id"], r1["id"]]
    x2 = cua_an[0]
    assert x2["hoTen"] == "Nguyễn Văn An" and x2["kichBanTen"].startswith("Trip MC 271") and x2["nhom"] == 2
    assert x2["cap"] == "sat-hach" and x2["cachCham"] == "moi" and not x2["dat"] and x2["nguyenNhan"] == 0
    assert any(s.startswith("Sai nguyên nhân") for s in x2["buocSai"]) and any(s.startswith("Thiếu") for s in x2["buocSai"])
    assert cua_an[1]["buocSai"] == []
    assert bs.get("/api/bien-soan/sat-hach", params={"nhom": 1}).json() == []
    assert len(bs.get("/api/bien-soan/sat-hach", params={"tu": "2000-01-01", "den": "2999-12-31"}).json()) == 3
    assert bs.get("/api/bien-soan/sat-hach", params={"den": "2000-01-01"}).json() == []
    # Excel đúng các lượt đang lọc
    r = bs.get("/api/bien-soan/sat-hach/xuat", params={"nhanVien": a["id"]})
    assert r.status_code == 200 and "attachment" in r.headers["content-disposition"]
    ws = load_workbook(BytesIO(r.content)).active
    rows = list(ws.iter_rows(values_only=True))
    assert rows[0][:3] == ("Ngày giờ", "Người tập", "Kịch bản")
    assert len(rows) == 3 and all(x[1] == "Nguyễn Văn An" for x in rows[1:])
    assert rows[2][4] == "Sát hạch" and rows[2][12] == "Đạt" and rows[2][11] == 100


def test_c42_an_nhan_vien_giu_ket_qua(bs):
    a = them_nv(bs, "Lê Văn Cường")
    kb = bs.post("/api/sat-hach/boc-de", json={}).json()
    nop(bs, a["id"], kb)
    r = bs.put(f"/api/bien-soan/nhan-vien/{a['id']}", json={"hoTen": "Lê Văn Cường", "chucDanh": "ĐHV", "an": True})
    assert r.status_code == 200 and r.json()["an"]
    assert bs.get("/api/sat-hach/nhan-vien").json() == []
    ds = bs.get("/api/bien-soan/nhan-vien").json()
    assert ds[0]["an"] and ds[0]["soLuot"] == 1
    assert [x["hoTen"] for x in bs.get("/api/bien-soan/sat-hach").json()] == ["Lê Văn Cường"]
    # người đã ẩn không nộp bài được
    r = bs.post("/api/dien-tap/nop", json={"nhanVien": a["id"], "cap": "luyen", "kichBan": kb["id"], "truongHop": "th1", "nhatKy": [], "tongGiay": 10})
    assert r.status_code == 400
