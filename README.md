# Tarry

An AI-first marketplace for places to stay. Describe the trip you want, compare real homes, and book.
Tarry is an original product with its own name, design and content.

**Status:** browsing and booking work. You can also book, pay with a pretend payment, see your trips and cancel for a refund. Hosts can add a home with photos, set prices, block nights, answer requests and see earnings. Wishlists, messages and writing reviews come next.

## Run it locally

You need Node 22.18 or later, pnpm, [uv](https://docs.astral.sh/uv/) and Docker.

```bash
pnpm bootstrap     # installs, creates settings, starts the database, loads sample data
pnpm dev
```

`pnpm bootstrap` is safe to repeat. It keeps your settings and data.

- App: http://localhost:3000
- Swagger docs: http://localhost:8000/docs
- API reference: http://localhost:8000/reference

## Check it

`pnpm verify` runs lint, types and tests in parallel. `pnpm e2e` builds the app and tests it in a browser.
`pnpm storybook` shows every shared component on port 6006, and `pnpm storybook:test` checks their accessibility.

## Before you change something

- [Contributing](CONTRIBUTING.md): your first hour, the daily loop and how to open a pull request
- [What Tarry supports](docs/features/README.md): every feature, condition, state and limit
- [Known issues](docs/known-issues.md): surprises we already met. **Search here first when something is odd**

## Find your way around

- [AGENTS.md](AGENTS.md): rules and commands for coding agents, and a good summary for people
- [System shape](docs/adr/0001-system-shape.md): why there are two services
- [Life of a signed-in request](docs/walkthroughs/signed-in-request.md)
- [Life of a search](docs/walkthroughs/search.md)
- [Life of a booking](docs/walkthroughs/booking.md)
- [Life of a hosted home](docs/walkthroughs/hosting.md)
- [Sample data](docs/seed-scenarios.md): who to sign in as, and which home shows which situation
- [How a design change reaches the app](docs/walkthroughs/design-to-code.md)
- [What comes next](docs/roadmap.md)
- [Deploy for free](docs/runbooks/deploy.md)
