"use server";

import {
  acceptBooking,
  addHomePhoto,
  cancelReservation,
  changeHome,
  changeHomePhotos,
  changeNights,
  createHome,
  declineBooking,
  deleteDraftHome,
  type ErrorBody,
  type HomeChanges,
  listHome,
  type NightChanges,
  type PhotoChanges,
  pauseHome,
} from "@tarry/api-client";
import { zNewHome } from "@tarry/api-client/zod";
import type { Route } from "next";
import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { getUserApi } from "@/lib/api";
import { homeTag } from "@/lib/cache-tags";
import { signInPath } from "@/lib/safe-path";

export interface HostState {
  problem?: string;
  isSaved?: boolean;
}

type Client = NonNullable<Awaited<ReturnType<typeof getUserApi>>>;

async function requireApi(): Promise<Client> {
  const client = await getUserApi();
  if (!client) redirect(signInPath("/hosting/reservations") as Route);
  return client;
}

interface Answer {
  error?: ErrorBody;
  response?: Response;
}

/** Shows the latest data either way, because a refusal often means something changed. */
function finish({ error, response }: Answer): HostState {
  refresh();
  if (response?.ok) return { isSaved: true };
  if (!error?.message) return { problem: "We couldn't reach the server. Nothing was saved." };
  // Those messages name fields the way programs do.
  if (error.code === "invalid_request") return { problem: "Check what you entered and try again." };
  return { problem: error.message };
}

export async function answerRequest(
  id: string,
  _: HostState,
  answer: "accept" | "decline",
): Promise<HostState> {
  const client = await requireApi();
  const send = answer === "accept" ? acceptBooking : declineBooking;
  return finish(await send({ client, path: { booking_id: id } }));
}

export async function cancelAsHost(id: string): Promise<HostState> {
  const client = await requireApi();
  return finish(await cancelReservation({ client, path: { booking_id: id } }));
}

export async function saveNights(homeId: string, changes: NightChanges): Promise<HostState> {
  const client = await requireApi();
  return finish(await changeNights({ client, path: { home_id: homeId }, body: changes }));
}

export async function startHome(_: HostState, form: FormData): Promise<HostState> {
  const wanted = zNewHome.safeParse(Object.fromEntries(form));
  if (!wanted.success) return { problem: "Choose a place and a kind of home." };
  const client = await requireApi();
  const answer = await createHome({ client, body: wanted.data });
  if (!answer.data) return finish(answer);
  redirect(`/hosting/homes/${answer.data.id}` as Route);
}

/** The same, and guests see the change at once. */
function finishHome(id: string, answer: Answer): HostState {
  updateTag(homeTag(id));
  return finish(answer);
}

/** Send only the fields that changed. The API checks them. */
export async function saveHome(
  id: string,
  changes: HomeChanges,
  next?: string,
): Promise<HostState> {
  const client = await requireApi();
  const answer = await changeHome({ client, path: { home_id: id }, body: changes });
  if (answer.data && next)
    redirect(`/hosting/homes/${id}?step=${encodeURIComponent(next)}` as Route);
  return finishHome(id, answer);
}

export async function setListed(id: string, isListed: boolean): Promise<HostState> {
  const client = await requireApi();
  const send = isListed ? listHome : pauseHome;
  return finishHome(id, await send({ client, path: { home_id: id } }));
}

export async function deleteDraft(id: string): Promise<HostState> {
  const client = await requireApi();
  const answer = await deleteDraftHome({ client, path: { home_id: id } });
  if (!answer.response?.ok) return finish(answer);
  redirect("/hosting/homes" as Route);
}

export async function uploadPhoto(id: string, form: FormData): Promise<HostState> {
  const photo = form.get("photo");
  if (!(photo instanceof File)) return { problem: "Choose a photo first." };
  const client = await requireApi();
  return finishHome(id, await addHomePhoto({ client, path: { home_id: id }, body: photo }));
}

export async function savePhotos(id: string, changes: PhotoChanges): Promise<HostState> {
  const client = await requireApi();
  return finishHome(id, await changeHomePhotos({ client, path: { home_id: id }, body: changes }));
}
