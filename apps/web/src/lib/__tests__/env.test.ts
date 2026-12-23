import { expect, test } from "vitest";
import { readEnv } from "../env.ts";
import { readFlags } from "../flags.ts";

const valid = {
  APP_URL: "http://localhost:3000",
  API_URL: "http://localhost:8000",
  DATABASE_URL: "postgresql://user:hunter2@localhost/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
};

test("returns the settings when all are valid", () => {
  expect(readEnv(valid)).toMatchObject(valid);
});

test("names a missing setting without printing any values", () => {
  const read = () => readEnv({ ...valid, BETTER_AUTH_SECRET: "tooshort" });
  expect(read).toThrow(/BETTER_AUTH_SECRET/);
  expect(read).not.toThrow(/tooshort|hunter2/);
});

test("the image carousel is off until it is turned on", () => {
  const read = (value?: string) => readFlags({ ...valid, ENABLE_IMAGE_CAROUSEL: value });
  expect(read()).toEqual({ enableImageCarousel: false });
  expect(read("false")).toEqual({ enableImageCarousel: false });
  expect(read("true")).toEqual({ enableImageCarousel: true });
});

test("a mistyped flag is refused by name", () => {
  expect(() => readFlags({ ...valid, ENABLE_IMAGE_CAROUSEL: "treu" })).toThrow(
    /ENABLE_IMAGE_CAROUSEL/,
  );
});
