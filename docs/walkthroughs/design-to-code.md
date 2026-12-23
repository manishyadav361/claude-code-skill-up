# How a design change reaches the app

Say the main blue changes in the Claude design system.

1. **Claude** holds the design. `tokens.json` has the values, and `bundle.css` and `bundle.js` hold styles and icons.
2. The **`sync-design` skill** copies changed files to `packages/ui/design`. The design is private, so this
   step needs a signed-in Claude session. CI cannot do it.
3. **`pnpm tokens:build`** turns the copy into `packages/ui/src/themes`. This is an ordinary script.
4. **Components** use names such as `action-primary`, not the blue itself, so they need no edit.
5. The **web app** imports the result in `apps/web/src/app/globals.css`.

## What gets built

| File             | From                    | Holds                                     |
| ---------------- | ----------------------- | ----------------------------------------- |
| `tokens.css`     | `tokens.json`           | Colours for each theme, spacing, type     |
| `tailwind.css`   | `tokens.json`           | Classes such as `bg-surface-raised`       |
| `tokens.ts`      | `tokens.json`           | Theme and colour names, for type checking |
| `components.css` | `components/bundle.css` | Component styles                          |
| `icons.ts`       | `components/bundle.js`  | Icon shapes                               |

## What stops a bad change

- Text or outlines that are too faint, or a colour that points at nothing: the build fails.
- A class the code uses but the design dropped, or a new design component missing from the library: a unit test fails.
- An icon or colour name that is gone: the type check fails where the name is typed in code.
- A component that is hard to use with assistive technology, in any theme: `pnpm storybook:test` fails.

Nothing compares screenshots automatically yet, so look at Storybook after a visual change.
