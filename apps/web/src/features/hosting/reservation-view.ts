import type { ReservationSort, Tab } from "@tarry/api-client";
import { zReservationSort, zTab } from "@tarry/api-client/zod";
import { isIsoDate } from "@/lib/dates";

/** What the reservations page shows. It all lives in the address, so it can be shared. */
export interface ReservationView {
  /** The first day of the month. The current month when absent. */
  month?: string;
  tab?: Tab;
  home?: string;
  sort?: ReservationSort;
}

export type RawParams = Record<string, string | string[] | undefined>;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Drops anything that isn't valid, so an old or edited link still opens. */
export function parseReservationView(raw: RawParams): ReservationView {
  const day = `${raw.month}-01`;
  return {
    month: isIsoDate(day) ? day : undefined,
    tab: zTab.safeParse(raw.tab).data,
    home: typeof raw.home === "string" && UUID.test(raw.home) ? raw.home : undefined,
    sort: zReservationSort.safeParse(raw.sort).data,
  };
}

function toSearch({ month, tab, home, sort }: ReservationView): string {
  const params = new URLSearchParams();
  if (month) params.set("month", month.slice(0, 7));
  if (tab && tab !== "all") params.set("tab", tab);
  if (home) params.set("home", home);
  if (sort && sort !== "status") params.set("sort", sort);
  return params.size > 0 ? `?${params}` : "";
}

export function reservationsPath(view: ReservationView): string {
  return `/hosting/reservations${toSearch(view)}`;
}

export function exportPath(view: ReservationView): string {
  return `/hosting/reservations/export${toSearch(view)}`;
}
