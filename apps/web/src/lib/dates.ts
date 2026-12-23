/** Dates travel as "2027-03-12" text, so a time zone can never shift them by a day. */
export type IsoDate = string;

const DAY_MS = 86_400_000;
const LOCALE = "en-GB";
const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function toUtc(date: IsoDate): Date {
  return new Date(`${date}T00:00:00Z`);
}

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string" || !ISO_PATTERN.test(value)) return false;
  const date = toUtc(value);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Today where the homes are, whatever the visitor's or server's clock says. */
export function today(now: Date = new Date()): IsoDate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(date: IsoDate, days: number): IsoDate {
  return new Date(toUtc(date).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function countNights(checkIn: IsoDate, checkOut: IsoDate): number {
  return Math.round((toUtc(checkOut).getTime() - toUtc(checkIn).getTime()) / DAY_MS);
}

function format(date: IsoDate, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: "UTC" }).format(toUtc(date));
}

/** "Friday 12 March 2027" */
export function formatFull(date: IsoDate): string {
  const options = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;
  return format(date, options).replace(",", "");
}

/** "Fri 12 Mar" */
export function formatShort(date: IsoDate): string {
  return format(date, { weekday: "short", day: "numeric", month: "short" }).replace(",", "");
}

/** "12 March" */
export function formatDay(date: IsoDate): string {
  return format(date, { day: "numeric", month: "long" });
}

/** "March 2027" */
export function formatMonth(date: IsoDate): string {
  return format(date, { month: "long", year: "numeric" });
}

/** "12-18 Mar", or "30 Mar - 2 Apr" across months. */
export function formatRange(checkIn: IsoDate, checkOut: IsoDate): string {
  const short = { day: "numeric", month: "short" } as const;
  return checkIn.slice(0, 7) === checkOut.slice(0, 7)
    ? `${format(checkIn, { day: "numeric" })}-${format(checkOut, short)}`
    : `${format(checkIn, short)} - ${format(checkOut, short)}`;
}

export function startOfMonth(date: IsoDate): IsoDate {
  return `${date.slice(0, 7)}-01`;
}

export function addMonths(date: IsoDate, months: number): IsoDate {
  const start = toUtc(startOfMonth(date));
  start.setUTCMonth(start.getUTCMonth() + months);
  return start.toISOString().slice(0, 10);
}

/** The weeks of a month, Monday first, with null where a day belongs to another month. */
export function listWeeks(month: IsoDate): (IsoDate | null)[][] {
  const first = startOfMonth(month);
  const length = countNights(first, addMonths(first, 1));
  const lead = (toUtc(first).getUTCDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, index) => {
    const day = index - lead;
    return day >= 0 && day < length ? addDays(first, day) : null;
  });
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function minutesUntil(time: string, now: number = Date.now()): number {
  return Math.max(0, Math.ceil((Date.parse(time) - now) / 60_000));
}
