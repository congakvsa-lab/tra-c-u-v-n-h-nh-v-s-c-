"""Đọc lại tên, số văn bản, ngày báo cáo, nhà máy của các báo cáo đã lưu (sau khi sửa cách đọc).
Giữ nguyên tổ máy, thiết bị và ngày xảy ra nếu người dùng đã điền (ngày xảy ra trống thì điền). Chỉ đổi tên khi tên cũ ngắn hơn tên đọc lại."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sqlalchemy import select  # noqa: E402

from app import bao_cao as bc  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import BaoCao  # noqa: E402

with SessionLocal() as db:
    for b in db.scalars(select(BaoCao).where(BaoCao.co_chu)):
        tt = bc.doc_thong_tin(b.noi_dung, b.ten_file)
        doi = []
        if len(tt.ten) > len(b.ten):
            b.ten = tt.ten; doi.append("tên")
        if tt.ngay_bao_cao and tt.ngay_bao_cao != b.ngay_bao_cao:
            b.ngay_bao_cao = tt.ngay_bao_cao; doi.append("ngày báo cáo")
        if tt.ngay_xay_ra and not b.ngay_xay_ra:
            b.ngay_xay_ra = tt.ngay_xay_ra; doi.append("ngày xảy ra")
        if tt.so_van_ban and not b.so_van_ban:
            b.so_van_ban = tt.so_van_ban; doi.append("số")
        if tt.nha_may and not b.nha_may:
            b.nha_may = tt.nha_may; doi.append("nhà máy")
        if doi:
            print(f"Báo cáo {b.id}: sửa {', '.join(doi)} -> {b.ten}")
    db.commit()
