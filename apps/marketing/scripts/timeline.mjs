// Plays the chat demo in the original and in our copy, and compares what appears and when.
import { openBrowser, openPage } from "./browser.mjs";
import { SOURCE } from "./sections.mjs";

const url = process.env.MARKETING_URL ?? "http://localhost:3100";
/** How far apart, in milliseconds, the same step may happen. */
const SLACK = 300;

async function play(browser, address) {
  const page = await openPage(browser, address, 1440, "no-preference");
  const log = page.locator("#ai [aria-label='Example conversation with North AI']");
  const button = page.locator("#ai button");
  // Start from the beginning: scrolling down the page may have played a step already.
  await page.reload({ waitUntil: "load" });
  await page.waitForTimeout(2000);
  await log.scrollIntoViewIfNeeded();
  const started = Date.now();
  const steps = [];
  let last = "";
  while (!steps.at(-1)?.what.includes("Replay")) {
    if (Date.now() - started > 20_000) break;
    const what = await log.evaluate((element) => {
      const shown = [...element.children].map((child) => child.textContent.trim());
      const label = document.querySelector("#ai button")?.getAttribute("aria-label");
      return `${label} | ${shown.length} | ${shown.at(-1)}`;
    });
    if (what !== last) steps.push({ what, at: Date.now() - started });
    last = what;
    await page.waitForTimeout(50);
  }
  await button.click();
  await page.waitForTimeout(300);
  await button.click();
  await page.waitForTimeout(3000);
  steps.push({ what: `paused after replay | ${await log.locator(":scope > *").count()}`, at: 0 });
  await page.close();
  return steps;
}

const browser = await openBrowser();
const [theirs, ours] = [await play(browser, SOURCE), await play(browser, url)];
await browser.close();

const length = Math.max(theirs.length, ours.length);
let failed = 0;
for (let index = 0; index < length; index++) {
  const a = theirs[index];
  const b = ours[index];
  if (a && b && a.what === b.what && Math.abs(a.at - b.at) <= SLACK) continue;
  failed++;
  console.log(`FAIL step ${index}: original ${JSON.stringify(a)}, ours ${JSON.stringify(b)}`);
}
console.log(
  `${failed ? "FAIL" : "pass"} demo timeline: ${length - failed} of ${length} steps match`,
);
process.exit(failed ? 1 : 0);
