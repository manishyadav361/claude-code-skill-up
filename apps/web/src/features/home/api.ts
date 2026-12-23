import "server-only";
import {
  type DateSpan,
  getHomeCalendar,
  getHomeQuote,
  type HomeDetail,
  type HomeQuote,
  getHome as requestHome,
} from "@tarry/api-client";
import { cacheLife, cacheTag } from "next/cache";
import { homeTag } from "@/lib/cache-tags";
import type { IsoDate } from "@/lib/dates";
import { getPublicApi } from "@/lib/public-api";

/** Null when the home is gone or the address is mistyped. */
export async function getHome(id: string): Promise<HomeDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(homeTag(id));
  const { data, error, response } = await requestHome({
    client: getPublicApi(),
    path: { home_id: id },
  });
  if (data) return data;
  if (response?.status === 404 || response?.status === 422) return null;
  throw new Error(`Could not load the home: ${error?.code ?? "no answer"}`);
}

/**
 * Never cached, so a night that has just been booked is not offered. Null when the home has just
 * been taken off, which the cached home above may not know yet.
 */
export async function getTaken(id: string): Promise<DateSpan[] | null> {
  const { data, error, response } = await getHomeCalendar({
    client: getPublicApi(),
    path: { home_id: id },
  });
  if (data) return data.taken;
  if (response?.status === 404) return null;
  throw new Error(`Could not load the calendar: ${error?.code ?? "no answer"}`);
}

export type QuoteResult =
  { kind: "quote"; quote: HomeQuote } | { kind: "problem"; message: string };

export async function getQuote(
  id: string,
  checkIn: IsoDate,
  checkOut: IsoDate,
  guests: number,
): Promise<QuoteResult> {
  const { data, error } = await getHomeQuote({
    client: getPublicApi(),
    path: { home_id: id },
    query: { check_in: checkIn, check_out: checkOut, guests },
  });
  if (data) return { kind: "quote", quote: data };
  return { kind: "problem", message: error?.message ?? "We can't price this stay right now." };
}
