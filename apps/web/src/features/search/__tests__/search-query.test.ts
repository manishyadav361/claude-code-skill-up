import { expect, test, vi } from "vitest";
import { homePath, searchPath } from "../search-path.ts";
import { parseSearch } from "../search-query.ts";

vi.useFakeTimers({ now: new Date("2027-03-01T06:00:00Z"), toFake: ["Date"] });

test("an address survives a round trip", () => {
  const query = {
    place: "kumarakom",
    check_in: "2027-03-12",
    check_out: "2027-03-18",
    guests: 2,
    amenity: ["wifi" as const, "desk" as const],
    free_cancellation: true,
  };
  const params = new URL(searchPath(query), "http://x").searchParams;
  const raw = Object.fromEntries([...params.keys()].map((key) => [key, params.getAll(key)]));
  expect(parseSearch(raw)).toEqual(query);
});

test.each([
  ["past dates", { check_in: "2027-02-01", check_out: "2027-02-04" }],
  ["only one date", { check_in: "2027-03-12" }],
  ["dates in the wrong order", { check_in: "2027-03-18", check_out: "2027-03-12" }],
  ["a word for guests", { guests: "many" }],
  ["too many guests", { guests: "400" }],
  ["an unknown amenity", { amenity: "helipad" }],
  ["an unknown field", { admin: "true" }],
])("%s are ignored", (_, params) => {
  expect(parseSearch({ place: "manali", ...params })).toEqual({ place: "manali" });
});

test("a home link keeps the stay but not the filters", () => {
  const query = { place: "manali", check_in: "2027-03-12", check_out: "2027-03-14", guests: 2 };
  expect(homePath("abc", query)).toBe(
    "/homes/abc?check_in=2027-03-12&check_out=2027-03-14&guests=2",
  );
});
