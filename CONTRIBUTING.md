# Contributing to Tarry

## Your first hour

1. Install Node 22.18 or later, pnpm, [uv](https://docs.astral.sh/uv/) and Docker.
2. Run `pnpm bootstrap`, then `pnpm dev`, and open http://localhost:3000.
3. On the sign-in page, try being **Asha Rao** (guest) and **Anu Thomas** (host).
4. Read [AGENTS.md](AGENTS.md). It is short, and the rules are for people too.
5. Skim [what Tarry supports](docs/features/README.md) for the area you'll touch.

## Where code goes

| You are changing            | Go to                                                                 |
| --------------------------- | --------------------------------------------------------------------- |
| A screen or a form          | `apps/web/src/features/<name>`, shown by a page in `apps/web/src/app` |
| A rule, price or permission | `apps/api/app/modules/<name>`: `router → service → repository`        |
| A shared button or field    | `packages/ui`, designed first                                         |
| A colour, size or icon      | The Claude design system, then the `sync-design` skill                |
| API types                   | Nothing by hand: `pnpm api:generate`                                  |

## The daily loop

1. **Branch** from `main`: `feat/`, `fix/`, `chore/`, `docs/`, `test/` or `refactor/`, then a short name.
2. **Plan** anything bigger than a small fix, with pictures: the `visual-plan` skill.
3. **Write the test first**, then the change.
4. **Check:** `pnpm fix` tidies up and `pnpm verify` runs everything. Use `pnpm e2e` for a changed journey. Stop `pnpm dev` first.
5. **Record** changed behaviour in `docs/features`, and surprises in `docs/known-issues.md`.
6. **Open a pull request** with pictures: the `open-pr` skill, or the template GitHub shows.
7. **Get it ready to merge:** type `/pr-loop <number>` in Claude Code. It reviews, comments, fixes and repeats, then asks before merging.

The first `pnpm e2e` or `pnpm storybook:test` needs a browser: `pnpm --filter @tarry/web exec playwright install chromium`.

## With or without Claude Code

Skills in `.claude/skills` are plain instructions, so you can follow them by hand. In Claude Code, type `/` and the name, such as `/open-pr`.
A commit check runs for everyone after `pnpm bootstrap`. Claude Code also asks you to trust this project's hook, in `.claude/settings.json`.

## Agreements

- A person approves every push, merge and deployment.
- Missing a design value? Ask. Don't invent one.
- Never commit secrets or real people's details, in files or in pictures.
