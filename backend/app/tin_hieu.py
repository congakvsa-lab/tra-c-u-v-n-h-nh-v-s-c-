"""Tín hiệu tổ máy: bảng chép từ tài liệu (xem du_lieu_tin_hieu.json), chỉ để xem."""
import json
from pathlib import Path

FILE = Path(__file__).with_name("du_lieu_tin_hieu.json")
NHA_MAY = {"dn3": "Nhà máy Đồng Nai 3", "dn4": "Nhà máy Đồng Nai 4"}
LOAI = {"ready": "Tín hiệu ready", "trip": "Tín hiệu TRIP", "phu-dich": "Tín hiệu HT phụ dịch"}


def doc() -> list[dict]:
    if not FILE.exists():
        return []
    return json.loads(FILE.read_text(encoding="utf-8")).get("bang", [])


def lay_bang(nha_may: str, loai: str) -> dict | None:
    for b in doc():
        if b["nhaMay"] == nha_may and b["loai"] == loai:
            return b
    return None
