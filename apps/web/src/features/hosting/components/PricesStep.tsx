"use client";

import type { HostHome } from "@tarry/api-client";
import { Field } from "@tarry/ui";
import type { ReactElement } from "react";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

export function PricesStep({ home }: StepProps): ReactElement {
  const night = { type: "number", inputMode: "numeric", min: 100, max: 100000 } as const;
  return (
    <StepForm
      home={home}
      step="prices"
      read={(form) => ({
        weekday_price: Number(form.get("weekday_price")),
        weekend_price: Number(form.get("weekend_price")),
        cleaning_fee: Number(form.get("cleaning_fee")),
      })}
    >
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Field
          {...night}
          label="Most nights (₹)"
          name="weekday_price"
          defaultValue={home.weekday_price ?? ""}
          hint="Sunday to Thursday"
          required
        />
        <Field
          {...night}
          label="Weekend nights (₹)"
          name="weekend_price"
          defaultValue={home.weekend_price ?? ""}
          hint="Friday and Saturday"
          required
        />
        <Field
          {...night}
          min={0}
          max={50000}
          label="Cleaning (₹)"
          name="cleaning_fee"
          defaultValue={home.cleaning_fee}
          hint="Added once to each stay"
          required
        />
      </div>
      <p className="caption text-text-secondary">
        Change single nights in your calendar. Bookings already made keep their price.
      </p>
    </StepForm>
  );
}
