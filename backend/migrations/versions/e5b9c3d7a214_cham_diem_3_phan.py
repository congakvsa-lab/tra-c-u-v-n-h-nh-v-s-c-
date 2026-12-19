"""Chấm điểm diễn tập 3 phần: thêm điểm Xử lý ban đầu cho mỗi lượt

Revision ID: e5b9c3d7a214
Revises: d4a8f2c6b913
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = 'e5b9c3d7a214'
down_revision: Union[str, Sequence[str], None] = 'd4a8f2c6b913'
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("luot_dien_tap") as b:
        b.add_column(sa.Column("ban_dau", sa.Float(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("luot_dien_tap") as b:
        b.drop_column("ban_dau")
