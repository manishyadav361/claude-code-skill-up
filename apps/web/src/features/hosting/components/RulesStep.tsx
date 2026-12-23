"use client";

import type { HostHome } from "@tarry/api-client";
import { Field } from "@tarry/ui";
import type { ReactElement } from "react";
import { SelectField } from "./SelectField.tsx";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

const ANSWERS = [
  { value: "yes", title: "Book at once", note: "Guests who pay are confirmed straight away" },
  { value: "no", title: "Ask me first", note: "You have 24 hours to accept each request" },
];
const FREE_DAYS = [1, 5, 7, 14, 30];

export function RulesStep({ home }: StepProps): ReactElement {
  const current = home.free_cancellation_days;
  const days = [...new Set(current ? [...FREE_DAYS, current] : FREE_DAYS)].sort((a, b) => a - b);
  return (
    <StepForm
      home={home}
      step="rules"
      read={(form) => ({
        books_instantly: form.get("books_instantly") === "yes",
        free_cancellation_days: Number(form.get("free_cancellation_days")) || null,
        entry_notes: String(form.get("entry_notes")),
        wifi_notes: String(form.get("wifi_notes")),
      })}
    >
      <fieldset>
        <legend className="label mb-2">How guests book</legend>
        <div className="divide-y divide-border-subtle rounded-lg border border-border-subtle">
          {ANSWERS.map(({ value, title, note }) => (
            <label key={value} className="flex cursor-pointer items-start gap-3 p-4">
              <input
                type="radio"
                name="books_instantly"
                value={value}
                defaultChecked={home.books_instantly === (value === "yes")}
                className="mt-0.5 size-5 accent-(--action-primary)"
              />
              <span>
                <span className="label block">{title}</span>
                <span className="caption text-text-secondary">{note}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <SelectField
        label="Free cancellation"
        name="free_cancellation_days"
        defaultValue={String(current ?? "")}
        options={[
          ...days.map((day) => ({
            value: String(day),
            label: `Until ${day} ${day === 1 ? "day" : "days"} before check-in`,
          })),
          { value: "", label: "No refunds" },
        ]}
        hint="Applies to new bookings"
      />
      <Field
        multiline
        rows={3}
        label="Getting in (optional)"
        name="entry_notes"
        maxLength={500}
        defaultValue={home.entry_notes}
        hint="Door code or where the key is. Shown only after booking."
      />
      <Field
        label="Wifi name and password (optional)"
        name="wifi_notes"
        maxLength={200}
        autoComplete="off"
        defaultValue={home.wifi_notes}
        hint="Shown only after booking"
      />
    </StepForm>
  );
}
