import type { HomeDetail } from "@tarry/api-client";
import { ButtonLink, Notice, PriceSummary } from "@tarry/ui";
import type { ReactElement } from "react";
import { ReserveForm } from "@/features/booking";
import type { StayDates } from "@/features/search";
import { formatDay, formatShort } from "@/lib/dates";
import type { QuoteResult } from "../api.ts";
import { GuestPicker } from "./GuestPicker.tsx";

interface BookingPanelProps {
  home: HomeDetail;
  dates: StayDates;
  guests: number;
  result?: QuoteResult;
}

export function BookingPanel({ home, dates, guests, result }: BookingPanelProps): ReactElement {
  const quote = result?.kind === "quote" ? result.quote : undefined;
  const nights = quote?.nights === 1 ? "for 1 night" : `for ${quote?.nights} nights`;
  return (
    <section
      aria-label="Price and dates"
      className="space-y-4 rounded-lg border border-border-subtle bg-surface-raised p-5 shadow-(--shadow-raised)"
    >
      <p>
        <span className="figure">{quote?.total.text ?? home.price.amount.text}</span>{" "}
        <span className="text-text-secondary">{quote ? nights : home.price.note}</span>
      </p>
      <a
        href="#dates"
        className="grid grid-cols-2 divide-x divide-border-control rounded-md border border-border-control hover:bg-surface-sunken"
      >
        {[
          { label: "Check in", date: dates.checkIn },
          { label: "Check out", date: dates.checkOut },
        ].map(({ label, date }) => (
          <span key={label} className="px-3 py-2">
            <span className="caption block text-text-secondary">{label}</span>
            <span className="label">{date ? formatShort(date) : "Add date"}</span>
          </span>
        ))}
      </a>
      <GuestPicker homeId={home.id} dates={dates} guests={guests} max={home.guests} />
      {result?.kind === "problem" && (
        <Notice tone="caution" icon="calendar" title="This stay isn't available">
          {result.message}
        </Notice>
      )}
      {quote && (
        <PriceSummary
          lines={quote.lines.map(({ label, amount }) => ({ label, amount: amount.text }))}
          total={quote.total.text}
        />
      )}
      {quote?.free_cancellation_until && (
        <p className="label text-success-text">
          Free cancellation until {formatDay(quote.free_cancellation_until)}
          {quote.half_refund_until && (
            <span className="caption block font-normal text-text-secondary">
              Then half back until {formatDay(quote.half_refund_until)}.
            </span>
          )}
        </p>
      )}
      {quote ? (
        <ReserveForm
          homeId={home.id}
          checkIn={dates.checkIn ?? ""}
          checkOut={dates.checkOut ?? ""}
          guests={guests}
          booksInstantly={home.books_instantly}
        />
      ) : (
        <ButtonLink wide href="#dates">
          {result ? "Change dates" : "Choose dates"}
        </ButtonLink>
      )}
    </section>
  );
}
