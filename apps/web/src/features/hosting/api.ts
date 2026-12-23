import "server-only";
import {
  type Earnings,
  type HostCalendar,
  type HostHome,
  type HostHomeCard,
  listHostHomes,
  listReservations,
  type ReservationDetail,
  type ReservationMonth,
  getHostCalendar as requestCalendar,
  getEarnings as requestEarnings,
  getHostHome as requestHome,
  getReservation as requestReservation,
} from "@tarry/api-client";
import type { Route } from "next";
import { redirect } from "next/navigation";
import { getUserApi } from "@/lib/api";
import { signInPath } from "@/lib/safe-path";
import { type ReservationView, reservationsPath } from "./reservation-view.ts";

type Client = NonNullable<Awaited<ReturnType<typeof getUserApi>>>;

/** The signed-in person's API client. Anyone else signs in, then comes back to `path`. */
async function requireApi(path: string): Promise<Client> {
  const client = await getUserApi();
  if (!client) redirect(signInPath(path) as Route);
  return client;
}

interface Answer<T> {
  data?: T;
  response?: Response;
}

/** Null when it doesn't exist or belongs to someone else. */
function orMissing<T>({ data, response }: Answer<T>): T | null {
  if (data) return data;
  if (response?.status === 404 || response?.status === 422) return null;
  throw new Error("The API didn't answer.");
}

export async function getReservations(view: ReservationView): Promise<ReservationMonth> {
  const client = await requireApi(reservationsPath(view));
  const { data } = await listReservations({
    client,
    query: { month: view.month, tab: view.tab, home_id: view.home, sort: view.sort },
    throwOnError: true,
  });
  return data;
}

export async function getReservation(id: string): Promise<ReservationDetail | null> {
  const client = await requireApi(`/hosting/reservations/${id}`);
  return orMissing(await requestReservation({ client, path: { booking_id: id } }));
}

export async function getCalendar(start?: string): Promise<HostCalendar> {
  const client = await requireApi("/hosting/calendar");
  const { data } = await requestCalendar({ client, query: { start }, throwOnError: true });
  return data;
}

export async function getEarnings(year?: number): Promise<Earnings> {
  const client = await requireApi("/hosting/earnings");
  const { data } = await requestEarnings({ client, query: { year }, throwOnError: true });
  return data;
}

export async function getHostHomes(): Promise<HostHomeCard[]> {
  const client = await requireApi("/hosting/homes");
  const { data } = await listHostHomes({ client, throwOnError: true });
  return data;
}

export async function getHostHome(id: string): Promise<HostHome | null> {
  const client = await requireApi(`/hosting/homes/${id}`);
  return orMissing(await requestHome({ client, path: { home_id: id } }));
}

/** For pages that only need to know who is asking. */
export async function requireSignIn(path: string): Promise<void> {
  await requireApi(path);
}
