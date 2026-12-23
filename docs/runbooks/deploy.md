# Deploy for free

**Status:** prepared, not yet tried on a real account.

Vercel's Hobby plan is for personal, non-commercial use. Neon's Free plan sleeps when idle, so the first request can be slow.

1. Create a Neon project. Run `pnpm db:migrate` with each app's `DATABASE_URL` set to it. This also proves the needed extensions are available.
2. Import the repository into Vercel, keep the root directory as the repository root, and choose the Services preset.
3. Set `APP_URL`, `AUTH_ISSUER`, `AUTH_JWKS_URL`, `BETTER_AUTH_SECRET` and a `DATABASE_URL` for each service. Vercel supplies `API_URL`.
4. Deploy a preview, then open `/account` and sign up.

`vercel.json` turns off automatic deploys from `main`, so production is always a deliberate step.

The two services need different `DATABASE_URL` formats: `postgresql+asyncpg://` for the API and `postgresql://` for the web app.
