"""GĐ12 – Diễn tập 7 bước: chấm điểm 3 phần (R16: Xử lý ban đầu 30, Nguyên nhân 30, Hành động 40), bốc trường hợp (R18), lịch ôn (R19), lưu lượt theo người"""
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
    # kiểm tra bao-ve 2' + rec670 2' + trip-coil 5' = 9 phút cộng vào thời gian làm (chỉ để tham khảo)
    assert kq["tongGiay"] == 840 and kq["chuanPhut"] == 20
    assert (kq["banDau"], kq["nguyenNhan"], kq["hanhDong"], kq["tong"]) == (None, 30, 70, 100)
    assert kq["kiemTra"] is None and kq["thoiGian"] is None and kq["toiDa"] == {"banDau": 0, "nguyenNhan": 30, "hanhDong": 70}
    assert kq["dat"] and kq["nguyenNhanDung"] and kq["canKiemTra"] == ["bao-ve", "rec670", "trip-coil"]
    assert all(x["danhGia"] == "dung" for x in kq["doiChieu"])


def test_kiem_tra_va_thoi_gian_khong_tinh_diem(bs):
    a, kb = nv(bs), kb_cua(bs)
    log = [x for x in nhat_ky_dung(kb, "th1") if x.get("muc") != "trip-coil"]
    kq = nop(bs, a, log, giay=5000)["ketQua"]
    assert kq["daKiemTra"] == ["bao-ve", "rec670"] and kq["tong"] == 100 and kq["tongGiay"] == 5000 + 240


def test_bo_buoc_xu_ly_ban_dau_khong_tinh(bs):
    # từ 27/12/2026 bỏ bước xử lý ban đầu: không làm hành động ban đầu vẫn đủ điểm, không hiện trong đối chiếu
    a, kb = nv(bs), kb_cua(bs)
    log = [x for x in nhat_ky_dung(kb, "th1") if x.get("hd") != "theo-doi-dung"]
    kq = nop(bs, a, log)["ketQua"]
    assert kq["banDau"] is None and kq["coBanDau"] is False and kq["hanhDong"] == 70 and kq["tong"] == 100
    assert "Theo dõi quá trình dừng tổ máy H1" not in {x["ten"] for x in kq["doiChieu"]}


def test_c57_nguyen_nhan_sai_va_cung_nhom(bs):
    a, kb = nv(bs), kb_cua(bs)
    # có mục kiểm tra phân biệt được th1 và th2 (cuộn Trip) nên chọn th2 cho th1 là sai
    kq = nop(bs, a, nhat_ky_dung(kb, "th1", nn="th2"))["ketQua"]
    assert not kq["nguyenNhanDung"] and kq["nguyenNhan"] == 0 and kq["tong"] == 70 and not kq["dat"]
    # bỏ hết mục kiểm tra: th1, th2 cùng nhóm tín hiệu, không phân biệt được nên đều tính đúng
    kb2 = {k: v for k, v in kb.items() if k != "mucKiemTra"}
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb2}).status_code == 200
    kq = nop(bs, a, nhat_ky_dung(kb2, "th1", nn="th2"))["ketQua"]
    assert kq["nguyenNhanDung"] and kq["coKiemTra"] is False and kq["tong"] == 100
    # chọn nhầm nhóm khác (SF6): mất phần Nguyên nhân 30
    kq = nop(bs, a, nhat_ky_dung(kb2, "th1", nn="th3-1"))["ketQua"]
    assert kq["tong"] == 70 and not kq["dat"] and kq["nguyenNhanChon"].startswith("Áp lực khí SF6")


def test_hanh_dong_khong_thuoc_va_bo_chon(bs):
    a, kb = nv(bs), kb_cua(bs)
    them = {"s": 999, "loai": "hd", "hd": "tt-thi-truong", "text": ""}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [them])["ketQua"]
    assert kq["hanhDong"] == 65 and kq["tong"] == 95
    assert kq["doiChieu"][-1]["danhGia"] == "khong-thuoc" and kq["doiChieu"][-1]["khoa"] == "hd:tt-thi-truong"
    # bấm lại để bỏ chọn thì không bị trừ
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [them, {**them, "s": 1000, "loai": "bo"}])["ketQua"]
    assert kq["tong"] == 100


def test_sai_thiet_bi_vi_pham_va_nguy_hiem(bs):
    a, kb = nv(bs), kb_cua(bs)
    sai = {"s": 999, "loai": "tt", "tb": "272", "tt": "mo", "text": ""}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [sai])["ketQua"]
    assert kq["hanhDong"] == 60 and kq["tong"] == 90 and kq["dat"]
    # thao tác vi phạm liên động: lỗi nghiêm trọng, không đạt dù điểm cao
    vp = {**sai, "viPham": "271 đang đóng"}
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [vp])["ketQua"]
    assert not kq["dat"] and kq["nghiemTrong"] == ["Sai liên động khi mở 272: 271 đang đóng"]
    # bị liên động chặn: không tính là bước đã làm (không bị trừ điểm thao tác sai), vẫn ghi lỗi liên động
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [{**vp, "chan": True}])["ketQua"]
    assert kq["tong"] == 100 and not kq["dat"]
    assert kq["nghiemTrong"] == ["Sai liên động khi mở 272 (bị chặn): 271 đang đóng"]
    assert not any(x["khoa"] == "tb:mo:272" for x in kq["doiChieu"])
    # thao tác người soạn đánh dấu nguy hiểm cho trường hợp
    kb2 = {**kb, "truongHop": [{**t, "nguyHiem": [{"tb": "272", "tt": "mo"}]} if t["id"] == "th1" else t for t in kb["truongHop"]]}
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb2}).status_code == 200
    kq = nop(bs, a, nhat_ky_dung(kb, "th1") + [sai])["ketQua"]
    assert not kq["dat"] and "Thao tác nguy hiểm: Mở 272" in kq["nghiemTrong"]
    r = bs.get("/api/bien-soan/sat-hach", params={"nhanVien": a}).json()[0]
    assert r["loiNghiemTrong"] == ["Thao tác nguy hiểm: Mở 272"] and "Thao tác nguy hiểm: Mở 272" in r["buocSai"]


def test_kich_ban_khong_co_hanh_dong_ban_dau_quy_doi_100(bs):
    a, kb = nv(bs), kb_cua(bs)
    kb2 = {**kb, "hanhDong": [{k: v for k, v in h.items() if k != "banDau"} for h in kb["hanhDong"]]}
    assert bs.put(f"/api/bien-soan/kich-ban/{KB}", json={"kichBan": kb2}).status_code == 200
    kq = nop(bs, a, nhat_ky_dung(kb2, "th1", nn="th3-1"))["ketQua"]
    # chỉ còn Nguyên nhân 30 + Hành động 40 = 70; được 40 → 40/70 × 100 = 57
    assert kq["coBanDau"] is False and kq["banDau"] is None and kq["tong"] == 70


def test_sai_thu_tu(bs):
    a, kb = nv(bs), kb_cua(bs)
    log = nhat_ky_dung(kb, "th1")
    i = next(k for k, x in enumerate(log) if x.get("tb") == "273")
    log[i], log[i + 1] = log[i + 1], log[i]  # đóng 274 trước 273
    kq = nop(bs, a, log)["ketQua"]
    dg = {x["ten"]: x["danhGia"] for x in kq["doiChieu"]}
    assert sorted([dg["Đóng 273"], dg["Đóng 274"]]) == ["dung", "sai-thu-tu"]
    assert kq["hanhDong"] == round(70 * 10 / 11, 1) and kq["banDau"] is None


def test_r18_boc_truong_hop_uu_tien_chua_lam(bs):
    a, kb = nv(bs), kb_cua(bs)
    boc = lambda: bs.post("/api/dien-tap/boc", json={"nhanVien": a, "kichBan": KB, "cap": "luyen"}).json()["truongHop"]
    nop(bs, a, nhat_ky_dung(kb, "th1"))
    nop(bs, a, nhat_ky_dung(kb, "th2"), th="th2")
    assert {boc() for _ in range(10)} == {"th3-1"}
    nop(bs, a, nhat_ky_dung(kb, "th3-1", nn="th1", kiem_tra=False), th="th3-1")  # làm rồi nhưng chưa đạt (70 điểm)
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
    sh = bs.get(f"/api/dien-tap/nguoi/{a}").json()["satHach"]
    assert sh == {"soLan": 0, "caoNhat": None, "ganNhat": None}  # lượt Luyện không tính là sát hạch
    nop(bs, a, nhat_ky_dung(kb, "th1", nn="th3-1", kiem_tra=False), cap="sat-hach")
    nop(bs, a, nhat_ky_dung(kb, "th1"), cap="sat-hach")
    sh = bs.get(f"/api/dien-tap/nguoi/{a}").json()["satHach"]
    assert sh["soLan"] == 2 and sh["caoNhat"] == 100 and sh["ganNhat"]["tong"] == 100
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
    # 28/12/2026: bỏ xử lý ban đầu, Nguyên nhân 30 + Hành động 70
    assert client.get("/api/mo-phong/cai-dat").json() == {"banDau": 0, "nguyenNhan": 30, "hanhDong": 70,
                                                          "dat": 80, "truKhongThuoc": 5, "truSaiTB": 10}
    moi = {"banDau": 0, "nguyenNhan": 40, "hanhDong": 60, "dat": 70, "truKhongThuoc": 2, "truSaiTB": 5}
    assert client.put("/api/bien-soan/cai-dat-cham-diem", json=moi, headers={"X-Phien": "sai"}).status_code == 401
    assert bs.put("/api/bien-soan/cai-dat-cham-diem", json=moi).status_code == 200
    assert client.get("/api/mo-phong/cai-dat").json() == moi
    r = bs.put("/api/bien-soan/cai-dat-cham-diem", json={**moi, "hanhDong": 50})
    assert r.status_code == 400
    # điểm mới được dùng ngay
    a, kb = nv(bs), kb_cua(bs)
    kq = nop(bs, a, nhat_ky_dung(kb, "th1", nn="th2"))["ketQua"]
    assert kq["tong"] == 60 and not kq["dat"] and kq["datTu"] == 70
