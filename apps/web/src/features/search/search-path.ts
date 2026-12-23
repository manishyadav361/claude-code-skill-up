import type { SearchHomesData } from "@tarry/api-client";

/** What someone is looking for. The page address holds all of it, so any search can be shared. */
export type SearchQuery = NonNullable<SearchHomesData["query"]>;

export function toParams(query: SearchQuery): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === "page" && value === 1) continue;
    for (const item of [value].flat()) params.append(key, String(item));
  }
  return params;
}

export function searchPath(query: SearchQuery): string {
  const params = toParams(query).toString();
  return params ? `/search?${params}` : "/search";
}

/** Carries the dates and guests over to a home, and nothing else. */
export function homePath(id: string, query: SearchQuery): string {
  const { check_in, check_out, guests } = query;
  const params = toParams({ check_in, check_out, guests }).toString();
  return params ? `/homes/${id}?${params}` : `/homes/${id}`;
}
