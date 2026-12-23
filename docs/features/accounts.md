# Accounts

## What people can do

- Join with a name, email and password. Sign in, sign out, and see who they are signed in as.
- On your own computer only, sign in as a made-up person with one click.

## Conditions

- Demo sign-in appears only when `APP_URL` is `localhost`. Never widen this.
- Opening a private page signed out leads to sign-in, then back to that page. Only addresses inside Tarry are followed.

## Limits

| Limit                 | Value                               | Where                                                     |
| --------------------- | ----------------------------------- | --------------------------------------------------------- |
| Password              | 10 characters or more               | [auth-options.ts](../../apps/web/src/lib/auth-options.ts) |
| Token for the API     | 5 minutes                           | same                                                      |
| Sign-ups and sign-ins | A few every ten seconds per visitor | Better Auth's default                                     |

## Edge cases to keep

| Case                                                                 | Proof                                                  |
| -------------------------------------------------------------------- | ------------------------------------------------------ |
| The API never sees a password, cookie or email                       | Not tested. The token holds only an id and a name      |
| A signed-out session can still reach the API until its token expires | [Decision 1](../adr/0001-system-shape.md)              |
| Forged, expired or misdirected tokens are refused                    | `test_rejects_an_unacceptable_token`                   |
| If token keys can't be fetched, say so instead of "signed out"       | `test_reports_unavailable_when_keys_cannot_be_fetched` |
| A look-alike of `localhost` gets no demo sign-in                     | `demo.test.ts`                                         |

Not there yet: email confirmation, password reset, other sign-in providers, deleting an account.

## Where it lives

- **Pages:** `/sign-in`, `/account`, `/api/auth/[...all]`
- **API:** `getMe`
- **Errors:** `unauthenticated`, `auth_unavailable`
- **Tables:** `users`, and Better Auth's own `auth` schema
- **Code:** `features/auth`, `lib/auth-options.ts`; API `core/auth.py`, `users`
