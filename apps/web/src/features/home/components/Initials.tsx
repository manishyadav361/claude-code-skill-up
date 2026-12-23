import type { ReactElement } from "react";

interface InitialsProps {
  name: string;
}

/** Stands in for a profile picture. The name is always written beside it. */
export function Initials({ name }: InitialsProps): ReactElement {
  const words = name.split(" ");
  const letters = [words[0], words.length > 1 ? words.at(-1) : ""].map((word) => word?.[0]);
  return (
    <span
      aria-hidden="true"
      className="label grid uppercase size-10 shrink-0 place-items-center rounded-full bg-action-soft text-action-on-soft"
    >
      {letters}
    </span>
  );
}
