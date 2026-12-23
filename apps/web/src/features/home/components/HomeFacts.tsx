import type { HomeDetail } from "@tarry/api-client";
import { Icon } from "@tarry/ui";
import type { ReactElement } from "react";
import { amenityLabels, kindLabels } from "@/features/search";
import { Initials } from "./Initials.tsx";

interface HomeFactsProps {
  home: HomeDetail;
}

function count(amount: number, word: string): string {
  return `${amount} ${word}${amount === 1 ? "" : "s"}`;
}

export function HomeFacts({ home }: HomeFactsProps): ReactElement {
  const intro = home.kind === "room" ? "Private room" : `Entire ${kindLabels[home.kind]}`;
  const size = [
    count(home.guests, "guest"),
    count(home.bedrooms, "bedroom"),
    count(home.beds, "bed"),
    count(home.bathrooms, "bathroom"),
  ];
  return (
    <>
      <section className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="heading-md break-words">
            {intro.charAt(0) + intro.slice(1).toLowerCase()} hosted by {home.host.name}
          </h2>
          <p className="text-text-secondary">{size.join(", ")}</p>
        </div>
        <Initials name={home.host.name} />
      </section>
      <section className="space-y-3 *:max-w-prose">
        <h2 className="sr-only">About this home</h2>
        <p>{home.description}</p>
        {home.host.about && <p className="text-text-secondary">{home.host.about}</p>}
      </section>
      {home.amenities.length > 0 && (
        <section className="space-y-3">
          <h2 className="heading-md">What's here</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {home.amenities.map((name) => (
              <li key={name} className="flex items-center gap-3">
                <Icon name={amenityLabels[name].icon} />
                {name === "wifi" && home.wifi_mbps
                  ? `Wifi, ${home.wifi_mbps} Mbps`
                  : amenityLabels[name].label}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
