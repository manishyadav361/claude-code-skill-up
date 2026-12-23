import { createHmac } from "node:crypto";
import type { Env } from "./env.ts";

/** Made-up people from the sample data. The ids match `apps/api/seed/build.py`. */
export const demoPeople = [
  { id: "seed_002", name: "Asha Rao", email: "asha@example.com", note: "Guest with trips" },
  { id: "seed_001", name: "Anu Thomas", email: "anu@example.com", note: "Host" },
  { id: "seed_004", name: "Meera Nair", email: "meera@example.com", note: "Host and guest" },
  { id: "seed_005", name: "Kabir Sen", email: "kabir@example.com", note: "New, nothing yet" },
] as const;

/** Demo sign-ins exist only on this computer. */
export function isDemoEnabled(env: Pick<Env, "APP_URL">): boolean {
  return new URL(env.APP_URL).hostname === "localhost";
}

/** Different on every install, and never shown or stored in plain text. */
export function demoPassword(env: Pick<Env, "BETTER_AUTH_SECRET">, email: string): string {
  return createHmac("sha256", env.BETTER_AUTH_SECRET).update(`demo:${email}`).digest("base64url");
}
