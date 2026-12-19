"""GĐ13 – Soạn kịch bản theo bảng kiểm tra và bảng hành động: kiểm tra phân biệt (R17), lưu các phần mới, xuất/nhập (C69)"""
import copy

from app.dien_tap import phan_biet
from tests.test_dien_tap import kb_cua, nop, nv
from tests.test_mo_phong import KB, nhat_ky_dung

PB = "/api/bien-soan/kich-ban-phan-biet"
CHUA_PB_12 = "Trường hợp 1 và 2 không phân biệt được bằng mục kiểm tra nào"


def muc(kb, *ids):
    return [m for m in kb["mucKiemTra"] if m["id"] in ids]


def test_kich_ban_mau_du_muc_kiem_tra_khong_canh_bao(bs):
    assert bs.post(PB, json={"kichBan": kb_cua(bs)}).json() == {"canhBao": []}


def test_c66_chi_co_muc_sf6_thi_canh_bao_va_van_luu_duoc(bs):
    kb = kb_cua(bs)
    kb["mucKiemTra"] = muc(kb, "sf6")
    r = bs.post(PB, json={"kichBan": kb})
    assert r.status_code == 200
    cb = r.json()["canhBao"]
    assert CHUA_PB_12 in cb
    # th3-1 khác nhóm tín hiệu (B) nên không so với th1, th2
    assert not any("3 " in x and "phân biệt" in x for x in cb)
    assert "Trường hợp 1 chưa có mục cần kiểm tra" in cb and "Trường hợp 2 chưa có mục cần kiểm tra" in cb
    # vẫn lưu được, lúc lưu trả lại cảnh báo
    r = bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb})
    assert r.status_code == 200 and CHUA_PB_12 in r.json()["canhBao"]
    assert [m["id"] for m in kb_cua(bs)["mucKiemTra"]] == ["sf6"]
    # thêm mục cuộn cắt Trip: hết cảnh báo không phân biệt được
    kb["mucKiemTra"] = muc(kb_cua(bs), "sf6") + muc(_mau(), "trip-coil")
    cb = bs.post(PB, json={"kichBan": kb}).json()["canhBao"]
    assert CHUA_PB_12 not in cb and "Trường hợp 1 chưa có mục cần kiểm tra" not in cb


def _mau():
    """Bảng kiểm tra đủ 6 mục của kịch bản mẫu (lấy lại từ máy chủ trước khi sửa)"""
    from app.dien_tap import MUC_KT_50BF
    return {"mucKiemTra": copy.deepcopy(MUC_KT_50BF)}


def test_r17_o_trong_tinh_la_binh_thuong_va_khong_phan_biet_hoa_thuong():
    kb = {"truongHop": [{"id": "a", "nhomTH": "A"}, {"id": "b", "nhomTH": "A"}, {"id": "c", "nhomTH": "B"}],
          "mucKiemTra": [{"id": "m", "ketQua": {"a": "Bình thường.", "b": "", "c": "Hỏng"}, "can": ["a", "b", "c"]}]}
    assert phan_biet(kb) == ["Trường hợp 1 và 2 không phân biệt được bằng mục kiểm tra nào"]
    kb["mucKiemTra"][0]["ketQua"]["b"] = "Kẹt"
    assert phan_biet(kb) == []


def test_phan_biet_can_pin_va_kich_ban_sai_mau(client, bs):
    assert client.post(PB, json={"kichBan": kb_cua(bs)}, headers={"X-Phien": "sai"}).status_code in (401, 403)
    kb = kb_cua(bs)
    kb["mucKiemTra"] = [{"id": "x", "gi": "", "ketQua": {}, "can": []}]
    r = bs.post(PB, json={"kichBan": kb})
    assert r.status_code == 400 and "thiếu nội dung kiểm tra gì" in r.json()["detail"]


def test_luu_cac_phan_moi(bs):
    kb = kb_cua(bs)
    # bảng hành động: thêm "Xử lý ban đầu" cho một hành động khác, bỏ ở một hành động cũ
    hd = {h["id"]: h for h in kb["hanhDong"]}
    hd["theo-doi-dung"].pop("banDau", None)
    khac = next(h for h in kb["hanhDong"] if not h.get("banDau") and h["id"] != "theo-doi-dung")
    khac["banDau"] = True
    th = {t["id"]: t for t in kb["truongHop"]}
    th["th1"]["baiHoc"] = "Kiểm tra mạch TCS định kỳ"
    th["th2"]["dapAnBaoCao"] = {"hinhThuc": ["Báo cáo nhanh sự cố cho A0"]}
    th["th1"]["nguyHiem"] = [{"tb": "271", "tt": "dong"}]
    kb["dapAnBaoCao"] = {"hinhThuc": ["Báo cáo nhanh sự cố cho A0", "Báo cáo sự cố"]}
    kb["mucKiemTra"][0]["phut"] = 4
    r = bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb})
    assert r.status_code == 200, r.text
    moi = kb_cua(bs)
    ban_dau = {h["id"] for h in moi["hanhDong"] if h.get("banDau")}
    assert khac["id"] in ban_dau and "theo-doi-dung" not in ban_dau
    t = {x["id"]: x for x in moi["truongHop"]}
    assert t["th1"]["baiHoc"] == "Kiểm tra mạch TCS định kỳ" and t["th1"]["nguyHiem"] == [{"tb": "271", "tt": "dong"}]
    assert t["th2"]["dapAnBaoCao"]["hinhThuc"] == ["Báo cáo nhanh sự cố cho A0"]
    assert moi["dapAnBaoCao"]["hinhThuc"] == ["Báo cáo nhanh sự cố cho A0", "Báo cáo sự cố"]
    assert moi["mucKiemTra"][0]["phut"] == 4
    # hình thức báo cáo lạ thì bỏ
    kb["dapAnBaoCao"] = {"hinhThuc": ["Gọi điện cho ai đó"]}
    bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb})
    assert "dapAnBaoCao" not in kb_cua(bs)


def test_c67_thao_tac_nguy_hiem_moi_truong_hop(bs):
    kb = kb_cua(bs)
    for t in kb["truongHop"]:
        t["nguyHiem"] = [{"tb": "271", "tt": "dong"}]
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb}).status_code == 200
    kb = kb_cua(bs)
    log = nhat_ky_dung(kb, "th1") + [{"s": 999, "loai": "tt", "tb": "271", "tt": "dong", "text": ""}]
    kq = nop(bs, nv(bs), log)["ketQua"]
    assert kq["nghiemTrong"] and not kq["dat"]


def test_c69_xuat_nhap_giu_du_phan_moi(bs):
    kb = kb_cua(bs)
    kb["truongHop"][0]["baiHoc"] = "Bài học trường hợp 1"
    kb["truongHop"][1]["nguyHiem"] = [{"tb": "271", "tt": "dong"}]
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb}).status_code == 200
    goc = kb_cua(bs)
    file = bs.post("/api/bien-soan/kich-ban/xuat", json={"ma": [KB]}).json()
    r = bs.post("/api/bien-soan/kich-ban/nhap", json={"duLieu": file, "trung": "ban-moi"})
    assert r.status_code == 200, r.text
    ds = bs.get("/api/bien-soan/kich-ban").json()["kichBan"]
    ma_moi = next(x["id"] for x in ds if x["ten"].endswith("(nhập)"))
    moi = bs.get(f"/api/mo-phong/kich-ban/{ma_moi}").json()
    for k in ("mucKiemTra", "dapAnBaoCao", "hanhDong", "truongHop"):
        assert moi[k] == goc[k], k
    # chạy giống hệt: cùng nhật ký, cùng điểm
    a = nv(bs)
    log = nhat_ky_dung(goc, "th2")
    r1 = bs.post("/api/dien-tap/nop", json={"nhanVien": a, "cap": "luyen", "kichBan": KB, "truongHop": "th2", "nhatKy": log, "tongGiay": 300}).json()
    r2 = bs.post("/api/dien-tap/nop", json={"nhanVien": a, "cap": "luyen", "kichBan": ma_moi, "truongHop": "th2", "nhatKy": log, "tongGiay": 300}).json()
    assert r1["ketQua"]["tong"] == r2["ketQua"]["tong"] == 100
