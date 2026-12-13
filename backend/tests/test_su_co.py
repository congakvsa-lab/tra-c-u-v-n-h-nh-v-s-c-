from conftest import GD1


def _tra_cuu_ids(c):
    return {s["dieu"] for s in c.get("/api/tra-cuu").json()["suCo"]}


def test_trung_dieu_bi_chan(bs, tai_lieu, gd1):  # C9, R5
    r = bs.post("/api/bien-soan/su-co", json={"taiLieuId": tai_lieu["id"], "dieu": 112, "ten": "Thử"})
    assert r.status_code == 409
    assert "Điều 112" in r.json()["detail"] and "trùng" in r.json()["detail"]
    # Sửa một sự cố khác thành số điều đã có cũng bị chặn
    moi = bs.post("/api/bien-soan/su-co", json={"taiLieuId": tai_lieu["id"], "dieu": 300, "ten": "Thử"}).json()
    assert bs.put(f"/api/bien-soan/su-co/{moi['id']}", json={"taiLieuId": tai_lieu["id"], "dieu": 89}).status_code == 409


def test_nhap_duyet_thu_hoi(bs, tai_lieu):  # C9
    he = bs.get("/api/tra-cuu").json()["heThong"][0]["id"]
    s = bs.post("/api/bien-soan/su-co", json={
        "taiLieuId": tai_lieu["id"], "dieu": 205, "ten": "Sự cố thử", "muc": "bao-dong", "heThong": [he], "tu": 10,
        "xuLyNgay": [{"text": "Xác nhận sự cố"}], "tuKhoa": ["thu nghiem abc"],
    }).json()
    assert s["trangThai"] == "nhap" and s["den"] == 10
    assert 205 not in _tra_cuu_ids(bs)
    assert bs.get("/api/tra-cuu/tim", params={"q": "su co thu"}).json()["ketQua"] == []
    # Duyệt phải gõ tên
    assert bs.post(f"/api/bien-soan/su-co/{s['id']}/duyet", json={"nguoi": " "}).status_code == 400
    r = bs.post(f"/api/bien-soan/su-co/{s['id']}/duyet", json={"nguoi": "Trần Văn Bình"})
    assert r.status_code == 200
    d = r.json()
    assert d["trangThai"] == "da-duyet" and d["nguoiDuyet"] == "Trần Văn Bình" and d["ngayDuyet"]
    pub = {x["dieu"]: x for x in bs.get("/api/tra-cuu").json()["suCo"]}
    assert pub[205]["nguoiDuyet"] == "Trần Văn Bình"
    assert bs.get("/api/tra-cuu/tim", params={"q": "sự cố thử"}).json()["ketQua"] == [s["id"]]
    # Thu hồi về nháp: biến khỏi tra cứu
    r = bs.post(f"/api/bien-soan/su-co/{s['id']}/thu-hoi").json()
    assert r["trangThai"] == "nhap" and r["nguoiDuyet"] is None
    assert 205 not in _tra_cuu_ids(bs)


def test_chan_duyet_khi_thieu(bs, tai_lieu):  # R4
    s = bs.post("/api/bien-soan/su-co", json={"taiLieuId": tai_lieu["id"], "dieu": 206}).json()
    r = bs.post(f"/api/bien-soan/su-co/{s['id']}/duyet", json={"nguoi": "A"})
    assert r.status_code == 400
    for chu in ("tên sự cố", "hệ thống", "mức", "bước xử lý ngay"):
        assert chu in r.json()["detail"]


def test_sua_ban_da_duyet_phai_duyet_lai(bs, tai_lieu, gd1):
    s = next(x for x in bs.get("/api/bien-soan/su-co").json() if x["dieu"] == 187)
    s["tuKhoa"] = ["áp lực bình dầu"]
    assert bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).status_code == 400
    s["duyetLaiBoi"] = "Lê Văn C"
    r = bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).json()
    assert r["trangThai"] == "da-duyet" and r["nguoiDuyet"] == "Lê Văn C" and r["tuKhoa"] == ["áp lực bình dầu"]
    # Sửa làm thiếu bước xử lý ngay thì không lưu được
    s["xuLyNgay"] = []
    assert bs.put(f"/api/bien-soan/su-co/{s['id']}", json=s).status_code == 400
    assert next(x for x in bs.get("/api/bien-soan/su-co").json() if x["dieu"] == 187)["xuLyNgay"]


def test_het_hieu_luc_va_dung_lai(bs, gd1):  # C10
    id169 = gd1[169]
    assert bs.post(f"/api/bien-soan/su-co/{id169}/het-hieu-luc").json()["trangThai"] == "het-hieu-luc"
    kq = bs.get("/api/tra-cuu/tim", params={"q": "nhiệt độ ổ"}).json()["ketQua"]
    assert id169 not in kq and gd1[112] in kq
    assert any(x["id"] == id169 and x["trangThai"] == "het-hieu-luc" for x in bs.get("/api/bien-soan/su-co").json())
    assert bs.post(f"/api/bien-soan/su-co/{id169}/duyet", json={"nguoi": "A"}).status_code == 400
    assert bs.post(f"/api/bien-soan/su-co/{id169}/dung-lai").json()["trangThai"] == "nhap"


def test_khong_chia_gop_buoc(bs, tai_lieu):
    s = bs.post("/api/bien-soan/su-co", json={
        "taiLieuId": tai_lieu["id"], "dieu": 207, "khongTach": True,
        "xuLyNgay": [{"so": 1, "text": "A"}], "xuLyTiep": [{"so": 2, "text": "B", "dieuKien": "Nguyên nhân 1"}],
    }).json()
    assert [b["so"] for b in s["xuLyNgay"]] == [1, 2] and s["xuLyTiep"] == []
    assert s["xuLyNgay"][1]["dieuKien"] == "Nguyên nhân 1"


def test_trang_ngoai_tai_lieu(bs, tai_lieu):
    assert bs.post("/api/bien-soan/su-co", json={"taiLieuId": tai_lieu["id"], "dieu": 208, "tu": 500}).status_code == 400


def test_he_thong(bs):  # F7
    ds = bs.get("/api/tra-cuu").json()["heThong"]
    assert len(ds) == 13
    assert [h["ten"] for h in ds if h["thuoc"] == "chung"] == ["Tự dùng", "Khí nén cao áp và hạ áp", "Tiêu thấm và tháo cạn", "Khẩn cấp toàn nhà máy"]
    h = bs.post("/api/bien-soan/he-thong", json={"ten": "Cửa nhận nước", "thuoc": "chung"}).json()
    assert h["thuTu"] == 14
    assert bs.put(f"/api/bien-soan/he-thong/{h['id']}", json={"ten": "Cửa nhận nước", "thuoc": "to-may"}).json()["thuoc"] == "to-may"
    assert bs.post("/api/bien-soan/he-thong", json={"ten": " ", "thuoc": "chung"}).status_code == 400
    # nhóm Trạm phân phối
    t = bs.post("/api/bien-soan/he-thong", json={"ten": "Đường dây 273", "thuoc": "tram"})
    assert t.status_code == 200 and t.json()["thuoc"] == "tram"
    t2 = bs.post("/api/bien-soan/he-thong", json={"ten": "Cửa van cung", "thuoc": "dap-tran"})
    assert t2.status_code == 200 and t2.json()["thuoc"] == "dap-tran"
    assert bs.post("/api/bien-soan/he-thong", json={"ten": "X", "thuoc": "khac"}).status_code in (400, 422)


def test_tai_lieu(bs, tai_lieu):  # F6
    assert tai_lieu["soTrang"] == 172 and tai_lieu["hieuLuc"] == "2025-08-29"
    r = bs.get(f"/api/tai-lieu/{tai_lieu['id']}/pdf")
    assert r.status_code == 200 and r.content.startswith(b"%PDF")
    bad = bs.post("/api/bien-soan/tai-lieu", files={"file": ("a.pdf", b"khong phai pdf", "application/pdf")},
                  data={"ten": "x", "ma_hieu": "x", "lan": "1", "hieu_luc": "01/01/2025"})
    assert bad.status_code == 400
    thieu = bs.post("/api/bien-soan/tai-lieu", files={"file": ("a.pdf", b"%PDF", "application/pdf")}, data={"ten": "x"})
    assert thieu.status_code == 400 and "mã hiệu" in thieu.json()["detail"]
    r = bs.put(f"/api/bien-soan/tai-lieu/{tai_lieu['id']}", json={"ten": "QT", "maHieu": "QT-VH-09", "lan": "05", "hieuLuc": "2026-01-01"})
    assert r.json()["lan"] == "05"
    assert bs.get("/api/bien-soan/tai-lieu").json()[0]["soSuCo"] == 0


def test_du_lieu_mau_day_du():
    assert sorted(x["dieu"] for x in GD1) == [89, 112, 121, 133, 169, 187]


def test_bo_lap_dieu_kien():
    from app.logic import bo_lap_dieu_kien as f
    assert f({"so": 2, "text": "Nếu do nguyên nhân 1: kiểm tra CB.", "dieuKien": "Nguyên nhân 1"})["text"] == "Kiểm tra CB."
    assert f({"so": 3, "text": "Nguyên nhân 2, 3 và 4: Kiểm tra đường truyền", "dieuKien": "Nguyên nhân 2, 3 và 4"})["text"] == "Kiểm tra đường truyền"
    assert f({"so": 5, "text": "Nếu do nguyên nhân 6. Báo PXSC.", "dieuKien": "Nguyên nhân 6"})["text"] == "Báo PXSC."
    # không có nhãn, hoặc không có dấu ngắt sau số: giữ nguyên
    assert f({"so": 1, "text": "Nếu do nguyên nhân 1: kiểm tra."})["text"] == "Nếu do nguyên nhân 1: kiểm tra."
    assert f({"so": 1, "text": "Nếu do nguyên nhân 1 cho dừng máy.", "dieuKien": "Nguyên nhân 1"})["text"] == "Nếu do nguyên nhân 1 cho dừng máy."
    assert f({"so": 1, "text": "Nếu do nguyên nhân nghẹt van thì đảo van.", "dieuKien": "Nghẹt van"})["text"] == "Nếu do nguyên nhân nghẹt van thì đảo van."
