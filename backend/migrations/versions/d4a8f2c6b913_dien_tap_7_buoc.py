"""dien tap 7 buoc: luot dien tap theo nguoi, lich on; chep ket qua sat hach cu; bo sung muc kiem tra cho kich ban 50BF

Revision ID: d4a8f2c6b913
Revises: c7d2e9a4f1b8
Create Date: 2026-12-19

"""
import json
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'd4a8f2c6b913'
down_revision: Union[str, Sequence[str], None] = 'c7d2e9a4f1b8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "luot_dien_tap",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nhan_vien_id", sa.Integer(), sa.ForeignKey("nhan_vien.id"), nullable=False),
        sa.Column("ho_ten", sa.String(120), nullable=False),
        sa.Column("cap", sa.String(10), nullable=False),
        sa.Column("luc", sa.DateTime(), nullable=False),
        sa.Column("kich_ban_ma", sa.String(60), nullable=False),
        sa.Column("kich_ban_ten", sa.String(300), nullable=False),
        sa.Column("nhom", sa.Integer(), nullable=False),
        sa.Column("truong_hop_id", sa.String(60), nullable=False, server_default=""),
        sa.Column("truong_hop", sa.String(300), nullable=False),
        sa.Column("nn_chon", sa.String(300), nullable=True),
        sa.Column("nn_dung", sa.Boolean(), nullable=False, server_default="0"),
        sa.Column("kiem_tra", sa.Float(), nullable=True),
        sa.Column("nguyen_nhan", sa.Float(), nullable=True),
        sa.Column("hanh_dong", sa.Float(), nullable=True),
        sa.Column("thoi_gian", sa.Float(), nullable=False, server_default="0"),
        sa.Column("tong", sa.Float(), nullable=False, server_default="0"),
        sa.Column("dat", sa.Boolean(), nullable=False, server_default="0"),
        sa.Column("loi_nghiem_trong", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("muc_da_kt", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("nhat_ky", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("bao_cao", sa.JSON(), nullable=False, server_default="{}"),
        sa.Column("buoc_sai", sa.JSON(), nullable=False, server_default="[]"),
        sa.Column("ghi_chu", sa.Text(), nullable=False, server_default=""),
        sa.Column("tong_giay", sa.Float(), nullable=False, server_default="0"),
        sa.Column("cach_cham", sa.String(5), nullable=False, server_default="moi"),
        sa.Column("trinh_tu", sa.Float(), nullable=True),
        sa.Column("thao_tac", sa.Float(), nullable=True),
        sa.Column("phan_hoi", sa.Float(), nullable=True),
    )
    op.create_table(
        "lich_on",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nhan_vien_id", sa.Integer(), sa.ForeignKey("nhan_vien.id"), nullable=False),
        sa.Column("kich_ban_ma", sa.String(60), nullable=False),
        sa.Column("han", sa.Date(), nullable=False),
        sa.Column("lan_dat", sa.Integer(), nullable=False, server_default="0"),
        sa.UniqueConstraint("nhan_vien_id", "kich_ban_ma"),
    )
    bind = op.get_bind()
    # chép lượt sát hạch cũ (GĐ7), giữ nguyên điểm, ghi "chấm theo cách cũ"; bảng cũ để nguyên
    bind.execute(sa.text("""
        INSERT INTO luot_dien_tap (nhan_vien_id, ho_ten, cap, luc, kich_ban_ma, kich_ban_ten, nhom, truong_hop_id, truong_hop,
            nn_chon, nn_dung, thoi_gian, tong, dat, loi_nghiem_trong, muc_da_kt, nhat_ky, bao_cao, buoc_sai, ghi_chu, tong_giay,
            cach_cham, trinh_tu, thao_tac, phan_hoi)
        SELECT nhan_vien_id, ho_ten, 'sat-hach', luc, kich_ban_ma, kich_ban_ten, nhom, '', truong_hop,
            NULL, 0, thoi_gian, tong, dat, '[]', '[]', nhat_ky, '{}', buoc_sai, '', tong_giay,
            'cu', trinh_tu, thao_tac, phan_hoi
        FROM ket_qua_sat_hach ORDER BY id
    """))
    # lượt cũ: nguyên nhân đúng khi danh sách bước sai không ghi sai nguyên nhân
    for id_, sai in bind.execute(sa.text("SELECT id, buoc_sai FROM luot_dien_tap WHERE cach_cham = 'cu'")).all():
        ds = json.loads(sai) if isinstance(sai, str) else (sai or [])
        dung = not any(x in ("Sai nguyên nhân", "Chưa chọn nguyên nhân") for x in ds)
        bind.execute(sa.text("UPDATE luot_dien_tap SET nn_dung = :d WHERE id = :i"), {"d": dung, "i": id_})
    # kịch bản 50BF: thêm mục kiểm tra, hành động ban đầu, đáp án báo cáo (nếu chưa có)
    from app.dien_tap import MA_50BF, bo_sung_50bf
    row = bind.execute(sa.text("SELECT id, noi_dung FROM kich_ban_mo_phong WHERE ma = :m"), {"m": MA_50BF}).first()
    if row:
        kb = json.loads(row[1]) if isinstance(row[1], str) else row[1]
        moi = bo_sung_50bf(kb)
        if moi is not kb:
            bind.execute(sa.text("UPDATE kich_ban_mo_phong SET noi_dung = :n WHERE id = :i"),
                         {"n": json.dumps(moi, ensure_ascii=False), "i": row[0]})


def downgrade() -> None:
    op.drop_table("lich_on")
    op.drop_table("luot_dien_tap")
