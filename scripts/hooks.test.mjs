import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { test } from "node:test";

const root = resolve(import.meta.dirname, "..");
const guard = resolve(root, ".claude/hooks/protect-files.mjs");
const setup = resolve(root, ".claude/hooks/session-start.mjs");

function refuses(file_path) {
  const result = spawnSync("node", [guard], {
    input: JSON.stringify({ tool_input: { file_path } }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: root },
    encoding: "utf8",
  });
  return result.status;
}

test("protect-files refuses generated and copied paths", () => {
  assert.equal(refuses(resolve(root, "packages/api-client/src/index.ts")), 2);
  assert.equal(refuses(resolve(root, "packages/ui/design/project/components/bundle.css")), 2);
  assert.equal(refuses(resolve(root, "packages/ui/src/themes/components.css")), 2);
});

test("protect-files allows ordinary source and paths outside the root", () => {
  assert.equal(refuses(resolve(root, "apps/web/src/app/page.tsx")), 0);
  assert.equal(refuses("/tmp/elsewhere/packages/api-client/x.ts"), 0);
});

test("protect-files accepts a relative path inside the root", () => {
  assert.equal(refuses("packages/api-client/src/index.ts"), 2);
});

test("protect-files lets unreadable input through", () => {
  const result = spawnSync("node", [guard], { input: "not json", encoding: "utf8" });
  assert.equal(result.status, 0);
});

test("session-start does nothing outside cloud sessions", () => {
  const env = { ...process.env };
  delete env.CLAUDE_CODE_REMOTE;
  const result = spawnSync("node", [setup], { env, encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout, "");
});
