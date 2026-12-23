import type { Trip } from "@tarry/api-client";

interface TripsTotalProps {
  trips: Trip[];
}

/** What all of someone's trips cost together. */
export function TripsTotal({ trips }: TripsTotalProps): React.ReactElement {
  const total = trips.reduce((sum, trip) => sum + trip.total.minor, 0);
  return <p className="label">₹{total / 100} in all</p>;
}
