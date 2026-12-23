import type { TripDetail } from "@tarry/api-client";
import { Icon, type IconName } from "@tarry/ui";
import type { ReactElement } from "react";
import { formatFull } from "@/lib/dates";

interface TripFactsProps {
  trip: TripDetail;
}

interface Fact {
  icon: IconName;
  label: string;
  value: string;
}

function listFacts(trip: TripDetail): Fact[] {
  const { arrival } = trip;
  const people = trip.guests === 1 ? "1 guest" : `${trip.guests} guests`;
  return [
    {
      icon: "calendar",
      label: "Check in",
      value: `${formatFull(trip.check_in)}, from ${trip.check_in_time}`,
    },
    {
      icon: "clock",
      label: "Check out",
      value: `${formatFull(trip.check_out)}, by ${trip.check_out_time}`,
    },
    { icon: "pin", label: "Address", value: arrival?.address ?? "" },
    { icon: "key", label: "Getting in", value: arrival?.entry_notes ?? "" },
    { icon: "wifi", label: "Wifi", value: arrival?.wifi_notes ?? "" },
    { icon: "guests", label: "Booking", value: `${people}, reference ${trip.reference}` },
    { icon: "chat", label: "Your message", value: trip.message },
  ];
}

export function TripFacts({ trip }: TripFactsProps): ReactElement {
  return (
    <dl className="divide-y divide-border-subtle border-border-subtle border-y">
      {listFacts(trip)
        .filter(({ value }) => value)
        .map(({ icon, label, value }) => (
          <div key={label} className="relative py-3 pl-9">
            <dt className="caption text-text-secondary">
              <span className="absolute top-5.5 left-0">
                <Icon name={icon} />
              </span>
              {label}
            </dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
    </dl>
  );
}
