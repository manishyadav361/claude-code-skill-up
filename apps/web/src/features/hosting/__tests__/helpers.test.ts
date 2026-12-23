import type { Reservation } from "@tarry/api-client";
import { expect, test } from "vitest";
import { toCsv } from "../csv.ts";
import { moveItem } from "../move-item.ts";
import { exportPath, parseReservationView, reservationsPath } from "../reservation-view.ts";
import { fitWithin } from "../resize-photo.ts";
import { stepAfter } from "../steps.ts";

test("the address keeps the month, tab, home and sort", () => {
  const home = "0f8fad5b-d9cb-469f-a165-70867728950e";
  const view = parseReservationView({ month: "2027-03", tab: "requests", home, sort: "payout" });
  expect(view).toEqual({ month: "2027-03-01", tab: "requests", home, sort: "payout" });
  expect(reservationsPath(view)).toBe(
    `/hosting/reservations?month=2027-03&tab=requests&home=${home}&sort=payout`,
  );
  expect(exportPath({ tab: "all" })).toBe("/hosting/reservations/export");
});

test("an edited address falls back instead of failing", () => {
  expect(parseReservationView({ month: "2027-13", tab: "x", home: "1", sort: ["a"] })).toEqual({});
});

test("a guest's name can't run as a spreadsheet formula", () => {
  const item = {
    guest_name: '=HYPERLINK("x")',
    home: { title: 'The "blue" house' },
    stage: "upcoming",
    payout: { text: "₹1,000" },
  } as Reservation;
  const line = toCsv([item]).split("\r\n")[1];
  expect(line).toContain(`"'=HYPERLINK(""x"")","The ""blue"" house","Confirmed"`);
});

test("moving a photo keeps the others in order", () => {
  expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
});

test("photos shrink to fit but never grow", () => {
  expect(fitWithin(4000, 3000)).toEqual([2048, 1536]);
  expect(fitWithin(900, 600)).toEqual([900, 600]);
});

test("the last step has nothing after it", () => {
  expect(stepAfter("location")).toBe("rooms");
  expect(stepAfter("rules")).toBeUndefined();
});
