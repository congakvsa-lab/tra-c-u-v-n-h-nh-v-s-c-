"""bao cao su co: them phan he (to-may | chung | tram | dap-tran)

Revision ID: c7d2e9a4f1b8
Revises: b3f8d1c6e2a7
Create Date: 2026-12-19

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'c7d2e9a4f1b8'
down_revision: Union[str, Sequence[str], None] = 'b3f8d1c6e2a7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("bao_cao") as b:
        b.add_column(sa.Column("phan_he", sa.JSON(), nullable=False, server_default="[]"))
    # đoán phân hệ cho các báo cáo đã có (người dùng sửa lại được)
    import json
    from app.bao_cao import doan_phan_he
    con = op.get_bind()
    for i, ten, tb, nd, tm, tf in con.execute(sa.text("select id, ten, thiet_bi, noi_dung, to_may, ten_file from bao_cao")).fetchall():
        ph = doan_phan_he(ten or "", tb, nd or "", json.loads(tm or "[]"), tf or "")
        con.execute(sa.text("update bao_cao set phan_he = :ph where id = :i"), {"ph": json.dumps(ph), "i": i})


def downgrade() -> None:
    with op.batch_alter_table("bao_cao") as b:
        b.drop_column("phan_he")
