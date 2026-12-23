import type { TripDetail } from "@tarry/api-client";
import { ButtonLink, Notice, StatusLabel } from "@tarry/ui";
import type { Metadata, Route } from "next";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { LocationMap } from "@/features/home";
import { homePath } from "@/features/search";
import { CancelTrip, Receipt, stageLabels, TripFacts } from "@/features/trips";
import { getTrip } from "@/features/trips/server";
import { countNights, formatDay, today } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";
import { SiteHeader } from "@/shared/components/SiteHeader";

interface TripPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ booked?: string }>;
}

export const metadata: Metadata = { title: "Your trip" };

function describeRefunds({ cancellation }: TripDetail): string {
  if (cancellation?.free_until) {
    return `Free to cancel until ${formatDay(cancellation.free_until)}.`;
  }
  if (cancellation?.half_until) {
    return `Half back if you cancel by ${formatDay(cancellation.half_until)}.`;
  }
  return "There's no refund if you cancel now.";
}

async function TripDetails({ params, searchParams }: TripPageProps): Promise<ReactElement> {
  await connection();
  const [{ id }, { booked }] = await Promise.all([params, searchParams]);
  const trip = await getTrip(id, `/trips/${id}`);
  if (!trip) notFound();
  if (trip.stage === "held") redirect(`/book/${id}` as Route);
  const { home, stage, arrival, cancellation } = trip;
  const host = home.host_name.split(" ")[0];
  const night = countNights(trip.check_in, today()) + 1;
  return (
    <div className="space-y-6">
      {booked && stage === "upcoming" && (
        <Notice tone="success" title="You're booked">
          The address and arrival details are below.
        </Notice>
      )}
      {stage === "requested" && (
        <Notice tone="caution" icon="clock" title={`Waiting for ${host} to accept`}>
          They have 24 hours. If they don't answer, you get everything back.
        </Notice>
      )}
      <div className="flex gap-4">
        <Image
          className="h-24 w-30 shrink-0 rounded-md object-cover"
          src={home.photo.url}
          alt={home.photo.alt}
          width={120}
          height={96}
        />
        <div className="min-w-0 space-y-1.5">
          <p className="flex flex-wrap items-center gap-2">
            <StatusLabel tone={stageLabels[stage].tone}>{stageLabels[stage].text}</StatusLabel>
            {stage === "staying" && (
              <span className="label text-text-secondary">
                Night {night} of {trip.nights}
              </span>
            )}
          </p>
          <h1 className="heading-md break-words">
            <AppLink className="hover:underline" href={homePath(home.id, {})}>
              {home.title}
            </AppLink>
          </h1>
          <p className="text-text-secondary">
            {home.place}, {home.region}. Hosted by {home.host_name}.
          </p>
        </div>
      </div>
      <div className="grid items-start gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <TripFacts trip={trip} />
          {arrival && (
            <div className="space-y-3">
              <LocationMap isExact point={arrival.point} place={home.place} />
              <ButtonLink
                variant="secondary"
                icon="route"
                href={`https://www.openstreetmap.org/directions?to=${arrival.point.lat}%2C${arrival.point.lng}`}
              >
                Directions
              </ButtonLink>
            </div>
          )}
        </div>
        <div className="space-y-4">
          <Receipt trip={trip} />
          {cancellation && (
            <div className="space-y-3">
              <p className="caption text-text-secondary">
                {stage === "requested"
                  ? "You'll get everything back if you cancel before they answer."
                  : describeRefunds(trip)}
              </p>
              <CancelTrip id={trip.id} stage={stage} cancellation={cancellation} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TripPage(props: TripPageProps): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-4 py-8 md:px-6">
        <Suspense fallback={<p className="text-text-secondary">Opening your trip…</p>}>
          <TripDetails {...props} />
        </Suspense>
      </main>
    </>
  );
}
