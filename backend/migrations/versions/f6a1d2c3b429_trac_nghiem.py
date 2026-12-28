"""Sát hạch lý thuyết (GĐ29): bộ đề, câu hỏi, bài thi trắc nghiệm

Revision ID: f6a1d2c3b429
Revises: e5b9c3d7a214
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'f6a1d2c3b429'
down_revision: Union[str, Sequence[str], None] = 'e5b9c3d7a214'
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "bo_de_trac_nghiem",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("ma", sa.String(10), nullable=False, unique=True),
        sa.Column("ten", sa.String(60), nullable=False),
        sa.Column("so_cau", sa.Integer(), nullable=False, server_default="50"),
        sa.Column("phut", sa.Integer(), nullable=False, server_default="20"),
        sa.Column("muc_dat", sa.Integer(), nullable=False, server_default="80"),
        sa.Column("ky_hieu", sa.String(10), nullable=False, server_default="ABC"),
        sa.Column("ten_file", sa.String(300), nullable=True),
        sa.Column("luc_nhap", sa.DateTime(), nullable=True),
        sa.Column("file", sa.LargeBinary(), nullable=True),
    )
    op.create_table(
        "cau_hoi_trac_nghiem",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("bo_de_id", sa.Integer(), sa.ForeignKey("bo_de_trac_nghiem.id", ondelete="CASCADE"), nullable=False, index=True),
        sa.Column("stt", sa.String(20), nullable=False),
        sa.Column("chuyen_mon", sa.String(120), nullable=False, server_default=""),
        sa.Column("bac", sa.String(20), nullable=False, server_default=""),
        sa.Column("noi_dung", sa.Text(), nullable=False),
        sa.Column("phuong_an", sa.JSON(), nullable=False),
        sa.Column("dap_an", sa.Integer(), nullable=False),
        sa.Column("tron", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("do_kho", sa.String(30), nullable=False, server_default=""),
    )
    op.create_table(
        "bai_thi_ly_thuyet",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("nhan_vien_id", sa.Integer(), sa.ForeignKey("nhan_vien.id"), nullable=False),
        sa.Column("ho_ten", sa.String(120), nullable=False),
        sa.Column("chuc_danh", sa.String(60), nullable=False, server_default=""),
        sa.Column("bo_de", sa.String(10), nullable=False),
        sa.Column("ten_bo_de", sa.String(60), nullable=False),
        sa.Column("ky_hieu", sa.String(10), nullable=False, server_default="ABC"),
        sa.Column("muc_dat", sa.Integer(), nullable=False, server_default="80"),
        sa.Column("phut", sa.Integer(), nullable=False, server_default="20"),
        sa.Column("luc_bat_dau", sa.DateTime(), nullable=False),
        sa.Column("luc_nop", sa.DateTime(), nullable=True),
        sa.Column("so_cau", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("dung", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("phan_tram", sa.Float(), nullable=False, server_default="0"),
        sa.Column("dat", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("het_gio", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("cau", sa.JSON(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("bai_thi_ly_thuyet")
    op.drop_table("cau_hoi_trac_nghiem")
    op.drop_table("bo_de_trac_nghiem")
