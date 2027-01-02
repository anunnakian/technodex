# Architectural Patterns — Technodex

Patterns that appear across multiple files. Check here before making structural changes to data flow, navigation, or UI interactions.

---

## 1. Single JSON Source, Two Consumers

`data/frameworks.json` is a flat array consumed identically by both pages:

- **Homepage** (`js/main.js:8`) — fetches the full array, renders one table row per element
- **Detail page** (`js/details.js:24`) — fetches the same array, finds one element by `slug`

The `slug` field is the stable identifier linking the two pages. Unlike a numeric index, slugs survive array reordering — but renaming a slug breaks any existing `?id=` URLs.

---

## 2. Slug-Based Navigation

Navigation between pages passes the entry's `slug` as the `?id=` query parameter.

- Tool name link → `details.html?id=${fw.slug}` (`rowHTML()` in `js/main.js`)
- Next button → `details.html?id=${_nextSlug}` (`js/details.js:186`), where `_nextSlug` is resolved from `allFrameworks[currentIdx + 1].slug`
- Back button → `window.history.back()` (`js/details.js:190`)
- Related tab → name-to-slug lookup: `allFrameworks.find(f => f.name.toLowerCase() === relName.toLowerCase())` (`js/details.js:166`)

The Related tab is the one place where a display name resolves back to a slug. If a `name` field changes in the JSON, related links from other entries break silently.

---

## 3. Homepage State, Filtering and Search

`state` in `js/main.js` is the single source for category, status, organization, sort, search, favourites and compare. Every filter change goes through `setFilter(key, value)`, which writes the URL and calls `applyFilters()`.

- `applyFilters()` re-renders all matching rows, the filter counts and the sort indicators. There is no paging.
- `matches(fw, skip)` holds all filter rules. `skip` leaves one filter out, so each option can show how many tools it would give.
- The organization filter lists only organizations with at least `MIN_ORG_TOOLS` tools. `js/details.js` repeats that value and the slug rule to build its `?org=` link; change both together.
- Search covers names, tags and organizations and combines with the other filters.
- URL parameters: `cat`, `status`, `org`, `sort`, `q`, `compare`. `readURL()` ignores unknown values.
- Values from the JSON or the URL go through `escapeHTML()` before reaching `innerHTML`.

---

## 4. Status Values

`STATUSES` in `js/main.js` maps `current_status` to its label; its order is the status sort order. Each value has a `.status-<value>` colour in `css/main.css`. Adding a status requires both.

Status is the only thing shown in colour on the homepage. Categories have no colours or icons.

---

## 5. CSS Variable Theming

Homepage, audit and legal colours are custom properties on `:root` in `css/main.css`; use the variables, not raw values. `css/details.css` and `css/consent.css` are separate and have their own values.

There is no dark mode. Adding one means covering `css/details.css` too, so visitors do not switch theme between pages.

---

## 6. Homepage Table Layout

One `<table>` serves every screen size; only the CSS changes:

- From 1200px: sidebar filters and the full table
- 960 to 1199px: select menus replace the sidebar
- Below 960px: rows become flex blocks, and a sort menu replaces the column headers

Explicit ARIA roles in the markup keep table semantics when `display` changes. Sortable headers declare their two sort values in `data-sort`; the first click uses the first one.

---

## 7. Data Attribute Tab System

The tab system on the detail page is driven entirely by data attributes — no IDs hardcoded in JS.

- Tab triggers: `[data-tab-value="#tab_1"]` spans (`details.html:21-24`)
- Tab content: `[data-tab-info]` divs with IDs `tab_1`, `tab_2`, `tab_3` (`details.html:27-33`)
- JS (`js/details.js:4-18`): queries both attribute selectors, click handler removes/adds `.active` class

To add a fourth tab: add a `<span data-tab-value="#tab_4">` and a `<div id="tab_4" data-tab-info>` in `details.html`, then populate it in `displayFrameworkDetails()` in `js/details.js`.

---

## 8. Event Delegation on Rows

Rows are re-rendered as HTML strings, so row buttons have no listeners of their own. One click listener on `#toolRows` finds the button and reads the tool from the row's `data-slug`. The compare tray works the same way.

---

## 9. Loading States

- Homepage: `#tableMessage` shows "Loading tools…", then is hidden. It is reused for load errors and empty results.
- Detail page: `details.html` starts with a `.loading-text` message inside `#framework-details`, which the first render replaces.

---

## 10. Relative Path Convention

Every asset reference across all files uses `./`-prefixed relative paths. No absolute paths, no root-relative paths (`/`). This allows the site to be served from any subdirectory or opened directly as a file.

- HTML links/scripts: `./css/main.css`, `./js/main.js`, `./assets/icons/default/icon.png`
- JS fetches: `./data/frameworks.json`
- JSON `logo_url` values: `./assets/images/tech/<slug>.png`
- Fallback in JS: `'./assets/images/placeholder.png'` (`PLACEHOLDER` in `js/main.js`, `js/details.js:94`)

Any new asset or data reference must follow this convention.
