"""GĐ12 – Diễn tập 7 bước: chấm điểm (R16), bốc trường hợp (R18), lịch ôn (R19), lưu lượt theo người"""
from datetime import date, timedelta

from tests.test_mo_phong import KB, nhat_ky_dung


def nv(bs, ten="Nguyễn Văn An"):
    r = bs.post("/api/bien-soan/nhan-vien", json={"hoTen": ten, "chucDanh": "ĐHV"})
    assert r.status_code == 200, r.text
    return r.json()["id"]


def kb_cua(client):
    return client.get(f"/api/mo-phong/kich-ban/{KB}").json()


def nop(client, nv_id, log, th="th1", giay=300, cap="luyen"):
    r = client.post("/api/dien-tap/nop", json={"nhanVien": nv_id, "cap": cap, "kichBan": KB, "truongHop": th, "nhatKy": log, "tongGiay": giay})
    assert r.status_code == 200, r.text
    return r.json()


def test_lam_dung_du_100_diem(bs):
    a, kb = nv(bs), kb_cua(bs)
    kq = nop(bs, a, nhat_ky_dung(kb, "th1"))["ketQua"]
    # kiểm tra bao-ve 2' + rec670 2' + trip-coil 5' = 9 phút cộng vào đồng hồ: 300 + 540 giây ≤ 20 phút chuẩn
    assert kq["tongGiay"] == 840 and kq["chuanPhut"] == 20
    assert (kq["kiemTra"], kq["nguyenNhan"], kq["hanhDong"], kq["thoiGian"], kq["tong"]) == (20, 20, 40, 20, 100)
    assert kq["dat"] and kq["nguyenNhanDung"] and kq["canKiemTra"] == ["bao-ve", "rec670", "trip-coil"]
    assert all(x["danhGia"] == "dung" for x in kq["doiChieu"])


def test_thieu_kiem_tra_tru_theo_ti_le(bs):
    a, kb = nv(bs), kb_cua(bs)
    log = [x for x in nhat_ky_dung(kb, "th1") if x.get("muc") != "trip-coil"]
    kq = nop(bs, a, log)["ketQua"]
    assert kq["kiemTra"] == 13.3 and kq["daKiemTra"] == ["bao-ve", "rec670"] and kq["tong"] == 93


def test_c57_nguyen_nhan_sai_va_cung_nhom(bs):
    a, kb = nv(bs), kb_cua(bs)
    # có mục kiểm tra phân biệt được th1 và th2 (cuộn Trip) nên chọn th2 cho th1 là sai
    kq = nop(bs, a, nhat_ky_dung(kb, "th1", nn="th2"))["ketQua"]
    assert not kq["nguyenNhanDung"] and kq["nguyenNhan"] == 0 and kq["tong"] == 80
    # bỏ hết mục kiểm tra: th1, th2 cùng nhóm tín hiệu, không phân biệt được nên đều tính đúng
    kb2 = {k: v for k, v in kb.items() if k != "mucKiemTra"}
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb2}).status_code == 200
    kq = nop(bs, a, nhat_ky_dung(kb2, "th1", nn="th2"))["ketQua"]
    assert kq["nguyenNhanDung"] and kq["coKiemTra"] is False and kq["kiemTra"] is None and kq["tong"] == 100
    # chọn nhầm nhóm khác (SF6): mất phần Nguyên nhân, thang đổi về 100 khi không có Kiểm tra: 60/80 = 75, không đạt
    kq = nop(bs, a, nhat_ky_dung(kb2, "th1", nn="th3-1"))["ketQua"]
    assert kq["tong"] == 75 and not kq["dat"] and kq["nguyenNhanChon"].startswith("Áp lực khí SF6")


def test_hanh_dong_khong_thuoc_va_bo_chon(bs):
    a, kb = nv(bs), kb_cua(bs)
    them = {"s": 999, "loai": "hd", "hd": "tt-thi-truong", "text": ""}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [them])["ketQua"]
    assert kq["hanhDong"] == 35 and kq["tong"] == 95
    assert kq["doiChieu"][-1]["danhGia"] == "khong-thuoc" and kq["doiChieu"][-1]["khoa"] == "hd:tt-thi-truong"
    # bấm lại để bỏ chọn thì không bị trừ
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [them, {**them, "s": 1000, "loai": "bo"}])["ketQua"]
    assert kq["tong"] == 100


def test_sai_thiet_bi_vi_pham_va_nguy_hiem(bs):
    a, kb = nv(bs), kb_cua(bs)
    sai = {"s": 999, "loai": "tt", "tb": "272", "tt": "mo", "text": ""}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [sai])["ketQua"]
    assert kq["hanhDong"] == 30 and kq["tong"] == 90 and kq["dat"]
    # thao tác vi phạm liên động: lỗi nghiêm trọng, không đạt dù điểm cao
    vp = {**sai, "viPham": "271 đang đóng"}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [vp])["ketQua"]
    assert not kq["dat"] and kq["nghiemTrong"] == ["Vi phạm liên động khi mở 272: 271 đang đóng"]
    # thao tác người soạn đánh dấu nguy hiểm cho trường hợp
    kb2 = {**kb, "truongHop": [{**t, "nguyHiem": [{"tb": "272", "tt": "mo"}]} if t["id"] == "th1" else t for t in kb["truongHop"]]}
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb2}).status_code == 200
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [sai])["ketQua"]
    assert not kq["dat"] and "Thao tác nguy hiểm: Mở 272" in kq["nghiemTrong"]
    r = bs.get("/api/bien-soan/sat-hach", params={"nhanVien": a}).json()[0]
    assert r["loiNghiemTrong"] == ["Thao tác nguy hiểm: Mở 272"] and "Thao tác nguy hiểm: Mở 272" in r["buocSai"]


def test_thoi_gian_giam_dan(bs):
    a, kb = nv(bs), kb_cua(bs)
    log = nhat_ky_dung(kb, "th1")  # + 540 giây kiểm tra, chuẩn 1200 giây
    assert nop(bs, a, log, giay=660)["ketQua"]["thoiGian"] == 20
    assert nop(bs, a, log, giay=1260)["ketQua"]["thoiGian"] == 10
    assert nop(bs, a, log, giay=1860)["ketQua"]["thoiGian"] == 0


def test_sai_thu_tu(bs):
    a, kb = nv(bs), kb_cua(bs)
    log = nhat_ky_dung(kb, "th1")
    i = next(k for k, x in enumerate(log) if x.get("tb") == "273")
    log[i], log[i + 1] = log[i + 1], log[i]  # đóng 274 trước 273
    kq = nop(bs, a, log)["ketQua"]
    dg = {x["ten"]: x["danhGia"] for x in kq["doiChieu"]}
    assert sorted([dg["Đóng 273"], dg["Đóng 274"]]) == ["dung", "sai-thu-tu"]
    assert kq["hanhDong"] == round(40 * 13 / 14, 1)


def test_r18_boc_truong_hop_uu_tien_chua_lam(bs):
    a, kb = nv(bs), kb_cua(bs)
    boc = lambda: bs.post("/api/dien-tap/boc", json={"nhanVien": a, "kichBan": KB, "cap": "luyen"}).json()["truongHop"]
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    nop(bs, a, nhat_ky_dung(kb, "th2"), th="th2")
    assert {boc() for _ in range(10)} == {"th3-1"}
    nop(bs, a, nhat_ky_dung(kb, "th3-1", nn="th1", kiem_tra=False), th="th3-1")  # làm rồi nhưng chưa đạt (60 điểm)
    assert {boc() for _ in range(10)} == {"th3-1"}
    # Học không tính vào tiến độ
    b = nv(bs, "Trần Thị Bình")
    nop(bs, b, nhat_ky_dung(kb, "th1"), cap="hoc")
    assert bs.get(f"/api/dien-tap/nguoi/{b}").json()["tienDo"] == {}
    assert sorted(bs.get(f"/api/dien-tap/nguoi/{a}").json()["tienDo"][KB]) == ["th1", "th2"]


def test_r19_lich_on(bs):
    a, kb = nv(bs), kb_cua(bs)
    hom_nay = date.today()
    lich = lambda: bs.get(f"/api/dien-tap/nguoi/{a}").json()["lichOn"]
    nop(bs, a, nhat_ky_dung(kb, "th1"), cap="hoc")
    nop(bs, a, nhat_ky_dung(kb, "th1", nn="th3-1", kiem_tra=False), cap="hoc")
    assert lich() == []  # Học không đổi lịch ôn
    nop(bs, a, nhat_ky_dung(kb, "th1", nn="th3-1", kiem_tra=False))  # Luyện chưa đạt
    assert lich() == [{"kichBan": KB, "han": (hom_nay + timedelta(days=1)).isoformat(), "denHan": False, "lanDat": 0}]
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    assert lich()[0]["han"] == (hom_nay + timedelta(days=3)).isoformat() and lich()[0]["lanDat"] == 1
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    assert lich()[0]["han"] == (hom_nay + timedelta(days=7)).isoformat()
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    assert lich() == []  # đạt 3 lần liên tiếp thì gỡ
    # sai lại: hẹn lại sau 1 ngày, đếm từ đầu
    nop(bs, a, nhat_ky_dung(kb, "th1", nn="th3-1", kiem_tra=False))
    assert lich()[0]["lanDat"] == 0
    # kịch bản bị ẩn thì rời khỏi danh sách
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}/an", json={"an": True}).status_code == 200
    t = bs.get(f"/api/dien-tap/nguoi/{a}").json()
    assert t["lichOn"] == [] and t["lanTruoc"] == {}


def test_ghi_chu_va_lan_truoc(bs):
    a, kb = nv(bs), kb_cua(bs)
    r = nop(bs, a, nhat_ky_dung(kb, "th1"))
    assert bs.put(f"/api/dien-tap/luot/{r['id']}/ghi-chu", json={"ghiChu": "  Quên kiểm tra mạch DC  "}).json()["ghiChu"] == "Quên kiểm tra mạch DC"
    lt = bs.get(f"/api/dien-tap/nguoi/{a}").json()["lanTruoc"][KB]
    assert lt["tong"] == 100 and lt["dat"] and lt["ghiChu"] == "Quên kiểm tra mạch DC" and lt["cap"] == "luyen"
    assert bs.put("/api/dien-tap/luot/99999/ghi-chu", json={"ghiChu": "x"}).status_code == 404


def test_tong_hop_loc_theo_cap(bs):
    a, kb = nv(bs), kb_cua(bs)
    nop(bs, a, nhat_ky_dung(kb, "th1"), cap="hoc")
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    nop(bs, a, nhat_ky_dung(kb, "th1"), cap="sat-hach")
    assert [x["cap"] for x in bs.get("/api/bien-soan/sat-hach", params={"cap": "luyen"}).json()] == ["luyen"]
    assert bs.get("/api/bien-soan/sat-hach", params={"cap": "luyen"}).json()[0]["soPhanDoan"] == 1
    assert len(bs.get("/api/bien-soan/sat-hach").json()) == 3
    assert bs.get("/api/bien-soan/nhan-vien").json()[0]["soLuot"] == 3


def test_nhat_ky_sai_mau_va_nguoi_khong_co(bs):
    a, kb = nv(bs), kb_cua(bs)
    for log in ([{"s": 1, "loai": "lung-tung"}], [{"s": 1, "loai": "tt", "tb": "271", "tt": "nua"}], [{"loai": "hd", "hd": "xac-nhan"}]):
        r = bs.post("/api/dien-tap/nop", json={"nhanVien": a, "cap": "luyen", "kichBan": KB, "truongHop": "th1", "nhatKy": log, "tongGiay": 1})
        assert r.status_code == 400 and r.json()["detail"] == "Nhật ký thao tác không hợp lệ"
    r = bs.post("/api/dien-tap/nop", json={"nhanVien": 99999, "cap": "luyen", "kichBan": KB, "truongHop": "th1", "nhatKy": [], "tongGiay": 1})
    assert r.status_code == 400
    r = bs.post("/api/dien-tap/nop", json={"nhanVien": a, "cap": "thi-thu", "kichBan": KB, "truongHop": "th1", "nhatKy": [], "tongGiay": 1})
    assert r.status_code == 422


def test_cai_dat_cham_diem(client, bs):
    assert client.get("/api/mo-phong/cai-dat").json() == {"kiemTra": 20, "nguyenNhan": 20, "hanhDong": 40, "thoiGian": 20,
                                                          "dat": 80, "truKhongThuoc": 5, "truSaiTB": 10}
    moi = {"kiemTra": 10, "nguyenNhan": 30, "hanhDong": 40, "thoiGian": 20, "dat": 70, "truKhongThuoc": 2, "truSaiTB": 5}
    assert client.put("/api/bien-soan/cai-dat-cham-diem", json=moi, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/cai-dat-cham-diem", json=moi).status_code == 200
    assert client.get("/api/mo-phong/cai-dat").json() == moi
    r = bs.put("/api/bien-soan/cai-dat-cham-diem", json={**moi, "kiemTra": 30})
    assert r.status_code == 400
    # điểm mới được dùng ngay
    a, kb = nv(bs), kb_cua(bs)
    kq = nop(bs, a, nhat_ky_dung(kb, "th1", nn="th2"))["ketQua"]
    assert kq["tong"] == 70 and kq["dat"] and kq["datTu"] == 70
