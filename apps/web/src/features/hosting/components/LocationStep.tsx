"use client";

import type { HostHome } from "@tarry/api-client";
import { Field } from "@tarry/ui";
import type { ReactElement } from "react";
import { SpotPicker } from "./SpotPicker.tsx";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

export function LocationStep({ home }: StepProps): ReactElement {
  return (
    <StepForm
      home={home}
      step="location"
      read={(form) => ({
        address: String(form.get("address")),
        spot: { lat: Number(form.get("lat")), lng: Number(form.get("lng")) },
      })}
    >
      <Field
        label="Address"
        name="address"
        autoComplete="street-address"
        defaultValue={home.address}
        minLength={5}
        maxLength={200}
        hint="Shared only with guests who have booked"
        required
      />
      <SpotPicker spot={home.spot} />
    </StepForm>
  );
}
