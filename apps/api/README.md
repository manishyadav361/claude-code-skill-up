# API

FastAPI: every business rule, and the only thing that touches booking data. Docs at http://localhost:8000/docs.

| Folder        | Holds                                                            |
| ------------- | ---------------------------------------------------------------- |
| `app/modules` | One folder for each area: `router → service → repository`        |
| `app/core`    | Settings, database, sign-in checks, errors, money, dates, photos |
| `migrations`  | Database changes, in order. Follow the `add-migration` skill     |
| `seed`        | [Sample data](../../docs/seed-scenarios.md)                      |
| `tests`       | Run against a real Postgres, in their own database               |

Modules use each other only through their `__init__.py`. `pnpm check:api-lint` checks this.
From the project's top folder: `pnpm check:api-tests`, `pnpm check:api-types`.
