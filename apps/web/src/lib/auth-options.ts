import type { BetterAuthOptions } from "better-auth";
import { jwt } from "better-auth/plugins";
import { Pool } from "pg";
import type { Env } from "./env.ts";

export const API_AUDIENCE = "tarry-api";

export function createAuthOptions(env: Env) {
  return {
    baseURL: env.APP_URL,
    secret: env.BETTER_AUTH_SECRET,
    // Auth tables live in their own schema, apart from the API's.
    database: new Pool({
      connectionString: env.DATABASE_URL,
      options: "-c search_path=auth",
      max: 5,
    }),
    emailAndPassword: { enabled: true, minPasswordLength: 10 },
    plugins: [
      jwt({
        jwt: {
          issuer: env.APP_URL,
          audience: API_AUDIENCE,
          expirationTime: "5m",
          // Only what the API needs. Email stays out of the token.
          definePayload: ({ user }) => ({ name: user.name }),
        },
      }),
    ],
  } satisfies BetterAuthOptions;
}
