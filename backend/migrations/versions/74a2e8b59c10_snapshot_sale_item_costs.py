"""Snapshot product name and cost on sale items.

Revision ID: 74a2e8b59c10
Revises: c65b5b494d70
"""
from alembic import op
import sqlalchemy as sa


revision = "74a2e8b59c10"
down_revision = "c65b5b494d70"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("sale_items", sa.Column("product_name", sa.String(), nullable=True))
    op.add_column("sale_items", sa.Column("cost_price", sa.Numeric(), nullable=True))
    op.execute(
        """
        UPDATE sale_items
        SET product_name = COALESCE(
                (SELECT product_name FROM products WHERE products.id = sale_items.product_id),
                'Deleted product'
            ),
            cost_price = COALESCE(
                (SELECT purchase_price FROM products WHERE products.id = sale_items.product_id),
                0
            )
        """
    )
    with op.batch_alter_table("sale_items") as batch_op:
        batch_op.alter_column("product_name", existing_type=sa.String(), nullable=False)
        batch_op.alter_column("cost_price", existing_type=sa.Numeric(), nullable=False)


def downgrade():
    with op.batch_alter_table("sale_items") as batch_op:
        batch_op.drop_column("cost_price")
        batch_op.drop_column("product_name")
