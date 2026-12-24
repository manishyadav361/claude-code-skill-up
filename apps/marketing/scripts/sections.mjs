export const SOURCE = "https://www.kodonorth.com/?view=individual";
export const WIDTHS = [390, 810, 1440];
/**
 * Parts that are built so far. Each selector matches both the original and our copy. With `hover`,
 * the pointer rests on that element first, so the end of its movement is compared. With `motion`,
 * the picture is taken without reduced motion. With `click`, that element is clicked first.
 */
export const SECTIONS = [
  { name: "header", selector: "header" },
  { name: "hero", selector: "main > section:first-of-type" },
  { name: "hero-hover", selector: "main > section:first-of-type", hover: ".heroart" },
  { name: "calculator", selector: "#calculator" },
  { name: "invest", selector: "#product" },
  // With reduced motion the demo shows the whole conversation at once.
  { name: "demo", selector: "#ai" },
  { name: "demo-playing", selector: "#ai", motion: true },
  { name: "trust", selector: "#trust" },
  { name: "trust-moving", selector: "#trust", motion: true },
  { name: "signup", selector: "#early-access" },
  { name: "questions", selector: "#faq" },
  { name: "questions-open", selector: "#faq", click: "#faq summary" },
  { name: "footer", selector: "footer" },
];
/** Share of pixels that may differ in one section. */
export const ALLOWED = 0.001;
/**
 * Flaws of the original that the copy fixes. The same rule is applied to the original before it
 * is pictured, so everything around the fix is still compared. List each one in the README.
 */
export const FIXES = `@container knIndividual (max-width: 760px) {
  #trust .trustcards > div > span { grid-row: 1 / 3; margin-bottom: 0 !important; }
}`;
