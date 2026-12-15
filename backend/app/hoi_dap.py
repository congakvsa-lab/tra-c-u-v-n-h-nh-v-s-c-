"""Hỏi đáp (GĐ9, F27, R15): AI trả lời chỉ từ dữ liệu của ứng dụng, có số nguồn.

Hai bước vì dữ liệu quá nhiều để gửi hết mỗi câu:
1. Gửi danh mục ngắn (mã + tên của mọi sự cố đã duyệt, báo cáo, thiết bị liên động, kịch bản); AI chọn mục cần đọc.
   Danh mục để trong phần lời dặn nên được AI nhớ tạm giữa các câu, đỡ tốn tiền.
2. Gửi nội dung đầy đủ các mục đã chọn, đánh số [1], [2]…; AI viết câu trả lời có số nguồn.
Không lưu câu hỏi, câu trả lời. Đếm số câu mỗi ngày trong bảng cài đặt.
"""
from __future__ import annotations

from datetime import date
from typing import Callable

from sqlalchemy import select
from sqlalchemy.orm import Session

from app import logic
from app.ai_soan import LoiAI, goi_json
from app.models import BaoCao, KichBanMoPhong, LienDong, SuCo

TOI_DA_MAC_DINH = 200
DAI_TOI_DA = 1000  # ký tự một câu hỏi
CHON_TOI_DA = 8
BAO_CAO_KY_TU = 6000  # mỗi báo cáo chỉ gửi phần đầu
TEN_BANG = {"tram-220": "Trạm 220kV", "tu-dung": "Tự dùng"}


class HetLuot(Exception):
    pass


# ---------- Giới hạn mỗi ngày ----------

def toi_da(db: Session) -> int:
    return int(logic.get_cd(db, "hoi_dap_toi_da", str(TOI_DA_MAC_DINH)))


def da_hoi(db: Session) -> int:
    hom_nay = date.today().isoformat()
    if logic.get_cd(db, "hoi_dap_ngay") != hom_nay:
        return 0
    return int(logic.get_cd(db, "hoi_dap_dem", "0"))


def con_lai(db: Session) -> int:
    return max(0, toi_da(db) - da_hoi(db))


def tinh_mot_cau(db: Session) -> None:
    """Trừ một lượt; hết lượt thì báo. Lượt mới bắt đầu lúc 0 giờ (giờ máy chủ)."""
    if con_lai(db) <= 0:
        raise HetLuot(f"Đã hết số câu hỏi hôm nay ({toi_da(db)} câu). Mai hỏi tiếp, hoặc dùng ô Tra cứu.")
    n = da_hoi(db) + 1
    logic.set_cd(db, "hoi_dap_ngay", date.today().isoformat())
    logic.set_cd(db, "hoi_dap_dem", str(n))
    db.commit()


# ---------- Dữ liệu nguồn ----------

def _chu(x) -> str:
    if isinstance(x, dict):
        so = x.get("so")
        t = x.get("text") or ""
        dk = x.get("dieuKien") or ""
        return f"{so}. {t}" + (f" (khi: {dk})" if dk else "") if so else t
    return str(x)


def _ds(tieu_de: str, ds: list) -> str:
    ds = [d for d in (_chu(x).strip() for x in ds or []) if d]
    return f"{tieu_de}:\n" + "\n".join(f"- {d}" for d in ds) if ds else ""


def nguon_tat_ca(db: Session) -> dict[str, dict]:
    """Mọi mục có thể dùng làm nguồn: mã -> {nhan, ngan (dòng danh mục), day_du (nội dung), mo (để giao diện mở)}"""
    out: dict[str, dict] = {}
    for s in db.scalars(select(SuCo).where(SuCo.trang_thai == "da-duyet").order_by(SuCo.tai_lieu_id, SuCo.dieu)):
        tl = s.tai_lieu.ma_hieu if s.tai_lieu else ""
        he = ", ".join(h.ten for h in s.he_thong)
        nhan = f"Điều {s.dieu} – {tl}: {s.ten}"
        goi_y = "; ".join([*(s.tu_khoa or [])[:4], *(s.tin_hieu or [])[:3]])
        day_du = "\n".join(x for x in [
            f"Sự cố {nhan}", f"Hệ thống: {he}" if he else "", f"Mức: {s.muc}" if s.muc else "",
            _ds("Tín hiệu", s.tin_hieu), _ds("Hiện tượng", s.hien_tuong), _ds("Nguyên nhân", s.nguyen_nhan),
            _ds("Xử lý ngay", s.xu_ly_ngay), _ds("Xử lý tiếp theo", s.xu_ly_tiep), _ds("Diễn biến theo nhóm", s.dien_bien_nhom),
            _ds("Lưu ý", s.luu_y),
        ] if x)
        out[f"sc:{s.id}"] = {"nhan": nhan, "ngan": f"{nhan} | {he} | {goi_y}", "day_du": day_du, "mo": {"loai": "su-co", "id": s.id}}
    for b in db.scalars(select(BaoCao).order_by(BaoCao.id)):
        ngay = b.ngay_xay_ra or b.ngay_bao_cao
        nhan = f"Báo cáo {ngay.strftime('%d/%m/%Y') + ' – ' if ngay else ''}{b.ten}"
        day_du = "\n".join(x for x in [
            nhan, f"Thiết bị: {b.thiet_bi}" if b.thiet_bi else "", f"Số: {b.so_van_ban}" if b.so_van_ban else "",
            (b.noi_dung or "")[:BAO_CAO_KY_TU] or "(Báo cáo không có chữ đọc được)",
        ] if x)
        out[f"bc:{b.id}"] = {"nhan": nhan, "ngan": f"{nhan} | {b.thiet_bi or ''}", "day_du": day_du, "mo": {"loai": "bao-cao", "id": b.id}}
    nhom: dict[tuple[str, str], list[LienDong]] = {}
    for d in db.scalars(select(LienDong).order_by(LienDong.bang, LienDong.thu_tu, LienDong.id)):
        nhom.setdefault((d.bang, d.thiet_bi), []).append(d)
    for (bang, tb), ds in nhom.items():
        nhan = f"Liên động {tb} – {TEN_BANG.get(bang, bang)}"
        dong = []
        for d in ds:
            dk = "; ".join(d.dieu_kien or []) or "không có điều kiện liên động"
            dong.append(f"- {d.thao_tac}: {dk}" + (f" (ghi chú: {d.ghi_chu})" if d.ghi_chu else ""))
        day_du = f"{nhan}. Điều kiện để thao tác (dạng 'thiết bị: trạng thái phải có'):\n" + "\n".join(dong)
        out[f"ld:{bang}:{tb}"] = {"nhan": nhan, "ngan": nhan, "day_du": day_du, "mo": {"loai": "lien-dong", "thietBi": tb}}
    for k in db.scalars(select(KichBanMoPhong).where(KichBanMoPhong.an.is_(False)).order_by(KichBanMoPhong.thu_tu, KichBanMoPhong.id)):
        nd = k.noi_dung or {}
        hd = {h.get("id"): h.get("ten") for h in nd.get("hanhDong", [])}
        th = []
        for t in nd.get("truongHop", []):
            buoc = []
            for b in t.get("buoc", []):
                buoc.append(hd.get(b["hd"], b["hd"]) if b.get("hd") else f"{'Đóng' if b.get('tt') == 'dong' else 'Mở'} {b.get('tb')}")
            th.append(f"Trường hợp: {t.get('ten')}\n" + "\n".join(f"  {i}. {x}" for i, x in enumerate(buoc, 1)))
        nhan = f"Kịch bản diễn tập: {k.ten}"
        day_du = "\n".join(x for x in [
            f"{nhan} (nguồn {k.nguon})", _ds("Tình huống", (nd.get("banDau") or {}).get("ghiChu", [])), *th,
        ] if x)
        out[f"kb:{k.ma}"] = {"nhan": nhan, "ngan": nhan, "day_du": day_du, "mo": {"loai": "kich-ban", "ma": k.ma}}
    return out


# ---------- Gọi AI ----------

SYSTEM_CHON = """Bạn giúp nhân viên vận hành Nhà máy Thủy điện Đồng Nai 3, 4 tìm tài liệu. Dưới đây là DANH MỤC mọi mục có trong ứng dụng, mỗi dòng: mã | tên | thông tin phụ.
Mã bắt đầu bằng sc: là sự cố trong quy trình xử lý sự cố; bc: là báo cáo sự cố đã xảy ra; ld: là điều kiện liên động đóng/mở một thiết bị; kb: là kịch bản diễn tập.
Đọc câu hỏi (và các câu trước đó nếu có) rồi chọn tối đa 8 mã cần đọc để trả lời, mục liên quan nhất trước. Hỏi về điều kiện đóng/mở thiết bị thì chọn mã ld: đúng thiết bị đó. Câu hỏi không liên quan đến mục nào thì trả về danh sách rỗng. Chỉ dùng mã có trong danh mục.

DANH MỤC:
"""

SCHEMA_CHON = {
    "type": "object",
    "properties": {"chon": {"type": "array", "items": {"type": "string"}}},
    "required": ["chon"],
    "additionalProperties": False,
}

SYSTEM_TRA_LOI = """Bạn trả lời câu hỏi của nhân viên vận hành Nhà máy Thủy điện Đồng Nai 3, 4, CHỈ dựa trên các nguồn được gửi kèm (đánh số [1], [2]…). Không dùng hiểu biết chung bên ngoài nguồn, không đoán.
- Trả lời ngắn gọn, bằng tiếng Việt, đúng lời trong nguồn với số liệu, mã thiết bị, thứ tự bước. Các bước xử lý ghi thành danh sách đánh số theo đúng thứ tự trong nguồn.
- Sau mỗi ý ghi số nguồn của ý đó, ví dụ "… mở 271 [1]". Chỉ dùng số nguồn có trong danh sách gửi kèm.
- Nguồn không có thông tin để trả lời thì đặt khongCo = true, traLoi = "Không có trong tài liệu của ứng dụng." và đưa 2–3 từ khóa ngắn (tên thiết bị, mã bảo vệ, tín hiệu) vào goiY để người dùng tự tìm ở ô Tra cứu.
- Trả lời được một phần thì trả lời phần có nguồn và nói rõ phần nào không có trong tài liệu.
- nguon: các số nguồn đã dùng trong câu trả lời."""

SCHEMA_TRA_LOI = {
    "type": "object",
    "properties": {
        "traLoi": {"type": "string"},
        "nguon": {"type": "array", "items": {"type": "integer"}},
        "khongCo": {"type": "boolean"},
        "goiY": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["traLoi", "nguon", "khongCo", "goiY"],
    "additionalProperties": False,
}

KHONG_CO = "Không có trong tài liệu của ứng dụng."


def _hoi_thoai(cau_hoi: str, lich_su: list[dict]) -> str:
    truoc = "\n".join(f"{'Trợ lý' if t.get('ai') else 'Người hỏi'}: {str(t.get('text', ''))[:800]}" for t in lich_su[-6:])
    return (f"Các câu trước trong cuộc trò chuyện:\n{truoc}\n\n" if truoc else "") + f"Câu hỏi: {cau_hoi}"


def tra_loi(db: Session, cau_hoi: str, lich_su: list[dict] | None = None, goi: Callable | None = None) -> dict:
    """Trả {traLoi, nguon: [{so, nhan, mo}], goiY}. Không tự trừ lượt (nơi gọi trừ trước)."""
    goi = goi or goi_json
    lich_su = lich_su or []
    tat_ca = nguon_tat_ca(db)
    danh_muc = "\n".join(f"{ma} | {v['ngan']}" for ma, v in tat_ca.items())
    hoi = _hoi_thoai(cau_hoi, lich_su)
    chon = goi(SYSTEM_CHON + danh_muc, hoi, SCHEMA_CHON, max_tokens=2000, effort="low").get("chon", [])
    chon = [m for m in dict.fromkeys(chon) if m in tat_ca][:CHON_TOI_DA]  # R15: bỏ mã lạ, bỏ trùng
    if not chon:
        return {"traLoi": KHONG_CO, "nguon": [], "goiY": []}
    gui = "\n\n".join(f"[{i}] {tat_ca[m]['day_du']}" for i, m in enumerate(chon, 1))
    kq = goi(SYSTEM_TRA_LOI, f"NGUỒN:\n{gui}\n\n{hoi}", SCHEMA_TRA_LOI, max_tokens=4000, effort="low")
    if kq.get("khongCo"):
        return {"traLoi": (kq.get("traLoi") or KHONG_CO).strip(), "nguon": [], "goiY": [str(x) for x in kq.get("goiY", [])][:3]}
    so = [n for n in dict.fromkeys(kq.get("nguon", [])) if isinstance(n, int) and 1 <= n <= len(chon)]
    nguon = [{"so": n, "nhan": tat_ca[chon[n - 1]]["nhan"], "mo": tat_ca[chon[n - 1]]["mo"]} for n in sorted(so)]
    return {"traLoi": (kq.get("traLoi") or "").strip(), "nguon": nguon, "goiY": []}


__all__ = ["HetLuot", "LoiAI", "tra_loi", "tinh_mot_cau", "con_lai", "toi_da", "nguon_tat_ca", "DAI_TOI_DA", "KHONG_CO"]
