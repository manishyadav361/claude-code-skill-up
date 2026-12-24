// Compares our running app with the captured original, section by section.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openBrowser, openPage, shoot } from "./browser.mjs";
import { diff } from "./diff.mjs";
import { ALLOWED, SECTIONS, WIDTHS } from "./sections.mjs";

const url = process.env.MARKETING_URL ?? "http://localhost:3100";
const pictures = resolve(import.meta.dirname, "../.reference");
if (!existsSync(resolve(pictures, `${SECTIONS[0].name}-${WIDTHS[0]}.png`))) {
  console.error("No captured original. Run the capture script first.");
  process.exit(1);
}

const browser = await openBrowser();
let failed = 0;
for (const width of WIDTHS) {
  const page = await openPage(browser, url, width);
  for (const section of SECTIONS) {
    const name = `${section.name}-${width}`;
    const actual = await shoot(browser, page, url, width, section);
    const result = diff(readFileSync(resolve(pictures, `${name}.png`)), actual);
    writeFileSync(resolve(pictures, `${name}.ours.png`), actual);
    writeFileSync(resolve(pictures, `${name}.diff.png`), result.picture);
    const passed = result.ratio <= ALLOWED && result.expectedSize === result.actualSize;
    if (!passed) failed++;
    console.log(
      `${passed ? "pass" : "FAIL"} ${name} ${(result.ratio * 100).toFixed(2)}% (original ${result.expectedSize}, ours ${result.actualSize})`,
    );
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
