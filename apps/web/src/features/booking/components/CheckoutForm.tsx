"use client";

import type { TripDetail } from "@tarry/api-client";
import { Button, Field } from "@tarry/ui";
import { type ReactElement, useActionState } from "react";
import { pay } from "../actions.ts";

interface CheckoutFormProps {
  trip: Pick<TripDetail, "id" | "total" | "books_instantly"> & {
    home: Pick<TripDetail["home"], "host_name">;
  };
}

interface ChoiceProps {
  name: string;
  value: string;
  title: string;
  note: string;
  isDefault: boolean;
}

function Choice({ name, value, title, note, isDefault }: ChoiceProps): ReactElement {
  return (
    <label className="flex cursor-pointer items-start gap-3 p-4">
      <input
        type="radio"
        className="mt-0.5 size-5 accent-(--action-primary)"
        name={name}
        value={value}
        defaultChecked={isDefault}
      />
      <span>
        <span className="label block">{title}</span>
        <span className="caption text-text-secondary">{note}</span>
      </span>
    </label>
  );
}

const GROUP = "divide-y divide-border-subtle rounded-lg border border-border-subtle";

export function CheckoutForm({ trip }: CheckoutFormProps): ReactElement {
  const [{ problem, values = {} }, submit, isPending] = useActionState(pay.bind(null, trip.id), {});
  const host = trip.home.host_name.split(" ")[0];
  const isDeclined = values.test_outcome === "failed";
  return (
    // The key shows the kept answers again after a problem.
    <form action={submit} key={JSON.stringify(values)} className="space-y-9">
      <section className="space-y-4">
        <h2 className="heading-md">Your details</h2>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <Field
            label="Full name"
            name="contact_name"
            autoComplete="name"
            maxLength={100}
            defaultValue={values.contact_name}
            required
          />
          <Field
            label="Phone"
            name="contact_phone"
            type="tel"
            autoComplete="tel"
            hint="So your host can reach you on the day"
            defaultValue={values.contact_phone}
            required
          />
        </div>
      </section>
      <section className="space-y-4">
        <h2 className="heading-md">Message to {host}</h2>
        <Field
          multiline
          rows={3}
          label="When will you arrive? (optional)"
          name="message"
          maxLength={500}
          defaultValue={values.message}
        />
      </section>
      <section className="space-y-4">
        <h2 className="heading-md">Pay with</h2>
        <fieldset className={GROUP}>
          <legend className="sr-only">Payment method</legend>
          <Choice
            name="method"
            value="upi"
            title="UPI"
            note="Google Pay, PhonePe or any UPI app"
            isDefault={values.method !== "card"}
          />
          <Choice
            name="method"
            value="card"
            title="Credit or debit card"
            note="Visa, Mastercard, RuPay"
            isDefault={values.method === "card"}
          />
        </fieldset>
        <p className="caption text-text-secondary">
          This is a test version. No real money moves, so choose how the payment should go.
        </p>
        <fieldset className={GROUP}>
          <legend className="sr-only">Test result</legend>
          <Choice
            name="test_outcome"
            value="succeeded"
            title="Payment goes through"
            note="Completes the booking"
            isDefault={!isDeclined}
          />
          <Choice
            name="test_outcome"
            value="failed"
            title="Payment is declined"
            note="Shows what happens when a bank says no"
            isDefault={isDeclined}
          />
        </fieldset>
      </section>
      <div className="space-y-3">
        {problem && (
          <p className="label text-danger-text" role="alert">
            {problem}
          </p>
        )}
        <Button type="submit" disabled={isPending}>
          {isPending ? "Paying…" : `Pay ${trip.total.text}`}
        </Button>
        {!trip.books_instantly && (
          <p className="caption text-text-secondary">
            {host} has 24 hours to accept. If they don't, you get everything back.
          </p>
        )}
      </div>
    </form>
  );
}
