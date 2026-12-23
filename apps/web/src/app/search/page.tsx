import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { SearchForm, type SearchQuery, SearchView } from "@/features/search";
import {
  getPins,
  getPlaces,
  parseSearch,
  type RawParams,
  searchHomes,
} from "@/features/search/server";
import { SiteHeader } from "@/shared/components/SiteHeader";

interface SearchPageProps {
  searchParams: Promise<RawParams>;
}

export const metadata: Metadata = { title: "Search homes" };

function describe(total: number, query: SearchQuery, placeName?: string): string {
  const homes = total === 1 ? "1 home" : `${total} homes`;
  if (query.bounds) return `${homes} in this map area`;
  if (placeName) return `${homes} around ${placeName}`;
  return query.region ? `${homes} in ${query.region}` : homes;
}

async function Results({ searchParams }: SearchPageProps): Promise<ReactElement> {
  // Prices and dates are live, so this must never run while a page is being prepared ahead.
  await connection();
  const query = parseSearch(await searchParams);
  const places = await getPlaces();
  const place = places.find(({ slug }) => slug === query.place);
  // An address naming a place we don't have still shows homes.
  if (!place) delete query.place;
  const [results, pins] = await Promise.all([searchHomes(query), getPins(query)]);
  return (
    <>
      <SiteHeader isWide>
        <SearchForm
          // Starts afresh when the address changes, such as with the back button.
          key={[query.place, query.region, query.check_in, query.check_out, query.guests].join()}
          compact
          places={places}
          query={query}
        />
      </SiteHeader>
      <main>
        <SearchView
          title={describe(results.total, query, place?.name)}
          query={query}
          results={results}
          pins={pins}
        />
      </main>
    </>
  );
}

export default function SearchPage({ searchParams }: SearchPageProps): ReactElement {
  return (
    <Suspense
      fallback={
        <>
          <SiteHeader isWide />
          <p className="px-6 py-8 text-text-secondary">Finding homes…</p>
        </>
      }
    >
      <Results searchParams={searchParams} />
    </Suspense>
  );
}
