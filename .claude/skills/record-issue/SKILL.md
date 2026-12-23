---

name: record-issue
description: Turn a surprise, bug or bad pattern into a lasting guard and an entry in docs/known-issues.md. Use after a tricky fix, when something behaves unexpectedly, or when asked whether a pattern is an anti-pattern.
---

1. **Search [known issues](../../../docs/known-issues.md) first.** If it is there, use the fix. If it came back, its guard failed: make the guard stronger.
2. **Find the real cause.** Reproduce it. Don't record a guess.
3. **Could it happen again?** If not, stop here.
4. **Choose the strongest guard that fits:**
   - **Can't happen:** a type, a database rule or a shared helper
   - **Fixed automatically:** only when the fix never changes behaviour, such as a Biome or Ruff safe fix
   - **Check fails:** a line in `scripts/check-patterns.mjs` whose message says what to do instead
   - **Test fails:** for behaviour
   - **Reviewer looks:** only when nothing above can work
5. **Prove the guard:** put the mistake back, see it fail, then remove the mistake.
6. **Look for the same pattern elsewhere.** Fix safe cases. Show a person any fix that changes behaviour, and wait for a yes.
7. **Add the entry** to `docs/known-issues.md`: what you see, why, what to do, what guards it. Two or three lines. No secrets or real people.
8. Add a line to `AGENTS.md` only if someone would hit it before any check runs.
