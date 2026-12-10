from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

MUC = ("dung-may", "khong-tai", "bao-dong", "khan-cap")
TRANG_THAI = ("nhap", "da-duyet", "het-hieu-luc")
THUOC = ("to-may", "chung")


class TaiLieu(Base):
    """Tài liệu gốc: file PDF quy trình"""
    __tablename__ = "tai_lieu"
    id: Mapped[int] = mapped_column(primary_key=True)
    ten: Mapped[str] = mapped_column(String(300))
    ma_hieu: Mapped[str] = mapped_column(String(50))
    lan: Mapped[str] = mapped_column(String(20))
    hieu_luc: Mapped[date] = mapped_column(Date)
    so_trang: Mapped[int] = mapped_column(Integer)
    file_pdf: Mapped[str] = mapped_column(String(100))  # tên file trong PDF_DIR
    ten_file: Mapped[str] = mapped_column(String(300))  # tên file lúc tải lên
    tao_luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)


class HeThong(Base):
    __tablename__ = "he_thong"
    id: Mapped[int] = mapped_column(primary_key=True)
    ten: Mapped[str] = mapped_column(String(200))
    thuoc: Mapped[str] = mapped_column(String(10))  # to-may | chung
    thu_tu: Mapped[int] = mapped_column(Integer, default=0)


su_co_he_thong = Table(
    "su_co_he_thong",
    Base.metadata,
    Column("su_co_id", ForeignKey("su_co.id"), primary_key=True),
    Column("he_thong_id", ForeignKey("he_thong.id"), primary_key=True),
)


class SuCo(Base):
    __tablename__ = "su_co"
    __table_args__ = (UniqueConstraint("tai_lieu_id", "dieu", name="uq_su_co_dieu"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    tai_lieu_id: Mapped[int] = mapped_column(ForeignKey("tai_lieu.id"))
    dieu: Mapped[int] = mapped_column(Integer)
    ten: Mapped[str] = mapped_column(String(500), default="")
    nhom: Mapped[str] = mapped_column(String(300), default="")
    muc: Mapped[str | None] = mapped_column(String(20), nullable=True)
    trang_tu: Mapped[int | None] = mapped_column(Integer, nullable=True)
    trang_den: Mapped[int | None] = mapped_column(Integer, nullable=True)
    tin_hieu: Mapped[list] = mapped_column(JSON, default=list)
    hien_tuong: Mapped[list] = mapped_column(JSON, default=list)
    nguyen_nhan: Mapped[list] = mapped_column(JSON, default=list)
    xu_ly_ngay: Mapped[list] = mapped_column(JSON, default=list)  # [{so, text, dieuKien}]
    xu_ly_tiep: Mapped[list] = mapped_column(JSON, default=list)
    khong_tach: Mapped[bool] = mapped_column(Boolean, default=False)
    dien_bien_nhom: Mapped[list] = mapped_column(JSON, default=list)
    luu_y: Mapped[list] = mapped_column(JSON, default=list)  # [{text, boSung}]
    bao_cao: Mapped[list] = mapped_column(JSON, default=list)
    tu_khoa: Mapped[list] = mapped_column(JSON, default=list)
    trang_thai: Mapped[str] = mapped_column(String(20), default="nhap")
    nguoi_duyet: Mapped[str | None] = mapped_column(String(200), nullable=True)
    ngay_duyet: Mapped[date | None] = mapped_column(Date, nullable=True)
    tao_luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    sua_luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)

    tai_lieu: Mapped[TaiLieu] = relationship()
    he_thong: Mapped[list[HeThong]] = relationship(secondary=su_co_he_thong, order_by=HeThong.thu_tu)


class CaiDat(Base):
    __tablename__ = "cai_dat"
    khoa: Mapped[str] = mapped_column(String(50), primary_key=True)
    gia_tri: Mapped[str] = mapped_column(Text)


class Phien(Base):
    """Phiên biên soạn sau khi nhập đúng mã PIN"""
    __tablename__ = "phien"
    token: Mapped[str] = mapped_column(String(64), primary_key=True)
    het_han: Mapped[datetime] = mapped_column(DateTime)
