import { ButtonLink } from "@tarry/ui";
import type { Metadata } from "next";
import { type ReactElement, Suspense } from "react";
import { groupTrips, TripRow } from "@/features/trips";
import { getTrips } from "@/features/trips/server";
import { AppLink } from "@/shared/components/AppLink";
import { SiteHeader } from "@/shared/components/SiteHeader";

export const metadata: Metadata = { title: "Trips" };

async function Trips(): Promise<ReactElement> {
  const groups = groupTrips(await getTrips());
  if (groups.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-text-secondary">You haven't booked anything yet.</p>
        <ButtonLink href="/search" linkAs={AppLink}>
          Find a home
        </ButtonLink>
      </div>
    );
  }
  return (
    <div className="space-y-10">
      {groups.map(({ title, trips }) => (
        <section key={title}>
          <h2 className="heading-md">{title}</h2>
          <ul className="divide-y divide-border-subtle">
            {trips.map((trip) => (
              <li key={trip.id}>
                <TripRow trip={trip} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function TripsPage(): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-4 py-8 md:px-6">
        <h1 className="heading-lg mb-6">Trips</h1>
        <Suspense fallback={<p className="text-text-secondary">Loading your trips…</p>}>
          <Trips />
        </Suspense>
      </main>
    </>
  );
}
