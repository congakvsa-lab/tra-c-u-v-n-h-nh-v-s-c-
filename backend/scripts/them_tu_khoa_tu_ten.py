"""Thêm vào từ khóa tìm kiếm các cụm kỹ thuật lấy từ tên sự cố (vd 'nhiệt độ', 'nước làm mát', 'tăng cao').
Từ khóa đã có giữ nguyên. Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\them_tu_khoa_tu_ten.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app import logic  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import SuCo  # noqa: E402

with SessionLocal() as db:
    doi = 0
    for s in db.scalars(select(SuCo)):
        moi = logic.gop_tu_khoa(s.tu_khoa or [], s.ten)
        if moi != (s.tu_khoa or []):
            s.tu_khoa = moi
            doi += 1
    logic.danh_dau_cap_nhat(db)
    db.commit()
    print(f"Đã thêm từ khóa cho {doi} sự cố")
