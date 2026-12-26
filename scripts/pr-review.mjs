// The exact parts of the review loop, through GitHub's own `gh` tool. See the pr-loop skill.
// `seen` comes from status, so a reply never covers a comment that arrived after it was read.
//   status <pr>                                            what is left before merging
//   post <pr> --head <commit> --findings <file> [--dry-run] one review, comments on their lines
//   reply <pr> <thread> --seen <id> --body <text>          answer a thread
//   answer <pr> --seen <time> --body <text>                answer the general comments
//   resolve <pr> <thread>                                  close one of Claude's own comments
//   merge <pr> --head <commit> [--method merge]            only after a person says yes
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const EXPECTED_CHECKS = ["static", "api", "contract", "stories", "e2e"];
const LABELS = { must: "Must fix", should: "Should fix", could: "Could improve" };
const MARK = /<!-- tarry-review key=([a-z0-9-]+) severity=(must|should|could) -->\s*$/;
const REPLY_MARK = /<!-- tarry-review seen=(\S+) -->\s*$/;
const REVIEW_MARK = /<!-- tarry-review head=([0-9a-f]{40}) outside=(\d+) -->\s*$/;
const RANK = ["could", "should", "must"];
const SECRET = /gh[pousr]_\w{20}|github_pat_|AKIA[0-9A-Z]{16}|PRIVATE KEY|\bsk-[\w-]{20}/;

/** The lines of the new version that GitHub accepts a comment on. */
export function commentableLines(diff) {
  const files = new Map();
  let lines;
  let next = 0;
  let oldLeft = 0;
  let newLeft = 0;
  for (const text of diff.split("\n")) {
    if (oldLeft > 0 || newLeft > 0) {
      if (text.startsWith("\\")) continue;
      if (!text.startsWith("+")) oldLeft -= 1;
      if (!text.startsWith("-")) {
        newLeft -= 1;
        lines?.add(next);
        next += 1;
      }
      continue;
    }
    if (text.startsWith("+++ ")) {
      const path = text
        .slice(4)
        .replace(/^"?b\//, "")
        .replace(/"?\t?$/, "");
      lines = path === "/dev/null" ? undefined : new Set();
      if (lines) files.set(path, lines);
    }
    const hunk = text.match(/^@@ -\d+(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/);
    if (hunk) {
      oldLeft = Number(hunk[1] ?? 1);
      next = Number(hunk[2]);
      newLeft = Number(hunk[3] ?? 1);
    }
  }
  return files;
}

function checkFinding({ key, severity, file, line, title, body }) {
  if (!/^[a-z0-9-]+$/.test(key ?? ""))
    throw new Error(`Use a short key such as owner-check: ${key}`);
  if (!Object.hasOwn(LABELS, severity)) throw new Error(`Unknown severity in ${key}: ${severity}`);
  if (!file || !Number.isInteger(line) || !title || !body)
    throw new Error(`${key} needs a file, line, title and body`);
  if (SECRET.test(title + body)) throw new Error(`${key} quotes a secret. Tell the person in chat`);
}

/** Sorts findings into line comments, summary items and ones already being discussed. */
export function planReview(findings, diff, threads) {
  const lines = commentableLines(diff);
  const plan = { comments: [], outside: [], waiting: [], returned: [] };
  const seen = new Set();
  for (const finding of findings) {
    checkFinding(finding);
    const { key, severity, file, line, title, body } = finding;
    if (seen.has(key)) throw new Error(`${key} is listed twice`);
    seen.add(key);
    const earlier = threads.filter((thread) => thread.isClaude && thread.key === key);
    const open = earlier.filter((thread) => !thread.isResolved);
    if (open.some((thread) => RANK.indexOf(thread.severity) >= RANK.indexOf(severity))) {
      plan.waiting.push(key);
      continue;
    }
    if (earlier.length > open.length) plan.returned.push(key);
    if (lines.get(file)?.has(line)) {
      const mark = `<!-- tarry-review key=${key} severity=${severity} -->`;
      const text = `**Claude review: ${LABELS[severity]}.** ${title}\n\n${body}\n\n${mark}`;
      plan.comments.push({ path: file, line, side: "RIGHT", body: text });
    } else {
      plan.outside.push(finding);
    }
  }
  return plan;
}

export function summarizeChecks(runs, expected = EXPECTED_CHECKS) {
  const problems = [];
  const states = expected.map((task) => {
    const run = runs.find(({ name }) => name === `check (${task})`);
    let state = "passed";
    if (!run) state = "missing";
    else if (run.status !== "completed") state = "running";
    else if (run.conclusion !== "success") state = "failed";
    if (state !== "passed") problems.push(`${task}: ${state}`);
    return state;
  });
  const state = ["failed", "missing", "running"].find((name) => states.includes(name)) ?? "passed";
  return { state, problems };
}

/** Everything that stands between a pull request and merging. */
export function blockers(pr) {
  const left = [];
  if (pr.state !== "open") left.push(`The pull request is ${pr.state}`);
  if (pr.draft) left.push("It is still a draft");
  if (pr.behind > 0) left.push(`It is ${pr.behind} commits behind its base`);
  if (pr.mergeable === false) left.push("It conflicts with its base");
  if (pr.mergeable === null) left.push("GitHub is still working out whether it can merge");
  if (pr.checks.state !== "passed") left.push(`Checks: ${pr.checks.problems.join(", ")}`);
  if (pr.reviewedHead !== pr.head) left.push("The latest commit has not been reviewed");
  if (pr.outside > 0) left.push(`${pr.outside} problems in the last review's summary`);
  for (const thread of pr.threads) {
    // Someone may reply after Claude resolved its own thread. People's resolved threads are done.
    if (thread.isResolved && !thread.isClaude) continue;
    if (thread.isClaude && !thread.isResolved && thread.severity !== "could")
      left.push(`Open: ${thread.key}`);
    if (!thread.isAnswered) left.push(`Unanswered comment: ${thread.id}`);
  }
  for (const name of pr.changesRequestedBy) left.push(`${name} asked for changes`);
  for (const { author } of pr.unanswered) left.push(`Unanswered general comment by ${author}`);
  return left;
}

// Anyone can copy a hidden mark, so the author has to match too.
const isByClaude = (author, body, me) =>
  author === me && (MARK.test(body) || REVIEW_MARK.test(body) || REPLY_MARK.test(body));

export function describeThreads(nodes, me) {
  return nodes.map(({ id, isResolved, path, line, comments }) => {
    if (comments.pageInfo.hasNextPage) throw new Error(`Thread ${id} is too long. Read it by hand`);
    const all = comments.nodes.map(({ author, body, databaseId }) => ({
      id: databaseId,
      author: author?.login ?? "deleted account",
      text: body,
    }));
    const [first] = all;
    const isClaudes = ({ author, text }) => isByClaude(author, text, me);
    const seen = all.filter(isClaudes).map(({ text }) => Number(text.match(REPLY_MARK)?.[1] ?? 0));
    const fromPeople = all.filter((comment) => !isClaudes(comment));
    const mark = isByClaude(first.author, first.text, me) ? first.text.match(MARK) : null;
    return {
      id,
      commentId: first.id,
      seen: all.at(-1).id,
      isClaude: mark !== null,
      key: mark?.[1],
      severity: mark?.[2],
      isResolved,
      isAnswered: fromPeople.every((comment) => comment.id <= Math.max(0, ...seen)),
      where: `${path}:${line ?? "older line"}`,
      comments: all.map(({ author, text }) => ({ author, text })),
    };
  });
}

/** What people said outside the line comments. Reviews arrive oldest first. */
export function describeConversation(reviews, comments, me) {
  const verdicts = new Map();
  for (const { user, state } of reviews) {
    if (user && ["CHANGES_REQUESTED", "APPROVED", "DISMISSED"].includes(state))
      verdicts.set(user.login, state);
  }
  const all = [...reviews, ...comments]
    .filter(({ body }) => body)
    .map(({ user, body, submitted_at, created_at }) => ({
      author: user?.login ?? "deleted account",
      isBot: user?.type === "Bot",
      text: body,
      at: submitted_at ?? created_at,
    }));
  // Times such as 2026-01-31T10:00:00Z sort correctly as text.
  const seen = all
    .filter(({ author }) => author === me)
    .map(({ text }) => text.match(REPLY_MARK)?.[1] ?? "")
    .sort()
    .at(-1);
  const waiting = all.filter(
    ({ author, isBot, text, at }) => !isBot && !isByClaude(author, text, me) && at > (seen ?? ""),
  );
  return {
    changesRequestedBy: [...verdicts].filter(([, v]) => v === "CHANGES_REQUESTED").map(([n]) => n),
    unanswered: waiting.map(({ author, text }) => ({ author, text })),
    seen: all
      .map(({ at }) => at)
      .sort()
      .at(-1),
  };
}

/** What the newest review by Claude recorded. Reviews arrive oldest first. */
export function readLastReview(reviews, me) {
  const last = reviews.findLast(({ user, body }) => user?.login === me && REVIEW_MARK.test(body));
  const [, reviewedHead, outside] = last?.body.match(REVIEW_MARK) ?? [];
  return { reviewedHead, outside: Number(outside ?? 0), lastReview: last?.body };
}

/** Threads are read up to a comment's id, the general conversation up to a time. */
export function checkSeen(command, seen) {
  const shape = command === "reply" ? /^\d+$/ : /^\d{4}-\d\d-\d\dT[\d:]+Z$/;
  if (!shape.test(seen ?? "")) {
    const kind = command === "reply" ? "the thread's id" : "the conversation's time";
    throw new Error(`Give --seen, ${kind} from status`);
  }
}

export function checkResolvable({ isClaude, isAnswered }) {
  if (!isClaude) throw new Error("A person wrote this comment, so they resolve it");
  if (!isAnswered) throw new Error("Someone replied here. Answer them first");
}

const run = (args, input) =>
  execFileSync("gh", args, {
    encoding: "utf8",
    input,
    maxBuffer: 64 * 1024 * 1024,
    stdio: ["pipe", "pipe", "pipe"],
  });
const api = (path, method = "GET", body) =>
  JSON.parse(
    run(
      ["api", path, "--method", method, ...(body ? ["--input", "-"] : [])],
      body && JSON.stringify(body),
    ),
  );
const pages = (path) => JSON.parse(run(["api", path, "--paginate", "--slurp"])).flat();

/**
 * Line comment threads from REST, with resolved state from the cloud route.
 * GraphQL is blocked in cloud sessions, so this groups replies under their first comment.
 */
export function threadNodes(comments, resolvedThreads) {
  const resolved = new Set(
    resolvedThreads.filter(({ resolved }) => resolved).flatMap(({ comment_ids }) => comment_ids),
  );
  const roots = comments.filter(({ in_reply_to_id }) => !in_reply_to_id);
  return roots.map((root) => {
    const replies = comments
      .filter(({ in_reply_to_id }) => in_reply_to_id === root.id)
      .sort((x, y) => x.id - y.id);
    const all = [root, ...replies].map((c) => ({
      databaseId: c.id,
      body: c.body,
      author: { login: c.user?.login ?? null },
    }));
    return {
      id: String(root.id),
      isResolved: resolved.has(root.id),
      path: root.path,
      line: root.line ?? null,
      comments: { pageInfo: { hasNextPage: false }, nodes: all },
    };
  });
}

function readThreads(repo, number) {
  const me = api("user").login;
  const comments = pages(`repos/${repo}/pulls/${number}/comments?per_page=100`);
  const resolvedThreads = pages(`repos/${repo}/pulls/${number}/ccr/review_threads`);
  const nodes = threadNodes(comments, resolvedThreads);
  return { me, threads: describeThreads(nodes, me) };
}

function readPr(number) {
  // `gh repo view` uses GraphQL, which cloud sessions cannot reach, so read the remote instead.
  const remote = execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8" }).trim();
  const repo = remote.match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1];
  if (!repo) throw new Error(`Cannot read owner/repo from origin: ${remote}`);
  const pr = api(`repos/${repo}/pulls/${number}`);
  const { me, threads } = readThreads(repo, number);
  const reviews = pages(`repos/${repo}/pulls/${number}/reviews?per_page=100`);
  const comments = pages(`repos/${repo}/issues/${number}/comments?per_page=100`);
  const runs = api(`repos/${repo}/commits/${pr.head.sha}/check-runs?per_page=100`).check_runs;
  const newest = runs
    .filter(({ app }) => app.slug === "github-actions")
    .sort((a, b) => b.id - a.id);
  return {
    repo,
    number,
    title: pr.title,
    state: pr.merged ? "merged" : pr.state,
    draft: pr.draft,
    fromFork: pr.head.repo?.full_name !== repo,
    branch: pr.head.ref,
    base: pr.base.ref,
    head: pr.head.sha,
    behind: api(`repos/${repo}/compare/${encodeURIComponent(pr.base.ref)}...${pr.head.sha}`)
      .behind_by,
    mergeable: pr.mergeable,
    checks: summarizeChecks(newest),
    ...readLastReview(reviews, me),
    ...describeConversation(reviews, comments, me),
    threads,
  };
}

export function reviewBody(head, outside, total) {
  const urgent = outside.filter(({ severity }) => severity !== "could").length;
  const items = outside.map(
    ({ key, severity, file, line, title, body }) =>
      `- **${LABELS[severity]}.** ${title} (\`${file}:${line}\`) <!-- key=${key} -->\n  ${body}`,
  );
  return [
    `**Claude review** of ${head.slice(0, 7)}: ${total === 0 ? "no problems found." : `${total} to look at.`}`,
    ...(items.length > 0 ? ["Outside the changed lines:", items.join("\n")] : []),
    `<!-- tarry-review head=${head} outside=${urgent} -->`,
  ].join("\n\n");
}

function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      head: { type: "string" },
      findings: { type: "string" },
      body: { type: "string" },
      seen: { type: "string" },
      method: { type: "string", default: "squash" },
      "dry-run": { type: "boolean", default: false },
    },
  });
  const [command, prText, threadId] = positionals;
  const number = Number(prText);
  if (!Number.isInteger(number) || number < 1) throw new Error("Give the pull request's number");
  const pr = readPr(number);
  const sameHead = () => {
    if (values.head !== pr.head) throw new Error(`The latest commit is ${pr.head}. Look again`);
  };
  const thread = () => {
    const found = pr.threads.find(({ id }) => id === threadId);
    if (!found) throw new Error(`No thread ${threadId} on this pull request`);
    return found;
  };

  if (command === "status") {
    console.log(JSON.stringify({ ...pr, blockers: blockers(pr) }, null, 2));
  } else if (command === "post") {
    sameHead();
    const findings = JSON.parse(readFileSync(values.findings, "utf8"));
    const plan = planReview(findings, run(["pr", "diff", prText]), pr.threads);
    const body = reviewBody(pr.head, plan.outside, findings.length);
    if (!values["dry-run"]) {
      const review = { commit_id: pr.head, event: "COMMENT", body, comments: plan.comments };
      api(`repos/${pr.repo}/pulls/${number}/reviews`, "POST", review);
    }
    const { comments, outside, waiting, returned } = plan;
    const shown = values["dry-run"] ? { body, comments } : { posted: comments.length };
    console.log(JSON.stringify({ ...shown, outside: outside.length, waiting, returned }, null, 2));
  } else if (command === "reply" || command === "answer") {
    if (!values.body || SECRET.test(values.body)) throw new Error("Give a reply without secrets");
    checkSeen(command, values.seen);
    const body = `**Claude:** ${values.body}\n\n<!-- tarry-review seen=${values.seen} -->`;
    const path =
      command === "reply"
        ? `repos/${pr.repo}/pulls/${number}/comments/${thread().commentId}/replies`
        : `repos/${pr.repo}/issues/${number}/comments`;
    api(path, "POST", { body });
    console.log("Sent");
  } else if (command === "resolve") {
    checkResolvable(thread());
    api(`repos/${pr.repo}/pulls/${number}/ccr/comments/${thread().commentId}/resolve`, "POST");
    console.log("Resolved");
  } else if (command === "merge") {
    sameHead();
    if (!["squash", "merge"].includes(values.method)) throw new Error("Use squash or merge");
    const left = blockers(pr);
    if (left.length > 0) throw new Error(`Not ready:\n- ${left.join("\n- ")}`);
    const merged = api(`repos/${pr.repo}/pulls/${number}/merge`, "PUT", {
      sha: pr.head,
      merge_method: values.method,
    });
    console.log(`Merged as ${merged.sha}`);
  } else {
    throw new Error("Use status, post, reply, answer, resolve or merge");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    main();
  } catch (error) {
    console.error(error.stderr || error.message);
    process.exit(1);
  }
}
