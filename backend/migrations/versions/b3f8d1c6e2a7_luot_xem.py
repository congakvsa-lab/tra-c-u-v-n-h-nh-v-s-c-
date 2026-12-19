"""luot xem su co (dem chung moi nguoi dung)

Revision ID: b3f8d1c6e2a7
Revises: 9a4c2e7f1b30
Create Date: 2026-12-19

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'b3f8d1c6e2a7'
down_revision: Union[str, Sequence[str], None] = '9a4c2e7f1b30'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "luot_xem",
        sa.Column("su_co_id", sa.Integer(), sa.ForeignKey("su_co.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("so", sa.Integer(), nullable=False, server_default="0"),
    )


def downgrade() -> None:
    op.drop_table("luot_xem")
