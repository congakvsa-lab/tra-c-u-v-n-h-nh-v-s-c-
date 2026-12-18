"""Tín hiệu tổ máy (GĐ11): đọc bảng tín hiệu từ PDF, nạp dữ liệu ban đầu, đổi dòng sang dạng gửi giao diện."""
import json
import re
from pathlib import Path

import pymupdf
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app import logic
from app.models import TinHieu

FILE = Path(__file__).with_name("du_lieu_tin_hieu.json")
NHA_MAY = {"dn3": "Nhà máy Đồng Nai 3", "dn4": "Nhà máy Đồng Nai 4"}
LOAI = {"ready": "Tín hiệu ready", "trip": "Tín hiệu TRIP", "phu-dich": "Tín hiệu HT phụ dịch", "mbt-tram": "Tín hiệu MBT và trạm"}


class LoiDoc(Exception):
    pass


def khoa_nguon(nha_may: str, loai: str) -> str:
    return f"tin_hieu_nguon:{nha_may}:{loai}"


def th_json(d: TinHieu) -> dict:
    return {"id": d.id, "nhaMay": d.nha_may, "loai": d.loai, "tt": d.tt, "tinHieu": d.tin_hieu, "trangThai": d.trang_thai,
            "chuThich": d.chu_thich, "viTri": d.vi_tri, "ma": d.ma}


def thay_bang(db: Session, nha_may: str, loai: str, dong: list[dict], nguon: str | None) -> None:
    """Thay toàn bộ các dòng của một bảng (nhà máy, loại) và ghi tên tài liệu nguồn"""
    db.execute(delete(TinHieu).where(TinHieu.nha_may == nha_may, TinHieu.loai == loai))
    for d in dong:
        db.add(TinHieu(nha_may=nha_may, loai=loai, tt=d["tt"], tin_hieu=d["tinHieu"], trang_thai=d.get("trangThai", ""),
                       chu_thich=d.get("chuThich", ""), vi_tri=d.get("viTri", ""), ma=d.get("ma", "")))
    logic.set_cd(db, khoa_nguon(nha_may, loai), nguon or "")


TRUONG = ("tinHieu", "trangThai", "chuThich", "viTri", "ma")


def so_sanh(cu: list[dict], moi: list[dict]) -> dict:
    """So bảng hiện có với bảng mới theo số TT: dòng thêm, dòng đổi nội dung, dòng sẽ mất, dòng giữ nguyên"""
    a = {d["tt"]: d for d in cu}
    b = {d["tt"]: d for d in moi}
    def ngan(d):
        return {"tt": d["tt"], "tinHieu": d["tinHieu"], "ma": d.get("ma", "")}
    them = [ngan(b[t]) for t in sorted(b) if t not in a]
    xoa = [ngan(a[t]) for t in sorted(a) if t not in b]
    sua = [{**ngan(b[t]), "cot": [k for k in TRUONG if (a[t].get(k) or "") != (b[t].get(k) or "")]}
           for t in sorted(b) if t in a and any((a[t].get(k) or "") != (b[t].get(k) or "") for k in TRUONG)]
    return {"them": them, "sua": sua, "xoa": xoa, "giuNguyen": len(b) - len(them) - len(sua)}


def nap_ban_dau(db: Session) -> None:
    """Nạp các bảng đã chép sẵn một lần duy nhất (sau đó sửa trong Biên soạn)"""
    if FILE.exists() and not db.scalar(select(TinHieu.id).limit(1)):
        for b in json.loads(FILE.read_text(encoding="utf-8")).get("bang", []):
            thay_bang(db, b["nhaMay"], b["loai"], b["dong"], b.get("nguon"))
    logic.set_cd(db, "tin_hieu_nap", "1")


# ---------- Đọc bảng tín hiệu từ PDF ----------

def _sach(s: str) -> str:  # bỏ khoảng trắng thừa ngay sau "(" và ngay trước ")"
    s = s.replace("\u00ad", "-")  # gạch nối mềm trong một số file đọc ra thành ký tự lạ
    s = re.sub(r"\bteminal\b", "terminal", s)  # lỗi chính tả lặp lại trong tài liệu gốc
    return re.sub(r"\s+\)", ")", re.sub(r"\(\s+", "(", s))


def _gon(s: str | None) -> str:  # nối mọi dòng trong ô
    return _sach(re.sub(r"\s+", " ", (s or "").replace("（", "(").replace("）", ")")).strip())


def _vi_tri(s: str | None) -> str:
    """Giữ xuống dòng sau dòng tủ và khi dòng sau bắt đầu bằng chữ hoa; dòng bị ngắt giữa câu thì nối lại"""
    s = s or ""
    s = re.sub(r"\s*:\s*(?=ter?minal\b)", " ", s)  # "TỦ LCU 1(2)-1 :" + "terminal ..." trên một dòng
    s = re.sub(r"(\bter?minal\s+\S+)\s*:\s*", r"\1\n", s)  # chi tiết sau dấu ":" xuống dòng riêng
    s = re.sub(r"\bLCU\s+(\d)", r"LCU\1", s)
    s = re.sub(r"\bTB(\d)", r"TB-\1", s)
    out: list[str] = []
    for x in [x.strip() for x in s.split("\n") if x.strip()]:
        if out and not (x[0].isupper() or (len(out) == 1 and out[0].startswith("TỦ"))):
            out[-1] += " " + x
        else:
            out.append(x)
    return "\n".join(_sach(x) for x in out)


def _cot(tieu_de: list[str | None]) -> dict[str, int]:
    """Tìm vị trí các cột theo chữ ở hàng tiêu đề"""
    ten = [_gon(x).upper() for x in tieu_de]
    def tim(*tu):
        return next((i for i, t in enumerate(ten) if any(x in t for x in tu)), -1)
    return {"tt": tim("TT", "STT"), "tinHieu": tim("TÍN HIỆU"), "trangThai": tim("TRẠNG"), "chuThich": tim("CHÚ THÍCH"),
            "viTri": tim("VỊ TRÍ"), "ma": tim("MÃ")}


def _ten_day_du(p, row, i_ten: int, i_sau: int) -> str:
    """Tên tín hiệu dài có thể bị che trong ô (tràn sang cột bên cạnh): lấy mọi chữ từ đầu cột tên đến đầu cột sau cột Trạng thái,
    bỏ chữ của cột Trạng thái"""
    c1 = row.cells[i_ten]
    c3 = row.cells[i_sau] if 0 <= i_sau < len(row.cells) and row.cells[i_sau] else None
    if not c1 or not c3:
        return ""
    c2 = row.cells[i_ten + 1]
    ws = [w for w in p.get_text("words", flags=0)
          if w[0] >= c1[0] - 1 and w[2] <= c3[0] + 1 and c1[1] - 1 <= (w[1] + w[3]) / 2 <= c1[3] + 1]
    ws = [w for w in ws if not (c2 and w[4].lower() in ("not", "active") and w[0] >= c2[0] - 1)]
    ws.sort(key=lambda w: (w[5], w[6], w[7]))
    return _gon(" ".join(w[4] for w in ws))


def doc_pdf(data: bytes) -> list[dict]:
    """Đọc bảng tín hiệu (cột TT, Tín hiệu đáp ứng, Trạng thái, Chú thích, Vị trí làm, Mã nếu có) từ PDF có chữ"""
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as e:  # noqa: BLE001
        raise LoiDoc("Không mở được file PDF này.") from e
    if not any(p.get_text().strip() for p in doc):
        raise LoiDoc("File là bản scan (không có chữ), chưa đọc được. Hãy dùng bản PDF xuất từ Word hoặc Excel.")
    cot: dict[str, int] | None = None
    tam: dict[str, tuple[float, float]] = {}  # tâm ngang và nửa bề rộng của từng cột ở hàng tiêu đề
    dong: list[dict] = []
    for p in doc:
        for t in p.find_tables().tables:
            cot_bang = None
            for row, r in zip(t.rows, t.extract()):
                if r and any(_gon(x).upper() in ("TT", "STT") for x in r) and any("TÍN HIỆU" in _gon(x).upper() for x in r):
                    cot = cot_bang = _cot(r)
                    tam = {k: ((row.cells[i][0] + row.cells[i][2]) / 2, (row.cells[i][2] - row.cells[i][0]) / 2)
                           for k, i in cot.items() if i >= 0 and row.cells[i]}
                    continue
                if cot and not cot_bang and tam:  # bảng không có hàng tiêu đề (trang sau): khớp cột theo vị trí ngang
                    o = [(i, (c[0] + c[2]) / 2) for i, c in enumerate(row.cells) if c]
                    if o:
                        def gan(k):
                            if k not in tam:
                                return -1
                            i, x = min(o, key=lambda c: abs(c[1] - tam[k][0]))
                            return i if abs(x - tam[k][0]) <= tam[k][1] else -1
                        cot_bang = {k: gan(k) for k in cot}
                if cot_bang:
                    cot = cot_bang
                if not cot or cot["tt"] < 0 or cot["tinHieu"] < 0:
                    continue
                tt = (r[cot["tt"]] or "").strip()
                if not tt.isdigit():
                    continue
                lay = lambda k: r[cot[k]] if 0 <= cot[k] < len(r) else ""  # noqa: E731
                ten = _gon(lay("tinHieu"))
                if cot["trangThai"] == cot["tinHieu"] + 1 and cot["chuThich"] > cot["trangThai"]:
                    day = _ten_day_du(p, row, cot["tinHieu"], cot["chuThich"])
                    if day and len(day) <= len(ten) * 2 + 40:  # chữ bị che chỉ là phần nối tiếp ngắn của tên
                        ten = day
                tthai = _gon(lay("trangThai"))
                if not ten and not tthai and not _gon(lay("chuThich")):
                    continue  # dòng trống (ô gộp với dòng trên trong tài liệu gốc)
                dong.append({"tt": int(tt), "tinHieu": ten, "trangThai": "Not" if "not" in tthai.lower().split() else tthai,
                             "chuThich": _gon(lay("chuThich")), "viTri": _vi_tri(lay("viTri")), "ma": _gon(lay("ma"))})
    if not dong:
        raise LoiDoc("Không tìm thấy bảng tín hiệu trong file. Bảng cần có hàng tiêu đề với cột \"TT\" và \"Tín hiệu đáp ứng\".")
    return dong
