"use client";

import type { DateSpan } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import { type ReactElement, useState } from "react";
import { DateRangePicker, type StayDates } from "@/features/search";
import { countNights, formatDay } from "@/lib/dates";
import { useStayAddress } from "../use-stay-address.ts";

interface StayPickerProps {
  homeId: string;
  dates: StayDates;
  guests: number;
  taken: DateSpan[];
}

export function StayPicker({ homeId, dates, guests, taken }: StayPickerProps): ReactElement {
  const goTo = useStayAddress(homeId);
  const [draft, setDraft] = useState(dates);

  function handleChange(next: StayDates): void {
    setDraft(next);
    // Half a stay has no price yet.
    if (next.checkOut || !next.checkIn) goTo(next, guests);
  }

  const { checkIn, checkOut } = draft;
  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0;
  const heading = nights
    ? `${nights} ${nights === 1 ? "night" : "nights"}`
    : checkIn
      ? "Now choose when you leave"
      : "Choose your dates";
  return (
    <div className="space-y-4">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <div>
          <h2 className="heading-md">{heading}</h2>
          {checkIn && (
            <p className="text-text-secondary">
              {checkOut
                ? `${formatDay(checkIn)} to ${formatDay(checkOut)}`
                : `From ${formatDay(checkIn)}`}
            </p>
          )}
        </div>
        {checkIn && (
          <Button variant="quiet" onClick={() => handleChange({})}>
            Clear dates
          </Button>
        )}
      </div>
      <DateRangePicker dates={draft} taken={taken} onChange={handleChange} />
    </div>
  );
}
