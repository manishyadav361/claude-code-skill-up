// Fails when code steps around the design system: raw colours, one-off sizes, names that don't
// exist, or a shared component without its stories and design notes.
import { existsSync, globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const DIALOGS = "No overlay token yet. Replace with one once a person has agreed it";
/** Agreed with a person. Each needs a reason, and one that is no longer needed fails the check. */
const EXCEPTIONS = [
  {
    file: "apps/web/src/lib/map.ts",
    text: /^#/,
    reason: "Map colours are the same in every theme",
  },
  {
    file: "apps/web/src/features/hosting/resize-photo.ts",
    text: /^#fff$/,
    reason: "JPEG has no transparency, so photos get a white backing",
  },
  ...[
    "home/components/AllPhotosDialog",
    "trips/components/CancelTrip",
    "hosting/components/CancelReservation",
  ].map((name) => ({
    file: `apps/web/src/features/${name}.tsx`,
    text: /^bg-black\//,
    reason: DIALOGS,
  })),
];

/** Components described by another component's design notes. */
const DESCRIBED_BY = { ButtonLink: "Button" };

const HOW_TO_FIX = "Use a design token, or ask for one: see .claude/skills/design-system/SKILL.md";
const THEMES = "packages/ui/src/themes";
const COLOR = "bg|text|border(?:-[trblxyse])?|ring|outline|divide|accent|fill|stroke|from|via|to";
const PALETTE =
  "white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\\d+";
const SIZES = "xs|sm|base|lg|xl|\\dxl";

const rules = [
  [/(?<=["'`[(\s:])#[0-9a-f]{3,8}\b/gi, "raw colour"],
  [/\b(?:rgba?|hsla?|oklch|oklab)\([^)]*\)/g, "raw colour"],
  [new RegExp(`\\b(?:${COLOR})-(?:${PALETTE})(?:/\\d+)?(?![\\w-])`, "g"), "raw colour"],
  [/\b(?:text|rounded|shadow|leading|tracking)-\[[^\]]*\]/g, "one-off size"],
  [new RegExp(`\\b(?:text|shadow)-(?:${SIZES})(?![\\w-])`, "g"), "size outside the design system"],
];

const files = globSync("{apps/web,packages/ui}/src/**/*.{ts,tsx,css}").filter(
  (file) => !file.startsWith(THEMES) && !file.includes("__tests__"),
);
const sources = new Map(files.map((file) => [file, readFileSync(file, "utf8")]));
const problems = [];
const usedExceptions = new Set();

function report(file, index, text, problem) {
  const exception = EXCEPTIONS.find((item) => item.file === file && item.text.test(text));
  if (exception) return usedExceptions.add(exception);
  const line = sources.get(file).slice(0, index).split("\n").length;
  problems.push(`${file}:${line} ${problem}: ${text}`);
}

for (const [file, source] of sources) {
  for (const [pattern, problem] of rules) {
    for (const match of source.matchAll(pattern)) report(file, match.index, match[0], problem);
  }
}

// Variables: every one used must be defined by the design system or by the app itself.
const defined = new Set();
for (const source of [readFileSync(`${THEMES}/tokens.css`, "utf8"), ...sources.values()]) {
  for (const [, name] of source.matchAll(/(--[\w-]+)["']?\s*[:,}]/g)) defined.add(name);
}
for (const [file, source] of sources) {
  for (const match of source.matchAll(/\((--[\w-]+)/g)) {
    if (!defined.has(match[1])) report(file, match.index, match[1], "no such variable");
  }
}

// Classes: Tailwind silently ignores a name it doesn't know, so ask it about each one.
const require = createRequire(pathToFileURL(join(process.cwd(), "apps/web/package.json")));
const { compile } = require("tailwindcss");
const theme = readFileSync(`${THEMES}/tailwind.css`, "utf8");
const css = readFileSync(require.resolve("tailwindcss/index.css"), "utf8");
const compiler = await compile(`${css}\n${theme}`);
const isReal = new Map();
let size = compiler.build([]).length;
function exists(name) {
  if (!isReal.has(name)) {
    const next = compiler.build([name]).length;
    isReal.set(name, next > size);
    size = next;
  }
  return isReal.get(name);
}
const styled = new RegExp(
  `(?<=["'\`\\s:])(?:${COLOR}|rounded(?:-[trbl]{1,2})?|shadow)-[a-z(][\\w()./-]*(?=["'\`\\s])`,
  "g",
);
for (const [file, source] of sources) {
  if (!file.endsWith(".tsx")) continue;
  for (const match of source.matchAll(styled)) {
    if (!exists(match[0])) report(file, match.index, match[0], "no such class, so it does nothing");
  }
}

// Shared components: each needs stories, design notes and an export.
const index = sources.get("packages/ui/src/index.ts");
for (const file of globSync("packages/ui/src/components/[A-Z]*.tsx")) {
  if (file.endsWith(".stories.tsx")) continue;
  const name = basename(file, ".tsx");
  if (!existsSync(join(dirname(file), `${name}.stories.tsx`)))
    problems.push(`${file} has no ${name}.stories.tsx`);
  if (!existsSync(`packages/ui/design/components/${DESCRIBED_BY[name] ?? name}/README.md`))
    problems.push(`${file} is not in the design system: run the sync-design skill`);
  if (!index.includes(`./components/${name}.tsx`))
    problems.push(`${file} is not exported from packages/ui/src/index.ts`);
}

for (const item of EXCEPTIONS) {
  if (!usedExceptions.has(item)) problems.push(`Exception no longer needed: ${item.file}`);
}

if (problems.length > 0) {
  console.error(`${problems.join("\n")}\n\n${HOW_TO_FIX}`);
  process.exit(1);
}
console.log(`Design check passed (${files.length} files, ${EXCEPTIONS.length} exceptions)`);
