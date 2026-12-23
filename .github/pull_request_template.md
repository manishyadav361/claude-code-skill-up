## What and why

<!-- Two to four sentences. What can someone do now that they couldn't before? Link the issue. -->

## How to test

1.

Expected:

## Screenshots

<!-- For anything visible: before and after, desktop and phone. `pnpm pr:shots <paths>` takes them. Sample people only. -->

## Risk and undo

<!-- What could go wrong, and is reverting enough? Mention migrations and settings. -->

## Self-review

- [ ] I read the whole diff, and it holds one change
- [ ] `pnpm verify` passes, and `pnpm e2e` for a changed journey
- [ ] New behaviour has a test that failed first
- [ ] No raw colours or new tokens without agreement
- [ ] Docs match the change
- [ ] No secrets, real people's details or local paths, in files or pictures
