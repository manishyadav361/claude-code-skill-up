/** The amounts the slider stops at, from ₹5,000 to ₹50,00,000. */
export const STOPS = [
  5, 10, 15, 20, 25, 40, 50, 75, 100, 150, 200, 300, 500, 1000, 1500, 2500, 5000,
].map((thousands) => thousands * 1000);

/** Illustrative yearly range for liquid funds, in percent. */
export const RATE = { low: 6.5, high: 7 };

const LAST = STOPS.length - 1;
const stop = (index: number) => STOPS[Math.min(LAST, Math.max(0, index))] as number;

export const rupees = (amount: number) => `₹${Math.round(amount).toLocaleString("en-IN")}`;

export const isAllowed = (amount: number) => amount >= stop(0) && amount <= stop(LAST);

export const clamp = (amount: number) => Math.max(stop(0), Math.min(stop(LAST), amount));

export function gain(amount: number) {
  if (!isAllowed(amount)) return "—";
  return `${rupees((amount * RATE.low) / 100)} – ${rupees((amount * RATE.high) / 100)}`;
}

/** Where the slider handle sits: a whole number on a stop, a fraction between two. */
export function position(amount: number) {
  const value = clamp(amount);
  let index = 0;
  while (index < LAST && stop(index + 1) <= value) index++;
  if (index === LAST) return LAST;
  return index + (value - stop(index)) / (stop(index + 1) - stop(index));
}

export const nearestStop = (at: number) => stop(Math.round(at));

/** The amount after an arrow, Home or End key. Other keys give undefined. */
export function keyStop(key: string, at: number) {
  if (key === "Home") return stop(0);
  if (key === "End") return stop(LAST);
  if (key === "ArrowRight" || key === "ArrowUp") return stop(Math.floor(at) + 1);
  if (key === "ArrowLeft" || key === "ArrowDown") return stop(Math.ceil(at) - 1);
  return undefined;
}
