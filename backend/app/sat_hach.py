"""GĐ7. Sát hạch ngẫu nhiên: tóm tắt bước sai, xuất Excel kết quả"""
from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter

from app.models import KetQuaSatHach

NHOM_NGAN = {1: "Tổ máy", 2: "MBA và Trạm 220kV", 3: "Tự dùng"}


def buoc_sai(kq: dict, kb: dict, th: dict, log: list[dict]) -> list[str]:
    """Các lỗi của một lượt, viết thành câu: bước bẫy, thao tác sai, bước bỏ sót, sai nguyên nhân"""
    sai = [f"Bước bẫy: {b}" for b in kq["bay"]]
    sai += [f"Thao tác sai: {x['text']}" + (f" (vi phạm liên động: {x['viPham']})" if x.get("viPham") else "") for x in kq["saiTB"]]
    ten_hd = {h["id"]: h["ten"] for h in kb["hanhDong"]}
    lam_hd = {x["hd"] for x in log if x["loai"] == "hd"}
    lam_tt = {(x["tb"], x["tt"]) for x in log if x["loai"] == "tt"}
    for b in th["buoc"]:
        if "hd" in b and b["hd"] not in lam_hd:
            sai.append(f"Bỏ sót: {ten_hd.get(b['hd'], b['hd'])}")
        if "tb" in b and (b["tb"], b["tt"]) not in lam_tt:
            sai.append(f"Bỏ sót: {'Đóng' if b['tt'] == 'dong' else 'Mở'} {b['tb']}")
    if not kq["nguyenNhanDung"]:
        sai.append("Sai nguyên nhân" if kq["nguyenNhanChon"] else "Chưa chọn nguyên nhân")
    return sai


def json_kq(r: KetQuaSatHach) -> dict:
    return {
        "id": r.id, "nhanVienId": r.nhan_vien_id, "hoTen": r.ho_ten, "luc": r.luc.isoformat(timespec="seconds"),
        "kichBan": r.kich_ban_ma, "kichBanTen": r.kich_ban_ten, "nhom": r.nhom, "truongHop": r.truong_hop,
        "trinhTu": r.trinh_tu, "thaoTac": r.thao_tac, "thoiGian": r.thoi_gian, "tong": r.tong, "dat": r.dat,
        "phanHoi": r.phan_hoi, "tongGiay": r.tong_giay, "buocSai": r.buoc_sai,
    }


def _mmss(s: float) -> str:
    s = int(round(s))
    return f"{s // 60:02d}:{s % 60:02d}"


def excel(rows: list[KetQuaSatHach]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = "Sát hạch"
    cot = ["Ngày giờ", "Người thi", "Kịch bản", "Nhóm", "Trường hợp", "Trình tự", "Thao tác", "Thời gian",
           "Tổng điểm", "Kết quả", "Phản hồi (giây)", "Thời gian làm", "Bước sai"]
    ws.append(cot)
    for c in ws[1]:
        c.font = Font(bold=True)
    for r in rows:
        ws.append([
            r.luc.strftime("%d/%m/%Y %H:%M"), r.ho_ten, r.kich_ban_ten, NHOM_NGAN.get(r.nhom, str(r.nhom)), r.truong_hop,
            r.trinh_tu, r.thao_tac, r.thoi_gian, r.tong, "Đạt" if r.dat else "Không đạt",
            round(r.phan_hoi) if r.phan_hoi is not None else None, _mmss(r.tong_giay), "; ".join(r.buoc_sai),
        ])
    rong = [17, 24, 40, 18, 40, 10, 10, 10, 10, 11, 14, 13, 70]
    for i, w in enumerate(rong, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "A2"
    out = BytesIO()
    wb.save(out)
    return out.getvalue()
