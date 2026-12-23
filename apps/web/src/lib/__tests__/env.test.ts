import { expect, test } from "vitest";
import { readEnv } from "../env.ts";

const valid = {
  APP_URL: "http://localhost:3000",
  API_URL: "http://localhost:8000",
  DATABASE_URL: "postgresql://user:hunter2@localhost/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
};

test("returns the settings when all are valid", () => {
  expect(readEnv(valid)).toEqual(valid);
});

test("names a missing setting without printing any values", () => {
  const read = () => readEnv({ ...valid, BETTER_AUTH_SECRET: "tooshort" });
  expect(read).toThrow(/BETTER_AUTH_SECRET/);
  expect(read).not.toThrow(/tooshort|hunter2/);
});
