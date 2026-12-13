"""Tạo du_lieu_qtvh06.json: các sự cố của QT-VH-06 (thiết bị đập tràn), chép từ văn bản gốc.

Gồm Điều 20–31 (cửa van cung, hệ thống dầu thủy lực), 40–58 (máy phát Diesel đập tràn),
69–72 (thiết bị phụ: bơm tiêu thấm, chiếu sáng).
Mỗi điều chia a) Hiện tượng, b) Nguyên nhân, c) Xử lý; mỗi mục đánh số "1." là một dòng,
ý con "a." "b." xuống dòng trong mục trước.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\tao_du_lieu_qtvh06.py <file PDF QT-VH-06>
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import logic, pdf_text  # noqa: E402

CHON = list(range(20, 32)) + list(range(40, 59)) + list(range(69, 73))

# (từ điều, đến điều, tên nhóm, hệ thống)
NHOM = [
    (20, 23, "Phần II. XỬ LÝ SỰ CỐ THIẾT BỊ ĐẬP TRÀN – I. Xử lý các sự cố nhẹ", "Cửa van cung và dầu thủy lực"),
    (24, 30, "Phần II. XỬ LÝ SỰ CỐ THIẾT BỊ ĐẬP TRÀN – II. Xử lý các sự cố nặng", "Cửa van cung và dầu thủy lực"),
    (31, 31, "Phần II. XỬ LÝ SỰ CỐ THIẾT BỊ ĐẬP TRÀN – III. Xử lý các sự cố không có mạch bảo vệ",
     "Cửa van cung và dầu thủy lực"),
    (40, 58, "Phần III. Chương III. XỬ LÝ SỰ CỐ MÁY PHÁT DIESEL", "Máy phát Diesel đập tràn"),
    (69, 72, "Phần IV. Chương II. XỬ LÝ SỰ CỐ THIẾT BỊ PHỤ ĐẬP TRÀN", "Tiêu thấm và chiếu sáng đập"),
]


def muc_cua(so: int) -> str:
    if 24 <= so <= 31:
        return "khan-cap"  # sự cố nặng: bơm, cửa van dừng, không vận hành được cửa
    return "bao-dong"  # sự cố nhẹ, máy phát Diesel, thiết bị phụ


RE_MUC = re.compile(r"^(\d+)\.\s*(.*)$")
RE_Y_CON = re.compile(r"^([a-e])\.\s+(.*)$")
RE_DK = re.compile(r"^(?:Nếu do nguyên nhân|Nếu nguyên nhân)\s+(\d+(?:\s*(?:,|&|và|hoặc)\s*\d+)*)", re.I)
RE_DUNG = re.compile(r"^((?:I{1,3}|IV)\. |PHẦN |CHƯƠNG )|PHỤ LỤC")


def gon(t: str) -> str:
    t = re.sub(r"[\uf000-\uf8ff]", "", t)  # ký tự riêng của phông chữ (biểu tượng) lẫn vào khi đọc PDF
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" ([;,.:])", r"\1", t)
    t = re.sub(r"(\d)\s*oC\b", r"\1 °C", t)  # 60oC -> 60 °C
    return t.strip()


def phan(lines: list[str]) -> dict[str, list[str]]:
    out, cur = {"ht": [], "nn": [], "xl": []}, None
    for ln in lines:
        m = re.match(r"^([abc])\)\s*(Hiện tượng|Nguyên nhân|Xử lý)\s*[:;]?\s*(.*)$", ln)
        if m:
            cur = {"a": "ht", "b": "nn", "c": "xl"}[m.group(1)]
            ln = m.group(3)
        if RE_DUNG.search(ln):
            break
        if cur and ln.strip():
            out[cur].append(ln.strip())
    return out


def tach_muc(lines: list[str]) -> list[str]:
    """'1.' mở mục mới; 'a.' là ý con (xuống dòng trong mục); dòng khác nối tiếp.
    Đoạn không đánh số (vd 'Thiếu dầu.') thành một mục."""
    items: list[str] = []
    for ln in lines:
        m, c = RE_MUC.match(ln), RE_Y_CON.match(ln)
        if m:
            items.append(m.group(2))
        elif c and items:
            items[-1] += f"\n{c.group(1)}. {c.group(2)}"
        elif items:
            items[-1] += " " + ln
        else:
            items.append(ln)
    return ["\n".join(gon(p) for p in x.split("\n")) for x in items if x.strip()]


def buoc(items: list[str]) -> list[dict]:
    res = []
    for k, t in enumerate(items, 1):
        b = {"so": k, "text": t}
        if (m := RE_DK.match(t)):
            b["dieuKien"] = "Nguyên nhân " + re.sub(r"\s+", " ", m.group(1)).strip()
        b = logic.bo_lap_dieu_kien(b)
        # "Nếu do nguyên nhân 1 hoặc 2:" rồi xuống ý con "a." -> giữ chữ thường của ý con
        if b["text"] != t and re.match(r"^[A-E]\. ", b["text"]) and re.search(r":\s*\n[a-e]\. ", t):
            b["text"] = b["text"][0].lower() + b["text"][1:]
        b["text"] = b["text"].strip()
        res.append(b)
    return res


def tin_hieu(text: str) -> list[str]:
    out = []
    for s in re.findall(r"[“\"]([^”\"]+)[”\"]", text):
        s = gon(s)
        if len(s) > 3 and s not in out:
            out.append(s)
    return out


def tu_khoa(ten: str, so: int) -> list[str]:
    kw = ["đập tràn"]
    if so <= 31:
        kw += ["cửa van cung", "dầu thủy lực"]
    elif so <= 58:
        kw += ["Diesel", "máy phát Diesel đập tràn"]
    for pat in (r"MCCB", r"MCB", r"TER\d", r"tiêu thấm", r"chiếu sáng", r"bơm"):
        kw += re.findall(pat, ten, re.I)
    return list(dict.fromkeys(kw))


def main():
    trang = pdf_text.doc_trang(sys.argv[1])
    ds = {d.so: d for d in pdf_text.tach_dieu(trang, 8, len(trang))}
    out = []
    for so in CHON:
        d = ds[so]
        lines = [ln.strip() for ln in d.van_ban.split("\n") if ln.strip()]
        # tên: từ "Điều N:" tới trước dòng "a)" (một số tên xuống 2 dòng)
        k = next(i for i, ln in enumerate(lines) if re.match(r"^a\)", ln))
        ten = gon(re.sub(r"^Điều\s+\d+\s*[.:]\s*", "", " ".join(lines[:k]))).rstrip(":.").strip()
        p = phan(lines[k:])
        ht, nn, xl = tach_muc(p["ht"]), tach_muc(p["nn"]), tach_muc(p["xl"])
        nhom, he = next((n, h) for a, b, n, h in NHOM if a <= so <= b)
        out.append({
            "dieu": so, "ten": ten, "nhom": nhom, "heThong": he,
            "muc": muc_cua(so), "tu": d.trang_tu, "den": d.trang_den,
            "tinHieu": tin_hieu(" ".join([ten] + ht)),
            "hienTuong": ht, "nguyenNhan": nn, "xuLyNgay": buoc(xl), "xuLyTiep": [],
            "khongTach": True, "dienBienNhom": [], "luuY": [], "baoCao": [],
            "tuKhoa": tu_khoa(ten, so),
        })
    dst = Path(__file__).with_name("du_lieu_qtvh06.json")
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Đã ghi", len(out), "sự cố vào", dst.name)


if __name__ == "__main__":
    main()
