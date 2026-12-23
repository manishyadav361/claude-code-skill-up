"use client";

import type { CalendarHome, HostCalendar, HostNight, HostStay } from "@tarry/api-client";
import { type ReactElement, useState } from "react";
import { countNights, formatFull, formatShort } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";
import { HomeThumb } from "./HomeThumb.tsx";
import { NightPanel } from "./NightPanel.tsx";

interface CalendarGridProps {
  calendar: HostCalendar;
}

const ROW =
  "grid grid-cols-[132px_repeat(14,minmax(56px,1fr))] md:grid-cols-[180px_repeat(14,minmax(56px,1fr))]";
const FIRST_COLUMN = "sticky left-0 z-20 border-border-subtle border-r bg-surface-raised p-3";

const STAY_LOOKS: Partial<Record<HostStay["stage"], string>> = {
  requested: "bg-caution-soft text-caution-text",
  upcoming: "bg-success-soft text-success-text",
};

const LEGEND = [
  { label: "Confirmed", look: "bg-success-soft border-success-text" },
  { label: "Staying now", look: "bg-action-soft border-action-primary" },
  { label: "Waiting for your answer", look: "bg-caution-soft border-caution-text" },
  { label: "Blocked", look: "bg-surface-sunken border-border-control" },
];

interface NightCellProps {
  home: CalendarHome;
  night: HostNight;
  isPast: boolean;
  isChosen: boolean;
  /** Placed by hand, because the grid would otherwise push nights past a booking. */
  column: number;
  onChoose: () => void;
}

function NightCell({
  home,
  night,
  isPast,
  isChosen,
  column,
  onChoose,
}: NightCellProps): ReactElement {
  const isBlocked = night.state === "blocked";
  const style = { gridColumn: column };
  const text = isBlocked ? "Blocked" : night.price.text;
  const look = `caption row-start-1 min-h-20 border-border-subtle border-r last:border-r-0 ${
    isBlocked ? "bg-surface-sunken" : ""
  }`;
  if (night.state === "taken") return <div className={look} style={style} />;
  if (isPast) {
    return (
      <div className={`${look} grid place-items-center text-text-secondary`} style={style}>
        {text}
      </div>
    );
  }
  return (
    <button
      type="button"
      style={style}
      aria-pressed={isChosen}
      aria-label={`${home.title}, ${formatFull(night.day)}, ${text}`}
      className={`${look} cursor-pointer px-0.5 text-text-secondary hover:bg-action-soft hover:text-action-on-soft ${
        night.has_own_price ? "font-semibold text-text-primary" : ""
      } ${isChosen ? "outline-2 outline-action-primary -outline-offset-2" : ""}`}
      onClick={onChoose}
    >
      {text}
    </button>
  );
}

function HomeRow({
  home,
  calendar,
  chosen,
  onChoose,
}: CalendarGridProps & {
  home: CalendarHome;
  chosen?: string;
  onChoose: (day: string) => void;
}): ReactElement {
  return (
    <section aria-label={home.title} className={`${ROW} border-border-subtle border-t`}>
      <div className={`${FIRST_COLUMN} row-start-1 flex items-center gap-2.5`}>
        <HomeThumb
          photo={home.photo}
          width={44}
          height={36}
          className="h-9 w-11 rounded-sm max-md:hidden"
        />
        <h2 className="label line-clamp-3 min-w-0">{home.title}</h2>
      </div>
      {home.nights.map((night, index) => (
        <NightCell
          key={night.day}
          home={home}
          night={night}
          isPast={night.day < calendar.today}
          isChosen={night.day === chosen}
          column={index + 2}
          onChoose={() => onChoose(night.day)}
        />
      ))}
      {home.stays.map((stay) => {
        // The first column holds the name, and grid lines count from one.
        const from = Math.max(0, countNights(calendar.start, stay.check_in)) + 2;
        const to = Math.min(home.nights.length, countNights(calendar.start, stay.check_out)) + 2;
        return (
          <div
            key={stay.id}
            className="z-10 row-start-1 min-w-0 self-center px-0.5"
            style={{ gridColumn: `${from} / ${to}` }}
          >
            <AppLink
              href={`/hosting/reservations/${stay.id}`}
              className={`label flex h-11 items-center rounded-md px-2.5 hover:underline ${
                STAY_LOOKS[stay.stage] ?? "bg-action-soft text-action-on-soft"
              }`}
            >
              <span className="truncate">{stay.guest_name}</span>
            </AppLink>
          </div>
        );
      })}
    </section>
  );
}

export function CalendarGrid({ calendar }: CalendarGridProps): ReactElement {
  const [chosen, setChosen] = useState<{ home: string; day: string }>();
  const home = calendar.homes.find(({ id }) => id === chosen?.home);
  const night = home?.nights.find(({ day }) => day === chosen?.day);
  const days = calendar.homes[0]?.nights ?? [];
  const isOpen = home && night;
  return (
    <div className={`grid items-start gap-6 ${isOpen ? "lg:grid-cols-[minmax(0,1fr)_260px]" : ""}`}>
      <div className="min-w-0 space-y-3">
        <section
          aria-label="Two weeks of nights"
          className="relative overflow-x-auto rounded-lg border border-border-subtle"
        >
          <div className="min-w-max lg:min-w-0">
            <div className={ROW}>
              <p className={`${FIRST_COLUMN} caption bg-surface-sunken text-text-secondary`}>
                {calendar.homes.length === 1 ? "1 home" : `${calendar.homes.length} homes`}
              </p>
              {days.map(({ day }) => {
                const [weekday, date] = formatShort(day).split(" ");
                return (
                  <p
                    key={day}
                    className="caption border-border-subtle border-r bg-surface-sunken py-2 text-center text-text-secondary last:border-r-0"
                  >
                    {weekday}
                    <span
                      className={`label mx-auto block w-fit rounded-sm px-2 ${
                        day === calendar.today
                          ? "bg-action-primary text-action-on-primary"
                          : "text-text-primary"
                      }`}
                    >
                      {date}
                    </span>
                  </p>
                );
              })}
            </div>
            {calendar.homes.map((row) => (
              <HomeRow
                key={row.id}
                home={row}
                calendar={calendar}
                chosen={row.id === chosen?.home ? chosen.day : undefined}
                onChoose={(day) => setChosen({ home: row.id, day })}
              />
            ))}
          </div>
        </section>
        <ul className="caption flex flex-wrap gap-x-5 gap-y-1 text-text-secondary">
          {LEGEND.map(({ label, look }) => (
            <li key={label} className="flex items-center gap-1.5">
              <span className={`size-4 rounded-sm border ${look}`} />
              {label}
            </li>
          ))}
        </ul>
      </div>
      {isOpen && (
        <NightPanel
          key={`${home.id}-${night.day}`}
          home={home}
          night={night}
          onClose={() => setChosen(undefined)}
        />
      )}
    </div>
  );
}
