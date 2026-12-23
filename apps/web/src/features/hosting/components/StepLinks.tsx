import { Icon } from "@tarry/ui";
import type { ReactElement } from "react";
import { AppLink } from "@/shared/components/AppLink";

interface StepLinksProps {
  title: string;
  previous: { href: string; label: string };
  next: { href: string; label: string };
}

/** Moves one step back or forward in time. */
export function StepLinks({ title, previous, next }: StepLinksProps): ReactElement {
  const look = "grid size-11 place-items-center rounded-md hover:bg-surface-sunken";
  return (
    <div className="flex items-center gap-1">
      <AppLink href={previous.href} className={look}>
        <Icon name="left" label={previous.label} />
      </AppLink>
      <span className="label min-w-28 text-center" aria-live="polite">
        {title}
      </span>
      <AppLink href={next.href} className={look}>
        <Icon name="right" label={next.label} />
      </AppLink>
    </div>
  );
}
