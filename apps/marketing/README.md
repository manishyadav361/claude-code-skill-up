# Marketing site copy

A copy of kodonorth.com, built with its owner's permission to practise automated visual matching.
It is separate from Tarry and does not use `@tarry/ui`.

- **Keep it private.** Sign-in and sign-up links are switched off, and search engines are told to stay away. Do not deploy it publicly.
- **The original's fonts, logo and pictures are never committed.** The capture script fetches them.
- Built: the whole individuals home page. Its inner pages are not built.

## Where it differs from the original

- On phones, each trust card's icon sits beside its title and text. The original squeezes the title into a narrow column.
- Sign-in, sign-up and links to pages not built go nowhere.

## Match it

1. `pnpm --filter @tarry/marketing capture` freezes the original. It needs access to `www.kodonorth.com` and `framerusercontent.com`.
2. `pnpm marketing` starts the copy on <http://localhost:3100>.
3. `pnpm --filter @tarry/marketing compare` compares them at 390, 810 and 1440 wide. A section passes when its size matches and at most 0.1% of pixels differ. It also plays the chat demo in both and compares its steps and timing.

Pictures of both, and of the differences, are in `.reference/`.

To add a section, give it the same selector in both pages and list it in `scripts/sections.mjs`.
Capture before building: the app reads the captured artwork when it is built.
