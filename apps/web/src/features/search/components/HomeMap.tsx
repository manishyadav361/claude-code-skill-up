"use client";

import type { HomePin } from "@tarry/api-client";
import { MapPin } from "@tarry/ui";
import { LngLatBounds, type Map as MapLibre, Marker } from "maplibre-gl";
import { type ReactElement, useEffect, useEffectEvent, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createMap } from "@/lib/map";
import { choosePriced } from "../map-layout.ts";
import { ZoomButtons } from "./ZoomButtons.tsx";
import "maplibre-gl/dist/maplibre-gl.css";

interface HomeMapProps {
  pins: HomePin[];
  /** "west,south,east,north" when the search came from moving the map. */
  bounds?: string;
  selected?: string;
  onSelect: (id: string) => void;
  onMove: (bounds: string) => void;
}

interface PlacedPin {
  pin: HomePin;
  marker: Marker;
}

function boundsOf(pins: HomePin[]): LngLatBounds {
  const bounds = new LngLatBounds();
  for (const { point } of pins) bounds.extend([point.lng, point.lat]);
  return bounds;
}

/** All of India, for a search with no results to frame. */
const EVERYWHERE = new LngLatBounds([68, 7], [97, 35]);

export default function HomeMap({
  pins,
  bounds,
  selected,
  onSelect,
  onMove,
}: HomeMapProps): ReactElement {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibre>();
  const [placed, setPlaced] = useState<PlacedPin[]>([]);
  const [priced, setPriced] = useState(new Set<string>());
  const [hasFailed, setHasFailed] = useState(false);

  const getStartBounds = useEffectEvent((): LngLatBounds => {
    if (bounds) {
      const [west = 0, south = 0, east = 0, north = 0] = bounds.split(",").map(Number);
      return new LngLatBounds([west, south], [east, north]);
    }
    return pins.length > 0 ? boundsOf(pins) : EVERYWHERE;
  });
  const reportMove = useEffectEvent((view: LngLatBounds) => {
    onMove(
      [view.getWest(), view.getSouth(), view.getEast(), view.getNorth()]
        .map((degrees) => degrees.toFixed(4))
        .join(","),
    );
  });

  useEffect(() => {
    if (!container.current) return;
    let isGone = false;
    let created: MapLibre | undefined;
    createMap(container.current, {
      bounds: getStartBounds(),
      fitBoundsOptions: { padding: 48, maxZoom: 14 },
    })
      .then((next) => {
        if (isGone) return next.remove();
        created = next;
        // Only moves made by a person carry an original event.
        next.on("moveend", (event) => {
          if (event.originalEvent) reportMove(next.getBounds());
        });
        setMap(next);
      })
      .catch(() => setHasFailed(true));
    return () => {
      isGone = true;
      created?.remove();
    };
  }, []);

  useEffect(() => {
    if (!map) return;
    const next = pins.map((pin) => ({
      pin,
      marker: new Marker({ element: document.createElement("div") })
        .setLngLat([pin.point.lng, pin.point.lat])
        .addTo(map),
    }));
    setPlaced(next);
    if (!bounds && pins.length > 0) {
      map.fitBounds(boundsOf(pins), { padding: 48, maxZoom: 14, animate: false });
    }
    return () => {
      for (const { marker } of next) marker.remove();
    };
  }, [map, pins, bounds]);

  useEffect(() => {
    // Prices sit above dots, and the selected home above everything.
    for (const { pin, marker } of placed) {
      const level = pin.id === selected ? 2 : priced.has(pin.id) ? 1 : 0;
      marker.getElement().style.zIndex = String(level);
    }
  }, [placed, priced, selected]);

  useEffect(() => {
    if (!map) return;
    function arrange(): void {
      if (!map) return;
      const spots = pins.map(({ id, point }) => {
        const { x, y } = map.project([point.lng, point.lat]);
        return { id, x, y };
      });
      setPriced(choosePriced(spots, selected));
    }
    arrange();
    map.on("moveend", arrange);
    return () => {
      map.off("moveend", arrange);
    };
  }, [map, pins, selected]);

  if (hasFailed) {
    return <p className="p-6 text-text-secondary">The map didn't load. The list still works.</p>;
  }
  return (
    <>
      <section ref={container} className="size-full" aria-label="Map of homes" />
      {map && <ZoomButtons map={map} onZoom={() => reportMove(map.getBounds())} />}
      {placed.map(({ pin, marker }) =>
        createPortal(
          <MapPin
            x={0}
            y={0}
            label={`${pin.title}, ${pin.price.text}`}
            price={priced.has(pin.id) ? pin.price.text : undefined}
            selected={pin.id === selected}
            onSelect={() => onSelect(pin.id)}
          />,
          marker.getElement(),
          pin.id,
        ),
      )}
    </>
  );
}
