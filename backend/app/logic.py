"""Nghiệp vụ: cài đặt, mã PIN, tìm kiếm, kiểm tra trước khi duyệt, chuyển dữ liệu ra JSON"""
import hashlib
import os
import re
import secrets
import unicodedata
from datetime import datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.kiem_tra import tinh_dau
from app.models import CaiDat, HeThong, LienDong, Phien, SuCo, TaiLieu

HE_THONG_BAN_DAU = [
    ("Tuabin và van chính", "to-may"),
    ("Ổ trục", "to-may"),
    ("Máy phát", "to-may"),
    ("Kích từ", "to-may"),
    ("Điều tốc và dầu điều tốc", "to-may"),
    ("Máy biến áp chính", "to-may"),
    ("Máy cắt đầu cực", "to-may"),
    ("Bảo vệ và điều khiển", "to-may"),
    ("Nước kỹ thuật (làm mát)", "to-may"),
    ("Tự dùng", "chung"),
    ("Khí nén cao áp và hạ áp", "chung"),
    ("Tiêu thấm và tháo cạn", "chung"),
    ("Khẩn cấp toàn nhà máy", "chung"),
]

PIN_SAI_TOI_DA = 5
PIN_KHOA_PHUT = 5
PHIEN_GIO = 12


def now() -> datetime:
    """Giờ hiện tại (test thay hàm này để thử khóa 5 phút)"""
    return datetime.now()


# ---------- Cài đặt ----------

def _bam_pin(pin: str, muoi: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", pin.encode(), muoi.encode(), 100_000).hex()


def ma_hoa_pin(pin: str) -> str:
    muoi = secrets.token_hex(8)
    return f"{muoi}${_bam_pin(pin, muoi)}"


def dung_pin(pin: str, luu: str) -> bool:
    muoi, _, bam = luu.partition("$")
    return secrets.compare_digest(_bam_pin(pin, muoi), bam)


def get_cd(db: Session, khoa: str, mac_dinh: str = "") -> str:
    row = db.get(CaiDat, khoa)
    return row.gia_tri if row else mac_dinh


def set_cd(db: Session, khoa: str, gia_tri: str) -> None:
    row = db.get(CaiDat, khoa)
    if row:
        row.gia_tri = gia_tri
    else:
        db.add(CaiDat(khoa=khoa, gia_tri=gia_tri))


# Đầu bước lặp lại nhãn điều kiện, ví dụ "Nếu do nguyên nhân 1: ..." khi nhãn đã là "Nguyên nhân 1"
_LAP_NN = re.compile(
    r"^\s*(?:Nếu do |Nếu |Trường hợp )?(?:các )?nguyên nhân\s+\d+[\d\s,&\-]*(?:(?:và|hoặc)\s+\d+\s*)*[:.;]\s*", re.I)


def bo_lap_dieu_kien(buoc: dict) -> dict:
    """Bỏ phần đầu lặp nhãn "Nguyên nhân …" (từ dấu ":" về trước) trong nội dung bước có nhãn đó"""
    dk, t = (buoc.get("dieuKien") or "").strip(), buoc.get("text") or ""
    m = _LAP_NN.match(t) if dk.lower().startswith("nguyên nhân") else None
    if not m or not t[m.end():].strip():
        return buoc
    con = t[m.end():].lstrip()
    return {**buoc, "text": con[:1].upper() + con[1:]}


# Cụm từ kỹ thuật hay gõ khi tìm; dài trước ngắn sau để lấy cụm dài nhất
_CUM_TU = sorted({
    "nhiệt độ", "tăng cao", "giảm thấp", "quá nóng", "không bình thường", "không thành công",
    "nước làm mát", "dầu bôi trơn", "nhiên liệu", "mức dầu", "mức nước", "mực nước", "áp lực", "áp suất",
    "dầu thủy lực", "dầu điều khiển", "thùng dầu", "thùng chứa dầu", "bình dầu", "bộ lọc", "dầu hồi",
    "máy phát", "máy biến áp", "máy cắt", "máy cắt đầu cực", "máy nén khí", "cao áp", "hạ áp",
    "kích từ", "điều tốc", "van chính", "tổ máy", "nhà máy", "đường dây", "thanh cái", "tự dùng",
    "ổ đỡ", "ổ hướng", "ổ hướng trên", "ổ hướng dưới", "ổ hướng turbine", "segment", "gió ra", "gió vào",
    "bộ làm mát", "làm mát", "nước kỹ thuật", "tiêu thấm", "tháo cạn", "nước lẫn trong dầu", "đệm kín trục",
    "so lệch", "chạm đất", "quá dòng", "quá áp", "kém áp", "quá điện áp", "kém điện áp", "điện áp",
    "quá tần số", "kém tần số", "tần số", "quá tải", "quá từ thông", "công suất ngược", "mất đồng bộ",
    "thứ tự nghịch", "thứ tự không", "dòng điện", "dòng điện trục", "vượt tốc", "khoảng cách",
    "relay hơi", "role hơi", "van phòng nổ", "cuộn dây", "nguồn điều khiển", "nguồn cung cấp", "mất nguồn",
    "mất điện", "nguồn", "động cơ", "bơm dầu", "bơm", "plc", "chữa cháy", "khí sf6", "sf6",
    "chốt cắt", "cánh hướng", "độ rung", "đảo", "cửa van cung", "cửa van", "đập tràn", "acquy", "ắc quy",
    "bộ sạc", "bộ nạp", "charger", "tủ chỉnh lưu", "chỉnh lưu", "đứt chì", "chạm chập", "ngắn mạch",
    "chiếu sáng", "không lên nước", "không mang tải", "không dừng được", "khởi động", "dừng máy",
    "máy dừng", "diesel", "mạch giám sát", "cuộn trip", "đồng pha", "đo lường", "mất kích từ",
    "cháy rừng", "tai nạn", "mưa lớn", "nước tràn", "xì nước", "sạt lở", "vật lạ",
}, key=len, reverse=True)


def tu_khoa_tu_ten(ten: str) -> list[str]:
    """Các cụm từ kỹ thuật có trong tên sự cố (phần tiếng Việt), vd 'Nhiệt độ nước làm mát tăng cao'
    -> ['nhiệt độ', 'nước làm mát', 'tăng cao']; cụm trong ngoặc kép (tín hiệu tiếng Anh) giữ nguyên"""
    t = " " + re.sub(r"\s+", " ", (ten or "").lower()) + " "
    tim_thay: list[tuple[int, str]] = []
    for c in _CUM_TU:
        for m in re.finditer(r"(?<=[\s(,–\-/])" + re.escape(c) + r"(?=[\s),.;:–\-/])", t):
            if not any(a <= m.start() < a + len(b) for a, b in tim_thay):  # không lấy cụm ngắn nằm trong cụm dài
                tim_thay.append((m.start(), c))
    kq = [c for _, c in sorted(tim_thay)]
    kq += [x.strip() for x in re.findall(r"[“\"]([^”\"]+)[”\"]", ten or "") if x.strip()]
    return list(dict.fromkeys(kq))


def gop_tu_khoa(cu: list[str], ten: str) -> list[str]:
    """Từ khóa đã có giữ nguyên, thêm các cụm lấy từ tên (không trùng, không phân biệt hoa thường)"""
    kq, da = [], set()
    for k in list(cu or []) + tu_khoa_tu_ten(ten):
        if k.strip() and k.strip().lower() not in da:
            da.add(k.strip().lower())
            kq.append(k.strip())
    return kq


def danh_dau_cap_nhat(db: Session) -> None:
    """Ghi thời điểm dữ liệu tra cứu thay đổi"""
    set_cd(db, "du_lieu_cap_nhat", now().isoformat(timespec="seconds"))


def tao_mac_dinh(db: Session) -> None:
    """Danh mục hệ thống ban đầu, mã PIN ban đầu, số ngày nhắc cập nhật"""
    if not db.scalar(select(HeThong.id).limit(1)):
        for k, (ten, thuoc) in enumerate(HE_THONG_BAN_DAU):
            db.add(HeThong(ten=ten, thuoc=thuoc, thu_tu=k + 1))
    if not db.get(CaiDat, "pin"):
        set_cd(db, "pin", ma_hoa_pin(os.getenv("PIN_BAN_DAU") or "1234"))
    if not db.get(CaiDat, "so_ngay_nhac"):
        set_cd(db, "so_ngay_nhac", "7")
    if not db.get(CaiDat, "du_lieu_cap_nhat"):
        danh_dau_cap_nhat(db)
    if not db.get(CaiDat, "lien_dong_nap"):
        nap_lien_dong(db)
    if not db.get(CaiDat, "kich_ban_nap"):
        from app.mo_phong import nap_kich_ban
        nap_kich_ban(db)
    if not db.get(CaiDat, "tin_hieu_nap"):
        from app.tin_hieu import nap_ban_dau
        nap_ban_dau(db)
    db.commit()


# ---------- Liên động thiết bị (GĐ4) ----------

def loai_thiet_bi(tb: str) -> str:
    """Theo cách đánh số: không gạch nối là máy cắt; sau gạch nối 1 chữ số là dao cách ly; 2 chữ số là dao tiếp địa"""
    m = re.search(r"-(\d+)$", tb.strip())
    if not m:
        return "may-cat"
    return "dcl" if len(m.group(1)) == 1 else "dtd"


def nap_lien_dong(db: Session) -> None:
    """Nạp hai bảng liên động ban đầu một lần duy nhất (sau đó sửa trong Biên soạn; xóa hết cũng không nạp lại)"""
    import json
    from pathlib import Path
    du_lieu = json.loads((Path(__file__).with_name("du_lieu_lien_dong.json")).read_text(encoding="utf-8"))
    if not db.scalar(select(LienDong.id).limit(1)):
        for k, d in enumerate(du_lieu["dong"]):
            db.add(LienDong(bang=d["bang"], thiet_bi=d["thietBi"], loai=loai_thiet_bi(d["thietBi"]), thao_tac=d["thaoTac"],
                            dieu_kien=d["dieuKien"], ghi_chu=d.get("ghiChu"), thu_tu=k + 1))
    set_cd(db, "lien_dong_nap", "1")


# ---------- Mã PIN (R7) ----------

class LoiPin(Exception):
    def __init__(self, status: int, message: str):
        self.status, self.message = status, message


def thu_pin(db: Session, pin: str) -> str:
    """Đúng PIN thì trả mã phiên; sai thì đếm, sai 5 lần liền khóa 5 phút"""
    khoa_den = get_cd(db, "pin_khoa_den")
    if khoa_den and now() < datetime.fromisoformat(khoa_den):
        con = datetime.fromisoformat(khoa_den) - now()
        phut = max(1, -(-int(con.total_seconds()) // 60))
        raise LoiPin(423, f"Đã nhập sai {PIN_SAI_TOI_DA} lần liền. Thử lại sau {phut} phút.")
    if dung_pin(pin, get_cd(db, "pin")):
        set_cd(db, "pin_sai", "0")
        set_cd(db, "pin_khoa_den", "")
        token = secrets.token_hex(24)
        db.add(Phien(token=token, het_han=now() + timedelta(hours=PHIEN_GIO)))
        db.commit()
        return token
    sai = int(get_cd(db, "pin_sai", "0") or 0) + 1
    if sai >= PIN_SAI_TOI_DA:
        set_cd(db, "pin_sai", "0")
        set_cd(db, "pin_khoa_den", (now() + timedelta(minutes=PIN_KHOA_PHUT)).isoformat(timespec="seconds"))
        db.commit()
        raise LoiPin(423, f"Đã nhập sai {PIN_SAI_TOI_DA} lần liền. Khóa {PIN_KHOA_PHUT} phút.")
    set_cd(db, "pin_sai", str(sai))
    db.commit()
    raise LoiPin(401, f"Mã PIN không đúng (còn {PIN_SAI_TOI_DA - sai} lần thử).")


def phien_hop_le(db: Session, token: str | None) -> bool:
    if not token:
        return False
    p = db.get(Phien, token)
    return bool(p and p.het_han > now())


# ---------- Tìm kiếm (F1) ----------

def bo_dau(s: str) -> str:
    """'Nhiệt độ ổ' -> 'nhiet do o'"""
    s = unicodedata.normalize("NFD", s or "")
    s = "".join(c for c in s if not unicodedata.combining(c))
    return s.replace("đ", "d").replace("Đ", "d").lower()


def cac_chu(s: str) -> list[str]:
    return [w for w in re.split(r"[^a-z0-9]+", bo_dau(s)) if w]


def _khop(tokens: list[str], text: str) -> bool:
    """Mọi chữ gõ vào đều có trong đoạn: chữ ngắn (1–2 ký tự) khớp nguyên chữ, chữ dài khớp đầu chữ"""
    w = cac_chu(text)
    return all(any(x == t if len(t) <= 2 else x.startswith(t) for x in w) for t in tokens)


def tim(ds: list[SuCo], q: str) -> list[SuCo]:
    """Xếp hạng: từ khóa > tên > tín hiệu (kể cả mã bảo vệ) > hiện tượng"""
    tokens = cac_chu(q)
    if not tokens:
        return []
    kq = []
    for s in ds:
        if any(_khop(tokens, k) for k in s.tu_khoa or []):
            diem = 4
        elif _khop(tokens, f"Điều {s.dieu} {s.ten}"):
            diem = 3
        elif any(_khop(tokens, t) for t in s.tin_hieu or []) or _khop(tokens, " ".join(s.tin_hieu or [])):
            diem = 2
        elif any(_khop(tokens, t) for t in s.hien_tuong or []):
            diem = 1
        else:
            continue
        kq.append((diem, s))
    kq.sort(key=lambda x: (-x[0], x[1].dieu))
    return [s for _, s in kq]


# ---------- Kiểm tra trước khi duyệt (R4) ----------

def con_thieu(s: SuCo) -> list[str]:
    thieu = []
    if not s.dieu:
        thieu.append("số điều")
    if not (s.ten or "").strip():
        thieu.append("tên sự cố")
    if not s.he_thong:
        thieu.append("hệ thống")
    if not s.muc:
        thieu.append("mức")
    if not any((b.get("text") or "").strip() for b in s.xu_ly_ngay or []):
        thieu.append("bước xử lý ngay")
    if not s.trang_tu:
        thieu.append("trang bản gốc")
    n = sum(1 for d in tinh_dau(s) if not d["daSoat"])
    if n:
        thieu.append(f"{n} dòng cần soát chưa bấm \"Đã soát\"")
    return thieu


# ---------- Chuyển ra JSON ----------

def tai_lieu_json(t: TaiLieu, so_su_co: int | None = None) -> dict:
    d = {
        "id": t.id, "ten": t.ten, "maHieu": t.ma_hieu, "lan": t.lan,
        "hieuLuc": t.hieu_luc.isoformat(), "soTrang": t.so_trang, "tenFile": t.ten_file,
    }
    if so_su_co is not None:
        d["soSuCo"] = so_su_co
    return d


def he_thong_json(h: HeThong) -> dict:
    return {"id": h.id, "ten": h.ten, "thuoc": h.thuoc, "thuTu": h.thu_tu}


def su_co_json(s: SuCo) -> dict:
    return {
        "id": s.id, "taiLieuId": s.tai_lieu_id, "dieu": s.dieu, "ten": s.ten, "nhom": s.nhom,
        "muc": s.muc, "heThong": [h.id for h in s.he_thong], "tu": s.trang_tu, "den": s.trang_den,
        "tinHieu": s.tin_hieu or [], "hienTuong": s.hien_tuong or [], "nguyenNhan": s.nguyen_nhan or [],
        "xuLyNgay": s.xu_ly_ngay or [], "xuLyTiep": s.xu_ly_tiep or [], "khongTach": s.khong_tach,
        "dienBienNhom": s.dien_bien_nhom or [], "luuY": s.luu_y or [], "baoCao": s.bao_cao or [],
        "tuKhoa": s.tu_khoa or [], "trangThai": s.trang_thai, "nguoiDuyet": s.nguoi_duyet,
        "ngayDuyet": s.ngay_duyet.isoformat() if s.ngay_duyet else None,
        "suaLuc": s.sua_luc.isoformat(timespec="seconds") if s.sua_luc else None,
        "doAi": bool(s.do_ai),
        "dau": tinh_dau(s),
    }
