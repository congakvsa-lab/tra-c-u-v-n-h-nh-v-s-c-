"""F25 (GĐ8): AI đọc biên bản diễn tập PDF và điền sẵn một kịch bản mô phỏng.

Mã đọc chữ PDF và kiểm tra file (R14). AI trả về kịch bản theo SCHEMA (dạng danh sách cho dễ kiểm),
mã chuyển sang khung kịch bản của ứng dụng, ghi lại các ô AI không chắc (ô nền vàng ở biểu mẫu),
rồi kiểm tra theo R13. Không lưu gì: người soạn xem, sửa, rồi mới bấm Lưu.
"""
import base64
import json
import re

import pymupdf

from app import mo_phong
from app.ai_soan import LoiAI, goi_json

TRANG_TOI_DA = 30
TU_RELE = {
    "REC670": ["Trip", "Trip L1", "Trip L2", "Trip L3", "Retrip", "BFP TRBU", "TCS TC1 OP", "TCS TC2 OP", "SF6 cấp 1", "SF6 cấp 2"],
    "RED670": ["Start", "Trip", "87L"],
    "REL670": ["Start", "Trip", "21 Z1"],
    "REG670": ["Start", "Trip", "87G"],
}
MO_KHI_THUONG = {"QFB3", "QFB5", "QFB6", "QFB7", "QFB8", "QFB9", "QFB10"}


class LoiBienBan(Exception):
    """File không đọc được (không phải PDF, bản scan, quá dài): báo người dùng, không gọi AI"""


def la_tiep_dia(tb: str) -> bool:
    return bool(re.fullmatch(r"\d{3}-\d{2}", tb))


def trang_thai_thuong() -> dict[str, str]:
    """Vận hành bình thường: dao tiếp địa mở, liên lạc tự dùng và Diesel mở, còn lại đóng (giống sơ đồ ở giao diện)"""
    return {t: "mo" if la_tiep_dia(t) or t in MO_KHI_THUONG else "dong" for t in mo_phong.THIET_BI}


def doc_bien_ban(data: bytes) -> tuple[str, int]:
    """R14: chỉ nhận PDF có chữ, tối đa 30 trang. Trả về (chữ, số trang)."""
    if not data.startswith(b"%PDF"):
        raise LoiBienBan("File này không phải PDF. Chọn file PDF biên bản, hoặc file .json kịch bản.")
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as e:  # noqa: BLE001
        raise LoiBienBan("Không mở được file PDF này (file hỏng hoặc có mật khẩu).") from e
    if doc.page_count > TRANG_TOI_DA:
        raise LoiBienBan(f"Biên bản dài {doc.page_count} trang, quá {TRANG_TOI_DA} trang. Tách riêng phần diễn tập rồi thử lại.")
    trang = [p.get_text() for p in doc]
    chu = sum(len(t.strip()) for t in trang)
    if chu < 80 * max(1, doc.page_count) // 2:
        raise LoiBienBan("File này là bản scan (ảnh chụp), chưa đọc được. Dùng file PDF xuất từ Word.")
    return "\n".join(f"--- Trang {i} ---\n{t}" for i, t in enumerate(trang, 1)), doc.page_count


# ---------- Dạng trả lời của AI ----------
# Mọi trường đều bắt buộc; không có thì để chuỗi rỗng hoặc danh sách rỗng.
_S = {"type": "string"}
_TT = {"type": "string", "enum": ["dong", "mo"]}
_MF = {"type": "object", "properties": {"may": {"type": "string", "enum": ["H1", "H2"]}, "tt": {"type": "string", "enum": ["chay", "dung", "su-co"]}},
       "required": ["may", "tt"], "additionalProperties": False}
_TBTT = {"type": "object", "properties": {"tb": _S, "tt": _TT}, "required": ["tb", "tt"], "additionalProperties": False}
_MOC = {
    "type": "object",
    "properties": {
        "t": {"type": "number"},
        "co": {"type": "array", "items": {"type": "object", "properties": {"tu": _S, "co": _S}, "required": ["tu", "co"], "additionalProperties": False}},
        "canhBao": {"type": "array", "items": _S},
        "coi": {"type": "boolean"},
        "doi": {"type": "array", "items": _TBTT},
        "so": {"type": "array", "items": {"type": "object", "properties": {"ma": _S, "gt": {"type": "number"}}, "required": ["ma", "gt"], "additionalProperties": False}},
        "mayPhat": {"type": "array", "items": _MF},
        "ghiChu": _S,
    },
    "required": ["t", "co", "canhBao", "coi", "doi", "so", "mayPhat", "ghiChu"],
    "additionalProperties": False,
}
SCHEMA = {
    "type": "object",
    "properties": {
        "laBienBan": {"type": "boolean"},
        "ten": _S,
        "nhom": {"type": "integer", "enum": [1, 2, 3]},
        "nguon": _S,
        "thoiGianChuan": {"type": "number"},
        "tinhHuong": {"type": "array", "items": _S},
        "khacThuong": {"type": "array", "items": _TBTT},
        "mayPhat": {"type": "array", "items": _MF},
        "thongSo": {"type": "array", "items": {"type": "object", "properties": {"ma": _S, "ten": _S, "donVi": _S, "giaTri": {"type": "number"}},
                                               "required": ["ma", "ten", "donVi", "giaTri"], "additionalProperties": False}},
        "dienBien": {"type": "array", "items": _MOC},
        "hanhDong": {"type": "array", "items": {"type": "object", "properties": {"id": _S, "ten": _S, "ketQua": _S, "bay": {"type": "boolean"}, "ghiChu": _S},
                                                "required": ["id", "ten", "ketQua", "bay", "ghiChu"], "additionalProperties": False}},
        "truongHop": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "ten": _S, "nhomTH": _S, "nguon": _S,
                "buoc": {"type": "array", "items": {"type": "object", "properties": {
                    "hd": _S, "tb": _S, "tt": {"type": "string", "enum": ["dong", "mo", ""]}, "nguon": _S, "ghiChu": _S},
                    "required": ["hd", "tb", "tt", "nguon", "ghiChu"], "additionalProperties": False}},
                "boQuaLD": {"type": "array", "items": _S},
                "dienBien": {"type": "array", "items": _MOC},
                "ketQua": {"type": "array", "items": {"type": "object", "properties": {"hd": _S, "text": _S}, "required": ["hd", "text"], "additionalProperties": False}},
            },
            "required": ["ten", "nhomTH", "nguon", "buoc", "boQuaLD", "dienBien", "ketQua"],
            "additionalProperties": False,
        }},
    },
    "required": ["laBienBan", "ten", "nhom", "nguon", "thoiGianChuan", "tinhHuong", "khacThuong", "mayPhat", "thongSo", "dienBien", "hanhDong", "truongHop"],
    "additionalProperties": False,
}

SYSTEM = """Bạn giúp trưởng ca Phân xưởng Vận hành Nhà máy Thủy điện Đồng Nai 4 chuyển một biên bản diễn tập sự cố thành kịch bản cho phần mềm mô phỏng đào tạo. Người soạn sẽ đối chiếu với biên bản trước khi lưu, nên trung thực quan trọng hơn đầy đủ. Ô nào bạn không chắc thì vẫn điền phương án hợp lý nhất và ghi lý do vào "ghiChu" của ô đó; ô chắc chắn thì "ghiChu" là chuỗi rỗng.

Phần mềm có: sơ đồ một sợi ĐN4 (chỉ dùng đúng mã thiết bị trong danh sách được cho), 4 tủ rơ-le với các cờ được cho, ô cảnh báo, còi, đồng hồ, các nút hành động (người tập bấm theo thứ tự), và chọn nguyên nhân phán đoán. Khi tập, phần mềm bốc ngẫu nhiên một trường hợp nguyên nhân và phát diễn biến chung cùng diễn biến riêng của trường hợp đó theo số giây.

Cách điền:
- laBienBan: false nếu file không phải biên bản/tài liệu diễn tập xử lý sự cố; khi đó các danh sách để rỗng.
- ten: tên sự cố theo chủ đề diễn tập, gọn, có mã thiết bị và mã bảo vệ nếu có (ví dụ "Trip MC 271 không thành công (50BF)").
- nhom: 1 tổ máy và hệ thống phụ trợ; 2 máy biến áp và trạm 220kV; 3 tự dùng và mất điện toàn nhà máy.
- nguon: số và ngày biên bản, ví dụ "Biên bản 82/DN4_CA5 ngày 28/08/2026".
- thoiGianChuan: số phút hợp lý để xử lý xong (biên bản thường không ghi; ước lượng 10–20).
- tinhHuong: các ý của mục "Tình huống giả thiết trước khi diễn tập" nói về trạng thái thiết bị, vận hành, mỗi ý một dòng, giữ lời biên bản. Bỏ các ý về nhân sự, bố trí người trong ca.
- khacThuong: chỉ các thiết bị có trạng thái ban đầu khác vận hành bình thường (bình thường: máy cắt, dao cách ly đóng; dao tiếp địa mở; QFB3, QFB5–QFB10 mở). Thường để rỗng.
- mayPhat: trạng thái ban đầu của H1, H2 (chay = đang phát, dung = không chạy).
- thongSo: các thông số cần hiển thị, mã dạng "H1.P", "H2.P" (MW)…, giaTri là giá trị ban đầu.
- dienBien: diễn biến chung theo mục "Hiện tượng": các mốc theo giây kể từ lúc bắt đầu. Mỗi mốc: cờ rơ-le sáng (chỉ dùng tủ và tên cờ trong danh sách; cờ khác thì chọn tủ gần nhất và ghi ghiChu), cảnh báo đúng chữ hiển thị trên màn hình như biên bản ghi, coi = true ở mốc có cảnh báo đầu tiên, thiết bị tự đổi trạng thái (máy cắt bị bảo vệ cắt), thông số thay đổi (ví dụ H1.P về 0), máy phát đổi trạng thái (su-co khi tổ máy dừng sự cố). Biên bản không ghi giây nên mọi mốc đều ghi ghiChu "Biên bản không ghi giây; ước lượng".
- hanhDong: các nút hành động. Mỗi việc làm trong phần xử lý (kiểm tra, ra lệnh, thao tác tại tủ, tác động rơ le/tiếp điểm, jump hàng kẹp, chuyển khóa, nhấn nút, báo cáo, ghi nhật ký…; không tính đóng/mở thiết bị có mã trên sơ đồ) là MỘT nút riêng. Không gộp hai việc vào một nút, không bỏ sót việc nào, kể cả việc chỉ có ở một nhánh con. id ngắn không dấu (ví dụ "xac-nhan", "jump-tba2"). ten là động từ + đối tượng, TỐI ĐA 60 ký tự, bỏ tên người và chi tiết phụ (ví dụ "Jump chân 29-30 hàng kẹp TB-A2 tủ LCU1-3", "Tác động rơ le phụ KS1 tại tủ tại chỗ"). ketQua là điều người tập thấy sau khi bấm, nếu kết quả giống nhau ở mọi trường hợp; kết quả khác nhau theo trường hợp thì để rỗng ở đây và ghi vào ketQua của từng trường hợp. Dùng chung một nút cho việc giống nhau ở nhiều trường hợp.
- BẮT BUỘC thêm 2–3 bước bẫy (bay = true): thao tác sai mà người vận hành dễ làm vội trong đúng tình huống này (ví dụ cố khởi động lại tổ máy ngay, mở van khi chưa đủ điều kiện, bỏ qua bảo vệ khi chưa kiểm tra). Mọi bước bẫy ghi ghiChu "Bước bẫy do AI đề xuất, không có trong biên bản".
- truongHop: mỗi trường hợp xử lý trong biên bản (4.1, 4.2, 4.3.1…) là một trường hợp. Trong một mục mà biên bản tách nhánh ("Trường hợp … thì …; trường hợp … vẫn không được thì …") thì mỗi nhánh là một trường hợp riêng, cùng nhomTH, ten ghi rõ nhánh (ví dụ "Lỗi tín hiệu phản hồi – tác động tiếp điểm không qua bước"), buoc của nhánh sau gồm cả các bước đã làm trước đó. ten là nguyên nhân. nhomTH: các trường hợp có tín hiệu giống hệt nhau thì cùng nhomTH (ví dụ "A"), trường hợp có tín hiệu riêng thì nhomTH khác. nguon: mục biên bản. dienBien: chỉ tín hiệu riêng của trường hợp đó (ví dụ cảnh báo SF6). ketQua: kết quả riêng của nút ở trường hợp này (ví dụ kết quả kiểm tra tại chỗ khác nhau giữa các trường hợp).
- buoc: các bước đúng theo thứ tự của biên bản. Bước là nút hành động thì điền hd (tb, tt để rỗng); bước là đóng/mở thiết bị trên sơ đồ thì điền tb, tt (hd để rỗng). nguon ghi mục và số bước, ví dụ "mục 4.1, Bước 5".
- Biên bản chỉ ghi "cô lập MC X" (không ghi tên dao): diễn ra thành mở hai dao cách ly hai phía MC X, rồi đóng hai dao tiếp địa hai phía MC X, theo sơ đồ được cho; mỗi bước này ghi ghiChu nói rõ diễn ra từ câu nào. Mọi thao tác thiết bị suy ra từ lời văn (không ghi đúng mã trong biên bản) đều ghi ghiChu.
- boQuaLD: thiết bị được phép thao tác dù trái liên động trong trường hợp này (ví dụ dao cách ly hai phía máy cắt bị kẹt đóng khi đã cô lập bằng máy cắt kề bên).
- Biên bản ghi chung "H1(H2)": dựng kịch bản cho H1, ghi vào tinhHuong đúng một dòng "Áp dụng cho H1 (tương tự H2)" (ứng dụng hiện dòng này thành nhãn nhỏ).
- Đọc cả hình ảnh trong biên bản (màn hình SCADA, tủ điều khiển, sơ đồ mạch, hàng kẹp): cảnh báo, chỉ số, tên tiếp điểm, rơ le, hàng kẹp thấy trong hình thì dùng để điền cảnh báo, thông số, ten và ketQua của nút; ghi ghiChu "Lấy từ hình trang N".
- Không lấy tên người trong phần thành phần tham gia. Không thêm bước xử lý không có trong biên bản, trừ bước bẫy."""


def _sach(x) -> str:
    return x.strip() if isinstance(x, str) else ""


def _moc(m: dict) -> tuple[dict, str]:
    moc: dict = {"t": m.get("t", 0)}
    co = [c for c in m.get("co", []) if _sach(c.get("tu")) and _sach(c.get("co"))]
    if co:
        moc["co"] = co
    if m.get("canhBao"):
        moc["canhBao"] = [x for x in m["canhBao"] if _sach(x)]
    if m.get("coi"):
        moc["coi"] = True
    if m.get("doi"):
        moc["doi"] = {d["tb"]: d["tt"] for d in m["doi"] if d.get("tb") and d.get("tt")}
    if m.get("so"):
        moc["so"] = {s["ma"]: s["gt"] for s in m["so"] if s.get("ma") and "gt" in s}
    if m.get("mayPhat"):
        moc["mayPhat"] = {x["may"]: x["tt"] for x in m["mayPhat"] if x.get("may") and x.get("tt")}
    return moc, _sach(m.get("ghiChu"))


def chuyen(ai: dict) -> tuple[dict, dict[str, str], list[str]]:
    """Từ câu trả lời AI ra (kịch bản, ô cần chú ý, ghi chú khác). Khóa ô cần chú ý theo biểu mẫu:
    "moc:<i>" diễn biến chung, "hd:<id>" nút hành động, "buoc:<trường hợp>:<bước>"."""
    chu_y: dict[str, str] = {}
    khac: list[str] = []
    tt = trang_thai_thuong()
    for x in ai.get("khacThuong", []):
        if _sach(x.get("tb")):
            tt[_sach(x["tb"])] = x.get("tt") or "mo"
    dien_bien = []
    for i, m in enumerate(sorted(ai.get("dienBien", []), key=lambda m: m.get("t", 0))):
        moc, gc = _moc(m)
        dien_bien.append(moc)
        if gc:
            chu_y[f"moc:{i}"] = gc
    hanh_dong = []
    for h in ai.get("hanhDong", []):
        x = {"id": _sach(h.get("id")), "ten": _sach(h.get("ten"))}
        if _sach(h.get("ketQua")):
            x["ketQua"] = _sach(h["ketQua"])
        if h.get("bay"):
            x["bay"] = True
        hanh_dong.append(x)
        if _sach(h.get("ghiChu")):
            chu_y[f"hd:{x['id']}"] = _sach(h["ghiChu"])
        elif x.get("bay"):
            chu_y[f"hd:{x['id']}"] = "Bước bẫy do AI đề xuất, không có trong biên bản."
    truong_hop = []
    for i, th in enumerate(ai.get("truongHop", [])):
        buoc = []
        for j, b in enumerate(th.get("buoc", [])):
            if _sach(b.get("tb")):
                x = {"tb": _sach(b["tb"]), "tt": b.get("tt") or "mo"}
            else:
                x = {"hd": _sach(b.get("hd"))}
            if _sach(b.get("nguon")):
                x["nguon"] = _sach(b["nguon"])
            buoc.append(x)
            if _sach(b.get("ghiChu")):
                chu_y[f"buoc:{i}:{j}"] = _sach(b["ghiChu"])
        x = {"id": f"th{i + 1}", "ten": _sach(th.get("ten")), "nhomTH": _sach(th.get("nhomTH")) or f"N{i + 1}", "nguon": _sach(th.get("nguon")),
             "buoc": buoc, "boQuaLD": [t for t in th.get("boQuaLD", []) if _sach(t)]}
        rieng = []
        for m in th.get("dienBien", []):
            moc, gc = _moc(m)
            rieng.append(moc)
            if gc:
                khac.append(f"Trường hợp {i + 1}, diễn biến riêng ở giây {moc['t']}: {gc}")
        if rieng:
            x["dienBien"] = sorted(rieng, key=lambda m: m["t"])
        kq = {k["hd"]: _sach(k["text"]) for k in th.get("ketQua", []) if _sach(k.get("hd")) and _sach(k.get("text"))}
        if kq:
            x["ketQua"] = kq
        truong_hop.append(x)
    thong_so = [t for t in ai.get("thongSo", []) if _sach(t.get("ma"))]
    ban_dau = {"tt": tt, "so": {t["ma"]: t.get("giaTri", 0) for t in thong_so},
               "ghiChu": [g for g in (_sach(x) for x in ai.get("tinhHuong", [])) if g]}
    if ai.get("mayPhat"):
        ban_dau["mayPhat"] = {x["may"]: x["tt"] for x in ai["mayPhat"] if x.get("may") and x.get("tt")}
    kb = {"ten": _sach(ai.get("ten")), "nhom": ai.get("nhom"), "nhaMay": "DN4", "nguon": _sach(ai.get("nguon")),
          "thoiGianChuan": ai.get("thoiGianChuan") or 15, "banDau": ban_dau,
          "thongSo": [{"ma": t["ma"], "ten": _sach(t.get("ten")) or t["ma"], "donVi": _sach(t.get("donVi"))} for t in thong_so],
          "dienBien": dien_bien, "hanhDong": hanh_dong, "truongHop": truong_hop}
    return kb, chu_y, khac


TEN_DAI = 60


def kiem_tra_them(kb: dict, chu_y: dict[str, str]) -> list[str]:
    """Những chỗ AI hay làm chưa tốt: thiếu bẫy, tên nút dài, nút không dùng ở trường hợp nào."""
    khac = []
    bay = [h for h in kb["hanhDong"] if h.get("bay")]
    if len(bay) < 2:
        khac.append(f"AI chỉ đề xuất {len(bay)} bước bẫy; nên thêm cho đủ 2–3 bước (bấm Thêm hành động, đánh dấu Bẫy).")
    dung = {b.get("hd") for th in kb["truongHop"] for b in th["buoc"]}
    for h in kb["hanhDong"]:
        k = f"hd:{h['id']}"
        if len(h["ten"]) > TEN_DAI:
            chu_y[k] = ((chu_y.get(k, "") + " ").lstrip() + f"Tên dài {len(h['ten'])} ký tự, nên rút gọn để hiện đủ trên nút.").strip()
        if not h.get("bay") and h["id"] not in dung:
            chu_y[k] = ((chu_y.get(k, "") + " ").lstrip() + "Nút này không nằm trong bước nào của các trường hợp.").strip()
    return khac


def tao_tu_bien_ban(data: bytes, goi=None) -> dict:
    """Đọc PDF, gọi AI, trả {kichBan, chuY, ghiChuKhac, loi}. Không lưu gì."""
    chu, so_trang = doc_bien_ban(data)
    noi_dung = (
        f"Mã thiết bị trên sơ đồ ĐN4: {json.dumps(sorted(mo_phong.THIET_BI), ensure_ascii=False)}\n"
        "Quy ước mã: 3 chữ số là máy cắt (271–274 là 4 máy cắt mạch vòng 220kV; 901, 902 máy cắt đầu cực H1, H2; 485 máy cắt 22kV); "
        "XXX-1, -2, -3, -4, -7 là dao cách ly; XXX-14, -15, -24, -25, -34, -35, -44, -45, -38, -05, -76 là dao tiếp địa "
        "(ví dụ hai phía MC 271 là 271-1 và 271-4; tiếp địa hai phía MC 271 là 271-15 và 271-45); FCB1, FCB2 máy cắt kích từ; QFB là aptomat tự dùng.\n"
        f"Tủ rơ-le và cờ: {json.dumps(TU_RELE, ensure_ascii=False)}\n"
        f"File PDF biên bản ({so_trang} trang) gửi kèm phía trên, đọc cả chữ và hình. Chữ lấy từ file để đối chiếu:\n<bien_ban>\n{chu}\n</bien_ban>"
    )
    noi_dung_ai = [
        {"type": "document", "source": {"type": "base64", "media_type": "application/pdf", "data": base64.standard_b64encode(data).decode()}},
        {"type": "text", "text": noi_dung},
    ]
    ai = (goi or goi_json)(SYSTEM, noi_dung_ai, SCHEMA, strict=False)
    if not ai.get("laBienBan"):
        raise LoiBienBan("AI không thấy nội dung diễn tập xử lý sự cố trong file này. Kiểm tra lại file.")
    try:
        kb, chu_y, khac = chuyen(ai)
    except (KeyError, TypeError, AttributeError, ValueError):
        raise LoiAI("AI trả về kịch bản thiếu hoặc sai cấu trúc. Bấm lại để AI đọc lần nữa.")
    khac += kiem_tra_them(kb, chu_y)
    _, loi = mo_phong.chuan_hoa(kb)
    return {"kichBan": kb, "chuY": chu_y, "ghiChuKhac": khac, "loi": loi}


__all__ = ["LoiAI", "LoiBienBan", "tao_tu_bien_ban", "doc_bien_ban", "chuyen", "SCHEMA"]
