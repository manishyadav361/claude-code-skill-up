import Link from "next/link";
import type { ReactElement, ReactNode } from "react";
import { brand } from "@/lib/brand";

interface SiteHeaderProps {
  /** Sits beside the name, or below it on a phone. */
  children?: ReactNode;
  /** For pages that use the whole window. */
  isWide?: boolean;
}

export function SiteHeader({ children, isWide = false }: SiteHeaderProps): ReactElement {
  return (
    <header className="border-border-subtle border-b">
      <div
        className={`mx-auto flex min-h-16 flex-wrap items-center gap-x-6 px-4 md:px-6 ${isWide ? "" : "max-w-7xl"}`}
      >
        <Link className="heading-md inline-flex min-h-11 items-center lowercase" href="/">
          {brand.name}
        </Link>
        {children && (
          <div className="order-last w-full pb-3 md:order-none md:w-[440px] md:py-2">
            {children}
          </div>
        )}
        <nav aria-label="Main" className="ml-auto flex gap-5">
          <Link
            className="label inline-flex min-h-11 items-center text-text-secondary hover:text-text-primary"
            href="/trips"
          >
            Trips
          </Link>
          <Link
            className="label inline-flex min-h-11 items-center text-text-secondary hover:text-text-primary"
            href="/hosting/reservations"
          >
            Hosting
          </Link>
          <Link
            className="label inline-flex min-h-11 items-center text-text-secondary hover:text-text-primary"
            href="/account"
          >
            Your account
          </Link>
        </nav>
      </div>
    </header>
  );
}
