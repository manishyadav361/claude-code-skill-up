// Pictures for a pull request: each page on desktop and phone, in light and dark.
//   pnpm pr:shots /search "/hosting/calendar" --as "Anu Thomas"   saves to .pr/shots
//   add --commit to also store them on the local pr-assets branch and print the Markdown
// Only visits this computer, signed in as a made-up person. Never pushes.
import { execFileSync } from "node:child_process";
import { globSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const APP = "http://localhost:3000";
const FOLDER = ".pr/shots";
const BRANCH = "refs/heads/pr-assets";

const { positionals: paths, values } = parseArgs({
  allowPositionals: true,
  options: { as: { type: "string", default: "Asha Rao" }, commit: { type: "boolean" } },
});
if (paths.length === 0 || paths.some((path) => !path.startsWith("/"))) {
  console.error('Name the pages to picture, such as: pnpm pr:shots /search --as "Asha Rao"');
  process.exit(1);
}

if (!(await fetch(APP).catch(() => null))?.ok) {
  console.error("Start the app first: pnpm dev");
  process.exit(1);
}

const require = createRequire(resolve("apps/web/package.json"));
const { chromium, devices } = require("@playwright/test");
const sizes = { desktop: { viewport: { width: 1280, height: 800 } }, phone: devices["Pixel 7"] };
const nameOf = (path) => path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "home";

rmSync(FOLDER, { recursive: true, force: true });
mkdirSync(FOLDER, { recursive: true });
const browser = await chromium.launch();
try {
  await Promise.all(
    Object.entries(sizes).flatMap(([size, device]) =>
      ["light", "dark"].map(async (colorScheme) => {
        const context = await browser.newContext({ ...device, colorScheme });
        const page = await context.newPage();
        page.setDefaultTimeout(15_000);
        for (const path of paths) {
          await page.goto(APP + path);
          // The way to sign-in can arrive after the page itself.
          await page.waitForLoadState("networkidle");
          if (new URL(page.url()).pathname === "/sign-in" && path !== "/sign-in") {
            await page.getByRole("button", { name: values.as }).click();
            await page.waitForURL((url) => url.pathname !== "/sign-in");
            // A fresh load finishes only when every part of the page has arrived.
            await page.goto(APP + path);
          }
          await page.waitForLoadState("networkidle");
          if (new URL(page.url()).pathname === "/sign-in" && path !== "/sign-in")
            throw new Error(`${path} still asks ${values.as} to sign in`);
          // The badge Next.js shows while developing.
          await page.addStyleTag({ content: "nextjs-portal { display: none }" });
          await page.screenshot({
            path: join(FOLDER, `${nameOf(path)}-${size}-${colorScheme}.png`),
          });
        }
      }),
    ),
  );
} finally {
  await browser.close();
}
const shots = globSync(`${FOLDER}/*.png`).sort();
console.log(shots.join("\n"));

if (values.commit) {
  const env = { ...process.env, GIT_INDEX_FILE: resolve(".git/pr-assets-index") };
  const git = (...args) =>
    execFileSync("git", args, {
      env,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  const parent = (() => {
    try {
      return git("rev-parse", "--verify", BRANCH);
    } catch {
      return undefined;
    }
  })();
  const change = nameOf(git("branch", "--show-current"));
  // Builds the commit beside the working folder, so no files or branches are switched.
  git("read-tree", ...(parent ? [parent] : ["--empty"]));
  for (const shot of shots) {
    const blob = git("hash-object", "-w", shot);
    const name = `${change}/${shot.split("/").at(-1)}`;
    git("update-index", "--add", "--cacheinfo", `100644,${blob},${name}`);
  }
  const from = parent ? ["-p", parent] : [];
  const commit = git("commit-tree", git("write-tree"), ...from, "-m", `Pictures for ${change}`);
  git("update-ref", BRANCH, commit);
  const repo = git("remote", "get-url", "origin")
    .replace(/^git@github\.com:/, "https://github.com/")
    .replace(/\.git$/, "");
  const link = (path, size, scheme) =>
    `![${path}, ${size}, ${scheme}](${repo}/blob/${commit}/${change}/${nameOf(path)}-${size}-${scheme}.png?raw=true)`;
  console.log("\n| Page | Desktop | Phone, dark |\n| --- | --- | --- |");
  for (const path of paths)
    console.log(
      `| \`${path}\` | ${link(path, "desktop", "light")} | ${link(path, "phone", "dark")} |`,
    );
  console.log("\nStored on the local pr-assets branch. Ask before: git push origin pr-assets");
}
