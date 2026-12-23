# Life of a signed-in request

```mermaid
sequenceDiagram
  participant B as Browser
  participant W as Next.js
  participant A as FastAPI
  B->>W: GET /account with session cookie
  W->>W: Check session, sign 5-minute token
  W->>A: GET /v1/me with bearer token
  A->>W: Fetch public keys (cached 10 minutes)
  A->>A: Check signature, issuer, audience, expiry
  A-->>W: id and name
  W-->>B: Page streams in
```

1. [`AuthForm`](../../apps/web/src/features/auth/components/AuthForm.tsx) signs the person in and sets a secure cookie.
2. [`getUserApi`](../../apps/web/src/lib/api.ts) turns the session into a token and returns a typed client.
3. [`get_principal`](../../apps/api/app/core/auth.py) verifies the token. Only then does a route run.

If the keys cannot be fetched, the API answers 503 rather than wrongly saying the person is signed out.
