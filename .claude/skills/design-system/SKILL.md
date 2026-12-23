---

name: design-system
description: Tarry's design rules, and what to do when a colour, size, icon or style is missing. Use before any visual change in apps/web or packages/ui, and whenever a token must be added, changed or removed.
---

Claude's design system owns every value. Code only names them.

## Rules

- **Reuse first:** a `@tarry/ui` component, then a purpose token, then ask.
- **Colours:** purpose names such as `bg-surface-raised` or `text-danger-text`. Never `#1550b8`, `bg-blue-700` or `bg-white`.
- **Type:** `heading-lg`, `heading-md`, `heading-sm`, `body`, `label`, `caption`, `figure`. Never `text-sm` or `text-[13px]`.
- **Shape and depth:** `rounded-sm`, `rounded-md`, `rounded-lg`, `rounded-full`, `shadow-(--shadow-raised)`. Only floating things get a shadow.
- **Meaning:** blue is for actions and selection. Green, amber and red only report a state, always with words.
- **Always:** light and dark, 360 px wide, keyboard, 44 px touch targets, and loading, empty and error states.
- **Never edit** `packages/ui/design` or `packages/ui/src/themes` by hand.

Look and wording: [design README](../../../packages/ui/design/README.md). Names available: [tokens.ts](../../../packages/ui/src/themes/tokens.ts).

## When something is missing: stop and ask

Never invent a value or pick one silently. Ask with `AskUserQuestion`, saying what is needed, where, and the closest matches with their values in light and dark:

1. **Use the closest existing one.** Recommend this when its meaning fits.
2. **Add or change a token.** Agree its purpose name, then its light and dark values.
3. **One-time exception.** Ask for the reason, then add it to `EXCEPTIONS` in `scripts/check-design.mjs`.

If nobody can answer, use the closest existing token, say so in your summary, and leave the question open.

## Adding, changing or removing a token

1. List every use: search `apps/web/src`, `packages/ui/src` and `packages/ui/design/components`.
2. Show the list and the old and new values. Wait for a yes.
3. Edit the design system in Claude, then run the `sync-design` skill. A whole new look uses `add-theme`.
4. New text and background pairs also go in `pairs` in `packages/ui/scripts/build-tokens.ts`, so contrast is checked.
5. For a removal, replace every use first.

Finish with `pnpm check:design`, `pnpm storybook:test`, and a look at the page in both themes.
