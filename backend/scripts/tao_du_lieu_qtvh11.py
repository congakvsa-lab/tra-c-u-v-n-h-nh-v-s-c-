"""Tạo du_lieu_qtvh11.json: 39 sự cố của QT-VH-11 (điện tự dùng), chép từ văn bản gốc.

Gồm Điều 9–28 (máy phát Diesel), 35–50 (tự dùng), 56–58 (hệ thống DC).
Mỗi điều tách theo a) Hiện tượng, b) Nguyên nhân, c) Xử lý; các gạch đầu dòng là từng mục.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\tao_du_lieu_qtvh11.py <file PDF QT-VH-11>
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import pdf_text  # noqa: E402

CHON = list(range(9, 29)) + list(range(35, 51)) + [56, 57, 58]

NHOM = [
    (9, 28, "Chương II. VẬN HÀNH HỆ THỐNG TỰ DÙNG – C. XỬ LÝ SỰ CỐ MÁY PHÁT DIESEL"),
    (35, 41, "Chương IV. XỬ LÝ SỰ CỐ TỰ DÙNG – A. NGUỒN TỰ DÙNG NHÀ MÁY ĐANG NHẬN TỪ LƯỚI 22KV"),
    (42, 45, "Chương IV. XỬ LÝ SỰ CỐ TỰ DÙNG – B. SỰ CỐ MBA TỰ DÙNG TD91, TD92, THANH CÁI TỰ DÙNG"),
    (46, 50, "Chương IV. XỬ LÝ SỰ CỐ TỰ DÙNG – C. NGUỒN CẤP TỪ NHÀ MÁY LÊN ĐẬP TRÀN – CỬA NHẬN NƯỚC"),
    (56, 58, "Chương VI. XỬ LÝ SỰ CỐ HỆ THỐNG DC"),
]


def muc_cua(so: int) -> str:
    if so in (42, 44):
        return "dung-may"  # tổ máy dừng sự cố
    if 35 <= so <= 50 or so in (57, 58):
        return "khan-cap"  # mất điện tự dùng / mất nguồn DC
    return "bao-dong"  # cảnh báo, sự cố máy phát Diesel, lỗi bộ charger


RE_GACH = re.compile(r"^[-–]\s*(.*)$")
RE_CHAM = re.compile(r"^[\uf000-\uf8ff\u2022]\s*(.*)$")
RE_DK = re.compile(r"^(?:Nếu do nguyên nhân|Nếu nguyên nhân|Nguyên nhân)\s+(\d+(?:\s*(?:,|&|và)\s*\d+)*)", re.I)


def gon(t: str) -> str:
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" ([;,.:])", r"\1", t)
    t = re.sub(r"([A-Z0-9])- ([A-Z0-9])", r"\1-\2", t)
    return t.strip()


def tach_dong(lines: list[str]) -> tuple[list[str], list[str]]:
    """Gạch đầu dòng là một mục; dấu chấm tròn là ý con, xuống dòng trong mục trước; dòng khác nối tiếp."""
    dan, items = [], []
    for ln in lines:
        g, c = RE_GACH.match(ln), RE_CHAM.match(ln)
        if g:
            items.append(g.group(1))
        elif c and items:
            items[-1] += "\n• " + c.group(1)
        elif items:
            items[-1] += " " + ln
        else:
            dan.append(ln)
    return [gon(" ".join(dan))] if dan else [], ["\n".join(gon(p) for p in x.split("\n")) for x in items]


def phan(lines: list[str]) -> dict[str, list[str]]:
    out, cur = {"ht": [], "nn": [], "xl": []}, None
    for ln in lines:
        m = re.match(r"^([abc])\)\s*(Hiện tượng|Nguyên nhân|Xử lý)\s*[:;]?\s*(.*)$", ln)
        if m:
            cur = {"a": "ht", "b": "nn", "c": "xl"}[m.group(1)]
            ln = m.group(3)
        if re.match(r"^([A-D]\. |CHƯƠNG)", ln):
            break
        if cur and ln.strip():
            out[cur].append(ln.strip())
    return out


def buoc(items: list[str], nhan: list[str | None] | None = None) -> list[dict]:
    res = []
    for k, t in enumerate(items, 1):
        b = {"so": k, "text": t}
        m = RE_DK.match(t)
        if nhan and nhan[k - 1]:
            b["dieuKien"] = nhan[k - 1]
        elif m:
            b["dieuKien"] = "Nguyên nhân " + re.sub(r"\s+", " ", m.group(1)).strip()
        res.append(b)
    return res


def tin_hieu(text: str) -> list[str]:
    out = []
    for s in re.findall(r"[“\"]([^”\"]+)[”\"]", text):
        s = gon(s)
        if len(s) > 3 and s.upper() != "TRIP" and s not in out:
            out.append(s)
    return out


def tu_khoa(ten: str) -> list[str]:
    kw = [m.strip() for m in re.findall(r"\(([^)]+)\)", ten) if re.search(r"\d", m)]
    for pat in (r"Diesel", r"BFT01", r"TD9\d", r"MBA", r"charger", r"chỉnh lưu", r"ắc quy|Acquy", r"22kV", r"TC DC\d"):
        kw += re.findall(pat, ten, re.I)
    return list(dict.fromkeys(kw))


def main():
    trang = pdf_text.doc_trang(sys.argv[1])
    ds = {d.so: d for d in pdf_text.tach_dieu(trang, 11, 44)}
    out = []
    for so in CHON:
        d = ds[so]
        lines = [ln.strip() for ln in d.van_ban.split("\n") if ln.strip()]
        # tên: từ "Điều N." tới trước dòng mục đầu tiên
        k = next(i for i, ln in enumerate(lines) if re.match(r"^(a\)|1\.)", ln))
        ten = gon(re.sub(r"^Điều\s+\d+\s*[.:]\s*", "", " ".join(lines[:k]))).rstrip(":.").strip()
        body = lines[k:]
        if so == 11:  # "(từ 98" / "-105" / ")" bị tách dòng khi đọc PDF; đơn vị nhiệt độ không đọc được
            j = next(i for i, ln in enumerate(body) if ln.endswith("(từ 98"))
            body[j:j + 3] = [body[j] + "-105), tiến"]
        if so == 45:
            body = [ln for ln in body if not ln.startswith("C. NGUỒN CẤP")]
        luu_y = []
        if so == 45:  # điều chỉ có một đoạn, không chia a) b) c)
            doan = gon(" ".join(body)[2:].strip())
            ht = ["Sự cố vĩnh cửu ngoài đường dây 22kV như: Thiên tai, cây đổ làm gãy cột điện hoặc đứt dây truyền tải."]
            nn, xl, nhan = [], [doan], None
        elif so == 56:  # ba lỗi thường gặp của bộ charger, mỗi lỗi có a) b) c) riêng
            ht, nn, xl, nhan = [], [], [], []
            phan_doan, cur = [], None
            for ln in body:
                m = re.match(r"^([123])\.\s*(.+)$", ln)
                if m:
                    cur = [m.group(2).strip(), []]
                    phan_doan.append(cur)
                elif cur:
                    cur[1].append(ln)
            for tieu_de, ls in phan_doan:
                p = phan(ls)
                h = tach_dong(p["ht"])[1]
                n = tach_dong(p["nn"])[1]
                x = tach_dong(p["xl"])[1]
                ht.append(tieu_de + ":\n" + "\n".join("– " + t for t in h))
                nn.append(tieu_de + ":\n" + "\n".join(f"{i}) {t}" for i, t in enumerate(n, 1)))
                xl.append("\n".join("– " + t for t in x))
                nhan.append(tieu_de)
        else:
            p = phan(body)
            _, ht = tach_dong(p["ht"])
            dan_nn, nn = tach_dong(p["nn"])
            _, xl = tach_dong(p["xl"])
            if so == 37:  # "Áp lực dầu trong máy biến áp tăng cao do:" là lời dẫn của 4 nguyên nhân
                luu_y.append({"text": "Nguyên nhân: " + nn[0], "boSung": False})
                nn = nn[1:]
            elif dan_nn and not nn:
                nn = dan_nn
            nhan = None
        out.append({
            "dieu": so, "ten": ten,
            "nhom": next(n for a, b, n in NHOM if a <= so <= b),
            "muc": muc_cua(so), "tu": d.trang_tu, "den": d.trang_den,
            "tinHieu": tin_hieu(" ".join([ten] + ht)),
            "hienTuong": ht, "nguyenNhan": nn, "xuLyNgay": buoc(xl, nhan), "xuLyTiep": [],
            "khongTach": True, "dienBienNhom": [], "luuY": luu_y, "baoCao": [],
            "tuKhoa": tu_khoa(ten),
        })
    dst = Path(__file__).with_name("du_lieu_qtvh11.json")
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Đã ghi", len(out), "sự cố vào", dst.name)


if __name__ == "__main__":
    main()
