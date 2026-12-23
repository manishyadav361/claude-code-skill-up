import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import * as library from "../index.ts";

const css = readFileSync("design/components/bundle.css", "utf8");
const bundle = readFileSync("design/components/bundle.js", "utf8");

test("every class the components use exists in the design system", () => {
  const source = globSync("src/components/*")
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  // Classes ending in "--" are finished at runtime from a typed list of variants.
  const used = [...source.matchAll(/ty-[a-z]+(?:__[a-z]+)?(?:--[a-z]*)?/g)].map(([name]) => name);
  const missing = [...new Set(used)].filter((name) => !css.includes(`.${name}`));
  expect(missing).toEqual([]);
});

test("every component in the design system is in the library", () => {
  const listed = bundle.match(/"components":(\[.*?\])/)?.[1] ?? "[]";
  const names = (JSON.parse(listed) as { name: string }[]).map(({ name }) => name);
  expect(names).not.toHaveLength(0);
  expect(Object.keys(library)).toEqual(expect.arrayContaining(names));
});
