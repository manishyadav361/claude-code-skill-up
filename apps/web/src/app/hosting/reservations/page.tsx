import { ButtonLink } from "@tarry/ui";
import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import {
  exportPath,
  MonthNumbers,
  parseReservationView,
  type RawParams,
  ReservationList,
  reservationsPath,
  SelectFilter,
  StepLinks,
  tabLabels,
} from "@/features/hosting";
import { getReservations } from "@/features/hosting/server";
import { addMonths, formatMonth } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";

interface ReservationsPageProps {
  searchParams: Promise<RawParams>;
}

export const metadata: Metadata = { title: "Reservations" };

const SORTS = [
  { value: "status", label: "Sort by status" },
  { value: "check_in", label: "Sort by check-in" },
  { value: "payout", label: "Sort by payout" },
] as const;

async function Reservations({ searchParams }: ReservationsPageProps): Promise<ReactElement> {
  await connection();
  const view = parseReservationView(await searchParams);
  const { month, numbers, tabs, homes, items } = await getReservations(view);
  if (homes.length === 0) {
    return (
      <div className="max-w-xl space-y-4">
        <p className="text-text-secondary">
          Bookings appear here once your first home is listed. Adding one takes about ten minutes.
        </p>
        <ButtonLink href="/hosting/homes" linkAs={AppLink}>
          Add your home
        </ButtonLink>
      </div>
    );
  }
  const current = { ...view, month };
  const [before, after] = [addMonths(month, -1), addMonths(month, 1)];
  return (
    <div className="space-y-5">
      <MonthNumbers month={month} numbers={numbers} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <nav aria-label="Status" className="flex max-w-full gap-5 overflow-x-auto">
          {tabs.map(({ tab, count }) => {
            const isCurrent = tab === (view.tab ?? "all");
            return (
              <AppLink
                key={tab}
                href={reservationsPath({ ...current, tab })}
                className={`label inline-flex min-h-11 shrink-0 items-center border-b-2 ${
                  isCurrent
                    ? "border-action-primary text-text-primary"
                    : "border-transparent text-text-secondary hover:text-text-primary"
                }`}
              >
                {tabLabels[tab]} {count}
                {isCurrent && <span className="sr-only">, showing now</span>}
              </AppLink>
            );
          })}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <StepLinks
            title={formatMonth(month)}
            previous={{
              href: reservationsPath({ ...current, month: before }),
              label: formatMonth(before),
            }}
            next={{
              href: reservationsPath({ ...current, month: after }),
              label: formatMonth(after),
            }}
          />
          <SelectFilter
            label="Home"
            value={view.home ?? ""}
            options={[{ id: undefined, title: "All homes" }, ...homes].map(({ id, title }) => ({
              value: id ?? "",
              label: title,
              href: reservationsPath({ ...current, home: id }),
            }))}
          />
          <SelectFilter
            label="Sort"
            value={view.sort ?? "status"}
            options={SORTS.map(({ value, label }) => ({
              value,
              label,
              href: reservationsPath({ ...current, sort: value }),
            }))}
          />
          <ButtonLink variant="secondary" icon="download" href={exportPath(current)}>
            Export
          </ButtonLink>
        </div>
      </div>
      <ReservationList items={items} />
    </div>
  );
}

export default function ReservationsPage(props: ReservationsPageProps): ReactElement {
  return (
    <>
      <h1 className="heading-lg mb-5">Reservations</h1>
      <Suspense fallback={<p className="text-text-secondary">Loading your bookings…</p>}>
        <Reservations {...props} />
      </Suspense>
    </>
  );
}
