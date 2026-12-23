"""Draft and paused homes, and prices for single nights."""

import sqlalchemy as sa
from alembic import op

revision = "0004"
down_revision = "0003"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "night_prices",
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("night", sa.Date(), nullable=False),
        sa.Column("price", sa.Integer(), nullable=False),
        sa.CheckConstraint("price > 0", name="night_prices_price"),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("listing_id", "night"),
    )
    # Homes that exist already are listed. New ones must say.
    op.add_column(
        "listings", sa.Column("status", sa.Text(), server_default="listed", nullable=False)
    )
    op.alter_column("listings", "status", server_default=None)
    op.create_check_constraint(
        "listings_status", "listings", "status in ('draft', 'listed', 'paused')"
    )
    op.drop_constraint("listings_prices", "listings")
    op.create_check_constraint(
        "listings_prices",
        "listings",
        "cleaning_fee >= 0 and (status = 'draft' or (weekday_price > 0 and weekend_price > 0))",
    )


def downgrade() -> None:
    # Drafts have no prices, so they can't exist in the older shape. This fails if there are any.
    op.drop_constraint("listings_prices", "listings")
    op.create_check_constraint(
        "listings_prices",
        "listings",
        "weekday_price > 0 and weekend_price > 0 and cleaning_fee >= 0",
    )
    op.drop_constraint("listings_status", "listings")
    op.drop_column("listings", "status")
    op.drop_table("night_prices")
