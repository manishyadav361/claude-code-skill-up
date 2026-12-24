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

/** How the partner logos move, and whether pointing at them stops them. */
async function marquee(browser, address) {
  const page = await openPage(browser, address, 1440, "no-preference");
  const strip = page.locator("#trust .strip");
  // A moving strip is never "stable", so Playwright's own scrolling and hovering would wait for ever.
  await strip.evaluate((element) => element.scrollIntoView({ block: "center" }));
  const read = () =>
    strip.evaluate((element) => {
      const style = getComputedStyle(element);
      return `${style.animationDuration} ${style.animationTimingFunction} ${style.animationIterationCount} ${element.scrollWidth}px ${style.animationPlayState}`;
    });
  // Settings alone can look right while nothing moves, so the position is sampled too.
  const travel = async () => {
    const x = () =>
      strip.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).m41);
    const before = await x();
    await page.waitForTimeout(500);
    const distance = (await x()) - before;
    return distance < -1 ? "moving left" : distance > 1 ? "moving right" : "still";
  };
  const moving = `${await read()} ${await travel()}`;
  const box = await page.locator("#trust .clip").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(100);
  const result = `${moving}, pointed at: ${await read()} ${await travel()}`;
  await page.close();
  return result;
}

const browser = await openBrowser();
const logos = [await marquee(browser, SOURCE), await marquee(browser, url)];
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
// Matching is not enough: both could fail alike. The strip must move, and stop when pointed at.
const same =
  logos[0] === logos[1] &&
  logos[0].includes("running moving left, pointed at:") &&
  logos[0].endsWith("paused still");
console.log(
  `${same ? "pass" : "FAIL"} partner logos: ${same ? logos[0] : `original ${logos[0]}; ours ${logos[1]}`}`,
);
process.exit(failed || !same ? 1 : 0);
