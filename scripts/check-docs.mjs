// Fails when docs mention a pnpm script or link that no longer exists, or when docs/features leaves
// out something the app has.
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

// The feature map must name every operation, page, setting and error code.
const map = globSync("docs/features/*.md")
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
const { paths } = JSON.parse(readFileSync("packages/api-client/openapi.json", "utf8"));
const operations = Object.values(paths).flatMap((path) =>
  Object.values(path).map((operation) => operation.operationId),
);
const pages = globSync("apps/web/src/app/**/{page.tsx,route.ts}").map(
  (file) => `/${dirname(file).replace(/^apps\/web\/src\/app\/?/, "")}`,
);
const examples = globSync("apps/*/.env.example").map((file) => readFileSync(file, "utf8"));
const settings = examples.flatMap((text) =>
  [...text.matchAll(/^([A-Z_]+)=/gm)].map(([, name]) => name),
);
const config = readFileSync("apps/api/app/core/config.py", "utf8");
for (const [, name] of config.matchAll(/^ {4}([a-z_]+): /gm)) settings.push(name.toUpperCase());
const errors = globSync("apps/api/app/**/*.py").flatMap((file) =>
  [...readFileSync(file, "utf8").matchAll(/Error\(\s*\d{3},\s*"([a-z_]+)"/g)].map(
    ([, code]) => code,
  ),
);
for (const [kind, names] of Object.entries({
  operation: operations,
  page: pages,
  setting: settings,
  "error code": errors,
})) {
  for (const name of new Set(names)) {
    if (!map.includes(`\`${name}\``))
      problems.push(
        `docs/features: ${kind} \`${name}\` is missing. Use the update-feature-map skill`,
      );
  }
}
// Tests named as proof must exist.
const tests = globSync("apps/api/tests/*.py")
  .map((file) => readFileSync(file, "utf8"))
  .join("\n");
for (const [name] of map.matchAll(/\btest_\w+/g)) {
  if (!tests.includes(`def ${name}(`)) problems.push(`docs/features: no test called ${name}`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Docs check passed (${files.length} files)`);
