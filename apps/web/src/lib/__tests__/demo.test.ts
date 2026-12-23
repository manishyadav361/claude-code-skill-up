import { expect, test } from "vitest";
import { demoPassword, isDemoEnabled } from "../demo.ts";

test.each(["https://tarry.example", "https://localhost.evil.example"])(
  "demo sign-ins are off at %s",
  (APP_URL) => {
    expect(isDemoEnabled({ APP_URL })).toBe(false);
  },
);

test("every install and person has a different password", () => {
  const passwords = ["one", "two"].flatMap((BETTER_AUTH_SECRET) =>
    ["a@example.com", "b@example.com"].map((email) => demoPassword({ BETTER_AUTH_SECRET }, email)),
  );
  expect(new Set(passwords).size).toBe(4);
});
