"""GĐ5 – Mô phỏng sự cố (Đào tạo vận hành): kịch bản mẫu, liên động (R11), chấm điểm (R12), cài đặt"""
KB = "50bf-mc271"


def kich_ban(client):
    return client.get(f"/api/mo-phong/kich-ban/{KB}").json()


def nhat_ky_dung(kb, th_id, nn=None):
    """Làm đúng mọi bước chuẩn của trường hợp, đúng thứ tự, chọn nguyên nhân nn (mặc định đúng trường hợp)"""
    th = next(x for x in kb["truongHop"] if x["id"] == th_id)
    log = [{"s": 20, "loai": "nn", "th": nn or th_id, "text": "chọn"}]
    for k, b in enumerate(th["buoc"]):
        s = 30 + k * 10
        if "hd" in b:
            log.append({"s": s, "loai": "hd", "hd": b["hd"], "text": b["hd"]})
        else:
            log.append({"s": s, "loai": "tt", "tb": b["tb"], "tt": b["tt"], "text": b["tb"]})
    return log


def cham(client, log, tong=300, th="th1"):
    r = client.post("/api/mo-phong/cham-diem", json={"kichBan": KB, "truongHop": th, "nhatKy": log, "tongGiay": tong, "coiLuc": 4})
    assert r.status_code == 200, r.text
    return r.json()


def test_kich_ban_mau_c33(client):
    ds = client.get("/api/mo-phong/kich-ban").json()
    assert [k["ten"] for k in ds["kichBan"]] == ["Trip MC 271 không thành công (50BF)"]
    assert ds["kichBan"][0]["nhom"] == 2 and "Nhóm 2" in ds["nhom"]["2"]
    kb = kich_ban(client)
    tt = kb["banDau"]["tt"]
    assert all(tt[x] == "dong" for x in ("271", "272", "273", "274", "901", "902"))
    assert kb["banDau"]["so"] == {"H1.P": 170, "H2.P": 170}
    m4 = next(m for m in kb["dienBien"] if m["t"] == 4)
    assert {c["co"] for c in m4["co"] if c["tu"] == "REC670"} >= {"Trip", "Trip L1", "Trip L2", "Trip L3", "BFP TRBU"}
    assert "APR6 (CB271) BFR TRIPED" in m4["canhBao"] and m4["coi"]
    assert m4["doi"] == {"273": "mo", "274": "mo", "901": "mo", "QFB1": "mo", "FCB1": "mo"}
    assert any(m.get("so", {}).get("H1.P") == 0 for m in kb["dienBien"])
    # máy phát: ban đầu cả hai đang phát; khi H1 về 0 thì chuyển dừng sự cố
    assert kb["banDau"]["mayPhat"] == {"H1": "chay", "H2": "chay"}
    assert next(m for m in kb["dienBien"] if m.get("so", {}).get("H1.P") == 0)["mayPhat"] == {"H1": "su-co"}
    assert [t["id"] for t in kb["truongHop"]] == ["th1", "th2", "th3-1"]
    assert client.get("/api/mo-phong/kich-ban/khong-co").status_code == 404


def test_lien_dong_c34(client):
    kb = kich_ban(client)
    st = dict(kb["banDau"]["tt"])
    for x in ("273", "274", "901", "QFB1", "FCB1"):
        st[x] = "mo"

    def kt(tb, tt, trang_thai):
        r = client.post("/api/mo-phong/lien-dong", json={"kichBan": KB, "truongHop": "th1", "tb": tb, "tt": tt, "trangThai": trang_thai})
        assert r.status_code == 200, r.text
        return r.json()["viPham"]

    # 271-1 được bỏ qua liên động trong kịch bản (271 kẹt đóng)
    assert kt("271-1", "mo", st) is None
    # đóng 271-14 khi 271-1 còn đóng
    assert kt("271-14", "dong", st) == "271-1, 273-1, 231-3 phải mở"
    # mở đủ hai dao cách ly thì đóng 271-15 được
    st2 = {**st, "271-1": "mo", "271-4": "mo"}
    assert kt("271-15", "dong", st2) is None
    # máy cắt dùng điều kiện "Đóng – từ xa"; 273 đóng lại được khi tiếp địa đang mở
    assert kt("273", "dong", st2) is None
    # thanh cái tự dùng: đóng QFB5 khi QFB1 còn đóng (trạng thái bình thường)
    assert kt("QFB5", "dong", kb["banDau"]["tt"]) == "QFB1, QFB9 phải mở"


def test_kiem_tra_ld_dieu_kien_hoac_va_nha_may():
    from app.mo_phong import kiem_tra_ld
    rows = [{"thietBi": "X", "thaoTac": "Đóng/ mở", "dieuKien": ["A, B: mở", "hoặc", "C: đóng"]},
            {"thietBi": "Y", "thaoTac": "Đóng/ mở", "dieuKien": ["[Đồng Nai 3] A: đóng", "[Đồng Nai 4] B: mở", "Kiểm tra tại chỗ"]}]
    assert kiem_tra_ld(rows, "X", "dong", {"A": "dong", "B": "mo", "C": "dong"}) is None
    assert kiem_tra_ld(rows, "X", "dong", {"A": "dong", "B": "mo", "C": "mo"}) == "A, B phải mở"
    assert kiem_tra_ld(rows, "Y", "mo", {"A": "mo", "B": "mo"}) is None
    assert kiem_tra_ld(rows, "Y", "mo", {"A": "mo", "B": "dong"}) == "B phải mở"


def test_lam_dung_c35(client):
    kb = kich_ban(client)
    kq = cham(client, nhat_ky_dung(kb, "th1"))
    assert (kq["trinhTu"], kq["thaoTac"], kq["thoiGian"], kq["tong"], kq["dat"]) == (50, 30, 20, 100, True)
    assert kq["nguyenNhanDung"] and kq["phanHoi"] == 16
    # chọn trường hợp 2 (cùng nhóm tín hiệu) vẫn đúng
    kq2 = cham(client, nhat_ky_dung(kb, "th1", nn="th2"))
    assert kq2["tong"] == 100
    th1 = next(x for x in kb["truongHop"] if x["id"] == "th1")
    assert th1["nguon"].startswith("Biên bản 82/DN4_CA5") and "mục 4.1" in th1["buoc"][0]["nguon"]


def test_bay_va_sai_thiet_bi_c36(client):
    kb = kich_ban(client)
    log = nhat_ky_dung(kb, "th1")
    log.append({"s": 500, "loai": "hd", "hd": "bay-dong-271", "text": "bẫy"})
    log.append({"s": 510, "loai": "tt", "tb": "272", "tt": "mo", "text": "272"})
    kq = cham(client, log)
    assert (kq["trinhTu"], kq["thaoTac"], kq["thoiGian"], kq["tong"], kq["dat"]) == (45, 20, 20, 85, True)
    assert len(kq["bay"]) == 1 and len(kq["saiTB"]) == 1
    assert cham(client, log, tong=15 * 60)["thoiGian"] == 10
    assert cham(client, log, tong=20 * 60)["thoiGian"] == 0
    # vi phạm liên động cũng bị trừ dù thao tác có trong dãy chuẩn
    log2 = nhat_ky_dung(kb, "th1")
    next(x for x in log2 if x.get("tb") == "271-15")["viPham"] = "271-1, 271-4 phải mở"
    assert cham(client, log2)["thaoTac"] == 20


def test_truong_hop_sf6_c37(client):
    kb = kich_ban(client)
    th = next(x for x in kb["truongHop"] if x["id"] == "th3-1")
    assert [m["t"] for m in th["dienBien"]] == [1, 2]
    assert "cấp 1" in th["dienBien"][0]["canhBao"][0] and "cấp 2" in th["dienBien"][1]["canhBao"][0]
    assert "xì mạnh qua khớp nối và gioăng làm kín, đồng hồ áp lực sf6 đang giảm mạnh" in th["ketQua"]["cu-dhv"].lower()
    assert cham(client, nhat_ky_dung(kb, "th3-1"), th="th3-1")["trinhTu"] == 50
    kq = cham(client, nhat_ky_dung(kb, "th3-1", nn="th1"), th="th3-1")
    assert kq["trinhTu"] == 40 and not kq["nguyenNhanDung"]
    # không chọn nguyên nhân cũng bị trừ
    log = [x for x in nhat_ky_dung(kb, "th3-1") if x["loai"] != "nn"]
    assert cham(client, log, th="th3-1")["trinhTu"] == 40


def test_cai_dat_c38(client, bs):
    kb = kich_ban(client)
    assert client.get("/api/mo-phong/cai-dat").json() == {"trinhTu": 50, "thaoTac": 30, "thoiGian": 20, "dat": 80,
                                                          "truSaiTB": 10, "truBay": 5, "truNguyenNhan": 10}
    moi = {"trinhTu": 50, "thaoTac": 30, "thoiGian": 20, "dat": 90, "truSaiTB": 10, "truBay": 5, "truNguyenNhan": 10}
    r = bs.put("/api/bien-soan/cai-dat-cham-diem", json=moi)
    assert r.status_code == 200, r.text
    log = nhat_ky_dung(kb, "th1")
    log.append({"s": 500, "loai": "hd", "hd": "bay-dong-271", "text": "bẫy"})
    log.append({"s": 510, "loai": "tt", "tb": "272", "tt": "mo", "text": "272"})
    kq = cham(bs, log)
    assert kq["tong"] == 85 and not kq["dat"] and kq["datTu"] == 90
    assert bs.put("/api/bien-soan/cai-dat-cham-diem", json={**moi, "trinhTu": 60}).status_code == 400
    assert bs.put("/api/bien-soan/cai-dat-cham-diem", json={**moi, "dat": 120}).status_code == 400


def test_cai_dat_can_pin(client):
    moi = {"trinhTu": 50, "thaoTac": 30, "thoiGian": 20, "dat": 90, "truSaiTB": 10, "truBay": 5, "truNguyenNhan": 10}
    assert client.put("/api/bien-soan/cai-dat-cham-diem", json=moi).status_code == 401


def test_nhat_ky_sai_mau(client):
    r = client.post("/api/mo-phong/cham-diem", json={"kichBan": KB, "truongHop": "th1", "nhatKy": [{"loai": "x"}], "tongGiay": 1})
    assert r.status_code == 400
    r = client.post("/api/mo-phong/cham-diem", json={"kichBan": KB, "truongHop": "khong", "nhatKy": [], "tongGiay": 1})
    assert r.status_code == 404
