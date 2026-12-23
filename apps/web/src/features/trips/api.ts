import "server-only";
import { listTrips, getTrip as requestTrip, type Trip, type TripDetail } from "@tarry/api-client";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { getUserApi } from "@/lib/api";
import { signInPath } from "@/lib/safe-path";

export async function getTrips(): Promise<Trip[]> {
  const client = await getUserApi();
  if (!client) redirect(signInPath("/trips") as Route);
  const { data } = await listTrips({ client, throwOnError: true });
  return data;
}

/** Null when there is no such trip, or it is someone else's. */
export async function getTrip(id: string, path: string): Promise<TripDetail | null> {
  const client = await getUserApi();
  if (!client) redirect(signInPath(path) as Route);
  const { data, error, response } = await requestTrip({ client, path: { booking_id: id } });
  if (data) return data;
  if (response?.status === 404 || response?.status === 422) return null;
  throw new Error(`Could not load the trip: ${error?.code ?? "no answer"}`);
}
