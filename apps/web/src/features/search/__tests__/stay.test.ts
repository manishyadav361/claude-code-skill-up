import { expect, test } from "vitest";
import { canPick, pickDay } from "../stay.ts";

const taken = [{ start: "2027-03-14", end: "2027-03-17" }];

test("two presses make a stay", () => {
  const first = pickDay({}, "2027-03-18", taken);
  expect(pickDay(first, "2027-03-21", taken)).toEqual({
    checkIn: "2027-03-18",
    checkOut: "2027-03-21",
  });
});

test("a guest can leave the day someone else arrives, but not stay past it", () => {
  const dates = { checkIn: "2027-03-12" };
  expect(canPick(dates, "2027-03-14", taken)).toBe(true);
  expect(canPick(dates, "2027-03-15", taken)).toBe(false);
});

test("a stay cannot jump over taken nights", () => {
  expect(pickDay({ checkIn: "2027-03-12" }, "2027-03-20", taken)).toEqual({
    checkIn: "2027-03-20",
  });
});

test("the day a guest leaves is open for the next", () => {
  expect(canPick({}, "2027-03-16", taken)).toBe(false);
  expect(canPick({}, "2027-03-17", taken)).toBe(true);
});

test("pressing an earlier day starts again", () => {
  expect(pickDay({ checkIn: "2027-03-20" }, "2027-03-18", taken)).toEqual({
    checkIn: "2027-03-18",
  });
});
