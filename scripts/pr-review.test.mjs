import assert from "node:assert/strict";
import { test } from "node:test";
import {
  blockers,
  checkResolvable,
  checkSeen,
  commentableLines,
  describeConversation,
  describeThreads,
  planReview,
  readLastReview,
  reviewBody,
  summarizeChecks,
  threadNodes,
} from "./pr-review.mjs";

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
  changesRequestedBy: [],
  unanswered: [],
  reviewedHead: "abc",
  head: "abc",
};
const claudeThread = {
  id: "T1",
  key: "owner-check",
  severity: "must",
  isResolved: false,
  isClaude: true,
  isAnswered: true,
};
const MARKED = "**Claude review**\n\n<!-- tarry-review key=owner-check severity=must -->";
const replyTo = (seen) => `**Claude:** Fixed\n\n<!-- tarry-review seen=${seen} -->`;
const thread = (...comments) => ({
  id: "T1",
  isResolved: false,
  path: "a.ts",
  line: 1,
  comments: {
    pageInfo: { hasNextPage: false },
    nodes: comments.map(([login, body], index) => ({
      databaseId: index + 1,
      body,
      author: { login },
    })),
  },
});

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
    { threads: [{ ...claudeThread, severity: "could", isAnswered: false }] },
    { threads: [{ ...claudeThread, isResolved: true, isAnswered: false }] },
    { outside: 1 },
    { changesRequestedBy: ["asha"] },
    { unanswered: [{ author: "asha", text: "Wait for me" }] },
  ];
  for (const change of cases) {
    assert.equal(blockers({ ...ready, ...change }).length, 1, JSON.stringify(change));
  }
});

test("an open suggestion does not block the merge", () => {
  assert.deepEqual(blockers({ ...ready, threads: [{ ...claudeThread, severity: "could" }] }), []);
});

test("posts again when an open finding becomes more serious", () => {
  const open = { ...claudeThread, severity: "could" };
  assert.equal(planReview([finding], DIFF, [open]).comments.length, 1);
  assert.equal(planReview([finding], DIFF, [open, claudeThread]).comments.length, 0);
});

test("a thread is Claude's only with the mark and the same author", () => {
  const isClaude = (...comment) => describeThreads([thread(comment)], "me")[0].isClaude;
  assert.equal(isClaude("me", MARKED), true);
  assert.equal(isClaude("someone", MARKED), false);
  assert.equal(isClaude("me", "My own comment"), false);
});

test("a person who writes last is waiting for an answer, whoever began", () => {
  const isAnswered = (...comments) => describeThreads([thread(...comments)], "me")[0].isAnswered;
  assert.equal(isAnswered(["me", MARKED]), true);
  assert.equal(isAnswered(["me", MARKED], ["asha", "This is wrong"]), false);
  assert.equal(isAnswered(["me", MARKED], ["me", "Please do this"]), false);
  assert.equal(isAnswered(["asha", "Why?"], ["me", replyTo(1)]), true);
  assert.equal(isAnswered(["asha", "Why?"], ["asha", replyTo(1)]), false);
});

test("shows every comment in a thread", () => {
  const [{ comments }] = describeThreads([thread(["me", MARKED], ["asha", "Wrong"])], "me");
  assert.deepEqual(comments.at(-1), { author: "asha", text: "Wrong" });
});

const review = (login, state, body = "", submitted_at = "2026-01-02") => ({
  user: { login, type: "User" },
  state,
  body,
  submitted_at,
});
const comment = (login, body, created_at, type = "User") => ({
  user: { login, type },
  body,
  created_at,
});

test("a request for changes stands until that person approves", () => {
  const by = (...reviews) => describeConversation(reviews, [], "me").changesRequestedBy;
  assert.deepEqual(by(review("asha", "CHANGES_REQUESTED")), ["asha"]);
  assert.deepEqual(by(review("asha", "CHANGES_REQUESTED"), review("asha", "COMMENTED")), ["asha"]);
  assert.deepEqual(by(review("asha", "CHANGES_REQUESTED"), review("asha", "APPROVED")), []);
});

test("people's general comments wait for an answer, bots' do not", () => {
  const { unanswered } = describeConversation(
    [review("asha", "COMMENTED", "Is this safe?", "2026-01-05")],
    [
      comment("ravi", "Old question", "2026-01-01"),
      comment("me", replyTo("2026-01-01"), "2026-01-03"),
      comment("robot", "Skipped", "2026-01-06", "Bot"),
    ],
    "me",
  );
  assert.deepEqual(unanswered, [{ author: "asha", text: "Is this safe?" }]);
});

test("a reply does not cover a comment that arrived after it was read", () => {
  const late = [
    ["asha", "Why?"],
    ["asha", "Don't merge yet"],
    ["me", replyTo(1)],
  ];
  assert.equal(describeThreads([thread(...late)], "me")[0].isAnswered, false);
  const { unanswered } = describeConversation(
    [],
    [
      comment("asha", "Why?", "2026-01-01"),
      comment("asha", "Don't merge yet", "2026-01-02"),
      comment("me", replyTo("2026-01-01"), "2026-01-03"),
    ],
    "me",
  );
  assert.deepEqual(unanswered, [{ author: "asha", text: "Don't merge yet" }]);
});

test("only an answered thread that Claude began can be resolved", () => {
  assert.doesNotThrow(() => checkResolvable(claudeThread));
  assert.throws(() => checkResolvable({ ...claudeThread, isClaude: false }), /person/);
  assert.throws(() => checkResolvable({ ...claudeThread, isAnswered: false }), /Answer/);
});

test("the newest review's count of outside problems is read back", () => {
  const could = { ...finding, key: "small", severity: "could" };
  const older = review("me", "COMMENTED", reviewBody("a".repeat(40), [], 0));
  const newer = review("me", "COMMENTED", reviewBody("b".repeat(40), [finding, could], 2));
  const copied = review("asha", "COMMENTED", reviewBody("c".repeat(40), [], 0));
  const last = readLastReview([older, newer, copied], "me");
  assert.equal(last.reviewedHead, "b".repeat(40));
  assert.equal(last.outside, 1);
  assert.match(last.lastReview, /key=owner-check/);
});

test("a thread someone else began and resolved does not block", () => {
  const theirs = { id: "T2", isClaude: false, isResolved: true, isAnswered: false };
  assert.deepEqual(blockers({ ...ready, threads: [theirs] }), []);
});

test("each kind of reply takes only its own marker", () => {
  const time = "2026-12-23T16:33:37Z";
  assert.doesNotThrow(() => checkSeen("reply", "5035483009"));
  assert.doesNotThrow(() => checkSeen("answer", time));
  assert.throws(() => checkSeen("reply", time), /--seen/);
  assert.throws(() => checkSeen("answer", "5035483009"), /--seen/);
  assert.throws(() => checkSeen("answer", undefined), /--seen/);
});

test("groups replies under their first comment, with resolved state from the cloud route", () => {
  const comments = [
    {
      id: 11,
      in_reply_to_id: undefined,
      path: "a.ts",
      line: 4,
      body: "first",
      user: { login: "bot" },
    },
    { id: 13, in_reply_to_id: 11, body: "later", user: { login: "me" } },
    {
      id: 12,
      in_reply_to_id: undefined,
      path: "b.ts",
      line: 9,
      body: "two",
      user: { login: "bot" },
    },
  ];
  const nodes = threadNodes(comments, [
    { resolved: true, comment_ids: [11, 13] },
    { resolved: false, comment_ids: [12] },
  ]);
  assert.equal(nodes.length, 2);
  assert.equal(nodes[0].id, "11");
  assert.equal(nodes[0].isResolved, true);
  assert.deepEqual(
    nodes[0].comments.nodes.map(({ databaseId }) => databaseId),
    [11, 13],
  );
  assert.equal(nodes[1].isResolved, false);
  assert.equal(nodes[1].path, "b.ts");
});
