import re
import uuid
from urllib.parse import quote
from contextlib import asynccontextmanager
from datetime import date, datetime, timedelta
import random
from typing import Any, Literal

import pymupdf as fitz
from fastapi import APIRouter, Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app import ai_soan, bao_cao, logic
from app.database import BAO_CAO_DIR, PDF_DIR, ROOT, SessionLocal, get_db
from app.models import BaiThiLyThuyet, BaoCao, HeThong, KichBanMoPhong, LanSoan, LienDong, LuotDienTap, LuotXem, NhanVien, SuCo, TaiLieu, TinHieu
from app import dien_tap, hoi_dap, kich_tu, mo_phong, ro_le, sat_hach, tin_hieu, trac_nghiem

TT_TEN = {"nhap": "Nháp", "da-duyet": "Đã duyệt", "het-hieu-luc": "Hết hiệu lực"}


@asynccontextmanager
async def lifespan(_: FastAPI):
    with SessionLocal() as db:
        logic.tao_mac_dinh(db)
        # Lượt AI soạn đang chạy dở khi máy chủ tắt: ghi là đã dừng
        for lan in db.scalars(select(LanSoan).where(LanSoan.trang_thai == "dang-chay")):
            lan.trang_thai, lan.loi = "loi", "Máy chủ đã khởi động lại giữa chừng. Chạy lại để soạn tiếp các điều còn thiếu."
        db.commit()
    yield


app = FastAPI(lifespan=lifespan)
DIST = (ROOT / "frontend" / "dist").resolve()


@app.exception_handler(RequestValidationError)
def loi_du_lieu(_: Request, exc: RequestValidationError):
    cho = ", ".join(str(e["loc"][-1]) for e in exc.errors())
    return JSONResponse({"detail": f"Dữ liệu gửi lên chưa đúng ({cho})."}, status_code=422)


@app.exception_handler(SQLAlchemyError)
def loi_csdl(_: Request, __: SQLAlchemyError):
    return JSONResponse({"detail": "Lỗi cơ sở dữ liệu, chưa lưu được. Dữ liệu đã nhập vẫn còn trên màn hình, hãy thử lại."}, status_code=500)


@app.get("/api/health")
def health():
    return {"ok": True}


# ---------- Tra cứu (không cần PIN) ----------

def _da_duyet(db: Session) -> list[SuCo]:
    return list(db.scalars(select(SuCo).where(SuCo.trang_thai == "da-duyet").order_by(SuCo.dieu)))


@app.get("/api/tra-cuu")
def du_lieu_tra_cuu(db: Session = Depends(get_db)):
    """Mọi sự cố đã duyệt kèm danh mục: đủ để tra cứu trên máy"""
    return {
        "taiLieu": [logic.tai_lieu_json(t) for t in db.scalars(select(TaiLieu).order_by(TaiLieu.id))],
        "heThong": [logic.he_thong_json(h) for h in db.scalars(select(HeThong).order_by(HeThong.thu_tu, HeThong.id))],
        "suCo": [logic.su_co_json(s) for s in _da_duyet(db)],
        "capNhat": logic.get_cd(db, "du_lieu_cap_nhat"),
        "soNgayNhac": int(logic.get_cd(db, "so_ngay_nhac", "7")),
    }


@app.get("/api/tra-cuu/tim")
def tim_kiem(q: str = "", db: Session = Depends(get_db)):
    return {"ketQua": [s.id for s in logic.tim(_da_duyet(db), q)]}


@app.get("/api/tai-lieu/{tl_id}/pdf")
def file_pdf(tl_id: int, db: Session = Depends(get_db)):
    t = db.get(TaiLieu, tl_id)
    if not t or not (PDF_DIR / t.file_pdf).is_file():
        raise HTTPException(404, "Không tìm thấy file PDF của tài liệu này")
    return FileResponse(PDF_DIR / t.file_pdf, media_type="application/pdf")


# Người đã nhập mã PIN biên soạn (phiên còn hạn)
def can_phien(x_phien: str | None = Header(default=None), db: Session = Depends(get_db)):
    if not logic.phien_hop_le(db, x_phien):
        raise HTTPException(401, "Cần nhập mã PIN để vào phần Biên soạn")


# ---------- Báo cáo sự cố (GĐ3, không cần PIN; riêng xóa cần PIN) ----------

def _ngay_vn(d: date | None) -> str | None:
    return d.strftime("%d/%m/%Y") if d else None


def bao_cao_json(b: BaoCao, day_du: bool = False) -> dict:
    j = {
        "id": b.id, "ten": b.ten, "soVanBan": b.so_van_ban, "ngayBaoCao": _ngay_vn(b.ngay_bao_cao),
        "ngayXayRa": _ngay_vn(b.ngay_xay_ra), "thietBi": b.thiet_bi, "nhaMay": b.nha_may, "toMay": b.to_may or [], "phanHe": b.phan_he or [],
        "loai": b.loai, "tenFile": b.ten_file, "kichThuoc": b.kich_thuoc, "soTrang": b.so_trang, "coChu": b.co_chu,
        "nguoiTai": b.nguoi_tai, "ngayTai": _ngay_vn(b.tao_luc.date()),
        "canBoSung": not b.ngay_xay_ra or not b.phan_he,
    }
    if day_du:
        j["html"] = b.html
        j["noiDung"] = b.noi_dung if b.loai == "docx" else None
    return j


def _lay_bc(db: Session, bc_id: int) -> BaoCao:
    b = db.get(BaoCao, bc_id)
    if not b:
        raise HTTPException(404, "Không tìm thấy báo cáo này (có thể đã bị xóa)")
    return b


@app.get("/api/bao-cao")
def ds_bao_cao(db: Session = Depends(get_db)):
    ds = db.scalars(select(BaoCao).order_by(BaoCao.ngay_xay_ra.desc().nulls_last(), BaoCao.id.desc()))
    return [bao_cao_json(b) for b in ds]


@app.get("/api/bao-cao/tim")
def tim_bao_cao(q: str = "", db: Session = Depends(get_db)):
    return {"ketQua": [b.id for b in bao_cao.tim(list(db.scalars(select(BaoCao))), q)]}


@app.post("/api/bao-cao")
async def tai_bao_cao(files: list[UploadFile] = File(...), nguoi: str = Form(""), db: Session = Depends(get_db)):
    """Tải lên một hoặc nhiều file; mỗi file một kết quả, file lỗi không chặn file khác"""
    BAO_CAO_DIR.mkdir(parents=True, exist_ok=True)
    kq = []
    for f in files:
        ten_file = f.filename or "bao-cao"
        noi_dung = await f.read()
        try:
            doc = bao_cao.doc_file(noi_dung, ten_file)
        except bao_cao.KhongNhan as e:
            kq.append({"file": ten_file, "trangThai": "khong-nhan", "lyDo": str(e)})
            continue
        bam = bao_cao.ma_bam(noi_dung)
        cu = db.scalar(select(BaoCao).where(BaoCao.ma_bam == bam))
        if cu:
            kq.append({"file": ten_file, "trangThai": "trung", "lyDo": f"File này đã có: {cu.ten}", "id": cu.id})
            continue
        tt = bao_cao.doc_thong_tin(doc.chu, ten_file) if doc.co_chu else bao_cao.ThongTin(ten=bao_cao.PurePath(ten_file).stem, phan_he=bao_cao.doan_phan_he(bao_cao.PurePath(ten_file).stem, None))
        ten_luu = f"{uuid.uuid4().hex}.{doc.loai}"
        (BAO_CAO_DIR / ten_luu).write_bytes(noi_dung)
        b = BaoCao(ten=tt.ten[:500], so_van_ban=tt.so_van_ban, ngay_bao_cao=tt.ngay_bao_cao, ngay_xay_ra=tt.ngay_xay_ra,
                   thiet_bi=tt.thiet_bi, nha_may=tt.nha_may, to_may=tt.to_may, phan_he=tt.phan_he, loai=doc.loai, file_luu=ten_luu,
                   ten_file=ten_file, kich_thuoc=len(noi_dung), so_trang=doc.so_trang, co_chu=doc.co_chu,
                   noi_dung=doc.chu, html=doc.html, ma_bam=bam, nguoi_tai=nguoi.strip() or None)
        db.add(b)
        db.commit()
        kq.append({"file": ten_file, "trangThai": "da-luu", "id": b.id, "baoCao": bao_cao_json(b)})
    return {"ketQua": kq}


@app.get("/api/bao-cao/{bc_id}")
def xem_bao_cao(bc_id: int, db: Session = Depends(get_db)):
    return bao_cao_json(_lay_bc(db, bc_id), day_du=True)


class BaoCaoIn(BaseModel):
    ten: str
    soVanBan: str | None = None
    ngayBaoCao: str | None = None
    ngayXayRa: str | None = None
    thietBi: str | None = None
    toMay: list[str] = []
    phanHe: list[str] | None = None


def _ngay_hoac_trong(s: str | None, ten: str) -> date | None:
    s = (s or "").strip()
    if not s:
        return None
    try:
        return _ngay(s)
    except HTTPException:
        raise HTTPException(400, f"{ten} chưa đúng dạng ngày/tháng/năm, ví dụ 22/09/2025")


@app.put("/api/bao-cao/{bc_id}")
def sua_bao_cao(bc_id: int, body: BaoCaoIn, db: Session = Depends(get_db)):
    b = _lay_bc(db, bc_id)
    if not body.ten.strip():
        raise HTTPException(400, "Chưa có tên báo cáo")
    sai = [t for t in body.toMay if t not in bao_cao.TO_MAY]
    if sai:
        raise HTTPException(400, "Tổ máy không đúng danh sách")
    b.ten = body.ten.strip()[:500]
    b.so_van_ban = (body.soVanBan or "").strip() or None
    b.ngay_bao_cao = _ngay_hoac_trong(body.ngayBaoCao, "Ngày báo cáo")
    b.ngay_xay_ra = _ngay_hoac_trong(body.ngayXayRa, "Ngày xảy ra sự cố")
    b.thiet_bi = (body.thietBi or "").strip() or None
    b.to_may = [t for t in bao_cao.TO_MAY if t in body.toMay]
    if body.phanHe is not None:
        if any(p not in bao_cao.PHAN_HE for p in body.phanHe):
            raise HTTPException(400, "Phân hệ không đúng danh sách")
        b.phan_he = [p for p in bao_cao.PHAN_HE if p in body.phanHe]
    db.commit()
    return bao_cao_json(b, day_du=True)


@app.delete("/api/bao-cao/{bc_id}", dependencies=[Depends(can_phien)])
def xoa_bao_cao(bc_id: int, db: Session = Depends(get_db)):
    b = _lay_bc(db, bc_id)
    f = BAO_CAO_DIR / b.file_luu
    db.delete(b)
    db.commit()
    f.unlink(missing_ok=True)
    return {"ok": True}


@app.get("/api/bao-cao/{bc_id}/file")
def file_bao_cao(bc_id: int, tai: int = 0, db: Session = Depends(get_db)):
    b = _lay_bc(db, bc_id)
    f = BAO_CAO_DIR / b.file_luu
    if not f.is_file():
        raise HTTPException(404, "Không tìm thấy file gốc của báo cáo này")
    mt = "application/pdf" if b.loai == "pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    return FileResponse(f, media_type=mt, filename=b.ten_file, content_disposition_type="attachment" if tai else "inline")


# ---------- Mã PIN ----------

class PinIn(BaseModel):
    pin: str


@app.post("/api/pin")
def nhap_pin(body: PinIn, db: Session = Depends(get_db)):
    try:
        return {"token": logic.thu_pin(db, body.pin)}
    except logic.LoiPin as e:
        raise HTTPException(e.status, e.message)


bs = APIRouter(prefix="/api/bien-soan", dependencies=[Depends(can_phien)])


# ---------- Sự cố ----------

class Buoc(BaseModel):
    so: int | None = None
    text: str = ""
    dieuKien: str | None = None


class LuuY(BaseModel):
    text: str = ""
    boSung: bool = False


class SuCoIn(BaseModel):
    taiLieuId: int
    dieu: int = Field(gt=0)
    ten: str = ""
    nhom: str = ""
    muc: Literal["dung-may", "khong-tai", "bao-dong", "khan-cap"] | None = None
    heThong: list[int] = []
    tu: int | None = None
    den: int | None = None
    tinHieu: list[str] = []
    hienTuong: list[str] = []
    nguyenNhan: list[str] = []
    xuLyNgay: list[Buoc] = []
    xuLyTiep: list[Buoc] = []
    khongTach: bool = False
    dienBienNhom: list[str] = []
    luuY: list[LuuY] = []
    baoCao: list[str] = []
    tuKhoa: list[str] = []
    # Sửa một sự cố đã duyệt thì phải duyệt lại: gửi kèm tên người duyệt lại
    duyetLaiBoi: str | None = None


def _dong(ds: list[str]) -> list[str]:
    return [x.strip() for x in ds if x and x.strip()]


def _buoc(ds: list[Buoc], bat_dau: int) -> list[dict]:
    kq, so = [], bat_dau
    for b in ds:
        if not b.text.strip():
            continue
        so = b.so if b.so else so + 1
        kq.append({"so": so, "text": b.text.strip(), **({"dieuKien": b.dieuKien.strip()} if b.dieuKien and b.dieuKien.strip() else {})})
    return kq


def _ghi(db: Session, s: SuCo, body: SuCoIn) -> None:
    tl = db.get(TaiLieu, body.taiLieuId)
    if not tl:
        raise HTTPException(400, "Chưa chọn tài liệu gốc")
    trung = db.scalar(select(SuCo).where(SuCo.tai_lieu_id == tl.id, SuCo.dieu == body.dieu, SuCo.id != (s.id or 0)))
    if trung:  # R5
        raise HTTPException(409, f"Điều {body.dieu} đã có trong {tl.ma_hieu} lần {tl.lan} ({TT_TEN[trung.trang_thai]}). Không lưu được vì trùng.")
    for p in (body.tu, body.den):
        if p is not None and not 1 <= p <= tl.so_trang:
            raise HTTPException(400, f"Số trang phải từ 1 đến {tl.so_trang}")
    if body.tu and body.den and body.den < body.tu:
        raise HTTPException(400, "Trang kết thúc phải sau trang bắt đầu")
    he = list(db.scalars(select(HeThong).where(HeThong.id.in_(body.heThong)))) if body.heThong else []
    ngay = _buoc(body.xuLyNgay, 0)
    tiep = _buoc(body.xuLyTiep, ngay[-1]["so"] if ngay else 0)
    if body.khongTach:
        ngay, tiep = ngay + tiep, []
    s.tai_lieu_id, s.dieu, s.ten, s.nhom, s.muc = tl.id, body.dieu, body.ten.strip(), body.nhom.strip(), body.muc
    s.he_thong = he
    s.trang_tu, s.trang_den = body.tu, body.den or body.tu
    s.tin_hieu, s.hien_tuong, s.nguyen_nhan = _dong(body.tinHieu), _dong(body.hienTuong), _dong(body.nguyenNhan)
    s.xu_ly_ngay, s.xu_ly_tiep, s.khong_tach = ngay, tiep, body.khongTach
    s.dien_bien_nhom, s.bao_cao, s.tu_khoa = _dong(body.dienBienNhom), _dong(body.baoCao), _dong(body.tuKhoa)
    s.luu_y = [{"text": x.text.strip(), "boSung": x.boSung} for x in body.luuY if x.text.strip()]
    s.sua_luc = logic.now()


def _lay(db: Session, sc_id: int) -> SuCo:
    s = db.get(SuCo, sc_id)
    if not s:
        raise HTTPException(404, "Không tìm thấy sự cố")
    return s


def _duyet(s: SuCo, nguoi: str | None) -> None:
    thieu = logic.con_thieu(s)
    if thieu:  # R4
        raise HTTPException(400, "Chưa duyệt được, còn thiếu: " + ", ".join(thieu) + ".")
    if not (nguoi or "").strip():
        raise HTTPException(400, "Cần gõ tên người duyệt")
    s.trang_thai, s.nguoi_duyet, s.ngay_duyet = "da-duyet", nguoi.strip(), logic.now().date()


@bs.get("/su-co")
def ds_su_co(db: Session = Depends(get_db)):
    return [logic.su_co_json(s) for s in db.scalars(select(SuCo).order_by(SuCo.tai_lieu_id, SuCo.dieu))]


@bs.post("/su-co")
def them_su_co(body: SuCoIn, db: Session = Depends(get_db)):
    s = SuCo(trang_thai="nhap")
    _ghi(db, s, body)
    db.add(s)
    db.commit()
    return logic.su_co_json(s)


@bs.put("/su-co/{sc_id}")
def sua_su_co(sc_id: int, body: SuCoIn, db: Session = Depends(get_db)):
    s = _lay(db, sc_id)
    da_duyet = s.trang_thai == "da-duyet"
    if da_duyet and not (body.duyetLaiBoi or "").strip():
        raise HTTPException(400, "Sự cố này đã duyệt: sửa thì cần gõ tên người duyệt lại")
    _ghi(db, s, body)
    if da_duyet:
        _duyet(s, body.duyetLaiBoi)
        logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.su_co_json(s)


class DuyetIn(BaseModel):
    nguoi: str = ""


@bs.post("/su-co/{sc_id}/duyet")
def duyet(sc_id: int, body: DuyetIn, db: Session = Depends(get_db)):
    s = _lay(db, sc_id)
    if s.trang_thai != "nhap":
        raise HTTPException(400, f"Chỉ duyệt được bản nháp (sự cố đang ở trạng thái {TT_TEN[s.trang_thai]})")
    _duyet(s, body.nguoi)
    logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.su_co_json(s)


def _doi_trang_thai(db: Session, sc_id: int, tu: tuple[str, ...], den: str, loi: str) -> dict:
    s = _lay(db, sc_id)
    if s.trang_thai not in tu:
        raise HTTPException(400, loi)
    s.trang_thai = den
    if den == "nhap":
        s.nguoi_duyet, s.ngay_duyet = None, None
    logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.su_co_json(s)


@bs.post("/su-co/{sc_id}/thu-hoi")
def thu_hoi(sc_id: int, db: Session = Depends(get_db)):
    return _doi_trang_thai(db, sc_id, ("da-duyet",), "nhap", "Chỉ thu hồi được sự cố đã duyệt")


@bs.post("/su-co/{sc_id}/het-hieu-luc")
def het_hieu_luc(sc_id: int, db: Session = Depends(get_db)):
    return _doi_trang_thai(db, sc_id, ("nhap", "da-duyet"), "het-hieu-luc", "Sự cố đã ở trạng thái Hết hiệu lực")


@bs.post("/su-co/{sc_id}/dung-lai")
def dung_lai(sc_id: int, db: Session = Depends(get_db)):
    return _doi_trang_thai(db, sc_id, ("het-hieu-luc",), "nhap", "Chỉ dùng lại được sự cố Hết hiệu lực")


class SoatIn(BaseModel):
    key: str


@bs.post("/su-co/{sc_id}/da-soat")
def da_soat(sc_id: int, body: SoatIn, db: Session = Depends(get_db)):
    """Người biên soạn đã đối chiếu dòng bị đánh dấu với bản gốc"""
    s = _lay(db, sc_id)
    if body.key not in {d["key"] for d in logic.tinh_dau(s)}:
        raise HTTPException(400, "Dòng này không còn dấu cần soát (có thể đã sửa). Tải lại trang.")
    s.da_soat = sorted(set(s.da_soat or []) | {body.key})
    db.commit()
    return logic.su_co_json(s)


# ---------- AI soạn nháp (F8) ----------

class AiSoanIn(BaseModel):
    taiLieuId: int
    tu: int = Field(ge=1)
    den: int = Field(ge=1)


def _lan_json(l: LanSoan) -> dict:
    return {
        "id": l.id, "taiLieuId": l.tai_lieu_id, "tu": l.trang_tu, "den": l.trang_den, "trangThai": l.trang_thai,
        "tong": l.tong, "daXuLy": l.da_xu_ly, "ketQua": l.ket_qua or {}, "loi": l.loi,
        "batDau": l.bat_dau.isoformat(timespec="seconds"), "ketThuc": l.ket_thuc.isoformat(timespec="seconds") if l.ket_thuc else None,
    }


@bs.post("/ai-soan")
def ai_soan_bat_dau(body: AiSoanIn, db: Session = Depends(get_db)):
    tl = db.get(TaiLieu, body.taiLieuId)
    if not tl:
        raise HTTPException(400, "Chưa chọn tài liệu gốc")
    if body.den < body.tu or body.den > tl.so_trang:
        raise HTTPException(400, f"Khoảng trang phải nằm trong 1–{tl.so_trang}, trang đầu không sau trang cuối")
    if db.scalar(select(LanSoan.id).where(LanSoan.trang_thai == "dang-chay")):
        raise HTTPException(409, "Đang có một lượt AI soạn chạy. Đợi lượt đó xong rồi chạy tiếp.")
    lan = LanSoan(tai_lieu_id=tl.id, trang_tu=body.tu, trang_den=body.den, trang_thai="dang-chay", ket_qua={})
    db.add(lan)
    db.commit()
    ai_soan.bat_dau(lan.id)
    return _lan_json(lan)


@bs.get("/ai-soan/moi-nhat")
def ai_soan_moi_nhat(db: Session = Depends(get_db)):
    lan = db.scalar(select(LanSoan).order_by(LanSoan.id.desc()).limit(1))
    return _lan_json(lan) if lan else None


@bs.get("/ai-soan/{lan_id}")
def ai_soan_xem(lan_id: int, db: Session = Depends(get_db)):
    lan = db.get(LanSoan, lan_id)
    if not lan:
        raise HTTPException(404, "Không tìm thấy lượt soạn")
    return _lan_json(lan)


# ---------- Tài liệu gốc (F6) ----------

def _ngay(s: str) -> date:
    s = s.strip()
    try:
        if "/" in s:
            d, m, y = (int(x) for x in s.split("/"))
            return date(y, m, d)
        return date.fromisoformat(s)
    except ValueError:
        raise HTTPException(400, "Ngày hiệu lực chưa đúng (ví dụ 29/08/2025)")


def _bat_buoc(**kv: str) -> None:
    ten = {"ten": "tên tài liệu", "ma_hieu": "mã hiệu", "lan": "lần ban hành", "hieu_luc": "ngày hiệu lực"}
    thieu = [ten[k] for k, v in kv.items() if not (v or "").strip()]
    if thieu:
        raise HTTPException(400, "Còn thiếu: " + ", ".join(thieu))


@bs.get("/tai-lieu")
def ds_tai_lieu(db: Session = Depends(get_db)):
    dem = dict(db.execute(select(SuCo.tai_lieu_id, func.count()).group_by(SuCo.tai_lieu_id)).all())
    return [logic.tai_lieu_json(t, dem.get(t.id, 0)) for t in db.scalars(select(TaiLieu).order_by(TaiLieu.id))]


@bs.post("/tai-lieu")
async def tai_len(
    file: UploadFile = File(...), ten: str = Form(""), ma_hieu: str = Form(""), lan: str = Form(""),
    hieu_luc: str = Form(""), db: Session = Depends(get_db),
):
    _bat_buoc(ten=ten, ma_hieu=ma_hieu, lan=lan, hieu_luc=hieu_luc)
    ngay = _ngay(hieu_luc)
    noi_dung = await file.read()
    if not noi_dung.startswith(b"%PDF"):
        raise HTTPException(400, "File tải lên không phải PDF")
    try:
        with fitz.open(stream=noi_dung, filetype="pdf") as pdf:
            so_trang = pdf.page_count
    except Exception:
        raise HTTPException(400, "Không mở được file PDF này")
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    ten_luu = f"{uuid.uuid4().hex}.pdf"
    (PDF_DIR / ten_luu).write_bytes(noi_dung)
    t = TaiLieu(ten=ten.strip(), ma_hieu=ma_hieu.strip(), lan=lan.strip(), hieu_luc=ngay, so_trang=so_trang,
                file_pdf=ten_luu, ten_file=file.filename or ten_luu)
    db.add(t)
    logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.tai_lieu_json(t, 0)


class TaiLieuIn(BaseModel):
    ten: str
    maHieu: str
    lan: str
    hieuLuc: str


@bs.put("/tai-lieu/{tl_id}")
def sua_tai_lieu(tl_id: int, body: TaiLieuIn, db: Session = Depends(get_db)):
    t = db.get(TaiLieu, tl_id)
    if not t:
        raise HTTPException(404, "Không tìm thấy tài liệu")
    _bat_buoc(ten=body.ten, ma_hieu=body.maHieu, lan=body.lan, hieu_luc=body.hieuLuc)
    t.ten, t.ma_hieu, t.lan, t.hieu_luc = body.ten.strip(), body.maHieu.strip(), body.lan.strip(), _ngay(body.hieuLuc)
    logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.tai_lieu_json(t)


# ---------- Danh mục hệ thống (F7) ----------

class HeThongIn(BaseModel):
    ten: str
    thuoc: Literal["to-may", "chung", "tram", "dap-tran"]
    thuTu: int | None = None


def _ghi_he_thong(db: Session, h: HeThong, body: HeThongIn) -> dict:
    if not body.ten.strip():
        raise HTTPException(400, "Cần nhập tên hệ thống")
    h.ten, h.thuoc = body.ten.strip(), body.thuoc
    if body.thuTu is not None:
        h.thu_tu = body.thuTu
    elif not h.thu_tu:
        h.thu_tu = (db.scalar(select(func.max(HeThong.thu_tu))) or 0) + 1
    db.add(h)
    logic.danh_dau_cap_nhat(db)
    db.commit()
    return logic.he_thong_json(h)


@bs.post("/he-thong")
def them_he_thong(body: HeThongIn, db: Session = Depends(get_db)):
    return _ghi_he_thong(db, HeThong(thu_tu=0), body)


@bs.put("/he-thong/{ht_id}")
def sua_he_thong(ht_id: int, body: HeThongIn, db: Session = Depends(get_db)):
    h = db.get(HeThong, ht_id)
    if not h:
        raise HTTPException(404, "Không tìm thấy hệ thống")
    return _ghi_he_thong(db, h, body)


# ---------- Cài đặt ----------

class CaiDatIn(BaseModel):
    soNgayNhac: int | None = Field(default=None, ge=1, le=365)
    hoiDapToiDa: int | None = Field(default=None, ge=0, le=10000)


def _cai_dat(db: Session) -> dict:
    return {"soNgayNhac": int(logic.get_cd(db, "so_ngay_nhac", "7")), "hoiDapToiDa": hoi_dap.toi_da(db)}


@bs.get("/cai-dat")
def xem_cai_dat(db: Session = Depends(get_db)):
    return _cai_dat(db)


@bs.put("/cai-dat")
def sua_cai_dat(body: CaiDatIn, db: Session = Depends(get_db)):
    if body.soNgayNhac is not None:
        logic.set_cd(db, "so_ngay_nhac", str(body.soNgayNhac))
    if body.hoiDapToiDa is not None:
        logic.set_cd(db, "hoi_dap_toi_da", str(body.hoiDapToiDa))
    db.commit()
    return _cai_dat(db)


class DoiPinIn(BaseModel):
    pinCu: str
    pinMoi: str


@bs.post("/doi-pin")
def doi_pin(body: DoiPinIn, db: Session = Depends(get_db)):
    if not logic.dung_pin(body.pinCu, logic.get_cd(db, "pin")):
        raise HTTPException(400, "Mã PIN hiện tại không đúng")
    if len(body.pinMoi.strip()) < 4:
        raise HTTPException(400, "Mã PIN mới cần ít nhất 4 ký tự")
    logic.set_cd(db, "pin", logic.ma_hoa_pin(body.pinMoi.strip()))
    db.commit()
    return {"ok": True}


# ---------- Liên động thiết bị (GĐ4) ----------

BANG_LD = {
    "tram-220": {"ten": "Trạm 220kV", "nguon": "Bảng điều kiện liên động thiết bị – Trạm 220kV Đồng Nai 3, Đồng Nai 4 (interlock.pdf)"},
    "tu-dung": {"ten": "Tự dùng", "nguon": "Bảng điều kiện liên động máy cắt tự dùng – Đồng Nai 3, Đồng Nai 4 (tự dùng interlock.pdf)"},
}
THAO_TAC_LD = Literal["Đóng – từ xa", "Đóng – tại chỗ", "Đóng – từ xa/ tại chỗ", "Mở", "Đóng/ mở"]


def ld_json(d: LienDong) -> dict:
    return {"id": d.id, "bang": d.bang, "thietBi": d.thiet_bi, "loai": d.loai, "thaoTac": d.thao_tac,
            "dieuKien": d.dieu_kien or [], "ghiChu": d.ghi_chu, "thuTu": d.thu_tu}


@app.get("/api/su-co/{sid}/tin-hieu")
def tin_hieu_su_co(sid: int, db: Session = Depends(get_db)):
    """Tín hiệu trong các bảng tín hiệu mà sự cố nhắc tới, cho mục "Tín hiệu liên quan" ở trang sự cố"""
    sc = db.get(SuCo, sid)
    if not sc:
        raise HTTPException(404, "Không tìm thấy sự cố.")
    return {"ketQua": tin_hieu.lien_quan(db, sc.ten, sc.tin_hieu, sc.hien_tuong)}


@app.post("/api/su-co/{sid}/xem")
def ghi_luot_xem(sid: int, db: Session = Depends(get_db)):
    """Cộng một lần mở sự cố (đếm chung mọi người dùng, cho "Hay xem nhất")"""
    if not db.get(SuCo, sid):
        raise HTTPException(404, "Không tìm thấy sự cố.")
    lx = db.get(LuotXem, sid) or LuotXem(su_co_id=sid, so=0)
    lx.so += 1
    db.add(lx)
    db.commit()
    return {"so": lx.so}


@app.get("/api/luot-xem")
def luot_xem(db: Session = Depends(get_db)):
    """Số lần mở từng sự cố: {id: số lần}"""
    return {str(x.su_co_id): x.so for x in db.scalars(select(LuotXem))}


@app.get("/api/tin-hieu/tim")
def tim_tin_hieu(q: str = "", db: Session = Depends(get_db)):
    """Tìm tín hiệu trong mọi bảng, cho ô tìm chung của trang Tra cứu"""
    return {"ketQua": tin_hieu.tim(db, q)}


@app.get("/api/tin-hieu")
def bang_tin_hieu(nhaMay: str, loai: str, db: Session = Depends(get_db)):
    if nhaMay not in tin_hieu.NHA_MAY or loai not in tin_hieu.LOAI:
        raise HTTPException(404, "Không có mục tín hiệu này.")
    dong = tin_hieu.cac_dong(db, nhaMay, loai)
    return {"nhaMay": tin_hieu.NHA_MAY[nhaMay], "loai": tin_hieu.LOAI[loai],
            "nguon": logic.get_cd(db, tin_hieu.khoa_nguon(nhaMay, loai)) or None, "dong": [tin_hieu.th_json(d) for d in dong]}


class TinHieuIn(BaseModel):
    nhaMay: Literal["dn3", "dn4"]
    loai: Literal["ready", "trip", "phu-dich", "mbt-tram"]
    tt: int | None = Field(default=None, ge=1, le=100000)
    nhom: str = ""
    tinHieu: str
    trangThai: str = ""
    chuThich: str = ""
    viTri: str = ""
    ma: str = ""


def _ghi_th(db: Session, d: TinHieu, b: TinHieuIn) -> None:
    ten = b.tinHieu.strip()
    if not ten:
        raise HTTPException(400, "Cần nhập tên tín hiệu")
    nhom = re.sub(r"\s+", " ", b.nhom).strip()
    if b.tt is not None:
        trung = db.scalar(select(TinHieu.id).where(TinHieu.nha_may == b.nhaMay, TinHieu.loai == b.loai, TinHieu.nhom == nhom,
                                                   TinHieu.tt == b.tt, TinHieu.id != (d.id or 0)))
        if trung:
            raise HTTPException(400, f"Số TT {b.tt} đã có trong {'nhóm ' + nhom if nhom else 'bảng này'}")
    doi_cho = d.id is None or d.tt != b.tt or (d.nhom or "") != nhom or d.nha_may != b.nhaMay or d.loai != b.loai
    d.nha_may, d.loai, d.tt, d.nhom, d.tin_hieu = b.nhaMay, b.loai, b.tt, nhom, ten
    d.trang_thai, d.chu_thich, d.ma = b.trangThai.strip(), b.chuThich.strip(), b.ma.strip()
    d.vi_tri = "\n".join(x.strip() for x in b.viTri.strip().split("\n") if x.strip())
    if doi_cho:
        db.add(d)
        db.flush()
        tin_hieu.dat_cho(db, d)


@bs.post("/tin-hieu")
def them_tin_hieu(b: TinHieuIn, db: Session = Depends(get_db)):
    d = TinHieu()
    _ghi_th(db, d, b)
    db.commit()
    return tin_hieu.th_json(d)


@bs.put("/tin-hieu/{th_id}")
def sua_tin_hieu(th_id: int, b: TinHieuIn, db: Session = Depends(get_db)):
    d = db.get(TinHieu, th_id)
    if not d:
        raise HTTPException(404, "Không tìm thấy tín hiệu này")
    _ghi_th(db, d, b)
    db.commit()
    return tin_hieu.th_json(d)


@bs.delete("/tin-hieu/{th_id}")
def xoa_tin_hieu(th_id: int, db: Session = Depends(get_db)):
    d = db.get(TinHieu, th_id)
    if not d:
        raise HTTPException(404, "Không tìm thấy tín hiệu này")
    db.delete(d)
    db.commit()
    return {"ok": True}


class NguonTHIn(BaseModel):
    nhaMay: Literal["dn3", "dn4"]
    loai: Literal["ready", "trip", "phu-dich", "mbt-tram"]
    nguon: str = ""


@bs.put("/tin-hieu-nguon")
def sua_nguon_tin_hieu(b: NguonTHIn, db: Session = Depends(get_db)):
    logic.set_cd(db, tin_hieu.khoa_nguon(b.nhaMay, b.loai), b.nguon.strip())
    db.commit()
    return {"nguon": b.nguon.strip() or None}


async def _doc_tin_hieu_pdf(file: UploadFile) -> list[dict]:
    data = await file.read()
    if not data.startswith(b"%PDF"):
        raise HTTPException(400, "Chỉ nhận file PDF.")
    try:
        return tin_hieu.doc_pdf(data)
    except tin_hieu.LoiDoc as e:
        raise HTTPException(400, str(e)) from e


def _gan_nhom(dong: list[dict], nhom: str) -> list[dict]:
    """Nạp vào một nhóm: phần con trong file (ví dụ MODBUS) thành "<nhóm> – <phần>"."""
    nhom = re.sub(r"\s+", " ", nhom).strip()
    if not nhom:
        return dong
    return [{**d, "nhom": f"{nhom} – {d['nhom']}" if d.get("nhom") else nhom} for d in dong]


@bs.post("/tin-hieu-nap-xem")
async def xem_truoc_nap_tin_hieu(nhaMay: Literal["dn3", "dn4"] = Form(...), loai: Literal["ready", "trip", "phu-dich", "mbt-tram"] = Form(...),
                                 nhom: str = Form(""), file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Đọc PDF và so với bảng hiện có (cả bảng, hoặc chỉ nhóm đã chọn), chưa lưu gì"""
    moi = _gan_nhom(await _doc_tin_hieu_pdf(file), nhom)
    cu = tin_hieu.cac_dong(db, nhaMay, loai)
    if nhom.strip():
        cu = [d for d in cu if tin_hieu.thuoc_nhom(d.nhom or "", re.sub(r"\s+", " ", nhom).strip())]
    return {"soDong": len(moi), **tin_hieu.so_sanh([tin_hieu.th_json(d) for d in cu], moi)}


@bs.post("/tin-hieu-nap")
async def nap_tin_hieu_pdf(nhaMay: Literal["dn3", "dn4"] = Form(...), loai: Literal["ready", "trip", "phu-dich", "mbt-tram"] = Form(...),
                           nhom: str = Form(""), file: UploadFile = File(...), db: Session = Depends(get_db)):
    """Đọc bảng tín hiệu từ PDF: thay cả bảng (không chọn nhóm) hoặc chỉ thay nhóm đã chọn"""
    dong = _gan_nhom(await _doc_tin_hieu_pdf(file), nhom)
    nhom = re.sub(r"\s+", " ", nhom).strip()
    tin_hieu.thay_bang(db, nhaMay, loai, dong, file.filename, nhom or None)
    db.commit()
    return {"soDong": len(dong), "nguon": file.filename}


@app.get("/api/lien-dong")
def ds_lien_dong(db: Session = Depends(get_db)):
    dong = db.scalars(select(LienDong).order_by(LienDong.thu_tu, LienDong.id))
    return {"bang": BANG_LD, "dong": [ld_json(d) for d in dong]}


class LienDongIn(BaseModel):
    bang: Literal["tram-220", "tu-dung"]
    thietBi: str
    thaoTac: THAO_TAC_LD
    dieuKien: list[str] = []
    ghiChu: str | None = None
    loai: Literal["may-cat", "dcl", "dtd"] | None = None  # bỏ trống thì tự xếp theo cách đánh số


def _ghi_ld(d: LienDong, b: LienDongIn) -> None:
    tb = b.thietBi.strip()
    if not tb:
        raise HTTPException(400, "Cần nhập tên thiết bị")
    d.bang, d.thiet_bi, d.thao_tac = b.bang, tb, b.thaoTac
    d.loai = b.loai or logic.loai_thiet_bi(tb)
    d.dieu_kien = [x.strip() for x in b.dieuKien if x.strip()]
    d.ghi_chu = (b.ghiChu or "").strip() or None


@bs.post("/lien-dong")
def them_lien_dong(b: LienDongIn, db: Session = Depends(get_db)):
    d = LienDong(thu_tu=(db.scalar(select(func.max(LienDong.thu_tu))) or 0) + 1)
    _ghi_ld(d, b)
    db.add(d)
    db.commit()
    return ld_json(d)


@bs.put("/lien-dong/{ld_id}")
def sua_lien_dong(ld_id: int, b: LienDongIn, db: Session = Depends(get_db)):
    d = db.get(LienDong, ld_id)
    if not d:
        raise HTTPException(404, "Không tìm thấy dòng liên động này")
    _ghi_ld(d, b)
    db.commit()
    return ld_json(d)


@bs.delete("/lien-dong/{ld_id}")
def xoa_lien_dong(ld_id: int, db: Session = Depends(get_db)):
    d = db.get(LienDong, ld_id)
    if not d:
        raise HTTPException(404, "Không tìm thấy dòng liên động này")
    db.delete(d)
    db.commit()
    return {"ok": True}



# ---------- Mô phỏng sự cố – Đào tạo vận hành (GĐ5) ----------

def _kb(db: Session, ma: str) -> KichBanMoPhong:
    k = db.scalar(select(KichBanMoPhong).where(KichBanMoPhong.ma == ma))
    if not k:
        raise HTTPException(404, "Không tìm thấy kịch bản này")
    return k


def _th(kb: dict, th_id: str) -> dict:
    th = next((x for x in kb["truongHop"] if x["id"] == th_id), None)
    if not th:
        raise HTTPException(404, "Không tìm thấy trường hợp này trong kịch bản")
    return th


@app.get("/api/mo-phong/kich-ban")
def ds_kich_ban(db: Session = Depends(get_db)):
    ds = db.scalars(select(KichBanMoPhong).where(KichBanMoPhong.an.is_(False))
                    .order_by(KichBanMoPhong.nhom, KichBanMoPhong.thu_tu, KichBanMoPhong.id))
    return {"nhom": mo_phong.NHOM_KB,
            "kichBan": [{"id": k.ma, "ten": k.ten, "nhom": k.nhom, "nhaMay": k.nha_may, "nguon": k.nguon} for k in ds]}


@app.get("/api/mo-phong/kich-ban/{ma}")
def xem_kich_ban(ma: str, db: Session = Depends(get_db)):
    return mo_phong.kb_json(_kb(db, ma))


# ---------- Hỏi đáp (GĐ9) ----------

class HoiDapIn(BaseModel):
    cauHoi: str
    lichSu: list[dict] = []


@app.get("/api/hoi-dap/trang-thai")
def hoi_dap_trang_thai(db: Session = Depends(get_db)):
    return {"conLai": hoi_dap.con_lai(db), "toiDa": hoi_dap.toi_da(db)}


@app.post("/api/hoi-dap")
def hoi_dap_hoi(b: HoiDapIn, db: Session = Depends(get_db)):
    """F27, R15: trả lời từ dữ liệu của ứng dụng, có số nguồn. Không lưu câu hỏi."""
    cau = b.cauHoi.strip()
    if not cau:
        raise HTTPException(400, "Chưa gõ câu hỏi.")
    if len(cau) > hoi_dap.DAI_TOI_DA:
        raise HTTPException(400, f"Câu hỏi dài quá {hoi_dap.DAI_TOI_DA:,} ký tự. Rút gọn rồi gửi lại.".replace(",", "."))
    try:
        hoi_dap.tinh_mot_cau(db)
    except hoi_dap.HetLuot as e:
        raise HTTPException(429, str(e))
    try:
        kq = hoi_dap.tra_loi(db, cau, b.lichSu)
    except hoi_dap.LoiAI as e:
        raise HTTPException(503, e.message)
    return {**kq, "conLai": hoi_dap.con_lai(db)}


@app.get("/api/mo-phong/cai-dat")
def xem_cai_dat_cham_diem(db: Session = Depends(get_db)):
    return dien_tap.doc_cai_dat(db)


class KiemTraLDIn(BaseModel):
    kichBan: str
    truongHop: str
    tb: str
    tt: Literal["dong", "mo"]
    trangThai: dict[str, Literal["dong", "mo"]]


@app.post("/api/mo-phong/lien-dong")
def kiem_tra_lien_dong(b: KiemTraLDIn, db: Session = Depends(get_db)):
    """R11: điều kiện liên động chưa thỏa khi đổi thiết bị tb sang tt, hoặc null"""
    th = _th(mo_phong.kb_json(_kb(db, b.kichBan)), b.truongHop)
    if b.tb in th.get("boQuaLD", []):
        return {"viPham": None}
    rows = [ld_json(d) for d in db.scalars(select(LienDong).order_by(LienDong.thu_tu, LienDong.id))]
    return {"viPham": mo_phong.kiem_tra_ld(rows, b.tb, b.tt, b.trangThai)}


class CaiDatChamDiemIn(BaseModel):
    banDau: float = 0  # không còn tính (28/12/2026), giữ để nhận bản cũ
    nguyenNhan: float
    hanhDong: float
    dat: float
    truKhongThuoc: float
    truSaiTB: float


# --- Soạn kịch bản, nhập và xuất file (GĐ6, cần PIN) ---

def _muc_kb(k: KichBanMoPhong) -> dict:
    return {"id": k.ma, "ten": k.ten, "nhom": k.nhom, "nhaMay": k.nha_may, "nguon": k.nguon, "an": k.an,
            "soTruongHop": len((k.noi_dung or {}).get("truongHop", [])), "capNhat": k.cap_nhat.isoformat(timespec="seconds")}


def _hop_le(db: Session, kb: dict, tru_ma: str | None = None) -> dict:
    sach, loi = mo_phong.chuan_hoa(kb)
    if not loi and mo_phong.ten_trung(db, sach["ten"], tru_ma):
        loi.append(f"Đã có kịch bản tên «{sach['ten']}». Đặt tên khác.")
    if loi:
        raise HTTPException(400, "\n".join(loi))
    return sach


def _thu_tu_moi(db: Session) -> int:
    return (db.scalar(select(func.max(KichBanMoPhong.thu_tu))) or 0) + 1


class KichBanIn(BaseModel):
    kichBan: dict


@bs.get("/kich-ban")
def bs_ds_kich_ban(db: Session = Depends(get_db)):
    ds = db.scalars(select(KichBanMoPhong).order_by(KichBanMoPhong.nhom, KichBanMoPhong.thu_tu, KichBanMoPhong.id))
    return {"nhom": mo_phong.NHOM_KB, "kichBan": [_muc_kb(k) for k in ds]}


@bs.post("/kich-ban")
def them_kich_ban(b: KichBanIn, db: Session = Depends(get_db)):
    sach = _hop_le(db, b.kichBan)
    k = KichBanMoPhong(ma=mo_phong.tao_ma(db, sach["ten"]), thu_tu=_thu_tu_moi(db), an=False)
    mo_phong.ghi(k, sach)
    db.add(k)
    db.commit()
    return {**mo_phong.kb_json(k), "canhBao": dien_tap.phan_biet(sach)}


@bs.put("/kich-ban/{ma}")
def sua_kich_ban(ma: str, b: KichBanIn, db: Session = Depends(get_db)):
    k = _kb(db, ma)
    sach = _hop_le(db, b.kichBan, tru_ma=ma)
    mo_phong.ghi(k, sach)
    db.commit()
    return {**mo_phong.kb_json(k), "canhBao": dien_tap.phan_biet(sach)}


@bs.post("/kich-ban-phan-biet")
def phan_biet_kich_ban(b: KichBanIn):
    """R17: chỉ cảnh báo, không lưu. Kịch bản sai mẫu thì báo chỗ sai như khi lưu."""
    sach, loi = mo_phong.chuan_hoa(b.kichBan)
    if loi:
        raise HTTPException(400, "\n".join(loi))
    return {"canhBao": dien_tap.phan_biet(sach)}


@bs.post("/kich-ban/{ma}/nhan-ban")
def nhan_ban_kich_ban(ma: str, db: Session = Depends(get_db)):
    goc = _kb(db, ma)
    ten, n = f"{goc.ten} (bản sao)", 2
    while mo_phong.ten_trung(db, ten):
        ten, n = f"{goc.ten} (bản sao {n})", n + 1
    sach = {**goc.noi_dung, "ten": ten}
    k = KichBanMoPhong(ma=mo_phong.tao_ma(db, ten), thu_tu=_thu_tu_moi(db), an=False)
    mo_phong.ghi(k, sach)
    db.add(k)
    db.commit()
    return mo_phong.kb_json(k)


class AnIn(BaseModel):
    an: bool


@bs.put("/kich-ban/{ma}/an")
def an_kich_ban(ma: str, b: AnIn, db: Session = Depends(get_db)):
    k = _kb(db, ma)
    k.an = b.an
    db.commit()
    return _muc_kb(k)


@bs.delete("/kich-ban/{ma}")
def xoa_kich_ban(ma: str, db: Session = Depends(get_db)):
    db.delete(_kb(db, ma))
    db.commit()
    return {"ok": True}


class XuatIn(BaseModel):
    ma: list[str]


@bs.post("/kich-ban/xuat")
def xuat_kich_ban(b: XuatIn, db: Session = Depends(get_db)):
    if not b.ma:
        raise HTTPException(400, "Chọn ít nhất một kịch bản để xuất")
    ds = [mo_phong.kb_json(_kb(db, m)) for m in b.ma]
    return {"loai": mo_phong.LOAI_FILE, "phienBan": 1, "xuatLuc": logic.now().isoformat(timespec="seconds"), "kichBan": ds}


class NhapIn(BaseModel):
    duLieu: Any
    trung: Literal["ghi-de", "ban-moi", "bo-qua"] | None = None


@bs.post("/kich-ban/nhap")
def nhap_kich_ban(b: NhapIn, db: Session = Depends(get_db)):
    """R13: cả file hợp lệ mới lưu. Có kịch bản trùng tên mà chưa chọn cách xử lý thì trả danh sách trùng để hỏi."""
    ds = mo_phong.doc_file(b.duLieu)
    if not ds:
        raise HTTPException(400, "File không đúng mẫu kịch bản mô phỏng (cần file .json xuất từ ứng dụng này)")
    loi_all: list[str] = []
    sach_ds = []
    for i, kb in enumerate(ds, 1):
        sach, loi = mo_phong.chuan_hoa(kb)
        ten = sach.get("ten") or f"kịch bản thứ {i}"
        loi_all += [f"«{ten}»: {x}" for x in loi]
        sach_ds.append(sach)
    ten_ds = [x["ten"] for x in sach_ds]
    if len(set(ten_ds)) < len(ten_ds):
        loi_all.append("Trong file có hai kịch bản trùng tên")
    if loi_all:
        raise HTTPException(400, "Không nhập file. Chỗ sai:\n" + "\n".join(loi_all))
    trung = [x["ten"] for x in sach_ds if mo_phong.ten_trung(db, x["ten"])]
    if trung and not b.trung:
        return {"canHoi": True, "trung": trung}
    dem = {"them": 0, "ghiDe": 0, "boQua": 0}
    for sach in sach_ds:
        cu = mo_phong.ten_trung(db, sach["ten"])
        if cu and b.trung == "bo-qua":
            dem["boQua"] += 1
            continue
        if cu and b.trung == "ghi-de":
            mo_phong.ghi(cu, sach)
            dem["ghiDe"] += 1
            continue
        if cu:  # lưu thành bản mới
            ten, n = f"{sach['ten']} (nhập)", 2
            while mo_phong.ten_trung(db, ten):
                ten, n = f"{sach['ten']} (nhập {n})", n + 1
            sach = {**sach, "ten": ten}
        k = KichBanMoPhong(ma=mo_phong.tao_ma(db, sach["ten"]), thu_tu=_thu_tu_moi(db), an=False)
        mo_phong.ghi(k, sach)
        db.add(k)
        db.flush()
        dem["them"] += 1
    db.commit()
    return {"canHoi": False, **dem}


@bs.put("/cai-dat-cham-diem")
def sua_cai_dat_cham_diem(b: CaiDatChamDiemIn, db: Session = Depends(get_db)):
    gt = b.model_dump()
    if any(v < 0 or v > 100 for v in gt.values()):
        raise HTTPException(400, "Mỗi con số phải từ 0 đến 100")
    if abs(b.nguyenNhan + b.hanhDong - 100) > 1e-9:
        raise HTTPException(400, "Nguyên nhân + Hành động phải bằng 100")
    gt["banDau"] = 0
    dien_tap.ghi_cai_dat(db, gt)
    db.commit()
    return gt


# ---------- Sát hạch ngẫu nhiên và tổng hợp (GĐ7) ----------

@app.get("/api/sat-hach/nhan-vien")
def ds_nguoi_thi(db: Session = Depends(get_db)):
    """Danh sách chọn người thi: chỉ người đang làm"""
    rows = db.scalars(select(NhanVien).where(NhanVien.an.is_(False)).order_by(NhanVien.ho_ten)).all()
    return [{"id": r.id, "hoTen": r.ho_ten, "chucDanh": r.chuc_danh} for r in rows]


class BocDeIn(BaseModel):
    nhom: int | None = None


@app.post("/api/sat-hach/boc-de")
def boc_de(b: BocDeIn, db: Session = Depends(get_db)):
    """Bốc ngẫu nhiên một kịch bản đang dùng (trong nhóm, hoặc cả kho). Che tên và nguồn để không lộ đề"""
    q = select(KichBanMoPhong).where(KichBanMoPhong.an.is_(False))
    if b.nhom is not None:
        q = q.where(KichBanMoPhong.nhom == b.nhom)
    kho = db.scalars(q).all()
    if not kho:
        raise HTTPException(404, "Chưa có kịch bản nào trong nhóm này. Chọn nhóm khác hoặc Cả kho.")
    kb = mo_phong.kb_json(random.choice(kho))
    kb["ten"] = "Đề sát hạch"
    kb["nguon"] = ""
    kb["truongHop"] = [{**t, "nguon": "", "buoc": [{**x, "nguon": ""} for x in t["buoc"]]} for t in kb["truongHop"]]
    kb["truongHopBoc"] = random.choice(kb["truongHop"])["id"]
    return kb


# ---------- Diễn tập 7 bước (GĐ12): bốc trường hợp, nộp lượt, lịch ôn, thông tin người tập ----------

def _nguoi(db: Session, nv_id: int) -> NhanVien:
    nv = db.get(NhanVien, nv_id)
    if not nv or nv.an:
        raise HTTPException(400, "Người tập không có trong danh sách nhân viên")
    return nv


@app.get("/api/dien-tap/nguoi/{nv_id}")
def dien_tap_nguoi(nv_id: int, db: Session = Depends(get_db)):
    """Cần ôn lại, tiến độ và lần làm trước của người tập (F37)"""
    _nguoi(db, nv_id)
    return dien_tap.thong_tin_nguoi(db, nv_id)


class BocTHIn(BaseModel):
    nhanVien: int
    kichBan: str
    cap: Literal["luyen", "sat-hach"]


@app.post("/api/dien-tap/boc")
def dien_tap_boc(b: BocTHIn, db: Session = Depends(get_db)):
    """R18: bốc trường hợp nguyên nhân cho lượt Luyện (ưu tiên trường hợp chưa làm, rồi chưa đạt)"""
    _nguoi(db, b.nhanVien)
    return {"truongHop": dien_tap.boc_truong_hop(db, b.nhanVien, mo_phong.kb_json(_kb(db, b.kichBan)), b.cap)}


class NopLuotIn(BaseModel):
    nhanVien: int
    cap: Literal["hoc", "luyen", "sat-hach"]
    kichBan: str
    truongHop: str
    nhatKy: list[dict]
    tongGiay: float
    baoCao: dict = {}


LOAI_NHAT_KY = {"hd", "bo", "tt", "kt", "nn", "bc", "goi-y"}


@app.post("/api/dien-tap/nop")
def dien_tap_nop(b: NopLuotIn, db: Session = Depends(get_db)):
    """R16: chấm điểm một lượt, lưu theo người; lượt Luyện cập nhật lịch ôn (R19). Trả lại kịch bản đầy đủ để đối chiếu"""
    nv = _nguoi(db, b.nhanVien)
    k = _kb(db, b.kichBan)
    kb = mo_phong.kb_json(k)
    th = _th(kb, b.truongHop)
    for x in b.nhatKy:
        if x.get("loai") not in LOAI_NHAT_KY or not isinstance(x.get("s"), (int, float)):
            raise HTTPException(400, "Nhật ký thao tác không hợp lệ")
        if x["loai"] in ("hd", "bo") and not isinstance(x.get("hd"), str) or x["loai"] == "tt" and x.get("tt") not in ("dong", "mo"):
            raise HTTPException(400, "Nhật ký thao tác không hợp lệ")
    kq = dien_tap.cham_diem(kb, th, b.nhatKy, b.tongGiay, dien_tap.doc_cai_dat(db))
    r = LuotDienTap(
        nhan_vien_id=nv.id, ho_ten=nv.ho_ten, cap=b.cap, luc=datetime.now(), kich_ban_ma=k.ma, kich_ban_ten=k.ten, nhom=k.nhom,
        truong_hop_id=th["id"], truong_hop=th["ten"], nn_chon=kq["nguyenNhanChon"], nn_dung=kq["nguyenNhanDung"],
        ban_dau=kq["banDau"], kiem_tra=None, nguyen_nhan=kq["nguyenNhan"], hanh_dong=kq["hanhDong"], thoi_gian=0, tong=kq["tong"],
        dat=kq["dat"], loi_nghiem_trong=kq["nghiemTrong"], muc_da_kt=kq["daKiemTra"], nhat_ky=b.nhatKy, bao_cao=b.baoCao,
        buoc_sai=dien_tap.buoc_sai(kq), tong_giay=kq["tongGiay"], cach_cham="moi",
    )
    db.add(r)
    if b.cap == "luyen":
        dien_tap.cap_nhat_lich_on(db, nv.id, k.ma, kq["dat"])
    db.commit()
    return {"ketQua": kq, "kichBan": kb, "id": r.id}


class GhiChuIn(BaseModel):
    ghiChu: str


@app.put("/api/dien-tap/luot/{luot_id}/ghi-chu")
def dien_tap_ghi_chu(luot_id: int, b: GhiChuIn, db: Session = Depends(get_db)):
    r = db.get(LuotDienTap, luot_id)
    if not r:
        raise HTTPException(404, "Không tìm thấy lượt diễn tập này")
    r.ghi_chu = b.ghiChu.strip()[:2000]
    db.commit()
    return {"ghiChu": r.ghi_chu}


class NhanVienIn(BaseModel):
    hoTen: str
    chucDanh: str = ""
    an: bool = False


def _nv_json(r: NhanVien, so: int = 0) -> dict:
    return {"id": r.id, "hoTen": r.ho_ten, "chucDanh": r.chuc_danh, "an": r.an, "soLuot": so}


def _ghi_nv(db: Session, b: NhanVienIn, nv: NhanVien | None = None) -> NhanVien:
    ten = " ".join(b.hoTen.split())
    if not ten:
        raise HTTPException(400, "Thiếu họ tên")
    trung = db.scalar(select(NhanVien).where(func.lower(NhanVien.ho_ten) == ten.lower()))
    if trung and (nv is None or trung.id != nv.id):
        raise HTTPException(400, f"Đã có nhân viên tên «{ten}»" + (" (đang ẩn – bấm Hiện lại)" if trung.an else ""))
    nv = nv or NhanVien()
    nv.ho_ten, nv.chuc_danh, nv.an = ten, b.chucDanh.strip(), b.an
    db.add(nv)
    db.commit()
    return nv


@bs.post("/kich-ban/tu-word")
def kich_ban_tu_word(file: UploadFile = File(...), db: Session = Depends(get_db)):
    """F135–F137: đọc file Word mẫu soạn kịch bản đã điền, trả bản nháp kèm ghi chú vàng. Không lưu gì, không dùng AI."""
    from app import kich_ban_word
    ten = (file.filename or "").lower()
    if ten.endswith(".doc"):
        raise HTTPException(400, "File .doc là dạng Word cũ. Hãy mở bằng Word và lưu lại dạng .docx")
    try:
        r = kich_ban_word.doc_mau(file.file.read())
    except kich_ban_word.LoiWord as e:
        raise HTTPException(400, str(e))
    t = r["kichBan"].get("ten")
    if t and mo_phong.ten_trung(db, t):
        r["ghiChuKhac"].insert(0, f"Tên «{t}» trùng với kịch bản đã có trong kho. Đổi tên trước khi Lưu.")
    return r


@app.get("/api/mau-soan-kich-ban.docx")
def file_mau_soan_kich_ban():
    """F135: file Word mẫu để tải về điền"""
    from app import kich_ban_word
    return FileResponse(kich_ban_word.FILE_MAU, filename="Mau-soan-kich-ban-dien-tap.docx",
                        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document")


@bs.post("/kich-ban/tu-pdf")
def kich_ban_tu_pdf(file: UploadFile = File(...)):
    """F25, R14: AI đọc biên bản diễn tập PDF, trả kịch bản điền sẵn để người soạn xem và sửa. Không lưu gì."""
    from app import ai_kich_ban
    data = file.file.read()
    try:
        return ai_kich_ban.tao_tu_bien_ban(data)
    except ai_kich_ban.LoiBienBan as e:
        raise HTTPException(400, str(e))
    except ai_kich_ban.LoiAI as e:
        raise HTTPException(503, e.message)


@bs.get("/nhan-vien")
def ds_nhan_vien(db: Session = Depends(get_db)):
    so = dict(db.execute(select(LuotDienTap.nhan_vien_id, func.count()).group_by(LuotDienTap.nhan_vien_id)).all())
    rows = db.scalars(select(NhanVien).order_by(NhanVien.an, NhanVien.ho_ten)).all()
    return [_nv_json(r, so.get(r.id, 0)) for r in rows]


@bs.post("/nhan-vien")
def them_nhan_vien(b: NhanVienIn, db: Session = Depends(get_db)):
    return _nv_json(_ghi_nv(db, b))


@bs.put("/nhan-vien/{nv_id}")
def sua_nhan_vien(nv_id: int, b: NhanVienIn, db: Session = Depends(get_db)):
    nv = db.get(NhanVien, nv_id)
    if not nv:
        raise HTTPException(404, "Không tìm thấy nhân viên này")
    return _nv_json(_ghi_nv(db, b, nv))


def _loc_kq(db: Session, nhanVien: int | None, tu: date | None, den: date | None, nhom: int | None,
            cap: str | None = None) -> list[LuotDienTap]:
    q = select(LuotDienTap)
    if nhanVien is not None:
        q = q.where(LuotDienTap.nhan_vien_id == nhanVien)
    if tu:
        q = q.where(LuotDienTap.luc >= datetime.combine(tu, datetime.min.time()))
    if den:
        q = q.where(LuotDienTap.luc < datetime.combine(den + timedelta(days=1), datetime.min.time()))
    if nhom is not None:
        q = q.where(LuotDienTap.nhom == nhom)
    if cap:
        q = q.where(LuotDienTap.cap == cap)
    return list(db.scalars(q.order_by(LuotDienTap.luc.desc(), LuotDienTap.id.desc())).all())


@bs.get("/sat-hach")
def tong_hop_sat_hach(nhanVien: int | None = None, tu: date | None = None, den: date | None = None, nhom: int | None = None,
                      cap: Literal["hoc", "luyen", "sat-hach"] | None = None, db: Session = Depends(get_db)):
    return [dien_tap.json_luot(r) for r in _loc_kq(db, nhanVien, tu, den, nhom, cap)]


@bs.get("/sat-hach/xuat")
def xuat_sat_hach(nhanVien: int | None = None, tu: date | None = None, den: date | None = None, nhom: int | None = None,
                  cap: Literal["hoc", "luyen", "sat-hach"] | None = None, db: Session = Depends(get_db)):
    """Xuất Excel đúng các lượt theo bộ lọc đang xem"""
    data = sat_hach.excel(_loc_kq(db, nhanVien, tu, den, nhom, cap))
    ten = f"dien-tap-{datetime.now():%Y%m%d}.xlsx"
    return Response(data, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": f'attachment; filename="{ten}"'})

# ---------- Học rơ le 87G (GĐ14) ----------

class TriSoBaoVe(BaseModel):
    idmin: float
    e1: float
    e2: float
    s2: float
    s3: float
    unr: float


class BenCT(BaseModel):
    inPrim: float
    ct: float


class TriSo21(BaseModel):
    z1: float
    z2: float
    t1: float
    t2: float
    g1: float
    g2: float
    k: float
    zT1: float
    zMF: float


class TriSo40(BaseModel):
    zb: float
    off: float
    dk: float
    t: float
    xd: float
    xdp: float
    xq: float
    td0: float
    xt: float
    xs: float


class TriSo78(BaseModel):
    za: float
    zb: float
    zc: float
    zbase: float
    sa: float
    ta: float
    n1: float
    v2: bool
    n2: float
    h: float
    xdd: float
    ke: float = 1.1


class TriSo64(BaseModel):
    u59: float
    t59: float
    uf: float
    tf: float
    beta: float
    un3: float
    ut3blk: float
    t3: float
    ubN: float
    ubTD: float
    ubT3: float
    e3: float
    a: float


class TriSo32(BaseModel):
    pct: float
    ib: float
    ub: float
    t: float
    khoa: float


class TriSo46(BaseModel):
    ib: float
    aPct: float
    aT: float
    tPct: float
    A: float
    P: float
    B: float
    C: float
    K: float


class TriSo59(BaseModel):
    pct: float
    ub: float
    t: float


class TriSo27(BaseModel):
    pct: float
    ub: float
    t: float
    khoa: float
    blk: float
    tBlk: float


class TriSo24(BaseModel):
    ub: float
    a1: float
    t1: float
    vLo: float
    vHi: float
    x2: float
    x3: float
    x4: float
    x5: float
    p1: float
    p2: float
    p3: float
    p4: float
    p5: float
    p6: float
    tMin: float
    tMax: float


class TriSo64R(BaseModel):
    r1: float
    t1: float
    r2: float
    t2: float
    rp: float
    r: float
    c: float
    uBom: float


class TriSo50(BaseModel):
    iPct: float
    ib: float
    uMo: float
    uKhoa: float
    t: float
    ub: float


class TriSo51GN(BaseModel):
    a: float
    ct: float
    t: float
    tThuc: float


class TriSo81(BaseModel):
    ub: float
    khoa: float
    hF1: float
    hT1: float
    hF2: float
    hT2: float
    hF3: float
    hT3: float
    lF1: float
    lT1: float
    lF2: float
    lT2: float
    lF3: float
    lT3: float


class TriSoRoLeIn(BaseModel):
    g: TriSoBaoVe
    t: TriSoBaoVe
    ben15: BenCT
    ben220: BenCT
    nguon: str = ""
    kc: TriSo21 | None = None
    nguon21: str = ""
    kt: TriSo40 | None = None
    nguon40: str = ""
    db: TriSo78 | None = None
    nguon78: str = ""
    cd: TriSo64 | None = None
    nguon64: str = ""
    cs: TriSo32 | None = None
    nguon32: str = ""
    ns: TriSo46 | None = None
    nguon46: str = ""
    qa: TriSo59 | None = None
    nguon59: str = ""
    ka: TriSo27 | None = None
    nguon27: str = ""
    ts81: TriSo81 | None = None
    nguon81: str = ""
    ts24: TriSo24 | None = None
    nguon24: str = ""
    ts64r: TriSo64R | None = None
    nguon64r: str = ""
    ts50: TriSo50 | None = None
    nguon50: str = ""
    ts51gn: TriSo51GN | None = None
    nguon51gn: str = ""


@app.get("/api/hoc-ro-le/tri-so")
def xem_tri_so_ro_le(db: Session = Depends(get_db)):
    return ro_le.doc(db)


@bs.put("/tri-so-ro-le")
def sua_tri_so_ro_le(b: TriSoRoLeIn, db: Session = Depends(get_db)):
    gt = b.model_dump()
    gt["nguon"] = gt["nguon"].strip()
    cu = ro_le.doc(db)
    if gt["kc"] is None:  # bản gửi cũ chưa có phần 21: giữ số đang lưu
        gt["kc"], gt["nguon21"] = cu["kc"], cu["nguon21"]
    gt["nguon21"] = gt["nguon21"].strip()
    if gt["kt"] is None:  # bản gửi cũ chưa có phần 40: giữ số đang lưu
        gt["kt"], gt["nguon40"] = cu["kt"], cu["nguon40"]
    gt["nguon40"] = gt["nguon40"].strip()
    if gt["db"] is None:  # bản gửi cũ chưa có phần 78: giữ số đang lưu
        gt["db"], gt["nguon78"] = cu["db"], cu["nguon78"]
    gt["nguon78"] = gt["nguon78"].strip()
    if gt["cd"] is None:  # bản gửi cũ chưa có phần 64S: giữ số đang lưu
        gt["cd"], gt["nguon64"] = cu["cd"], cu["nguon64"]
    gt["nguon64"] = gt["nguon64"].strip()
    if gt["cs"] is None:  # bản gửi cũ chưa có phần 32: giữ số đang lưu
        gt["cs"], gt["nguon32"] = cu["cs"], cu["nguon32"]
    gt["nguon32"] = gt["nguon32"].strip()
    if gt["ns"] is None:  # bản gửi cũ chưa có phần 46: giữ số đang lưu
        gt["ns"], gt["nguon46"] = cu["ns"], cu["nguon46"]
    gt["nguon46"] = gt["nguon46"].strip()
    if gt["qa"] is None:  # bản gửi cũ chưa có phần 59: giữ số đang lưu
        gt["qa"], gt["nguon59"] = cu["qa"], cu["nguon59"]
    gt["nguon59"] = gt["nguon59"].strip()
    if gt["ka"] is None:  # bản gửi cũ chưa có phần 27: giữ số đang lưu
        gt["ka"], gt["nguon27"] = cu["ka"], cu["nguon27"]
    gt["nguon27"] = gt["nguon27"].strip()
    if gt["ts81"] is None:  # bản gửi cũ chưa có phần 81: giữ số đang lưu
        gt["ts81"], gt["nguon81"] = cu["ts81"], cu["nguon81"]
    gt["nguon81"] = gt["nguon81"].strip()
    if gt["ts24"] is None:  # bản gửi cũ chưa có phần 24G: giữ số đang lưu
        gt["ts24"], gt["nguon24"] = cu["ts24"], cu["nguon24"]
    gt["nguon24"] = gt["nguon24"].strip()
    if gt["ts64r"] is None:  # bản gửi cũ chưa có phần 64R: giữ số đang lưu
        gt["ts64r"], gt["nguon64r"] = cu["ts64r"], cu["nguon64r"]
    gt["nguon64r"] = gt["nguon64r"].strip()
    if gt["ts50"] is None:  # bản gửi cũ chưa có phần 27/50: giữ số đang lưu
        gt["ts50"], gt["nguon50"] = cu["ts50"], cu["nguon50"]
    gt["nguon50"] = gt["nguon50"].strip()
    if gt["ts51gn"] is None:  # bản gửi cũ chưa có phần 51GN: giữ số đang lưu
        gt["ts51gn"], gt["nguon51gn"] = cu["ts51gn"], cu["nguon51gn"]
    gt["nguon51gn"] = gt["nguon51gn"].strip()
    loi = ro_le.kiem_tra(gt)
    if loi:
        raise HTTPException(400, loi)
    return ro_le.ghi(db, gt)


# ---------- Mô phỏng hệ thống kích từ (GĐ30) ----------

class TriSoKichTuIn(BaseModel):
    dacTinh: list[tuple[float, float]]
    uDm: float
    rKt: float
    td0: float
    moiTuNguong: float
    moiTuToiDa: float
    tFireAll: float
    khoiDongMem: float
    spMin: float
    spMax: float
    buoc: float
    docGiu: float
    uDu: float
    tLenToc: float
    # GĐ31: có giá trị mặc định để bản cũ không gửi vẫn lưu được
    sDm: float = 200.0
    pMax: float = 170.0
    iDm: float = 7331.0
    ieDm: float = 1430.0
    xd: float = 1.0
    xq: float = 0.6147
    xe: float = 0.18
    heSoIe: float = 881.0
    uLuoiChuan: float = 230.0
    hoaGoc: float = 30.0
    hoaDf: float = 0.25
    hoaDu: float = 10.0
    tDongMC: float = 0.1
    truotHoa: float = 0.1
    docTai: float = 3.0
    buocLuoi: float = 0.45
    manMin: float = 0.0
    manMax: float = 110.0
    docGiuMan: float = 300.0
    ghIeTh: float = 110.0
    ghIeMax: float = 200.0
    ghIeT: float = 10.0
    ghIeTc: float = 1.0
    ghIeNguoi: float = 100.0
    ghITh: float = 105.0
    ghIEq: float = 130.0
    ghIT: float = 10.0
    ghITc: float = 1.0
    ghINguoi: float = 100.0
    qp0: float = -40.0
    qp25: float = -40.0
    qp50: float = -36.0
    qp75: float = -28.0
    qp100: float = -20.0
    ghIeMin: float = 0.0
    vhzDoc: float = 105.0
    vhzU: float = 105.0
    vhzMax: float = 115.0
    vhzTre: float = 0.0
    qToc: float = 2.0
    qMin: float = -104.0
    qMax: float = 104.0
    qBuoc: float = 5.0
    pssKs1: float = 14.0
    pssPMin: float = 50.0
    pssUMin: float = 90.0
    pssUMax: float = 110.0
    pssTOn: float = 5.0
    pssGh: float = 5.0
    hQt: float = 3.3
    skSut: float = 60.0
    scTocMax: float = 150.7
    scTocVe: float = 30.0
    bv40Tre: float = 0.5
    nguon: str = ""


@app.get("/api/kich-tu/tri-so")
def xem_tri_so_kich_tu(db: Session = Depends(get_db)):
    return kich_tu.doc(db)


@bs.put("/tri-so-kich-tu")
def sua_tri_so_kich_tu(b: TriSoKichTuIn, db: Session = Depends(get_db)):
    gt = b.model_dump()
    gt["dacTinh"] = [[float(u), float(a)] for u, a in gt["dacTinh"]]
    gt["nguon"] = gt["nguon"].strip()
    loi = kich_tu.kiem_tra(gt)
    if loi:
        raise HTTPException(400, loi)
    return kich_tu.ghi(db, gt)


@bs.delete("/tri-so-kich-tu")
def khoi_phuc_tri_so_kich_tu(db: Session = Depends(get_db)):
    return kich_tu.khoi_phuc(db)


# ---------- Sát hạch lý thuyết – thi trắc nghiệm (GĐ29) ----------

def _ma_bo_de(ma: str) -> str:
    if ma not in trac_nghiem.BO_DE:
        raise HTTPException(404, "Không có bộ đề này")
    return ma


async def _doc_file_excel(file: UploadFile) -> tuple[bytes, dict]:
    ten = (file.filename or "").lower()
    if ten.endswith(".xls"):
        raise HTTPException(400, "File .xls là dạng Excel cũ. Hãy mở bằng Excel và lưu lại dạng .xlsx")
    data = await file.read()
    try:
        return data, trac_nghiem.doc_excel(data)
    except trac_nghiem.LoiExcel as e:
        raise HTTPException(400, str(e))


@app.get("/api/trac-nghiem")
def ds_bo_de(db: Session = Depends(get_db)):
    """F139: hai bộ đề và cài đặt (không có câu hỏi)"""
    ra = [trac_nghiem.bo_de_json(db, trac_nghiem.bo_de(db, m)) for m in trac_nghiem.BO_DE]
    db.commit()
    return ra


class BocTNIn(BaseModel):
    boDe: str
    nhanVien: int
    cheDo: Literal["luyen", "thi"]


@app.post("/api/trac-nghiem/boc-de")
def boc_de_trac_nghiem(b: BocTNIn, db: Session = Depends(get_db)):
    """F140: bốc đề. Luyện tập trả cả đáp án (biết ngay đúng sai, không lưu);
    Thi giữ đáp án ở máy chủ, tạo bài đang làm để chấm khi nộp"""
    bd = trac_nghiem.bo_de(db, _ma_bo_de(b.boDe))
    nv = _nguoi(db, b.nhanVien)
    de = trac_nghiem.boc(db, bd)
    if not de:
        raise HTTPException(404, f"Bộ đề {bd.ten} chưa có câu hỏi. Vào Biên soạn → Sát hạch → Lý thuyết để nhập file Excel.")
    tt = {"boDe": bd.ma, "tenBoDe": bd.ten, "kyHieu": bd.ky_hieu, "mucDat": bd.muc_dat, "phut": bd.phut}
    if b.cheDo == "luyen":
        db.commit()
        return {**tt, "cheDo": "luyen", "cau": de}
    bt = BaiThiLyThuyet(nhan_vien_id=nv.id, ho_ten=nv.ho_ten, chuc_danh=nv.chuc_danh or "", bo_de=bd.ma, ten_bo_de=bd.ten,
                        ky_hieu=bd.ky_hieu, muc_dat=bd.muc_dat, phut=bd.phut, luc_bat_dau=datetime.now(), so_cau=len(de), cau=de)
    db.add(bt)
    db.commit()
    return {**tt, "cheDo": "thi", "id": bt.id, "cau": [{k: c[k] for k in ("noiDung", "phuongAn")} for c in de]}


class NopTNIn(BaseModel):
    chon: list[int | None]
    hetGio: bool = False


def _bai_thi_json(bt: BaiThiLyThuyet, chi_tiet: bool = True) -> dict:
    r = {"id": bt.id, "hoTen": bt.ho_ten, "chucDanh": bt.chuc_danh, "boDe": bt.bo_de, "tenBoDe": bt.ten_bo_de,
         "kyHieu": bt.ky_hieu, "mucDat": bt.muc_dat, "batDau": bt.luc_bat_dau.isoformat(timespec="seconds"),
         "nop": bt.luc_nop.isoformat(timespec="seconds") if bt.luc_nop else None, "soCau": bt.so_cau, "dung": bt.dung,
         "phanTram": bt.phan_tram, "dat": bt.dat, "hetGio": bt.het_gio}
    if chi_tiet:
        r["cau"] = bt.cau
    return r


@app.post("/api/trac-nghiem/nop/{bt_id}")
def nop_bai_trac_nghiem(bt_id: int, b: NopTNIn, db: Session = Depends(get_db)):
    """F141: nộp bài Thi (bấm Nộp hoặc hết giờ tự nộp). Chấm, lưu, trả kết quả kèm đáp án"""
    bt = db.get(BaiThiLyThuyet, bt_id)
    if not bt:
        raise HTTPException(404, "Không tìm thấy bài thi")
    if bt.luc_nop:
        raise HTTPException(409, "Bài thi này đã nộp")
    cau, dung = trac_nghiem.cham(bt.cau, b.chon)
    bt.cau, bt.dung, bt.luc_nop, bt.het_gio = cau, dung, datetime.now(), b.hetGio
    bt.phan_tram = round(100 * dung / bt.so_cau, 1) if bt.so_cau else 0
    bt.dat = bt.phan_tram >= bt.muc_dat
    db.commit()
    return _bai_thi_json(bt)


@app.get("/api/trac-nghiem/nguoi/{nv_id}")
def lan_thi_gan_nhat(nv_id: int, db: Session = Depends(get_db)):
    """Phiếu dự thi: số lần đã thi lý thuyết, lần điểm cao nhất, lần gần nhất (chỉ bài đã nộp)"""
    ds = db.scalars(select(BaiThiLyThuyet).where(BaiThiLyThuyet.nhan_vien_id == nv_id, BaiThiLyThuyet.luc_nop.is_not(None))
                    .order_by(BaiThiLyThuyet.luc_nop.desc(), BaiThiLyThuyet.id.desc())).all()
    cao = max(ds, key=lambda x: (x.phan_tram, x.dung), default=None)
    return {"soLan": len(ds), "caoNhat": _bai_thi_json(cao, False) if cao else None, "ganNhat": _bai_thi_json(ds[0], False) if ds else None}


@bs.get("/trac-nghiem")
def bs_ds_bo_de(db: Session = Depends(get_db)):
    ra = [trac_nghiem.bo_de_json(db, trac_nghiem.bo_de(db, m)) for m in trac_nghiem.BO_DE]
    db.commit()
    return ra


@bs.post("/trac-nghiem/{ma}/xem-truoc")
async def xem_truoc_trac_nghiem(ma: str, file: UploadFile = File(...)):
    """F142: đọc file, trả bảng xem trước và ghi chú vàng. Không lưu gì"""
    _ma_bo_de(ma)
    _, kq = await _doc_file_excel(file)
    return {k: kq[k] for k in ("tong", "theoChuyenMon", "theoDoKho", "ghiChu")}


@bs.post("/trac-nghiem/{ma}/luu")
async def luu_trac_nghiem(ma: str, file: UploadFile = File(...), db: Session = Depends(get_db)):
    """F142: thay toàn bộ câu hỏi của bộ đề bằng nội dung file"""
    data, kq = await _doc_file_excel(file)
    bd = trac_nghiem.bo_de(db, _ma_bo_de(ma))
    trac_nghiem.luu(db, bd, kq, file.filename or "ngan-hang.xlsx", data)
    db.commit()
    return trac_nghiem.bo_de_json(db, bd)


class CaiDatTNIn(BaseModel):
    soCau: int = Field(ge=1, le=500)
    phut: int = Field(ge=1, le=300)
    mucDat: int = Field(ge=1, le=100)
    kyHieu: Literal["ABC", "123"]


@bs.put("/trac-nghiem/{ma}/cai-dat")
def cai_dat_trac_nghiem(ma: str, b: CaiDatTNIn, db: Session = Depends(get_db)):
    bd = trac_nghiem.bo_de(db, _ma_bo_de(ma))
    bd.so_cau, bd.phut, bd.muc_dat, bd.ky_hieu = b.soCau, b.phut, b.mucDat, b.kyHieu
    db.commit()
    return trac_nghiem.bo_de_json(db, bd)


@bs.get("/trac-nghiem/{ma}/file")
def tai_file_trac_nghiem(ma: str, db: Session = Depends(get_db)):
    bd = trac_nghiem.bo_de(db, _ma_bo_de(ma))
    if not bd.file:
        raise HTTPException(404, "Bộ đề chưa nhập file")
    return Response(bd.file, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                    headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(bd.ten_file or 'ngan-hang.xlsx')}"})


@bs.get("/trac-nghiem/bai-thi")
def ds_bai_thi(boDe: str | None = None, db: Session = Depends(get_db)):
    """F142: các lượt thi đã nộp, mới nhất trước"""
    q = select(BaiThiLyThuyet).where(BaiThiLyThuyet.luc_nop.is_not(None))
    if boDe:
        q = q.where(BaiThiLyThuyet.bo_de == boDe)
    return [_bai_thi_json(r, False) for r in db.scalars(q.order_by(BaiThiLyThuyet.luc_nop.desc())).all()]


@bs.get("/trac-nghiem/bai-thi/{bt_id}")
def xem_bai_thi(bt_id: int, db: Session = Depends(get_db)):
    bt = db.get(BaiThiLyThuyet, bt_id)
    if not bt or not bt.luc_nop:
        raise HTTPException(404, "Không tìm thấy bài thi")
    return _bai_thi_json(bt)


app.include_router(bs)


# Giữ route này ở cuối file: trả file tĩnh, còn lại trả index.html để tải lại trang con không lỗi
@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    if path == "api" or path.startswith("api/"):
        raise HTTPException(404, "Không tìm thấy")
    # index.html luôn hỏi lại máy chủ, để trình duyệt nhận ngay bản mới sau mỗi lần cập nhật;
    # file trong assets/ có mã riêng trong tên nên được giữ lâu
    file = (DIST / path).resolve()
    if file.is_file() and file.is_relative_to(DIST) and file.name != "index.html":
        giu = "public, max-age=31536000, immutable" if path.startswith("assets/") else "no-cache"
        return FileResponse(file, headers={"Cache-Control": giu})
    if (DIST / "index.html").is_file():
        return FileResponse(DIST / "index.html", headers={"Cache-Control": "no-cache"})
    raise HTTPException(404, "Giao diện chưa được build")
