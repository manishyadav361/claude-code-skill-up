"use client";

import type { HomePin, HomeResults } from "@tarry/api-client";
import { ButtonLink, Notice } from "@tarry/ui";
import type { Route } from "next";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { type ReactElement, useState, useTransition } from "react";
import { AppLink } from "@/shared/components/AppLink";
import { homePath, type SearchQuery, searchPath } from "../search-path.ts";
import { HomeCardLink } from "./HomeCardLink.tsx";
import { SearchFilters } from "./SearchFilters.tsx";

const HomeMap = dynamic(() => import("./HomeMap.tsx"), { ssr: false });

interface SearchViewProps {
  title: string;
  query: SearchQuery;
  results: HomeResults;
  pins: HomePin[];
}

export function SearchView({ title, query, results, pins }: SearchViewProps): ReactElement {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [active, setActive] = useState<string>();
  const [pressed, setPressed] = useState<string>();
  const [followsMap, setFollowsMap] = useState(true);
  const page = query.page ?? 1;
  const hasStay = Boolean(query.check_in);
  const pressedPin = pins.find((pin) => pin.id === pressed);

  function update(change: SearchQuery): void {
    const next = searchPath({ ...query, page: undefined, ...change });
    startTransition(() => router.replace(next as Route, { scroll: false }));
  }

  return (
    <>
      <SearchFilters query={query} onChange={update} />
      <div className="lg:grid lg:grid-cols-[minmax(0,54fr)_minmax(0,46fr)]">
        <div className="relative h-[45dvh] bg-surface-sunken lg:sticky lg:top-0 lg:order-2 lg:h-dvh">
          <HomeMap
            pins={pins}
            bounds={query.bounds ?? undefined}
            selected={active ?? pressed}
            onSelect={setPressed}
            onMove={(bounds) => followsMap && update({ bounds })}
          />
          <label className="label absolute top-3 left-3 z-10 flex min-h-11 cursor-pointer items-center gap-2 rounded-md bg-surface-raised px-3 shadow-(--shadow-raised)">
            <input
              type="checkbox"
              className="size-5 accent-(--action-primary)"
              checked={followsMap}
              onChange={(event) => setFollowsMap(event.target.checked)}
            />
            Search as I move the map
          </label>
          {pressedPin && (
            <div className="absolute inset-x-3 bottom-9 z-10 flex items-center justify-between gap-3 rounded-lg bg-surface-raised p-3 shadow-(--shadow-raised)">
              <div className="min-w-0">
                <p className="label truncate">{pressedPin.title}</p>
                <p className="font-semibold">{pressedPin.price.text}</p>
              </div>
              <ButtonLink size="sm" href={homePath(pressedPin.id, query)} linkAs={AppLink}>
                View home
              </ButtonLink>
            </div>
          )}
        </div>
        <section
          aria-label="Results"
          aria-busy={isPending}
          className="px-4 py-5 transition-opacity aria-busy:opacity-60 md:px-6 motion-reduce:transition-none"
        >
          <h1 className="heading-md" aria-live="polite">
            {title}
          </h1>
          <p className="caption mb-4 text-text-secondary">
            {hasStay ? "Totals include cleaning and taxes" : "Add dates to see the full price"}
          </p>
          {results.items.length === 0 && (
            <Notice icon="search" title="No homes match all of that">
              Try other dates, remove a filter, or zoom out on the map.
            </Notice>
          )}
          <h2 className="sr-only">Homes</h2>
          <ul className="divide-y divide-border-subtle">
            {results.items.map((home, index) => (
              <li
                key={home.id}
                className="py-5 first:pt-0"
                onPointerEnter={() => setActive(home.id)}
                onPointerLeave={() => setActive(undefined)}
                onFocus={() => setActive(home.id)}
                onBlur={() => setActive(undefined)}
              >
                <HomeCardLink home={home} query={query} layout="row" isUrgent={index < 3} />
              </li>
            ))}
          </ul>
          {results.pages > 1 && (
            <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-4">
              {page > 1 ? (
                <ButtonLink
                  variant="secondary"
                  linkAs={AppLink}
                  href={searchPath({ ...query, page: page - 1 })}
                >
                  Previous
                </ButtonLink>
              ) : (
                <span />
              )}
              <span className="label text-text-secondary">
                Page {page} of {results.pages}
              </span>
              {page < results.pages ? (
                <ButtonLink
                  variant="secondary"
                  linkAs={AppLink}
                  href={searchPath({ ...query, page: page + 1 })}
                >
                  Next
                </ButtonLink>
              ) : (
                <span />
              )}
            </nav>
          )}
        </section>
      </div>
    </>
  );
}
