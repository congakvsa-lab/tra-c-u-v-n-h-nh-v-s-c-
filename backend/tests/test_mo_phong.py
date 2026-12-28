"""GĐ5 – Mô phỏng sự cố (Đào tạo vận hành): kịch bản mẫu, liên động (R11). Chấm điểm 7 bước: tests/test_dien_tap.py"""
KB = "50bf-mc271"


def kich_ban(client):
    return client.get(f"/api/mo-phong/kich-ban/{KB}").json()


def nhat_ky_dung(kb, th_id, nn=None, kiem_tra=True):
    """Kiểm tra đủ các mục cần kiểm tra, chọn nguyên nhân nn (mặc định đúng trường hợp), làm đúng mọi bước chuẩn theo thứ tự"""
    th = next(x for x in kb["truongHop"] if x["id"] == th_id)
    log = []
    if kiem_tra:
        log += [{"s": 10 + i, "loai": "kt", "muc": m["id"], "text": m["gi"]} for i, m in enumerate(kb.get("mucKiemTra", [])) if th_id in m["can"]]
    log.append({"s": 20, "loai": "nn", "th": nn or th_id, "text": "chọn"})
    for k, b in enumerate(th["buoc"]):
        s = 30 + k * 10
        if "hd" in b:
            log.append({"s": s, "loai": "hd", "hd": b["hd"], "text": b["hd"]})
        else:
            log.append({"s": s, "loai": "tt", "tb": b["tb"], "tt": b["tt"], "text": b["tb"]})
    return log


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
    assert "APR6 (CB271) BFR TRIPPED" in m4["canhBao"] and m4["coi"]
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


def test_truong_hop_sf6_c37(client):
    kb = kich_ban(client)
    th = next(x for x in kb["truongHop"] if x["id"] == "th3-1")
    assert [m["t"] for m in th["dienBien"]] == [1, 2]
    assert "cấp 1" in th["dienBien"][0]["canhBao"][0] and "cấp 2" in th["dienBien"][1]["canhBao"][0]
    # GĐ12: "Cử ĐHV lên trạm" thành mục kiểm tra "Áp suất khí SF6 MC 271"
    sf6 = next(m for m in kb["mucKiemTra"] if m["id"] == "sf6")
    assert sf6["viTri"] == "Tủ máy cắt 271 tại trạm 220kV" and sf6["phut"] == 5 and sf6["can"] == ["th3-1"]
    assert "xì qua khớp nối và gioăng" in sf6["ketQua"]["th3-1"]
    assert not any(h["id"] in ("cu-dhv", "kt-bao-ve", "kt-rec670") for h in kb["hanhDong"])
    assert [h["id"] for h in kb["hanhDong"] if h.get("banDau")] == ["xac-nhan", "theo-doi-dung", "bao-cao-dau"]
    assert kb["thoiGianChuan"] == 20 and kb["dapAnBaoCao"]["hinhThuc"][0] == "Báo cáo nhanh sự cố cho A0"
    th1 = next(x for x in kb["truongHop"] if x["id"] == "th1")
    assert th1["nguon"].startswith("Biên bản 82/DN4_CA5") and "mục 4.1" in th1["buoc"][0]["nguon"]
