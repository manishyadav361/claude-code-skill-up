import type { PlaceSummary } from "@tarry/api-client";
import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { HomeCardLink, SearchForm, searchPath } from "@/features/search";
import { getPlaces, searchHomes } from "@/features/search/server";
import { brand } from "@/lib/brand";
import { AppLink } from "@/shared/components/AppLink";
import { SiteHeader } from "@/shared/components/SiteHeader";

export const metadata: Metadata = { title: { absolute: `${brand.name}: homes across India` } };

const LINK = "label inline-flex min-h-11 items-center text-action-primary hover:underline";
const ROW = "border-border-subtle border-b";

async function RegionRow({
  title,
  region,
}: {
  title: string;
  region: string;
}): Promise<ReactElement> {
  await connection();
  const query = { region };
  const results = await searchHomes({ ...query, limit: 4 });
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <h2 className="heading-md">{title}</h2>
        <AppLink className={`${LINK} shrink-0`} href={searchPath(query)}>
          See all {results.total}
        </AppLink>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {results.items.map((home) => (
          <li key={home.id}>
            <HomeCardLink home={home} query={{}} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function PriceTable({ places }: { places: PlaceSummary[] }): ReactElement {
  return (
    <section className="space-y-2">
      <h2 className="heading-md">Typical prices a night</h2>
      <table className="w-full">
        <thead>
          <tr className={`caption text-text-secondary ${ROW}`}>
            <th scope="col" className="py-2 text-left font-medium">
              Place
            </th>
            <th scope="col" className="py-2 text-right font-medium max-sm:hidden">
              Homes
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Weekday
            </th>
            <th scope="col" className="py-2 text-right font-medium">
              Weekend
            </th>
          </tr>
        </thead>
        <tbody>
          {places.map((place) => (
            <tr key={place.slug} className={`label ${ROW} last:border-0`}>
              <th scope="row" className="py-2 text-left font-medium">
                <AppLink
                  className="flex min-h-11 items-center gap-3 hover:underline"
                  href={searchPath({ place: place.slug })}
                >
                  <Image
                    className="size-11 rounded-md object-cover"
                    src={place.photo.url}
                    alt=""
                    width={44}
                    height={44}
                  />
                  <span>
                    {place.name}
                    <span className="caption block text-text-secondary">{place.region}</span>
                  </span>
                </AppLink>
              </th>
              <td className="text-right text-text-secondary max-sm:hidden">{place.homes}</td>
              <td className="text-right">{place.weekday_price.text}</td>
              <td className="text-right">{place.weekend_price.text}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

async function Explore(): Promise<ReactElement> {
  await connection();
  const places = await getPlaces();
  return (
    <>
      <SearchForm places={places} />
      <div className="mt-12 space-y-14">
        <Suspense fallback={<RowPlaceholder />}>
          <RegionRow title="Lake and beach homes in Kerala" region="Kerala" />
        </Suspense>
        <PriceTable places={places} />
        <Suspense fallback={<RowPlaceholder />}>
          <RegionRow title="Hill homes in Himachal" region="Himachal Pradesh" />
        </Suspense>
      </div>
    </>
  );
}

/** Holds the space, so nothing jumps when homes arrive. */
function RowPlaceholder(): ReactElement {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="h-11 w-64 rounded-md bg-surface-sunken" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {["a", "b", "c", "d"].map((key) => (
          <div key={key} className="h-[300px] rounded-lg bg-surface-sunken" />
        ))}
      </div>
    </div>
  );
}

export default function HomePage(): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-6">
        <h1 className="heading-lg mb-4">Find a place to stay</h1>
        <Suspense
          fallback={
            <>
              <div className="mb-12 h-[66px] rounded-lg bg-surface-sunken" />
              <RowPlaceholder />
            </>
          }
        >
          <Explore />
        </Suspense>
      </main>
    </>
  );
}
