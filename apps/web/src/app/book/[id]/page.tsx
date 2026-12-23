import { ButtonLink, Icon } from "@tarry/ui";
import type { Metadata, Route } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { CheckoutForm, HoldNotice, StaySummary } from "@/features/booking";
import { homePath } from "@/features/search";
import { getTrip } from "@/features/trips/server";
import { minutesUntil } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";
import { SiteHeader } from "@/shared/components/SiteHeader";

interface CheckoutPageProps {
  params: Promise<{ id: string }>;
}

export const metadata: Metadata = { title: "Confirm and pay" };

async function Checkout({ params }: CheckoutPageProps): Promise<ReactElement> {
  await connection();
  const { id } = await params;
  const trip = await getTrip(id, `/book/${id}`);
  if (!trip) notFound();
  const { check_in, check_out, guests } = trip;
  const home = homePath(trip.home.id, { check_in, check_out, guests });
  if (trip.stage === "expired" && !trip.payment) {
    return (
      <div className="max-w-xl space-y-4">
        <h1 className="heading-lg">Your hold ran out</h1>
        <p className="text-text-secondary">Nothing was charged. The dates may still be free.</p>
        <ButtonLink href={home} linkAs={AppLink}>
          Check the dates again
        </ButtonLink>
      </div>
    );
  }
  if (trip.stage !== "held") redirect(`/trips/${id}` as Route);
  return (
    <>
      <div className="mb-6 flex items-center gap-2">
        <AppLink
          href={home}
          className="-ml-3 grid size-11 place-items-center rounded-md hover:bg-surface-sunken"
        >
          <Icon name="left" label="Back to the home" />
        </AppLink>
        <h1 className="heading-lg">Confirm and pay</h1>
      </div>
      <div className="grid items-start gap-x-20 gap-y-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-8">
          {trip.expires_at && (
            <HoldNotice expiresAt={trip.expires_at} startMinutes={minutesUntil(trip.expires_at)} />
          )}
          <CheckoutForm trip={trip} />
        </div>
        <div className="max-lg:order-first lg:sticky lg:top-6">
          <StaySummary trip={trip} />
        </div>
      </div>
    </>
  );
}

export default function CheckoutPage(props: CheckoutPageProps): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-8 md:px-6">
        <Suspense fallback={<p className="text-text-secondary">Getting your booking ready…</p>}>
          <Checkout {...props} />
        </Suspense>
      </main>
    </>
  );
}
