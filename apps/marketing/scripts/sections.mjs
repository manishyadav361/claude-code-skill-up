export const SOURCE = "https://www.kodonorth.com/?view=individual";
export const WIDTHS = [390, 810, 1440];
/**
 * Parts that are built so far. Each selector matches both the original and our copy. With `hover`,
 * the pointer rests on that element first, so the end of its movement is compared.
 */
export const SECTIONS = [
  { name: "header", selector: "header" },
  { name: "hero", selector: "main > section:first-of-type" },
  { name: "hero-hover", selector: "main > section:first-of-type", hover: ".heroart" },
  { name: "calculator", selector: "#calculator" },
  { name: "footer", selector: "footer" },
];
/** Share of pixels that may differ in one section. */
export const ALLOWED = 0.001;
