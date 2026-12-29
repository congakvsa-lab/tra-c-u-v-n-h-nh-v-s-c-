"""Trị số cho trang Mô phỏng hệ thống kích từ UNITROL 5000 (GĐ30, F151).

Lưu trong bảng cai_dat (một khóa, dạng JSON). Mọi tính toán mô phỏng chạy trên trình duyệt;
máy chủ chỉ cấp và lưu trị số."""
import copy
import json

from sqlalchemy.orm import Session

from app.models import CaiDat

KHOA = "tri_so_kich_tu"

MAC_DINH = {
    # Đặc tính không tải H1 (biên bản thí nghiệm 3/2012, khi tăng): [điện áp đầu cực %, dòng kích từ A]
    "dacTinh": [[0, 0], [10, 68], [20, 137], [30, 202], [40, 270], [50, 340], [60, 411], [70, 492],
                [80, 566], [90, 659], [100, 785], [105, 865], [110, 942], [120, 1186], [125, 1389]],
    "uDm": 15.75,        # kV
    "rKt": 0.18,         # Ω, điện trở cuộn kích từ (thí nghiệm ngắn mạch 124 V / 687 A)
    "td0": 6.0,          # s, hằng số thời gian cuộn kích từ khi không tải (chưa bão hòa)
    "moiTuNguong": 10.0,  # %, điện áp đầu cực ngắt mồi từ (tham số 304 FLASH OFF LEVEL trên tủ)
    "moiTuToiDa": 10.0,   # s, quá thời gian này chưa đạt ngưỡng thì báo lỗi 28
    "khoiDongMem": 8.0,   # s, SOFTSTART RAMP
    "spMin": 90.0,        # %, giới hạn dưới điểm đặt
    "spMax": 105.0,       # %, REF UMAX fNOM
    "buoc": 1.0,          # %, mỗi lần bấm tăng / giảm
    "docGiu": 60.0,       # s, RAMP TIME REF: giữ phím chạy hết dải spMin–spMax
    "uDu": 0.6,           # %, điện áp dư sau dập từ
    "tLenToc": 33.0,      # s, tuabin từ 0 lên tốc độ định mức
    # GĐ31 – hòa lưới và điều khiển Q
    "sDm": 200.0,         # MVA
    "pMax": 170.0,        # MW, công suất tuabin tối đa
    "iDm": 7331.0,        # A, dòng stator định mức
    "ieDm": 1430.0,       # A, dòng kích từ định mức
    "xd": 1.0,            # đvtđ (theo tỉ số ngắn mạch thí nghiệm 1,14)
    "xq": 0.6147,         # đvtđ
    "xe": 0.18,           # đvtđ, T1 0,13 + lưới tương đương 0,05
    "heSoIe": 881.0,      # A cho mỗi đvtđ sức điện động vượt điện áp đầu cực
    "uLuoiChuan": 230.0,  # kV, nấc T1 230/15,75 kV
    "hoaGoc": 30.0,       # °, điều kiện hòa
    "hoaDf": 0.25,        # Hz
    "hoaDu": 10.0,        # %
    "tDongMC": 0.1,       # s, thời gian đóng 901
    "truotHoa": 0.1,      # Hz, độ trượt đích của bộ hòa
    "docTai": 3.0,        # MW/s
    "buocLuoi": 0.45,     # %, mỗi lần bấm khi đã hòa lưới (≈ 5 MVAr)
    # MANUAL theo tủ: 2105 LL REF MANUAL 0 %, 2106 HL REF MANUAL 110 % (theo dòng kích từ định mức), 2103 RAMP 300 s
    "manMin": 0.0,
    "manMax": 110.0,
    "docGiuMan": 300.0,
    "nguon": "Biên bản thí nghiệm hở mạch / ngắn mạch H1 3/2012; phụ lục 1 báo cáo thử nghiệm kích từ 12/2020 "
             "(SOFTSTART RAMP 8 s, REF UMAX fNOM 105 %, RAMP TIME REF 60 s); hướng dẫn vận hành HD-QT-VH4-04-06; "
             "T'd0 6 s tính từ thử bước −5 % năm 2020",
}

SO = ("uDm", "rKt", "td0", "moiTuNguong", "moiTuToiDa", "khoiDongMem", "spMin", "spMax", "buoc", "docGiu", "uDu", "tLenToc",
      "sDm", "pMax", "iDm", "ieDm", "xd", "xq", "xe", "heSoIe", "uLuoiChuan", "hoaGoc", "hoaDf", "hoaDu", "tDongMC",
      "truotHoa", "docTai", "buocLuoi", "manMin", "manMax", "docGiuMan")


def doc(db: Session) -> dict:
    gt = copy.deepcopy(MAC_DINH)
    cd = db.get(CaiDat, KHOA)
    if cd:
        luu = json.loads(cd.gia_tri)
        for k in SO:
            if isinstance(luu.get(k), (int, float)):
                gt[k] = float(luu[k])
        if isinstance(luu.get("dacTinh"), list):
            gt["dacTinh"] = [[float(u), float(a)] for u, a in luu["dacTinh"]]
        if isinstance(luu.get("nguon"), str):
            gt["nguon"] = luu["nguon"]
    return gt


def kiem_tra(gt: dict) -> str | None:
    d = gt["dacTinh"]
    if not 3 <= len(d) <= 30:
        return "Đặc tính không tải cần từ 3 đến 30 điểm"
    if d[0] != [0, 0]:
        return "Điểm đầu của đặc tính không tải phải là 0 % – 0 A"
    for (u1, a1), (u2, a2) in zip(d, d[1:]):
        if not (u2 > u1 and a2 > a1):
            return "Đặc tính không tải: điện áp và dòng kích từ phải tăng dần theo từng điểm"
    if d[-1][0] < 105 or d[-1][0] > 200:
        return "Đặc tính không tải phải có điểm từ 105 % trở lên (để đủ dải điểm đặt), tối đa 200 %"
    if not 0 < gt["uDm"] <= 30:
        return "Điện áp định mức ghi bằng kV, ví dụ 15,75"
    if not 0.01 <= gt["rKt"] <= 2:
        return "Điện trở cuộn kích từ ghi bằng Ω, ví dụ 0,18"
    if not 0.5 <= gt["td0"] <= 20:
        return "Hằng số thời gian cuộn kích từ ghi bằng giây, từ 0,5 đến 20, ví dụ 6"
    if not 5 <= gt["moiTuNguong"] <= 80:
        return "Ngưỡng ngắt mồi từ ghi theo % điện áp, từ 5 đến 80, ví dụ 30"
    if not 1 <= gt["moiTuToiDa"] <= 60:
        return "Thời gian mồi từ tối đa ghi bằng giây, từ 1 đến 60, ví dụ 10"
    if not 0 <= gt["khoiDongMem"] <= 60:
        return "Thời gian khởi động mềm ghi bằng giây, từ 0 đến 60, ví dụ 8"
    if not (50 <= gt["spMin"] < 100 < gt["spMax"] <= 130):
        return "Giới hạn điểm đặt: dưới nhỏ hơn 100 % (ví dụ 90), trên lớn hơn 100 % (ví dụ 105), tối đa 130 %"
    if gt["spMax"] > d[-1][0]:
        return "Giới hạn trên của điểm đặt vượt quá điểm cuối của đặc tính không tải"
    if not 0.1 <= gt["buoc"] <= 5:
        return "Bước tăng giảm ghi theo %, từ 0,1 đến 5, ví dụ 1"
    if not 5 <= gt["docGiu"] <= 600:
        return "Thời gian chạy hết dải khi giữ phím ghi bằng giây, từ 5 đến 600, ví dụ 60"
    if not 0 <= gt["uDu"] <= 5:
        return "Điện áp dư ghi theo %, từ 0 đến 5, ví dụ 0,6"
    if not 5 <= gt["tLenToc"] <= 300:
        return "Thời gian tuabin lên tốc độ ghi bằng giây, từ 5 đến 300, ví dụ 33"
    if not 10 <= gt["sDm"] <= 2000:
        return "Công suất biểu kiến định mức ghi bằng MVA, ví dụ 200"
    if not 0 < gt["pMax"] <= gt["sDm"]:
        return "Công suất tuabin tối đa ghi bằng MW, lớn hơn 0 và không quá công suất định mức (ví dụ 170)"
    if not 100 <= gt["iDm"] <= 100000:
        return "Dòng stator định mức ghi bằng A, ví dụ 7331"
    if not d[-1][1] * 0.5 <= gt["ieDm"] <= 10000:
        return "Dòng kích từ định mức ghi bằng A, ví dụ 1430"
    if not (0.3 <= gt["xq"] <= gt["xd"] <= 3):
        return "Điện kháng: Xq từ 0,3 và không lớn hơn Xd; Xd tối đa 3 (ví dụ Xd 1,0, Xq 0,6147)"
    if not 0.02 <= gt["xe"] <= 1:
        return "Điện kháng T1 + lưới ghi theo đơn vị tương đối, từ 0,02 đến 1, ví dụ 0,18"
    if not 100 <= gt["heSoIe"] <= 5000:
        return "Hệ số dòng kích từ ghi bằng A, từ 100 đến 5000, ví dụ 881"
    if not 100 <= gt["uLuoiChuan"] <= 600:
        return "Áp lưới quy chuẩn (nấc T1) ghi bằng kV, ví dụ 230"
    if not 1 <= gt["hoaGoc"] <= 60:
        return "Góc hòa cho phép ghi bằng độ, từ 1 đến 60, ví dụ 30"
    if not 0.01 <= gt["hoaDf"] <= 1:
        return "Lệch tần số cho phép khi hòa ghi bằng Hz, từ 0,01 đến 1, ví dụ 0,25"
    if not 0.5 <= gt["hoaDu"] <= 20:
        return "Lệch áp cho phép khi hòa ghi theo %, từ 0,5 đến 20, ví dụ 10"
    if not 0 <= gt["tDongMC"] <= 1:
        return "Thời gian đóng máy cắt 901 ghi bằng giây, từ 0 đến 1, ví dụ 0,1"
    if not 0.01 <= gt["truotHoa"] < gt["hoaDf"]:
        return "Độ trượt đích của bộ hòa ghi bằng Hz, nhỏ hơn lệch tần số cho phép (ví dụ 0,1)"
    if not 0.1 <= gt["docTai"] <= 50:
        return "Tốc độ tăng giảm tải ghi bằng MW/s, từ 0,1 đến 50, ví dụ 3"
    if not 0.05 <= gt["buocLuoi"] <= 5:
        return "Bước tăng giảm khi đã hòa lưới ghi theo %, từ 0,05 đến 5, ví dụ 0,45"
    if not (0 <= gt["manMin"] < gt["manMax"] <= 200):
        return "Dải điểm đặt MANUAL ghi theo % dòng kích từ định mức: dưới từ 0, trên lớn hơn dưới, tối đa 200 % (ví dụ 0 và 110)"
    if gt["manMax"] / 100 * gt["ieDm"] < dong_khong_tai(d):
        return "Giới hạn trên MANUAL phải đủ đưa máy lên không tải định mức"
    if not 10 <= gt["docGiuMan"] <= 3600:
        return "Thời gian chạy hết dải MANUAL khi giữ phím ghi bằng giây, từ 10 đến 3600, ví dụ 300"
    return None


def dong_khong_tai(d: list) -> float:
    for u, a in d:
        if u == 100:
            return a
    for (u1, a1), (u2, a2) in zip(d, d[1:]):
        if u1 < 100 < u2:
            return a1 + (a2 - a1) * (100 - u1) / (u2 - u1)
    return d[-1][1]


def ghi(db: Session, gt: dict) -> dict:
    cd = db.get(CaiDat, KHOA)
    chu = json.dumps(gt, ensure_ascii=False)
    if cd:
        cd.gia_tri = chu
    else:
        db.add(CaiDat(khoa=KHOA, gia_tri=chu))
    db.commit()
    return doc(db)


def khoi_phuc(db: Session) -> dict:
    cd = db.get(CaiDat, KHOA)
    if cd:
        db.delete(cd)
        db.commit()
    return doc(db)
