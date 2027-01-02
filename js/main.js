// ── State ──────────────────────────────────────────────────────────────────
const state = {
  all: [],           // raw data from JSON
  category: 'all',
  status: 'all',
  organization: 'all',
  sort: 'default',
  search: '',
  favorites: readFavorites(),
  compare: [],       // up to MAX_COMPARE slugs
};

const MAX_COMPARE = 3;
const MIN_ORG_TOOLS = 3; // smaller organizations are left out of the filter; same value in details.js
const PLACEHOLDER = './assets/images/placeholder.png';

// In display order, which is also the order used when sorting by status.
const STATUSES = {
  'active':           'Active',
  'maintenance-only': 'Maintenance',
  'deprecated':       'End of life',
};

// ── DOM refs ───────────────────────────────────────────────────────────────
const searchbar       = document.getElementById('searchbar');
const categoryList    = document.getElementById('categoryList');
const statusList      = document.getElementById('statusList');
const organizationList = document.getElementById('organizationList');
const categorySelect  = document.getElementById('categorySelect');
const statusSelect    = document.getElementById('statusSelect');
const organizationSelect = document.getElementById('organizationSelect');
const sortSelect      = document.getElementById('sortSelect');
const toolCount       = document.getElementById('toolCount');
const toolsTable      = document.getElementById('toolsTable');
const toolRows        = document.getElementById('toolRows');
const tableMessage    = document.getElementById('tableMessage');
const tableMessageText = document.getElementById('tableMessageText');
const clearFilters    = document.getElementById('clearFilters');
const compareTray     = document.getElementById('compareTray');
const compareSlots    = document.getElementById('compareSlots');
const compareBtn      = document.getElementById('compareBtn');
const compareClearBtn = document.getElementById('compareClearBtn');
const compareModal    = document.getElementById('compareModal');
const compareModalClose = document.getElementById('compareModalClose');
const compareModalContent = document.getElementById('compareModalContent');

// ── Helpers ────────────────────────────────────────────────────────────────
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]/g, '-');
}

function categorySlug(fw) {
  return slugify(fw.primary_category);
}

function organizationSlug(fw) {
  return slugify(fw.organization || '');
}

// [slug, name] of each organization with enough tools to be worth a filter.
function filterOrganizations() {
  const counts = new Map();
  state.all.forEach(({ organization: org }) => {
    if (org) counts.set(org, (counts.get(org) || 0) + 1);
  });
  return [...counts]
    .filter(([, count]) => count >= MIN_ORG_TOOLS)
    .map(([org]) => [slugify(org), org]);
}

function statusLabel(fw) {
  return STATUSES[fw.current_status] || fw.current_status || 'Unknown';
}

function formatDate(isoDate) {
  if (!isoDate) return '–';
  return new Date(isoDate).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
}

function logoHTML(fw, size) {
  return `<img src="${escapeHTML(fw.logo_url || PLACEHOLDER)}" alt="" width="${size}" height="${size}" loading="lazy" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">`;
}

// ── URL state ──────────────────────────────────────────────────────────────
// Links can be old or hand-edited, so unknown values fall back to the defaults.
function readURL() {
  const p = new URLSearchParams(location.search);
  const cat = p.get('cat');
  const sort = p.get('sort');
  const status = p.get('status');
  const org = p.get('org');
  if (state.all.some(fw => categorySlug(fw) === cat)) state.category = cat;
  if (Object.hasOwn(STATUSES, status)) state.status = status;
  if (filterOrganizations().some(([slug]) => slug === org)) state.organization = org;
  if ([...sortSelect.options].some(o => o.value === sort)) state.sort = sort;
  state.search = (p.get('q') || '').toLowerCase().trim();
  state.compare = [...new Set((p.get('compare') || '').split(','))]
    .filter(slug => state.all.some(fw => fw.slug === slug))
    .slice(0, MAX_COMPARE);
}

function writeURL() {
  const p = new URLSearchParams();
  if (state.category !== 'all')     p.set('cat',     state.category);
  if (state.status   !== 'all')     p.set('status',  state.status);
  if (state.organization !== 'all') p.set('org',  state.organization);
  if (state.sort     !== 'default') p.set('sort',    state.sort);
  if (state.search)                 p.set('q',       state.search);
  if (state.compare.length)         p.set('compare', state.compare.join(','));
  const qs = p.toString();
  history.replaceState(null, '', qs ? `?${qs}` : location.pathname);
}

// ── Fetch ──────────────────────────────────────────────────────────────────
async function fetchFrameworks() {
  try {
    const res = await fetch('./data/frameworks.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.all = await res.json();
  } catch (err) {
    console.error(err);
    tableMessageText.textContent = 'The list could not be loaded. Please reload the page.';
    return;
  }

  readURL();
  searchbar.value = state.search;
  applyFilters();
  updateCompare();
  if (state.compare.length >= 2) openCompareModal();
}

// ── Filtering ──────────────────────────────────────────────────────────────
// `skip` leaves one filter out, so its own options can show how many tools each would give.
function matches(fw, skip) {
  if (skip !== 'category' && state.category !== 'all' && categorySlug(fw) !== state.category) return false;
  if (skip !== 'status' && state.status !== 'all' && fw.current_status !== state.status) return false;
  if (skip !== 'organization' && state.organization !== 'all' && organizationSlug(fw) !== state.organization) return false;
  return !state.search ||
    fw.name.toLowerCase().includes(state.search) ||
    (fw.organization || '').toLowerCase().includes(state.search) ||
    (fw.tags || []).some(t => t.toLowerCase().includes(state.search));
}

function applyFilters() {
  const rows = sortFrameworks(state.all.filter(fw => matches(fw)));

  toolCount.textContent = rows.length === state.all.length
    ? `${rows.length} tools`
    : `${rows.length} of ${state.all.length} tools`;

  renderFilters();
  renderSort();

  toolRows.innerHTML = rows.map(rowHTML).join('');
  toolsTable.classList.toggle('one-category', state.category !== 'all');
  toolsTable.hidden = rows.length === 0;
  tableMessage.hidden = rows.length > 0;
  tableMessageText.textContent = 'No tools match these filters.';
  clearFilters.hidden = false;
}

function setFilter(key, value) {
  state[key] = value;
  writeURL();
  applyFilters();
}

// Called from the oninput attribute in index.html. The short delay skips redrawing
// most of the list for the first letters of a word.
let searchTimer;
function search_frameworks() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    setFilter('search', searchbar.value.toLowerCase().trim());
  }, 120);
}

clearFilters.addEventListener('click', () => {
  state.category = 'all';
  state.status = 'all';
  state.organization = 'all';
  clearTimeout(searchTimer);
  searchbar.value = '';
  setFilter('search', '');
  searchbar.focus();
});

// ── Filter lists (sidebar) and menus (small screens) ───────────────────────
function renderFilters() {
  const categories = new Map(state.all.map(fw => [categorySlug(fw), fw.primary_category]));
  const byLabel = (a, b) => a[1].localeCompare(b[1]);
  renderFilter('category', [...categories].sort(byLabel), categorySlug, categoryList, categorySelect);
  renderFilter('status', Object.entries(STATUSES), fw => fw.current_status, statusList, statusSelect);
  renderFilter('organization', filterOrganizations().sort(byLabel), organizationSlug, organizationList, organizationSelect);
}

function renderFilter(key, options, valueOf, list, select) {
  const candidates = state.all.filter(fw => matches(fw, key));
  const entries = [
    ['all', 'All', candidates.length],
    ...options.map(([value, label]) =>
      [value, label, candidates.filter(fw => valueOf(fw) === value).length]),
  ];

  // Built once, then updated in place so keyboard focus stays on the clicked filter.
  if (!list.children.length) {
    list.innerHTML = entries.map(([value, label]) => `
      <button type="button" class="filter-btn" data-value="${escapeHTML(value)}">
        <span>${escapeHTML(label)}</span><span class="filter-count"></span>
      </button>`).join('');
    select.innerHTML = entries.map(([value]) => `<option value="${escapeHTML(value)}"></option>`).join('');
    list.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (btn) setFilter(key, btn.dataset.value);
    });
    select.addEventListener('change', () => setFilter(key, select.value));
  }

  entries.forEach(([value, label, count], i) => {
    const btn = list.children[i];
    btn.setAttribute('aria-pressed', String(value === state[key]));
    btn.classList.toggle('empty', count === 0);
    btn.querySelector('.filter-count').textContent = count;
    select.options[i].textContent = `${label} (${count})`;
  });
  select.value = state[key];
}

// ── Sort ───────────────────────────────────────────────────────────────────
// Missing values go last in both directions.
function compareBy(valueOf, direction) {
  return (a, b) => {
    const x = valueOf(a);
    const y = valueOf(b);
    if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1);
    return direction * (typeof x === 'string' ? x.localeCompare(y) : x - y);
  };
}

const SORTS = {
  'az':           compareBy(fw => fw.name, 1),
  'za':           compareBy(fw => fw.name, -1),
  'status':       compareBy(statusRank, 1),
  'status-desc':  compareBy(statusRank, -1),
  'year-asc':     compareBy(fw => fw.initial_release_year, 1),
  'year-desc':    compareBy(fw => fw.initial_release_year, -1),
  'updated-asc':  compareBy(fw => fw.version_updated_at, 1),
  'updated-desc': compareBy(fw => fw.version_updated_at, -1),
};

function statusRank(fw) {
  return Object.keys(STATUSES).indexOf(fw.current_status) + 1;
}

function sortFrameworks(arr) {
  return SORTS[state.sort] ? [...arr].sort(SORTS[state.sort]) : arr;
}

function renderSort() {
  sortSelect.value = state.sort;
  toolsTable.querySelectorAll('th[data-sort]').forEach(th => {
    if (!th.dataset.sort.split(',').includes(state.sort)) {
      th.removeAttribute('aria-sort');
      return;
    }
    const ascending = ['az', 'status', 'year-asc', 'updated-asc'].includes(state.sort);
    th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
  });
}

sortSelect.addEventListener('change', () => setFilter('sort', sortSelect.value));

toolsTable.querySelectorAll('th[data-sort] button').forEach(btn => {
  btn.addEventListener('click', () => {
    const [first, second] = btn.parentElement.dataset.sort.split(',');
    setFilter('sort', state.sort === first ? second : first);
  });
});

// ── Rows ───────────────────────────────────────────────────────────────────
function rowHTML(fw) {
  const name = escapeHTML(fw.name);
  const slug = escapeHTML(fw.slug);
  const version = escapeHTML(fw.latest_stable_version || '–');
  const licence = escapeHTML(fw.license || '–');
  const description = escapeHTML(fw.description || '');
  const status = Object.hasOwn(STATUSES, fw.current_status) ? fw.current_status : 'unknown';
  const compared = state.compare.includes(fw.slug);

  return `
    <tr role="row" data-slug="${slug}">
      <td role="cell" class="col-name">
        <div class="tool">
          ${logoHTML(fw, 24)}
          <div class="tool-text">
            <a href="./details.html?id=${encodeURIComponent(fw.slug)}">${name}</a>
            <p title="${description}">${description}</p>
          </div>
        </div>
      </td>
      <td role="cell" class="col-category">${escapeHTML(fw.primary_category)}</td>
      <td role="cell" class="col-version" title="${version}">${version}</td>
      <td role="cell" class="col-status"><span class="status status-${status}">${escapeHTML(statusLabel(fw))}</span></td>
      <td role="cell" class="col-licence" title="${licence}">${licence}</td>
      <td role="cell" class="col-released">${escapeHTML(fw.initial_release_year || '–')}</td>
      <td role="cell" class="col-updated">${formatDate(fw.version_updated_at)}</td>
      <td role="cell" class="col-actions">
        <button type="button" class="icon-btn fav-btn" aria-label="Favourite ${name}" title="Favourite" aria-pressed="${state.favorites.has(fw.slug)}"><svg aria-hidden="true"><use href="#icon-star"/></svg></button>
        <button type="button" class="icon-btn compare-add-btn" aria-label="Compare ${name}" title="Compare" aria-pressed="${compared}"${!compared && state.compare.length >= MAX_COMPARE ? ' disabled' : ''}><svg aria-hidden="true"><use href="#icon-compare"/></svg></button>
      </td>
    </tr>`;
}

toolRows.addEventListener('click', e => {
  const btn = e.target.closest('.icon-btn');
  if (!btn) return;
  const { slug } = btn.closest('tr').dataset;
  if (btn.classList.contains('fav-btn')) toggleFavorite(slug, btn);
  else toggleCompare(slug);
});

// ── Favorites ──────────────────────────────────────────────────────────────
function readFavorites() {
  try {
    return new Set(JSON.parse(localStorage.getItem('tdx_favs') || '[]'));
  } catch {
    return new Set();
  }
}

function toggleFavorite(slug, btn) {
  if (!state.favorites.delete(slug)) state.favorites.add(slug);
  btn.setAttribute('aria-pressed', String(state.favorites.has(slug)));
  localStorage.setItem('tdx_favs', JSON.stringify([...state.favorites]));
}

// ── Comparison ─────────────────────────────────────────────────────────────
function toggleCompare(slug) {
  if (state.compare.includes(slug)) state.compare = state.compare.filter(s => s !== slug);
  else if (state.compare.length < MAX_COMPARE) state.compare.push(slug);
  updateCompare();
}

function comparedFrameworks() {
  return state.compare.map(slug => state.all.find(fw => fw.slug === slug));
}

function updateCompare() {
  writeURL();
  const count = state.compare.length;
  compareTray.hidden = count === 0;
  document.body.classList.toggle('has-tray', count > 0);
  compareBtn.disabled = count < 2;

  compareSlots.innerHTML = comparedFrameworks().map(fw => `
    <div class="compare-slot">
      ${logoHTML(fw, 18)}
      <span>${escapeHTML(fw.name)}</span>
      <button type="button" class="compare-slot-remove" data-slug="${escapeHTML(fw.slug)}" aria-label="Remove ${escapeHTML(fw.name)}">✕</button>
    </div>`).join('');

  toolRows.querySelectorAll('.compare-add-btn').forEach(btn => {
    const selected = state.compare.includes(btn.closest('tr').dataset.slug);
    btn.setAttribute('aria-pressed', String(selected));
    btn.disabled = !selected && count >= MAX_COMPARE;
  });
}

compareSlots.addEventListener('click', e => {
  const btn = e.target.closest('.compare-slot-remove');
  if (btn) toggleCompare(btn.dataset.slug);
});

compareClearBtn.addEventListener('click', () => {
  state.compare = [];
  updateCompare();
});

compareBtn.addEventListener('click', openCompareModal);

function openCompareModal() {
  const fws = comparedFrameworks();
  if (fws.length < 2) return;

  const rows = [
    ['Category', fw => fw.primary_category],
    ['Organization', fw => fw.organization || '–'],
    ['Status',   statusLabel],
    ['Released', fw => fw.initial_release_year || '–'],
    ['Version',  fw => fw.latest_stable_version || '–'],
    ['Updated',  fw => formatDate(fw.version_updated_at)],
    ['Licence',  fw => fw.license || '–'],
    ['Tags',     fw => (fw.tags || []).slice(0, 4).join(', ') || '–'],
  ];

  compareModalContent.innerHTML = `
    <table class="compare-table">
      <thead>
        <tr><td></td>${fws.map(fw => `<th scope="col">${logoHTML(fw, 32)}${escapeHTML(fw.name)}</th>`).join('')}</tr>
      </thead>
      <tbody>
        ${rows.map(([label, valueOf]) => `
          <tr><th scope="row">${label}</th>${fws.map(fw => `<td>${escapeHTML(valueOf(fw))}</td>`).join('')}</tr>`).join('')}
      </tbody>
    </table>`;

  compareModal.hidden = false;
  document.body.style.overflow = 'hidden';
  compareModalClose.focus();
}

function closeCompareModal() {
  compareModal.hidden = true;
  document.body.style.overflow = '';
  compareBtn.focus();
}

compareModalClose.addEventListener('click', closeCompareModal);
compareModal.addEventListener('click', e => {
  if (e.target === compareModal) closeCompareModal();
});

// ── Keyboard ───────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (!compareModal.hidden) {
    if (e.key === 'Escape') closeCompareModal();
    // The close button is the only control in the dialog, so Tab stays on it.
    if (e.key === 'Tab') {
      e.preventDefault();
      compareModalClose.focus();
    }
    return;
  }
  const typing = e.target.closest?.('input, textarea, select');
  if (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    searchbar.focus();
    searchbar.select();
  }
});

// ── Boot ───────────────────────────────────────────────────────────────────
fetchFrameworks();
