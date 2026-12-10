"""Kiểm tra tự động bản nháp do AI soạn (R1–R3). Dấu được tính lại mỗi lần đọc, nên sửa xong là cập nhật ngay."""
import hashlib
import re

from app.models import SuCo
from app.pdf_text import chu_khong_cach

KHONG_CO_NGUON = "khong_co_nguon"
SO_LIEU_LA = "so_lieu_la"
THIEU_BUOC = "thieu_buoc"

# Các mục có lời lấy từ bản gốc (từ khóa là gợi ý, không kiểm)
_MUC = ("tinHieu", "hienTuong", "nguyenNhan", "buoc", "dienBienNhom", "luuY", "baoCao")

# Con số (có thể kèm đơn vị) hoặc mã có chữ số: 4,7 MPa, 55oC, 01D63-03(02D63-03), 87G, U1(2)
_RE_SO_DON_VI = re.compile(r"\d[\d.,]*\s?(?:[A-Za-zµ%°]+\b|%|°\w*)")
_RE_MA = re.compile(r"[\w.,/()\-+%°]*\d[\w.,/()\-+%°]*")
_BIEN = ".,;:()\"'“”‘’"


def _ma(*parts) -> str:
    return hashlib.sha1("|".join(str(p) for p in parts).encode()).hexdigest()[:12]


def cac_dong(s: SuCo) -> list[tuple[str, int, str]]:
    """(mục, thứ tự, lời) của mọi dòng cần kiểm"""
    out: list[tuple[str, int, str]] = []
    for k, t in enumerate(s.tin_hieu or []):
        out.append(("tinHieu", k, t))
    for k, t in enumerate(s.hien_tuong or []):
        out.append(("hienTuong", k, t))
    for k, t in enumerate(s.nguyen_nhan or []):
        out.append(("nguyenNhan", k, t))
    for k, b in enumerate((s.xu_ly_ngay or []) + (s.xu_ly_tiep or [])):
        out.append(("buoc", k, b.get("text", "")))
    for k, t in enumerate(s.dien_bien_nhom or []):
        out.append(("dienBienNhom", k, t))
    for k, l in enumerate(s.luu_y or []):
        if not l.get("boSung"):  # dòng người biên soạn bổ sung thì không đòi nguồn
            out.append(("luuY", k, l.get("text", "")))
    for k, t in enumerate(s.bao_cao or []):
        out.append(("baoCao", k, t))
    return out


def so_lieu(text: str) -> list[str]:
    """Các con số, đơn vị, mã thiết bị trong một dòng"""
    found = [m.group().strip() for m in _RE_SO_DON_VI.finditer(text)]
    found += [m.group().strip(_BIEN) for m in _RE_MA.finditer(text)]
    seen, out = set(), []
    for x in found:
        x = x.strip(_BIEN)
        if x and any(c.isdigit() for c in x) and x not in seen:
            seen.add(x)
            out.append(x)
    return out


def tinh_dau(s: SuCo) -> list[dict]:
    """Danh sách dấu cần chú ý của một sự cố; chỉ áp dụng cho bản do AI soạn"""
    if not s.do_ai or not s.van_ban_goc:
        return []
    goc = chu_khong_cach(s.van_ban_goc)
    trang = chu_khong_cach((s.chu_trang or "") + "\n" + s.van_ban_goc)
    nguon = s.nguon or {}
    da_soat = set(s.da_soat or [])
    dau: list[dict] = []

    def them(kind: str, field: str, index: int | None, note: str, key: str):
        dau.append({"key": key, "kind": kind, "field": field, "index": index, "note": note, "daSoat": key in da_soat})

    for field, k, text in cac_dong(s):
        if not text.strip():
            continue
        # R1: đoạn nguyên văn của dòng (hoặc chính lời dòng, nếu đã sửa) phải có trong chữ các trang được trích
        trich = nguon.get(text) or text
        if chu_khong_cach(trich) not in trang:
            them(KHONG_CO_NGUON, field, k, "Không tìm thấy đoạn này trong các trang được trích", _ma(KHONG_CO_NGUON, field, text))
        # R2: số liệu, đơn vị, mã thiết bị phải có trong chữ của điều đó
        la = [x for x in so_lieu(text) if chu_khong_cach(x) not in goc]
        if la:
            them(SO_LIEU_LA, field, k, "Bản gốc không có: " + ", ".join(la), _ma(SO_LIEU_LA, field, text))
    # R3: tổng số bước so với số bước đánh số trong mục c) Xử lý
    if s.so_buoc_goc:
        n = len(s.xu_ly_ngay or []) + len(s.xu_ly_tiep or [])
        if n != s.so_buoc_goc:
            them(THIEU_BUOC, "buoc", None, f"Bản nháp có {n} bước, bản gốc có {s.so_buoc_goc} bước", _ma(THIEU_BUOC, n, s.so_buoc_goc))
    return dau


def con_chua_soat(s: SuCo) -> int:
    return sum(1 for d in tinh_dau(s) if not d["daSoat"])
