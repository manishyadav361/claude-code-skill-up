import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { themes } from "../src/themes/tokens.ts";

interface StoryIndex {
  entries: Record<string, { id: string; type: string }>;
}

// Needs `pnpm storybook:build` first. Every story is covered without being listed here.
const index: StoryIndex = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));
const stories = Object.values(index.entries).filter((entry) => entry.type === "story");

for (const theme of themes) {
  for (const { id } of stories) {
    test(`${id} is accessible in ${theme}`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      // Storybook's own accessibility scan would collide with this one on a slow computer.
      const globals = `theme:${theme};a11y.manual:!true`;
      await page.goto(`/iframe.html?id=${id}&viewMode=story&globals=${globals}`);
      await expect(page.locator("#storybook-root > *").first()).toBeVisible();
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      const { violations } = await new AxeBuilder({ page })
        .include("#storybook-root")
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map(({ id: rule, nodes }) => [rule, nodes[0]?.html])).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}
