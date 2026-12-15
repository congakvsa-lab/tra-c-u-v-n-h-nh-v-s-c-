"""F8: AI đọc quy trình PDF và soạn nháp từng sự cố.

Mã tách điều, trang, nhóm và đoạn diễn biến của nhóm (chắc chắn, không cần AI).
AI chỉ sắp xếp chữ của từng điều vào các mục, kèm đoạn nguyên văn làm nguồn cho từng dòng.
"""
import json
import logging
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from typing import Callable

import anthropic
from sqlalchemy import select

from app import logic
from app.database import PDF_DIR, SessionLocal
from app.models import HeThong, LanSoan, SuCo, TaiLieu
from app.pdf_text import Dieu, doc_trang, tach_dieu

log = logging.getLogger(__name__)
SONG_SONG = 4  # số điều soạn cùng lúc


class LoiAI(Exception):
    """Lỗi gọi AI; dung_ca_luot=True thì dừng cả lượt (sai khóa, hết tiền)"""

    def __init__(self, message: str, dung_ca_luot: bool = False):
        super().__init__(message)
        self.message, self.dung_ca_luot = message, dung_ca_luot


_DONG = {
    "type": "object",
    "properties": {"text": {"type": "string"}, "nguon": {"type": "string"}},
    "required": ["text", "nguon"],
    "additionalProperties": False,
}
_DS = {"type": "array", "items": _DONG}
SCHEMA = {
    "type": "object",
    "properties": {
        "la_su_co": {"type": "boolean"},
        "ten": {"type": "string"},
        "muc": {"type": "string", "enum": ["dung-may", "khong-tai", "bao-dong", "khan-cap"]},
        "he_thong": {"type": "array", "items": {"type": "string"}},
        "tin_hieu": _DS,
        "hien_tuong": _DS,
        "nguyen_nhan": _DS,
        "buoc": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "so": {"type": "integer"},
                    "text": {"type": "string"},
                    "dieu_kien": {"type": "string"},
                    "nguon": {"type": "string"},
                },
                "required": ["so", "text", "dieu_kien", "nguon"],
                "additionalProperties": False,
            },
        },
        "luu_y": _DS,
        "bao_cao": _DS,
        "tu_khoa": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["la_su_co", "ten", "muc", "he_thong", "tin_hieu", "hien_tuong", "nguyen_nhan", "buoc", "luu_y", "bao_cao", "tu_khoa"],
    "additionalProperties": False,
}

SYSTEM = """Bạn giúp người biên soạn chuyển một điều trong quy trình xử lý sự cố của nhà máy thủy điện thành dữ liệu tra cứu cho nhân viên vận hành. Bản nháp sẽ được người biên soạn đối chiếu với bản gốc trước khi dùng, nên độ trung thực quan trọng hơn sự gọn gàng.

Nguyên tắc:
- Chỉ dùng chữ có trong đoạn quy trình được gửi. Không thêm, không suy diễn, không sửa chính tả. Mục nào bản gốc không có thì để danh sách rỗng.
- Mỗi dòng có "nguon": chép nguyên văn một đoạn liền mạch trong bản gốc làm căn cứ cho dòng đó (có thể ngắn hơn dòng nếu dòng ghép từ nhiều chỗ; khi đó chọn đoạn chứa phần chính). Không đổi chữ, số, dấu câu trong "nguon".
- la_su_co: false nếu điều này không mô tả một sự cố hay tình huống cần xử lý (ví dụ điều chỉ nêu định nghĩa). Khi false, các danh sách để rỗng.
- ten: tên điều, giữ nguyên văn (bỏ chữ "Điều N:").
- tin_hieu: mỗi tín hiệu báo động một dòng, giữ nguyên chữ hiển thị trên màn hình/tủ (ví dụ "U1(2) THRBRG PAD 1 (2, 3, 4) TEMP HIGH", "GCB TRIP"), và mã bảo vệ trong tên (ví dụ "87G"). Nếu điều có bảng mã lỗi bị vỡ thành từng dòng, ghép lại thành từng mã lỗi kèm chữ mô tả, ví dụ "5 Loss of exc. trip".
- hien_tuong, nguyen_nhan: theo đúng danh sách đánh số của bản gốc, mỗi mục một dòng, bỏ số thứ tự ở đầu, nối các dòng bị ngắt.
- buoc: mọi bước xử lý đánh số, đúng thứ tự và đúng số bước như bản gốc; "so" là số bước gốc. Lời bước giữ nguyên văn; riêng bước bắt đầu bằng điều kiện kiểu "Nếu do nguyên nhân 1:" thì bỏ cụm điều kiện ấy khỏi lời và ghi vào "dieu_kien". dieu_kien viết dạng "Nguyên nhân 1" hoặc "Nguyên nhân 4, 5, 6" khi điều kiện là số nguyên nhân; nếu là điều kiện khác thì ghi ngắn gọn bằng chữ của bản gốc (ví dụ "Nghẹt van", "Sự cố từ hệ thống điện"). Bước làm cho mọi trường hợp thì dieu_kien là chuỗi rỗng.
- luu_y: chỉ các lưu ý an toàn có ghi trong bản gốc (ví dụ "Lưu ý:", "Chú ý:"); không có thì để rỗng.
- bao_cao: những người/đơn vị phải báo trong các bước xử lý, theo thứ tự xuất hiện đầu tiên, không lặp lại, viết như bản gốc (ví dụ "Điều độ viên Quốc gia", "Lãnh đạo PXVH", "Lãnh đạo P KTAT", "Lãnh đạo Genco1"); nguon là đoạn có tên đó.
- muc: "dung-may" nếu tổ máy dừng (nhóm sự cố nặng); "khong-tai" nếu tổ máy về không tải (NOLOAD, NOVOLT) hoặc cắt máy cắt đầu cực mà tổ máy không dừng; "bao-dong" nếu chỉ báo động, tổ máy vẫn vận hành; "khan-cap" cho nhóm sự cố khẩn cấp và các tình huống khẩn cấp toàn nhà máy.
- he_thong: chọn một hoặc nhiều tên trong danh mục được cho, đúng chữ trong danh mục.
- tu_khoa: 2–5 cụm từ người vận hành hay gõ khi tìm (tiếng Việt, có thể kèm tiếng Anh trên màn hình), ví dụ "mất kích từ", "loss of excitation"."""


def _client() -> anthropic.Anthropic:
    return anthropic.Anthropic(max_retries=3, timeout=600)


def _model() -> str:
    m = (os.getenv("ANTHROPIC_MODEL") or "").strip()
    if not m:
        raise LoiAI("Chưa đặt tên model AI (ANTHROPIC_MODEL) trong file .env.", True)
    return m


def goi_ai(dieu: Dieu, ds_he_thong: list[str]) -> dict:
    """Gửi chữ một điều cho AI, nhận bản nháp theo SCHEMA"""
    model = _model()
    noi_dung = (
        f"Danh mục hệ thống: {json.dumps(ds_he_thong, ensure_ascii=False)}\n"
        f"Chương: {dieu.chuong}. Nhóm: {dieu.nhom or '(không có)'}\n"
        f"Bản gốc (trang {dieu.trang_tu}–{dieu.trang_den}):\n<quy_trinh>\n{dieu.van_ban}\n</quy_trinh>"
    )
    return goi_json(SYSTEM, noi_dung, SCHEMA, model=model)


def doc_json(text: str) -> dict:
    """Lấy đối tượng JSON từ chữ AI trả về (bỏ ``` bọc ngoài, chữ thừa trước/sau)."""
    t = text.strip()
    a, b = t.find("{"), t.rfind("}")
    if a < 0 or b < a:
        raise LoiAI("AI trả về dữ liệu không đọc được.")
    try:
        x = json.loads(t[a:b + 1])
    except json.JSONDecodeError:
        raise LoiAI("AI trả về dữ liệu không đọc được.")
    if not isinstance(x, dict):
        raise LoiAI("AI trả về dữ liệu không đọc được.")
    return x


def goi_json(system: str, noi_dung: str | list, schema: dict, model: str | None = None, max_tokens: int = 32000,
             effort: str = "medium", strict: bool = True) -> dict:
    """Gọi AI một lần, nhận JSON đúng schema. Mọi lỗi đổi thành LoiAI bằng tiếng Việt.
    strict=False: khuôn quá lớn cho chế độ ép khuôn của dịch vụ AI, nên ghi khuôn vào lời dặn và
    người gọi tự kiểm tra kết quả."""
    model = model or _model()
    out: dict = {"effort": effort}
    if strict:
        out["format"] = {"type": "json_schema", "schema": schema}
    else:
        system += ("\n\nChỉ trả lời bằng đúng một đối tượng JSON, không thêm chữ nào khác, không bọc trong ```. "
                   "Đối tượng phải theo JSON Schema sau (đủ mọi trường bắt buộc, đúng kiểu):\n"
                   + json.dumps(schema, ensure_ascii=False))
    kw = dict(
        model=model,
        max_tokens=max_tokens,
        system=[{"type": "text", "text": system, "cache_control": {"type": "ephemeral"}}],
        messages=[{"role": "user", "content": noi_dung}],
        output_config=out,
    )
    try:
        client = _client()
        # Model bị từ chối vì bộ lọc an toàn thì máy chủ tự chạy lại trên model dự phòng
        if model.startswith(("claude-opus-5", "claude-fable-5", "claude-sonnet-5-5")):
            with client.beta.messages.stream(betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kw) as st:
                msg = st.get_final_message()
        else:
            with client.messages.stream(**kw) as st:
                msg = st.get_final_message()
    except anthropic.AuthenticationError:
        raise LoiAI("Khóa AI (ANTHROPIC_API_KEY) trong file .env không đúng hoặc chưa có.", True)
    except anthropic.PermissionDeniedError:
        raise LoiAI("Khóa AI không có quyền dùng model này.", True)
    except anthropic.NotFoundError:
        raise LoiAI(f"Không tìm thấy model AI '{model}'. Kiểm tra ANTHROPIC_MODEL trong .env.", True)
    except anthropic.RateLimitError:
        raise LoiAI("AI đang quá tải (gọi quá nhiều). Thử lại sau ít phút.")
    except anthropic.BadRequestError as e:
        if "credit" in str(e).lower() or "billing" in str(e).lower():
            raise LoiAI("Tài khoản AI đã hết tiền. Nạp thêm rồi chạy lại; các điều đã soạn vẫn được giữ.", True)
        raise LoiAI(f"AI từ chối yêu cầu: {e.message}")
    except anthropic.APIConnectionError:
        raise LoiAI("Không kết nối được dịch vụ AI. Kiểm tra mạng Internet của máy chủ.", True)
    except anthropic.APIStatusError as e:
        raise LoiAI(f"Dịch vụ AI báo lỗi ({e.status_code}). Thử lại sau.")
    except TypeError as e:  # thiếu khóa: SDK báo không có thông tin xác thực
        raise LoiAI("Chưa có khóa AI (ANTHROPIC_API_KEY) trong file .env.", True) from e
    if msg.stop_reason == "refusal":
        raise LoiAI("AI từ chối yêu cầu này (bộ lọc an toàn).")
    if msg.stop_reason == "max_tokens":
        raise LoiAI("Câu trả lời của AI quá dài, bị cắt.")
    text = next((b.text for b in msg.content if b.type == "text"), "")
    return doc_json(text)


def _dong(ds: list[dict], nguon: dict) -> list[str]:
    out = []
    for x in ds:
        t = (x.get("text") or "").strip()
        if t:
            out.append(t)
            if x.get("nguon", "").strip():
                nguon[t] = x["nguon"].strip()
    return out


def _so_ngay(buoc: list[dict]) -> tuple[list[dict], list[dict], bool]:
    """Chia Xử lý ngay / tiếp theo theo quy tắc của đặc tả"""
    k = next((i for i, b in enumerate(buoc) if b.get("dieuKien")), None)
    if k is None:
        return buoc, [], False
    khong_tach = any(not b.get("dieuKien") for b in buoc[k + 1:])
    return (buoc, [], True) if khong_tach else (buoc[:k], buoc[k:], False)


def tao_ban_nhap(tl: TaiLieu, dieu: Dieu, ai: dict, he_thong: dict[str, HeThong], chu_trang: str) -> SuCo:
    """Chuyển câu trả lời của AI thành bản nháp sự cố"""
    nguon: dict[str, str] = {}
    buoc = []
    for b in ai.get("buoc", []):
        t = (b.get("text") or "").strip()
        if not t:
            continue
        buoc.append({"so": b.get("so") or len(buoc) + 1, "text": t, **({"dieuKien": b["dieu_kien"].strip()} if (b.get("dieu_kien") or "").strip() else {})})
        if (b.get("nguon") or "").strip():
            nguon[t] = b["nguon"].strip()
    gon = [logic.bo_lap_dieu_kien(b) for b in buoc]  # bỏ "Nếu do nguyên nhân N:" lặp lại nhãn
    for cu, moi in zip(buoc, gon):
        if cu["text"] != moi["text"] and cu["text"] in nguon:
            nguon[moi["text"]] = nguon.pop(cu["text"])
    buoc = gon
    ngay, tiep, khong_tach = _so_ngay(buoc)
    dien_bien = list(dieu.dien_bien_nhom)
    return SuCo(
        tai_lieu_id=tl.id, dieu=dieu.so, ten=(ai.get("ten") or dieu.ten).strip(), nhom=dieu.nhom,
        muc=ai.get("muc"), he_thong=[he_thong[n] for n in ai.get("he_thong", []) if n in he_thong],
        trang_tu=dieu.trang_tu, trang_den=dieu.trang_den,
        tin_hieu=_dong(ai.get("tin_hieu", []), nguon), hien_tuong=_dong(ai.get("hien_tuong", []), nguon),
        nguyen_nhan=_dong(ai.get("nguyen_nhan", []), nguon),
        xu_ly_ngay=ngay, xu_ly_tiep=tiep, khong_tach=khong_tach, dien_bien_nhom=dien_bien,
        luu_y=[{"text": t, "boSung": False} for t in _dong(ai.get("luu_y", []), nguon)],
        bao_cao=_dong(ai.get("bao_cao", []), nguon),
        tu_khoa=logic.gop_tu_khoa([t.strip() for t in ai.get("tu_khoa", []) if t.strip()], ai.get("ten") or dieu.ten),
        trang_thai="nhap", do_ai=True, nguon=nguon, da_soat=[], so_buoc_goc=dieu.so_buoc_goc,
        van_ban_goc="\n".join(dien_bien) + "\n" + dieu.nhom + "\n" + dieu.van_ban, chu_trang=chu_trang,
        sua_luc=logic.now(),
    )


# Hàm gọi AI; test thay bằng câu trả lời lưu sẵn
GoiAI = Callable[[Dieu, list[str]], dict]


def chay_lan_soan(lan_id: int, goi: GoiAI | None = None) -> None:
    """Soạn lần lượt mọi điều trong khoảng trang; mỗi điều xong là lưu ngay"""
    goi = goi or goi_ai
    with SessionLocal() as db:
        lan = db.get(LanSoan, lan_id)
        tl = db.get(TaiLieu, lan.tai_lieu_id)
        try:
            trang = doc_trang(PDF_DIR / tl.file_pdf)
            ds = tach_dieu(trang, lan.trang_tu, lan.trang_den)
        except Exception as e:  # noqa: BLE001
            log.exception("Đọc PDF lỗi")
            lan.trang_thai, lan.loi, lan.ket_thuc = "loi", f"Không đọc được chữ trong file PDF: {e}", datetime.now()
            db.commit()
            return
        tl_id = tl.id
        he = {h.ten: h for h in db.scalars(select(HeThong))}
        da_co = set(db.scalars(select(SuCo.dieu).where(SuCo.tai_lieu_id == tl.id)))
        kq = {"soan": [], "da_co": sorted(d.so for d in ds if d.so in da_co), "khong_phai_su_co": [], "bo_sot": [],
              "tim_thay": [d.so for d in ds]}
        # Số điều bị nhảy cóc (có thể do tách chữ sót) cũng báo là bỏ sót
        so = [d.so for d in ds]
        for a, b in zip(so, so[1:]):
            for n in range(a + 1, b):
                kq["bo_sot"].append({"dieu": n, "ly_do": "Không tìm thấy điều này trong chữ của PDF"})
        can = [d for d in ds if d.so not in da_co]
        lan.tong, lan.ket_qua = len(can), kq
        db.commit()

    khoa = threading.Lock()
    dung = threading.Event()
    loi_chung: list[str] = []
    dem = [0]

    def xong_mot():
        """Gọi khi đang giữ khoa: tăng đếm và lưu tiến độ"""
        dem[0] += 1
        _tien_do(lan_id, json.loads(json.dumps(kq)), dem[0])

    def mot(d: Dieu):
        if dung.is_set():
            with khoa:
                kq["bo_sot"].append({"dieu": d.so, "ly_do": "Chưa soạn vì lượt soạn đã dừng"})
                xong_mot()
            return
        try:
            ai = goi(d, list(he))
        except LoiAI as e:
            with khoa:
                kq["bo_sot"].append({"dieu": d.so, "ly_do": e.message})
                if e.dung_ca_luot and not dung.is_set():
                    dung.set()
                    loi_chung.append(e.message)
                xong_mot()
            return
        except Exception as e:  # noqa: BLE001
            log.exception("Soạn điều %s lỗi", d.so)
            with khoa:
                kq["bo_sot"].append({"dieu": d.so, "ly_do": f"Lỗi khi soạn: {e}"})
                xong_mot()
            return
        with khoa:
            try:
                with SessionLocal() as db:
                    if not ai.get("la_su_co", True):
                        kq["khong_phai_su_co"].append(d.so)
                    elif db.scalar(select(SuCo.id).where(SuCo.tai_lieu_id == tl_id, SuCo.dieu == d.so)):
                        kq["da_co"].append(d.so)
                    else:
                        chu = "\n".join(trang[p - 1] for p in range(d.trang_tu, d.trang_den + 1))
                        he_db = {h.ten: h for h in db.scalars(select(HeThong))}
                        db.add(tao_ban_nhap(db.get(TaiLieu, tl_id), d, ai, he_db, chu))
                        db.commit()
                        kq["soan"].append(d.so)
            except Exception as e:  # noqa: BLE001
                log.exception("Lưu điều %s lỗi", d.so)
                kq["bo_sot"].append({"dieu": d.so, "ly_do": f"Lỗi khi lưu bản nháp: {e}"})
            xong_mot()

    with ThreadPoolExecutor(SONG_SONG) as ex:
        list(ex.map(mot, can))

    with SessionLocal() as db:
        lan = db.get(LanSoan, lan_id)
        for k in ("soan", "da_co", "khong_phai_su_co"):
            kq[k] = sorted(set(kq[k]))
        kq["bo_sot"].sort(key=lambda x: x["dieu"])
        lan.ket_qua = dict(kq)
        lan.da_xu_ly = lan.tong
        lan.trang_thai = "loi" if loi_chung else "xong"
        lan.loi = loi_chung[0] if loi_chung else None
        lan.ket_thuc = datetime.now()
        if kq["soan"]:
            logic.danh_dau_cap_nhat(db)
        db.commit()


def _tien_do(lan_id: int, kq: dict, da_xu_ly: int) -> None:
    with SessionLocal() as db:
        lan = db.get(LanSoan, lan_id)
        lan.da_xu_ly, lan.ket_qua = da_xu_ly, kq
        db.commit()


def bat_dau(lan_id: int) -> None:
    """Chạy lượt soạn ở luồng nền"""
    threading.Thread(target=chay_lan_soan, args=(lan_id,), daemon=True).start()
