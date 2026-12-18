"""tin hieu to may

Revision ID: 7d1e5b2a9c40
Revises: 2c630e304d7b
Create Date: 2026-12-18 10:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = '7d1e5b2a9c40'
down_revision: Union[str, Sequence[str], None] = '2c630e304d7b'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table('tin_hieu',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('nha_may', sa.String(length=10), nullable=False),
    sa.Column('loai', sa.String(length=20), nullable=False),
    sa.Column('tt', sa.Integer(), nullable=False),
    sa.Column('tin_hieu', sa.String(length=300), nullable=False),
    sa.Column('trang_thai', sa.String(length=50), nullable=False),
    sa.Column('chu_thich', sa.Text(), nullable=False),
    sa.Column('vi_tri', sa.Text(), nullable=False),
    sa.Column('ma', sa.String(length=50), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )


def downgrade() -> None:
    op.drop_table('tin_hieu')
