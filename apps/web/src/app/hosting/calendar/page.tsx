import { ButtonLink } from "@tarry/ui";
import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { CalendarGrid, type RawParams, StepLinks } from "@/features/hosting";
import { getCalendar } from "@/features/hosting/server";
import { addDays, formatRange, isIsoDate } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";

interface CalendarPageProps {
  searchParams: Promise<RawParams>;
}

export const metadata: Metadata = { title: "Calendar" };

const DAYS = 14;

async function Calendar({ searchParams }: CalendarPageProps): Promise<ReactElement> {
  await connection();
  const { start } = await searchParams;
  const calendar = await getCalendar(isIsoDate(start) ? start : undefined);
  if (calendar.homes.length === 0) {
    return (
      <div className="space-y-4">
        <p className="text-text-secondary">Your homes appear here once they are listed.</p>
        <ButtonLink href="/hosting/homes" linkAs={AppLink}>
          See your homes
        </ButtonLink>
      </div>
    );
  }
  const goTo = (days: number): string => `/hosting/calendar?start=${addDays(calendar.start, days)}`;
  const last = addDays(calendar.end, -1);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <ButtonLink variant="secondary" href="/hosting/calendar" linkAs={AppLink}>
          Today
        </ButtonLink>
        <StepLinks
          title={`${formatRange(calendar.start, last)} ${last.slice(0, 4)}`}
          previous={{ href: goTo(-DAYS), label: "Two weeks earlier" }}
          next={{ href: goTo(DAYS), label: "Two weeks later" }}
        />
      </div>
      <CalendarGrid key={calendar.start} calendar={calendar} />
    </div>
  );
}

export default function CalendarPage(props: CalendarPageProps): ReactElement {
  return (
    <>
      <h1 className="heading-lg mb-5">Calendar</h1>
      <Suspense fallback={<p className="text-text-secondary">Loading your calendar…</p>}>
        <Calendar {...props} />
      </Suspense>
    </>
  );
}
