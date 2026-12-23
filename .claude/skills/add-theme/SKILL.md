---

name: add-theme
description: Add a new colour theme to Tarry, in light and dark. Use when asked for a new theme, brand look or seasonal colours.
---

A theme gives new values to the purpose colours. Components do not change.

1. Agree the name and look with a person. Take ideas from real products, but never copy a brand.
2. In the Claude design system's `tokens.json`, add `<name>-light` and `<name>-dark` under `color.themes`.
   The endings matter: they set the browser's light or dark controls.
3. Give every purpose token a value for both. A missing value silently uses the first theme's.
4. Shadows also have a value per theme. Fonts, spacing and corner sizes are shared by all themes.
5. Run the `sync-design` skill. The build checks contrast in every theme.
6. Run `pnpm storybook:test`. It covers the new theme without changes.
7. To use it, set `data-theme` on `<html>`.
