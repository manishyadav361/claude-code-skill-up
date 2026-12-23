---

name: add-migration
description: Change Tarry's database schema safely with Alembic. Use when adding or altering tables, columns, indexes or constraints.
---

1. Change the SQLAlchemy model.
2. From `apps/api`, run `uv run alembic revision --autogenerate --rev-id <next number> -m "<slug>"`.
3. Read the result. Autogenerate misses exclusion constraints, extensions and data moves.
4. Keep it backward compatible: add, backfill, then remove in a later release.
5. Test up, down and up again on the local database.
6. Never point a migration at a shared database without asking a person first.
