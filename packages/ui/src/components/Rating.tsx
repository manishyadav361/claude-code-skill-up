import type { ReactElement } from "react";
import { starPath } from "../themes/icons.ts";

export interface RatingProps {
  value: number;
  count: number;
}

export function Rating({ value, count }: RatingProps): ReactElement {
  if (count === 0) return <span className="ty-rating">New</span>;
  const score = value.toFixed(2);
  return (
    <span
      className="ty-rating"
      role="img"
      aria-label={`${score} out of 5, ${count} ${count === 1 ? "review" : "reviews"}`}
    >
      <svg viewBox="0 0 24 24" width={14} height={14} fill="currentColor" aria-hidden="true">
        <path d={starPath} />
      </svg>
      <b>{score}</b>
      <span>({count})</span>
    </span>
  );
}
