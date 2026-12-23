import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

const DAY_MS = 86_400_000;

export function daysAhead(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
}

/** Sign-ups are limited to a few every ten seconds, and other tests are signing up too. */
async function createAccount(page: Page): Promise<void> {
  const button = page.getByRole("button", { name: "Create account" });
  await expect(async () => {
    if (page.url().includes("/sign-in")) await button.click({ timeout: 1000 });
    await expect(page).not.toHaveURL(/sign-in/, { timeout: 3000 });
  }).toPass({ intervals: [2000], timeout: 25_000 });
}

export async function expectAccessible(page: Page): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
}

/** From the sign-in page. */
export async function signUp(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email").fill(`${randomUUID()}@example.com`);
  await page.getByLabel("Password").fill(randomUUID());
  await createAccount(page);
}
