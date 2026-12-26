// Stops edits to files that are generated or copied from Claude's design system.
// Used as a PreToolUse hook for Edit and Write. Exit code 2 refuses the edit and shows the reason.
// It guards the editing tools only: a shell command can still write these paths, and CI catches the drift.
// sync-design copies the design files with its own step; if that step uses Edit or Write, this hook refuses it.
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

const root = process.env.CLAUDE_PROJECT_DIR ?? resolve(import.meta.dirname, "../..");
const PROTECTED = [
  ["packages/api-client/", "is generated: run pnpm api:generate"],
  [
    "packages/ui/design/",
    "is a copy of the design system: edit it in Claude, then run sync-design",
  ],
  ["packages/ui/src/themes/", "is built: run pnpm tokens:build"],
];

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
const path = input?.tool_input?.file_path;
if (!path) process.exit(0);

const file = relative(root, resolve(root, path)).split("\\").join("/");
const hit = PROTECTED.find(([prefix]) => file.startsWith(prefix));
if (hit) {
  console.error(`${file} ${hit[1]}. Change its source instead.`);
  process.exit(2);
}
