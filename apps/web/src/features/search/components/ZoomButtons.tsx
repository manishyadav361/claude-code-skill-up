"use client";

import { Icon } from "@tarry/ui";
import type { Map as MapLibre } from "maplibre-gl";
import type { ReactElement } from "react";

interface ZoomButtonsProps {
  map: MapLibre;
  onZoom: () => void;
}

export function ZoomButtons({ map, onZoom }: ZoomButtonsProps): ReactElement {
  function handleZoom(step: number): void {
    map.once("moveend", onZoom);
    map.zoomTo(map.getZoom() + step, { duration: 200 });
  }
  const look = "grid size-11 cursor-pointer place-items-center hover:bg-surface-sunken";
  return (
    <div className="absolute top-3 right-3 z-10 divide-y divide-border-subtle overflow-hidden rounded-md bg-surface-raised shadow-(--shadow-raised)">
      <button type="button" className={look} aria-label="Zoom in" onClick={() => handleZoom(1)}>
        <Icon name="plus" />
      </button>
      <button type="button" className={look} aria-label="Zoom out" onClick={() => handleZoom(-1)}>
        <Icon name="minus" />
      </button>
    </div>
  );
}
