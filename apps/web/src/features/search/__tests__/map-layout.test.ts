import { expect, test } from "vitest";
import { choosePriced } from "../map-layout.ts";

const spots = [
  { id: "best", x: 100, y: 100 },
  { id: "behind", x: 120, y: 105 },
  { id: "clear", x: 300, y: 100 },
];

test("a price that would cover a better match becomes a dot", () => {
  expect(choosePriced(spots)).toEqual(new Set(["best", "clear"]));
});

test("the selected home always shows its price", () => {
  expect(choosePriced(spots, "behind")).toEqual(new Set(["behind", "clear"]));
});
