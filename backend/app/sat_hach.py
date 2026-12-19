"""GĐ7, GĐ12. Tổng hợp các lượt diễn tập và sát hạch: xuất Excel"""
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter

from app.dien_tap import TEN_CAP
from app.models import LuotDienTap

NHOM_NGAN = {1: "Tổ máy", 2: "MBA và Trạm 220kV", 3: "Tự dùng"}


def _mmss(s: float) -> str:
    s = int(round(s))
    return f"{s // 60:02d}:{s % 60:02d}"


def excel(rows: list[LuotDienTap]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Diễn tập"
    cot = ["Ngày giờ", "Người tập", "Kịch bản", "Nhóm", "Cấp", "Trường hợp", "Nguyên nhân", "Xử lý ban đầu", "Nguyên nhân (điểm)",
           "Hành động", "Kiểm tra + Thời gian (cách chấm trước)", "Tổng điểm", "Kết quả", "Lỗi nghiêm trọng", "Thời gian làm", "Cách chấm", "Bước sai"]
    ws.append(cot)
    for c in ws[1]:
        c.font = Font(bold=True)
    for r in rows:
        cu = r.cach_cham == "cu"
        ws.append([
            r.luc.strftime("%d/%m/%Y %H:%M"), r.ho_ten, r.kich_ban_ten, NHOM_NGAN.get(r.nhom, str(r.nhom)), TEN_CAP.get(r.cap, r.cap),
            r.truong_hop, "Đúng" if r.nn_dung else "Sai", r.ban_dau, r.nguyen_nhan, r.hanh_dong,
            (r.kiem_tra or 0) + (r.thoi_gian or 0) if r.kiem_tra is not None or r.thoi_gian else None, r.tong,
            "Đạt" if r.dat else "Không đạt", "; ".join(r.loi_nghiem_trong), _mmss(r.tong_giay),
            "Chấm theo cách cũ" if cu else "", "; ".join(r.buoc_sai),
        ])
    rong = [17, 24, 40, 18, 10, 40, 12, 13, 12, 10, 18, 10, 11, 40, 13, 18, 70]
    for i, w in enumerate(rong, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"
    out = BytesIO()
    wb.save(out)
    return out.getvalue()
