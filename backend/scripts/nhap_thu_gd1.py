"""Nhập dữ liệu thử GĐ1: file PDF QT-VH-09 lần 4 và 6 sự cố (Điều 89, 112, 121, 133, 169, 187), đã duyệt.

Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\nhap_thu_gd1.py [đường dẫn file PDF]
Sự cố đã có (cùng số điều) thì bỏ qua.
"""
import json
import shutil
import sys
import uuid
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pymupdf  # noqa: E402
from sqlalchemy import select  # noqa: E402

from app import logic  # noqa: E402
from app.database import PDF_DIR, ROOT, SessionLocal  # noqa: E402
from app.models import HeThong, SuCo, TaiLieu  # noqa: E402

SLUG = {"may-phat": "Máy phát", "o-truc": "Ổ trục", "nuoc": "Nước kỹ thuật (làm mát)",
        "dieu-toc": "Điều tốc và dầu điều tốc", "kich-tu": "Kích từ"}
NGUOI = "Dữ liệu thử GĐ1"


def main():
    if len(sys.argv) > 1:
        pdf = Path(sys.argv[1])
    else:
        pdf = next(iter(sorted((ROOT / "samples").glob("*QT-VH-09*.pdf"))), None)
    if not pdf or not pdf.is_file():
        sys.exit("Không tìm thấy file PDF QT-VH-09 trong thư mục samples.")
    items = json.loads((Path(__file__).with_name("du_lieu_thu_gd1.json")).read_text(encoding="utf-8"))

    with SessionLocal() as db:
        logic.tao_mac_dinh(db)
        tl = db.scalar(select(TaiLieu).where(TaiLieu.ma_hieu == "QT-VH-09", TaiLieu.lan == "04"))
        if not tl:
            PDF_DIR.mkdir(parents=True, exist_ok=True)
            ten_luu = f"{uuid.uuid4().hex}.pdf"
            shutil.copyfile(pdf, PDF_DIR / ten_luu)
            with pymupdf.open(pdf) as d:
                so_trang = d.page_count
            tl = TaiLieu(ten="Quy trình vận hành và xử lý sự cố tổ máy Nhà máy Thủy điện Đồng Nai 3, 4",
                         ma_hieu="QT-VH-09", lan="04", hieu_luc=date(2025, 8, 29), so_trang=so_trang,
                         file_pdf=ten_luu, ten_file=pdf.name)
            db.add(tl)
            db.flush()
            print(f"Đã thêm tài liệu QT-VH-09 lần 04 ({so_trang} trang)")
        he = {h.ten: h for h in db.scalars(select(HeThong))}
        them = 0
        for it in items:
            if db.scalar(select(SuCo.id).where(SuCo.tai_lieu_id == tl.id, SuCo.dieu == it["dieu"])):
                continue
            db.add(SuCo(
                tai_lieu_id=tl.id, dieu=it["dieu"], ten=it["ten"], nhom=it["nhom"], muc=it["muc"],
                he_thong=[he[SLUG[x]] for x in it["heThong"] if SLUG[x] in he],
                trang_tu=it["tu"], trang_den=it["den"], tin_hieu=it["tinHieu"], hien_tuong=it["hienTuong"],
                nguyen_nhan=it["nguyenNhan"], xu_ly_ngay=it["xuLyNgay"], xu_ly_tiep=it["xuLyTiep"],
                khong_tach=it["khongTach"], dien_bien_nhom=it["dienBienNhom"], luu_y=it["luuY"],
                bao_cao=it["baoCao"], tu_khoa=it["tuKhoa"], trang_thai="da-duyet", nguoi_duyet=NGUOI,
                ngay_duyet=logic.now().date(),
            ))
            them += 1
        logic.danh_dau_cap_nhat(db)
        db.commit()
        print(f"Đã thêm {them} sự cố thử")


if __name__ == "__main__":
    main()
