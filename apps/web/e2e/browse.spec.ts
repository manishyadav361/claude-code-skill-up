import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/** A Friday far enough ahead that sample homes are mostly free. */
function futureFriday(): string {
  const date = new Date(Date.now() + 80 * 86_400_000);
  date.setUTCDate(date.getUTCDate() + ((5 - date.getUTCDay() + 7) % 7));
  return date.toISOString().slice(0, 10);
}

function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

const checkIn = futureFriday();
const checkOut = addDays(checkIn, 3);

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

test("a visitor finds a home and sees its full price", async ({ page }) => {
  await page.goto("/");
  await expectNoSidewaysScroll(page);
  await page.getByRole("button", { name: /Where/ }).click();
  await page.getByRole("button", { name: /Kumarakom/ }).click();
  // Choosing a place moves on to the dates.
  await expect(page.getByRole("dialog", { name: "Choose dates" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Search", exact: true }).click();

  await expect(page.getByRole("heading", { level: 1 })).toContainText("around Kumarakom");
  await expectNoSidewaysScroll(page);

  await page.goto(`/search?place=kumarakom&check_in=${checkIn}&check_out=${checkOut}&guests=2`);
  await expect(page.getByText("Totals include cleaning and taxes")).toBeVisible();
  const card = page.getByRole("region", { name: "Results" }).getByRole("article").first();
  const total = await card.getByText(/^₹[\d,]+$/).textContent();
  await card.getByRole("link").first().click();

  const panel = page.getByRole("region", { name: "Price and dates" });
  await expect(panel.getByText("for 3 nights")).toBeVisible();
  await expect(panel.getByText(total ?? "missing").first()).toBeVisible();
  await expectNoSidewaysScroll(page);
});

test("filters live in the address and survive a reload", async ({ page }) => {
  await page.goto("/search?place=manali");
  await page.getByRole("button", { name: "Pets allowed" }).click();
  await expect(page).toHaveURL(/amenity=pets/);
  await page.reload();
  await expect(page.getByRole("button", { name: "Pets allowed" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("moving the map searches the new area", async ({ page }) => {
  await page.goto("/search?place=kumarakom");
  await page.getByRole("button", { name: "Zoom in" }).click();
  await expect(page).toHaveURL(/bounds=/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("in this map area");
});

test("the map draws without errors", async ({ page }) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });
  await page.goto("/search?place=kumarakom");
  await expect(page.getByRole("button", { name: /^Lake house with a private deck/ })).toBeVisible();
  await expect(page.getByText("OpenStreetMap")).toBeVisible();
  expect(problems).toEqual([]);
});

test("a mistyped home address says so", async ({ page }) => {
  await page.goto("/homes/not-a-home");
  await expect(page.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
});

test("with the carousel flag off, a home shows its photo grid", async ({ page }) => {
  await page.goto("/search?place=kumarakom");
  await page.getByRole("link", { name: "Lake house with a private deck" }).click();
  await page.getByRole("button", { name: /^All \d+ photos$/ }).click();
  await expect(page.getByRole("dialog", { name: "All photos" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Show photo 2" })).toHaveCount(0);
});

for (const scheme of ["light", "dark"] as const) {
  test(`browsing pages are accessible in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/search?place=kumarakom");
    const home = page.getByRole("link", { name: "Lake house with a private deck" });
    const homePath = (await home.getAttribute("href")) ?? "";
    for (const path of ["/", "/search?place=kumarakom", homePath]) {
      await page.goto(path);
      await expect(page.getByText("Kumarakom").first()).toBeVisible();
      const { violations } = await new AxeBuilder({ page }).analyze();
      const summary = violations.map(({ id, nodes }) => `${path} ${id}: ${nodes[0]?.html}`);
      expect.soft(summary).toEqual([]);
    }
  });
}
