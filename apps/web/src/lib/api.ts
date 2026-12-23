import "server-only";
import { createClient } from "@tarry/api-client/client";
import { headers } from "next/headers";
import { getAuth } from "./auth.ts";
import { readEnv } from "./env.ts";

type ApiClient = ReturnType<typeof createClient>;

/**
 * An API client acting as the signed-in person, or null when signed out.
 * Built per request on purpose: a shared client could leak one person's token to another.
 */
export async function getUserApi(): Promise<ApiClient | null> {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const { token } = await getAuth().api.getToken({ headers: requestHeaders });
  return createClient({
    baseUrl: readEnv().API_URL,
    headers: { Authorization: `Bearer ${token}` },
  });
}
