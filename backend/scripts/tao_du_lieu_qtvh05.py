"""Tạo du_lieu_qtvh05.json: 49 sự cố (Điều 52–100) của QT-VH-05, chép từ văn bản gốc.

Phần Hiện tượng / Nguyên nhân / Xử lý được tách theo các mục a), b), c)… của bản gốc.
Các bảng "Báo biến sự cố" (bị vỡ dòng khi đọc PDF) được gõ lại tay trong BANG bên dưới.
Chạy từ thư mục gốc: .venv\\Scripts\\python backend\\scripts\\tao_du_lieu_qtvh05.py <file PDF QT-VH-05>
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import pdf_text  # noqa: E402

NHOM = [
    (52, 56, "Chương V. MỤC III. ĐƯỜNG DÂY 273 - ĐẮK NÔNG 1"),
    (57, 62, "Chương V. MỤC IV. ĐƯỜNG DÂY 274 - ĐẮK NÔNG 2"),
    (63, 64, "Chương V. MỤC V. BẢO VỆ THANH CÁI TRẠM ĐỒNG NAI 3"),
    (65, 76, "Chương VI. XỬ LÝ SỰ CỐ MÁY CẮT – A. SỰ CỐ TRIP"),
    (77, 100, "Chương VI. XỬ LÝ SỰ CỐ MÁY CẮT – B. SỰ CỐ BÁO CÒI"),
]


def muc_cua(so: int) -> str:
    if 63 <= so <= 68:
        return "dung-may"  # tổ máy H1/H2 dừng
    if so <= 76:
        return "khan-cap"  # sự cố trip đường dây / máy cắt
    return "bao-dong"  # sự cố báo còi


def bien(dn3: str, dn4: str) -> str:
    return f"Báo biến sự cố tại trung tâm và LCU5 – Đồng Nai 3: {dn3}; Đồng Nai 4: {dn4}"


SF6 = "Giá trị cài đặt SF6 (Đồng Nai 3 và Đồng Nai 4): giảm thấp cấp 1: 0,65 MPa; giảm thấp cấp 2: 0,61 MPa."
CAT = " (bản gốc bị cắt chữ ở cuối ô)"

# Hiện tượng gõ lại tay cho các điều có bảng tên biến
BANG: dict[int, list[str]] = {
    52: ["Pha bị sự cố bị bật ra (cả MC 272 & 273).",
         bien("“APR1 DIFF OPERATE”, 2 hoặc 3 “APR1 TRIP L1”, “APR1 TRIP L2”, “APR1 TRIP L3”",
              "“RD11 DIFF OPERATE”, “RD11 TRIP L1” hoặc “RD11 TRIP L2” hoặc “RD11 TRIP L3” hoặc cả ba biến"),
         "Sau một thời gian pha bị sự cố sẽ tự động đóng lặp lại:\n– Nếu thành công sẽ sáng đèn AR Close tại Relay REC670;\n– Nếu không thành công, sẽ tự động bật 3 pha và sáng đèn trip L1, L2, L3 tại relay RED670, REC670. Báo còi."],
    53: ["Pha bị sự cố sẽ bị bật (MC 272 & 273);",
         bien("“APR2 IMP OPERATE”, “APR2 TRIP L1” hoặc “APR2 TRIP L2” hoặc “APR2 TRIP L3”",
              "“RD12 IMP OPERATE”, “RD12 TRIP L1” hoặc “RD12 TRIP L2” hoặc “RD12 TRIP L3” hoặc cả 2 hoặc 3 biến")
         + "\n– Báo đèn sự cố và pha sự cố tại relay REL670. Chức năng bảo vệ so lệch 87L không hoạt động hoặc sự cố nằm ngoài vùng bảo vệ so lệch 87L của relay RED670. Sau thời gian t = 1s pha bị sự cố sẽ tự động đóng lặp lại:\n– Nếu thành công sẽ sáng đèn AR Close tại Relay REC670;\n– Nếu không thành công sáng đèn trip L1, L2, L3 tại relay REL670. Báo còi."],
    54: ["Bật cả 3 pha của MC 272&273;",
         bien("“APR2 IMP OPERATE”, “APR2 TRIP L1” hoặc “APR2 TRIP L2” hoặc “APR2 TRIP L3”",
              "“RD12 IMP OPERATE”, “RD12 TRIP L1”, “RD12 TRIP L2”, “RD12 TRIP L3”"),
         "Báo đèn sự cố và pha sự cố tại relay REL670;",
         "Trip 272 &273 tại relay REL670, Báo còi;"],
    55: ["Bật MC 272 và 273;",
         bien("“APR1 DIRETIION EF O/C OPERATED”, “APR1 TRIP L1”, “APR1 TRIP L2”, “APR1 TRIP L3” hoặc “APR2 DIRETIION EF O/C OPERATED”, “APR2 TRIP L1”, “APR2 TRIP L2”, “APR2 TRIP L3”",
              "“RD11 DIRECTION EF O/C OPERATED”, “RD11 TRIP L1”, “RD11 TRIP L2”, “RD11 TRIP L3” hoặc “RD12 DIRECTION EF O/C OPERATED”, “RD12 TRIP L1”, “RD12 TRIP L2”, “RD12 TRIP L3”"),
         "Báo đèn pha sự cố tại relay RED670 hoặc REL670;"],
    56: ["Điện áp đường dây 273 tăng 121%Uđm (266.2 kV) kéo dài 1.5s hoặc điện áp tăng 160% Udm (352 kV) kéo dài 0.9s;",
         "Bật MC 272 và 273;",
         bien("“APR2 TOV TRIP”, “APR2 TRIP L1” hoặc “APR2 TRIP L2” hoặc “APR2 TRIP L3”",
              "“RD12 OVER VOLT OPERATE”, “RD12 TRIP L1” hoặc “RD12 TRIP L2” hoặc “RD12 TRIP L3”"),
         "Báo đèn và pha sự cố tại relay REL670."],
    57: ["Pha bị sự cố bị bật ra (cả MC 271 & 274);",
         bien("“APR3 DIFF OPERATE”, 2 hoặc 3 “APR3 TRIP L1”, “APR3 TRIP L2”, “APR3 TRIP L3”",
              "“RD21 DIFF OPERATE”, “RD21 TRIP L1” hoặc “RD21 TRIP L2” hoặc “RD21 TRIP L3” hoặc cả ba biến"),
         "Báo đèn sự cố và pha sự cố tại relay RED670. Sau một thời gian pha bị sự cố sẽ tự động đóng lặp lại:\n– Nếu thành công sẽ sáng đèn AR Close tại Relay REC670\n– Nếu không thành công, sẽ tự động bật 3 pha và sáng đèn trip L1, L2, L3 tại relay RED670, REC670, Báo còi."],
    58: ["Pha bị sự cố sẽ bị bật (MC 271 & 274);",
         bien("“APR4 IMP OPERATE”, “APR4 TRIP L1” hoặc “APR4 TRIP L2” hoặc “APR4 TRIP L3”",
              "“RD22 IMP OPERATE”, “RD22 TRIP L1” hoặc “RD22 TRIP L2” hoặc “RD22 TRIP L3” hoặc cả 2 hoặc 3 biến"),
         "Báo đèn sự cố và pha sự cố tại relay REL670. Chức năng bảo vệ so lệch 87L không hoạt động hoặc sự cố nằm ngoài vùng bảo vệ so lệch 87L của relay RED670. Sau thời gian t = 1s pha bị sự cố sẽ tự động đóng lặp lại:\n– Nếu thành công sẽ sáng đèn AR Close tại Relay REC670;\n– Nếu không thành công sáng đèn trip L1, L2, L3 tại relay REL670. Báo còi."],
    59: ["Bật cả 3 pha của MC 271&274.",
         bien("“APR4 IMP OPERATE”, “APR4 TRIP L1” hoặc “APR4 TRIP L2” hoặc “APR4 TRIP L3”",
              "“RD22 IMP OPERATE”, “RD22 TRIP L1”, “RD22 TRIP L2”, “RD22 TRIP L3”"),
         "Báo đèn sự cố và pha sự cố tại relay REL670.",
         "Trip 271 &274 tại relay REL670. Báo còi."],
    60: ["Bật MC 271 và 274;",
         bien("“APR3 DIRETIION EF O/C OPERATED”, “APR3 TRIP L1”, “APR3 TRIP L2”, “APR3 TRIP L3” hoặc “APR4 DIRETIION EF O/C OPERATED”, “APR4 TRIP L1”, “APR4 TRIP L2”, “APR4 TRIP L3”",
              "“RD21 DIRECTION EF O/C OPERATED”, “RD21 TRIP L1”, “RD21 TRIP L2”, “RD21 TRIP L3” hoặc “RD22 DIRECTION EF O/C OPERATED”, “RD22 TRIP L1”, “RD22 TRIP L2”, “RD22 TRIP L3”"),
         "Báo đèn pha sự cố tại relay RED670 hoặc REL670."],
    61: ["Điện áp đường dây 274 tăng 121%Uđm (266.2 kV) kéo dài 1.8s hoặc điện áp tăng 160% Udm (352 kV) kéo dài 0.1s;",
         "Bật MC 271 và 274;",
         bien("“APR4 TOV TRIP”, “APR4 TRIP L1” hoặc “APR4 TRIP L2” hoặc “APR4 TRIP L3”",
              "“RD22 OVER VOLT OPERATE”, “RD22 TRIP L1” hoặc “RD22 TRIP L2” hoặc “RD22 TRIP L3”"),
         "Báo đèn và pha sự cố tại relay REL670."],
    85: [bien("“APR1 RED670 DC FAILURE”, “APR1 DTT-CR”, “APR1 DTT-CS”, “APR1 DIFF COM FAIL”, “APR1 FUSE FAILURE” hoặc “APR1 RED670 INTERNAL FAIL”",
              "“RD11 RED670 DC FAILURE”, “RD11 DTT-CR”, “RD11 DTT-CS”, “RD11 DIFF COM FAIL”, “RD11 FUSE FAIL” hoặc “RD11 RED670 INTERNAL FAIL”"),
         "Báo còi."],
    86: [bien("“APR3 RED670 DC FAILURE”, “APR3 DTT-CR”, “APR3 DTT-CS”, “APR3 DIFF COM FAIL”, “APR3 FUSE FAILURE” hoặc “APR3 RED670 INTERNAL FAIL”",
              "“RD21 RED670 DC FAILURE”, “RD21 DTT-CR”, “RD21 DTT-CS”, “RD21 DIFF COM FAIL”, “RD21 FUSE FAIL” hoặc “RD21 RED670 INTERNAL FAIL”"),
         "Báo còi."],
    87: [bien("“APR2 REL670 DC FAILURE”, “APR2 DTT-CR”, “APR2 DTT-CS”, “APR2 IMP COM FAIL”, “APR2 FUSE FAILURE” hoặc “RD12 REL670 INTERNAL FAIL”",
              "“RD12 REL670 DC FAILURE”, “RD12 DTT-CR”, “RD12 DTT-CS”, “RD12 DIFF COM FAIL”, “RD12 FUSE FAIL” hoặc “RD12 REL670 INTERNAL FAIL”"),
         "Báo còi."],
    88: [bien("“APR4 REL670 DC FAILURE”, “APR4 DTT-CR”, “APR4 DTT-CS”, “APR4 DIFF COM FAIL”, “APR4 FUSE FAILURE” hoặc “APR4 REL670 INTERNAL FAIL”",
              "“RD22 REL670 DC FAILURE”, “RD22 DTT-CR”, “RD22 DTT-CS”, “RD22 DIFF COM FAIL”, “RD22 FUSE FAIL” hoặc “RD22 REL670 INTERNAL FAIL”"),
         "Báo còi."],
    89: [bien("“APR7 RAHL401 1 DC FAILURE” hoặc “APR7 RAHL401 1 INTERNAL FAIL”",
              "“RG1 RAHL401 DC FAILURE” hoặc “RG1 RAHL401 INTERNAL FAIL”"),
         "Báo còi."],
    90: [bien("“APR7 RAHL401 2 DC FAILURE” hoặc “APR7 RAHL401 1 INTERNAL FAIL”",
              "“RG2 RAHL401 DC FAILURE” hoặc “RG2 RAHL401 INTERNAL FAIL”"),
         "Báo còi."],
    91: [bien("“APR6 (CB23) REC670 DC FAILURE”, “APR6 (CB23) REC670 INTERNAL FAIL”, “APR6 (CB23) LINE MCB FAIL”, “APR6 (CB23) AR OFF/OR LOCK” hoặc “APR6 (CB23) FUSE FAIL”",
              "“RG2 (CB21) REC670 DC FAILURE”, “RG2 (CB21) INTERNAL FAIL”, “RG2 (CB21) LINE MCB FAIL”, “RG2 (CB21) BUS MCB FAIL”, “RG2 (CB21) AR OFF/OR LOCK”"),
         "Báo đèn: Tại REC670 của máy cắt 271 sáng đèn tương ứng;", "Báo còi."],
    92: [bien("“APR5 (CB14) REC670 DC FAILURE”, “APR5 (CB14) REC670 INTERNAL FAIL”, “APR5 (CB14) LINE MCB FAIL”, “APR5 (CB14) BUS MCB FAIL”, “APR5 (CB14) AR OFF/OR LOCK” hoặc “APR5 (CB14) FUSE FAIL”",
              "“RG1 (CB12) REC670 DC FAILURE”, “RG1 (CB12) INTERNAL FAIL”, “RG1 (CB12) LINE MCB FAIL”, “RG1 (CB12) BUS MCB FAIL”, “RG1 (CB12) AR OFF/OR LOCK” hoặc “RG1 FUSE FAIL”"),
         "Báo đèn: Tại REC670 của máy cắt 272 sáng đèn tương ứng.", "Báo còi."],
    93: [bien("“APR5 (CB13) REC670 DC FAILURE”, “APR5 (CB13) REC670 INTERNAL FAIL”, “APR5 (CB13) LINE MCB FAIL”, “APR5 (CB13) BUS MCB FAIL”, “APR5 (CB13) AR OFF/OR LOCK” hoặc “APR5 (CB13) FUSE FAIL”",
              "“RG1 (CB11) REC670 DC FAILURE”, “RG1 (CB11) INTERNAL FAIL”, “RG1 (CB11) LINE MCB FAIL”, “RG1 (CB11) BUS MCB FAIL”, “RG1…" + CAT),
         "Báo đèn: Tại REC670 của máy cắt 273 sáng đèn tương ứng;", "Báo còi."],
    94: [bien("“APR6 (CB24) REC670 DC FAILURE”, “APR6 (CB24) REC670 INTERNAL FAIL”, “APR6 (CB24) LINE MCB FAIL”, “APR6 (CB24) BUS MCB FAIL”, “APR6 (CB24) AR OFF/OR LOCK” hoặc “APR6 (CB24) FUSE FAIL”",
              "“RG2 (CB22) REC670 DC FAILURE”, “RG2 (CB22) INTERNAL FAIL”, “RG2 (CB22) LINE MCB FAIL”, “RG2 (CB22) BUS MCB FAIL”, “RG2 (CB22)…" + CAT),
         "Báo đèn: Tại relay REC670 của máy cắt 274 sáng đèn tương ứng;", "Báo còi."],
}


def _nhe(cb3: str, cb4: str, t2_dn3: str = "T2 voltage failure") -> list[str]:
    def cot(cb, t2):
        return (f"“({cb}) Motor failure pole 1”, “({cb}) Motor failure pole 2” hoặc “({cb}) Motor failure pole 3”; "
                f"“({cb}) AC voltage failure”, “({cb}) T1 voltage failure”, “({cb}) {t2}”; “({cb}) Excess operation of motor”")
    return [bien(cot(cb3, t2_dn3), cot(cb4, "T1 voltage failure")), "Báo còi."]


BANG[95] = _nhe("CB23", "CB21", "T2 voltage faire")
BANG[96] = _nhe("CB14", "CB12")
BANG[97] = _nhe("CB13", "CB11")
BANG[98] = _nhe("CB24", "CB22")

# Tín hiệu chính để tìm nhanh (tên biến trong bảng / trong ngoặc kép)
TIN_HIEU_THEM = {
    62: ["APR7 STUB LINE 2 OPERATE"],
}

RE_MUC = re.compile(r"^([a-f])\)\s*(.*)$")
RE_GACH = re.compile(r"^[–-]\s*(.*)$")


def sach(text: str) -> list[str]:
    return [ln.strip() for ln in text.split("\n") if ln.strip()]


def tach_muc(lines: list[str]) -> tuple[str, list[str]]:
    """Trả về (lời dẫn trước mục a, danh sách mục). Dòng gạch đầu dòng ghép vào mục trước, xuống dòng."""
    dan, items = [], []
    for ln in lines:
        m = RE_MUC.match(ln)
        g = RE_GACH.match(ln)
        if m:
            items.append(m.group(2))
        elif g and items:
            items[-1] += "\n– " + g.group(1)
        elif g and not items:
            dan.append(g.group(1))
        elif items:
            items[-1] += " " + ln
        else:
            dan.append(ln)
    items = [re.sub(r"(\d)- (\d)", r"\1-\2", re.sub(r"\s+([;,.:])", r"\1", re.sub(r"[ \t]+", " ", x))).strip() for x in items]
    return " ".join(dan).strip(), items


def phan(vb: str) -> dict[str, list[str]]:
    lines = sach(vb)[1:]  # bỏ dòng "Điều N: tên"
    out, cur = {"ht": [], "nn": [], "xl": []}, None
    for ln in lines:
        if re.match(r"^1\.\s*Hiện tượng", ln):
            cur = "ht"; ln = ln.split(":", 1)[1] if ":" in ln else ""
        elif re.match(r"^2\.\s*Nguyên nhân", ln):
            cur = "nn"; ln = ln.split(":", 1)[1] if ":" in ln else ""
        elif re.match(r"^3\.\s*Xử lý", ln):
            cur = "xl"; ln = ln.split(":", 1)[1] if ":" in ln else ""
        elif re.match(r"^(MỤC [IVX]+\.|Chương [IVX]+|[AB]\. SỰ CỐ|XỬ LÝ SỰ CỐ MÁY CẮT)", ln):
            continue
        if ln.startswith("PHỤ LỤC"):
            break
        if cur and ln.strip():
            out[cur].append(ln.strip())
    return out


RE_DK = re.compile(r"^(?:Nếu do nguyên nhân|Nguyên nhân)\s+(\d+(?:\s*(?:,|&|và)\s*\d+)*)", re.I)


def buoc(items: list[str]) -> list[dict]:
    res = []
    for k, t in enumerate(items, 1):
        b = {"so": k, "text": t}
        m = RE_DK.match(t)
        if m:
            b["dieuKien"] = "Nguyên nhân " + re.sub(r"\s+", " ", m.group(1)).strip()
        res.append(b)
    return res


def tin_hieu(hien_tuong: list[str]) -> list[str]:
    out = []
    for t in hien_tuong:
        for s in re.findall(r"“([^”]+)”", t):
            s = re.sub(r"\s+", " ", s).strip()
            if s and s not in out and len(s) > 3 and s.lower() != "trip":
                out.append(s)
    return out


def tu_khoa(ten: str) -> list[str]:
    kw = [m.strip() for m in re.findall(r"\(([^)]+)\)", ten)]
    for pat in (r"đường dây 27\d", r"MC 27\d", r"[Mm]áy cắt 27\d", r"thanh cái C2\d", r"SF6", r"RE[CDL]670", r"RAHL401", r"DC 220V", r"đo lường"):
        kw += re.findall(pat, ten)
    return list(dict.fromkeys(kw))


def main():
    pdf = sys.argv[1]
    trang = pdf_text.doc_trang(pdf)
    ds = [d for d in pdf_text.tach_dieu(trang, 25, 74) if 52 <= d.so <= 100]
    assert len(ds) == 49, len(ds)
    out = []
    for d in ds:
        p = phan(d.van_ban)
        dan_ht, ht = tach_muc(p["ht"])
        dan_nn, nn = tach_muc(p["nn"])
        dan_xl, xl = tach_muc(p["xl"])
        if d.so in BANG:
            ht = BANG[d.so]
        elif 73 <= d.so <= 76:
            ht[1] += "\n– " + SF6
            ht = [re.sub(r"\n– Giá trị cài đặt SF6\s*:.*?0,61 0,61", "", x) for x in ht]
        luu_y = []
        if not nn and dan_nn:
            nn = [dan_nn]
        elif dan_nn:
            luu_y.append({"text": "Nguyên nhân: " + dan_nn, "boSung": False})
        if not ht and dan_ht:
            ht = [dan_ht]
        if not xl and dan_xl:
            xl = [dan_xl]
        ten = re.sub(r"\s+", " ", d.ten).strip().rstrip(".")
        if d.so in (55, 60):
            ten += " 273" if d.so == 55 else " 274"
        if d.so == 64:
            ten += " 3"
        den = 63 if d.so == 100 else d.trang_den
        out.append({
            "dieu": d.so, "ten": ten,
            "nhom": next(n for a, b, n in NHOM if a <= d.so <= b),
            "muc": muc_cua(d.so), "tu": d.trang_tu, "den": den,
            "tinHieu": list(dict.fromkeys(tin_hieu(ht) + TIN_HIEU_THEM.get(d.so, []))),
            "hienTuong": ht, "nguyenNhan": nn, "xuLyNgay": buoc(xl), "xuLyTiep": [],
            "khongTach": True, "dienBienNhom": [], "luuY": luu_y, "baoCao": [],
            "tuKhoa": tu_khoa(ten),
        })
    dst = Path(__file__).with_name("du_lieu_qtvh05.json")
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print("Đã ghi", len(out), "sự cố vào", dst.name)


if __name__ == "__main__":
    main()
