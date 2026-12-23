import type { ReactElement } from "react";
import { joinClasses } from "../lib.ts";

export interface MapPinProps {
  /** Position on the map, in percent. */
  x: number;
  y: number;
  /** Names the home for screen readers, such as "Lake house, ₹40,005". */
  label: string;
  /** Without a price the pin is a small dot. */
  price?: string;
  selected?: boolean;
  onSelect?: () => void;
}

export function MapPin({
  x,
  y,
  label,
  price,
  selected = false,
  onSelect,
}: MapPinProps): ReactElement {
  return (
    <button
      type="button"
      className={joinClasses("ty-pin", !price && "ty-pin--dot", selected && "ty-pin--on")}
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-pressed={selected}
      aria-label={label}
      onClick={onSelect}
    >
      {price && <span>{price}</span>}
    </button>
  );
}
