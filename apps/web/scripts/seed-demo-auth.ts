import { hashPassword } from "better-auth/crypto";
import { createAuthOptions } from "../src/lib/auth-options.ts";
import { demoPassword, demoPeople, isDemoEnabled } from "../src/lib/demo.ts";
import { readEnv } from "../src/lib/env.ts";

const env = readEnv();
const databaseHost = new URL(env.DATABASE_URL).hostname;
if (!isDemoEnabled(env) || !["localhost", "127.0.0.1"].includes(databaseHost)) {
  throw new Error("Demo sign-ins can only be added on this computer.");
}

const { database } = createAuthOptions(env);
for (const { id, name, email } of demoPeople) {
  await database.query(
    `insert into "user" (id, name, email, "emailVerified") values ($1, $2, $3, true)
     on conflict (id) do nothing`,
    [id, name, email],
  );
  await database.query(
    `insert into account (id, "accountId", "providerId", "userId", password, "updatedAt")
     values ($1, $1, 'credential', $1, $2, now())
     on conflict (id) do update set password = excluded.password`,
    [id, await hashPassword(demoPassword(env, email))],
  );
}
await database.end();
console.log(`Demo sign-ins ready: ${demoPeople.map(({ name }) => name).join(", ")}`);
