"""GĐ6 – Soạn kịch bản, nhập và xuất file (F23, R13, C39, C40)"""
import json
import re
from pathlib import Path

KB = "50bf-mc271"


def doi_271_sang_272(kb: dict) -> dict:
    """Đổi các thiết bị ngăn 271 sang ngăn 272 tương ứng (271-1 -> 272-2, 271-4 -> 272-3, ...)"""
    bang = {"271-15": "272-25", "271-45": "272-35", "271-1": "272-2", "271-4": "272-3", "271": "272"}
    s = json.dumps(kb, ensure_ascii=False)
    for a, b in bang.items():
        s = re.sub(rf'"{re.escape(a)}"', f'"{b}"', s)
    return json.loads(s)


def test_can_pin(client):
    assert client.get("/api/bien-soan/kich-ban").status_code == 401
    assert client.post(f"/api/bien-soan/kich-ban/{KB}/nhan-ban").status_code == 401


def test_nhan_ban_doi_sang_272_c39(bs):
    r = bs.post(f"/api/bien-soan/kich-ban/{KB}/nhan-ban")
    assert r.status_code == 200, r.text
    ban_sao = r.json()
    assert ban_sao["ten"] == "Trip MC 271 không thành công (50BF) (bản sao)" and ban_sao["id"] != KB
    kb = doi_271_sang_272(ban_sao)
    kb["ten"] = "Trip MC 272 không thành công (50BF)"
    r = bs.put(f"/api/bien-soan/kich-ban/{ban_sao['id']}", json={"kichBan": kb})
    assert r.status_code == 200, r.text
    ma = r.json()["id"]
    ds = bs.get("/api/mo-phong/kich-ban").json()["kichBan"]
    assert "Trip MC 272 không thành công (50BF)" in [k["ten"] for k in ds]
    moi = bs.get(f"/api/mo-phong/kich-ban/{ma}").json()
    assert moi["truongHop"][0]["boQuaLD"] == ["272-2", "272-3"]
    # chạy được: kiểm tra liên động và chấm điểm với kịch bản mới
    st = moi["banDau"]["tt"]
    assert bs.post("/api/mo-phong/lien-dong", json={"kichBan": ma, "truongHop": "th1", "tb": "272-2", "tt": "mo", "trangThai": st}).json()["viPham"] is None
    th = moi["truongHop"][0]
    log = [{"s": 10, "loai": "nn", "th": "th1", "text": ""}] + [
        {"s": 20 + i, "loai": "hd", "hd": b["hd"], "text": ""} if "hd" in b else {"s": 20 + i, "loai": "tt", "tb": b["tb"], "tt": b["tt"], "text": ""}
        for i, b in enumerate(th["buoc"])]
    nv = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": "Người thử"}).json()
    kq = bs.post("/api/dien-tap/nop", json={"nhanVien": nv["id"], "cap": "hoc", "kichBan": ma, "truongHop": "th1", "nhatKy": log, "tongGiay": 60}).json()["ketQua"]
    assert kq["hanhDong"] == 40 and kq["nguyenNhan"] == 30
    # xóa tên rồi lưu: báo thiếu tên
    r = bs.put(f"/api/bien-soan/kich-ban/{ma}", json={"kichBan": {**moi, "ten": " "}})
    assert r.status_code == 400 and "Thiếu tên kịch bản" in r.json()["detail"]


def test_kiem_tra_hop_le_r13(bs):
    kb = bs.get(f"/api/mo-phong/kich-ban/{KB}").json()
    sai = json.loads(json.dumps(kb))
    sai["ten"] = "Thử lỗi"
    sai["truongHop"][0]["buoc"].append({"tb": "999-9", "tt": "mo"})
    sai["truongHop"][1]["buoc"].append({"hd": "bay-dong-271"})
    sai["truongHop"][2]["buoc"] = []
    sai["banDau"]["tt"]["XYZ"] = "dong"
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": sai})
    assert r.status_code == 400
    loi = r.json()["detail"]
    assert "thiết bị «999-9» không có trên sơ đồ" in loi
    assert "bước bẫy không được là bước đúng" in loi
    assert "cần ít nhất một bước đúng" in loi
    assert "Trạng thái ban đầu: thiết bị «XYZ» không có trên sơ đồ" in loi
    # trùng tên với kịch bản đã có
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": kb})
    assert r.status_code == 400 and "Đã có kịch bản tên" in r.json()["detail"]
    # thiếu nhóm, thiếu trường hợp
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": {"ten": "Mới", "banDau": kb["banDau"], "thoiGianChuan": 5}})
    loi = r.json()["detail"]
    assert "Chưa chọn nhóm" in loi and "Cần ít nhất một trường hợp" in loi


def test_them_an_xoa(bs):
    kb = bs.get(f"/api/mo-phong/kich-ban/{KB}").json()
    r = bs.post("/api/bien-soan/kich-ban", json={"kichBan": {**kb, "ten": "Kịch bản thử – ẩn"}})
    assert r.status_code == 200, r.text
    ma = r.json()["id"]
    assert bs.put(f"/api/bien-soan/kich-ban/{ma}/an", json={"an": True}).json()["an"] is True
    assert ma not in [k["id"] for k in bs.get("/api/mo-phong/kich-ban").json()["kichBan"]]
    assert bs.get(f"/api/mo-phong/kich-ban/{ma}").status_code == 200  # vẫn xem thử được
    assert [k["an"] for k in bs.get("/api/bien-soan/kich-ban").json()["kichBan"] if k["id"] == ma] == [True]
    assert bs.delete(f"/api/bien-soan/kich-ban/{ma}").status_code == 200
    assert bs.get(f"/api/mo-phong/kich-ban/{ma}").status_code == 404


def test_xuat_xoa_nhap_lai_c40(bs):
    goc = bs.post(f"/api/bien-soan/kich-ban/{KB}/nhan-ban").json()
    ma = goc["id"]
    file = bs.post("/api/bien-soan/kich-ban/xuat", json={"ma": [ma]}).json()
    assert file["loai"] == "kich-ban-mo-phong" and len(file["kichBan"]) == 1
    assert bs.delete(f"/api/bien-soan/kich-ban/{ma}").status_code == 200
    r = bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file})
    assert r.json() == {"canHoi": False, "them": 1, "ghiDe": 0, "boQua": 0}
    lai = next(k for k in bs.get("/api/mo-phong/kich-ban").json()["kichBan"] if k["ten"] == goc["ten"])
    nd = bs.get(f"/api/mo-phong/kich-ban/{lai['id']}").json()
    bo = lambda x: {k: v for k, v in x.items() if k != "id"}  # noqa: E731
    assert bo(nd) == bo(goc)  # chạy giống hệt
    # nhập lại lần nữa: hỏi
    r = bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file}).json()
    assert r == {"canHoi": True, "trung": [goc["ten"]]}
    assert bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file, "trung": "bo-qua"}).json()["boQua"] == 1
    assert bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file, "trung": "ghi-de"}).json()["ghiDe"] == 1
    assert bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file, "trung": "ban-moi"}).json()["them"] == 1
    ten = [k["ten"] for k in bs.get("/api/bien-soan/kich-ban").json()["kichBan"]]
    assert ten.count(goc["ten"]) == 1 and f"{goc['ten']} (nhập)" in ten


def test_nhap_file_sai_mau(bs):
    r = bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": {"abc": 1}})
    assert r.status_code == 400 and "không đúng mẫu" in r.json()["detail"]
    r = bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": {"kichBan": [{"ten": "X", "nhom": 9}]}})
    assert r.status_code == 400 and "«X»: Chưa chọn nhóm" in r.json()["detail"]
    assert len(bs.get("/api/bien-soan/kich-ban").json()["kichBan"]) == 1  # không lưu gì


def test_danh_sach_thiet_bi_khop_so_do():
    """Danh sách thiết bị máy chủ dùng để kiểm tra phải khớp với sơ đồ trên giao diện"""
    goc = Path(__file__).resolve().parents[2]
    ts = (goc / "frontend/src/app/soDoDN4.ts").read_text(encoding="utf-8")
    # thiết bị ghi rời { id: "..." } và thiết bị ghi theo hàng ["272", "mc", 295]
    tren_so_do = re.findall(r'\{ id: "([^"]+)"', ts)
    tren_so_do += re.findall(r'\["([^"]+)", "(?:mc|dcl|dtd)", \d+\]', ts)
    ds = json.loads((goc / "backend/app/thiet_bi_dn4.json").read_text(encoding="utf-8"))["thietBi"]
    assert sorted(tren_so_do) == sorted(ds)
