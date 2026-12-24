# Tarry

Tarry is a place to find and book homes for a stay. The interface should feel like a well-run product people already trust: quick to read, dense where it helps, and quiet around the photos.

## Where the patterns come from

We start from products that solve the same problem well, and study how they work before we draw anything.

| Reference | What we learn from it | What stays our own |
|---|---|---|
| Groww | White pages, near-black text, one accent colour, thin dividers, numbers that are easy to compare | Blue instead of their green; our type, icons and layouts |
| Airbnb's map | List and map side by side, totals on pins, dots for weaker matches, a selected pin that matches the list | Square-cornered flags, a denser list and our map colours |
| Airtable | Bookings as a real table with filters, status labels and quick actions; a timeline across listings | Our columns, states and wording |

Learn from the pattern, never copy the brand. Their logos, colours, fonts, icons, text and exact pages stay theirs.

## Look

- **Colour:** white, near-black and grey. Blue marks actions and selections only. Green, amber and red only report a state.
- **Type:** Schibsted Grotesk throughout. Page titles are 28px. Hierarchy comes from weight and grey, not size.
- **Pictures:** real photos of real homes. No drawn scenes, gradients or decorative shapes.
- **Numbers:** right-align them in tables. Leave the font's normal figures on: its fixed-width ones put gaps around commas.
- **Lines before boxes:** separate things with a hairline or space. Use a bordered panel only when it can be acted on as a unit.
- **Shape:** 8px controls, 12px photos and panels, 4px labels and pins.
- **Depth:** only things that float have a shadow.
- **Motion:** 150 to 200 ms, ease out. Things people push or drag may settle with a small bounce: `spring-ease` over `spring-time`. Nothing moves when reduced motion is on.

## Words

- Plain and specific. "Free cancellation until 5 March", not "Flexible booking".
- Give the total. "₹40,005 for 6 nights" includes cleaning and taxes.
- Say when something came from AI, and what it was based on.
- Errors say what to do next. Sentence case. No exclamation marks.

## Themes

`default` is the first theme and has two modes, `default-light` and `default-dark`.

- **Raw tokens** such as `blue-700` hold values.
- **Purpose tokens** such as `action-primary` say what a value is for. Components use only these.

To add a theme, add a light and a dark mode and give each purpose token a value. Components do not change. Text needs 4.5:1 contrast and control outlines need 3:1 in every mode; the build checks both.

## Photos

Sample photos are in `assets/photos` and credited in its README. They stand in for hosts' own pictures, and one sample listing may mix rooms from different homes.

## Using it

Components are on `window.Tarry`. Load `tokens.css`, then `components/bundle.css`, then `components/bundle.js`. React 18 or later must be present. Fonts come from Google Fonts.
