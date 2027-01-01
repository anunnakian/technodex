# Homepage Table Implementation Plan

**Goal:** Replace the homepage card grid with a dense, sortable, filterable table.

**Architecture:** `state` in `js/main.js` is the single source; `applyFilters()` derives the visible
rows and re-renders the table body, counts, menus and sort indicators from it. Row buttons use one
delegated listener. Layout changes are CSS only.

**Tech Stack:** Vanilla HTML, CSS and JS. No dependencies.

**Spec:** `docs/superpowers/specs/2027-01-01-homepage-table-design.md`

## Global Constraints

- Relative `./` paths; keep the `search_frameworks` name; keep the `tdx_favs` key.
- Keep URL parameters `cat`, `sort`, `q`, `compare`; add `status`.
- `css/main.css` also styles `audit.html` and `legal.html`.

## Review Focus

- `?q=` on load filters the table (today it leaves the page blank).
- HTML in `?q=` is shown as text, never parsed.
- Unknown `cat`, `status`, `sort` or `compare` values fall back instead of giving an empty page.
- Missing dates sort last in both directions.
- Three compared tools on a 375px screen do not overflow.

## Task 1: Table, filters and style

**Files:** `index.html`, `css/main.css`, `js/main.js`

- [x] Replace the toolbar, grid, results list and scroll buttons with the sidebar, menus and table.
- [x] Rewrite `js/main.js`: `readURL`, `writeURL`, `matches(fw, skip)`, `sortFrameworks`,
      `applyFilters`, `rowHTML`, and the compare functions.
- [x] Rewrite `css/main.css`: shared base, header and footer, then table, compare and breakpoints.
- [x] Browser check: every Review Focus line, plus filters, sorting, search, `/`, compare,
      favourites, keyboard use, and no horizontal scroll at 1440, 1200, 960, 768 and 375px.

## Task 2: Shared pages and documentation

**Files:** `audit.html`, `legal.html`, `CLAUDE.md`, `.claude/docs/architectural_patterns.md`

- [x] Bump `main.css?v=` on all three pages and check audit and legal by screenshot.
- [x] Replace the card, flip, category colour and batch rendering notes with the table behaviour.
