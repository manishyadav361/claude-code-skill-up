"use client";

import type { Amenity, HomeKind, SortBy } from "@tarry/api-client";
import { FilterButton } from "@tarry/ui";
import type { ReactElement } from "react";
import { amenityLabels, kindLabels } from "../amenities.ts";
import type { SearchQuery } from "../search-path.ts";
import { FilterMenu } from "./FilterMenu.tsx";

interface SearchFiltersProps {
  query: SearchQuery;
  onChange: (change: SearchQuery) => void;
}

const ANY = "any";
const PRICES = ["2000", "4000", "6000", "10000"];
const SORTS: Record<SortBy, string> = {
  best: "Best match",
  price: "Lowest price",
  rating: "Highest rated",
};

const underPrice = (rupees: string | number): string =>
  `Under ₹${Number(rupees).toLocaleString("en-IN")} a night`;

export function SearchFilters({ query, onChange }: SearchFiltersProps): ReactElement {
  const amenities = query.amenity ?? [];
  const kinds = query.kind ?? [];
  const sort = query.sort ?? "best";

  function toggleAmenity(name: Amenity): void {
    onChange({
      amenity: amenities.includes(name)
        ? amenities.filter((item) => item !== name)
        : [...amenities, name],
    });
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset cannot scroll sideways reliably
    <div
      role="group"
      aria-label="Filters"
      className="flex gap-2 overflow-x-auto border-border-subtle border-b px-4 py-1.5 md:px-6"
    >
      <FilterMenu
        name="Sort by"
        icon="sort"
        text={SORTS[sort]}
        options={Object.entries(SORTS).map(([value, label]) => ({ value, label }))}
        selected={[sort]}
        onChange={([value]) => onChange({ sort: value as SortBy })}
      />
      <FilterMenu
        name="Price"
        text={query.max_price ? underPrice(query.max_price) : "Price"}
        isActive={Boolean(query.max_price)}
        options={[
          { value: ANY, label: "Any price" },
          ...PRICES.map((value) => ({ value, label: underPrice(value) })),
        ]}
        selected={[String(query.max_price ?? ANY)]}
        onChange={([value]) => onChange({ max_price: value === ANY ? undefined : Number(value) })}
      />
      <FilterMenu
        name="Type of home"
        text={kinds.length === 1 && kinds[0] ? kindLabels[kinds[0]] : "Type of home"}
        isActive={kinds.length > 0}
        multiple
        options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
        selected={kinds}
        onChange={(value) => onChange({ kind: value as HomeKind[] })}
      />
      <FilterButton
        selected={Boolean(query.free_cancellation)}
        onClick={() => onChange({ free_cancellation: !query.free_cancellation })}
      >
        Free cancellation
      </FilterButton>
      {(Object.keys(amenityLabels) as Amenity[]).map((name) => (
        <FilterButton
          key={name}
          selected={amenities.includes(name)}
          onClick={() => toggleAmenity(name)}
        >
          {amenityLabels[name].label}
        </FilterButton>
      ))}
    </div>
  );
}
