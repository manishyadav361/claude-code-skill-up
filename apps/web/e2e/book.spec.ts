import { expect, test } from "@playwright/test";
import { daysAhead, expectAccessible, signUp } from "./helpers.ts";

test("a guest books, is declined once, then cancels for a full refund", async ({ page }, {
  project,
}) => {
  test.slow();
  // Desktop and phone run together, and a failed run leaves a hold, so dates differ every time.
  const first = (project.name === "desktop" ? 120 : 220) + Math.floor(Math.random() * 90);
  await page.goto("/search?place=kumarakom");
  const link = page.getByRole("link", { name: "Lake house with a private deck" });
  const home = await link.getAttribute("href");
  await page.goto(
    `${home}?check_in=${daysAhead(first)}&check_out=${daysAhead(first + 3)}&guests=2`,
  );
  await page.getByRole("button", { name: "Reserve" }).click();

  // Signing up comes back to the same home and dates.
  await signUp(page, "Asha Test");
  await page.getByRole("button", { name: "Reserve" }).click();

  await expect(page.getByText(/Your dates are held for 1[45] minutes/)).toBeVisible();
  await expectAccessible(page);
  await page.getByLabel("Full name").fill("Asha Test");
  await page.getByRole("textbox", { name: "Phone" }).fill("+91 00000 00000");
  await page.getByLabel(/Payment is declined/).check();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText(/declined and nothing was charged/)).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Asha Test");

  await page.getByLabel(/Payment goes through/).check();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText("You're booked")).toBeVisible();
  await expect(page.getByText("Jetty Road, Kumarakom 686563")).toBeVisible();
  await expectAccessible(page);

  await page.getByRole("button", { name: "Cancel booking" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/You'll get ₹[\d,]+ back/)).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText(/₹[\d,]+ refunded/)).toBeVisible();
  await expect(page.getByText("Jetty Road, Kumarakom 686563")).toBeHidden();
});

test("a demo guest sees a trip of every kind", async ({ page }) => {
  await page.goto("/trips");
  await page.getByRole("button", { name: /Asha Rao/ }).click();
  await expect(page.getByRole("heading", { name: "Staying now" })).toBeVisible();
  for (const label of ["Booked", "Completed", "Declined", "Cancelled by host"]) {
    await expect(page.getByText(label, { exact: true }).first()).toBeVisible();
  }
  await expectAccessible(page);
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/trips");
  await expect(page).toHaveURL(/sign-in\?next=%2Ftrips/);
});
