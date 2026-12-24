import { chromium } from "@playwright/test";
import { FIXES, SOURCE } from "./sections.mjs";

export function openBrowser() {
  const server = process.env.HTTPS_PROXY;
  // Set CHROMIUM_PATH to use a browser other than the one Playwright installed.
  const executablePath = process.env.CHROMIUM_PATH;
  const proxy = server ? { server, bypass: "localhost,127.0.0.1" } : undefined;
  return chromium.launch({ executablePath, proxy });
}

/** Opens a page and waits until its fonts and images have arrived. */
export async function openPage(browser, url, width, reducedMotion = "reduce") {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion });
  await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  if (url === SOURCE) await page.addStyleTag({ content: FIXES });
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

/** A picture of one section, with its hover state if it has one. */
export async function shoot(browser, page, url, width, { selector, hover, motion, click }) {
  // Reduced motion switches hover movement off, so those pictures need a page with motion on.
  const moving = Boolean(hover || motion);
  // Hovering and clicking change the page, so they get one of their own.
  const own = moving || Boolean(click);
  const view = own
    ? await openPage(browser, url, width, moving ? "no-preference" : "reduce")
    : page;
  if (click) await view.locator(click).first().click();
  if (hover) {
    await view.locator(hover).first().hover();
    await view.waitForTimeout(1000);
  }
  const section = view.locator(`${selector}:visible`).first();
  // Start the picture on a whole pixel. Otherwise the parts above it change its height by one.
  await section.evaluate((element) => {
    const top = element.getBoundingClientRect().top + scrollY;
    element.style.position = "relative";
    element.style.top = `${Math.round(top) - top}px`;
  });
  const picture = await section.screenshot({ animations: "disabled" });
  if (own) await view.close();
  return picture;
}
