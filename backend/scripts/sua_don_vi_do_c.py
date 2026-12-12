"""Viết thống nhất đơn vị nhiệt độ là "°C" (có dấu cách trước): "65oC", "70 oC", "98°C" -> "65 °C", "70 °C", "98 °C".

Bản đọc từ PDF mất dấu độ viết trên (ví dụ "950C" là 95 °C) cũng được sửa.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\sua_don_vi_do_c.py
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app import logic  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import SuCo  # noqa: E402


def sua(t: str) -> str:
    t = re.sub(r"(\d)\s*[oº˚⁰°]\s*C\b", r"\1 °C", t)
    return re.sub(r"\b(\d{2,3})0C\b", r"\1 °C", t)  # "950C": số 0 là dấu độ viết trên bị đọc thành chữ số


def sua_gia_tri(v):
    if isinstance(v, str):
        return sua(v)
    if isinstance(v, list):
        return [sua_gia_tri(x) for x in v]
    if isinstance(v, dict):
        return {k: (sua_gia_tri(x) if k == "text" else x) for k, x in v.items()}
    return v


TRUONG = ("ten", "tin_hieu", "hien_tuong", "nguyen_nhan", "xu_ly_ngay", "xu_ly_tiep", "luu_y", "dien_bien_nhom", "bao_cao")


def main():
    n = 0
    with SessionLocal() as db:
        for s in db.scalars(select(SuCo)):
            doi = False
            for f in TRUONG:
                cu = getattr(s, f)
                moi = sua_gia_tri(cu)
                if moi != cu:
                    setattr(s, f, moi)
                    doi = True
            n += doi
        logic.danh_dau_cap_nhat(db)
        db.commit()
    print(f"Đã sửa đơn vị nhiệt độ trong {n} sự cố")


if __name__ == "__main__":
    main()
