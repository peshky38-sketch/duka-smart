"""Add an optional product barcode.

Revision ID: 93c9d1a42b71
Revises: 74a2e8b59c10
"""
from alembic import op
import sqlalchemy as sa


revision = "93c9d1a42b71"
down_revision = "74a2e8b59c10"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("products", sa.Column("barcode", sa.String(), nullable=True))


def downgrade():
    op.drop_column("products", "barcode")
