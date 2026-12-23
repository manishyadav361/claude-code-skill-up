"use client";

import { Button } from "@tarry/ui";
import type { ReactElement } from "react";
import { SiteHeader } from "@/shared/components/SiteHeader";

export default function ErrorPage({ reset }: { reset: () => void }): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl space-y-4 px-4 py-8 md:px-6">
        <h1 className="heading-lg">We couldn't load this page</h1>
        <p className="text-text-secondary">It's usually brief. Try again in a moment.</p>
        <Button onClick={reset}>Try again</Button>
      </main>
    </>
  );
}
