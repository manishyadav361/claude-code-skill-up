import { expect, test } from "vitest";
import { safePath } from "../safe-path.ts";

test("keeps a path on this site", () => {
  expect(safePath("/homes/1?guests=2", "/account")).toBe("/homes/1?guests=2");
});

test.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", 5])(
  "%s is refused",
  (value) => {
    expect(safePath(value, "/account")).toBe("/account");
  },
);
