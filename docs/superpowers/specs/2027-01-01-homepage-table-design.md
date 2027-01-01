# Homepage Table: Design

**Date:** 2027-01-01
**Status:** Approved
**Replaces:** `2026-05-14-card-redesign-design.md` for the homepage

## Intent

The homepage reads as childish: flipping cards, big logos, candy colours. Its audience is IT
professionals, who need to scan, filter and compare tools quickly. It should feel like a
reference tool.

## Goals

- Show every key fact without hovering, on desktop and touch.
- Show at least 12 full rows, with descriptions, on a 1440×900 screen (today: 12 cards, no descriptions).
- Keep search, compare, favourites and existing shareable URLs working.

## Non-goals

- Restyling the detail, audit or legal pages.
- Changing `data/frameworks.json`, or adding a build step or library.

## Approaches

1. **Table (chosen by the user).** Best for scanning and comparing; less visual.
2. **Compact cards.** Smaller change and keeps logos prominent; harder to compare tools.
3. **Both with a toggle.** Most flexible; two layouts to maintain.

## Design

### Layout

- **Header:** logo, search field, "Stack audit" link.
- **Left sidebar (about 200px):** categories with counts, then a status filter (all, active,
  maintenance, end of life) with counts. This also removes the category bar overlapping the count.
- **Main area:** result count, then a real `<table>`.
- **Below 1200px:** the sidebar becomes two select menus above the table.
- **Below 960px:** each row becomes a compact block: name and description, then the other facts. A sort menu replaces the column headers.

### Columns

| Column | Content |
|---|---|
| Name | 24px logo, name linking to the detail page, one-line truncated description |
| Category | Plain text; hidden when a category is selected |
| Version | Monospace; "–" when missing |
| Status | Small static dot and label |
| Licence | Plain text, truncated, full value in `title` |
| Released | Year |
| Updated | `version_updated_at` as a date; "–" when missing |
| Actions | Favourite and compare buttons, always visible |

Name, Status, Released and Updated headers are sort buttons with `aria-sort`. Missing values
always sort last.

### Status

Only three labels, taken from `current_status`: Active, Maintenance, End of life. The labels
"Just updated", "Slowing down" and "Nmo stale" go, as does the "New" sticker. The Updated column
shows the actual date, so a tool with no date no longer implies recent activity.

### Style

- White and neutral grey surfaces, 1px borders, 4 to 6px corners, no gradients or card shadows.
- One blue accent for links, focus and selection. Green, amber and red only for status.
- No category colours. Inter for text; the system monospace stack for versions.
- Text contrast meets WCAG AA.

### Motion

Only short background and colour transitions on hover and focus. Removed: card flip, pulsing dots,
scale and slide effects, and the floating scroll buttons.

### Behaviour

- Search filters the same table by name and tags, and combines with category, status and sorting.
  The separate results list goes.
- `/` focuses the search field, unless the user is typing in a field.
- An empty result shows a message and a "Clear filters" button.
- All matching rows render at once: 296 rows need no infinite scroll, and the footer stays reachable.
- URL parameters `cat`, `sort`, `q` and `compare` keep their current values. New: `status`, plus
  sort values `status-desc`, `updated-asc` and `updated-desc`.
- The compare tray and window keep their behaviour and take the new style. At three tools, the other
  compare buttons are disabled.
- Favourites keep the `tdx_favs` key, so saved ones survive.

## Constraints

- `css/main.css` is also loaded by `audit.html` and `legal.html`. Shared header, footer and variable
  changes must be checked on both.
- Keep the `search_frameworks` name in `index.html` and `js/main.js`.
- Relative `./` paths only. Bump the `?v=` query on changed files.
- Update `CLAUDE.md` and `.claude/docs/architectural_patterns.md`, which describe the cards.

## Dark mode: moved to a follow-up

It was in the first proposal. The detail page has its own stylesheet with no dark styles, so visitors
would jump from a dark list to a bright page on each click. It should ship when the detail page is
restyled. The new homepage colours will all be CSS variables so it is easy to add then.

## Checks

In a browser at 1440, 768 and 375px: filters, sorting, search, compare, favourites, old shared URLs,
keyboard use, no horizontal page scroll, no console errors, and the audit and legal pages.
