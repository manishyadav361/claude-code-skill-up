import type { Reservation } from "@tarry/api-client";
import { describeStage } from "./labels.ts";

const HEADINGS = ["Guest", "Home", "Status", "Check in", "Check out", "Nights", "Guests", "Payout"];

/** Spreadsheets run text that starts like a formula, and guests choose their own names. */
function toCell(value: string | number): string {
  const text = String(value);
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(items: Reservation[]): string {
  const rows = items.map((item) => [
    item.guest_name,
    item.home.title,
    describeStage(item).text,
    item.check_in,
    item.check_out,
    item.nights,
    item.guests,
    item.payout.text,
  ]);
  // The first character tells Excel the file is UTF-8, so ₹ shows properly.
  return `\uFEFF${[HEADINGS, ...rows].map((row) => row.map(toCell).join(",")).join("\r\n")}\r\n`;
}
