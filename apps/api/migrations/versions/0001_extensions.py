"""Enable the Postgres extensions the app depends on."""

from alembic import op

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

EXTENSIONS = ("postgis", "vector", "btree_gist", "pg_trgm")


def upgrade() -> None:
    for name in EXTENSIONS:
        op.execute(f"CREATE EXTENSION IF NOT EXISTS {name}")
    # Better Auth's tables live here and are migrated by the web app.
    op.execute("CREATE SCHEMA IF NOT EXISTS auth")


def downgrade() -> None:
    # The auth schema is left alone: it may hold accounts this migration does not own.
    for name in reversed(EXTENSIONS):
        op.execute(f"DROP EXTENSION IF EXISTS {name}")
