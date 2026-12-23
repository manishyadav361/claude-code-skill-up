// Fails when docs mention a pnpm script or relative link that no longer exists.
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const { scripts } = JSON.parse(readFileSync("package.json", "utf8"));
const builtIn = new Set(["install", "add", "exec", "dlx"]);
const files = globSync(["*.md", "docs/**/*.md", "apps/*/*.md", ".claude/**/*.md"]);
const problems = [];

for (const file of files) {
  const text = readFileSync(file, "utf8");
  for (const [, name] of text.matchAll(/`pnpm ([a-z][\w:-]*)/g)) {
    if (!scripts[name] && !builtIn.has(name)) problems.push(`${file}: no script "pnpm ${name}"`);
  }
  for (const [, link] of text.matchAll(/\]\((?!https?:|#)([^)#]+)/g)) {
    if (!existsSync(resolve(dirname(file), link))) problems.push(`${file}: broken link ${link}`);
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Docs check passed (${files.length} files)`);
