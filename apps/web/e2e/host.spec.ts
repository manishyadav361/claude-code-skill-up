import path from "node:path";
import { expect, type Locator, test } from "@playwright/test";
import { daysAhead, expectAccessible, signUp } from "./helpers.ts";

const SAMPLES = path.join(import.meta.dirname, "../public/samples");
const TITLE = "Test house by the jetty";
const NOT_FOUND = "We can't find that page";

test("a new host lists a home, accepts a guest, then cancels", async ({ page, browser }) => {
  test.slow();
  await page.goto("/hosting/homes/new");
  await signUp(page, "Hari Test");
  await page.getByLabel("Kind of home").selectOption("cottage");
  await page.getByLabel("Nearest place").selectOption("kumarakom");
  await page.getByRole("button", { name: "Start" }).click();

  const saveStep = page.getByRole("button", { name: "Save and continue" });
  await expect(page.getByRole("button", { name: "List this home" })).toBeDisabled();
  await page.getByLabel("Address").fill("1 Test Lane, Kumarakom");
  await saveStep.click();
  await page.getByLabel("Guests it sleeps").fill("3");
  await saveStep.click();

  await page
    .getByLabel("Add photos")
    .setInputFiles([`${SAMPLES}/kitchen.jpg`, `${SAMPLES}/lake-house.jpg`]);
  await expect(page.getByRole("button", { name: "Remove photo 2" })).toBeEnabled();
  const second = page.getByRole("img", { name: "Photo 2", exact: true });
  const cover = await second.getAttribute("src");
  await page.getByRole("button", { name: "Move photo 2 earlier" }).click();
  await expect(page.getByRole("img", { name: "Photo 1", exact: true })).toHaveAttribute(
    "src",
    cover ?? "",
  );
  await expect(second).toHaveJSProperty("complete", true);
  expect(await second.evaluate((photo: HTMLImageElement) => photo.naturalWidth)).toBeGreaterThan(0);
  await page.getByLabel("Title").fill(TITLE);
  await page.getByLabel("Description").fill("A home made by a test, with a quiet yard.");
  await expectAccessible(page);
  await saveStep.click();
  await page.getByLabel("Kitchen").check();
  await saveStep.click();
  await page.getByLabel("Most nights (₹)").fill("2000");
  await page.getByLabel("Weekend nights (₹)").fill("2500");
  await saveStep.click();
  await page.getByLabel(/Ask me first/).check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "List this home" }).click();
  const home = await page.getByRole("link", { name: "View" }).getAttribute("href");

  // Someone else asks to stay.
  const guest = await (await browser.newContext()).newPage();
  const [arrive, leave] = [daysAhead(30), daysAhead(32)];
  await guest.goto(`${home}?check_in=${arrive}&check_out=${leave}&guests=2`);
  await guest.getByRole("button", { name: "Request to book" }).click();
  await signUp(guest, "Gita Test");
  await guest.getByRole("button", { name: "Request to book" }).click();
  await guest.getByLabel("Full name").fill("Gita Test");
  await guest.getByRole("textbox", { name: "Phone" }).fill("+91 00000 00000");
  await guest.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(guest.getByText("Waiting for Hari to accept")).toBeVisible();

  await page.goto("/hosting/reservations");
  await expect(page.getByText("Requests waiting")).toBeVisible();
  await page.getByRole("button", { name: "Accept Gita Test" }).click();
  await expect(page.getByRole("button", { name: "Accept Gita Test" })).toBeHidden();
  await guest.reload();
  await expect(guest.getByText("1 Test Lane, Kumarakom")).toBeVisible();

  // The calendar shows the guest, and other nights can change.
  await page.goto(`/hosting/calendar?start=${daysAhead(28)}`);
  const stay = page.getByRole("link", { name: "Gita Test" });
  await expect(stay).toBeVisible();
  const nights = page.getByRole("region", { name: TITLE }).getByRole("button");
  await expect(nights).toHaveCount(12);
  // Each night sits under its own date, with or without bookings before it.
  const dates = page.getByRole("region", { name: "Two weeks of nights" }).locator("p");
  const leftOf = async (item: Locator): Promise<number> => (await item.boundingBox())?.x ?? 0;
  expect(Math.abs((await leftOf(stay)) - (await leftOf(dates.nth(3))))).toBeLessThan(6);
  expect(Math.abs((await leftOf(nights.last())) - (await leftOf(dates.nth(14))))).toBeLessThan(2);
  await nights.last().click();
  await page.getByLabel(/^Price for this night/).fill("4321");
  await page.getByRole("button", { name: "Save price" }).click();
  await expect(nights.last()).toHaveText("₹4,321");
  await page.getByRole("button", { name: "Block this night" }).click();
  await expect(nights.last()).toHaveText("Blocked");
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Gita Test" }).click();
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Cancelled by you")).toBeVisible();

  // Leaves nothing for guests to find.
  await page.goto(`/hosting${home}`);
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused")).toBeVisible();
  await guest.goto(home ?? "");
  await expect(guest.getByRole("heading", { level: 1 })).toHaveText(NOT_FOUND);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`hosting pages are accessible in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/hosting/reservations");
    await page.getByRole("button", { name: /Anu Thomas/ }).click();
    await expect(page.getByText("Arriving today")).toBeVisible();
    await expectAccessible(page);
    for (const [address, ready] of [
      ["/hosting/calendar", page.getByText("Waiting for your answer")],
      ["/hosting/earnings", page.getByText("Still to come")],
      ["/hosting/homes", page.getByRole("link", { name: "Lake house with a private deck" })],
    ] as const) {
      await page.goto(address);
      await expect(ready).toBeVisible();
      await expectAccessible(page);
    }
    await page.getByRole("link", { name: "Lake house with a private deck" }).click();
    for (const step of ["Rooms and beds", "Amenities", "Prices", "Booking and arrival"]) {
      await page.getByRole("link", { name: step }).click();
      await expect(page.getByRole("button", { name: "Save", exact: true })).toBeVisible();
      await expectAccessible(page);
    }
  });
}

test("someone who isn't the host can't open a home's settings", async ({ page }) => {
  await page.goto("/hosting/homes");
  await page.getByRole("button", { name: /Anu Thomas/ }).click();
  const link = page.getByRole("link", { name: "Lake house with a private deck" });
  const address = await link.getAttribute("href");
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/");
  await page.goto(address ?? "");
  await page.getByRole("button", { name: /Kabir Sen/ }).click();
  await expect(page.getByLabel("Address")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(/Lake house/);
});
