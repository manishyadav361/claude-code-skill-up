"use client";

import type { Spot } from "@tarry/api-client";
import { Icon } from "@tarry/ui";
import type { Map as MapLibre } from "maplibre-gl";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { createMap } from "@/lib/map";
import "maplibre-gl/dist/maplibre-gl.css";

interface SpotPickerProps {
  spot: Spot;
}

/** The pin stays in the middle and the map moves under it, which works by touch and by keyboard. */
export function SpotPicker({ spot }: SpotPickerProps): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const [start] = useState(spot);
  const [chosen, setChosen] = useState(spot);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: MapLibre | undefined;
    let isGone = false;
    createMap(container.current, { center: [start.lng, start.lat], zoom: 13 })
      .then((next) => {
        if (isGone) return next.remove();
        map = next;
        next.on("moveend", (event) => {
          // Only a person's own moves count, never the map settling in.
          if (!event.originalEvent) return;
          const { lat, lng } = next.getCenter();
          setChosen({ lat, lng });
        });
      })
      .catch(() => setHasFailed(true));
    return () => {
      isGone = true;
      map?.remove();
    };
  }, [start]);

  return (
    <div className="space-y-2">
      <p className="label">Where it is</p>
      <p className="caption text-text-secondary">
        Move the map until the pin is on your home. Guests see only the area until they book.
      </p>
      <input type="hidden" name="lat" value={chosen.lat} />
      <input type="hidden" name="lng" value={chosen.lng} />
      <div className="relative h-80 overflow-hidden rounded-lg bg-surface-sunken">
        <section ref={container} className="size-full" aria-label="Map to place your home" />
        {hasFailed ? (
          <p className="absolute inset-0 grid place-items-center text-text-secondary">
            The map didn't load. You can place your home later.
          </p>
        ) : (
          <span className="pointer-events-none absolute bottom-1/2 left-1/2 flex -translate-x-1/2 flex-col items-center">
            <span className="grid size-10 place-items-center rounded-full bg-action-primary text-action-on-primary shadow-(--shadow-raised)">
              <Icon name="home" />
            </span>
            <span className="h-3 w-0.5 bg-action-primary" />
          </span>
        )}
      </div>
    </div>
  );
}
