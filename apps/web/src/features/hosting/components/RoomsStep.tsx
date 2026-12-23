"use client";

import type { HomeKind, HostHome } from "@tarry/api-client";
import { Field } from "@tarry/ui";
import type { ReactElement } from "react";
import { kindLabels } from "@/features/search";
import { SelectField } from "./SelectField.tsx";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

const COUNTS = [
  { name: "guests", label: "Guests it sleeps", min: 1, max: 16 },
  { name: "bedrooms", label: "Bedrooms", min: 0, max: 20 },
  { name: "beds", label: "Beds", min: 1, max: 40 },
  { name: "bathrooms", label: "Bathrooms", min: 0, max: 20 },
] as const;

export function RoomsStep({ home }: StepProps): ReactElement {
  return (
    <StepForm
      home={home}
      step="rooms"
      read={(form) => ({
        kind: form.get("kind") as HomeKind,
        ...Object.fromEntries(COUNTS.map(({ name }) => [name, Number(form.get(name))])),
      })}
    >
      <SelectField
        label="Kind of home"
        name="kind"
        defaultValue={home.kind}
        options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
      />
      <div className="grid grid-cols-2 gap-4">
        {COUNTS.map(({ name, label, min, max }) => (
          <Field
            key={name}
            type="number"
            inputMode="numeric"
            label={label}
            name={name}
            min={min}
            max={max}
            defaultValue={home[name]}
            required
          />
        ))}
      </div>
    </StepForm>
  );
}
