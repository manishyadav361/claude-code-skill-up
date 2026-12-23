import type { Trip } from "@tarry/api-client";
import { StatusLabel } from "@tarry/ui";
import Image from "next/image";
import type { ReactElement } from "react";
import { formatRange } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";
import { stageLabels } from "../stages.ts";

interface TripRowProps {
  trip: Trip;
}

export function TripRow({ trip }: TripRowProps): ReactElement {
  const { home, stage } = trip;
  const { text, tone } = stageLabels[stage];
  return (
    <article className="relative flex gap-4 py-4">
      <Image
        className="h-20 w-26 shrink-0 rounded-md object-cover"
        src={home.photo.url}
        alt=""
        width={104}
        height={80}
      />
      <div className="min-w-0 flex-1 sm:flex sm:items-start sm:justify-between sm:gap-6">
        <div className="min-w-0">
          <h3 className="heading-sm truncate">
            <AppLink
              className="after:absolute after:inset-0"
              href={stage === "held" ? `/book/${trip.id}` : `/trips/${trip.id}`}
            >
              {home.title}
            </AppLink>
          </h3>
          <p className="label font-normal text-text-secondary">
            {home.place}, {home.region}
          </p>
          <p className="label font-normal">
            {formatRange(trip.check_in, trip.check_out)} {trip.check_out.slice(0, 4)},{" "}
            {trip.total.text}
          </p>
        </div>
        <StatusLabel tone={tone}>{text}</StatusLabel>
      </div>
    </article>
  );
}
