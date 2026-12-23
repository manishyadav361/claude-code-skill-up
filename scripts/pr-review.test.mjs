import assert from "node:assert/strict";
import { test } from "node:test";
import { blockers, commentableLines, planReview, summarizeChecks } from "./pr-review.mjs";

const DIFF = `diff --git a/app/homes.py b/app/homes.py
--- a/app/homes.py
+++ b/app/homes.py
@@ -10,3 +10,4 @@ def rename():
 keep
-old
+new
+added
 keep
diff --git a/gone.ts b/gone.ts
--- a/gone.ts
+++ /dev/null
@@ -1,1 +0,0 @@
-bye
`;
const finding = {
  key: "owner-check",
  severity: "must",
  file: "app/homes.py",
  line: 11,
  title: "Any host can rename any home",
  body: "The owner is never checked.",
};
const EXPECTED = ["static", "api"];
const passed = (name) => ({ name: `check (${name})`, status: "completed", conclusion: "success" });
const ready = {
  state: "open",
  draft: false,
  behind: 0,
  mergeable: true,
  checks: { state: "passed", problems: [] },
  threads: [],
  reviewedHead: "abc",
  head: "abc",
};
const claudeThread = {
  id: "T1",
  key: "owner-check",
  severity: "must",
  isResolved: false,
  isClaude: true,
};

test("lists only lines a comment can sit on", () => {
  const lines = commentableLines(DIFF);
  assert.deepEqual([...lines.get("app/homes.py")], [10, 11, 12, 13]);
  assert.equal(lines.has("gone.ts"), false);
});

test("a removed line that starts with dashes is not mistaken for a file", () => {
  const lines = commentableLines(
    "--- a/x.sql\n+++ b/x.sql\n@@ -1,2 +1,2 @@\n--- old note\n+-- new note\n keep\n",
  );
  assert.deepEqual([...lines.get("x.sql")], [1, 2]);
});

test("puts a finding on its line, labelled and marked", () => {
  const { comments, outside } = planReview([finding], DIFF, []);
  assert.equal(comments[0].path, "app/homes.py");
  assert.equal(comments[0].line, 11);
  assert.match(comments[0].body, /^\*\*Claude review: Must fix\.\*\* Any host/);
  assert.match(comments[0].body, /<!-- tarry-review key=owner-check severity=must -->$/);
  assert.equal(outside.length, 0);
});

test("moves a finding outside the change to the summary", () => {
  const { comments, outside } = planReview([{ ...finding, line: 99 }], DIFF, []);
  assert.equal(comments.length, 0);
  assert.equal(outside.length, 1);
});

test("does not repeat a finding that already has an open thread", () => {
  assert.equal(planReview([finding], DIFF, [claudeThread]).comments.length, 0);
});

test("reports a resolved finding that came back", () => {
  const plan = planReview([finding], DIFF, [{ ...claudeThread, isResolved: true }]);
  assert.equal(plan.comments.length, 1);
  assert.deepEqual(plan.returned, ["owner-check"]);
});

test("refuses a finding with a missing or unknown part", () => {
  assert.throws(() => planReview([{ ...finding, severity: "huge" }], DIFF, []), /severity/);
  assert.throws(() => planReview([{ ...finding, key: "a b -->" }], DIFF, []), /key/);
  assert.throws(() => planReview([finding, finding], DIFF, []), /twice/);
});

test("no checks at all is not a pass", () => {
  assert.equal(summarizeChecks([], EXPECTED).state, "missing");
});

test("a skipped, running or absent check is not a pass", () => {
  const skipped = { ...passed("api"), conclusion: "skipped" };
  const running = { ...passed("api"), status: "in_progress", conclusion: null };
  assert.equal(summarizeChecks([passed("static"), skipped], EXPECTED).state, "failed");
  assert.equal(summarizeChecks([passed("static"), running], EXPECTED).state, "running");
  assert.equal(summarizeChecks([passed("static")], EXPECTED).state, "missing");
  assert.equal(summarizeChecks([passed("static"), passed("api")], EXPECTED).state, "passed");
});

test("a ready pull request has nothing in the way", () => {
  assert.deepEqual(blockers(ready), []);
});

test("each unmet condition blocks the merge", () => {
  const cases = [
    { state: "closed" },
    { draft: true },
    { behind: 2 },
    { mergeable: false },
    { mergeable: null },
    { checks: { state: "missing", problems: ["api"] } },
    { reviewedHead: "older" },
    { threads: [claudeThread] },
    { threads: [{ id: "T2", isClaude: false, isResolved: false }] },
  ];
  for (const change of cases) {
    assert.equal(blockers({ ...ready, ...change }).length, 1, JSON.stringify(change));
  }
});

test("an open suggestion does not block the merge", () => {
  assert.deepEqual(blockers({ ...ready, threads: [{ ...claudeThread, severity: "could" }] }), []);
});
