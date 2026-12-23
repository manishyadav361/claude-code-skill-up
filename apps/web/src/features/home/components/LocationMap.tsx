"use client";

import type { Point } from "@tarry/api-client";
import type { Map as MapLibre } from "maplibre-gl";
import { type ReactElement, useEffect, useRef, useState } from "react";
import { createMap } from "@/lib/map";
import "maplibre-gl/dist/maplibre-gl.css";

interface LocationMapProps {
  /** Marks the very spot. Only for guests with a booking. */
  isExact?: boolean;
  point: Point;
  place: string;
}

/** Shows an area by default, because the API only shares a nearby point before booking. */
export function LocationMap({ point, place, isExact = false }: LocationMapProps): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const { lat, lng } = point;

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let map: MapLibre | undefined;
    let isGone = false;
    // Most people never scroll this far, so the map library waits until they do.
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watcher.disconnect();
        createMap(element, { center: [lng, lat], zoom: isExact ? 15 : 13, scrollZoom: false })
          .then((next) => {
            if (isGone) next.remove();
            else map = next;
          })
          .catch(() => setHasFailed(true));
      },
      { rootMargin: "300px" },
    );
    watcher.observe(element);
    return () => {
      isGone = true;
      watcher.disconnect();
      map?.remove();
    };
  }, [lat, lng, isExact]);

  return (
    <div className="relative h-80 overflow-hidden rounded-lg bg-surface-sunken">
      <section
        ref={container}
        className="size-full"
        aria-label={isExact ? `Map of the home in ${place}` : `Map of the area in ${place}`}
      />
      {hasFailed ? (
        <p className="absolute inset-0 grid place-items-center text-text-secondary">
          The map didn't load.
        </p>
      ) : (
        <span
          className={`pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-full ${
            isExact
              ? "size-5 border-2 border-action-on-primary bg-action-primary"
              : "size-32 border-2 border-action-primary bg-action-primary/20"
          }`}
        />
      )}
    </div>
  );
}
