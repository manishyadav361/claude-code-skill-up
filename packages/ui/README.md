# UI library

Shared components for Tarry, in Storybook with `pnpm storybook`.

| Folder           | Holds                                     | Edit by hand?               |
| ---------------- | ----------------------------------------- | --------------------------- |
| `src/components` | Components, each with stories beside it   | Yes                         |
| `design`         | Copy of the Claude design system          | **No**: `sync-design` skill |
| `src/themes`     | Built from `design`: colours, type, icons | **No**: `pnpm tokens:build` |

To add one, follow the `add-ui-component` skill. If a colour, size or icon is missing, ask before inventing it.
Every story is checked for accessibility in every theme by `pnpm storybook:test`.
