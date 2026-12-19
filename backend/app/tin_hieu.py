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
LOAI = {"ready": "Ready tổ máy", "trip": "TRIP tổ máy", "phu-dich": "HT Phụ dịch", "mbt-tram": "MBT và trạm"}


class LoiDoc(Exception):
    pass


def khoa_nguon(nha_may: str, loai: str) -> str:
    return f"tin_hieu_nguon:{nha_may}:{loai}"


def th_json(d: TinHieu) -> dict:
    return {"id": d.id, "nhaMay": d.nha_may, "loai": d.loai, "tt": d.tt, "nhom": d.nhom or "", "tinHieu": d.tin_hieu,
            "trangThai": d.trang_thai, "chuThich": d.chu_thich, "viTri": d.vi_tri, "ma": d.ma}


def tim(db: Session, q: str, gioi_han: int = 40) -> list[dict]:
    """Tìm tín hiệu trong mọi bảng (cả hai nhà máy): mọi từ gõ vào đều phải có trong tên, chú thích, vị trí, mã,
    nhóm hoặc trạng thái (không phân biệt dấu, hoa thường). Khớp đúng mã đứng đầu, rồi khớp trong tên tín hiệu."""
    tu = logic.bo_dau(q).split()
    if not tu:
        return []
    kq = []
    for d in db.scalars(select(TinHieu).order_by(TinHieu.nha_may, TinHieu.loai, TinHieu.thu_tu, TinHieu.id)):
        chu = logic.bo_dau(" ".join([d.tin_hieu or "", d.chu_thich or "", d.vi_tri or "", d.ma or "", d.nhom or "", d.trang_thai or ""]))
        if all(t in chu for t in tu):
            ten = logic.bo_dau(d.tin_hieu or "")
            hang = 0 if logic.bo_dau(d.ma or "") == " ".join(tu) else 1 if all(t in ten for t in tu) else 2
            kq.append((hang, d))
    kq.sort(key=lambda x: x[0])
    return [{**th_json(d), "tenBang": f"{LOAI[d.loai]} – {NHA_MAY[d.nha_may].replace('Nhà máy ', '')}"} for _, d in kq[:gioi_han]]


def _chu(s: str) -> str:  # bỏ dấu, chỉ giữ chữ và số, cách nhau một khoảng trắng
    return " ".join(re.sub(r"[^a-z0-9]+", " ", logic.bo_dau(s)).split())


def lien_quan(db: Session, ten: str, tin_hieu: list, hien_tuong: list, gioi_han: int = 12) -> list[dict]:
    """Tín hiệu trong các bảng mà sự cố nhắc tới: tên tín hiệu (từ 10 ký tự) có trong tên, tín hiệu hoặc hiện tượng
    của sự cố, hoặc mã tín hiệu (X065…) được ghi trong đó"""
    chu = " " + _chu(" ".join([ten or "", *map(str, tin_hieu or []), *map(str, hien_tuong or [])])) + " "
    kq = []
    for d in db.scalars(select(TinHieu).order_by(TinHieu.nha_may, TinHieu.loai, TinHieu.thu_tu, TinHieu.id)):
        n = _chu(d.tin_hieu or "")
        ma = _chu(d.ma or "")
        if (len(n) >= 10 and f" {n} " in chu) or (len(ma) >= 3 and f" {ma} " in chu):
            kq.append({**th_json(d), "tenBang": f"{LOAI[d.loai]} – {NHA_MAY[d.nha_may].replace('Nhà máy ', '')}"})
    return kq[:gioi_han]


def thuoc_nhom(nhom_dong: str, nhom: str) -> bool:
    """Dòng thuộc nhóm (kể cả phần con, ví dụ "Điều tốc – Hệ thống dầu điều tốc báo lỗi" thuộc "Điều tốc")"""
    return nhom_dong == nhom or nhom_dong.startswith(nhom + " – ")


def cac_dong(db: Session, nha_may: str, loai: str) -> list[TinHieu]:
    return list(db.scalars(select(TinHieu).where(TinHieu.nha_may == nha_may, TinHieu.loai == loai)
                           .order_by(TinHieu.thu_tu, TinHieu.id)))


def danh_so_lai(db: Session, nha_may: str, loai: str) -> None:
    """Đánh lại thứ tự hiện 1, 2, 3… theo thứ tự đang có"""
    db.flush()
    for i, d in enumerate(cac_dong(db, nha_may, loai), 1):
        d.thu_tu = i


def thay_bang(db: Session, nha_may: str, loai: str, dong: list[dict], nguon: str | None, nhom: str | None = None) -> None:
    """Thay các dòng của một bảng (nhà máy, loại). nhom=None: thay cả bảng và ghi tên tài liệu nguồn;
    có nhom: chỉ thay các dòng của nhóm đó, giữ nguyên chỗ của nhóm trong bảng (nhóm mới thì thêm vào cuối)"""
    if nhom is None:
        db.execute(delete(TinHieu).where(TinHieu.nha_may == nha_may, TinHieu.loai == loai))
        goc = 0.0
        logic.set_cd(db, khoa_nguon(nha_may, loai), nguon or "")
    else:
        cu = [d for d in cac_dong(db, nha_may, loai) if thuoc_nhom(d.nhom or "", nhom)]
        tat_ca = cac_dong(db, nha_may, loai)
        goc = (min(d.thu_tu for d in cu) - 0.5) if cu else (max((d.thu_tu for d in tat_ca), default=0) + 1)
        for d in cu:
            db.delete(d)
    for i, d in enumerate(dong):
        db.add(TinHieu(nha_may=nha_may, loai=loai, tt=d.get("tt"), nhom=d.get("nhom", "") or "", thu_tu=goc + (i + 1) / (len(dong) + 2),
                       tin_hieu=d["tinHieu"], trang_thai=d.get("trangThai", ""), chu_thich=d.get("chuThich", ""),
                       vi_tri=d.get("viTri", ""), ma=d.get("ma", "")))
    danh_so_lai(db, nha_may, loai)


def dat_cho(db: Session, d: TinHieu) -> None:
    """Đặt dòng vừa thêm hoặc vừa đổi TT, nhóm vào đúng chỗ: trong nhóm của nó, sau dòng có TT nhỏ hơn gần nhất"""
    khac = [x for x in cac_dong(db, d.nha_may, d.loai) if x.id != d.id]
    cung = [x for x in khac if (x.nhom or "") == (d.nhom or "")]
    if not cung:
        d.thu_tu = max((x.thu_tu for x in khac), default=0) + 1
    elif d.tt is None:
        d.thu_tu = cung[-1].thu_tu + 0.5
    else:
        truoc = [x for x in cung if x.tt is not None and x.tt < d.tt]
        d.thu_tu = (max(truoc, key=lambda x: x.tt).thu_tu + 0.5) if truoc else (cung[0].thu_tu - 0.5)
    danh_so_lai(db, d.nha_may, d.loai)


TRUONG = ("tinHieu", "trangThai", "chuThich", "viTri", "ma")


def so_sanh(cu: list[dict], moi: list[dict]) -> dict:
    """So bảng hiện có với bảng mới theo nhóm và số TT (dòng không có TT thì theo tên): dòng thêm, đổi nội dung, sẽ mất, giữ nguyên"""
    def khoa(d):
        return (d.get("nhom", "") or "", d["tt"] if d.get("tt") is not None else "ten:" + d["tinHieu"])
    a = {khoa(d): d for d in cu}
    b = {khoa(d): d for d in moi}
    def ngan(d):
        return {"tt": d.get("tt"), "nhom": d.get("nhom", "") or "", "tinHieu": d["tinHieu"], "ma": d.get("ma", "")}
    them = [ngan(d) for k, d in b.items() if k not in a]
    xoa = [ngan(d) for k, d in a.items() if k not in b]
    sua = [{**ngan(d), "cot": [c for c in TRUONG if (a[k].get(c) or "") != (d.get(c) or "")]}
           for k, d in b.items() if k in a and any((a[k].get(c) or "") != (d.get(c) or "") for c in TRUONG)]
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
    s = re.sub(r"(?i)\bteminal\b", "terminal", s)  # lỗi chính tả lặp lại trong tài liệu gốc
    return re.sub(r"\s+\)", ")", re.sub(r"\(\s+", "(", s))


def _gon(s: str | None) -> str:  # nối mọi dòng trong ô
    return _sach(re.sub(r"\s+", " ", (s or "").replace("（", "(").replace("）", ")")).strip())


def _vi_tri(s: str | None) -> str:
    """Giữ xuống dòng sau dòng tủ và khi dòng sau bắt đầu bằng chữ hoa; dòng bị ngắt giữa câu thì nối lại"""
    s = (s or "").replace("\xad", "-")
    s = re.sub(r"(?i)(?<=\d)(?=ter?minal\b)", " ", s)  # "LCU4-2teminal" thiếu khoảng trắng
    s = re.sub(r"(?i)\s+-\s+(?=ter?minal\b)", " ", s)  # "TỦ LCU3-1 - Teminal TB-A8"
    s = re.sub(r"(?i)\bter?minal\b", "terminal", s)
    s = re.sub(r"(?<=\d)(?=(?:Jump|[Tt]ách)\s+chân)", "\n", s)  # "TB-E5Jump chân 9-10" dính liền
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
    return {"tt": next((i for i, t in enumerate(ten) if t in ("TT", "STT")), -1), "tinHieu": tim("TÍN HIỆU"), "trangThai": tim("TRẠNG"), "chuThich": tim("CHÚ THÍCH"),
            "viTri": next((i for i, t in enumerate(ten) if "VỊ TRÍ" in t and "KHÁC" not in t), -1),
            "ma": next((i for i, t in enumerate(ten) if t == "MÃ" or t.startswith("MÃ ") or "VỊ TRÍ KHÁC" in t), -1)}  # cột mã có file ghi "Vị trí khác"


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


def _tieu_de(s: str) -> str:
    """Chữ in hoa toàn bộ thành chữ thường, viết hoa chữ đầu (giữ nguyên từ viết tắt một chữ như MODBUS)"""
    if " " not in s.strip():
        return s.strip()
    s = s.strip().lower()
    return s[:1].upper() + s[1:]


def doc_pdf(data: bytes) -> list[dict]:
    """Đọc bảng tín hiệu (cột TT, Tín hiệu đáp ứng, Trạng thái, Chú thích, Vị trí làm, Mã nếu có) từ PDF có chữ"""
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as e:  # noqa: BLE001
        raise LoiDoc("Không mở được file PDF này.") from e
    if not any(p.get_text().strip() for p in doc):
        raise LoiDoc("File là bản scan (không có chữ), chưa đọc được. Hãy dùng bản PDF xuất từ Word hoặc Excel.")
    cot: dict[str, int] | None = None
    phan = ""
    cho: list[str] = []  # tên còn lại của ô gộp nhiều dòng
    dong_tho: list[str] = []  # các dòng chữ trong ô tên của hàng vừa đọc
    tam: dict[str, tuple[float, float]] = {}  # tâm ngang và nửa bề rộng của từng cột ở hàng tiêu đề
    dong: list[dict] = []
    for p in doc:
        for t in p.find_tables().tables:
            cot_bang = None
            for row, r in zip(t.rows, t.extract()):
                if r and any("TÍN HIỆU" in _gon(x).upper() for x in r) and any(k in _gon(x).upper() for x in r for k in ("TRẠNG", "CHÚ THÍCH")):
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
                if not cot or cot["tinHieu"] < 0:
                    continue
                tt = (r[cot["tt"]] or "").strip() if 0 <= cot["tt"] < len(r) else ""
                if tt and not tt.isdigit():
                    continue
                lay = lambda k: r[cot[k]] if 0 <= cot[k] < len(r) else ""  # noqa: E731
                tho = lay("tinHieu")
                ten = _gon(tho)
                tthai = _gon(lay("trangThai"))
                if tho is None and cho:  # ô tên gộp nhiều dòng (mỗi dòng một tín hiệu): lấy lần lượt
                    ten = cho.pop(0)
                elif tho is not None:
                    cho = []
                    if cot["trangThai"] == cot["tinHieu"] + 1 and cot["chuThich"] > cot["trangThai"]:
                        day = _ten_day_du(p, row, cot["tinHieu"], cot["chuThich"])
                        if tthai and day.endswith(" " + tthai):
                            day = day[: -len(tthai) - 1]  # bỏ chữ của cột Trạng thái nằm cùng hàng
                        if day and len(day) <= len(ten) * 2 + 40:  # chữ bị che chỉ là phần nối tiếp ngắn của tên
                            ten = day
                    dong_tho = [x.strip() for x in tho.split("\n") if x.strip()]
                elif dong and len(dong_tho) > 1:  # dòng đầu tiên sau ô gộp: chia các dòng chữ của ô cho từng tín hiệu
                    dong[-1]["tinHieu"] = _gon(dong_tho[0])
                    cho = [_gon(x) for x in dong_tho[1:]]
                    dong_tho = []
                    ten = cho.pop(0)
                ct = _gon(lay("chuThich"))
                if not ten:
                    continue  # dòng trống (ô gộp với dòng trên trong tài liệu gốc)
                if not tt and not _gon(lay("viTri")) and not _gon(lay("ma")) and ten == ten.upper() and ct == ct.upper():
                    phan = _tieu_de(ct or ten)  # dòng tiêu đề phần, ví dụ "GOVERNOR OIL SYSTEM ALARM / HỆ THỐNG DẦU ĐIỀU TỐC BÁO LỖI"
                    continue
                dong.append({"tt": int(tt) if tt else None, "nhom": phan, "tinHieu": ten, "trangThai": "Not" if "not" in tthai.lower().split() else tthai,
                             "chuThich": _gon(lay("chuThich")), "viTri": _vi_tri(lay("viTri")), "ma": _gon(lay("ma"))})
    if not dong:
        raise LoiDoc("Không tìm thấy bảng tín hiệu trong file. Bảng cần có hàng tiêu đề với cột \"Tín hiệu đáp ứng\" và \"Trạng thái\".")
    return dong
