"""Trị số chỉnh định rơ le cho trang Học rơ le 87G (GĐ14, F47).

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
}


def doc(db: Session) -> dict:
    gt = copy.deepcopy(MAC_DINH)
    cd = db.get(CaiDat, KHOA)
    if cd:
        luu = json.loads(cd.gia_tri)
        for k in ("g", "t", "ben15", "ben220"):
            if isinstance(luu.get(k), dict):
                gt[k].update({x: float(v) for x, v in luu[k].items() if x in gt[k]})
        if isinstance(luu.get("nguon"), str):
            gt["nguon"] = luu["nguon"]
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
