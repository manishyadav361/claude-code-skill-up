import "server-only";
import {
  type HomePin,
  type HomeResults,
  listHomePins,
  listPlaces,
  type PlaceSummary,
  searchHomes as requestHomes,
} from "@tarry/api-client";
import { cacheLife } from "next/cache";
import { getPublicApi } from "@/lib/public-api";
import type { SearchQuery } from "./search-path.ts";

export async function getPlaces(): Promise<PlaceSummary[]> {
  "use cache";
  cacheLife("hours");
  const { data } = await listPlaces({ client: getPublicApi(), throwOnError: true });
  return data;
}

/** Never cached: someone may book one of these homes at any moment. */
export async function searchHomes(query: SearchQuery): Promise<HomeResults> {
  const { data } = await requestHomes({ client: getPublicApi(), query, throwOnError: true });
  return data;
}

export async function getPins(query: SearchQuery): Promise<HomePin[]> {
  const { sort: _sort, page: _page, limit: _limit, ...filters } = query;
  const { data } = await listHomePins({
    client: getPublicApi(),
    query: filters,
    throwOnError: true,
  });
  return data;
}
