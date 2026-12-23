import "server-only";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { createAuthOptions } from "./auth-options.ts";
import { readEnv } from "./env.ts";

function createAuth() {
  const options = createAuthOptions(readEnv());
  return betterAuth({ ...options, plugins: [...options.plugins, nextCookies()] });
}

let instance: ReturnType<typeof createAuth> | undefined;

/** Created on first use, so builds do not need runtime secrets. */
export function getAuth(): ReturnType<typeof createAuth> {
  instance ??= createAuth();
  return instance;
}
