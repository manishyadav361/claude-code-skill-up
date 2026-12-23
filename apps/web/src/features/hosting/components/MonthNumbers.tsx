import type { HostNumbers } from "@tarry/api-client";
import type { ReactElement } from "react";
import { formatMonth } from "@/lib/dates";

interface MonthNumbersProps {
  month: string;
  numbers: HostNumbers;
}

function plural(count: number, one: string): string {
  return `${count} ${count === 1 ? one : `${one}s`}`;
}

export function MonthNumbers({ month, numbers }: MonthNumbersProps): ReactElement {
  const name = formatMonth(month).split(" ")[0];
  const { arriving, requests } = numbers;
  const boxes = [
    {
      label: `Payouts, ${name}`,
      value: numbers.payout.text,
      note: `From ${plural(numbers.payout_bookings, "booking")}`,
    },
    {
      label: `Nights booked, ${name}`,
      value: `${numbers.nights_booked} of ${numbers.nights_open}`,
      note: `${numbers.percent_booked}% across ${plural(numbers.homes, "home")}`,
    },
    {
      label: "Requests waiting",
      value: requests,
      note:
        requests > 0
          ? `${numbers.requests_payout.text} if you accept ${requests === 1 ? "it" : "them all"}`
          : "Nothing to answer",
    },
    {
      label: "Arriving today",
      value: arriving.length,
      note: arriving.length > 0 ? arriving.join(", ") : "Nobody today",
    },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border-subtle bg-border-subtle lg:grid-cols-4">
      {boxes.map(({ label, value, note }) => (
        <div key={label} className="flex min-w-0 flex-col bg-surface-raised px-4 py-4 lg:px-5">
          <dt className="caption text-text-secondary">{label}</dt>
          <dd className="heading-md">{value}</dd>
          <dd className="caption break-words text-text-secondary">{note}</dd>
        </div>
      ))}
    </dl>
  );
}
