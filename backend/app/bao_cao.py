"""Báo cáo sự cố (GĐ3): đọc file PDF / Word (.docx), lấy thông tin, tìm theo nội dung"""
import hashlib
import io
import re
import unicodedata
from dataclasses import dataclass, field
from datetime import date
from pathlib import PurePath

import mammoth
import pymupdf as fitz

from app.logic import _khop, bo_dau, cac_chu
from app.pdf_text import chuan_hoa_dau

TOI_DA = 30 * 1024 * 1024  # 30 MB
TO_MAY = ("dn3-h1", "dn3-h2", "dn4-h1", "dn4-h2", "chung", "khac")


class KhongNhan(Exception):
    """File không nhận (R9): lời báo cho người dùng"""


@dataclass
class FileDoc:
    loai: str  # pdf | docx
    chu: str  # chữ đọc được (để tìm và đọc thông tin)
    html: str | None = None  # chỉ với Word: nội dung dạng trang web
    so_trang: int | None = None
    co_chu: bool = True


@dataclass
class ThongTin:
    ten: str = ""
    so_van_ban: str | None = None
    ngay_bao_cao: date | None = None
    ngay_xay_ra: date | None = None
    thiet_bi: str | None = None
    nha_may: str | None = None  # ĐN3 | ĐN4
    to_may: list[str] = field(default_factory=list)
    phan_he: list[str] = field(default_factory=list)


def ma_bam(noi_dung: bytes) -> str:
    return hashlib.sha256(noi_dung).hexdigest()


# ---------- Đọc file (R9, R10) ----------

def doc_file(noi_dung: bytes, ten_file: str) -> FileDoc:
    duoi = PurePath(ten_file or "").suffix.lower()
    if len(noi_dung) > TOI_DA:
        raise KhongNhan("File lớn hơn 30 MB, không nhận.")
    if noi_dung.startswith(b"%PDF"):
        return _doc_pdf(noi_dung)
    if noi_dung.startswith(b"\xd0\xcf\x11\xe0") or duoi == ".doc":
        raise KhongNhan("File Word đời cũ (.doc). Mở file bằng Word, chọn Lưu thành .docx rồi tải lại.")
    if noi_dung.startswith(b"PK") and duoi == ".docx":
        return _doc_docx(noi_dung)
    raise KhongNhan("Chỉ nhận file PDF hoặc Word (.docx).")


def _doc_pdf(noi_dung: bytes) -> FileDoc:
    try:
        with fitz.open(stream=noi_dung, filetype="pdf") as pdf:
            chu = "\n".join(chuan_hoa_dau(p.get_text()) for p in pdf)
            so_trang = pdf.page_count
    except Exception:
        raise KhongNhan("Không mở được file PDF này (file hỏng hoặc có mật khẩu).")
    co_chu = len(re.sub(r"\s+", "", chu)) >= 40
    return FileDoc("pdf", chu if co_chu else "", None, so_trang, co_chu)


def _doc_docx(noi_dung: bytes) -> FileDoc:
    try:
        # Bỏ ảnh trong file Word (đặc tả: ảnh không hiện), giữ chữ và bảng
        bo_anh = mammoth.images.img_element(lambda _img: {})
        html = mammoth.convert_to_html(io.BytesIO(noi_dung), convert_image=bo_anh).value
        html = re.sub(r"<img[^>]*>", "", html)
        chu = mammoth.extract_raw_text(io.BytesIO(noi_dung)).value
    except Exception:
        raise KhongNhan("Không mở được file Word này (file hỏng hoặc có mật khẩu).")
    chu = unicodedata.normalize("NFC", chu)
    return FileDoc("docx", chu, html, None, bool(chu.strip()))


# ---------- Lấy thông tin từ chữ (F12) ----------

_RE_NGAY_SO = re.compile(r"(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{4})")
_RE_NGAY_CHU = re.compile(r"ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})", re.I)
_VIET_TAT = {"NMTĐ", "NMĐ", "MBA", "TBA", "TPP", "EVN", "GENCO", "PXVH", "PXSC", "KTAT", "SSO", "NSMO", "DC", "AC"}


def _ngay(d: str, m: str, y: str) -> date | None:
    try:
        return date(int(y), int(m), int(d))
    except ValueError:
        return None


def _ngay_dau(s: str) -> date | None:
    """Ngày đầu tiên trong đoạn chữ: '22/9/2025' hoặc 'ngày 22 tháng 9 năm 2025'"""
    cac = [(m.start(), m.groups()) for r in (_RE_NGAY_SO, _RE_NGAY_CHU) for m in r.finditer(s)]
    for _, g in sorted(cac):
        if (n := _ngay(*g)):
            return n
    return None


def _dong_sau_nhan(chu: str, nhan: str) -> str | None:
    """Chữ sau 'nhãn :' trên cùng dòng (hoặc dòng kế nếu dòng nhãn trống)"""
    m = re.search(nhan + r"[^\S\n]*:?[^\S\n]*(.*)(?:\n(.*))?", chu, re.I)
    if not m:
        return None
    s = (m.group(1) or "").strip() or (m.group(2) or "").strip()
    s = s.lstrip(":").strip().rstrip(".;").strip()
    return s or None


def _cau_chu_thuong(s: str) -> str:
    """'BÁO CÁO SỰ CỐ … 232M NMTĐ ĐỒNG NAI 4' -> 'Báo cáo sự cố … 232M NMTĐ Đồng Nai 4'"""
    out = []
    for w in s.split():
        if any(c.isdigit() for c in w) or w.strip(",.()") in _VIET_TAT:
            out.append(w)
        else:
            out.append(w.lower())
    s = " ".join(out)
    s = re.sub(r"\bđồng nai\b", "Đồng Nai", s)
    return s[:1].upper() + s[1:]


def _ten(chu: str, ten_file: str) -> str:
    dong = chu.split("\n")
    for k, d in enumerate(dong):
        m = re.match(r"\s*V/v[:.]?\s+(.*)", d)
        if m:
            phan = [m.group(1).strip()]
            # dòng tiếp của V/v bắt đầu bằng chữ thường (bỏ qua dòng trống: file Word cách đoạn bằng dòng trống)
            # dòng tiếp bắt đầu bằng chữ thường hoặc chữ số, hoặc dòng trước dừng ở dấu phẩy, gạch nối
            for tiep in [x.strip() for x in dong[k + 1:k + 8] if x.strip()][:3]:
                if tiep[0].islower() or tiep[0].isdigit() or phan[-1].rstrip().endswith((",", "–", "-")):
                    phan.append(tiep)
                else:
                    break
            s = " ".join(p for p in phan if p).rstrip(" .,;:")
            if s:
                return s[:1].upper() + s[1:]
    for k, d in enumerate(dong):
        t = d.strip()
        if t.startswith("BÁO CÁO"):
            # Tiêu đề lớn: các dòng chữ in hoa, rồi dòng "Về việc …" (và dòng tiếp chữ thường) nếu có
            hoa, thuong = [t], []
            for u in [x.strip() for x in dong[k + 1:k + 10] if x.strip()][:4]:
                if not thuong and u.startswith("(") and u.rstrip().endswith(")"):
                    # mẫu BM-QT-VH-09-02: "BÁO CÁO" rồi "(Sự cố bật máy cắt …)"
                    thuong.append(u.strip().strip("()").strip())
                    break
                if not thuong and u == u.upper() and any(c.isalpha() for c in u):
                    hoa.append(u)
                elif re.match(r"(Về việc|V/v)\b", u, re.I) or (thuong and u[0].islower()):
                    thuong.append(u)
                else:
                    break
            ten = _cau_chu_thuong(" ".join(hoa))
            if thuong:
                vv = " ".join(thuong)
                ten = f"{ten} {vv[:1].lower()}{vv[1:]}"
            return re.sub(r"\s+", " ", ten).strip()
    return PurePath(ten_file or "Báo cáo").stem


def _nha_may(s: str) -> str | None:
    b = s.lower()
    co3 = bool(re.search(r"đồng nai 3|đn\s*3|\bdn\s*3", b))
    co4 = bool(re.search(r"đồng nai 4|đn\s*4|\bdn\s*4", b))
    return "ĐN3" if co3 and not co4 else "ĐN4" if co4 and not co3 else None


def doc_thong_tin(chu: str, ten_file: str) -> ThongTin:
    tt = ThongTin(ten=_ten(chu, ten_file))
    so = re.findall(r"Số\s*:\s*(\d+[\w/.\-–]*)", chu)
    tt.so_van_ban = so[0] if so else None
    # Ngày báo cáo: dòng "<nơi>, ngày … tháng … năm …" (không lấy ngày trong dòng thời điểm sự cố)
    if (m := re.search(r",\s*" + _RE_NGAY_CHU.pattern, chu, re.I)):
        tt.ngay_bao_cao = _ngay(*m.groups())
    xr = _dong_sau_nhan(chu, r"Thời (?:điểm|gian) (?:xuất hiện|xảy ra) sự cố") \
        or _dong_sau_nhan(chu, r"Thời gian,? địa điểm")
    tt.ngay_xay_ra = _ngay_dau(xr) if xr else None
    # Không đọc được ngày xảy ra sự cố thì lấy ngày báo cáo (người tải lên sửa lại được)
    if tt.ngay_xay_ra is None:
        tt.ngay_xay_ra = tt.ngay_bao_cao
    tt.thiet_bi = _dong_sau_nhan(chu, r"(?:Phần tử|Thiết bị) bị sự cố")
    # Nhà máy, tổ máy: chỉ đoán từ tên và dòng thiết bị, không đoán từ phần thân
    noi = f"{tt.ten} \n {tt.thiet_bi or ''}"
    tt.nha_may = _nha_may(noi)
    to = set(re.findall(r"\bH([12])\b", noi))
    if tt.nha_may and len(to) == 1:
        tt.to_may = [f"dn{tt.nha_may[-1]}-h{to.pop()}"]
    tt.phan_he = doan_phan_he(tt.ten, tt.thiet_bi, chu, tt.to_may, ten_file)
    return tt


# ---------- Phân hệ (đoán, người dùng sửa lại được) ----------

PHAN_HE = ("to-may", "chung", "tram", "dap-tran")
_DAU_HIEU = {
    "to-may": r"\bh[12]\b|to may|(?:t6|16) may h|\btm[12]\b|may phat(?! diesel)|kich tu|dieu toc|tuabin|turbine|\bfcb\b|may bien (?:ap|the) (?:chinh|t[12]\b)",
    "chung": r"\btd ?9[12]\b|tu dung|diesel|ac ?quy|khi nen|dcl ?9[45]\d",
    "tram": r"\b27[1-8]\b|duong day(?! tu dung)|\bddk\b|[25]00 ?kv|tram (?:phan phoi|pp)\b|thanh cai|\b87l\b|red ?670|so lech doc|\b232m\b",
    "dap-tran": r"dap tran|cua van",
}


def _cac_phan_he(s: str) -> list[str]:
    s = bo_dau(s or "").lower()
    return [p for p in PHAN_HE if re.search(_DAU_HIEU[p], s)]


def doan_phan_he(ten: str, thiet_bi: str | None, noi_dung: str = "", to_may: list | None = None, ten_file: str = "") -> list[str]:
    """Đoán theo tên và thiết bị trước; chưa ra thì theo tổ máy đã chọn; cuối cùng theo đoạn đầu nội dung"""
    ph = _cac_phan_he(f"{ten} \n {thiet_bi or ''} \n {PurePath(ten_file or '').stem}")
    if not ph and to_may:
        ph = [p for p in PHAN_HE if (p == "to-may" and any(t.startswith("dn") for t in to_may)) or (p == "tram" and "chung" in to_may)]
    if not ph:
        ph = _cac_phan_he((noi_dung or "")[:2000])
    return ph


# ---------- Tìm (F13) ----------

def tim(ds: list, q: str) -> list:
    """Báo cáo khớp mọi chữ gõ vào; khớp ở tên, số, thiết bị xếp trước khớp ở nội dung"""
    tokens = cac_chu(q)
    if not tokens:
        return []
    dau, sau = [], []
    for b in ds:
        if _khop(tokens, f"{b.ten} {b.so_van_ban or ''} {b.thiet_bi or ''} {b.ten_file}"):
            dau.append(b)
        elif _khop(tokens, f"{b.ten} {b.thiet_bi or ''} {b.noi_dung or ''}"):
            sau.append(b)
    return dau + sau
