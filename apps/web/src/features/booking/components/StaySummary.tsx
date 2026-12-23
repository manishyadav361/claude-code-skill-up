import type { TripDetail } from "@tarry/api-client";
import { PriceSummary, Rating } from "@tarry/ui";
import Image from "next/image";
import type { ReactElement } from "react";
import { formatDay, formatShort } from "@/lib/dates";

interface StaySummaryProps {
  trip: TripDetail;
}

export function StaySummary({ trip }: StaySummaryProps): ReactElement {
  const { home, cancellation } = trip;
  const facts = [
    { label: "Check in", value: `${formatShort(trip.check_in)}, from ${trip.check_in_time}` },
    { label: "Check out", value: `${formatShort(trip.check_out)}, by ${trip.check_out_time}` },
    { label: "Guests", value: trip.guests },
  ];
  return (
    <section
      aria-label="Your stay"
      className="divide-y divide-border-subtle rounded-lg border border-border-subtle p-5 *:py-4 *:first:pt-0 *:last:pb-0"
    >
      <div className="flex gap-3">
        <Image
          className="h-20 w-26 shrink-0 rounded-md object-cover"
          src={home.photo.url}
          alt=""
          width={104}
          height={80}
        />
        <div className="min-w-0">
          <h2 className="heading-sm break-words">{home.title}</h2>
          <Rating value={home.rating} count={home.review_count} />
        </div>
      </div>
      <dl className="label space-y-3">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-text-secondary">{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <PriceSummary
        lines={trip.lines.map(({ label, amount }) => ({ label, amount: amount.text }))}
        total={trip.total.text}
      />
      <div>
        {cancellation?.free_until && (
          <p className="label text-success-text">
            Free cancellation until {formatDay(cancellation.free_until)}
          </p>
        )}
        {cancellation?.half_until && (
          <p className="caption text-text-secondary">
            {cancellation.free_until ? "Then half" : "Half"} back until{" "}
            {formatDay(cancellation.half_until)}.
          </p>
        )}
        {!cancellation?.free_until && !cancellation?.half_until && (
          <p className="label">No refund if you cancel</p>
        )}
      </div>
    </section>
  );
}
