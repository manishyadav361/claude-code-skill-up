"use client";

import type { DateSpan } from "@tarry/api-client";
import { Icon } from "@tarry/ui";
import { type KeyboardEvent, type ReactElement, useRef, useState } from "react";
import {
  addDays,
  addMonths,
  formatFull,
  formatMonth,
  type IsoDate,
  listWeeks,
  startOfMonth,
  today,
} from "@/lib/dates";
import { canPick, isInside, pickDay, type StayDates } from "../stay.ts";

interface DateRangePickerProps {
  dates: StayDates;
  onChange: (dates: StayDates) => void;
  taken?: DateSpan[];
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const ARROWS: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};
const NO_DATES: DateSpan[] = [];

export function DateRangePicker({
  dates,
  onChange,
  taken = NO_DATES,
}: DateRangePickerProps): ReactElement {
  const firstDay = today();
  const lastDay = addDays(firstDay, 365);
  const [month, setMonth] = useState(startOfMonth(dates.checkIn ?? firstDay));
  const [focusDay, setFocusDay] = useState(dates.checkIn ?? firstDay);
  const root = useRef<HTMLDivElement>(null);
  const shown = [month, addMonths(month, 1)];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const step = ARROWS[event.key];
    if (!step || !(event.target instanceof HTMLElement) || !event.target.dataset.day) return;
    event.preventDefault();
    const next = addDays(event.target.dataset.day, step);
    if (next < firstDay || next > lastDay) return;
    if (!shown.includes(startOfMonth(next))) setMonth(startOfMonth(next));
    setFocusDay(next);
    // The day may only just be appearing.
    requestAnimationFrame(() =>
      root.current?.querySelector<HTMLElement>(`[data-day="${next}"]`)?.focus(),
    );
  }

  function renderDay(day: IsoDate): ReactElement {
    const isEnd = day === dates.checkIn || day === dates.checkOut;
    const isOutside = day < firstDay || day > lastDay;
    const isOpen = !isOutside && canPick(dates, day, taken);
    const look = isEnd
      ? "bg-action-primary text-action-on-primary font-semibold rounded-md"
      : isInside(dates, day)
        ? "bg-action-soft text-action-on-soft"
        : isOpen
          ? "rounded-md hover:bg-surface-sunken"
          : "text-text-secondary line-through";
    // `aria-disabled` rather than `disabled`, so arrow keys can still pass over taken days.
    return (
      <button
        type="button"
        className={`h-11 w-full cursor-pointer aria-disabled:cursor-not-allowed ${look}`}
        data-day={day}
        tabIndex={day === focusDay ? 0 : -1}
        aria-label={`${formatFull(day)}${isOpen ? "" : ", not available"}`}
        aria-pressed={isEnd}
        aria-disabled={!isOpen}
        onClick={() => {
          setFocusDay(day);
          if (isOpen) onChange(pickDay(dates, day, taken));
        }}
      >
        {Number(day.slice(8))}
      </button>
    );
  }

  function changeMonth(step: number): void {
    const next = addMonths(month, step);
    setMonth(next);
    setFocusDay(month === startOfMonth(firstDay) || next > firstDay ? next : firstDay);
  }

  const arrowClass =
    "absolute top-0 grid size-11 cursor-pointer place-items-center rounded-md hover:bg-surface-sunken disabled:invisible";
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: moves focus between the day buttons inside
    <div ref={root} className="relative" onKeyDown={handleKeyDown}>
      <button
        type="button"
        className={`${arrowClass} left-0`}
        aria-label="Earlier month"
        disabled={month <= startOfMonth(firstDay)}
        onClick={() => changeMonth(-1)}
      >
        <Icon name="left" />
      </button>
      <button
        type="button"
        className={`${arrowClass} right-0`}
        aria-label="Later month"
        disabled={addMonths(month, 1) >= startOfMonth(lastDay)}
        onClick={() => changeMonth(1)}
      >
        <Icon name="right" />
      </button>
      <div className="grid gap-8 md:grid-cols-2">
        {shown.map((shownMonth, index) => (
          <table key={shownMonth} className={`w-full table-fixed ${index ? "max-md:hidden" : ""}`}>
            <caption className="heading-sm h-11 pt-2.5">{formatMonth(shownMonth)}</caption>
            <thead>
              <tr>
                {WEEKDAYS.map((name) => (
                  <th key={name} scope="col" className="caption h-8 text-text-secondary">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {listWeeks(shownMonth).map((week, weekNumber) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: weeks never reorder within a month
                <tr key={weekNumber}>
                  {week.map((day, column) => (
                    <td key={WEEKDAYS[column]} className="label p-0 py-px text-center">
                      {day && renderDay(day)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
    </div>
  );
}
