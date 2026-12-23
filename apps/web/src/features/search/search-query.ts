import { zSearchHomesQuery } from "@tarry/api-client/zod";
import { countNights, isIsoDate, today } from "@/lib/dates";
import type { SearchQuery } from "./search-path.ts";
import { MAX_NIGHTS } from "./stay.ts";

export type RawParams = Record<string, string | string[] | undefined>;

const fields = zSearchHomesQuery.shape;
const lists = new Set(["kind", "amenity"]);
const numbers = new Set(["guests", "max_price", "page"]);

function convert(key: string, value: string | string[]): unknown {
  if (lists.has(key)) return [value].flat();
  const single = [value].flat()[0];
  if (numbers.has(key)) return Number(single);
  if (key === "free_cancellation") return single === "true";
  return single;
}

/** Reads an address. Anything that makes no sense, such as last year's dates, is dropped. */
export function parseSearch(params: RawParams): SearchQuery {
  const query: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(fields)) {
    const value = params[key];
    if (value === undefined || value === "" || key === "limit") continue;
    const result = field.safeParse(convert(key, value));
    if (result.success) query[key] = result.data;
  }
  const { check_in: start, check_out: end } = query;
  const nights = isIsoDate(start) && isIsoDate(end) ? countNights(start, end) : 0;
  if (!isIsoDate(start) || start < today() || nights < 1 || nights > MAX_NIGHTS) {
    delete query.check_in;
    delete query.check_out;
  }
  return query as SearchQuery;
}
