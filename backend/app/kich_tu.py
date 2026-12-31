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
    "moiTuToiDa": 10.0,   # s, quá thời gian này chưa đạt ngưỡng thì báo lỗi 28 (tham số 305 FLASH MAX TIME)
    "tFireAll": 5.0,      # s, Fire all bằng từ dư trước khi tự đóng mồi từ (tham số 311 t FIREALL FLASH, sổ setting 2025)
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
    # GĐ32 – các bộ giới hạn (sổ so sánh setting hệ thống kích từ ĐN4 2025)
    "ghIeTh": 110.0,  # 1301 REF1 IETH, % dòng kích từ định mức
    "ghIeMax": 200.0,  # 1303 REF1 IEMAX
    "ghIeT": 10.0,  # 1305 TIME IEMAX SEL, s
    "ghIeTc": 1.0,  # 1306 TC IERED MAX-TH, s
    "ghIeNguoi": 100.0,  # 1307 TIME IE BACK INT, s
    "ghITh": 105.0,  # 1401 REF1 I MACH TH, % dòng stator định mức
    "ghIEq": 130.0,  # 1403 I MACH EQUIVALENT
    "ghIT": 10.0,  # 1404 TIME I EQUIVALENT, s
    "ghITc": 1.0,  # 1405 TC I MACH RED, s
    "ghINguoi": 100.0,  # 1406 TIME I BACK INT, s
    "qp0": -40.0,  # 1501 REF0 Q(P) LIM, % của S định mức
    "qp25": -40.0,  # 1502
    "qp50": -36.0,  # 1503
    "qp75": -28.0,  # 1504
    "qp100": -20.0,  # 1505
    "ghIeMin": 0.0,  # 1507 REF IEMIN LIM AVR, %
    "vhzDoc": 105.0,  # 1911 REF V/Hz LIM AVR, %
    "vhzU": 105.0,  # 1912 REF UMAX fNOM AVR, %
    "vhzMax": 115.0,  # 1913 REF UMAX AVR, %
    "vhzTre": 0.0,  # 1914 DELAY V/Hz LIM, s
    # GĐ33 – MVar control (giữ Q)
    "qToc": 2.0,    # MVAr/s, tốc độ đưa Q về Q đặt
    "qMin": -104.0,  # MVAr, Q đặt nhỏ nhất
    "qMax": 104.0,   # MVAr, Q đặt lớn nhất
    "qBuoc": 5.0,   # MVAr mỗi lần bấm ▲▼
    # GĐ34 – PSS (sổ setting 2025, báo cáo thử nghiệm 2020)
    "pssKs1": 14.0,   # 2003 PSS KS1
    "pssPMin": 50.0,  # 2019 PSS P MACH MIN, % SB
    "pssUMin": 90.0,  # 2021 PSS U MACH MIN, %
    "pssUMax": 110.0,  # 2020 PSS U MACH MAX, %
    "pssTOn": 5.0,    # 2032 PSS T-ON, s
    "pssGh": 5.0,     # 2023/2024 PSS UST MAX/MIN, %
    "hQt": 3.3,       # s, hằng số quán tính (tính ngược từ dao động 1,6 Hz năm 2020)
    "skSut": 60.0,    # %, áp lưới còn lại khi sự cố lưới thoáng qua 100 ms
    # GĐ35 – sự cố (người dùng xác nhận 30/12/2026)
    "scTocMax": 150.7,  # %, tốc độ vọt tối đa khi cắt 901 ở 170 MW (thử sa thải thật)
    "scTocVe": 30.0,    # s, bộ điều tốc kéo tốc độ về 100 %
    "bv40Tre": 0.5,     # s, trễ bảo vệ 40
    "nguon": "Biên bản thí nghiệm hở mạch / ngắn mạch H1 3/2012; phụ lục 1 báo cáo thử nghiệm kích từ 12/2020 "
             "(SOFTSTART RAMP 8 s, REF UMAX fNOM 105 %, RAMP TIME REF 60 s); hướng dẫn vận hành HD-QT-VH4-04-06; "
             "T'd0 6 s tính từ thử bước −5 % năm 2020; bộ giới hạn theo sổ so sánh setting hệ thống kích từ ĐN4 (2025)",
}

SO = ("uDm", "rKt", "td0", "moiTuNguong", "moiTuToiDa", "tFireAll", "khoiDongMem", "spMin", "spMax", "buoc", "docGiu", "uDu", "tLenToc",
      "sDm", "pMax", "iDm", "ieDm", "xd", "xq", "xe", "heSoIe", "uLuoiChuan", "hoaGoc", "hoaDf", "hoaDu", "tDongMC",
      "truotHoa", "docTai", "buocLuoi", "manMin", "manMax", "docGiuMan", "ghIeTh", "ghIeMax", "ghIeT", "ghIeTc", "ghIeNguoi", "ghITh", "ghIEq", "ghIT", "ghITc", "ghINguoi", "qp0", "qp25", "qp50", "qp75", "qp100", "ghIeMin", "vhzDoc", "vhzU", "vhzMax", "vhzTre", "qToc", "qMin", "qMax", "qBuoc", "pssKs1", "pssPMin", "pssUMin", "pssUMax", "pssTOn", "pssGh", "hQt", "skSut", "scTocMax", "scTocVe", "bv40Tre")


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
    if not 0 <= gt["tFireAll"] <= 60:
        return "Thời gian Fire all trước khi mồi từ ghi bằng giây, từ 0 đến 60, ví dụ 5"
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
    return kiem_tra_gioi_han(gt)


def kiem_tra_gioi_han(gt: dict) -> str | None:
    """GĐ32: trị số các bộ giới hạn."""
    if not 50 <= gt["ghIeTh"] <= 300:
        return "Mức nhiệt dòng kích từ (1301) ghi theo % dòng kích từ định mức, từ 50 đến 300, ví dụ 110"
    if not gt["ghIeTh"] < gt["ghIeMax"] <= 500:
        return "Mức nhiệt dòng kích từ phải nhỏ hơn mức trần (1303), trần tối đa 500 %"
    if not 0.1 <= gt["ghIeT"] <= 1000:
        return "Thời gian ở trần dòng kích từ (1305) ghi bằng giây, từ 0,1 đến 1000, ví dụ 10"
    if not 0.01 <= gt["ghIeTc"] <= 100:
        return "Hằng số hạ mức dòng kích từ (1306) ghi bằng giây, từ 0,01 đến 100, ví dụ 1"
    if not 1 <= gt["ghIeNguoi"] <= 10000:
        return "Thời gian nguội dòng kích từ (1307) ghi bằng giây, từ 1 đến 10000, ví dụ 100"
    if not 50 <= gt["ghITh"] <= 300:
        return "Mức nhiệt dòng stator (1401) ghi theo % dòng stator định mức, từ 50 đến 300, ví dụ 105"
    if not gt["ghITh"] < gt["ghIEq"] <= 500:
        return "Mức nhiệt dòng stator phải nhỏ hơn mức quy đổi (1403), tối đa 500 %"
    if not 0.1 <= gt["ghIT"] <= 1000:
        return "Thời gian ở mức quy đổi dòng stator (1404) ghi bằng giây, từ 0,1 đến 1000, ví dụ 10"
    if not 0.01 <= gt["ghITc"] <= 100:
        return "Hằng số hạ mức dòng stator (1405) ghi bằng giây, từ 0,01 đến 100, ví dụ 1"
    if not 1 <= gt["ghINguoi"] <= 10000:
        return "Thời gian nguội dòng stator (1406) ghi bằng giây, từ 1 đến 10000, ví dụ 100"
    qp = [gt[k] for k in ("qp0", "qp25", "qp50", "qp75", "qp100")]
    if not all(-150 <= q <= 0 for q in qp):
        return "Đường thiếu kích từ Q(P) (1501–1505) ghi theo % của công suất định mức, từ −150 đến 0, ví dụ −40"
    if any(b < a for a, b in zip(qp, qp[1:])):
        return "Đường thiếu kích từ Q(P): Q giới hạn phải đi lên hoặc bằng khi P tăng (ví dụ −40, −40, −36, −28, −20)"
    if not 0 <= gt["ghIeMin"] <= 100:
        return "Dòng kích từ nhỏ nhất (1507) ghi theo % dòng kích từ định mức, từ 0 đến 100, ví dụ 0"
    if not 50 <= gt["vhzDoc"] <= 200:
        return "Độ dốc V/Hz (1911) ghi theo %, từ 50 đến 200, ví dụ 105"
    if not 100 <= gt["vhzU"] <= 150:
        return "Điện áp tối đa ở tần số định mức (1912) ghi theo %, từ 100 đến 150, ví dụ 105"
    if not gt["vhzU"] <= gt["vhzMax"] <= 150:
        return "Điện áp tối đa tuyệt đối (1913) phải từ mức 1912 trở lên, tối đa 150 %"
    if not 0 <= gt["vhzTre"] <= 600:
        return "Thời gian trễ V/Hz (1914) ghi bằng giây, từ 0 đến 600, ví dụ 0"
    if not 0.1 <= gt["qToc"] <= 50:
        return "Tốc độ giữ Q ghi bằng MVAr mỗi giây, từ 0,1 đến 50, ví dụ 2"
    if not (-300 <= gt["qMin"] < gt["qMax"] <= 300):
        return "Dải Q đặt: Q nhỏ nhất phải nhỏ hơn Q lớn nhất, trong khoảng −300 đến 300 MVAr, ví dụ −104 và 104"
    if not 0.5 <= gt["qBuoc"] <= 50:
        return "Bước Q mỗi lần bấm ghi bằng MVAr, từ 0,5 đến 50, ví dụ 5"
    if not 0 <= gt["pssKs1"] <= 60:
        return "Hệ số khuếch đại PSS KS1 (2003) từ 0 đến 60, ví dụ 14"
    if not 0 <= gt["pssPMin"] <= 100:
        return "Công suất nhỏ nhất để PSS làm việc (2019) ghi theo %, từ 0 đến 100, ví dụ 50"
    if not 50 <= gt["pssUMin"] < gt["pssUMax"] <= 150:
        return "Dải điện áp PSS làm việc (2021/2020): điện áp nhỏ nhất phải nhỏ hơn lớn nhất, trong 50–150 %, ví dụ 90 và 110"
    if not 0 <= gt["pssTOn"] <= 60:
        return "Thời gian chờ PSS vào làm việc (2032) ghi bằng giây, từ 0 đến 60, ví dụ 5"
    if not 0.5 <= gt["pssGh"] <= 20:
        return "Giới hạn tín hiệu PSS (2023) ghi theo %, từ 0,5 đến 20, ví dụ 5"
    if not 1 <= gt["hQt"] <= 15:
        return "Hằng số quán tính H ghi bằng giây, từ 1 đến 15, ví dụ 3,3"
    if not 0 <= gt["skSut"] < 100:
        return "Mức áp lưới còn lại khi sự cố lưới thoáng qua ghi theo %, từ 0 đến dưới 100, ví dụ 60"
    if not 100 < gt["scTocMax"] <= 200:
        return "Tốc độ vọt tối đa khi cắt 901 ghi theo %, trên 100 đến 200, ví dụ 150,7"
    if not 1 <= gt["scTocVe"] <= 300:
        return "Thời gian bộ điều tốc kéo tốc độ về 100 % ghi bằng giây, từ 1 đến 300, ví dụ 30"
    if not 0 <= gt["bv40Tre"] <= 10:
        return "Trễ bảo vệ 40 ghi bằng giây, từ 0 đến 10, ví dụ 0,5"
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
