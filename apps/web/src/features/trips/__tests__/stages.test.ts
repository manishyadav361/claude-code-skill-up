import type { Stage, Trip } from "@tarry/api-client";
import { expect, test } from "vitest";
import { groupTrips } from "../stages.ts";

const trip = (id: string, stage: Stage): Trip => ({ id, stage }) as Trip;

test("puts the current trip first and past trips newest first", () => {
  const groups = groupTrips([
    trip("long ago", "completed"),
    trip("last month", "completed"),
    trip("now", "staying"),
    trip("next", "upcoming"),
    trip("asked", "requested"),
    trip("called off", "cancelled_by_guest"),
  ]);
  expect(groups.map(({ title, trips }) => [title, trips.map(({ id }) => id)])).toEqual([
    ["Staying now", ["now"]],
    ["Coming up", ["next", "asked"]],
    ["Past and cancelled", ["called off", "last month", "long ago"]],
  ]);
});

test("leaves out empty groups", () => {
  expect(groupTrips([])).toEqual([]);
});
