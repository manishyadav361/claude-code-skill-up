"""Bookings, payments, and the arrival details shared with guests."""

import sqlalchemy as sa
from alembic import op

revision = "0003"
down_revision = "0002"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "payment_events",
        sa.Column("provider", sa.Text(), nullable=False),
        sa.Column("id", sa.Text(), nullable=False),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("provider", "id"),
    )
    op.create_table(
        "bookings",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("listing_id", sa.Uuid(), nullable=False),
        sa.Column("guest_id", sa.Text(), nullable=False),
        sa.Column("calendar_entry_id", sa.Uuid(), nullable=True),
        sa.Column("status", sa.Text(), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("check_in", sa.Date(), nullable=False),
        sa.Column("check_out", sa.Date(), nullable=False),
        sa.Column("guests", sa.SmallInteger(), nullable=False),
        sa.Column("stay_amount", sa.Integer(), nullable=False),
        sa.Column("cleaning_amount", sa.Integer(), nullable=False),
        sa.Column("tax_amount", sa.Integer(), nullable=False),
        sa.Column("total_amount", sa.Integer(), nullable=False),
        sa.Column("free_cancellation_days", sa.SmallInteger(), nullable=True),
        sa.Column("contact_name", sa.Text(), server_default="", nullable=False),
        sa.Column("contact_phone", sa.Text(), server_default="", nullable=False),
        sa.Column("message", sa.Text(), server_default="", nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "(status in ('held', 'requested')) = (expires_at is not null)", name="bookings_expiry"
        ),
        sa.CheckConstraint(
            "(status in ('held', 'requested', 'confirmed')) = (calendar_entry_id is not null)",
            name="bookings_calendar",
        ),
        sa.CheckConstraint(
            "status in ('held', 'requested', 'confirmed', 'declined', 'expired', "
            "'cancelled_by_guest', 'cancelled_by_host')",
            name="bookings_status",
        ),
        sa.CheckConstraint(
            "check_in < check_out and guests between 1 and 16", name="bookings_stay"
        ),
        sa.CheckConstraint(
            "total_amount = stay_amount + cleaning_amount + tax_amount", name="bookings_total"
        ),
        sa.ForeignKeyConstraint(
            ["calendar_entry_id"],
            ["calendar_entries.id"],
        ),
        sa.ForeignKeyConstraint(
            ["guest_id"],
            ["users.id"],
        ),
        sa.ForeignKeyConstraint(
            ["listing_id"],
            ["listings.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("calendar_entry_id"),
    )
    op.create_index(
        "bookings_expiry_idx",
        "bookings",
        ["expires_at"],
        unique=False,
        postgresql_where=sa.text("expires_at is not null"),
    )
    op.create_index("bookings_guest_idx", "bookings", ["guest_id", "check_in"], unique=False)
    op.create_index("bookings_listing_idx", "bookings", ["listing_id", "check_in"], unique=False)
    op.create_table(
        "payments",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("booking_id", sa.Uuid(), nullable=False),
        sa.Column("provider", sa.Text(), nullable=False),
        sa.Column("provider_ref", sa.Text(), nullable=False),
        sa.Column("method", sa.Text(), nullable=False),
        sa.Column("amount", sa.Integer(), nullable=False),
        sa.Column("refunded_amount", sa.Integer(), server_default="0", nullable=False),
        sa.Column("status", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "refunded_amount between 0 and amount "
            "and (refunded_amount = 0 or status = 'succeeded')",
            name="payments_refund",
        ),
        sa.CheckConstraint("status in ('pending', 'succeeded', 'failed')", name="payments_status"),
        sa.CheckConstraint("amount > 0", name="payments_amount"),
        sa.ForeignKeyConstraint(
            ["booking_id"],
            ["bookings.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_payments_booking_id"), "payments", ["booking_id"], unique=False)
    op.create_index(
        "payments_one_per_booking",
        "payments",
        ["booking_id"],
        unique=True,
        postgresql_where=sa.text("status <> 'failed'"),
    )
    op.create_index("payments_provider_ref", "payments", ["provider", "provider_ref"], unique=True)
    op.add_column(
        "listings",
        sa.Column("books_instantly", sa.Boolean(), server_default=sa.text("true"), nullable=False),
    )
    op.add_column("listings", sa.Column("address", sa.Text(), server_default="", nullable=False))
    op.add_column(
        "listings", sa.Column("entry_notes", sa.Text(), server_default="", nullable=False)
    )
    op.add_column("listings", sa.Column("wifi_notes", sa.Text(), server_default="", nullable=False))


def downgrade() -> None:
    op.drop_column("listings", "wifi_notes")
    op.drop_column("listings", "entry_notes")
    op.drop_column("listings", "address")
    op.drop_column("listings", "books_instantly")
    op.drop_index("payments_provider_ref", table_name="payments")
    op.drop_index(
        "payments_one_per_booking",
        table_name="payments",
        postgresql_where=sa.text("status <> 'failed'"),
    )
    op.drop_index(op.f("ix_payments_booking_id"), table_name="payments")
    op.drop_table("payments")
    op.drop_index("bookings_listing_idx", table_name="bookings")
    op.drop_index("bookings_guest_idx", table_name="bookings")
    op.drop_index(
        "bookings_expiry_idx",
        table_name="bookings",
        postgresql_where=sa.text("expires_at is not null"),
    )
    op.drop_table("bookings")
    op.drop_table("payment_events")
