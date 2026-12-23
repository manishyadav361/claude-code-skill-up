---

name: add-ui-component
description: Add or change a shared component in @tarry/ui with its Storybook stories, tests and accessibility checks. Use for "add a component", "new story" or moving a repeated piece of UI into the library.
---

1. **Should it exist?** Search `packages/ui/src/components` and the web features. Extend a near match instead. A new shared component needs three uses, or a person's yes. Otherwise keep it in its feature.
2. **Is it designed?** Look for `packages/ui/design/components/<Name>/README.md`. If it is missing, or needs a colour, size or icon that doesn't exist, **stop and ask** as the `design-system` skill describes. Design it in Claude first, then run `sync-design`.
3. **Test first** in `packages/ui/src/__tests__/components.test.tsx`: what people see and do, found by role or label.
4. **Component:** `packages/ui/src/components/<Name>.tsx`.
   - One function component, with an exported `<Name>Props` interface above it and an explicit return type.
   - Extend the native element's props, and pass `className` and the rest through. See [Button.tsx](../../../packages/ui/src/components/Button.tsx).
   - Use the design's `ty-` classes and purpose tokens. Real HTML elements before ARIA.
   - No fetching, routing, money or date sums. Links take `linkAs`.
5. **Stories:** `<Name>.stories.tsx` beside it. See [Button.stories.tsx](../../../packages/ui/src/components/Button.stories.tsx).
   - One story per state people meet: default, each variant, disabled, error, empty, very long text.
   - Realistic content. Never real people. Themes and accessibility are covered for every story automatically.
6. **Export** the component and its props from `packages/ui/src/index.ts`.
7. **Check:** `pnpm check:design`, `pnpm check:ui-types`, `pnpm check:ui-tests` and `pnpm storybook:test`. Then look at it in `pnpm storybook`, in both themes.
8. **Report** what was added, any token that was agreed, and pictures of the stories.
