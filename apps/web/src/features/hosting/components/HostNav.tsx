"use client";

import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactElement } from "react";

const PAGES = [
  { href: "/hosting/reservations", label: "Reservations" },
  { href: "/hosting/calendar", label: "Calendar" },
  { href: "/hosting/homes", label: "Homes" },
  { href: "/hosting/earnings", label: "Earnings" },
];

interface HostNavLinksProps {
  current?: string;
}

/** Also drawn without a current page, while the address is still being read. */
export function HostNavLinks({ current = "" }: HostNavLinksProps): ReactElement {
  return (
    <nav aria-label="Hosting" className="flex gap-6 overflow-x-auto">
      {PAGES.map(({ href, label }) => {
        const isCurrent = current.startsWith(href);
        return (
          <Link
            key={href}
            href={href as Route}
            aria-current={isCurrent ? "page" : undefined}
            className={`label inline-flex min-h-12 items-center border-b-2 ${
              isCurrent
                ? "border-action-primary text-text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function HostNav(): ReactElement {
  return <HostNavLinks current={usePathname()} />;
}
