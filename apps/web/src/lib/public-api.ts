import "server-only";
import { createClient } from "@tarry/api-client/client";
import { readEnv } from "./env.ts";

/** For pages anyone can see. Never carries a person's token. */
export function getPublicApi(): ReturnType<typeof createClient> {
  return createClient({ baseUrl: readEnv().API_URL });
}
