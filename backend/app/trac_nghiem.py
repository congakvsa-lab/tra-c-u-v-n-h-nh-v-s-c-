"""Sát hạch lý thuyết – thi trắc nghiệm (GĐ29).

Đọc thẳng file Excel ngân hàng câu hỏi (không dùng AI), bốc đề theo tỷ lệ chuyên môn, chấm bài.
Quy tắc R20–R23 trong SPEC.md.
"""
import io
import random
import re
from collections import Counter
from datetime import datetime

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.models import BoDeTracNghiem, CauHoiTracNghiem

BO_DE = {
    "tc": {"ten": "Trưởng ca", "ky_hieu": "ABC"},
    "dhv": {"ten": "Điều hành viên", "ky_hieu": "123"},
}
KY_HIEU = ("ABC", "123")
LOI_MAU = "File Excel không đúng mẫu ngân hàng câu hỏi"
VANG = "FFFFFF00"
# Phương án nhắc tới phương án khác: "Phương án B, C", "Đáp án 1, 3", "Cả 3 đáp án", "1 và 2"
NHAC_NHAU = re.compile(
    r"(phương án\s*[A-D1-9]\b|đáp án\s*[1-9]|\bcả\s*(\d|hai|ba|bốn)\b|\b[1-4A-D]\s*(,|và|hoặc)\s*[1-4A-D]\b)",
    re.IGNORECASE)


class LoiExcel(Exception):
    pass


# ---------- Đọc file ----------

def _chu(v) -> str:
    """Giá trị ô thành chữ, giữ nguyên nội dung (chỉ bỏ khoảng trắng đầu cuối). 3.0 → "3" """
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()


def _la_vang(o) -> bool:
    f = getattr(o, "fill", None)
    if not f or f.fill_type != "solid":
        return False
    rgb = getattr(f.fgColor, "rgb", None)
    return isinstance(rgb, str) and rgb.upper()[-6:] == VANG[-6:]


def doc_excel(data: bytes) -> dict:
    """Trả {cau: [...], ghiChu: [...], tong, theoChuyenMon, theoDoKho}. Sai mẫu thì báo LoiExcel (R20)."""
    from openpyxl import load_workbook
    try:
        wb = load_workbook(io.BytesIO(data), data_only=True)
    except Exception:
        raise LoiExcel(LOI_MAU)

    ws, cot, hang_dau = None, {}, 0
    for sh in wb.worksheets:
        for r in range(1, min(sh.max_row, 10) + 1):
            ten = {_chu(sh.cell(r, c).value).lower(): c for c in range(1, sh.max_column + 1)}
            if all(k in ten for k in ("content", "result", "option1", "option2")):
                ws, cot, hang_dau = sh, ten, r
                break
        if ws:
            break
    if not ws:
        raise LoiExcel(LOI_MAU)

    cot_pa = sorted((int(k[6:]), c) for k, c in cot.items() if re.fullmatch(r"option\d+", k))
    biet = {"category", "level", "type", "content", "result", "shufflable", "difficulty"}
    dau = _chu(ws.cell(hang_dau, 1).value).lower()
    c_stt = 1 if dau not in biet and not re.fullmatch(r"option\d+", dau) else None
    lay = lambda r, k: _chu(ws.cell(r, cot[k]).value) if k in cot else ""  # noqa: E731

    cau, ghi_chu, khong_dao, tron_trong, da_co = [], [], [], [], {}
    for r in range(hang_dau + 1, ws.max_row + 1):
        hang = [ws.cell(r, c).value for c in range(1, ws.max_column + 1)]
        if all(_chu(v) == "" for v in hang):
            continue
        stt = _chu(ws.cell(r, c_stt).value) if c_stt else ""
        stt = stt or str(r - hang_dau)
        nd = lay(r, "content")
        if not nd:
            ghi_chu.append(f"STT {stt}: bỏ, nội dung câu hỏi trống")
            continue
        kieu = lay(r, "type")
        if kieu and kieu.upper() != "MC":
            ghi_chu.append(f"STT {stt}: bỏ, kiểu câu «{kieu}» không phải trắc nghiệm một đáp án (MC)")
            continue
        pa, so_cot, vang = [], [], []
        for n, c in cot_pa:
            o = ws.cell(r, c)
            t = _chu(o.value)
            if t:
                pa.append(t)
                so_cot.append(n)
                if _la_vang(o):
                    vang.append(n)
        if len(pa) < 2:
            ghi_chu.append(f"STT {stt}: bỏ, có ít hơn 2 phương án")
            continue
        kq = lay(r, "result")
        if not re.fullmatch(r"\d+", kq) or int(kq) not in so_cot:
            ghi_chu.append(f"STT {stt}: bỏ, cột Đáp án «{kq or 'trống'}» không trỏ vào phương án nào")
            continue
        kq = int(kq)
        if len(vang) == 1 and vang[0] != kq:
            ghi_chu.append(f"STT {stt}: cột Đáp án ghi {kq} nhưng ô tô vàng là phương án {vang[0]}. Lấy theo cột Đáp án")
        khoa = (nd, tuple(pa))
        if khoa in da_co:
            ghi_chu.append(f"STT {stt}: giống hệt STT {da_co[khoa]}, giữ một câu")
            continue
        da_co[khoa] = stt
        tron_o = lay(r, "shufflable").lower()
        tron = tron_o in ("yes", "y", "có", "co", "true", "1")
        if not tron_o:
            tron_trong.append(stt)
        if tron and any(NHAC_NHAU.search(t) for t in pa):
            tron = False
            khong_dao.append(stt)
        cau.append({
            "stt": stt, "chuyenMon": lay(r, "category"), "bac": lay(r, "level"), "noiDung": nd,
            "phuongAn": pa, "dapAn": so_cot.index(kq), "tron": tron, "doKho": lay(r, "difficulty").lower(),
        })
    if khong_dao:
        ghi_chu.append(f"STT {', '.join(khong_dao)}: có phương án nhắc tới phương án khác nên không đảo phương án")
    if tron_trong:
        ghi_chu.append(f"STT {', '.join(tron_trong)}: ô Trộn để trống, coi là No (không đảo phương án)")
    if not cau:
        raise LoiExcel(LOI_MAU)
    return {
        "cau": cau, "ghiChu": ghi_chu, "tong": len(cau),
        "theoChuyenMon": dict(Counter(c["chuyenMon"] or "—" for c in cau).most_common()),
        "theoDoKho": dict(Counter(c["doKho"] or "—" for c in cau).most_common()),
    }


# ---------- Bộ đề ----------

def bo_de(db: Session, ma: str) -> BoDeTracNghiem:
    """Lấy bộ đề, chưa có thì tạo với cài đặt mặc định (50 câu, 20 phút, đạt 80 %)"""
    b = db.scalar(select(BoDeTracNghiem).where(BoDeTracNghiem.ma == ma))
    if not b:
        b = BoDeTracNghiem(ma=ma, ten=BO_DE[ma]["ten"], so_cau=50, phut=20, muc_dat=80, ky_hieu=BO_DE[ma]["ky_hieu"])
        db.add(b)
        db.flush()
    return b


def so_cau(db: Session, b: BoDeTracNghiem) -> int:
    from sqlalchemy import func
    return db.scalar(select(func.count()).select_from(CauHoiTracNghiem).where(CauHoiTracNghiem.bo_de_id == b.id)) or 0


def bo_de_json(db: Session, b: BoDeTracNghiem) -> dict:
    return {"ma": b.ma, "ten": b.ten, "soCau": b.so_cau, "phut": b.phut, "mucDat": b.muc_dat, "kyHieu": b.ky_hieu,
            "tongCau": so_cau(db, b), "tenFile": b.ten_file, "lucNhap": b.luc_nhap.isoformat(timespec="minutes") if b.luc_nhap else None}


def luu(db: Session, b: BoDeTracNghiem, kq: dict, ten_file: str, data: bytes) -> None:
    """Thay toàn bộ câu của bộ đề bằng nội dung file"""
    db.execute(delete(CauHoiTracNghiem).where(CauHoiTracNghiem.bo_de_id == b.id))
    for c in kq["cau"]:
        db.add(CauHoiTracNghiem(bo_de_id=b.id, stt=c["stt"], chuyen_mon=c["chuyenMon"], bac=c["bac"], noi_dung=c["noiDung"],
                                phuong_an=c["phuongAn"], dap_an=c["dapAn"], tron=c["tron"], do_kho=c["doKho"]))
    b.ten_file, b.file, b.luc_nhap = ten_file, data, datetime.now()


# ---------- Bốc đề ----------

def chia_ty_le(dem: dict[str, int], n: int) -> dict[str, int]:
    """Chia n câu theo tỷ lệ số câu từng chuyên môn, làm tròn theo phần dư lớn nhất để tổng đúng bằng n"""
    tong = sum(dem.values())
    n = min(n, tong)
    if not tong:
        return {}
    goc = {k: n * v / tong for k, v in dem.items()}
    ra = {k: int(x) for k, x in goc.items()}
    du = n - sum(ra.values())
    for k in sorted(goc, key=lambda k: (goc[k] - ra[k], dem[k]), reverse=True)[:du]:
        ra[k] += 1
    return ra


def boc(db: Session, b: BoDeTracNghiem, rng: random.Random | None = None) -> list[dict]:
    """Bốc đề: chọn ngẫu nhiên theo tỷ lệ chuyên môn, đảo thứ tự câu; đảo phương án chỉ ở câu được trộn"""
    rng = rng or random.Random()
    kho = db.scalars(select(CauHoiTracNghiem).where(CauHoiTracNghiem.bo_de_id == b.id)).all()
    nhom: dict[str, list] = {}
    for c in kho:
        nhom.setdefault(c.chuyen_mon or "—", []).append(c)
    chon = []
    for k, sl in chia_ty_le({k: len(v) for k, v in nhom.items()}, b.so_cau).items():
        chon += rng.sample(nhom[k], sl)
    rng.shuffle(chon)
    de = []
    for c in chon:
        thu_tu = list(range(len(c.phuong_an)))
        if c.tron:
            rng.shuffle(thu_tu)
        de.append({"noiDung": c.noi_dung, "chuyenMon": c.chuyen_mon, "phuongAn": [c.phuong_an[i] for i in thu_tu],
                   "dapAn": thu_tu.index(c.dap_an)})
    return de


def cham(cau: list[dict], chon: list[int | None]) -> tuple[list[dict], int]:
    """Ghi phương án đã chọn vào từng câu, trả (câu, số câu đúng)"""
    ra, dung = [], 0
    for i, c in enumerate(cau):
        x = chon[i] if i < len(chon) else None
        if not isinstance(x, int) or not 0 <= x < len(c["phuongAn"]):
            x = None
        dung += x == c["dapAn"]
        ra.append({**c, "chon": x})
    return ra, dung
