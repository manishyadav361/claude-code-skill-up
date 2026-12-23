---

name: update-feature-map
description: Keep docs/features current with what Tarry supports and under which conditions, flags, states and limits. Use after changing behaviour, permissions, settings or feature flags, or when planning a migration.
---

[The feature map](../../../docs/features/README.md) tells a future team every case it must keep. Code is the truth: read it, don't rely on memory.

1. **Find what changed** with `git diff main...HEAD`: routes, pages, statuses, limits, settings, roles, error codes.
2. **Open that area's file** in `docs/features`. A new area gets a new file with the same headings, and a row in the README.
3. **Update** only what is true now:
   - **What people can do**, in plain words
   - **Conditions:** who, when, and which setting or flag
   - **States** and what moves between them
   - **Limits**, with the real number and the file it lives in
   - **Edge cases to keep**, each with the test that proves it, or "not tested"
   - **Where it lives:** every API operation, page and table
4. **A new feature flag** also goes in the README's flag table: name, default, what each value does, owner, and when it can be removed. When a flag goes, remove its row and the losing behaviour.
5. **Removed behaviour** is deleted, not crossed out. Git keeps the history.
6. Run `pnpm check:docs`. It finds missing operations, pages and settings. It can't tell whether the words are right, so reread them.

For a migration, go through every file and mark each edge case as kept, changed or dropped, with a person's decision for the last two.
