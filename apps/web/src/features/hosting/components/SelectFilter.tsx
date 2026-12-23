"use client";

import { Icon } from "@tarry/ui";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { type ReactElement, useTransition } from "react";

interface SelectFilterProps {
  label: string;
  value: string;
  options: { value: string; label: string; href: string }[];
}

/** Each choice is a page of its own, so Back works. */
export function SelectFilter({ label, value, options }: SelectFilterProps): ReactElement {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  return (
    <span className="relative">
      <select
        aria-label={label}
        aria-busy={isPending}
        value={value}
        className="label min-h-11 max-w-52 cursor-pointer appearance-none truncate rounded-md border border-border-subtle bg-surface-raised pr-9 pl-3 hover:border-border-control"
        onChange={(event) => {
          const href = options.find((option) => option.value === event.target.value)?.href;
          if (href) startTransition(() => router.push(href as Route, { scroll: false }));
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
        <Icon name="down" size={16} />
      </span>
    </span>
  );
}
