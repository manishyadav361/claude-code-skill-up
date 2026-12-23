import type { DateSpan } from "@tarry/api-client";
import { countNights, type IsoDate } from "@/lib/dates";

/** Matches the API, which has the final say. */
export const MAX_NIGHTS = 60;

export interface StayDates {
  checkIn?: IsoDate;
  checkOut?: IsoDate;
}

export function isNightTaken(night: IsoDate, taken: DateSpan[]): boolean {
  return taken.some((span) => span.start <= night && night < span.end);
}

function canCheckOut(checkIn: IsoDate, day: IsoDate, taken: DateSpan[]): boolean {
  const nights = countNights(checkIn, day);
  if (nights < 1 || nights > MAX_NIGHTS) return false;
  // A guest may leave on the day the next one arrives, so `day` itself can be taken.
  return !taken.some((span) => span.start < day && checkIn < span.end);
}

/** Whether a day can be pressed: as a check-out if one is being chosen, or as a check-in. */
export function canPick(dates: StayDates, day: IsoDate, taken: DateSpan[]): boolean {
  const isChoosingEnd = dates.checkIn && !dates.checkOut;
  if (isChoosingEnd && dates.checkIn && canCheckOut(dates.checkIn, day, taken)) return true;
  return !isNightTaken(day, taken);
}

export function pickDay(dates: StayDates, day: IsoDate, taken: DateSpan[]): StayDates {
  if (dates.checkIn && !dates.checkOut && canCheckOut(dates.checkIn, day, taken)) {
    return { checkIn: dates.checkIn, checkOut: day };
  }
  return { checkIn: day };
}

export function isInside(dates: StayDates, day: IsoDate): boolean {
  return Boolean(dates.checkIn && dates.checkOut && dates.checkIn < day && day < dates.checkOut);
}
