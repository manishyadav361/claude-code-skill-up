import type { ReactElement, ReactNode } from "react";
import { joinClasses, type LinkComponent } from "../lib.ts";
import { iconPaths } from "../themes/icons.ts";
import { Rating, type RatingProps } from "./Rating.tsx";

export interface StayCardProps {
  title: string;
  href: string;
  linkAs?: LinkComponent;
  place: string;
  /** An image element, so each app can use its own image loader. It needs alt text. */
  photo: ReactNode;
  /** Formatted by the API. With dates chosen, this is the full total. */
  price: string;
  priceNote: string;
  facts?: string[];
  rating?: RatingProps;
  perk?: string;
  /** Why the concierge suggested it. */
  reason?: string;
  layout?: "column" | "row";
  saved?: boolean;
  /** Without this, the card has no save button. */
  onSavedChange?: (saved: boolean) => void;
}

export function StayCard({
  title,
  href,
  linkAs: Link = "a",
  place,
  photo,
  price,
  priceNote,
  facts = [],
  rating,
  perk,
  reason,
  layout = "column",
  saved = false,
  onSavedChange,
}: StayCardProps): ReactElement {
  return (
    <article className={joinClasses("ty-stay", layout === "row" && "ty-stay--row")}>
      <div className="ty-stay__picture">
        {photo}
        {onSavedChange && (
          <button
            type="button"
            className="ty-stay__save"
            aria-pressed={saved}
            aria-label={`Save ${title}`}
            onClick={() => onSavedChange(!saved)}
          >
            <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden="true">
              <path
                d={iconPaths.bookmark}
                fill={saved ? "currentColor" : "none"}
                stroke="currentColor"
                strokeWidth={1.75}
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      <div className="ty-stay__body">
        <div className="ty-stay__top">
          <h3>
            <Link href={href}>{title}</Link>
          </h3>
          {rating && <Rating {...rating} />}
        </div>
        <p className="ty-stay__place">{place}</p>
        {facts.length > 0 && <p className="ty-stay__facts">{facts.join(", ")}</p>}
        {reason && <p className="ty-stay__reason">{reason}</p>}
        <div className="ty-stay__end">
          <p className="ty-stay__price">
            <b>{price}</b> {priceNote}
          </p>
          {perk && <p className="ty-stay__perk">{perk}</p>}
        </div>
      </div>
    </article>
  );
}
