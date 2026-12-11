"""Nhập các sự cố Chương VII–VIII của QT-VH-09 (tổ máy) ở trạng thái Nháp.

Dữ liệu trong du_lieu_qtvh09.json (tạo bằng tao_du_lieu_qtvh09.py), mỗi điều ghi sẵn tên các hệ thống.
Tài liệu QT-VH-09 phải được nạp trước.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\nhap_qtvh09.py
Sự cố đã có (cùng số điều trong QT-VH-09) thì bỏ qua, nên 6 điều mẫu đã duyệt giữ nguyên.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app import logic  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import HeThong, SuCo, TaiLieu  # noqa: E402


def main():
    items = json.loads(Path(__file__).with_name("du_lieu_qtvh09.json").read_text(encoding="utf-8"))
    with SessionLocal() as db:
        tl = db.scalar(select(TaiLieu).where(TaiLieu.ma_hieu == "QT-VH-09").order_by(TaiLieu.id.desc()))
        if not tl:
            sys.exit("Chưa nạp tài liệu QT-VH-09.")
        he = {h.ten: h for h in db.scalars(select(HeThong))}
        thieu = {t for it in items for t in it["heThong"] if t not in he}
        if thieu:
            sys.exit("Chưa có hệ thống: " + ", ".join(sorted(thieu)))
        them, bo = 0, []
        for it in items:
            if db.scalar(select(SuCo.id).where(SuCo.tai_lieu_id == tl.id, SuCo.dieu == it["dieu"])):
                bo.append(it["dieu"])
                continue
            db.add(SuCo(
                tai_lieu_id=tl.id, dieu=it["dieu"], ten=it["ten"], nhom=it["nhom"], muc=it["muc"],
                he_thong=[he[t] for t in it["heThong"]], trang_tu=it["tu"], trang_den=it["den"],
                tin_hieu=it["tinHieu"], hien_tuong=it["hienTuong"], nguyen_nhan=it["nguyenNhan"],
                xu_ly_ngay=it["xuLyNgay"], xu_ly_tiep=it["xuLyTiep"], khong_tach=it["khongTach"],
                dien_bien_nhom=it["dienBienNhom"], luu_y=it["luuY"], bao_cao=it["baoCao"],
                tu_khoa=it["tuKhoa"], trang_thai="nhap",
            ))
            them += 1
        logic.danh_dau_cap_nhat(db)
        db.commit()
        print(f"Đã thêm {them} sự cố nháp của QT-VH-09; bỏ qua các điều đã có: {bo}")


if __name__ == "__main__":
    main()
