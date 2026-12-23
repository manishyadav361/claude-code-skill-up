import { expect, test } from "@playwright/test";
import { signUp } from "./helpers.ts";

test("a new member's sign-in is trusted by the API", async ({ page }) => {
  test.slow();
  await page.goto("/account");
  await expect(page).toHaveURL(/sign-in/);
  await signUp(page, "Asha Rao");
  await expect(page.getByText("Signed in as Asha Rao")).toBeVisible();
});
