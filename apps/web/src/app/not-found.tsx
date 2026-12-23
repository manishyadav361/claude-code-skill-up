import { ButtonLink } from "@tarry/ui";
import type { ReactElement } from "react";
import { AppLink } from "@/shared/components/AppLink";
import { SiteHeader } from "@/shared/components/SiteHeader";

export default function NotFoundPage(): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-8 md:px-6">
        <h1 className="heading-lg">We can't find that page</h1>
        <p className="text-text-secondary">The home may no longer be listed.</p>
        <ButtonLink href="/search" linkAs={AppLink}>
          Search homes
        </ButtonLink>
      </main>
    </>
  );
}
