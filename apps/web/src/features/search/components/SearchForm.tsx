"use client";

import type { PlaceSummary } from "@tarry/api-client";
import { Button, SearchBar, type SearchPart } from "@tarry/ui";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { type ReactElement, useState } from "react";
import { formatDay, formatRange } from "@/lib/dates";
import { useDismiss } from "@/lib/use-dismiss";
import { type SearchQuery, searchPath } from "../search-path.ts";
import type { StayDates } from "../stay.ts";
import { DateRangePicker } from "./DateRangePicker.tsx";
import { GuestStepper } from "./GuestStepper.tsx";

interface SearchFormProps {
  places: Pick<PlaceSummary, "slug" | "name" | "region" | "homes">[];
  query?: SearchQuery;
  compact?: boolean;
}

const EMPTY: SearchQuery = {};
const PANEL_LABELS: Record<SearchPart, string> = {
  where: "Choose a place",
  dates: "Choose dates",
  guests: "Choose guests",
};

function describeDates({ checkIn, checkOut }: StayDates): string {
  if (checkIn && checkOut) return formatRange(checkIn, checkOut);
  return checkIn ? `From ${formatDay(checkIn)}` : "Any dates";
}

export function SearchForm({
  places,
  query = EMPTY,
  compact = false,
}: SearchFormProps): ReactElement {
  const router = useRouter();
  const [slug, setSlug] = useState(query.place ?? undefined);
  const [dates, setDates] = useState<StayDates>({
    checkIn: query.check_in ?? undefined,
    checkOut: query.check_out ?? undefined,
  });
  const [guests, setGuests] = useState(query.guests ?? 1);
  const [editing, setEditing] = useState<SearchPart>();
  const panel = useDismiss(editing, () => setEditing(undefined));
  const place = places.find((item) => item.slug === slug);

  function handleSearch(): void {
    setEditing(undefined);
    const hasStay = dates.checkIn && dates.checkOut;
    const next: SearchQuery = {
      ...query,
      place: slug,
      region: slug ? undefined : query.region,
      check_in: hasStay ? dates.checkIn : undefined,
      check_out: hasStay ? dates.checkOut : undefined,
      guests,
      // A new search starts from the place again, not from wherever the map was left.
      bounds: undefined,
      page: undefined,
    };
    router.push(searchPath(next) as Route);
  }

  return (
    <div className="relative">
      <SearchBar
        compact={compact}
        where={place?.name ?? query.region ?? "Anywhere"}
        dates={describeDates(dates)}
        guests={guests === 1 ? "1 guest" : `${guests} guests`}
        editing={editing}
        onEdit={(part) => setEditing(part === editing ? undefined : part)}
        onSearch={handleSearch}
      />
      {editing && (
        <div
          key={editing}
          ref={panel}
          role="dialog"
          aria-label={PANEL_LABELS[editing]}
          tabIndex={-1}
          className={`absolute top-full left-0 z-30 mt-2 max-h-[70vh] overflow-y-auto rounded-lg border border-border-subtle bg-surface-raised p-4 shadow-(--shadow-raised) focus-visible:outline-none ${
            editing === "dates" ? "w-full md:w-[640px]" : "w-full sm:w-80"
          }`}
        >
          {editing === "where" && (
            <ul>
              {[undefined, ...places].map((item) => (
                <li key={item?.slug ?? "anywhere"}>
                  <button
                    type="button"
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-4 rounded-md px-3 text-left hover:bg-surface-sunken aria-pressed:bg-action-soft aria-pressed:text-action-on-soft"
                    aria-pressed={item?.slug === slug}
                    onClick={() => {
                      setSlug(item?.slug);
                      setEditing("dates");
                    }}
                  >
                    <span className="label">{item?.name ?? "Anywhere"}</span>
                    <span className="caption">{item?.region}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {editing === "dates" && (
            <>
              <DateRangePicker dates={dates} onChange={setDates} />
              <div className="mt-3 flex justify-between">
                <Button variant="quiet" onClick={() => setDates({})}>
                  Clear dates
                </Button>
                <Button size="sm" onClick={() => setEditing("guests")}>
                  Next
                </Button>
              </div>
            </>
          )}
          {editing === "guests" && <GuestStepper value={guests} onChange={setGuests} />}
        </div>
      )}
    </div>
  );
}
