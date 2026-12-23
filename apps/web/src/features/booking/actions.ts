"use server";

import { createBooking, payForBooking } from "@tarry/api-client";
import { zNewBooking, zPayRequest } from "@tarry/api-client/zod";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { homePath } from "@/features/search";
import { getUserApi } from "@/lib/api";
import { signInPath } from "@/lib/safe-path";

export interface FormState {
  problem?: string;
  /** Typed answers, kept when something goes wrong. */
  values?: Record<string, string>;
}

const TRY_AGAIN = "We couldn't reach the server. Nothing was charged. Try again.";

/** Holds the dates, then moves on to checkout. */
export async function reserve(_: FormState, form: FormData): Promise<FormState> {
  const wanted = zNewBooking.safeParse({
    home_id: form.get("home_id"),
    check_in: form.get("check_in"),
    check_out: form.get("check_out"),
    guests: Number(form.get("guests")),
  });
  if (!wanted.success) return { problem: "Choose your dates again." };
  const { home_id, ...stay } = wanted.data;
  const client = await getUserApi();
  if (!client) redirect(signInPath(homePath(home_id, stay)) as Route);
  const { data, error } = await createBooking({ client, body: wanted.data });
  if (!data) return { problem: error?.message ?? TRY_AGAIN };
  redirect(`/book/${data.id}` as Route);
}

export async function pay(id: string, _: FormState, form: FormData): Promise<FormState> {
  const values = Object.fromEntries(
    [...form].filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
  const details = zPayRequest.safeParse(values);
  if (!details.success) {
    const isPhone = details.error.issues.some(({ path }) => path[0] === "contact_phone");
    return {
      problem: isPhone
        ? "Check the phone number. It needs 8 to 20 digits, such as +91 98765 43210."
        : "Check your details and try again.",
      values,
    };
  }
  const client = await getUserApi();
  if (!client) redirect(signInPath(`/book/${id}`) as Route);
  const { data, error } = await payForBooking({
    client,
    path: { booking_id: id },
    body: details.data,
  });
  if (!data) return { problem: error?.message ?? TRY_AGAIN, values };
  redirect(`/trips/${data.id}?booked=1` as Route);
}
