from datetime import date, datetime

from sqlalchemy import JSON, Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, LargeBinary, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

MUC = ("dung-may", "khong-tai", "bao-dong", "khan-cap")
TRANG_THAI = ("nhap", "da-duyet", "het-hieu-luc")
THUOC = ("to-may", "chung", "tram", "dap-tran")  # tram: Trạm phân phối; dap-tran: Đập tràn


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
    thuoc: Mapped[str] = mapped_column(String(10))  # to-may | chung | tram | dap-tran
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
    # Do AI soạn: chữ gốc để kiểm tra R1–R3
    do_ai: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")
    van_ban_goc: Mapped[str | None] = mapped_column(Text, nullable=True)  # đoạn đầu nhóm + chữ của điều
    chu_trang: Mapped[str | None] = mapped_column(Text, nullable=True)  # chữ các trang được trích
    so_buoc_goc: Mapped[int | None] = mapped_column(Integer, nullable=True)  # số bước trong mục c) Xử lý
    nguon: Mapped[dict] = mapped_column(JSON, default=dict, server_default="{}")  # lời dòng -> đoạn nguyên văn
    da_soat: Mapped[list] = mapped_column(JSON, default=list, server_default="[]")  # mã các dấu đã bấm "Đã soát"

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


class LanSoan(Base):
    """Một lượt AI soạn nháp từ file PDF"""
    __tablename__ = "lan_soan"
    id: Mapped[int] = mapped_column(primary_key=True)
    tai_lieu_id: Mapped[int] = mapped_column(ForeignKey("tai_lieu.id"))
    trang_tu: Mapped[int] = mapped_column(Integer)
    trang_den: Mapped[int] = mapped_column(Integer)
    trang_thai: Mapped[str] = mapped_column(String(20), default="dang-chay")  # dang-chay | xong | loi
    tong: Mapped[int] = mapped_column(Integer, default=0)
    da_xu_ly: Mapped[int] = mapped_column(Integer, default=0)
    ket_qua: Mapped[dict] = mapped_column(JSON, default=dict)
    loi: Mapped[str | None] = mapped_column(Text, nullable=True)
    bat_dau: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    ket_thuc: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)


class BaoCao(Base):
    """Báo cáo sự cố (GĐ3): file PDF hoặc Word lưu trữ để tra cứu"""
    __tablename__ = "bao_cao"
    id: Mapped[int] = mapped_column(primary_key=True)
    ten: Mapped[str] = mapped_column(String(500))
    so_van_ban: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ngay_bao_cao: Mapped[date | None] = mapped_column(Date, nullable=True)
    ngay_xay_ra: Mapped[date | None] = mapped_column(Date, nullable=True)
    thiet_bi: Mapped[str | None] = mapped_column(String(500), nullable=True)
    nha_may: Mapped[str | None] = mapped_column(String(10), nullable=True)  # ĐN3 | ĐN4
    to_may: Mapped[list] = mapped_column(JSON, default=list)  # dn3-h1 | dn3-h2 | dn4-h1 | dn4-h2 | chung
    phan_he: Mapped[list] = mapped_column(JSON, default=list)  # to-may | chung | tram | dap-tran (THUOC), chọn được nhiều
    loai: Mapped[str] = mapped_column(String(10))  # pdf | docx
    file_luu: Mapped[str] = mapped_column(String(100))  # tên file trong BAO_CAO_DIR
    ten_file: Mapped[str] = mapped_column(String(300))  # tên file lúc tải lên
    kich_thuoc: Mapped[int] = mapped_column(Integer)
    so_trang: Mapped[int | None] = mapped_column(Integer, nullable=True)
    co_chu: Mapped[bool] = mapped_column(Boolean, default=True)
    noi_dung: Mapped[str] = mapped_column(Text, default="")  # chữ đọc được, để tìm
    html: Mapped[str | None] = mapped_column(Text, nullable=True)  # Word: nội dung dạng trang web
    ma_bam: Mapped[str] = mapped_column(String(64), unique=True)  # để phát hiện file trùng (R8)
    nguoi_tai: Mapped[str | None] = mapped_column(String(200), nullable=True)
    tao_luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)


class LienDong(Base):
    """Điều kiện liên động thiết bị (GĐ4): mỗi dòng là một thao tác của một thiết bị trong một bảng"""
    __tablename__ = "lien_dong"
    id: Mapped[int] = mapped_column(primary_key=True)
    bang: Mapped[str] = mapped_column(String(20))  # tram-220 | tu-dung
    thiet_bi: Mapped[str] = mapped_column(String(50))
    loai: Mapped[str] = mapped_column(String(10))  # may-cat | dcl | dtd
    thao_tac: Mapped[str] = mapped_column(String(50))
    dieu_kien: Mapped[list] = mapped_column(JSON, default=list)  # mỗi phần tử một điều kiện, "hoặc" là dòng ngăn
    ghi_chu: Mapped[str | None] = mapped_column(String(300), nullable=True)
    thu_tu: Mapped[int] = mapped_column(Integer, default=0)


class TinHieu(Base):
    """Tín hiệu tổ máy (GĐ11): mỗi dòng là một tín hiệu trong bảng của một nhà máy, một loại (ready, TRIP, HT phụ dịch)"""
    __tablename__ = "tin_hieu"
    id: Mapped[int] = mapped_column(primary_key=True)
    nha_may: Mapped[str] = mapped_column(String(10))  # dn3 | dn4
    loai: Mapped[str] = mapped_column(String(20))  # ready | trip | phu-dich | mbt-tram
    tt: Mapped[int | None] = mapped_column(Integer, nullable=True)  # trống: tài liệu gốc không đánh số dòng này
    nhom: Mapped[str] = mapped_column(String(100), default="")  # nhóm trong bảng (ví dụ Kích từ); "" nếu bảng không chia nhóm
    thu_tu: Mapped[float] = mapped_column(Float, default=0)  # thứ tự hiện, theo tài liệu gốc
    tin_hieu: Mapped[str] = mapped_column(String(300))
    trang_thai: Mapped[str] = mapped_column(String(50), default="")
    chu_thich: Mapped[str] = mapped_column(Text, default="")
    vi_tri: Mapped[str] = mapped_column(Text, default="")
    ma: Mapped[str] = mapped_column(String(50), default="")


class KichBanMoPhong(Base):
    """Kịch bản mô phỏng sự cố (GĐ5): toàn bộ kịch bản lưu dạng JSON trong noi_dung; tên, nhóm chép ra cột để lọc"""
    __tablename__ = "kich_ban_mo_phong"
    id: Mapped[int] = mapped_column(primary_key=True)
    ma: Mapped[str] = mapped_column(String(60), unique=True)
    ten: Mapped[str] = mapped_column(String(300))
    nhom: Mapped[int] = mapped_column(Integer)  # 1 Tổ máy; 2 MBA và Trạm 220kV; 3 Tự dùng
    nha_may: Mapped[str] = mapped_column(String(10), default="DN4")
    nguon: Mapped[str] = mapped_column(String(300), default="")
    noi_dung: Mapped[dict] = mapped_column(JSON, default=dict)
    thu_tu: Mapped[int] = mapped_column(Integer, default=0)
    cap_nhat: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    an: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")  # ẩn: không hiện ở Mô phỏng, vẫn giữ trong kho


class NhanVien(Base):
    """Nhân viên dự sát hạch (GĐ7). Người đã nghỉ thì ẩn, giữ kết quả cũ"""
    __tablename__ = "nhan_vien"
    id: Mapped[int] = mapped_column(primary_key=True)
    ho_ten: Mapped[str] = mapped_column(String(120))
    chuc_danh: Mapped[str] = mapped_column(String(120), default="")
    an: Mapped[bool] = mapped_column(Boolean, default=False, server_default="0")


class KetQuaSatHach(Base):
    """Một lượt sát hạch (GĐ7). Chép tên người, tên kịch bản để kết quả vẫn đọc được khi kịch bản bị sửa hay xóa"""
    __tablename__ = "ket_qua_sat_hach"
    id: Mapped[int] = mapped_column(primary_key=True)
    nhan_vien_id: Mapped[int] = mapped_column(ForeignKey("nhan_vien.id"))
    ho_ten: Mapped[str] = mapped_column(String(120))
    luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    kich_ban_ma: Mapped[str] = mapped_column(String(60))
    kich_ban_ten: Mapped[str] = mapped_column(String(300))
    nhom: Mapped[int] = mapped_column(Integer)
    truong_hop: Mapped[str] = mapped_column(String(300))
    trinh_tu: Mapped[float] = mapped_column(default=0)
    thao_tac: Mapped[float] = mapped_column(default=0)
    thoi_gian: Mapped[float] = mapped_column(default=0)
    tong: Mapped[float] = mapped_column(default=0)
    dat: Mapped[bool] = mapped_column(Boolean, default=False)
    phan_hoi: Mapped[float | None] = mapped_column(nullable=True)
    tong_giay: Mapped[float] = mapped_column(default=0)
    buoc_sai: Mapped[list] = mapped_column(JSON, default=list)
    nhat_ky: Mapped[list] = mapped_column(JSON, default=list)


class LuotXem(Base):
    """Số lần mở từng sự cố ở trang tra cứu, đếm chung mọi người dùng (cho "Hay xem nhất")"""
    __tablename__ = "luot_xem"
    su_co_id: Mapped[int] = mapped_column(ForeignKey("su_co.id", ondelete="CASCADE"), primary_key=True)
    so: Mapped[int] = mapped_column(Integer, default=0)


class LuotDienTap(Base):
    """Một lượt diễn tập 7 bước (GĐ12): Học, Luyện hoặc Sát hạch. Lượt sát hạch cũ (GĐ7) được chép sang với cach_cham = "cu".
    Chép tên người, tên kịch bản để kết quả vẫn đọc được khi kịch bản bị sửa hay xóa"""
    __tablename__ = "luot_dien_tap"
    id: Mapped[int] = mapped_column(primary_key=True)
    nhan_vien_id: Mapped[int] = mapped_column(ForeignKey("nhan_vien.id"))
    ho_ten: Mapped[str] = mapped_column(String(120))
    cap: Mapped[str] = mapped_column(String(10))  # hoc | luyen | sat-hach
    luc: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    kich_ban_ma: Mapped[str] = mapped_column(String(60))
    kich_ban_ten: Mapped[str] = mapped_column(String(300))
    nhom: Mapped[int] = mapped_column(Integer)
    truong_hop_id: Mapped[str] = mapped_column(String(60), default="")
    truong_hop: Mapped[str] = mapped_column(String(300))
    nn_chon: Mapped[str | None] = mapped_column(String(300), nullable=True)
    nn_dung: Mapped[bool] = mapped_column(Boolean, default=False)
    ban_dau: Mapped[float | None] = mapped_column(nullable=True)  # Xử lý ban đầu (R16 từ 19/12/2026); None: lượt chấm trước đó hoặc kịch bản không có hành động ban đầu
    kiem_tra: Mapped[float | None] = mapped_column(nullable=True)  # None: kịch bản chưa có mục kiểm tra
    nguyen_nhan: Mapped[float | None] = mapped_column(nullable=True)
    hanh_dong: Mapped[float | None] = mapped_column(nullable=True)
    thoi_gian: Mapped[float] = mapped_column(default=0)
    tong: Mapped[float] = mapped_column(default=0)
    dat: Mapped[bool] = mapped_column(Boolean, default=False)
    loi_nghiem_trong: Mapped[list] = mapped_column(JSON, default=list)
    muc_da_kt: Mapped[list] = mapped_column(JSON, default=list)
    nhat_ky: Mapped[list] = mapped_column(JSON, default=list)
    bao_cao: Mapped[dict] = mapped_column(JSON, default=dict)
    buoc_sai: Mapped[list] = mapped_column(JSON, default=list)
    ghi_chu: Mapped[str] = mapped_column(Text, default="")
    tong_giay: Mapped[float] = mapped_column(default=0)
    cach_cham: Mapped[str] = mapped_column(String(5), default="moi")  # moi | cu
    # chỉ có ở lượt chấm theo cách cũ (R12)
    trinh_tu: Mapped[float | None] = mapped_column(nullable=True)
    thao_tac: Mapped[float | None] = mapped_column(nullable=True)
    phan_hoi: Mapped[float | None] = mapped_column(nullable=True)


class LichOn(Base):
    """Cần ôn lại (R19): mỗi người, mỗi kịch bản một dòng"""
    __tablename__ = "lich_on"
    __table_args__ = (UniqueConstraint("nhan_vien_id", "kich_ban_ma"),)
    id: Mapped[int] = mapped_column(primary_key=True)
    nhan_vien_id: Mapped[int] = mapped_column(ForeignKey("nhan_vien.id"))
    kich_ban_ma: Mapped[str] = mapped_column(String(60))
    han: Mapped[date] = mapped_column(Date)
    lan_dat: Mapped[int] = mapped_column(Integer, default=0)


class BoDeTracNghiem(Base):
    """Bộ đề trắc nghiệm (GĐ29): mỗi bộ một hàng, mã 'tc' (Trưởng ca) hoặc 'dhv' (Điều hành viên)"""
    __tablename__ = "bo_de_trac_nghiem"
    id: Mapped[int] = mapped_column(primary_key=True)
    ma: Mapped[str] = mapped_column(String(10), unique=True)
    ten: Mapped[str] = mapped_column(String(60))
    so_cau: Mapped[int] = mapped_column(Integer, default=50)
    phut: Mapped[int] = mapped_column(Integer, default=20)
    muc_dat: Mapped[int] = mapped_column(Integer, default=80)
    ky_hieu: Mapped[str] = mapped_column(String(10), default="ABC")
    ten_file: Mapped[str | None] = mapped_column(String(300), nullable=True)
    luc_nhap: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    file: Mapped[bytes | None] = mapped_column(LargeBinary, nullable=True)


class CauHoiTracNghiem(Base):
    """Một câu hỏi của bộ đề. Nhập lại file thì xóa hết câu cũ của bộ đề rồi thêm mới"""
    __tablename__ = "cau_hoi_trac_nghiem"
    id: Mapped[int] = mapped_column(primary_key=True)
    bo_de_id: Mapped[int] = mapped_column(ForeignKey("bo_de_trac_nghiem.id", ondelete="CASCADE"), index=True)
    stt: Mapped[str] = mapped_column(String(20))
    chuyen_mon: Mapped[str] = mapped_column(String(120), default="")
    bac: Mapped[str] = mapped_column(String(20), default="")
    noi_dung: Mapped[str] = mapped_column(Text)
    phuong_an: Mapped[list] = mapped_column(JSON, default=list)
    dap_an: Mapped[int] = mapped_column(Integer)  # vị trí phương án đúng, đếm từ 0
    tron: Mapped[bool] = mapped_column(Boolean, default=False)
    do_kho: Mapped[str] = mapped_column(String(30), default="")


class BaiThiLyThuyet(Base):
    """Một lượt Thi lý thuyết. Chép nội dung câu lúc thi để nhập lại bộ đề vẫn xem được bài cũ.
    luc_nop trống là bài đang làm (chưa nộp), không hiện trong kết quả"""
    __tablename__ = "bai_thi_ly_thuyet"
    id: Mapped[int] = mapped_column(primary_key=True)
    nhan_vien_id: Mapped[int] = mapped_column(ForeignKey("nhan_vien.id"))
    ho_ten: Mapped[str] = mapped_column(String(120))
    chuc_danh: Mapped[str] = mapped_column(String(60), default="")
    bo_de: Mapped[str] = mapped_column(String(10))
    ten_bo_de: Mapped[str] = mapped_column(String(60))
    ky_hieu: Mapped[str] = mapped_column(String(10), default="ABC")
    muc_dat: Mapped[int] = mapped_column(Integer, default=80)
    phut: Mapped[int] = mapped_column(Integer, default=20)
    luc_bat_dau: Mapped[datetime] = mapped_column(DateTime, default=datetime.now)
    luc_nop: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    so_cau: Mapped[int] = mapped_column(Integer, default=0)
    dung: Mapped[int] = mapped_column(Integer, default=0)
    phan_tram: Mapped[float] = mapped_column(default=0)
    dat: Mapped[bool] = mapped_column(Boolean, default=False)
    het_gio: Mapped[bool] = mapped_column(Boolean, default=False)
    cau: Mapped[list] = mapped_column(JSON, default=list)  # [{noiDung, phuongAn[], dapAn, chon}]
