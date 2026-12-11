"""Tạo du_lieu_qtvh09.json: các sự cố Chương VII–VIII của QT-VH-09 (tổ máy), chép từ văn bản gốc.

Gồm Điều 89–195 (Chương VII) và 197–204 (Chương VIII, tình huống khẩn cấp). Bỏ Điều 196 (định nghĩa).
Mỗi điều tách theo a) Hiện tượng, b) Nguyên nhân, c) Xử lý; mục đánh số "1." là từng ý, gạch đầu dòng là ý con.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\tao_du_lieu_qtvh09.py <file PDF QT-VH-09>
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import pdf_text  # noqa: E402

BO = {196}

TB, OT, MP, KT, DT, MBA, MC, BV, NUOC, TD, KHI, TT, KC, TRAM = (
    "Tuabin và van chính", "Ổ trục", "Máy phát", "Kích từ", "Điều tốc và dầu điều tốc", "Máy biến áp chính",
    "Máy cắt đầu cực", "Bảo vệ và điều khiển", "Nước kỹ thuật (làm mát)", "Tự dùng", "Khí nén cao áp và hạ áp",
    "Tiêu thấm và tháo cạn", "Khẩn cấp toàn nhà máy", "Trạm phân phối")

# Gán hệ thống theo chữ trong tên điều (một điều có thể thuộc nhiều hệ thống)
LUAT = [
    (r"kích từ|Rotor|\(40\)|50TE|51TE|49TE|41G", [KT]),
    (r"Rotor|Stator|Máy phát|máy phát|87G\b|51GN|\(59\)|81H|81L|\(27\)|21G|\(46\)|49G|24G|\(32\)|\(78\)|\(38\)", [MP]),
    (r"Máy biến áp|máy biến áp|MBA|87GT|87T|24T|26WT|26OT|96-|\(63\)|33QT", [MBA]),
    (r"TD91", [TD]),
    (r"thanh cái C21", [TRAM]),
    (r"Máy cắt đầu cực|máy cắt đầu cực|50-BF", [MC]),
    (r"REG670|FAULT STOP|EMERGENCY STOP", [BV]),
    (r"ổ đỡ|ổ hướng|Segment", [OT]),
    (r"Nhiệt độ .*(ổ đỡ|ổ hướng|Segment)|Gió ra|Gió vào", [NUOC]),
    (r"[Đđ]iều tốc|Vượt tốc|cánh hướng", [DT]),
    (r"van chính|Van chính|Vượt tốc|cánh hướng|turbine|Turbine|rung đảo|Jetpump|Plug valva|đường hầm", [TB]),
    (r"rung đảo", [OT]),
    (r"nước kỹ thuật|đệm kín", [NUOC]),
    (r"tiêu thấm|tháo cạn", [TT]),
    (r"[Mm]áy nén khí", [KHI]),
]


def he_thong(so: int, ten: str) -> list[str]:
    if so >= 197:
        hs = [KC] + ([TD] if so == 197 else [])
        hs += [TB] if so >= 202 else []
        return hs
    hs = []
    for pat, ds in LUAT:
        if re.search(pat, ten, re.I):
            hs += [h for h in ds if h not in hs]
    if "Máy biến áp" in ten and "chính" not in ten and "MBA" not in ten and TD in hs:
        hs.remove(MBA)
    if re.search(r"(máy biến áp|MBA) kích từ", ten, re.I) and "chính" not in ten:
        hs.remove(MBA)
    if MP in hs and (OT in hs or MC in hs):  # ổ trục / máy cắt đầu cực của máy phát: xếp vào hệ thống riêng
        hs.remove(MP)
    if so == 107:  # MBA tự dùng TD91, không phải MBA chính
        hs = [TD]
    if so == 102:  # thanh cái C21 (C22) nối MBA chính với trạm
        hs = [MBA, TRAM]
    return hs or [BV]


def muc_cua(nhom: str) -> str:
    if nhom.startswith(("I.", "II.", "III.")):
        return "dung-may"
    if nhom.startswith("IV."):
        return "khan-cap"
    if nhom.startswith(("V.", "VI.", "VII.")):
        return "khong-tai"
    if nhom.startswith(("A.", "B.")):
        return "bao-dong"
    return "khan-cap"  # Chương VIII: tình huống khẩn cấp


RE_MUC = re.compile(r"^[a-f]\)\s*(Hiện tượng|Nguyên nhân|Xử lý)\s*[:;.]?\s*(.*)$")
RE_SO = re.compile(r"^(\d{1,2})\.\s+(.*)$")
RE_GACH = re.compile(r"^[-–]\s*(.*)$")
RE_DK = re.compile(r"^(?:Nếu do (?:các )?nguyên nhân|Nếu (?:các )?nguyên nhân|(?:Các )?[Nn]guyên nhân)\s+(\d+(?:\s*(?:,|&|và|hoặc|-)\s*\d+)*)", re.I)


def gon(t: str) -> str:
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r" ([;,.:])", r"\1", t)
    t = re.sub(r"([A-Z0-9])- ([A-Z0-9])", r"\1-\2", t)
    return t.strip()


def tach_y(lines: list[str]) -> tuple[str, list[str]]:
    """Trả về (lời dẫn, các ý). Ý đánh số "1." là một ý; gạch đầu dòng là ý con của ý trước, hoặc là ý nếu chưa có ý đánh số."""
    dan, items, co_so = [], [], False
    for ln in lines:
        s, g = RE_SO.match(ln), RE_GACH.match(ln)
        if s:
            items.append(s.group(2))
            co_so = True
        elif g and co_so:
            items[-1] += "\n– " + g.group(1)
        elif g:
            items.append(g.group(1))
        elif items:
            items[-1] += " " + ln
        else:
            dan.append(ln)
    return gon(" ".join(dan)), [re.sub(r"^[.\s]+", "", "\n".join(gon(p) for p in x.split("\n"))) for x in items]


def phan(lines: list[str]) -> dict[str, list[str]]:
    out, cur = {"Hiện tượng": [], "Nguyên nhân": [], "Xử lý": []}, None
    for ln in lines:
        if re.match(r"^([\uf000-\uf8ff]|[IVX]+\.\s+NHÓM|[A-H]\.\s+NHÓM)", ln):
            break  # đầu nhóm sự cố kế tiếp lẫn vào cuối điều
        m = RE_MUC.match(ln)
        if m:
            cur = m.group(1)
            ln = m.group(2)
        if cur and ln.strip():
            out[cur].append(ln.strip())
    return out


def buoc(items: list[str]) -> list[dict]:
    res = []
    for k, t in enumerate(items, 1):
        b = {"so": k, "text": t}
        m = RE_DK.match(t)
        if m:
            b["dieuKien"] = "Nguyên nhân " + re.sub(r"\s*(,|&|và|hoặc)\s*", ", ", m.group(1)).rstrip(".").strip()
        res.append(b)
    return res


def so_ngay(bs: list[dict]) -> tuple[list[dict], list[dict], bool]:
    """Cùng quy tắc với ứng dụng: các bước trước bước có điều kiện đầu tiên là Xử lý ngay"""
    k = next((i for i, b in enumerate(bs) if b.get("dieuKien")), None)
    if k is None:
        return bs, [], False
    if any(not b.get("dieuKien") for b in bs[k + 1:]):
        return bs, [], True
    if k == 0:
        return bs, [], True
    return bs[:k], bs[k:], False


def tin_hieu(text: str) -> list[str]:
    out = []
    for s in re.findall(r"[“\"‘]([^”\"’]+)[”\"’]", text):
        s = gon(s)
        if len(s) > 3 and s.upper() != "TRIP" and s not in out:
            out.append(s)
    return out


def tu_khoa(ten: str) -> list[str]:
    kw = [m.strip() for m in re.findall(r"\(([^)]+)\)", ten) if re.search(r"\d", m) and len(m) < 30]
    for pat in (r"REG670", r"SF6", r"PLC", r"24VDC", r"FAULT STOP", r"EMERGENCY STOP", r"Jetpump"):
        kw += re.findall(pat, ten)
    return list(dict.fromkeys(kw))


def dien_bien(so_dau: int, nhom: str, ds: list[str]) -> tuple[str, list[str]]:
    """Sửa các chỗ đọc PDF bị dính: tên nhóm tràn dòng, lời dẫn "như sau:" lẫn vào danh sách"""
    if nhom.startswith("II."):
        nhom = "II. NHÓM SỰ CỐ NẶNG VỀ ĐIỆN CỦA MÁY PHÁT, MÁY BIẾN ÁP CHÍNH"
        ds = ["Máy cắt đầu cực máy phát 901 (902): cắt;", "Máy cắt trạm 271&273 (272&274); máy cắt QFB1 (QFB2): cắt;",
              "Máy cắt kích từ FCB: cắt;", "Dừng tổ máy H1 (H2)."]
    elif nhom.startswith("V."):
        nhom = "V. NHÓM SỰ CỐ BẬT CÁC MÁY CẮT: 901 (902), 271&273 (272&274)"
        ds = ds[1:]
    elif nhom.startswith("VII."):
        ds = [ds[0].split("như sau:")[1].strip()]
    elif ds and ds[0].rstrip().endswith("như sau:"):
        ds = ds[1:]
    return nhom, ds


def bang_ma_loi(lines: list[str]) -> list[str]:
    """Điều 98: bảng mã lỗi nặng kích từ nằm trước a) Hiện tượng"""
    out = []
    for ln in lines:
        m = re.match(r"^(\d+)\s+(\D.*)$", ln)
        if m:
            out.append(f"{m.group(1)} {gon(m.group(2)).replace('Compoundin g', 'Compounding')}")
    return out


def main():
    trang = pdf_text.doc_trang(sys.argv[1])
    out = []
    for d in pdf_text.tach_dieu(trang, 83, 172):
        if d.so in BO:
            continue
        lines = [ln.strip() for ln in d.van_ban.split("\n") if ln.strip()]
        # tên: dòng "Điều N:" và các dòng tràn (ngoặc chưa đóng hoặc dòng rất ngắn)
        ten = re.sub(r"^Điều\s+\d+\s*[.:]\s*", "", lines[0])
        k = 1
        while k < len(lines) and not RE_MUC.match(lines[k]) and not RE_SO.match(lines[k]) and (
                ten.count("(") > ten.count(")") or len(lines[k]) <= 12):
            ten += " " + lines[k]
            k += 1
        ten = gon(ten).rstrip(":.").strip()
        body = lines[k:]
        cut = next((i for i, ln in enumerate(body) if re.match(r"^(\d+\.\s*)?(Phụ lục|PHỤ LỤC)\s*\d", ln)), None)
        body = body[:cut]  # phần phụ lục cuối tài liệu không thuộc điều
        luu_y = []
        if d.so >= 197:  # Chương VIII: lời dẫn rồi các bước đánh số, không có a) b) c)
            dan, xl = tach_y(body)
            ht, nn = ([dan] if dan else []), []
        else:
            j = next(i for i, ln in enumerate(body) if RE_MUC.match(ln))
            if d.so == 98:
                ma = bang_ma_loi(body[:j])
                luu_y.append({"text": "Bảng mã lỗi nặng hệ thống kích từ (đều tác động Trip): " + "; ".join(ma) + ".", "boSung": False})
            p = phan(body[j:])
            dan_ht, ht = tach_y(p["Hiện tượng"])
            dan_nn, nn = tach_y(p["Nguyên nhân"])
            dan_xl, xl = tach_y(p["Xử lý"])
            if dan_ht:
                ht = [dan_ht] + ht
            if dan_nn and nn:
                luu_y.append({"text": "Nguyên nhân: " + dan_nn, "boSung": False})
            elif dan_nn:
                nn = [dan_nn]
            if dan_xl:
                xl = [dan_xl] + xl
        bs = buoc(xl)
        if d.so == 119:  # bước 5 là phần tiếp của "Nếu do nguyên nhân 2" (bản gốc tách thành mục riêng)
            bs[4]["dieuKien"] = "Nguyên nhân 2"
        ngay, tiep, khong_tach = so_ngay(bs)
        nhom, dbn = dien_bien(d.so, d.nhom, list(d.dien_bien_nhom))
        th = tin_hieu(" ".join(ht))
        if d.so == 98:
            th += [re.sub(r"^\d+\s+", "", x) for x in bang_ma_loi(body[:j])]
        out.append({
            "dieu": d.so, "ten": ten, "nhom": nhom, "muc": muc_cua(nhom), "heThong": he_thong(d.so, ten),
            "tu": d.trang_tu, "den": d.trang_den, "tinHieu": th,
            "hienTuong": ht, "nguyenNhan": nn, "xuLyNgay": ngay, "xuLyTiep": tiep, "khongTach": khong_tach,
            "dienBienNhom": dbn, "luuY": luu_y, "baoCao": [], "tuKhoa": tu_khoa(ten),
        })
    dst = Path(__file__).with_name("du_lieu_qtvh09.json")
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Đã ghi", len(out), "sự cố vào", dst.name)


if __name__ == "__main__":
    main()
