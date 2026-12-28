from app.mo_phong import kiem_tra_ld, thao_tac_tu_xa


def test_chi_lay_dieu_kien_tu_xa():
    assert thao_tac_tu_xa("Đóng – từ xa", "dong") and thao_tac_tu_xa("Đóng – từ xa/ tại chỗ", "dong")
    assert not thao_tac_tu_xa("Đóng – tại chỗ", "dong")
    assert thao_tac_tu_xa("Mở", "mo") and thao_tac_tu_xa("Mở – từ xa", "mo") and not thao_tac_tu_xa("Mở – tại chỗ", "mo")
    assert thao_tac_tu_xa("Đóng/ mở", "dong") and thao_tac_tu_xa("Đóng/ mở", "mo")
    rows = [
        {"thietBi": "271", "thaoTac": "Đóng – từ xa", "dieuKien": ["271-1, 271-4: đóng"]},
        {"thietBi": "271", "thaoTac": "Đóng – tại chỗ", "dieuKien": ["271-1, 271-4: mở"]},
    ]
    # dao hai phía đóng: đóng từ xa được, điều kiện tại chỗ (dao phải mở) không xét
    assert kiem_tra_ld(rows, "271", "dong", {"271-1": "dong", "271-4": "dong"}) is None
    # dao một phía mở: vi phạm điều kiện từ xa
    assert kiem_tra_ld(rows, "271", "dong", {"271-1": "mo", "271-4": "dong"}) == "271-1, 271-4 phải đóng"
