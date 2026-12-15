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


# ---------- Soạn kịch bản, nhập và xuất file (GĐ6) ----------

THIET_BI = set(json.loads(Path(__file__).with_name("thiet_bi_dn4.json").read_text(encoding="utf-8"))["thietBi"])
MAY_PHAT = {"H1", "H2"}
TT_MF = {"chay", "dung", "su-co"}
LOAI_FILE = "kich-ban-mo-phong"


def _chu(x) -> str:
    return x.strip() if isinstance(x, str) else ""


def _so(x) -> float | None:
    if isinstance(x, bool):
        return None
    if isinstance(x, (int, float)):
        return x
    if isinstance(x, str):
        try:
            return float(x.replace(",", "."))
        except ValueError:
            return None
    return None


def chuan_hoa(kb) -> tuple[dict, list[str]]:
    """Kiểm tra một kịch bản theo R13. Trả về (kịch bản đã làm gọn, danh sách lỗi đọc được)."""
    loi: list[str] = []
    if not isinstance(kb, dict):
        return {}, ["Không phải một kịch bản (sai mẫu)"]
    ten = _chu(kb.get("ten"))
    if not ten:
        loi.append("Thiếu tên kịch bản")
    nhom = kb.get("nhom")
    if nhom not in (1, 2, 3):
        loi.append("Chưa chọn nhóm (1, 2 hoặc 3)")
    tg = _so(kb.get("thoiGianChuan"))
    if tg is None or tg <= 0:
        loi.append("Thời gian chuẩn phải là số phút lớn hơn 0")

    def tb_sai(ds, cho: str):
        for t in ds:
            if t not in THIET_BI:
                loi.append(f"{cho}: thiết bị «{t}» không có trên sơ đồ")

    bd = kb.get("banDau") if isinstance(kb.get("banDau"), dict) else {}
    tt = bd.get("tt") if isinstance(bd.get("tt"), dict) else {}
    if not tt:
        loi.append("Thiếu trạng thái ban đầu của thiết bị")
    tb_sai(tt.keys(), "Trạng thái ban đầu")
    if any(v not in ("dong", "mo") for v in tt.values()):
        loi.append("Trạng thái ban đầu: mỗi thiết bị phải là đóng hoặc mở")

    thong_so = []
    for i, x in enumerate(kb.get("thongSo") or [], 1):
        x = x if isinstance(x, dict) else {}
        ma, ts = _chu(x.get("ma")), _chu(x.get("ten"))
        if not ma or not ts:
            loi.append(f"Thông số dòng {i}: cần mã và tên")
        thong_so.append({"ma": ma, "ten": ts, "donVi": _chu(x.get("donVi"))})
    ma_ts = {x["ma"] for x in thong_so}
    if len(ma_ts) < len(thong_so):
        loi.append("Thông số: có mã bị trùng")

    def so_sai(so, cho: str):
        if not isinstance(so, dict):
            loi.append(f"{cho}: thông số sai mẫu")
            return {}
        out = {}
        for k, v in so.items():
            if k not in ma_ts:
                loi.append(f"{cho}: thông số «{k}» chưa khai trong danh sách thông số")
            n = _so(v)
            if n is None:
                loi.append(f"{cho}: giá trị của «{k}» phải là số")
            out[k] = n
        return out

    def mf_sai(mf, cho: str):
        if not isinstance(mf, dict):
            loi.append(f"{cho}: trạng thái máy phát sai mẫu")
            return {}
        for k, v in mf.items():
            if k not in MAY_PHAT or v not in TT_MF:
                loi.append(f"{cho}: trạng thái máy phát «{k}» không hợp lệ")
        return mf

    ban_dau = {"tt": tt, "so": so_sai(bd.get("so") or {}, "Trạng thái ban đầu"),
               "ghiChu": [g for g in (_chu(x) for x in (bd.get("ghiChu") or [])) if g]}
    if bd.get("mayPhat"):
        ban_dau["mayPhat"] = mf_sai(bd["mayPhat"], "Trạng thái ban đầu")

    def dien_bien(ds, cho: str):
        out = []
        for i, m in enumerate(ds or [], 1):
            m = m if isinstance(m, dict) else {}
            noi = f"{cho}, mốc {i}"
            t = _so(m.get("t"))
            if t is None or t < 0:
                loi.append(f"{noi}: số giây phải là số từ 0 trở lên")
            moc = {"t": t}
            co = [{"tu": _chu(c.get("tu")), "co": _chu(c.get("co"))} for c in (m.get("co") or []) if isinstance(c, dict)]
            if any(not c["tu"] or not c["co"] for c in co):
                loi.append(f"{noi}: cờ rơ-le cần tên tủ và tên cờ")
            if co:
                moc["co"] = co
            cb = [x for x in (_chu(c) for c in (m.get("canhBao") or [])) if x]
            if cb:
                moc["canhBao"] = cb
            if m.get("coi"):
                moc["coi"] = True
            doi = m.get("doi") or {}
            if not isinstance(doi, dict) or any(v not in ("dong", "mo") for v in doi.values()):
                loi.append(f"{noi}: thiết bị tự đổi sai mẫu")
                doi = {}
            tb_sai(doi.keys(), noi)
            if doi:
                moc["doi"] = doi
            if m.get("so"):
                moc["so"] = so_sai(m["so"], noi)
            if m.get("mayPhat"):
                moc["mayPhat"] = mf_sai(m["mayPhat"], noi)
            out.append(moc)
        return sorted(out, key=lambda x: x["t"] if x["t"] is not None else 0)

    hanh_dong = []
    for i, h in enumerate(kb.get("hanhDong") or [], 1):
        h = h if isinstance(h, dict) else {}
        hid, ht = _chu(h.get("id")), _chu(h.get("ten"))
        if not hid or not ht:
            loi.append(f"Hành động dòng {i}: thiếu tên")
        x = {"id": hid, "ten": ht}
        if _chu(h.get("ketQua")):
            x["ketQua"] = _chu(h.get("ketQua"))
        if h.get("bay"):
            x["bay"] = True
        hanh_dong.append(x)
    ma_hd = {h["id"] for h in hanh_dong}
    if len(ma_hd) < len(hanh_dong):
        loi.append("Hành động: có hai dòng trùng mã")

    truong_hop = []
    ds_th = kb.get("truongHop") or []
    if not ds_th:
        loi.append("Cần ít nhất một trường hợp nguyên nhân")
    for i, th in enumerate(ds_th, 1):
        th = th if isinstance(th, dict) else {}
        noi = f"Trường hợp {i}" + (f" «{_chu(th.get('ten'))}»" if _chu(th.get("ten")) else "")
        if not _chu(th.get("ten")):
            loi.append(f"{noi}: thiếu tên nguyên nhân")
        if not _chu(th.get("nhomTH")):
            loi.append(f"{noi}: thiếu nhóm tín hiệu")
        buoc = []
        if not th.get("buoc"):
            loi.append(f"{noi}: cần ít nhất một bước đúng")
        for j, b in enumerate(th.get("buoc") or [], 1):
            b = b if isinstance(b, dict) else {}
            nb = _chu(b.get("nguon"))
            if "hd" in b:
                if b["hd"] not in ma_hd:
                    loi.append(f"{noi}, bước {j}: hành động không có trong danh sách hành động")
                elif next(h for h in hanh_dong if h["id"] == b["hd"]).get("bay"):
                    loi.append(f"{noi}, bước {j}: bước bẫy không được là bước đúng")
                x = {"hd": b["hd"]}
            elif "tb" in b:
                if b["tb"] not in THIET_BI:
                    loi.append(f"{noi}, bước {j}: thiết bị «{b['tb']}» không có trên sơ đồ")
                if b.get("tt") not in ("dong", "mo"):
                    loi.append(f"{noi}, bước {j}: thao tác phải là đóng hoặc mở")
                x = {"tb": b["tb"], "tt": b.get("tt")}
            else:
                loi.append(f"{noi}, bước {j}: sai mẫu")
                continue
            if nb:
                x["nguon"] = nb
            buoc.append(x)
        bo_qua = [_chu(t) for t in (th.get("boQuaLD") or []) if _chu(t)]
        tb_sai(bo_qua, f"{noi}, bỏ qua liên động")
        kq = th.get("ketQua") or {}
        if not isinstance(kq, dict):
            kq = {}
        for k in kq:
            if k not in ma_hd:
                loi.append(f"{noi}: kết quả riêng ghi cho hành động không có trong danh sách")
        x = {"id": _chu(th.get("id")) or f"th{i}", "ten": _chu(th.get("ten")), "nhomTH": _chu(th.get("nhomTH")),
             "nguon": _chu(th.get("nguon")), "buoc": buoc, "boQuaLD": bo_qua}
        db_rieng = dien_bien(th.get("dienBien"), f"{noi}, diễn biến riêng")
        if db_rieng:
            x["dienBien"] = db_rieng
        kq = {k: _chu(v) for k, v in kq.items() if _chu(v)}
        if kq:
            x["ketQua"] = kq
        truong_hop.append(x)
    if len({t["id"] for t in truong_hop}) < len(truong_hop):
        loi.append("Trường hợp: có hai trường hợp trùng mã")

    sach = {"ten": ten, "nhom": nhom, "nhaMay": "DN4", "nguon": _chu(kb.get("nguon")), "thoiGianChuan": tg,
            "banDau": ban_dau, "thongSo": thong_so, "dienBien": dien_bien(kb.get("dienBien"), "Diễn biến chung"),
            "hanhDong": hanh_dong, "truongHop": truong_hop}
    return sach, loi


def tao_ma(db: Session, ten: str) -> str:
    """Mã kịch bản từ tên, không dấu, không trùng"""
    from app.logic import bo_dau
    goc = re.sub(r"[^a-z0-9]+", "-", bo_dau(ten).lower()).strip("-")[:50] or "kich-ban"
    ma, k = goc, 2
    while db.scalar(select(KichBanMoPhong.id).where(KichBanMoPhong.ma == ma)):
        ma, k = f"{goc}-{k}", k + 1
    return ma


def ten_trung(db: Session, ten: str, tru_ma: str | None = None) -> KichBanMoPhong | None:
    q = select(KichBanMoPhong).where(KichBanMoPhong.ten == ten)
    if tru_ma:
        q = q.where(KichBanMoPhong.ma != tru_ma)
    return db.scalar(q)


def ghi(k: KichBanMoPhong, sach: dict) -> None:
    from app.logic import now
    k.ten, k.nhom, k.nha_may, k.nguon = sach["ten"], sach["nhom"], sach["nhaMay"], sach["nguon"]
    k.noi_dung = {**sach, "id": k.ma}
    k.cap_nhat = now()


def doc_file(du_lieu) -> list:
    """File xuất có dạng {loai, kichBan: [...]}; cũng nhận một kịch bản lẻ hoặc một danh sách"""
    if isinstance(du_lieu, dict) and isinstance(du_lieu.get("kichBan"), list):
        return du_lieu["kichBan"]
    if isinstance(du_lieu, list):
        return du_lieu
    if isinstance(du_lieu, dict) and "truongHop" in du_lieu:
        return [du_lieu]
    return []
