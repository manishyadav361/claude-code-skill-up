// Tidies changed files and checks the design rules.
// As a Claude Code Stop hook it fixes what is safe and hands the rest back to Claude, once.
// With --staged, for .githooks/pre-commit, it only checks.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const isCommit = process.argv.includes("--staged");
const root = resolve(import.meta.dirname, "../..");
const run = (command, args, cwd = root) => spawnSync(command, args, { cwd, encoding: "utf8" });

function changedFiles() {
  const lists = isCommit
    ? [["diff", "--cached", "--name-only", "--diff-filter=d", "-z"]]
    : [
        ["diff", "HEAD", "--name-only", "--diff-filter=d", "-z"],
        ["ls-files", "--others", "--exclude-standard", "-z"],
      ];
  return lists
    .flatMap((args) => run("git", args).stdout?.split("\0") ?? [])
    .filter((file) => file && existsSync(resolve(root, file)));
}

function check(files) {
  const problems = [];
  const attempt = (command, args, cwd) => {
    const { status, stdout, stderr, error } = run(command, args, cwd);
    if (status !== 0) problems.push(error ? `${command}: ${error.message}` : stdout + stderr);
  };
  const web = files.filter((file) => /\.(m?[jt]sx?|cjs|css|jsonc?|md)$/.test(file));
  if (web.length > 0) {
    const quiet = ["--no-errors-on-unmatched", "--files-ignore-unknown=true", "--colors=off"];
    const fix = isCommit ? [] : ["--write"];
    attempt("node_modules/.bin/biome", ["check", ...fix, ...quiet, "--", ...web]);
  }
  const api = "apps/api/";
  const python = files
    .filter((file) => file.startsWith(api) && file.endsWith(".py"))
    .map((file) => file.slice(api.length));
  if (python.length > 0) {
    const ruff = resolve(root, api, ".venv/bin/ruff");
    const cwd = resolve(root, api);
    attempt(ruff, ["check", "--quiet", ...(isCommit ? [] : ["--fix"]), "--", ...python], cwd);
    attempt(ruff, ["format", "--quiet", ...(isCommit ? ["--check"] : []), "--", ...python], cwd);
  }
  if (files.some((file) => /^(apps\/web|packages\/ui)\//.test(file))) {
    attempt(process.execPath, ["scripts/check-design.mjs"]);
  }
  if (web.length > 0 || python.length > 0) {
    attempt(process.execPath, ["scripts/check-patterns.mjs"]);
  }
  return problems.join("\n").trim().slice(0, 8000);
}

function isSecondTry() {
  try {
    return JSON.parse(readFileSync(0, "utf8")).stop_hook_active === true;
  } catch {
    return false;
  }
}

const files = changedFiles();
const problems = files.length > 0 ? check(files) : "";
if (problems && isCommit) {
  console.error(`${problems}\n\nCommit stopped. "pnpm fix" repairs most style problems.`);
  process.exit(1);
}
if (problems && isSecondTry()) {
  // Asking again could loop, so tell the person instead.
  console.log(JSON.stringify({ systemMessage: `Checks still fail:\n${problems}` }));
} else if (problems) {
  console.error(`Fix these before finishing:\n${problems}`);
  process.exit(2);
}
