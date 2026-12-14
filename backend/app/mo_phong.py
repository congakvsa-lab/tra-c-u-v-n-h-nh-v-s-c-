"""Mô phỏng sự cố – Đào tạo vận hành (GĐ5): nạp kịch bản mẫu, kiểm tra liên động (R11), chấm điểm (R12)"""
import json
import re
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CaiDat, KichBanMoPhong

CAI_DAT_MAC_DINH = {"trinhTu": 50, "thaoTac": 30, "thoiGian": 20, "dat": 80, "truSaiTB": 10, "truBay": 5, "truNguyenNhan": 10}
NHOM_KB = {1: "Nhóm 1 – Tổ máy và hệ thống phụ trợ", 2: "Nhóm 2 – Máy biến áp và Trạm 220kV",
           3: "Nhóm 3 – Tự dùng và mất điện toàn nhà máy"}
NHA_MAY = "Đồng Nai 4"


# ---------- Kho kịch bản, cài đặt ----------

def nap_kich_ban(db: Session) -> None:
    """Nạp kịch bản mẫu một lần duy nhất (sau đó soạn trong Biên soạn; xóa hết cũng không nạp lại)"""
    from app.logic import set_cd
    du_lieu = json.loads(Path(__file__).with_name("kich_ban_mau.json").read_text(encoding="utf-8"))
    if not db.scalar(select(KichBanMoPhong.id).limit(1)):
        for k, kb in enumerate(du_lieu["kichBan"]):
            db.add(KichBanMoPhong(ma=kb["id"], ten=kb["ten"], nhom=kb["nhom"], nha_may=kb.get("nhaMay", "DN4"),
                                  nguon=kb.get("nguon", ""), noi_dung=kb, thu_tu=k + 1))
    set_cd(db, "kich_ban_nap", "1")


def doc_cai_dat(db: Session) -> dict:
    cd = db.get(CaiDat, "cham_diem")
    gia_tri = dict(CAI_DAT_MAC_DINH)
    if cd:
        gia_tri.update(json.loads(cd.gia_tri))
    return gia_tri


def ghi_cai_dat(db: Session, gia_tri: dict) -> dict:
    from app.logic import set_cd
    set_cd(db, "cham_diem", json.dumps(gia_tri))
    return gia_tri


def kb_json(k: KichBanMoPhong) -> dict:
    return {**k.noi_dung, "id": k.ma, "ten": k.ten, "nhom": k.nhom, "nhaMay": k.nha_may, "nguon": k.nguon}


# ---------- Liên động (R11) ----------

def tach(dk: str) -> dict | None:
    """'[Đồng Nai 3] 271-1, 273-1: mở' -> {nm, ds, tt}. Điều kiện bằng lời (không có dấu hai chấm) -> None"""
    nm = None
    m = re.match(r"^\[(.+?)\]\s*(.*)$", dk)
    if m:
        nm, dk = m.group(1), m.group(2)
    i = dk.rfind(":")
    if i < 0:
        return None
    ds = [x.strip() for x in re.split(r",|(\s+hoặc\s+)", dk[:i]) if x and x.strip()]
    return {"nm": nm, "ds": ds, "tt": dk[i + 1:].strip()}


def _dat(dk: str, st: dict) -> bool:
    t = tach(dk)
    if not t or (t["nm"] and t["nm"] != NHA_MAY):
        return True
    can = "dong" if "đóng" in t["tt"] else "mo"
    ds = [x for x in t["ds"] if x != "hoặc" and x in st]
    if not ds:
        return True
    if "hoặc" in t["ds"]:
        return any(st[x] == can for x in ds)
    return all(st[x] == can for x in ds)


def loi_doc(dk: str) -> str:
    """'271-1, 273-1, 231-3: mở' -> '271-1, 273-1, 231-3 phải mở'"""
    t = tach(dk)
    if not t:
        return dk
    ds = ", ".join(t["ds"]).replace(", hoặc, ", " hoặc ")
    return f"{ds} phải {t['tt']}"


def kiem_tra_ld(rows: list[dict], tb: str, tt: str, st: dict) -> str | None:
    """Đổi thiết bị tb sang trạng thái tt ('dong'|'mo') khi sơ đồ đang ở st. Trả về điều kiện chưa thỏa (dạng đọc được) hoặc None.
    Máy cắt dùng điều kiện 'Đóng – từ xa'; thiết bị không có trên sơ đồ, điều kiện bằng lời, điều kiện nhà máy khác thì bỏ qua."""
    ops = ["Đóng – từ xa", "Đóng – từ xa/ tại chỗ", "Đóng/ mở"] if tt == "dong" else ["Mở", "Đóng/ mở"]
    for r in rows:
        if r["thietBi"] != tb or r["thaoTac"] not in ops:
            continue
        nhom: list[list[str]] = [[]]
        for dk in r["dieuKien"]:
            if dk.strip() == "hoặc":
                nhom.append([])
            else:
                nhom[-1].append(dk)
        loi_dau = None
        co_nhom_dat = False
        for g in nhom:
            loi = next((dk for dk in g if not _dat(dk, st)), None)
            if loi is None:
                co_nhom_dat = True
                break
            loi_dau = loi_dau or loi
        if not co_nhom_dat:
            return loi_doc(loi_dau)
    return None


# ---------- Chấm điểm (R12) ----------

def _lcs(a: list, b: list) -> int:
    d = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = d[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(d[i - 1][j], d[i][j - 1])
    return d[len(a)][len(b)]


def cham_diem(kb: dict, th: dict, log: list[dict], tong_giay: float, coi_luc: float | None, cd: dict) -> dict:
    bay_ids = {h["id"] for h in kb["hanhDong"] if h.get("bay")}
    ten_hd = {h["id"]: h["ten"] for h in kb["hanhDong"]}
    hd_chuan = [b["hd"] for b in th["buoc"] if "hd" in b]
    hd_lam = [x["hd"] for x in log if x["loai"] == "hd" and x["hd"] not in bay_ids]
    bay = [ten_hd.get(x["hd"], x["hd"]) for x in log if x["loai"] == "hd" and x["hd"] in bay_ids]
    tt_chuan = [f'{b["tb"]}:{b["tt"]}' for b in th["buoc"] if "tb" in b]
    tt_log = [x for x in log if x["loai"] == "tt"]
    tt_lam = [f'{x["tb"]}:{x["tt"]}' for x in tt_log]
    sai_tb = [x for x in tt_log if f'{x["tb"]}:{x["tt"]}' not in set(tt_chuan) or x.get("viPham")]
    nn = [x["th"] for x in log if x["loai"] == "nn"]
    th_chon = next((x for x in kb["truongHop"] if nn and x["id"] == nn[-1]), None)
    nn_dung = bool(th_chon) and th_chon["nhomTH"] == th["nhomTH"]

    buoc_dung = _lcs(hd_lam, hd_chuan)
    tt_dung = _lcs(tt_lam, tt_chuan)
    trinh_tu = max(0.0, cd["trinhTu"] * (buoc_dung / len(hd_chuan) if hd_chuan else 1)
                   - cd["truBay"] * len(bay) - (0 if nn_dung else cd["truNguyenNhan"]))
    thao_tac = max(0.0, cd["thaoTac"] * (tt_dung / len(tt_chuan) if tt_chuan else 1) - cd["truSaiTB"] * len(sai_tb))
    chuan = kb["thoiGianChuan"] * 60
    thoi_gian = cd["thoiGian"] if tong_giay <= chuan else max(0.0, cd["thoiGian"] * (1 - (tong_giay - chuan) / chuan))

    def r(x: float) -> float:
        return round(x * 10) / 10

    tong = r(trinh_tu + thao_tac + thoi_gian)
    dau_tien = log[0]["s"] if log else None
    return {
        "trinhTu": r(trinh_tu), "thaoTac": r(thao_tac), "thoiGian": r(thoi_gian), "tong": tong, "dat": tong >= cd["dat"],
        "buocDung": buoc_dung, "buocChuan": len(hd_chuan), "ttDung": tt_dung, "ttChuan": len(tt_chuan),
        "bay": bay, "saiTB": sai_tb, "nguyenNhanDung": nn_dung, "nguyenNhanChon": th_chon["ten"] if th_chon else None,
        "phanHoi": max(0, dau_tien - coi_luc) if coi_luc is not None and dau_tien is not None else None,
        "tongGiay": tong_giay, "datTu": cd["dat"],
    }
