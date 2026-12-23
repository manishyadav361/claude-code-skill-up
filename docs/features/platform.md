# Platform

## Settings

| Setting                 | Used by | What it changes                                                                                                               |
| ----------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `APP_URL`               | Web     | The app's address and token issuer. `localhost` turns on demo sign-in                                                         |
| `API_URL`               | Web     | Where the API is                                                                                                              |
| `DATABASE_URL`          | Both    | The database. Sample data loads only into a local one                                                                         |
| `BETTER_AUTH_SECRET`    | Web     | Signs sessions. Changing it signs everyone out and changes demo passwords                                                     |
| `ENABLE_IMAGE_CAROUSEL` | Web     | Turns on the [photo carousel](README.md#feature-flags). Off when missing. A mistyped value stops the pages that read settings |
| `APP_NAME`              | API     | The name in the API docs                                                                                                      |
| `ENVIRONMENT`           | API     | local, test, preview or production                                                                                            |
| `PHOTO_DIR`             | API     | Folder for uploaded photos                                                                                                    |
| `AUTH_ISSUER`           | API     | Whose tokens are accepted. Must equal `APP_URL`                                                                               |
| `AUTH_AUDIENCE`         | API     | Who tokens must be meant for                                                                                                  |
| `AUTH_JWKS_URL`         | API     | Where the public keys are                                                                                                     |

## Rules everywhere

- **Errors** always look the same: a `code` for programs and a `message` for people. Wrong input is `invalid_request` and never repeats what was typed.
- **Money** is whole paise in the database, worked out only in the API, with ready-made text for the web app.
- **Dates** are days in India's time zone, `Asia/Kolkata`.
- **Themes:** light and dark follow the device unless `data-theme` is set.
- **Overdue holds and requests** end when someone looks, or through `pnpm jobs:daily`. Nothing runs that by itself yet.

## Edge cases to keep

| Case                                                  | Proof                                        |
| ----------------------------------------------------- | -------------------------------------------- |
| Health answers even when the database is down         | `test_health_does_not_need_a_database`       |
| Ready needs four Postgres extensions                  | `test_ready_confirms_required_extensions`    |
| Resetting sample data is refused on a hosted database | `test_refuses_anything_but_a_local_database` |
| Migrations match the models                           | `test_migrations_match_the_models`           |

## Where it lives

- **API:** `getHealth`, `getReadiness`
- **Errors:** `invalid_request`, `database_unavailable`, `database_not_migrated`
