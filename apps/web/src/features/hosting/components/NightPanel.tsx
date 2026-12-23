"use client";

import type { CalendarHome, HostNight, NightChanges } from "@tarry/api-client";
import { Button, Field, Icon } from "@tarry/ui";
import { type ReactElement, useState, useTransition } from "react";
import { formatFull } from "@/lib/dates";
import { type HostState, saveNights } from "../actions.ts";

interface NightPanelProps {
  home: Pick<CalendarHome, "id" | "title">;
  night: HostNight;
  onClose: () => void;
}

/** Changes the price of a night, or closes it. A later last night changes several at once. */
export function NightPanel({ home, night, onClose }: NightPanelProps): ReactElement {
  const [price, setPrice] = useState(String(night.rupees));
  const [lastNight, setLastNight] = useState(night.day);
  const [{ problem, isSaved }, setState] = useState<HostState>({});
  const [isPending, startTransition] = useTransition();
  const isBlocked = night.state === "blocked";
  const isMany = lastNight > night.day;
  const which = isMany ? "these nights" : "this night";

  function save(changes: Pick<NightChanges, "price" | "is_blocked">): void {
    setState({});
    startTransition(async () => {
      const nights = { first_night: night.day, last_night: lastNight, ...changes };
      const result = await saveNights(home.id, nights);
      startTransition(() => setState(result));
    });
  }

  return (
    <aside
      aria-label="Chosen night"
      className="space-y-4 rounded-lg border border-border-subtle bg-surface-raised p-5 max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:max-h-[80dvh] max-lg:overflow-y-auto max-lg:rounded-b-none max-lg:shadow-(--shadow-raised)"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="heading-sm">{formatFull(night.day)}</h2>
          <p className="label font-normal text-text-secondary">{home.title}</p>
        </div>
        <button
          type="button"
          className="-mt-2.5 -mr-3 grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-sunken"
          onClick={onClose}
        >
          <Icon name="close" label="Close" />
        </button>
      </div>
      <Field
        label="Last night to change"
        type="date"
        min={night.day}
        value={lastNight}
        onChange={(event) => setLastNight(event.target.value || night.day)}
      />
      <form
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          save({ price: Number(price) });
        }}
      >
        <Field
          label={`Price for ${which} (₹)`}
          type="number"
          inputMode="numeric"
          min={100}
          max={100000}
          required
          value={price}
          onChange={(event) => setPrice(event.target.value)}
          hint={
            night.similar
              ? `Similar homes: ${night.similar.low.text} to ${night.similar.high.text}`
              : undefined
          }
        />
        <Button wide type="submit" disabled={isPending}>
          Save price
        </Button>
      </form>
      {(night.has_own_price || isMany) && (
        <Button wide variant="quiet" disabled={isPending} onClick={() => save({ price: null })}>
          Use the usual price
        </Button>
      )}
      <Button
        wide
        variant="secondary"
        disabled={isPending}
        onClick={() => save({ is_blocked: !isBlocked })}
      >
        {isBlocked ? `Open ${which}` : `Block ${which}`}
      </Button>
      <p role="status" className={`label ${problem ? "text-danger-text" : "text-success-text"}`}>
        {problem ?? (isSaved ? "Saved" : "")}
      </p>
    </aside>
  );
}
