import { getMigrations } from "better-auth/db/migration";
import { createAuthOptions } from "../src/lib/auth-options.ts";
import { readEnv } from "../src/lib/env.ts";

const options = createAuthOptions(readEnv());
const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(options);
await runMigrations();
await options.database.end();
console.log(
  `Auth schema ready: ${toBeCreated.length} tables created, ${toBeAdded.length} updated.`,
);
