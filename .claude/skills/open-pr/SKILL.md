---

name: open-pr
description: Prepare and open a Tarry pull request, covering branch and commit names, self-review, screenshots and the description. Use when asked to branch, commit, self-review, or open a PR.
---

A person approves every commit message, push and PR. A person merges. Never force-push or skip hooks.

## 1. Branch

`<type>/<short-slug>` from an up-to-date `main`, such as `feat/wishlists`. Types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`.
One change per branch. Aim for under 400 changed lines, leaving out generated files. For more, stack branches and say what each builds on.

## 2. Self-review

Read `git diff main...HEAD` from start to end as if someone else wrote it. Fix what you find, then confirm:

- [ ] One change, with no leftovers, debug output or unrelated edits
- [ ] `pnpm verify` passes, plus `pnpm e2e` for a changed journey and `pnpm storybook:test` for shared UI
- [ ] New behaviour has a test, including the refused and failed cases
- [ ] API changed: `pnpm api:generate` was run. Tables changed: the `add-migration` skill was followed
- [ ] Behaviour, conditions or limits changed: run `update-feature-map`
- [ ] Something surprised you: run `record-issue`
- [ ] No secrets, real people's details or local paths

Report failures plainly. Never tick a box you didn't check.

## 3. Commit

```
<type>(<scope>): <what changes, as an instruction, under 72 characters>

<why, and anything a reader would not guess>
```

Good: `fix(hosting): keep nights under their dates`. Bad: `updates`, `WIP`. One logical change each. Show the message and wait for a yes.

## 4. Pictures, for anything visible

1. Start the app with sample data. Run `pnpm pr:shots /path --as "Anu Thomas" --commit`.
2. **Look at every picture** in `.pr/shots`. Only made-up people may appear.
3. It stores them on a local `pr-assets` branch, which is never merged, and prints Markdown for the PR.
   Pushing that branch needs its own yes, and on a public repo the pictures become public.
4. For a before picture, run it on `main` first. If this doesn't work, ask the person to drag pictures into the PR.

## 5. Open

1. Fill in [the template](../../../.github/pull_request_template.md). The title follows the commit format.
2. Show the title, description, branch and target. Wait for a yes.
3. Push the branch, then `gh pr create --base <target> --title … --body-file …`. Use `--draft` if anything is unfinished, and say what.
4. Read the GitHub checks and fix what fails.
5. Suggest `/pr-loop <number>`, which reviews and fixes until it is ready to merge. The person types it.
