import { expect, test } from "vitest";
import { addMonths, countNights, formatRange, isIsoDate, listWeeks, today } from "../dates.ts";

test("today follows India, not the visitor", () => {
  expect(today(new Date("2027-03-11T20:00:00Z"))).toBe("2027-03-12");
});

test("nights are counted across a clock change", () => {
  expect(countNights("2027-03-27", "2027-03-30")).toBe(3);
});

test("impossible dates are refused", () => {
  expect(isIsoDate("2027-02-29")).toBe(false);
  expect(isIsoDate("2028-02-29")).toBe(true);
  expect(isIsoDate("12 March")).toBe(false);
});

test("a range names the month once when it can", () => {
  expect(formatRange("2027-03-12", "2027-03-18")).toBe("12-18 Mar");
  expect(formatRange("2027-03-30", "2027-04-02")).toBe("30 Mar - 2 Apr");
});

test("months start on the right weekday", () => {
  const weeks = listWeeks("2027-04-10");
  expect(weeks[0]).toEqual([
    null,
    null,
    null,
    "2027-04-01",
    "2027-04-02",
    "2027-04-03",
    "2027-04-04",
  ]);
  expect(weeks.flat().filter(Boolean)).toHaveLength(30);
});

test("moving a month handles the end of the year", () => {
  expect(addMonths("2026-12-31", 1)).toBe("2027-01-01");
});
