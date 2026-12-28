"""GĐ28 (F135–F137): đọc file Word mẫu soạn kịch bản (docs/Mau-soan-kich-ban-dien-tap.docx) đã điền,
ra bản nháp kịch bản kèm ghi chú vàng. Đọc thẳng các bảng trong file, không dùng AI, không lưu gì."""
import io
import re
import unicodedata
import zipfile
from functools import lru_cache
from pathlib import Path
from xml.etree import ElementTree as ET

from app import mo_phong
from app.ai_kich_ban import TU_RELE, trang_thai_thuong

FILE_MAU = Path(__file__).resolve().parents[2] / "docs" / "Mau-soan-kich-ban-dien-tap.docx"
TIEU_DE = "MẪU SOẠN KỊCH BẢN DIỄN TẬP SỰ CỐ"
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
XAM = "EDEFF2"
DAU = "D6E2F3"
TT_MAY = {"đang phát": "chay", "phát": "chay", "đang chạy": "chay", "chạy": "chay",
          "không chạy": "dung", "dừng": "dung", "đang dừng": "dung", "dừng sự cố": "su-co", "sự cố": "su-co"}


class LoiWord(Exception):
    """File không đọc được hoặc không đúng mẫu: báo người dùng, không mở biểu mẫu"""


def _gon(x: str) -> str:
    return " ".join(unicodedata.normalize("NFC", x or "").replace("\u00a0", " ").split())


def _khoa(x: str) -> str:
    return _gon(x).lower().rstrip(".:; ")


# ---------- Đọc file ----------

def _o(tc) -> tuple[str, str]:
    """(chữ, màu nền) của một ô; mỗi đoạn trong ô là một dòng"""
    dong = []
    for p in tc.iter(f"{W}p"):
        dong.append("".join(t.text or "" for t in p.iter(f"{W}t")))
    shd = tc.find(f"{W}tcPr/{W}shd")
    nen = (shd.get(f"{W}fill") or "").upper() if shd is not None else ""
    return "\n".join(unicodedata.normalize("NFC", d).replace("\u00a0", " ") for d in dong).strip(), nen


def doc_khoi(data: bytes) -> list[tuple]:
    """Danh sách theo thứ tự: ("p", chữ) hoặc ("bang", [[(chữ, nền), ...], ...])"""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            xml = z.read("word/document.xml")
        goc = ET.fromstring(xml)
    except (zipfile.BadZipFile, KeyError, ET.ParseError):
        raise LoiWord("File Word không đúng mẫu soạn kịch bản")
    than = goc.find(f"{W}body")
    if than is None:
        raise LoiWord("File Word không đúng mẫu soạn kịch bản")
    out = []
    for k in than:
        if k.tag == f"{W}p":
            out.append(("p", _gon("".join(t.text or "" for t in k.iter(f"{W}t")))))
        elif k.tag == f"{W}tbl":
            out.append(("bang", [[_o(tc) for tc in tr.findall(f"{W}tc")] for tr in k.findall(f"{W}tr")]))
    return out


PHAN = re.compile(r"^([1-8])\.\s")


def chia_phan(khoi: list[tuple]) -> dict[int, list[tuple]]:
    """Gom khối theo phần 1–8 (đoạn tiêu đề "1. Thông tin chung"…)"""
    phan: dict[int, list[tuple]] = {}
    hien = 0
    for k in khoi:
        if k[0] == "p":
            m = PHAN.match(k[1])
            if m:
                hien = int(m.group(1))
                phan.setdefault(hien, [])
                continue
        if hien:
            phan[hien].append(k)
    return phan


def _la_dau(dong) -> bool:
    return any(n == DAU for _, n in dong)


def _la_xam(dong) -> bool:
    return any(n == XAM for _, n in dong)


def _chu_dong(dong) -> tuple[str, ...]:
    return tuple(_gon(c) for c, _ in dong)


@lru_cache(maxsize=1)
def _vi_du_goc() -> frozenset:
    """Các dòng ví dụ (nền xám) của file mẫu gốc, để nhận ra dòng ví dụ bị sửa"""
    try:
        khoi = doc_khoi(FILE_MAU.read_bytes())
    except (OSError, LoiWord):
        return frozenset()
    return frozenset(_chu_dong(d) for k in khoi if k[0] == "bang" for d in k[1] if _la_xam(d))


# ---------- Tách chữ trong ô ----------

TB_SAU = re.compile(r"^(?:MC|DCL|DTĐ|máy cắt|dao cách ly|dao tiếp địa)?\s*([A-Za-z0-9][A-Za-z0-9\-]*)\s+(mở|đóng)$", re.I)
TB_TRUOC = re.compile(r"^(mở|đóng)\s+(?:MC|DCL|DTĐ|máy cắt|dao cách ly|dao tiếp địa)?\s*([A-Za-z0-9][A-Za-z0-9\-]*)$", re.I)


def _tt(x: str) -> str:
    return "mo" if x.lower() == "mở" else "dong"


def _ma_tb(x: str) -> str:
    x = x.upper()
    return x if x in mo_phong.THIET_BI else x


def tach_thao_tac(chu: str) -> tuple[list[tuple[str, str]], list[str]]:
    """"273 mở, QFB5 đóng" → [("273","mo"), ("QFB5","dong")], kèm các mục không hiểu"""
    ok, sai = [], []
    for muc in re.split(r"[,;\n]+", chu or ""):
        muc = _gon(muc)
        if not muc or muc.lower().startswith("không"):
            continue
        m = TB_SAU.match(muc)
        if m:
            ok.append((_ma_tb(m.group(1)), _tt(m.group(2))))
            continue
        m = TB_TRUOC.match(muc)
        if m:
            ok.append((_ma_tb(m.group(2)), _tt(m.group(1))))
            continue
        sai.append(muc)
    return ok, sai


def _so(x: str) -> float | None:
    x = _gon(x).replace(",", ".")
    m = re.fullmatch(r"-?\d+(?:\.\d+)?", x)
    if not m:
        return None
    n = float(x)
    return int(n) if n.is_integer() else n


def _ds_dong(chu: str) -> list[str]:
    return [g for g in (_gon(x) for x in (chu or "").split("\n")) if g]


def _so_th(x: str) -> int | None:
    m = re.search(r"TH\s*(\d+)", x or "", re.I)
    if m:
        return int(m.group(1))
    m = re.fullmatch(r"\s*(\d+)\s*", x or "")
    return int(m.group(1)) if m else None


# ---------- Dựng kịch bản ----------

class _Doc:
    def __init__(self, phan: dict[int, list[tuple]]):
        self.phan = phan
        self.khac: list[str] = []
        self.ma_ts: set[str] = set()

    def ghi(self, x: str):
        if x not in self.khac:
            self.khac.append(x)

    def bang(self, so: int) -> list[list]:
        return [k[1] for k in self.phan.get(so, []) if k[0] == "bang"]

    def dong(self, bang: list, ten_phan: str) -> tuple[list[str], list[list[str]]]:
        """(tiêu đề cột, các dòng có chữ) – bỏ dòng tiêu đề, dòng ví dụ, dòng trống"""
        dau = [_gon(c) for c, _ in bang[0]] if bang and _la_dau(bang[0]) else []
        out = []
        for d in bang:
            if _la_dau(d):
                continue
            if _la_xam(d):
                goc = _vi_du_goc()
                if goc and _chu_dong(d) not in goc:
                    self.ghi(f"{ten_phan}: dòng ví dụ (nền xám) đã bị sửa, không lấy. Điền vào dòng trắng.")
                continue
            o = [c for c, _ in d]
            if any(_gon(c) for c in o):
                out.append(o)
        return dau, out

    def moc(self, o: list[str], noi: str) -> dict | None:
        """Một mốc diễn biến từ các cột: giây, cờ, cảnh báo, còi, thiết bị, thông số, máy phát"""
        o = (o + [""] * 7)[:7]
        t = _so(o[0])
        if t is None or t < 0:
            self.ghi(f"{noi}: cột Giây «{_gon(o[0])}» không phải số giây, bỏ dòng này")
            return None
        noi = f"{noi}, giây {t}"
        m: dict = {"t": t}
        co = []
        for d in _ds_dong(o[1]):
            if ":" not in d:
                self.ghi(f"{noi}: cờ «{d}» cần ghi dạng «Tủ: cờ»")
                continue
            tu, c = (_gon(x) for x in d.split(":", 1))
            tu_dung = next((k for k in TU_RELE if k.lower() == tu.lower()), None)
            if not tu_dung:
                self.ghi(f"{noi}: tủ «{tu}» không có trên mặt tủ rơ le")
                tu_dung = tu
            else:
                c = next((x for x in TU_RELE[tu_dung] if x.lower() == c.lower()), c)
                if c not in TU_RELE[tu_dung]:
                    self.ghi(f"{noi}: tủ {tu_dung} không có cờ «{c}»")
            co.append({"tu": tu_dung, "co": c})
        if co:
            m["co"] = co
        cb = _ds_dong(o[2])
        if cb:
            m["canhBao"] = cb
        if _khoa(o[3]) in ("có", "x", "co", "yes", "1"):
            m["coi"] = True
        doi, sai = tach_thao_tac(o[4])
        for s in sai:
            self.ghi(f"{noi}: «{s}» ở cột Thiết bị tự đổi cần ghi dạng «273 mở»")
        d2 = {}
        for tb, tt in doi:
            if tb not in mo_phong.THIET_BI:
                self.ghi(f"{noi}: thiết bị «{tb}» không có trên sơ đồ")
            else:
                d2[tb] = tt
        if d2:
            m["doi"] = d2
        so = {}
        for muc in re.split(r"[,;\n]+", o[5] or ""):
            muc = _gon(muc)
            if not muc:
                continue
            k = re.fullmatch(r"(\S+)\s*=\s*(\S+)", muc)
            if not k or _so(k.group(2)) is None:
                self.ghi(f"{noi}: «{muc}» ở cột Thông số đổi cần ghi dạng «H1.P = 0»")
            elif k.group(1) not in self.ma_ts:
                self.ghi(f"{noi}: thông số «{k.group(1)}» chưa có ở phần 2")
            else:
                so[k.group(1)] = _so(k.group(2))
        if so:
            m["so"] = so
        mf = self.may_phat(o[6], noi)
        if mf:
            m["mayPhat"] = mf
        return m

    def may_phat(self, chu: str, noi: str) -> dict:
        out = {}
        for muc in re.split(r"[,;\n]+", chu or ""):
            muc = _gon(muc)
            if not muc:
                continue
            k = re.fullmatch(r"(H[12])\s*[:\-–]\s*(.+)", muc, re.I)
            tt = TT_MAY.get(_khoa(k.group(2))) if k else None
            if not tt:
                self.ghi(f"{noi}: «{muc}» ở cột Máy phát cần ghi dạng «H1: Dừng sự cố»")
            else:
                out[k.group(1).upper()] = tt
        return out


def doc_mau(data: bytes) -> dict:
    """F135–F137: trả {kichBan, chuY, ghiChuKhac, loi}. Không lưu gì."""
    khoi = doc_khoi(data)
    phan = chia_phan(khoi)
    if not any(k[0] == "p" and _gon(k[1]).upper() == TIEU_DE for k in khoi) or not all(i in phan for i in (1, 4, 6)):
        raise LoiWord("File Word không đúng mẫu soạn kịch bản")
    d = _Doc(phan)

    # Phần 1
    ten, nhom, nguon, tg = "", None, "", None
    for b in d.bang(1)[:1]:
        for dong in b:
            if _la_dau(dong) or len(dong) < 4:
                continue
            muc, gt = _khoa(dong[0][0]), _gon(dong[-1][0])
            if muc.startswith("tên"):
                ten = gt
            elif muc.startswith("nhóm"):
                so = re.search(r"[123]", gt)
                if so:
                    nhom = int(so.group())
                else:
                    nhom = next((k for k, v in mo_phong.NHOM_KB.items() if gt and _khoa(gt) in _khoa(v)), None)
                if gt and nhom is None:
                    d.ghi(f"Phần 1: nhóm «{gt}» không rõ, chọn lại nhóm")
            elif muc.startswith("nguồn"):
                nguon = gt
            elif muc.startswith("thời gian"):
                tg = _so(gt)
                if gt and tg is None:
                    d.ghi(f"Phần 1: thời gian chuẩn «{gt}» không phải số phút")

    # Phần 2
    tt = trang_thai_thuong()
    may_phat = {"H1": "chay", "H2": "chay"}
    bang2 = d.bang(2)
    if bang2:
        _, ds = d.dong(bang2[0], "Phần 2")
        for o in ds:
            mp = _gon(o[0]).upper()[:2]
            if mp not in ("H1", "H2"):
                continue
            if len(o) > 1 and _gon(o[1]):
                x = TT_MAY.get(_khoa(o[1]))
                if x:
                    may_phat[mp] = x
                else:
                    d.ghi(f"Phần 2, {mp}: trạng thái «{_gon(o[1])}» không rõ (Đang phát / Không chạy / Dừng sự cố)")
            if len(o) > 2:
                doi, sai = tach_thao_tac(o[2])
                for s in sai:
                    d.ghi(f"Phần 2, {mp}: «{s}» cần ghi dạng «273 mở»")
                for tb, x in doi:
                    if tb not in mo_phong.THIET_BI:
                        d.ghi(f"Phần 2: thiết bị «{tb}» không có trên sơ đồ")
                    else:
                        tt[tb] = x
    thong_so, so_bd = [], {}
    if len(bang2) > 1:
        _, ds = d.dong(bang2[1], "Phần 2, Thông số hiển thị")
        for o in ds:
            o = (o + [""] * 4)[:4]
            ma = _gon(o[0])
            if not ma:
                d.ghi(f"Phần 2, Thông số hiển thị: dòng «{_gon(o[1])}» thiếu mã, bỏ dòng này")
                continue
            thong_so.append({"ma": ma, "ten": _gon(o[1]) or ma, "donVi": _gon(o[2])})
            gt = _so(o[3])
            if _gon(o[3]) and gt is None:
                d.ghi(f"Phần 2, thông số {ma}: giá trị «{_gon(o[3])}» không phải số")
            so_bd[ma] = gt if gt is not None else 0
    d.ma_ts = {t["ma"] for t in thong_so}

    # Phần 3
    dien_bien = []
    for b in d.bang(3)[:1]:
        _, ds = d.dong(b, "Phần 3")
        for o in ds:
            m = d.moc(o, "Phần 3")
            if m:
                dien_bien.append(m)

    # Phần 4
    truong_hop: list[dict] = []
    for b in d.bang(4)[:1]:
        _, ds = d.dong(b, "Phần 4")
        for o in ds:
            o = (o + [""] * 5)[:5]
            so = _so_th(o[0]) or len(truong_hop) + 1
            if any(t["_so"] == so for t in truong_hop):
                d.ghi(f"Phần 4: TH{so} ghi hai lần, chỉ lấy dòng đầu")
                continue
            bo_qua, sai = [], []
            for x in re.split(r"[,;\n]+", o[4]):
                x = _gon(x).upper()
                if x and x.lower() != "không":
                    (bo_qua if x in mo_phong.THIET_BI else sai).append(x)
            for x in sai:
                d.ghi(f"Phần 4, TH{so}: thiết bị bỏ qua liên động «{x}» không có trên sơ đồ")
            truong_hop.append({"_so": so, "id": f"th{so}", "ten": _gon(o[1]), "nhomTH": _gon(o[2]) or f"N{so}",
                               "nguon": _gon(o[3]), "buoc": [], "boQuaLD": bo_qua})
    so_co = {t["_so"]: t for t in truong_hop}

    def th_cot(tieu_de: str, ten_phan: str) -> int | None:
        so = _so_th(tieu_de)
        if so is not None and so not in so_co:
            d.ghi(f"{ten_phan}: có cột {_gon(tieu_de)} nhưng phần 4 không có TH{so}")
            return None
        return so

    # Phần 5
    muc_kt = []
    for b in d.bang(5)[:1]:
        dau, ds = d.dong(b, "Phần 5")
        cot_kq = {i: th_cot(c, "Phần 5") for i, c in enumerate(dau) if _khoa(c).startswith("kết quả")}
        i_can = next((i for i, c in enumerate(dau) if _khoa(c).startswith("cần kiểm tra")), None)
        for o in ds:
            o = o + [""] * (len(dau) - len(o))
            if not _gon(o[0]):
                d.ghi(f"Phần 5: dòng «{_gon(o[1])}» thiếu nội dung kiểm tra gì, bỏ dòng này")
                continue
            m = {"id": f"kt{len(muc_kt) + 1}", "gi": _gon(o[0]), "thongSo": _gon(o[1]), "viTri": _gon(o[2])}
            phut = _so(o[3])
            if _gon(o[3]) and (phut is None or phut < 0):
                d.ghi(f"Phần 5, «{m['gi']}»: cột Phút «{_gon(o[3])}» không phải số, lấy mặc định")
            elif phut is not None:
                m["phut"] = phut
            m["ketQua"] = {f"th{s}": _gon(o[i]) for i, s in cot_kq.items() if s is not None and _gon(o[i])}
            can = []
            if i_can is not None:
                for x in re.split(r"[,;\n ]+", o[i_can]):
                    s = _so_th(x) if _gon(x) else None
                    if s is None:
                        continue
                    if s not in so_co:
                        d.ghi(f"Phần 5, «{m['gi']}»: cột Cần kiểm tra ở ghi TH{s} nhưng phần 4 không có TH{s}")
                    else:
                        can.append(f"th{s}")
            m["can"] = can
            muc_kt.append(m)

    # Phần 6
    hanh_dong, so_p6 = [], {}  # so_p6[th] = {vị trí: id}
    theo_ten: dict[str, str] = {}
    for b in d.bang(6)[:1]:
        dau, ds = d.dong(b, "Phần 6")
        cot_th = {i: th_cot(c, "Phần 6") for i, c in enumerate(dau) if i >= 2 and _so_th(c) is not None}
        for o in ds:
            o = o + [""] * (len(dau) - len(o))
            t = _gon(o[0])
            if not t:
                d.ghi("Phần 6: có dòng thiếu tên hành động, bỏ dòng này")
                continue
            if _khoa(t) in theo_ten:
                d.ghi(f"Phần 6: hành động «{t}» ghi hai lần, chỉ lấy dòng đầu")
                continue
            h = {"id": f"hd{len(hanh_dong) + 1}", "ten": t}
            if len(o) > 1 and _gon(o[1]):
                h["ketQua"] = _gon(o[1])
            hanh_dong.append(h)
            theo_ten[_khoa(t)] = h["id"]
            for i, s in cot_th.items():
                if s is None or not _gon(o[i]):
                    continue
                vt = _so(o[i])
                if not isinstance(vt, int) or vt < 1:
                    d.ghi(f"Phần 6, «{t}», cột TH{s}: «{_gon(o[i])}» không phải số thứ tự")
                    continue
                so_p6.setdefault(s, {})[vt] = h["id"]

    # Phần 7: mỗi đoạn "THn: …" (không phải "Ví dụ") kèm bảng ngay sau
    bang7: dict[int, list] = {}
    cho = None
    for k in phan.get(7, []):
        if k[0] == "p":
            m = re.match(r"^TH\s*(\d+)\s*:", k[1], re.I)
            cho = int(m.group(1)) if m else (None if k[1] else cho)
        elif cho is not None:
            if cho not in so_co:
                _, ds = d.dong(k[1], f"Phần 7, TH{cho}")
                if ds:
                    d.ghi(f"Phần 7: có bảng TH{cho} nhưng phần 4 không có TH{cho}")
            else:
                bang7[cho] = k[1]
            cho = None

    for th in truong_hop:
        s = th["_so"]
        noi = f"Phần 7, TH{s}"
        ds = d.dong(bang7[s], noi)[1] if s in bang7 else []
        buoc, vi_tri = [], {}
        for j, o in enumerate(ds, 1):
            o = (o + [""] * 4)[:4]
            nd = _gon(o[2])
            sb = _so(o[0])
            sb = sb if isinstance(sb, int) else j
            if not nd:
                d.ghi(f"{noi}, bước {sb}: thiếu nội dung, bỏ bước này")
                continue
            m = TB_TRUOC.match(nd)
            if m:
                tb = _ma_tb(m.group(2))
                if tb not in mo_phong.THIET_BI:
                    d.ghi(f"{noi}, bước {sb}: thiết bị «{tb}» không có trên sơ đồ")
                    continue
                x = {"tb": tb, "tt": _tt(m.group(1))}
            else:
                hid = theo_ten.get(_khoa(nd))
                if not hid:
                    if "thao tác" in _khoa(o[1]):
                        d.ghi(f"{noi}, bước {sb}: «{nd}» cần ghi dạng «Đóng 273» hoặc «Mở 271-1»")
                    else:
                        d.ghi(f"{noi}, bước {sb}: hành động «{nd}» không có ở phần 6")
                    continue
                x = {"hd": hid}
                vi_tri[sb] = hid
            if _gon(o[3]):
                x["nguon"] = _gon(o[3])
            buoc.append(x)
        p6 = so_p6.get(s, {})
        if buoc:
            if p6 and p6 != vi_tri:
                d.ghi(f"Phần 6, cột TH{s}: số thứ tự hành động khác các bước ở phần 7, lấy theo phần 7")
        elif p6:
            buoc = [{"hd": p6[k]} for k in sorted(p6)]
            d.ghi(f"Phần 7 không có các bước của TH{s}: lấy thứ tự hành động theo phần 6, chưa có thao tác thiết bị. Thêm thao tác nếu cần.")
        else:
            d.ghi(f"TH{s}: chưa có bước đúng nào (phần 6, phần 7)")
        th["buoc"] = buoc

    # Phần 8
    bang8 = d.bang(8)
    if bang8:
        _, ds = d.dong(bang8[0], "Phần 8, Kết quả riêng")
        for o in ds:
            o = (o + [""] * 3)[:3]
            s = _so_th(o[0])
            hid = theo_ten.get(_khoa(o[1]))
            if s not in so_co:
                d.ghi(f"Phần 8, Kết quả riêng: «{_gon(o[0])}» không phải trường hợp ở phần 4")
            elif not hid:
                d.ghi(f"Phần 8, Kết quả riêng TH{s}: hành động «{_gon(o[1])}» không có ở phần 6")
            elif _gon(o[2]):
                so_co[s].setdefault("ketQua", {})[hid] = _gon(o[2])
    if len(bang8) > 1:
        _, ds = d.dong(bang8[1], "Phần 8, Diễn biến riêng")
        for o in ds:
            s = _so_th(o[0])
            if s not in so_co:
                d.ghi(f"Phần 8, Diễn biến riêng: «{_gon(o[0])}» không phải trường hợp ở phần 4")
                continue
            m = d.moc(o[1:], f"Phần 8, TH{s}")
            if m:
                so_co[s].setdefault("dienBien", []).append(m)

    for th in truong_hop:
        th.pop("_so")
        if th.get("dienBien"):
            th["dienBien"].sort(key=lambda m: m["t"])
    dung = {b.get("hd") for th in truong_hop for b in th["buoc"]}
    for h in hanh_dong:
        if h["id"] not in dung:
            d.ghi(f"Phần 6: hành động «{h['ten']}» không thuộc bước đúng của trường hợp nào (người tập bấm vào sẽ là Thừa)")

    kb = {"ten": ten, "nhom": nhom, "nhaMay": "DN4", "nguon": nguon, "thoiGianChuan": tg or 15,
          "banDau": {"tt": tt, "so": so_bd, "ghiChu": [], "mayPhat": may_phat},
          "thongSo": thong_so, "dienBien": sorted(dien_bien, key=lambda m: m["t"]),
          "hanhDong": hanh_dong, "truongHop": truong_hop}
    if muc_kt:
        kb["mucKiemTra"] = muc_kt
    if tg is None:
        d.ghi("Phần 1: chưa ghi thời gian chuẩn, tạm lấy 15 phút")
    _, loi = mo_phong.chuan_hoa(kb)
    return {"kichBan": kb, "chuY": {}, "ghiChuKhac": d.khac, "loi": loi}


__all__ = ["LoiWord", "doc_mau", "FILE_MAU"]
