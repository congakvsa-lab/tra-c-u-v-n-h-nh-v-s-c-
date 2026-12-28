"""GĐ29: sát hạch lý thuyết – thi trắc nghiệm (F139–F142, R20–R23). File Excel tự tạo, không dùng file mẫu thật."""
import io
import random

from openpyxl import Workbook
from openpyxl.styles import PatternFill

from app import trac_nghiem
from app.database import SessionLocal
from app.models import NhanVien

VANG = PatternFill("solid", fgColor="FFFF00")
TEN_COT = ["fields", "category", "level", "type", "content", "result", "shufflable", "difficulty",
           "option1", "option2", "option3", "option4"]


def tao_excel(hang: list[list], vang: dict[int, int] | None = None, tieu_de=True) -> bytes:
    """hang: [stt, category, level, type, content, result, shufflable, difficulty, opt1..opt4].
    vang: {chỉ số hàng: số phương án tô vàng}"""
    wb = Workbook()
    ws = wb.active
    ws.title = "Question Templates"
    if tieu_de:
        ws.append(["Danh sách câu hỏi. Nếu bạn muốn bỏ bớt 1 số cột không bắt buộc…"])
        ws.append(["STT", "Chuyên môn", "Bậc", "Kiểu", "Nội dung", "Đáp án", "Trộn", "Độ khó", "PA1", "PA2", "PA3", "PA4"])
        ws.append(TEN_COT)
    for i, h in enumerate(hang):
        ws.append(h)
        if vang and i in vang:
            ws.cell(ws.max_row, 8 + vang[i]).fill = VANG
    b = io.BytesIO()
    wb.save(b)
    return b.getvalue()


def ngan_hang(n_kt=27, n_vh=3) -> list[list]:
    h = [[i + 1, "Kỹ thuật", 3, "MC", f"Câu kỹ thuật {i + 1}?", 2, "Yes", "easy", "a", "b", "c", "d"] for i in range(n_kt)]
    h += [[n_kt + i + 1, "VHDN", 3, "MC", f"Câu văn hóa {i + 1}?", 1, "No", "medium", "x", "y", "z", "t"] for i in range(n_vh)]
    return h


def test_doc_excel_ghi_chu_vang():
    hang = ngan_hang(4, 1)
    hang += [
        [6, "Kỹ thuật", 3, "MC", "Đáp án lệch?", 4, "No", "EASY", "p", "q", "r", "s"],           # R23 tô vàng 3
        [7, "Kỹ thuật", 3, "MC", "Câu nhắc nhau?", 4, "Yes", "", "a", "b", "c", "Cả 1, 2, 3 đều sai"],  # R21
        [8, "Kỹ thuật", 3, "MC", "Câu kỹ thuật 1?", 2, "Yes", "easy", "a", "b", "c", "d"],     # trùng STT 1
        [9, "Kỹ thuật", 3, "TF", "Đúng sai?", 1, "No", "easy", "Đúng", "Sai", None, None],      # R22 kiểu
        [10, "Kỹ thuật", 3, "MC", None, 1, "No", "easy", "a", "b", None, None],                  # R22 nội dung trống
        [11, "Kỹ thuật", 3, "MC", "Một phương án?", 1, "No", "easy", "a", None, None, None],     # R22 < 2
        [12, "Kỹ thuật", 3, "MC", "Đáp án trỏ ô trống?", 3, "No", "easy", "a", "b", None, None],  # R22
        [13, "Kỹ thuật", 3, "MC", "Trộn trống?", 1, None, None, "a", "b", "c", None],
    ]
    kq = trac_nghiem.doc_excel(tao_excel(hang, vang={5: 3}))
    assert kq["tong"] == 8
    assert kq["theoChuyenMon"] == {"Kỹ thuật": 7, "VHDN": 1}
    assert kq["theoDoKho"] == {"easy": 5, "medium": 1, "—": 2}  # EASY gộp với easy
    g = "\n".join(kq["ghiChu"])
    assert "STT 6: cột Đáp án ghi 4 nhưng ô tô vàng là phương án 3" in g
    assert "STT 7: có phương án nhắc tới phương án khác nên không đảo phương án" in g
    assert "STT 8: giống hệt STT 1" in g
    for s in ("STT 9: bỏ", "STT 10: bỏ", "STT 11: bỏ", "STT 12: bỏ"):
        assert s in g
    assert "STT 13: ô Trộn để trống, coi là No" in g
    c = {x["stt"]: x for x in kq["cau"]}
    assert c["6"]["dapAn"] == 3 and c["6"]["phuongAn"][3] == "s"  # lấy theo cột Đáp án
    assert c["7"]["tron"] is False and c["1"]["tron"] is True and c["13"]["tron"] is False
    assert c["13"]["phuongAn"] == ["a", "b", "c"]


def test_sai_mau():
    wb = Workbook()
    wb.active.append(["Họ tên", "Ngày"])
    b = io.BytesIO()
    wb.save(b)
    for d in (b.getvalue(), b"khong phai excel"):
        try:
            trac_nghiem.doc_excel(d)
            raise AssertionError("phải báo lỗi")
        except trac_nghiem.LoiExcel as e:
            assert str(e) == "File Excel không đúng mẫu ngân hàng câu hỏi"


def test_chia_ty_le():
    assert trac_nghiem.chia_ty_le({"Kỹ thuật": 297, "VHDN": 31}, 50) == {"Kỹ thuật": 45, "VHDN": 5}
    r = trac_nghiem.chia_ty_le({"Kỹ thuật": 236, "VHDN": 31, "PCTT": 5}, 50)
    assert sum(r.values()) == 50
    assert trac_nghiem.chia_ty_le({"a": 3}, 50) == {"a": 3}


def _nv(chuc="ĐHV") -> int:
    with SessionLocal() as db:
        nv = NhanVien(ho_ten="Người thi thử", chuc_danh=chuc)
        db.add(nv)
        db.commit()
        return nv.id


def _nhap(bs, ma="dhv", data=None):
    f = {"file": ("ngan-hang.xlsx", data or tao_excel(ngan_hang()), "application/octet-stream")}
    return bs.post(f"/api/bien-soan/trac-nghiem/{ma}/luu", files=f)


def test_xem_truoc_khong_luu_va_luu_thay_toan_bo(bs):
    r = bs.get("/api/bien-soan/trac-nghiem").json()
    assert [(b["ma"], b["soCau"], b["phut"], b["mucDat"], b["kyHieu"], b["tongCau"]) for b in r] == \
        [("tc", 50, 20, 80, "ABC", 0), ("dhv", 50, 20, 80, "123", 0)]
    f = {"file": ("nh.xlsx", tao_excel(ngan_hang()), "application/octet-stream")}
    x = bs.post("/api/bien-soan/trac-nghiem/dhv/xem-truoc", files=f).json()
    assert x["tong"] == 30 and x["theoChuyenMon"] == {"Kỹ thuật": 27, "VHDN": 3}
    assert bs.get("/api/trac-nghiem").json()[1]["tongCau"] == 0  # xem trước không lưu
    r = _nhap(bs).json()
    assert r["tongCau"] == 30 and r["tenFile"] == "ngan-hang.xlsx" and r["lucNhap"]
    r = _nhap(bs, data=tao_excel(ngan_hang(5, 1))).json()
    assert r["tongCau"] == 6  # thay toàn bộ
    assert bs.get("/api/bien-soan/trac-nghiem/dhv/file").content[:2] == b"PK"


def test_nhap_sai_mau_giu_nguyen(bs):
    _nhap(bs)
    wb = Workbook()
    wb.active.append(["Họ tên"])
    b = io.BytesIO()
    wb.save(b)
    r = _nhap(bs, data=b.getvalue())
    assert r.status_code == 400 and r.json()["detail"] == "File Excel không đúng mẫu ngân hàng câu hỏi"
    r = bs.post("/api/bien-soan/trac-nghiem/dhv/luu", files={"file": ("cu.xls", b"x", "application/octet-stream")})
    assert r.status_code == 400 and ".xlsx" in r.json()["detail"]
    assert bs.get("/api/trac-nghiem").json()[1]["tongCau"] == 30


def test_can_pin(client):
    assert client.get("/api/bien-soan/trac-nghiem").status_code == 401
    assert client.post("/api/bien-soan/trac-nghiem/dhv/luu", files={"file": ("a.xlsx", b"x")}).status_code == 401


def test_boc_de_thi_va_nop(bs):
    _nhap(bs)
    bs.put("/api/bien-soan/trac-nghiem/dhv/cai-dat", json={"soCau": 10, "phut": 20, "mucDat": 80, "kyHieu": "123"})
    nv = _nv()
    d = bs.post("/api/trac-nghiem/boc-de", json={"boDe": "dhv", "nhanVien": nv, "cheDo": "thi"}).json()
    assert d["cheDo"] == "thi" and len(d["cau"]) == 10 and d["phut"] == 20 and d["kyHieu"] == "123"
    assert all("dapAn" not in c for c in d["cau"])  # thi: không lộ đáp án
    nd = [c["noiDung"] for c in d["cau"]]
    assert sum(x.startswith("Câu kỹ thuật") for x in nd) == 9 and sum(x.startswith("Câu văn hóa") for x in nd) == 1
    vh = next(c for c in d["cau"] if c["noiDung"].startswith("Câu văn hóa"))
    assert vh["phuongAn"] == ["x", "y", "z", "t"]  # Trộn = No: giữ thứ tự
    # chọn đúng 8 câu (phương án "b" hoặc "x"), bỏ trống 2
    chon = []
    for i, c in enumerate(d["cau"]):
        chon.append(None if i >= 8 else c["phuongAn"].index("b" if "b" in c["phuongAn"] else "x"))
    kq = bs.post(f"/api/trac-nghiem/nop/{d['id']}", json={"chon": chon}).json()
    assert kq["dung"] == 8 and kq["phanTram"] == 80.0 and kq["dat"] is True and len(kq["cau"]) == 10
    assert all("dapAn" in c and "chon" in c for c in kq["cau"])
    assert bs.post(f"/api/trac-nghiem/nop/{d['id']}", json={"chon": chon}).status_code == 409
    ds = bs.get("/api/bien-soan/trac-nghiem/bai-thi?boDe=dhv").json()
    assert len(ds) == 1 and ds[0]["hoTen"] == "Người thi thử" and ds[0]["dung"] == 8 and "cau" not in ds[0]
    assert bs.get("/api/bien-soan/trac-nghiem/bai-thi?boDe=tc").json() == []
    # nhập lại bộ đề: bài cũ vẫn xem đủ câu
    _nhap(bs, data=tao_excel(ngan_hang(5, 1)))
    xem = bs.get(f"/api/bien-soan/trac-nghiem/bai-thi/{d['id']}").json()
    assert len(xem["cau"]) == 10 and xem["cau"][0]["noiDung"] == d["cau"][0]["noiDung"]


def test_het_gio_tu_nop_va_khong_dat(bs):
    _nhap(bs)
    nv = _nv()
    d = bs.post("/api/trac-nghiem/boc-de", json={"boDe": "dhv", "nhanVien": nv, "cheDo": "thi"}).json()
    assert len(d["cau"]) == 30  # ngân hàng ít hơn 50 câu: lấy hết
    kq = bs.post(f"/api/trac-nghiem/nop/{d['id']}", json={"chon": [], "hetGio": True}).json()
    assert kq["dung"] == 0 and kq["dat"] is False and kq["hetGio"] is True
    assert len(bs.get("/api/bien-soan/trac-nghiem/bai-thi").json()) == 1


def test_luyen_tap_khong_luu(bs):
    _nhap(bs)
    nv = _nv()
    d = bs.post("/api/trac-nghiem/boc-de", json={"boDe": "dhv", "nhanVien": nv, "cheDo": "luyen"}).json()
    assert d["cheDo"] == "luyen" and "id" not in d and all("dapAn" in c for c in d["cau"])
    for c in d["cau"]:
        assert c["phuongAn"][c["dapAn"]] in ("b", "x")  # đáp án theo đúng phương án sau khi đảo
    assert bs.get("/api/bien-soan/trac-nghiem/bai-thi").json() == []


def test_bo_de_trong_va_dao_cau(bs):
    nv = _nv("TC")
    r = bs.post("/api/trac-nghiem/boc-de", json={"boDe": "tc", "nhanVien": nv, "cheDo": "thi"})
    assert r.status_code == 404 and "chưa có câu hỏi" in r.json()["detail"]
    assert bs.post("/api/trac-nghiem/boc-de", json={"boDe": "xx", "nhanVien": nv, "cheDo": "thi"}).status_code == 404
    _nhap(bs)
    with SessionLocal() as db:
        bd = trac_nghiem.bo_de(db, "dhv")
        a = [c["noiDung"] for c in trac_nghiem.boc(db, bd, random.Random(1))]
        b = [c["noiDung"] for c in trac_nghiem.boc(db, bd, random.Random(2))]
    assert a != b and sorted(a) == sorted(b)  # thứ tự câu luôn đảo


def test_lan_thi_gan_nhat(bs):
    _nhap(bs)
    nv = _nv()
    assert bs.get(f"/api/trac-nghiem/nguoi/{nv}").json() == {"soLan": 0, "caoNhat": None, "ganNhat": None}
    for chon in ([1] * 30, []):
        d = bs.post("/api/trac-nghiem/boc-de", json={"boDe": "dhv", "nhanVien": nv, "cheDo": "thi"}).json()
        bs.post(f"/api/trac-nghiem/nop/{d['id']}", json={"chon": chon})
    bs.post("/api/trac-nghiem/boc-de", json={"boDe": "dhv", "nhanVien": nv, "cheDo": "thi"})  # chưa nộp: không tính
    r = bs.get(f"/api/trac-nghiem/nguoi/{nv}").json()
    assert r["soLan"] == 2
    assert r["ganNhat"]["dung"] == 0 and r["ganNhat"]["tenBoDe"] == "Điều hành viên" and "cau" not in r["ganNhat"]
    assert r["caoNhat"]["dung"] > 0
