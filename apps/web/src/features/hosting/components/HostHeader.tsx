import Link from "next/link";
import { type ReactElement, Suspense } from "react";
import { brand } from "@/lib/brand";
import { HostNav, HostNavLinks } from "./HostNav.tsx";

export function HostHeader(): ReactElement {
  return (
    <header className="border-border-subtle border-b">
      <div className="flex min-h-16 flex-wrap items-center gap-x-7 px-4 md:px-6">
        <Link className="heading-md inline-flex min-h-11 items-center lowercase" href="/">
          {brand.name}
        </Link>
        <div className="order-last w-full md:order-none md:w-auto">
          <Suspense fallback={<HostNavLinks />}>
            <HostNav />
          </Suspense>
        </div>
        <div className="ml-auto flex gap-5">
          {[
            { href: "/trips" as const, label: "Switch to guest" },
            { href: "/account" as const, label: "Your account" },
          ].map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="label inline-flex min-h-11 items-center text-text-secondary hover:text-text-primary"
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
