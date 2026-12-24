// Freezes the original: its fonts, logo and a picture of each section. Nothing here is committed.
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { openBrowser, openPage, shoot } from "./browser.mjs";
import { SECTIONS, SOURCE, WIDTHS } from "./sections.mjs";

const app = resolve(import.meta.dirname, "..");
const assets = resolve(app, "public/reference");
const pictures = resolve(app, ".reference");
mkdirSync(assets, { recursive: true });
mkdirSync(pictures, { recursive: true });

const browser = await openBrowser();
const page = await openPage(browser, SOURCE, 1440);

const faces = await page.evaluate(() =>
  [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule instanceof CSSFontFaceRule)
    .map((rule) => ({
      family: rule.style.getPropertyValue("font-family").replaceAll('"', ""),
      weight: rule.style.getPropertyValue("font-weight") || "400",
      style: rule.style.getPropertyValue("font-style") || "normal",
      range: rule.style.getPropertyValue("unicode-range"),
      url: rule.style.getPropertyValue("src").match(/url\("?([^")]+)/)?.[1],
    })),
);
// Only the faces the pages use.
const wanted = faces.filter(
  (face) =>
    face.url && face.style === "normal" && /^(Inter|Cabinet Grotesk)( \w+)?$/.test(face.family),
);
const saved = new Map();
let css = "";
for (const { family, weight, style, range, url } of wanted) {
  if (!saved.has(url)) {
    const response = await page.request.get(url);
    if (!response.ok()) throw new Error(`Font not fetched: ${response.status()} ${url}`);
    const name = `font-${saved.size}.woff2`;
    writeFileSync(resolve(assets, name), await response.body());
    saved.set(url, name);
  }
  css += `@font-face { font-family: "${family}"; font-weight: ${weight}; font-style: ${style}; src: url("${saved.get(url)}") format("woff2");${range ? ` unicode-range: ${range};` : ""} }\n`;
}
writeFileSync(resolve(assets, "fonts.css"), css);

const logo = await page.locator("header:visible img").first().getAttribute("src");
const data = logo.startsWith("data:")
  ? Buffer.from(logo.split(",")[1], "base64")
  : await (await page.request.get(logo)).body();
writeFileSync(resolve(assets, "logo.png"), data);
// Artwork the sections use as it is.
const star = await page.locator(".sparkle img").first().getAttribute("src");
writeFileSync(resolve(assets, "star.png"), Buffer.from(star.split(",")[1], "base64"));
const markup = (selector) =>
  page.locator(selector).evaluateAll((found) => found.map((node) => node.outerHTML).join(""));
writeFileSync(resolve(assets, "graph.svg"), await markup(".graph svg"));
writeFileSync(resolve(assets, "platforms.svg"), await markup(".platformRow svg"));
// The fund partners' logos, in the order the original shows them.
const logos = await page
  .locator("#trust .strip > img")
  .evaluateAll((images) => images.map((image) => image.src));
for (const [index, source] of logos.entries()) {
  const bytes = Buffer.from(source.split(",")[1], "base64");
  writeFileSync(resolve(assets, `partner-${index}.webp`), bytes);
}
await page.close();

for (const width of WIDTHS) {
  const view = await openPage(browser, SOURCE, width);
  for (const section of SECTIONS) {
    const picture = await shoot(browser, view, SOURCE, width, section);
    writeFileSync(resolve(pictures, `${section.name}-${width}.png`), picture);
  }
  await view.close();
}
await browser.close();
console.log(
  `Saved ${saved.size} fonts, the logo, artwork and ${SECTIONS.length * WIDTHS.length} pictures`,
);
