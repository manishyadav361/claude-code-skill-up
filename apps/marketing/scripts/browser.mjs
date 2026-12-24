import { chromium } from "@playwright/test";

export function openBrowser() {
  const server = process.env.HTTPS_PROXY;
  // Set CHROMIUM_PATH to use a browser other than the one Playwright installed.
  const executablePath = process.env.CHROMIUM_PATH;
  const proxy = server ? { server, bypass: "localhost,127.0.0.1" } : undefined;
  return chromium.launch({ executablePath, proxy });
}

/** Opens a page and waits until its fonts and images have arrived. */
export async function openPage(browser, url, width) {
  const page = await browser.newPage({
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(100);
  }
  await page.evaluate(async () => {
    scrollTo(0, 0);
    await document.fonts.ready;
  });
  await page.waitForTimeout(1500);
  return page;
}

export function shoot(page, selector) {
  return page.locator(`${selector}:visible`).first().screenshot({ animations: "disabled" });
}
