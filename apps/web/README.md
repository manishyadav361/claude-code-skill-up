# Web app

Next.js: pages, sign-in and forms. It shows what the API decides, and never works out prices or permissions.

| Folder         | Holds                                                                              |
| -------------- | ---------------------------------------------------------------------------------- |
| `src/app`      | Pages and addresses. Thin: they load data and arrange features                     |
| `src/features` | One folder for each area. Import from its `index.ts`, or `server.ts` on the server |
| `src/shared`   | Pieces used by three or more features                                              |
| `src/lib`      | Settings, dates, sign-in, map and API access                                       |
| `e2e`          | Browser journeys. `helpers.ts` has sign-up and accessibility checks                |

Coding agents: read [AGENTS.md](AGENTS.md) too. This Next.js is newer than most examples online.
