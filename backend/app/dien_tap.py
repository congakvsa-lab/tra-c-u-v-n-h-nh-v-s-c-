"""GĐ12. Diễn tập 7 bước: Hiện tượng → Kiểm tra → Nguyên nhân → Hành động.
Chấm điểm (R16), bốc trường hợp (R18), lịch ôn (R19), phần thêm của kịch bản (mục kiểm tra, hành động ban đầu, đáp án báo cáo)."""
import json
import random
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import CaiDat, KichBanMoPhong, LichOn, LuotDienTap

CAP = ("hoc", "luyen", "sat-hach")
TEN_CAP = {"hoc": "Học", "luyen": "Luyện", "sat-hach": "Sát hạch"}
CAI_DAT_MAC_DINH = {"banDau": 0, "nguyenNhan": 30, "hanhDong": 70, "dat": 80, "truKhongThuoc": 5, "truSaiTB": 10}
KHOA_CAI_DAT = "cham_diem_4"  # 28/12/2026: bỏ xử lý ban đầu; Nguyên nhân 30, Hành động 70
KHOA_CAI_DAT_CU = "cham_diem_3"  # mức đạt và mức trừ đã chỉnh ở bản cũ thì giữ
HINH_THUC_BAO_CAO = ["Báo cáo nhanh sự cố cho A0", "Báo cáo nhanh sự cố cho A2", "Báo cáo sự cố", "Nhắn tin báo cáo LĐ EVNGENCO1"]
THU_TUC = ["Ghi sổ nhật ký vận hành", "Lập phiếu khiếm khuyết / đề nghị sửa chữa", "Treo biển, khóa cách ly thiết bị",
           "Đăng ký với điều độ khi đưa thiết bị trở lại"]
GIAN_ON = [1, 3, 7]  # hẹn ôn sau 1 – 3 – 7 ngày; đạt 3 lần liên tiếp thì gỡ
PHUT_MAC_DINH = 3


# ---------- Cài đặt chấm điểm ----------

def doc_cai_dat(db: Session) -> dict:
    cd = db.get(CaiDat, KHOA_CAI_DAT)
    gt = dict(CAI_DAT_MAC_DINH)
    cu = db.get(CaiDat, KHOA_CAI_DAT_CU) if not cd else None
    if cu:
        gt.update({k: v for k, v in json.loads(cu.gia_tri).items() if k in ("dat", "truKhongThuoc", "truSaiTB")})
    if cd:
        gt.update({k: v for k, v in json.loads(cd.gia_tri).items() if k in gt})
    return gt


def ghi_cai_dat(db: Session, gt: dict) -> dict:
    from app.logic import set_cd
    set_cd(db, KHOA_CAI_DAT, json.dumps(gt))
    return gt


# ---------- Phần thêm của kịch bản (dùng trong mo_phong.chuan_hoa) ----------

def _chu(x) -> str:
    return x.strip() if isinstance(x, str) else ""


def chuan_hoa_them(kb: dict, sach: dict, loi: list[str], thiet_bi: set[str]) -> None:
    """Giữ và kiểm tra các phần thêm của GĐ12: mục kiểm tra, dấu hành động ban đầu, đáp án báo cáo, bài học, thao tác nguy hiểm"""
    ma_th = {t["id"] for t in sach["truongHop"]}
    goc_hd = {h.get("id"): h for h in (kb.get("hanhDong") or []) if isinstance(h, dict)}
    for h in sach["hanhDong"]:
        if goc_hd.get(h["id"], {}).get("banDau"):
            h["banDau"] = True

    muc = []
    for i, m in enumerate(kb.get("mucKiemTra") or [], 1):
        m = m if isinstance(m, dict) else {}
        gi = _chu(m.get("gi"))
        if not gi:
            loi.append(f"Mục kiểm tra dòng {i}: thiếu nội dung kiểm tra gì")
        phut = m.get("phut", PHUT_MAC_DINH)
        if isinstance(phut, str):
            try:
                phut = float(phut.replace(",", "."))
            except ValueError:
                phut = None
        if isinstance(phut, bool) or not isinstance(phut, (int, float)) or phut < 0:
            loi.append(f"Mục kiểm tra dòng {i}: thời gian phải là số phút từ 0 trở lên")
            phut = PHUT_MAC_DINH
        kq = m.get("ketQua") if isinstance(m.get("ketQua"), dict) else {}
        kq = {k: _chu(v) for k, v in kq.items() if _chu(v)}
        can = [c for c in (m.get("can") or []) if isinstance(c, str)]
        for t in [*kq, *can]:
            if t not in ma_th:
                loi.append(f"Mục kiểm tra «{gi}»: ghi cho trường hợp không có trong kịch bản")
                break
        muc.append({"id": _chu(m.get("id")) or f"kt{i}", "gi": gi, "thongSo": _chu(m.get("thongSo")), "viTri": _chu(m.get("viTri")),
                    "phut": phut, "ketQua": kq, "can": [c for c in can if c in ma_th]})
    if len({m["id"] for m in muc}) < len(muc):
        loi.append("Mục kiểm tra: có hai dòng trùng mã")
    if muc:
        sach["mucKiemTra"] = muc

    def dap_an(x) -> dict | None:
        if not isinstance(x, dict):
            return None
        out = {"hinhThuc": [h for h in (x.get("hinhThuc") or []) if h in HINH_THUC_BAO_CAO],
               "tinhTrang": _chu(x.get("tinhTrang")), "khaNang": _chu(x.get("khaNang")),
               "thuTuc": [t for t in (x.get("thuTuc") or []) if t in THU_TUC]}
        return out if any(out.values()) else None

    da = dap_an(kb.get("dapAnBaoCao"))
    if da:
        sach["dapAnBaoCao"] = da
    goc_th = {t.get("id"): t for t in (kb.get("truongHop") or []) if isinstance(t, dict)}
    for t in sach["truongHop"]:
        g = goc_th.get(t["id"], {})
        if _chu(g.get("baiHoc")):
            t["baiHoc"] = _chu(g.get("baiHoc"))
        rieng = dap_an(g.get("dapAnBaoCao"))
        if rieng:
            t["dapAnBaoCao"] = rieng
        nh = []
        for x in g.get("nguyHiem") or []:
            if not isinstance(x, dict) or x.get("tt") not in ("dong", "mo"):
                loi.append(f"Trường hợp «{t['ten']}»: thao tác nguy hiểm sai mẫu")
                continue
            if x.get("tb") not in thiet_bi:
                loi.append(f"Trường hợp «{t['ten']}»: thao tác nguy hiểm, thiết bị «{x.get('tb')}» không có trên sơ đồ")
            nh.append({"tb": x.get("tb"), "tt": x["tt"]})
        if nh:
            t["nguyHiem"] = nh


def _kq_chuan(x: str | None) -> str:
    """Kết quả để so: ô trống là "Bình thường" (như khi diễn tập), bỏ dấu chấm cuối, không phân biệt hoa thường"""
    x = " ".join((x or "").split()).rstrip(". ").lower()
    return x or "bình thường"


def phan_biet(kb: dict) -> list[str]:
    """R17: cảnh báo hai trường hợp cùng nhóm tín hiệu (tín hiệu giống nhau) mà mọi mục kiểm tra cho cùng kết quả,
    và trường hợp chưa có mục cần kiểm tra. Khác nhóm thì đã phân biệt được bằng tín hiệu."""
    ths = [t for t in (kb.get("truongHop") or []) if isinstance(t, dict)]
    muc = [m for m in (kb.get("mucKiemTra") or []) if isinstance(m, dict)]
    so = {t.get("id"): i for i, t in enumerate(ths, 1)}
    out = []
    for i, a in enumerate(ths):
        for b in ths[i + 1:]:
            if not a.get("nhomTH") or a.get("nhomTH") != b.get("nhomTH"):
                continue
            kq = lambda m, t: _kq_chuan((m.get("ketQua") or {}).get(t.get("id")))
            if not any(kq(m, a) != kq(m, b) for m in muc):
                out.append(f"Trường hợp {so[a.get('id')]} và {so[b.get('id')]} không phân biệt được bằng mục kiểm tra nào")
    for t in ths:
        if not any(t.get("id") in (m.get("can") or []) for m in muc):
            out.append(f"Trường hợp {so[t.get('id')]} chưa có mục cần kiểm tra")
    return out


# ---------- Chấm điểm (R16) ----------

def khoa_buoc(b: dict) -> str:
    return f"tb:{b['tt']}:{b['tb']}" if "tb" in b else f"hd:{b['hd']}"


def ten_khoa(kb: dict, k: str) -> str:
    if k.startswith("tb:"):
        _, tt, tb = k.split(":", 2)
        return f"{'Đóng' if tt == 'dong' else 'Mở'} {tb}"
    hd = k[3:]
    return next((h["ten"] for h in kb["hanhDong"] if h["id"] == hd), hd)


def phan_biet_duoc(kb: dict, a: str, b: str) -> bool:
    """Hai trường hợp có ít nhất một mục kiểm tra cho kết quả khác nhau"""
    return any(m["ketQua"].get(a, "") != m["ketQua"].get(b, "") for m in kb.get("mucKiemTra", []))


def nn_dung(kb: dict, th: dict, chon: str | None) -> bool:
    if not chon:
        return False
    if chon == th["id"]:
        return True
    t2 = next((t for t in kb["truongHop"] if t["id"] == chon), None)
    return bool(t2) and t2["nhomTH"] == th["nhomTH"] and not phan_biet_duoc(kb, chon, th["id"])


def _lcs_khop(a: list[str], b: list[str]) -> set[int]:
    """Các vị trí của b nằm trong dãy chung dài nhất của a và b"""
    d = [[0] * (len(b) + 1) for _ in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1):
            d[i][j] = d[i - 1][j - 1] + 1 if a[i - 1] == b[j - 1] else max(d[i - 1][j], d[i][j - 1])
    i, j, khop = len(a), len(b), set()
    while i and j:
        if a[i - 1] == b[j - 1]:
            khop.add(j - 1)
            i, j = i - 1, j - 1
        elif d[i - 1][j] >= d[i][j - 1]:
            i -= 1
        else:
            j -= 1
    return khop


def day_da_lam(log: list[dict]) -> list[str]:
    """Dãy hành động và thao tác sơ đồ theo thứ tự làm. Hành động bỏ chọn (loai "bo") thì rút khỏi dãy"""
    out: list[str] = []
    for x in log:
        if x.get("loai") == "hd":
            k = f"hd:{x['hd']}"
            if k not in out:
                out.append(k)
        elif x.get("loai") == "bo":
            k = f"hd:{x['hd']}"
            if k in out:
                out.remove(k)
        elif x.get("loai") == "tt" and not x.get("chan"):
            # thao tác bị liên động chặn (thiết bị không đổi trạng thái) không tính là đã làm
            out.append(f"tb:{x['tt']}:{x['tb']}")
    return out


def phut_kiem_tra(kb: dict, log: list[dict]) -> float:
    muc = {m["id"]: m for m in kb.get("mucKiemTra", [])}
    da = {x["muc"] for x in log if x.get("loai") == "kt" and x.get("muc") in muc}
    return sum(muc[m]["phut"] for m in da)


def cham_diem(kb: dict, th: dict, log: list[dict], giay_thuc: float, cd: dict) -> dict:
    def r(x: float) -> float:
        return round(x * 10) / 10

    muc = kb.get("mucKiemTra", [])
    co_kt = bool(muc)
    da_kt = []
    for x in log:
        if x.get("loai") == "kt" and x.get("muc") not in da_kt and any(m["id"] == x.get("muc") for m in muc):
            da_kt.append(x["muc"])
    can_kt = [m["id"] for m in muc if th["id"] in m["can"]]

    nn = [x.get("th") for x in log if x.get("loai") == "nn"]
    chon = nn[-1] if nn else None
    dung = nn_dung(kb, th, chon)
    nguyen_nhan = cd["nguyenNhan"] if dung else 0

    # Từ 27/12/2026 bỏ bước xử lý ban đầu: hành động ban đầu không còn trên màn hình nên không tính, không trừ
    hd_bd = {h["id"] for h in kb.get("hanhDong", []) if h.get("banDau")}
    la_bd = lambda k: k.startswith("hd:") and k[3:] in hd_bd  # noqa: E731
    chuan = [k for k in (khoa_buoc(b) for b in th["buoc"]) if not la_bd(k)]
    lam = [k for k in day_da_lam(log) if not la_bd(k)]
    khong_thuoc = [k for k in lam if k not in chuan]
    hd_sai = [k for k in dict.fromkeys(khong_thuoc) if k.startswith("hd:")]
    tt_sai = [k for k in khong_thuoc if k.startswith("tb:")]

    def phan(toi_da: float, c: list[str], l: list[str], sai_hd: list[str], sai_tt: list[str]) -> tuple[float, set[str]]:
        kh = _lcs_khop(c, l)
        diem = toi_da * (len(kh) / len(c) if c else 1) - cd["truKhongThuoc"] * len(sai_hd) - cd["truSaiTB"] * len(sai_tt)
        return max(0.0, diem), {l[j] for j in kh}

    co_bd = False
    ban_dau, khop_bd = 0.0, set[str]()
    hanh_dong, khop_hd = phan(cd["hanhDong"], [k for k in chuan if not la_bd(k)], [k for k in lam if not la_bd(k)],
                              [k for k in hd_sai if not la_bd(k)], tt_sai)

    tong_giay = giay_thuc + phut_kiem_tra(kb, log) * 60

    nguy = {f"tb:{x['tt']}:{x['tb']}" for x in th.get("nguyHiem", [])}
    nghiem_trong = []
    for x in log:
        if x.get("loai") != "tt":
            continue
        ten = f"{'Đóng' if x['tt'] == 'dong' else 'Mở'} {x['tb']}"
        if x.get("viPham"):
            nghiem_trong.append(f"Sai liên động khi {ten.lower()}{' (bị chặn)' if x.get('chan') else ''}: {x['viPham']}")
        if not x.get("chan") and f"tb:{x['tt']}:{x['tb']}" in nguy:
            nghiem_trong.append(f"Thao tác nguy hiểm: {ten}")

    tong_toi_da = (cd["banDau"] if co_bd else 0) + cd["nguyenNhan"] + cd["hanhDong"]
    cong = (ban_dau if co_bd else 0) + nguyen_nhan + hanh_dong
    tong = round(cong * 100 / tong_toi_da) if tong_toi_da else 0

    # bảng đối chiếu: bước chuẩn (đúng / sai thứ tự / thiếu) rồi các bước không thuộc nguyên nhân này
    nguon = {khoa_buoc(b): b.get("nguon", "") for b in th["buoc"]}
    lam_tap = set(lam)
    khop_k = khop_bd | khop_hd
    doi_chieu = [{"khoa": k, "ten": ten_khoa(kb, k), "nguon": nguon.get(k, ""),
                  "danhGia": "dung" if k in khop_k else "sai-thu-tu" if k in lam_tap else "thieu"} for k in chuan]
    doi_chieu += [{"khoa": k, "ten": ten_khoa(kb, k), "nguon": "", "danhGia": "khong-thuoc"} for k in dict.fromkeys(khong_thuoc)]
    th_chon = next((t for t in kb["truongHop"] if t["id"] == chon), None)
    return {
        "coBanDau": co_bd, "banDau": r(ban_dau) if co_bd else None, "coKiemTra": co_kt, "kiemTra": None,
        "nguyenNhan": r(nguyen_nhan), "hanhDong": r(hanh_dong), "thoiGian": None, "tong": tong, "dat": tong >= cd["dat"] and not nghiem_trong, "datTu": cd["dat"],
        "nghiemTrong": nghiem_trong, "nguyenNhanDung": dung, "nguyenNhanChon": th_chon["ten"] if th_chon else None,
        "nguyenNhanChonId": chon, "truongHop": th["ten"], "truongHopId": th["id"],
        "daKiemTra": da_kt, "canKiemTra": can_kt, "doiChieu": doi_chieu, "tongGiay": tong_giay, "chuanPhut": kb["thoiGianChuan"],
        "toiDa": {k: cd[k] for k in ("banDau", "nguyenNhan", "hanhDong")},
    }


def buoc_sai(kq: dict) -> list[str]:
    """Các lỗi của một lượt, viết thành câu (cho trang Tổng hợp và file Excel)"""
    ten = {"thieu": "Thiếu", "sai-thu-tu": "Sai thứ tự", "khong-thuoc": "Không thuộc nguyên nhân"}
    sai = [f"{ten[x['danhGia']]}: {x['ten']}" for x in kq["doiChieu"] if x["danhGia"] in ten]
    if not kq["nguyenNhanDung"]:
        sai.append(f"Sai nguyên nhân: chọn {kq['nguyenNhanChon']}" if kq["nguyenNhanChon"] else "Chưa chọn nguyên nhân")
    return sai + kq["nghiemTrong"]


# ---------- Bốc trường hợp (R18), lịch ôn (R19), thông tin người tập ----------

def _luot_luyen(db: Session, nv_id: int, ma: str) -> list[LuotDienTap]:
    return list(db.scalars(select(LuotDienTap).where(LuotDienTap.nhan_vien_id == nv_id, LuotDienTap.kich_ban_ma == ma,
                                                     LuotDienTap.cap == "luyen", LuotDienTap.cach_cham == "moi")))


def boc_truong_hop(db: Session, nv_id: int, kb: dict, cap: str) -> str:
    ds = [t["id"] for t in kb["truongHop"]]
    if cap == "luyen":
        luot = _luot_luyen(db, nv_id, kb["id"])
        da_lam = {x.truong_hop_id for x in luot}
        da_dat = {x.truong_hop_id for x in luot if x.dat}
        chua_lam = [t for t in ds if t not in da_lam]
        chua_dat = [t for t in ds if t not in da_dat]
        ds = chua_lam or chua_dat or ds
    return random.choice(ds)


def cap_nhat_lich_on(db: Session, nv_id: int, ma: str, dat: bool, hom_nay: date | None = None) -> None:
    hom_nay = hom_nay or date.today()
    x = db.scalar(select(LichOn).where(LichOn.nhan_vien_id == nv_id, LichOn.kich_ban_ma == ma))
    if not dat:
        if not x:
            x = LichOn(nhan_vien_id=nv_id, kich_ban_ma=ma)
            db.add(x)
        x.han, x.lan_dat = hom_nay + timedelta(days=GIAN_ON[0]), 0
    elif x:
        x.lan_dat += 1
        if x.lan_dat >= len(GIAN_ON):
            db.delete(x)
        else:
            x.han = hom_nay + timedelta(days=GIAN_ON[x.lan_dat])


def thong_tin_nguoi(db: Session, nv_id: int, hom_nay: date | None = None) -> dict:
    """Cần ôn lại, tiến độ theo trường hợp (cấp Luyện) và lần làm trước của một người, chỉ với kịch bản đang dùng"""
    hom_nay = hom_nay or date.today()
    dung = {k.ma: k for k in db.scalars(select(KichBanMoPhong).where(KichBanMoPhong.an.is_(False)))}
    lich = [x for x in db.scalars(select(LichOn).where(LichOn.nhan_vien_id == nv_id).order_by(LichOn.han)) if x.kich_ban_ma in dung]
    luot = db.scalars(select(LuotDienTap).where(LuotDienTap.nhan_vien_id == nv_id)
                      .order_by(LuotDienTap.luc.desc(), LuotDienTap.id.desc())).all()
    tien_do: dict[str, list[str]] = {}
    lan_truoc: dict[str, dict] = {}
    for x in luot:
        if x.kich_ban_ma not in dung:
            continue
        if x.kich_ban_ma not in lan_truoc:
            lan_truoc[x.kich_ban_ma] = {"tong": x.tong, "dat": x.dat, "luc": x.luc.isoformat(timespec="seconds"),
                                        "ghiChu": x.ghi_chu, "cap": x.cap}
        if x.cap == "luyen" and x.dat and x.cach_cham == "moi":
            ds = tien_do.setdefault(x.kich_ban_ma, [])
            if x.truong_hop_id not in ds:
                ds.append(x.truong_hop_id)
    # sát hạch thực hành: tính mọi lượt, kể cả kịch bản đã ẩn (luot đã xếp mới nhất trước)
    sh = [x for x in luot if x.cap == "sat-hach"]
    return {
        "lichOn": [{"kichBan": x.kich_ban_ma, "han": x.han.isoformat(), "denHan": x.han <= hom_nay, "lanDat": x.lan_dat} for x in lich],
        "tienDo": tien_do, "lanTruoc": lan_truoc,
        "satHach": {
            "soLan": len(sh),
            "caoNhat": max((x.tong for x in sh), default=None),
            "ganNhat": {"luc": sh[0].luc.isoformat(timespec="seconds"), "tong": sh[0].tong, "dat": sh[0].dat} if sh else None,
        },
    }


def json_luot(r: LuotDienTap) -> dict:
    return {
        "id": r.id, "nhanVienId": r.nhan_vien_id, "hoTen": r.ho_ten, "cap": r.cap, "luc": r.luc.isoformat(timespec="seconds"),
        "kichBan": r.kich_ban_ma, "kichBanTen": r.kich_ban_ten, "nhom": r.nhom, "truongHop": r.truong_hop,
        "nguyenNhanChon": r.nn_chon, "nguyenNhanDung": r.nn_dung, "banDau": r.ban_dau, "kiemTra": r.kiem_tra, "nguyenNhan": r.nguyen_nhan,
        "hanhDong": r.hanh_dong, "thoiGian": r.thoi_gian, "tong": r.tong, "dat": r.dat, "loiNghiemTrong": r.loi_nghiem_trong,
        "tongGiay": r.tong_giay, "buocSai": r.buoc_sai, "ghiChu": r.ghi_chu, "cachCham": r.cach_cham,
        "soPhanDoan": sum(1 for x in (r.nhat_ky or []) if isinstance(x, dict) and x.get("loai") == "nn"),
        "trinhTu": r.trinh_tu, "thaoTac": r.thao_tac, "phanHoi": r.phan_hoi,
    }


# ---------- Phần thêm cho kịch bản mẫu 50BF MC 271 (đề xuất, mục "Cần xác nhận" của SPEC.md) ----------

MA_50BF = "50bf-mc271"
HD_THANH_KIEM_TRA = ("kt-bao-ve", "kt-rec670", "cu-dhv")
HD_BAN_DAU_50BF = ("xac-nhan", "theo-doi-dung", "bao-cao-dau")
MUC_KT_50BF = [
    {"id": "bao-ve", "gi": "Loại bảo vệ gửi lệnh cắt MC 271", "thongSo": "Đèn, bản ghi sự kiện RED670, REL670, REG670",
     "viTri": "Tủ bảo vệ ngăn 271 – phòng điều khiển trung tâm", "phut": 2,
     "ketQua": {"th1": "RED670 tác động Trip, gửi lệnh cắt MC 271.", "th2": "RED670 tác động Trip, gửi lệnh cắt MC 271.",
                "th3-1": "RED670 tác động Trip, gửi lệnh cắt MC 271."}, "can": ["th1", "th2", "th3-1"]},
    {"id": "rec670", "gi": "Rơ-le REC670 ngăn 271", "thongSo": "Tín hiệu Trip, Retrip, BFP TRBU, TCS TC1/TC2, SF6, nguồn DC",
     "viTri": "Tủ REC670 – phòng điều khiển trung tâm", "phut": 2,
     "ketQua": {"th1": "Trip, Retrip, BFP TRBU, TCS TC1 OP, TCS TC2 OP. Nguồn DC bình thường.",
                "th2": "Trip, Retrip, BFP TRBU. Nguồn DC bình thường.",
                "th3-1": "SF6 cấp 1, SF6 cấp 2 (khóa mạch đóng/cắt MC 271), Trip, Retrip, BFP TRBU."}, "can": ["th1", "th2", "th3-1"]},
    {"id": "trip-coil", "gi": "Mạch cuộn cắt Trip 1, Trip 2 MC 271", "thongSo": "Điện trở cuộn cắt, tín hiệu TCS TC1/TC2",
     "viTri": "Tủ máy cắt 271 tại trạm 220kV", "phut": 5,
     "ketQua": {"th1": "Cả hai cuộn Trip đứt mạch.", "th2": "Bình thường.", "th3-1": "Bình thường."}, "can": ["th1"]},
    {"id": "co-cau", "gi": "Cơ cấu truyền động và tiếp điểm phụ MC 271", "thongSo": "Chỉ thị vị trí, tiếp điểm phụ",
     "viTri": "Tủ máy cắt 271 tại trạm 220kV", "phut": 5,
     "ketQua": {"th1": "Bình thường.", "th2": "Cơ cấu kẹt, tiếp điểm phụ không chuyển.", "th3-1": "Bình thường."}, "can": ["th2"]},
    {"id": "sf6", "gi": "Áp suất khí SF6 MC 271", "thongSo": "Đồng hồ áp lực SF6 (MPa)", "viTri": "Tủ máy cắt 271 tại trạm 220kV", "phut": 5,
     "ketQua": {"th1": "Bình thường, kim ở vùng xanh. MC 271 ở vị trí đóng.", "th2": "Bình thường, kim ở vùng xanh. MC 271 ở vị trí đóng.",
                "th3-1": "Giảm mạnh, khí SF6 xì qua khớp nối và gioăng làm kín."}, "can": ["th3-1"]},
    {"id": "dc", "gi": "Nguồn DC điều khiển MC 271", "thongSo": "Điện áp DC (V), aptomat", "viTri": "Tủ phân phối DC 220V", "phut": 3,
     "ketQua": {"th1": "Bình thường, 220 V.", "th2": "Bình thường, 220 V.", "th3-1": "Bình thường, 220 V."}, "can": []},
]
DAP_AN_50BF = {"hinhThuc": list(HINH_THUC_BAO_CAO), "tinhTrang": "Đang cách ly", "khaNang": "Không khả dụng", "thuTuc": list(THU_TUC)}


def bo_sung_50bf(kb: dict) -> dict:
    """Thêm mục kiểm tra, dấu hành động ban đầu, đáp án báo cáo cho kịch bản 50BF; chuyển 3 hành động kiểm tra thành mục kiểm tra.
    Không làm gì nếu kịch bản đã có mục kiểm tra (người soạn đã sửa)."""
    if kb.get("mucKiemTra"):
        return kb
    kb = json.loads(json.dumps(kb))
    kb["hanhDong"] = [{**h, **({"banDau": True} if h["id"] in HD_BAN_DAU_50BF else {})}
                      for h in kb["hanhDong"] if h["id"] not in HD_THANH_KIEM_TRA]
    for t in kb["truongHop"]:
        t["buoc"] = [b for b in t["buoc"] if b.get("hd") not in HD_THANH_KIEM_TRA]
        if t.get("ketQua"):
            t["ketQua"] = {k: v for k, v in t["ketQua"].items() if k not in HD_THANH_KIEM_TRA}
            if not t["ketQua"]:
                del t["ketQua"]
    ma_th = {t["id"] for t in kb["truongHop"]}
    kb["mucKiemTra"] = [{**m, "ketQua": {k: v for k, v in m["ketQua"].items() if k in ma_th}, "can": [c for c in m["can"] if c in ma_th]}
                        for m in MUC_KT_50BF]
    kb.setdefault("dapAnBaoCao", DAP_AN_50BF)
    # thời gian chuẩn tính thêm thời gian các mục kiểm tra phải làm (nhiều nhất 9 phút), 10 -> 20 phút
    if kb.get("thoiGianChuan") == 10:
        kb["thoiGianChuan"] = 20
    return kb
