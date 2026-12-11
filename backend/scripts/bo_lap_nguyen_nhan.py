"""Bỏ phần đầu bước lặp lại nhãn điều kiện ("Nếu do nguyên nhân 1: ...") trong mọi sự cố đã có.

Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\bo_lap_nguyen_nhan.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app import logic  # noqa: E402
from app.database import SessionLocal  # noqa: E402
from app.models import SuCo  # noqa: E402


def main():
    so_buoc, so_su_co = 0, 0
    with SessionLocal() as db:
        for s in db.scalars(select(SuCo)):
            doi = False
            for truong in ("xu_ly_ngay", "xu_ly_tiep"):
                cu = getattr(s, truong) or []
                moi = [logic.bo_lap_dieu_kien(b) for b in cu]
                n = sum(a["text"] != b["text"] for a, b in zip(cu, moi))
                if n:
                    if s.nguon:  # giữ liên kết dòng gốc của bước đã sửa
                        ng = dict(s.nguon)
                        for a, b in zip(cu, moi):
                            if a["text"] != b["text"] and a["text"] in ng:
                                ng[b["text"]] = ng.pop(a["text"])
                        s.nguon = ng
                    setattr(s, truong, moi)
                    so_buoc += n
                    doi = True
            so_su_co += doi
        logic.danh_dau_cap_nhat(db)
        db.commit()
    print(f"Đã bỏ phần lặp ở {so_buoc} bước, trong {so_su_co} sự cố")


if __name__ == "__main__":
    main()
