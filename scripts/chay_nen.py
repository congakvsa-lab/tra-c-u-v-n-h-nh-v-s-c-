"""Chạy ứng dụng ở chế độ nền (không có cửa sổ), dùng cho việc tự chạy khi bật máy.

Windows gọi file này bằng .venv\\Scripts\\pythonw.exe qua Task Scheduler (tác vụ "Tra cuu su co").
Mọi dòng thông báo ghi vào data/server.log (mỗi lần chạy ghi mới) thay cho cửa sổ đen.
"""
import os
import sys
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
os.chdir(GOC)
(GOC / "data").mkdir(exist_ok=True)

# pythonw không có cửa sổ nên không có chỗ in ra; chuyển hết vào file
log = open(GOC / "data" / "server.log", "w", encoding="utf-8", buffering=1)
sys.stdout = sys.stderr = log

sys.path.insert(0, str(GOC / "backend"))
import uvicorn  # noqa: E402

uvicorn.run("app.main:app", host="0.0.0.0", port=8000, app_dir=str(GOC / "backend"))
