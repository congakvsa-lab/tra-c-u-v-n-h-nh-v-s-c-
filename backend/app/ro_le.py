"""Trị số chỉnh định rơ le cho trang Mô phỏng Rơ le: 87G/87T (GĐ14, F47) và 21 (GĐ15, F54).

Lưu trong bảng cai_dat (một khóa, dạng JSON). Mọi tính toán của trang học chạy trên trình duyệt;
máy chủ chỉ cấp và lưu trị số."""
import copy
import json

from sqlalchemy.orm import Session

from app.models import CaiDat

KHOA = "tri_so_ro_le"
TEN_SO = ("idmin", "e1", "e2", "s2", "s3", "unr")

MAC_DINH = {
    "g": {"idmin": 0.2, "e1": 0.5, "e2": 3.0, "s2": 0.30, "s3": 0.80, "unr": 10.0},
    "t": {"idmin": 0.5, "e1": 1.25, "e2": 3.0, "s2": 0.50, "s3": 0.80, "unr": 6.0},
    "ben15": {"inPrim": 7331.4, "ct": 10000.0},
    "ben220": {"inPrim": 502.0, "ct": 1200.0},
    "nguon": "Phiếu chỉnh định REG670; biên bản thí nghiệm RJ1A, RJ1B ngày 16/02/2012",
    # Bảo vệ khoảng cách 21 (Đồng Nai 4): bán kính vùng (Ω sơ cấp), trễ (s), góc đặc tính (độ),
    # hệ số Ω thứ cấp = Ω sơ cấp × k, tổng trở T1 và Xd" máy phát (Ω sơ cấp). Số đo thực tế theo biên bản.
    "kc": {"z1": 0.2, "z2": 0.26, "t1": 2.0, "t2": 2.5, "g1": 80.0, "g2": 85.0,
           "k": 69.84, "zT1": 0.161, "zMF": 0.223},
    "nguon21": "Biên bản thí nghiệm bảo vệ 21 tổ máy H1, H2 (số đo thực tế)",
}


def doc(db: Session) -> dict:
    gt = copy.deepcopy(MAC_DINH)
    cd = db.get(CaiDat, KHOA)
    if cd:
        luu = json.loads(cd.gia_tri)
        for k in ("g", "t", "ben15", "ben220", "kc"):
            if isinstance(luu.get(k), dict):
                gt[k].update({x: float(v) for x, v in luu[k].items() if x in gt[k]})
        for k in ("nguon", "nguon21"):
            if isinstance(luu.get(k), str):
                gt[k] = luu[k]
    return gt


def kiem_tra(gt: dict) -> str | None:
    """Trả về câu báo lỗi (tiếng Việt) hoặc None nếu hợp lệ."""
    ten = {"g": "87G", "t": "87T / 87GT"}
    for k in ("g", "t"):
        s = gt[k]
        if any(s[x] <= 0 for x in TEN_SO):
            return f"{ten[k]}: mọi trị số phải lớn hơn 0"
        if s["e2"] < s["e1"]:
            return f"{ten[k]}: hết đoạn 2 phải lớn hơn hoặc bằng hết đoạn 1"
        if s["s2"] > 2 or s["s3"] > 2:
            return f"{ten[k]}: độ dốc ghi dạng số thập phân, ví dụ 30% ghi 0,3"
        if s["unr"] <= s["idmin"]:
            return f"{ten[k]}: ngưỡng cắt không hãm phải lớn hơn ngưỡng cắt nhạy IdMin"
    for k, ten_ben in (("ben15", "phía 15,75 kV"), ("ben220", "phía 220 kV")):
        if gt[k]["inPrim"] <= 0 or gt[k]["ct"] <= 0:
            return f"Dòng định mức và tỉ số CT {ten_ben} phải lớn hơn 0"
    kc = gt["kc"]
    if any(kc[x] <= 0 for x in kc):
        return "21: mọi trị số phải lớn hơn 0"
    if kc["z2"] < kc["z1"]:
        return "21: bán kính vùng 2 phải lớn hơn hoặc bằng vùng 1"
    if kc["t2"] < kc["t1"]:
        return "21: thời gian vùng 2 phải lớn hơn hoặc bằng vùng 1"
    if kc["g1"] > 90 or kc["g2"] > 90:
        return "21: góc đặc tính ghi bằng độ, từ 0 đến 90"
    return None


def ghi(db: Session, gt: dict) -> dict:
    cd = db.get(CaiDat, KHOA)
    chu = json.dumps(gt, ensure_ascii=False)
    if cd:
        cd.gia_tri = chu
    else:
        db.add(CaiDat(khoa=KHOA, gia_tri=chu))
    db.commit()
    return doc(db)
