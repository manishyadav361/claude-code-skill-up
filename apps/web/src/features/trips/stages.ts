import type { Stage, Trip } from "@tarry/api-client";
import type { StatusLabelProps } from "@tarry/ui";

export const stageLabels: Record<Stage, { text: string; tone: StatusLabelProps["tone"] }> = {
  held: { text: "Finish paying", tone: "caution" },
  requested: { text: "Waiting for host", tone: "caution" },
  upcoming: { text: "Booked", tone: "success" },
  staying: { text: "Staying now", tone: "info" },
  completed: { text: "Completed", tone: "neutral" },
  declined: { text: "Declined", tone: "neutral" },
  expired: { text: "Not answered", tone: "neutral" },
  cancelled_by_guest: { text: "Cancelled", tone: "neutral" },
  cancelled_by_host: { text: "Cancelled by host", tone: "danger" },
};

const LIVE: ReadonlySet<Stage> = new Set(["held", "requested", "upcoming"]);

export interface TripGroup {
  title: string;
  trips: Trip[];
}

/** Now, then next, then before. Past trips run newest first. */
export function groupTrips(trips: Trip[]): TripGroup[] {
  const groups = [
    { title: "Staying now", trips: trips.filter(({ stage }) => stage === "staying") },
    { title: "Coming up", trips: trips.filter(({ stage }) => LIVE.has(stage)) },
    {
      title: "Past and cancelled",
      trips: trips.filter(({ stage }) => stage !== "staying" && !LIVE.has(stage)).reverse(),
    },
  ];
  return groups.filter((group) => group.trips.length > 0);
}
