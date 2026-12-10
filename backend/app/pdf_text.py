"""Đọc chữ từ PDF quy trình: bỏ tiêu đề trang, chuẩn hóa dấu tiếng Việt, tách từng điều và nhóm"""
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

import pymupdf

# Dấu viết rời sau nguyên âm (ví dụ "dâ`u") -> dấu kết hợp
_DAU_ROI = {"`": "̀", "ˋ": "̀", "´": "́", "ˊ": "́", "˜": "̃", "ˀ": "̉"}
_NGUYEN_AM = "aăâeêioôơuưyAĂÂEÊIOÔƠUƯY"
_RE_DAU_ROI = re.compile(r"([" + _NGUYEN_AM + r"][̀-ͯ]?)([`´ˋˊ˜ˀ])")


def chuan_hoa_dau(s: str) -> str:
    """Đưa chữ tiếng Việt về dạng dấu liền (NFC)"""
    s = unicodedata.normalize("NFD", s)
    s = _RE_DAU_ROI.sub(lambda m: m.group(1) + _DAU_ROI[m.group(2)], s)
    return unicodedata.normalize("NFC", s)


_RE_TRANG = re.compile(r"Trang\s*/\s*Tổng\s*số\s*:\s*\d+\s*/\s*\d+", re.I)


def bo_tieu_de(text: str) -> str:
    """Bỏ khối tiêu đề lặp lại ở đầu mỗi trang (kết thúc bằng dòng 'Trang/Tổng số')"""
    lines = text.split("\n")
    for k, line in enumerate(lines[:15]):
        if _RE_TRANG.search(line):
            return "\n".join(lines[k + 1:])
    return text


def doc_trang(path: str | Path) -> list[str]:
    """Chữ của từng trang (trang 1 ở vị trí 0), đã bỏ tiêu đề và chuẩn hóa dấu"""
    with pymupdf.open(path) as pdf:
        return [chuan_hoa_dau(bo_tieu_de(p.get_text())) for p in pdf]


_RE_DIEU = re.compile(r"^\s*Điều\s+(\d+)\s*[:.]\s*(.*?)\s*$")
_RE_NHOM = re.compile(r"^\s*((?:[IVX]+|[A-Z])\.\s+NHÓM\b.*?)\s*$")
_RE_CHUONG = re.compile(r"^\s*CHƯƠNG\s+([IVX]+)\s*$")
_RE_BUOC = re.compile(r"^\s*(\d+)\s*[.)]\s+\S")


@dataclass
class Dieu:
    so: int
    ten: str
    chuong: str
    nhom: str
    dien_bien_nhom: list[str]
    trang_tu: int
    trang_den: int
    van_ban: str  # chữ của điều, từ dòng "Điều N:" đến trước điều sau
    so_buoc_goc: int | None = None  # số bước đánh số trong mục c) Xử lý (R3)
    co_abc: bool = False


@dataclass
class _Dong:
    text: str
    trang: int


@dataclass
class KetQuaTach:
    dieu: list[Dieu] = field(default_factory=list)


def _dien_bien(lines: list[str]) -> list[str]:
    """Đoạn mô tả đầu nhóm -> các ý, ghép dòng bị ngắt"""
    y, cur = [], ""
    # Ký tự gạch đầu dòng riêng của phông chữ (vùng U+F000) -> xuống dòng
    lines = [x for line in lines for x in re.sub(r"[\uf000-\uf0ff]", "\n– ", line).split("\n")]
    for line in lines:
        s = line.strip()
        if not s:
            continue
        if re.match(r"^[–\-•]\s*", s) or not cur:
            if cur:
                y.append(cur)
            cur = re.sub(r"^[–\-•]\s*", "", s)
        else:
            cur += " " + s
    if cur:
        y.append(cur)
    # Câu dẫn ("Nhóm sự cố nặng ... như sau:") giữ làm ý đầu
    return [x.strip() for x in y if x.strip()]


def _dem_buoc_xu_ly(van_ban: str) -> int | None:
    """Đếm bước đánh số trong mục c) Xử lý; không có mục c) thì trả None"""
    m = re.search(r"^\s*[a-d]\)\s*Xử\s*lý", van_ban, re.M | re.I)  # bản gốc có chỗ in nhầm "a) Xử lý"
    if not m:
        return None
    so, dem = 0, 0
    for line in van_ban[m.end():].split("\n"):
        b = _RE_BUOC.match(line)
        if b and int(b.group(1)) == so + 1:
            so += 1
            dem += 1
    return dem


def tach_dieu(trang: list[str], tu: int, den: int) -> list[Dieu]:
    """Tách các điều nằm trong trang tu..den (đánh số từ 1)"""
    dong: list[_Dong] = []
    for p in range(tu, min(den, len(trang)) + 1):
        dong += [_Dong(t, p) for t in trang[p - 1].split("\n")]

    ket: list[Dieu] = []
    chuong, nhom, dien_bien = "", "", []
    gom_nhom: list[str] | None = None  # đang gom đoạn mô tả đầu nhóm
    hien: dict | None = None
    cho_ten_chuong = False

    def dong_dieu(trang_cuoi: int):
        if hien:
            vb = "\n".join(hien["lines"]).strip()
            ket.append(Dieu(
                so=hien["so"], ten=hien["ten"], chuong=hien["chuong"], nhom=hien["nhom"],
                dien_bien_nhom=hien["dien_bien"], trang_tu=hien["trang"], trang_den=trang_cuoi,
                van_ban=vb, so_buoc_goc=_dem_buoc_xu_ly(vb),
                co_abc=bool(re.search(r"^\s*a\)\s*Hiện\s*tượng", vb, re.M | re.I)),
            ))

    trang_truoc = tu
    for d in dong:
        s = d.text
        mc = _RE_CHUONG.match(s)
        md = _RE_DIEU.match(s)
        mn = _RE_NHOM.match(s)
        if mc or mn:
            dong_dieu(trang_truoc)
            hien = None
            if mc:
                chuong, nhom, dien_bien = mc.group(1), f"Chương {mc.group(1)}", []
                gom_nhom = None
                cho_ten_chuong = True
            else:
                # Nhóm con A./B. giữ đoạn mô tả của nhóm lớn nếu nhóm con không có
                nhom = re.sub(r"\s+", " ", mn.group(1))
                gom_nhom = []
                dien_bien = []
        elif md:
            dong_dieu(trang_truoc)
            if gom_nhom is not None:
                dien_bien = _dien_bien(gom_nhom)
                gom_nhom = None
            hien = {"so": int(md.group(1)), "ten": md.group(2), "chuong": chuong, "nhom": nhom,
                    "dien_bien": list(dien_bien), "trang": d.trang, "lines": [s]}
        elif cho_ten_chuong and s.strip():
            nhom = f"Chương {chuong}. {s.strip()}"
            cho_ten_chuong = False
        elif hien is not None:
            hien["lines"].append(s)
        elif gom_nhom is not None:
            gom_nhom.append(s)
        if s.strip():
            trang_truoc = d.trang
    dong_dieu(trang_truoc)
    return ket


def chu_khong_cach(s: str) -> str:
    """Dạng để so nguồn: dấu liền, chữ thường, bỏ khoảng trắng, thống nhất ngoặc kép và gạch nối"""
    s = re.sub(r"[\uf000-\uf0ff]", "", chuan_hoa_dau(s).lower())
    s = re.sub(r"[‘’`´']", "'", s)
    s = re.sub(r"[“”\"]", '"', s)
    s = re.sub(r"[–—−]", "-", s)
    return re.sub(r"\s+", "", s)
