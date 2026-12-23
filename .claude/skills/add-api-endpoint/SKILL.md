---

name: add-api-endpoint
description: Add or change a FastAPI route in Tarry and use it from the web app with generated types. Use for any new endpoint, request field or response field.
---

1. Write a failing test in `apps/api/tests`, including the signed-out and not-allowed cases.
2. Add the route in `apps/api/app/modules/<module>/router.py` with an `operation_id` and `ErrorBody` responses. Keep rules in the service, SQL in the repository.
3. Register a new module in `app/main.py` and in the import contracts in `pyproject.toml`.
4. Run `pnpm api:generate`.
5. In the web app, import the function and types from `@tarry/api-client`.
6. Run `pnpm verify`.
