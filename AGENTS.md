# Working in Tarry

Two services: `apps/web` (Next.js: UI, sign-in) and `apps/api` (FastAPI: all business rules).
`packages/ui` is the shared UI library. Its `design` folder is a copy of the Claude design system, and
`src/themes` is built from it. Never edit either by hand.
`packages/api-client` is generated from the API. Never edit it by hand.

## Commands

| Need                                  | Run                   |
| ------------------------------------- | --------------------- |
| Set up a fresh clone                  | `pnpm bootstrap`      |
| Everything locally                    | `pnpm dev`            |
| All checks, in parallel               | `pnpm verify`         |
| Fix style                             | `pnpm fix`            |
| Browser tests                         | `pnpm e2e`            |
| After changing any API model or route | `pnpm api:generate`   |
| After changing the design copy        | `pnpm tokens:build`   |
| Browse the UI library                 | `pnpm storybook`      |
| Accessibility of every component      | `pnpm storybook:test` |
| Apply migrations                      | `pnpm db:migrate`     |
| Load 100 sample users and 300 homes   | `pnpm db:seed`        |
| Start the sample data again (local)   | `pnpm db:reset`       |
| End old holds and requests            | `pnpm jobs:daily`     |

## Skills

| When                                           | Skill                                  |
| ---------------------------------------------- | -------------------------------------- |
| Planning anything                              | `visual-plan`                          |
| Any visual change, or a missing colour or icon | `design-system`: **stop and ask**      |
| Adding a shared component or story             | `add-ui-component`                     |
| Branch, commit, self-review, open a PR         | `open-pr`                              |
| Reviewing someone's change                     | `review-pr`                            |
| Review and fix until ready to merge            | `/pr-loop <number>`, typed by a person |
| Behaviour, conditions, limits or flags changed | `update-feature-map`                   |
| Something surprised you                        | `record-issue`                         |

A hook tidies and checks changed files when Claude finishes. Fix what it hands back.

## Rules

- **Originality:** our own name, copy, layouts, icons and images. Do not reproduce another product's.
  The one exception is `apps/marketing`, a private copy made with the owner's permission: see its README.
- **Business rules live in the API.** The web app never calculates prices, availability or permissions.
- **Types come from `@tarry/api-client`.** Do not write API types by hand.
- **API modules** are `router → service → repository`. Modules do not import each other's internals.
- **Every route** sets an `operation_id` and documents its errors with `ErrorBody`.
- **Web features** live in `apps/web/src/features/<name>` and are imported through their `index.ts`.
- **Shared UI comes from `@tarry/ui`.** Use purpose colours such as `bg-surface-raised`, never raw ones.
- **Server code in a web feature** is exported from its `server.ts`, never its `index.ts`.
- **Dates** are `YYYY-MM-DD` text. Use `apps/web/src/lib/dates.ts`, never a local-time `Date`.
- **Feature flags** are read with `readFlags()` from `apps/web/src/lib/flags.ts`, and default to off.
- **Money** arrives from the API with ready-made text. Show `amount.text`; never format or add it.
- **Links in UI components:** pass `linkAs={AppLink}`, so moving between pages stays instant.
- **User tokens:** call `getUserApi()` per request. Never store a token in a shared client.
- **Never log or commit** secrets, tokens, emails or addresses.
- **Ask a person first** before committing, pushing, deploying, or deleting data. One exception:
  `/pr-loop`, typed by a person, may commit and push to that one pull request's branch. Merging still asks.

## Things that will surprise you

More, with causes and guards: [known issues](docs/known-issues.md).

- Lock the home before its booking, always. The other order can deadlock.
- Demo sign-ins work only when `APP_URL` is `localhost`. Never widen that check.
- Live pages call `await connection()` first, so they never run while a page is prepared ahead.
- TypeScript is pinned to 6.0.3. Version 7 removed the compiler API that the client generator needs.
- Postgres is on port **55432**, so it can sit beside one already on 5432.
- Better Auth owns the `auth` schema; Alembic owns everything else.
- `next build` uses Cache Components: read cookies or headers only inside `<Suspense>`.
- Theme styles sit in Tailwind's `components` layer, so a utility class always wins over them.
- `next build` runs without the API, so read the request before fetching from it.
- The map's credit line is a licence condition. Never hide it.
- Never parse a partial home change with the generated `zHomeChanges`. It fills in defaults, which would wipe fields.
- Only a home whose status is `listed` can be found or booked. New homes start as `draft`.
- Changing a home must clear its cached page: use `finishHome` in the hosting actions.
- Uploaded photos live in `apps/api/.data/photos`, which is never committed.
- With no `data-theme` on `<html>`, colours follow the device's light or dark setting.
- The mock server starts in `vitest.setup.ts`, because the auth client captures `fetch` on import.
