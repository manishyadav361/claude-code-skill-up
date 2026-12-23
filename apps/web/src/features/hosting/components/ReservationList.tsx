import type { Reservation } from "@tarry/api-client";
import { StatusLabel } from "@tarry/ui";
import type { ReactElement } from "react";
import { Initials } from "@/features/home";
import { formatRange, formatShort } from "@/lib/dates";
import { AppLink } from "@/shared/components/AppLink";
import { describeStage } from "../labels.ts";
import { HomeThumb } from "./HomeThumb.tsx";
import { RequestActions } from "./RequestActions.tsx";

interface ReservationListProps {
  items: Reservation[];
}

function Status({ item }: { item: Reservation }): ReactElement {
  const { text, tone } = describeStage(item);
  return <StatusLabel tone={tone}>{text}</StatusLabel>;
}

const COLUMNS = [
  { title: "Guest" },
  { title: "Home" },
  { title: "Status" },
  { title: "Check in" },
  { title: "Check out" },
  { title: "Nights", isNumber: true },
  { title: "Guests", isNumber: true },
  { title: "Payout", isNumber: true },
  { title: "Action" },
];

function ReservationTable({ items }: ReservationListProps): ReactElement {
  const cell = "border-border-subtle border-t px-3 py-2";
  return (
    <div className="hidden overflow-hidden rounded-lg border border-border-subtle xl:block">
      <table className="label w-full border-collapse font-normal *:*:divide-x *:*:divide-border-subtle">
        <thead className="bg-surface-sunken">
          <tr>
            {COLUMNS.map(({ title, isNumber }) => (
              <th
                key={title}
                scope="col"
                className={`caption px-3 py-2 font-medium text-text-secondary ${isNumber ? "text-right" : "text-left"}`}
              >
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <th scope="row" className={`${cell} max-w-52 text-left font-medium`}>
                <AppLink
                  className="flex items-center gap-2.5 hover:underline"
                  href={`/hosting/reservations/${item.id}`}
                >
                  <Initials name={item.guest_name} />
                  <span className="truncate">{item.guest_name}</span>
                </AppLink>
              </th>
              <td className={`${cell} max-w-60`}>
                <span className="flex items-center gap-2.5">
                  <HomeThumb
                    photo={item.home.photo}
                    width={36}
                    height={28}
                    className="h-7 w-9 rounded-sm"
                  />
                  <span className="truncate">{item.home.title}</span>
                </span>
              </td>
              <td className={cell}>
                <Status item={item} />
              </td>
              <td className={`${cell} whitespace-nowrap`}>{formatShort(item.check_in)}</td>
              <td className={`${cell} whitespace-nowrap`}>{formatShort(item.check_out)}</td>
              <td className={`${cell} text-right`}>{item.nights}</td>
              <td className={`${cell} text-right`}>{item.guests}</td>
              <td className={`${cell} text-right`}>{item.payout.text}</td>
              <td className={cell}>
                {item.stage === "requested" ? (
                  <RequestActions id={item.id} guestName={item.guest_name} />
                ) : (
                  <AppLink
                    className="inline-flex min-h-9 items-center font-medium text-action-primary hover:underline"
                    href={`/hosting/reservations/${item.id}`}
                  >
                    Details<span className="sr-only"> for {item.guest_name}</span>
                  </AppLink>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReservationCards({ items }: ReservationListProps): ReactElement {
  return (
    <ul className="divide-y divide-border-subtle border-border-subtle border-y xl:hidden">
      {items.map((item) => (
        <li key={item.id} className="space-y-3 py-4">
          <div className="relative flex gap-3">
            <HomeThumb
              photo={item.home.photo}
              width={88}
              height={72}
              className="h-18 w-22 rounded-md"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="heading-sm min-w-0 truncate">
                  <AppLink
                    className="after:absolute after:inset-0"
                    href={`/hosting/reservations/${item.id}`}
                  >
                    {item.guest_name}
                  </AppLink>
                </h2>
                <Status item={item} />
              </div>
              <p className="label truncate font-normal text-text-secondary">{item.home.title}</p>
              <p className="label font-normal">
                {formatRange(item.check_in, item.check_out)}, {item.payout.text}
              </p>
            </div>
          </div>
          {item.stage === "requested" && (
            <RequestActions id={item.id} guestName={item.guest_name} />
          )}
        </li>
      ))}
    </ul>
  );
}

/** A table where there is room for one, and cards where there isn't. */
export function ReservationList({ items }: ReservationListProps): ReactElement {
  if (items.length === 0) {
    return (
      <p className="rounded-lg border border-border-subtle p-8 text-center text-text-secondary">
        No bookings here. Try another month.
      </p>
    );
  }
  return (
    <>
      <ReservationTable items={items} />
      <ReservationCards items={items} />
    </>
  );
}
