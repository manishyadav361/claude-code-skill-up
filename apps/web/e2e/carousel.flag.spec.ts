import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page, test } from "@playwright/test";

let carousel: Locator;
let count: number;

test.beforeEach(async ({ page }) => {
  await page.goto("/search?place=kumarakom");
  await page.getByRole("link", { name: "Lake house with a private deck" }).click();
  carousel = page.getByRole("region", { name: "Photos of Lake house with a private deck" });
  const all = await carousel.getByRole("button", { name: /^All \d+ photos$/ }).textContent();
  count = Number(all?.match(/\d+/)?.[0]);
});

async function expectPhoto(number: number): Promise<void> {
  await expect(carousel.getByText(`Photo ${number} of ${count}`)).toBeAttached();
  // The photo itself has arrived and come to rest inside the frame.
  await expect
    .poll(() =>
      carousel.evaluate((frame, index) => {
        const photo = frame.querySelectorAll("img")[index];
        const left = photo?.getBoundingClientRect().left ?? Number.NaN;
        return Boolean(photo?.naturalWidth) && Math.abs(left - frame.getBoundingClientRect().left);
      }, number - 1),
    )
    .toBeLessThan(1);
}

async function dragSideways(page: Page, from: number, to: number): Promise<void> {
  const box = await carousel.boundingBox();
  if (!box) throw new Error("The carousel is not on the page");
  const y = box.y + box.height / 3;
  await page.mouse.move(box.x + box.width * from, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * to, y, { steps: 8 });
  await page.mouse.up();
}

test("dots and arrow keys move through the photos", async ({ page }) => {
  await expectPhoto(1);
  await carousel.getByRole("button", { name: "Show photo 2" }).click();
  await expectPhoto(2);
  await page.keyboard.press("ArrowLeft");
  await expectPhoto(1);
});

test("only the first two photos load before anyone moves", async ({ page }) => {
  await page.waitForLoadState("networkidle");
  // Not by role, which would count the icons too.
  await expect(carousel.locator("img")).toHaveCount(2);
});

test("arrows show only where there is room", async ({ isMobile }) => {
  const next = carousel.getByRole("button", { name: "Next photo" });
  if (isMobile) return expect(next).toBeHidden();
  await next.click();
  await expectPhoto(2);
});

test("dragging changes the photo, and springs back at the start", async ({ page }) => {
  await dragSideways(page, 0.3, 0.8);
  await expectPhoto(1);
  await dragSideways(page, 0.8, 0.3);
  await expectPhoto(2);
  // From a photo other than the first, and backwards.
  await dragSideways(page, 0.3, 0.8);
  await expectPhoto(1);
});

test("a finger swipes photos sideways and scrolls the page up and down", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Needs a touch screen");
  const box = await carousel.boundingBox();
  if (!box) throw new Error("The carousel is not on the page");
  const touch = await page.context().newCDPSession(page);
  const swipe = async (dx: number, dy: number) => {
    const [x, y] = [box.x + box.width * 0.7, box.y + box.height * 0.6];
    await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
    for (let step = 1; step <= 8; step++) {
      const point = { x: x + (dx * step) / 8, y: y + (dy * step) / 8 };
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [point] });
    }
    await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  await swipe(-200, 0);
  await expectPhoto(2);
  await swipe(0, -140);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  await expectPhoto(2);
});

test("two fingers zoom in on a photo", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Needs a touch screen");
  const box = await carousel.boundingBox();
  if (!box) throw new Error("The carousel is not on the page");
  const touch = await page.context().newCDPSession(page);
  // Real fingers: Chromium's synthesised pinch does nothing here, on any part of the page.
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const fingers = (apart: number) => [
    { id: 0, x: x - apart, y },
    { id: 1, x: x + apart, y },
  ];
  await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: fingers(30) });
  for (let step = 1; step <= 10; step++) {
    const touchPoints = fingers(30 + step * 12);
    await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints });
  }
  await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await expect.poll(() => page.evaluate(() => window.visualViewport?.scale)).toBeGreaterThan(1.5);
  await expectPhoto(1);
});

test("nothing slides when reduced motion is on", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await carousel.getByRole("button", { name: "Show photo 2" }).click();
  const moving = await carousel.evaluate((frame) => frame.getAnimations({ subtree: true }).length);
  expect(moving).toBe(0);
  await expectPhoto(2);
});

test("all photos still open in their own window", async ({ page }) => {
  await carousel.getByRole("button", { name: /^All/ }).click();
  const dialog = page.getByRole("dialog", { name: "All photos" });
  await expect(dialog.getByRole("img")).toHaveCount(count);
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toBeHidden();
});

for (const scheme of ["light", "dark"] as const) {
  test(`a home with the carousel is accessible in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]?.html}`)).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
