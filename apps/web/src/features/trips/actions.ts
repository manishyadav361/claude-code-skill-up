"use server";

import { cancelBooking } from "@tarry/api-client";
import type { Route } from "next";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getUserApi } from "@/lib/api";
import { signInPath } from "@/lib/safe-path";

export interface CancelState {
  problem?: string;
}

/** The API stops if the refund is no longer the one the person agreed to. */
export async function cancelTrip(
  id: string,
  expectedRefund: number,
  _: CancelState,
): Promise<CancelState> {
  const client = await getUserApi();
  if (!client) redirect(signInPath(`/trips/${id}`) as Route);
  const { data, error } = await cancelBooking({
    client,
    path: { booking_id: id },
    body: { expected_refund_minor: expectedRefund },
  });
  refresh();
  return data
    ? {}
    : { problem: error?.message ?? "We couldn't reach the server. Your booking hasn't changed." };
}
