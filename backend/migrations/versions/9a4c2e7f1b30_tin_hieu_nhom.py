"""tin hieu: nhom, thu tu, TT co the trong

Revision ID: 9a4c2e7f1b30
Revises: 7d1e5b2a9c40
Create Date: 2026-12-18

"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = '9a4c2e7f1b30'
down_revision: Union[str, Sequence[str], None] = '7d1e5b2a9c40'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    with op.batch_alter_table("tin_hieu") as b:
        b.add_column(sa.Column("nhom", sa.String(100), nullable=False, server_default=""))
        b.add_column(sa.Column("thu_tu", sa.Float(), nullable=False, server_default="0"))
        b.alter_column("tt", existing_type=sa.Integer(), nullable=True)
    op.execute("UPDATE tin_hieu SET thu_tu = tt")


def downgrade() -> None:
    op.execute("DELETE FROM tin_hieu WHERE tt IS NULL")
    with op.batch_alter_table("tin_hieu") as b:
        b.alter_column("tt", existing_type=sa.Integer(), nullable=False)
        b.drop_column("thu_tu")
        b.drop_column("nhom")
