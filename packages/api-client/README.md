# API client

Types, functions and validators made from the API. **Never edit `src` or `openapi.json` by hand.**

After changing an API route or model, run `pnpm api:generate`. GitHub's checks fail if you forget.

`zod` validators fill in defaults, so never use one on a partial change. See [known issues](../../docs/known-issues.md).
