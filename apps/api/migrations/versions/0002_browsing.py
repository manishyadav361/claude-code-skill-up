"""Members, places, homes, photos, calendars and reviews."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "places",
        sa.Column("slug", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("region", sa.Text(), nullable=False),
        sa.Column("lat", sa.Double(), nullable=False),
        sa.Column("lng", sa.Double(), nullable=False),
        sa.PrimaryKeyConstraint("slug"),
    )
    op.create_index("ix_places_region", "places", ["region"], unique=False)
    op.create_table(
        "users",
        sa.Column("id", sa.Text(), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("about", sa.Text(), server_default="", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "listings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("host_id", sa.Text(), nullable=False),
        sa.Column("place_slug", sa.Text(), nullable=False),
        sa.Column("kind", sa.Text(), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("guests", sa.SmallInteger(), nullable=False),
        sa.Column("bedrooms", sa.SmallInteger(), nullable=False),
        sa.Column("beds", sa.SmallInteger(), nullable=False),
        sa.Column("bathrooms", sa.SmallInteger(), nullable=False),
        sa.Column("amenities", postgresql.ARRAY(sa.Text()), nullable=False),
        sa.Column("wifi_mbps", sa.SmallInteger(), nullable=True),
        sa.Column("weekday_price", sa.Integer(), nullable=False),
        sa.Column("weekend_price", sa.Integer(), nullable=False),
        sa.Column("cleaning_fee", sa.Integer(), nullable=False),
        sa.Column("free_cancellation_days", sa.SmallInteger(), nullable=True),
        sa.Column("lat", sa.Double(), nullable=False),
        sa.Column("lng", sa.Double(), nullable=False),
        sa.Column("public_lat", sa.Double(), nullable=False),
        sa.Column("public_lng", sa.Double(), nullable=False),
        sa.Column("rating", sa.Numeric(precision=3, scale=2), server_default="0", nullable=False),
        sa.Column("review_count", sa.Integer(), server_default="0", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("free_cancellation_days >= 0", name="listings_free_cancellation"),
        sa.CheckConstraint("guests between 1 and 16", name="listings_guests"),
        sa.CheckConstraint(
            "weekday_price > 0 and weekend_price > 0 and cleaning_fee >= 0", name="listings_prices"
        ),
        sa.ForeignKeyConstraint(
            ["host_id"],
            ["users.id"],
        ),
        sa.ForeignKeyConstraint(
            ["place_slug"],
            ["places.slug"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_listings_host_id", "listings", ["host_id"], unique=False)
    op.create_index("ix_listings_place_slug", "listings", ["place_slug"], unique=False)
    op.create_index(
        "listings_amenities_idx", "listings", ["amenities"], unique=False, postgresql_using="gin"
    )
    op.create_index(
        "listings_public_point_idx", "listings", ["public_lat", "public_lng"], unique=False
    )
    op.create_table(
        "calendar_entries",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("kind", sa.Text(), nullable=False),
        sa.Column("stay", postgresql.DATERANGE(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        postgresql.ExcludeConstraint(
            (sa.column("listing_id"), "="),
            (sa.column("stay"), "&&"),
            using="gist",
            name="calendar_no_overlap",
        ),
        sa.CheckConstraint(
            "kind in ('booking', 'hold', 'block') and (kind = 'hold') = (expires_at is not null)",
            name="calendar_kind",
        ),
        sa.CheckConstraint(
            "not isempty(stay) and not lower_inf(stay) and not upper_inf(stay)",
            name="calendar_stay",
        ),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_table(
        "listing_photos",
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.SmallInteger(), nullable=False),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("alt", sa.Text(), nullable=False),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("listing_id", "position"),
    )
    op.create_table(
        "reviews",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("author_id", sa.Text(), nullable=False),
        sa.Column("written_on", sa.Date(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("rating", sa.SmallInteger(), nullable=False),
        sa.Column("cleanliness", sa.SmallInteger(), nullable=False),
        sa.Column("accuracy", sa.SmallInteger(), nullable=False),
        sa.Column("location", sa.SmallInteger(), nullable=False),
        sa.Column("value", sa.SmallInteger(), nullable=False),
        sa.CheckConstraint(
            "least(rating, cleanliness, accuracy, location, value) >= 1 "
            "and greatest(rating, cleanliness, accuracy, location, value) <= 5",
            name="reviews_scores",
        ),
        sa.ForeignKeyConstraint(
            ["author_id"],
            ["users.id"],
        ),
        sa.ForeignKeyConstraint(["listing_id"], ["listings.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_reviews_author_id", "reviews", ["author_id"], unique=False)
    op.create_index("reviews_listing_idx", "reviews", ["listing_id", "written_on"], unique=False)


def downgrade() -> None:
    op.drop_index("reviews_listing_idx", table_name="reviews")
    op.drop_index("ix_reviews_author_id", table_name="reviews")
    op.drop_table("reviews")
    op.drop_table("listing_photos")
    op.drop_table("calendar_entries")
    op.drop_index("listings_public_point_idx", table_name="listings")
    op.drop_index("listings_amenities_idx", table_name="listings", postgresql_using="gin")
    op.drop_index("ix_listings_place_slug", table_name="listings")
    op.drop_index("ix_listings_host_id", table_name="listings")
    op.drop_table("listings")
    op.drop_table("users")
    op.drop_index("ix_places_region", table_name="places")
    op.drop_table("places")
