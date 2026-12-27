"""Trị số chỉnh định rơ le cho trang Mô phỏng Rơ le: 87G/87T (GĐ14, F47), 21 (GĐ15, F54), 40 (GĐ16, F61), 78 (GĐ17, F67), 64S (GĐ18, F74), 32 (GĐ19, F79), 46 (GĐ20), 59 (GĐ21, F89) và 27 (GĐ22, F96).

Lưu trong bảng cai_dat (một khóa, dạng JSON). Mọi tính toán của trang học chạy trên trình duyệt;
máy chủ chỉ cấp và lưu trị số."""
import copy
import json

from sqlalchemy.orm import Session

from app.models import CaiDat

KHOA = "tri_so_ro_le"
TEN_SO = ("idmin", "e1", "e2", "s2", "s3", "unr")

MAC_DINH = {
    "g": {"idmin": 0.2, "e1": 0.5, "e2": 3.0, "s2": 0.30, "s3": 0.80, "unr": 10.0},
    "t": {"idmin": 0.5, "e1": 1.25, "e2": 3.0, "s2": 0.50, "s3": 0.80, "unr": 6.0},
    "ben15": {"inPrim": 7331.4, "ct": 10000.0},
    "ben220": {"inPrim": 502.0, "ct": 1200.0},
    "nguon": "Phiếu chỉnh định REG670; biên bản thí nghiệm RJ1A, RJ1B ngày 16/02/2012",
    # Bảo vệ khoảng cách 21 (Đồng Nai 4): bán kính vùng (Ω sơ cấp), trễ (s), góc đặc tính (độ),
    # hệ số Ω thứ cấp = Ω sơ cấp × k, tổng trở T1 và Xd" máy phát (Ω sơ cấp). Số đo thực tế theo biên bản.
    "kc": {"z1": 0.2, "z2": 0.26, "t1": 2.0, "t2": 2.5, "g1": 80.0, "g2": 85.0,
           "k": 69.84, "zT1": 0.161, "zMF": 0.223},
    "nguon21": "Biên bản thí nghiệm bảo vệ 21 tổ máy H1, H2 (số đo thực tế)",
    # Bảo vệ mất kích từ 40: ZB (Ω thứ cấp), offset và đường kính (% ZB), trễ (s); máy phát Xd, X'd, Xq
    # (tương đối, 200 MVA), T'd0 (s, giả định); T1 và lưới 220 kV tương đương (tương đối, lưới là giả định)
    "kt": {"zb": 86.9, "off": 10.0, "dk": 100.0, "t": 0.5, "xd": 0.8606, "xdp": 0.2548, "xq": 0.6147,
           "td0": 6.0, "xt": 0.13, "xs": 0.05},
    "nguon40": "Phiếu chỉnh định REG670 (UEX1); biên bản thí nghiệm bảo vệ 40 tổ máy H1; lý lịch máy phát SF170-24/7250",
    # Bảo vệ mất đồng bộ 78: ZA, ZB, ZC (% ZBase), ZBase (Ω thứ cấp), góc khởi động / cắt (độ), số lần trượt
    # vùng 1, vùng 2 bật/tắt và số lần trượt vùng 2; H (s), đường dây tới điểm ⑦ (tương đối) và tỉ số áp máy phát / áp lưới
    # khi bơm dao động (ke) là giả định
    "db": {"za": 22.3, "zb": 28.96, "zc": 14.0, "zbase": 86.903, "sa": 60.0, "ta": 80.0,
           "n1": 1.0, "v2": False, "n2": 2.0, "h": 3.0, "xdd": 0.06, "ke": 1.1},
    "nguon78": "Tài liệu 78 (REG670 – chức năng trượt cực), tổ máy H1",
    # Bảo vệ chạm đất stato 64S = 59N + 64N: ngưỡng (% điện áp pha), trễ (s), Beta, UN3rdH< và UT3BlkLevel (%),
    # điện áp pha cơ sở quy về thứ cấp (V); hài bậc 3 lúc bình thường E3 (% điện áp pha) và phần ở trung tính a (%) là ước lượng
    "cd": {"u59": 10.0, "t59": 2.0, "uf": 5.0, "tf": 0.5, "beta": 1.0, "un3": 2.0, "ut3blk": 4.0, "t3": 3.0,
           "ubN": 57.918, "ubTD": 36.66, "ubT3": 110.35, "e3": 10.0, "a": 45.0},
    "nguon64": "Tài liệu tính toán bảo vệ chạm đất 100 % stato và biên bản thí nghiệm mục 2.14 (59N, 64N) tổ máy H1, REG670 STE1",
    # Bảo vệ công suất ngược 32: ngưỡng (% SB), dòng và áp định mức tính SB (A, V), trễ (s), mức khóa dòng/áp (%)
    "cs": {"pct": 2.2, "ib": 7331.0, "ub": 15750.0, "t": 0.5, "khoa": 5.0},
    "nguon32": "Phiếu chỉnh định bảo vệ 32 tổ máy H1; biên bản thí nghiệm mục 2.5 (bơm 0,1 A, tác động 10,2 V, 0,533 s)",
    # Bảo vệ dòng thứ tự nghịch 46: IB (A); cấp 1 báo động (% IB, s); cấp 2 cắt (% IB) theo t = (A/((I2/I2đặt)^P − C) + B)·K
    "ns": {"ib": 7331.0, "aPct": 13.0, "aT": 3.0, "tPct": 10.0, "A": 40.0, "P": 2.0, "B": 0.0, "C": 1.0, "K": 1.0},
    "nguon46": "Phiếu chỉnh định bảo vệ 46 tổ máy H1; biên bản thí nghiệm bảo vệ dòng thứ tự nghịch (TI trung tính 10000/1)",
    # Bảo vệ quá điện áp 59: ngưỡng (% UB), điện áp định mức UB (V), thời gian trễ (s)
    "qa": {"pct": 130.0, "ub": 15750.0, "t": 0.5},
    "nguon59": "Phiếu chỉnh định bảo vệ 59 tổ máy H1 (cấp 1: 130 % UB, độc lập, 0,5 s); biên bản thử: tác động 82,53–82,56 V, 0,536–0,54 s",
    # Bảo vệ kém điện áp 27: ngưỡng, mức khóa, mức khóa chức năng (% UB), UB (V), thời gian (s)
    "ka": {"pct": 70.0, "ub": 15750.0, "t": 5.0, "khoa": 20.0, "blk": 10.0, "tBlk": 5.2},
    "nguon27": "Phiếu chỉnh định bảo vệ 27 tổ máy H1 (70 % UB, độc lập, 5 s; khóa khi một pha < 20 % UB; IntBlkStVal1 10 % UB, tBlkUV1 5,2 s); biên bản thử: tác động 44,40–44,66 V, 5,024–5,08 s; khóa đo 13,1 V",
    "ts81": {"ub": 15750.0, "khoa": 50.0, "hF1": 51.2, "hT1": 0.5, "hF2": 51.2, "hT2": 0.5, "hF3": 51.2, "hT3": 0.5,
             "lF1": 48.5, "lT1": 60.0, "lF2": 47.5, "lT2": 30.0, "lF3": 46.0, "lT3": 0.5},
    "ts24": {"ub": 15750.0, "a1": 110.0, "t1": 5.0, "vLo": 110.0, "vHi": 140.0, "x2": 116.0, "x3": 122.0, "x4": 128.0, "x5": 136.0,
             "p1": 7200.0, "p2": 3600.0, "p3": 1800.0, "p4": 900.0, "p5": 450.0, "p6": 225.0, "tMin": 7.0, "tMax": 1000.0},
    "nguon24": "Bộ cài đặt 24G tổ máy H1 (người dùng gửi 25/12/2026): cấp 1 V/Hz > 110 % UB/f, 5 s, độc lập, báo động; cấp 2 đặc tuyến tự lập, V/Hz > 110 %, V/Hz >> 140 %, tMax 1000 s; điểm đặc tuyến 110 % 7200 s, 116 % 3600 s, 122 % 1800 s, 128 % 900 s, 136 % 450 s, 140 % 225 s; từ 140 % (88,91 V ở 50 Hz) cắt sau 7 s (người dùng xác nhận; phiếu ghi tMin 0,5 s). Biên bản thử cũ: cấp 1 69,2 V 5,031 s; cấp 2 87 V 340 s, 89,5 V 7,022 s",
    # Bảo vệ chạm đất rotor 64R: ngưỡng điện trở (kΩ) và thời gian (s) hai cấp; Rp, R (Ω); tụ chặn C (µF); áp bơm (V)
    "ts64r": {"r1": 5.0, "t1": 2.0, "r2": 1.0, "t2": 1.0, "rp": 220.0, "r": 220.0, "c": 6.8, "uBom": 41.0},
    "nguon64r": "Phiếu chỉnh định và biên bản thử 64R tổ máy H1 (người dùng gửi 26/12/2026): bộ bơm RXTTE4 + REG670; cấp 1 5 kΩ, 2 s, báo tín hiệu; cấp 2 1 kΩ, 1 s, cắt MC 901, FCB, dừng máy; Rp 220 Ω (RJ1D), R 220 Ω, C 6,8 µF; nguồn bơm từ TU9T1 (110 V vào nấc 120 V, áp bơm khoảng 41 V). Biên bản: 5 kΩ tác động 2 s, 1 kΩ tác động 1 s",
    # Bảo vệ quá dòng kiểm tra áp 27/50 ("chết máy"): I> (% IB), IB (A), U< cho phép và U> khóa (% UB), thời gian (s), UB (V)
    "ts50": {"iPct": 150.0, "ib": 7332.0, "uMo": 70.0, "uKhoa": 80.0, "t": 3.0, "ub": 15750.0},
    "nguon50": "Phiếu chỉnh định và biên bản thử 27/50 (bảo vệ chết máy) tổ máy H1 (người dùng gửi 26/12/2026): I> 150 % IB (IB 7332 A, 1,0998 A thứ cấp); U< 70 % UB cho phép, U> 80 % UB khóa, dùng điện áp dây lớn nhất; 3 s; cắt MC 901, khởi tạo chống hỏng máy cắt đầu cực. Biên bản: khóa 50,3 V, mở 44,4 V (3 pha), một pha 87,1 / 76,9 V; I 1,1 A; 3,01–3,04 s",
    # Bảo vệ so lệch ngang máy phát 51GN: ngưỡng (A sơ cấp), tỷ số TI 21TA0, thời gian cài (s), thời gian thực đo (s)
    "ts51gn": {"a": 2500.0, "ct": 1000.0, "t": 0.0, "tThuc": 0.04},
    "nguon51gn": "Phiếu chỉnh định và biên bản thử 51GN (so lệch ngang máy phát) tổ máy H1 (người dùng gửi 27/12/2026): I > 2500 A (2,5 A thứ cấp), TI 21TA0 G TRANSVERSE 1000/1 A 5P20, thời gian cài 0 s; cắt GCB (MC 901), FCB, dừng máy, tín hiệu. Biên bản: đo lường bơm 1 A hiển thị 999,5 A; tác động 2,5 A, 0,04 s",
    "nguon81": "Phiếu chỉnh định bảo vệ 81 tổ máy H1: 81H theo phiếu mới Điều độ A0 (cấp 1–3: 51,2 Hz / 0,5 s; phiếu cũ 51,5 Hz / 180 s, 52 Hz / 30 s, 54 Hz / 0,5 s); 81L 48,5 Hz / 60 s, 47,5 Hz / 30 s, 46 Hz / 0,5 s; khóa U1 < 50 % UB. Biên bản thử: 81H 54 Hz đo 0,68 s; 81L 48,498 / 47,498 / 45,998 Hz, 60,16 / 30,18 / 0,676 s; khóa đo 32,1–33,3 V",
}


def doc(db: Session) -> dict:
    gt = copy.deepcopy(MAC_DINH)
    cd = db.get(CaiDat, KHOA)
    if cd:
        luu = json.loads(cd.gia_tri)
        for k in ("g", "t", "ben15", "ben220", "kc", "kt", "cd", "cs", "ns", "qa", "ka", "ts81", "ts24", "ts64r", "ts50", "ts51gn"):
            if isinstance(luu.get(k), dict):
                gt[k].update({x: float(v) for x, v in luu[k].items() if x in gt[k]})
        if isinstance(luu.get("db"), dict):
            gt["db"].update({x: (bool(v) if x == "v2" else float(v)) for x, v in luu["db"].items() if x in gt["db"]})
        for k in ("nguon", "nguon21", "nguon40", "nguon78", "nguon64", "nguon32", "nguon46", "nguon59", "nguon27", "nguon81", "nguon24", "nguon64r", "nguon50", "nguon51gn"):
            if isinstance(luu.get(k), str):
                gt[k] = luu[k]
    return gt


def kiem_tra(gt: dict) -> str | None:
    """Trả về câu báo lỗi (tiếng Việt) hoặc None nếu hợp lệ."""
    ten = {"g": "87G", "t": "87T / 87GT"}
    for k in ("g", "t"):
        s = gt[k]
        if any(s[x] <= 0 for x in TEN_SO):
            return f"{ten[k]}: mọi trị số phải lớn hơn 0"
        if s["e2"] < s["e1"]:
            return f"{ten[k]}: hết đoạn 2 phải lớn hơn hoặc bằng hết đoạn 1"
        if s["s2"] > 2 or s["s3"] > 2:
            return f"{ten[k]}: độ dốc ghi dạng số thập phân, ví dụ 30% ghi 0,3"
        if s["unr"] <= s["idmin"]:
            return f"{ten[k]}: ngưỡng cắt không hãm phải lớn hơn ngưỡng cắt nhạy IdMin"
    for k, ten_ben in (("ben15", "phía 15,75 kV"), ("ben220", "phía 220 kV")):
        if gt[k]["inPrim"] <= 0 or gt[k]["ct"] <= 0:
            return f"Dòng định mức và tỉ số CT {ten_ben} phải lớn hơn 0"
    kc = gt["kc"]
    if any(kc[x] <= 0 for x in kc):
        return "21: mọi trị số phải lớn hơn 0"
    if kc["z2"] < kc["z1"]:
        return "21: bán kính vùng 2 phải lớn hơn hoặc bằng vùng 1"
    if kc["t2"] < kc["t1"]:
        return "21: thời gian vùng 2 phải lớn hơn hoặc bằng vùng 1"
    if kc["g1"] > 90 or kc["g2"] > 90:
        return "21: góc đặc tính ghi bằng độ, từ 0 đến 90"
    kt = gt["kt"]
    if any(kt[x] <= 0 for x in kt):
        return "40: mọi trị số phải lớn hơn 0"
    if kt["off"] > 100 or kt["dk"] > 300:
        return "40: offset và đường kính ghi theo % ZB, ví dụ 10 và 100"
    if kt["xdp"] >= kt["xd"]:
        return "40: X'd phải nhỏ hơn Xd"
    if any(kt[x] > 5 for x in ("xd", "xdp", "xq", "xt", "xs")):
        return "40: Xd, X'd, Xq, T1, lưới ghi theo đơn vị tương đối, ví dụ 0,8606"
    d = gt["db"]
    if any(d[x] <= 0 for x in d if x != "v2"):
        return "78: mọi trị số phải lớn hơn 0"
    if any(d[x] > 100 for x in ("za", "zb", "zc")):
        return "78: ZA, ZB, ZC ghi theo % ZBase, ví dụ 22,3"
    if d["zc"] >= d["za"]:
        return "78: ZC phải nhỏ hơn ZA (ranh giới vùng 1 nằm giữa B và A)"
    if d["sa"] >= 180 or d["ta"] >= 180:
        return "78: góc khởi động và góc cắt ghi bằng độ, nhỏ hơn 180"
    if d["n1"] != int(d["n1"]) or d["n2"] != int(d["n2"]):
        return "78: số lần trượt phải là số nguyên"
    if d["h"] > 20:
        return "78: hằng số quán tính H ghi bằng giây, thường từ 1 đến 10"
    if d["xdd"] > 5:
        return "78: tổng trở đường dây tới điểm ⑦ ghi theo đơn vị tương đối, ví dụ 0,06"
    if not 0.5 <= d["ke"] <= 2:
        return "78: tỉ số áp máy phát / áp lưới ghi từ 0,5 đến 2, ví dụ 1,1"
    c = gt["cd"]
    if any(c[x] <= 0 for x in c):
        return "64S: mọi trị số phải lớn hơn 0"
    if any(c[x] > 100 for x in ("u59", "uf", "un3", "ut3blk", "e3", "a")):
        return "64S: các ngưỡng và hài bậc 3 ghi theo % điện áp pha, từ 0 đến 100"
    if any(c[x] > 60 for x in ("t59", "tf", "t3")):
        return "64S: thời gian ghi bằng giây, ví dụ 0,5"
    if c["beta"] > 10:
        return "64S: Beta thường từ 0,5 đến 3, ví dụ 1"
    if any(c[x] > 200 for x in ("ubN", "ubTD", "ubT3")):
        return "64S: điện áp cơ sở ghi bằng V thứ cấp, ví dụ 57,918"
    p = gt["cs"]
    if any(p[x] <= 0 for x in p):
        return "32: mọi trị số phải lớn hơn 0"
    if p["pct"] > 20:
        return "32: ngưỡng ghi theo % SB, ví dụ 2,2"
    if p["khoa"] > 50:
        return "32: mức khóa ghi theo % định mức, ví dụ 5"
    if p["t"] > 60:
        return "32: thời gian ghi bằng giây, ví dụ 0,5"
    if p["ib"] < 100 or p["ub"] < 1000:
        return "32: dòng định mức ghi bằng A sơ cấp (ví dụ 7331), áp định mức bằng V (ví dụ 15750)"
    n = gt["ns"]
    if any(n[x] <= 0 for x in ("ib", "aPct", "aT", "tPct", "A", "P", "K")) or n["B"] < 0 or n["C"] < 0:
        return "46: các trị số phải lớn hơn 0 (riêng B, C được bằng 0)"
    if n["aPct"] > 100 or n["tPct"] > 100:
        return "46: ngưỡng ghi theo % IB, ví dụ 13 và 10"
    if n["aT"] > 600:
        return "46: thời gian báo động ghi bằng giây, ví dụ 3"
    if n["P"] > 10:
        return "46: số mũ P thường là 2"
    if n["ib"] < 100:
        return "46: dòng định mức ghi bằng A sơ cấp, ví dụ 7331"
    q = gt["qa"]
    if any(q[x] <= 0 for x in q):
        return "59: mọi trị số phải lớn hơn 0"
    if not 100 < q["pct"] <= 200:
        return "59: ngưỡng ghi theo % UB, lớn hơn 100, ví dụ 130"
    if q["t"] > 60:
        return "59: thời gian ghi bằng giây, ví dụ 0,5"
    if q["ub"] < 1000:
        return "59: điện áp định mức ghi bằng V, ví dụ 15750"
    a = gt["ka"]
    if any(a[x] <= 0 for x in a):
        return "27: mọi trị số phải lớn hơn 0"
    if a["pct"] >= 100:
        return "27: ngưỡng ghi theo % UB, nhỏ hơn 100, ví dụ 70"
    if not a["blk"] < a["khoa"] < a["pct"]:
        return "27: phải có khóa chức năng < mức khóa < ngưỡng (ví dụ 10 < 20 < 70 % UB)"
    if a["t"] > 60 or a["tBlk"] > 60:
        return "27: thời gian ghi bằng giây, ví dụ 5"
    if a["ub"] < 1000:
        return "27: điện áp định mức ghi bằng V, ví dụ 15750"
    f = gt["ts81"]
    if any(f[x] <= 0 for x in f):
        return "81: mọi trị số phải lớn hơn 0"
    if any(not 50 < f[x] <= 60 for x in ("hF1", "hF2", "hF3")):
        return "81H: ngưỡng ghi bằng Hz, lớn hơn 50, ví dụ 51,2"
    if any(not 40 <= f[x] < 50 for x in ("lF1", "lF2", "lF3")):
        return "81L: ngưỡng ghi bằng Hz, nhỏ hơn 50, ví dụ 48,5"
    if any(f[x] > 600 for x in ("hT1", "hT2", "hT3", "lT1", "lT2", "lT3")):
        return "81: thời gian ghi bằng giây, ví dụ 0,5 hoặc 60"
    if f["khoa"] >= 100:
        return "81: mức khóa ghi theo % UB, nhỏ hơn 100, ví dụ 50"
    if f["ub"] < 1000:
        return "81: điện áp định mức ghi bằng V, ví dụ 15750"
    v = gt["ts24"]
    if any(v[x] <= 0 for x in v):
        return "24G: mọi trị số phải lớn hơn 0"
    if not 100 < v["a1"] < 200:
        return "24G: ngưỡng cấp 1 ghi theo % UB/f, lớn hơn 100, ví dụ 110"
    muc = [v["vLo"], v["x2"], v["x3"], v["x4"], v["x5"], v["vHi"]]
    if muc[0] <= 100 or muc[-1] > 200 or any(muc[i] >= muc[i + 1] for i in range(5)):
        return "24G: các mức đặc tuyến phải tăng dần, từ trên 100 đến 200 % (ví dụ 110, 116, 122, 128, 136, 140)"
    tg = [v[f"p{i}"] for i in range(1, 7)]
    if any(tg[i] < tg[i + 1] for i in range(5)):
        return "24G: thời gian các điểm đặc tuyến phải giảm dần (ví dụ 7200 … 225 s)"
    if max(tg) > 100000 or v["tMax"] > 100000 or v["t1"] > 600 or v["tMin"] > 600:
        return "24G: thời gian ghi bằng giây, ví dụ 5 hoặc 1000"
    if v["ub"] < 1000:
        return "24G: điện áp định mức ghi bằng V, ví dụ 15750"
    r = gt["ts64r"]
    if any(r[x] <= 0 for x in r):
        return "64R: mọi trị số phải lớn hơn 0"
    if r["r1"] > 1000 or r["r2"] > 1000:
        return "64R: ngưỡng điện trở ghi bằng kΩ, ví dụ 5 hoặc 1"
    if r["r2"] >= r["r1"]:
        return "64R: ngưỡng cấp 2 (cắt) phải nhỏ hơn ngưỡng cấp 1 (báo tín hiệu), ví dụ 1 và 5 kΩ"
    if r["t1"] > 600 or r["t2"] > 600:
        return "64R: thời gian ghi bằng giây, ví dụ 2 hoặc 1"
    if r["rp"] > 100000 or r["r"] > 100000:
        return "64R: Rp và R ghi bằng Ω, ví dụ 220"
    if r["c"] > 1000:
        return "64R: tụ chặn ghi bằng µF, ví dụ 6,8"
    if r["uBom"] > 1000:
        return "64R: áp bơm ghi bằng V, ví dụ 41"
    q = gt["ts50"]
    if any(q[x] <= 0 for x in q):
        return "27/50: mọi trị số phải lớn hơn 0"
    if not 100 < q["iPct"] <= 1000:
        return "27/50: ngưỡng dòng ghi theo % IB, lớn hơn 100, ví dụ 150"
    if q["ib"] < 100:
        return "27/50: dòng cơ bản IB ghi bằng A sơ cấp, ví dụ 7332"
    if q["uKhoa"] >= 100 or q["uMo"] >= q["uKhoa"]:
        return "27/50: U< (cho phép) phải nhỏ hơn U> (khóa), cả hai dưới 100 % UB, ví dụ 70 và 80"
    if q["t"] > 600:
        return "27/50: thời gian ghi bằng giây, ví dụ 3"
    if q["ub"] < 1000:
        return "27/50: điện áp định mức ghi bằng V, ví dụ 15750"
    q = gt["ts51gn"]
    if q["a"] <= 0 or q["ct"] <= 0 or q["t"] < 0 or q["tThuc"] < 0:
        return "51GN: ngưỡng và tỷ số TI phải lớn hơn 0, thời gian không được âm"
    if q["a"] < 10:
        return "51GN: ngưỡng ghi bằng A sơ cấp, ví dụ 2500"
    if q["ct"] < 10:
        return "51GN: tỷ số TI ghi bằng A sơ cấp trên 1 A, ví dụ 1000"
    if q["t"] > 60 or q["tThuc"] > 60:
        return "51GN: thời gian ghi bằng giây, ví dụ 0 và 0,04"
    return None


def ghi(db: Session, gt: dict) -> dict:
    cd = db.get(CaiDat, KHOA)
    chu = json.dumps(gt, ensure_ascii=False)
    if cd:
        cd.gia_tri = chu
    else:
        db.add(CaiDat(khoa=KHOA, gia_tri=chu))
    db.commit()
    return doc(db)
