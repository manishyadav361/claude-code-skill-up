import type { TripDetail } from "@tarry/api-client";
import { PriceSummary } from "@tarry/ui";
import type { ReactElement } from "react";

interface ReceiptProps {
  trip: Pick<TripDetail, "lines" | "total" | "payment">;
}

export function Receipt({ trip }: ReceiptProps): ReactElement {
  const { payment } = trip;
  return (
    <section aria-label="Receipt" className="space-y-4 rounded-lg border border-border-subtle p-5">
      <h2 className="heading-sm">Receipt</h2>
      <PriceSummary
        lines={trip.lines.map(({ label, amount }) => ({ label, amount: amount.text }))}
        total={trip.total.text}
      />
      {payment && (
        <p className="label text-text-secondary">
          Paid by {payment.method === "upi" ? "UPI" : "card"}
        </p>
      )}
      {payment?.refunded && (
        <p className="label text-success-text">{payment.refunded.text} refunded</p>
      )}
    </section>
  );
}
