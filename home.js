// BITON home — cards, palettes and counts render from /api/pages, which
// discovers every page in sites/ + categories/ and enriches it from
// catalog.json. Adding an .html file adds a card; no homepage edit.
const menu = document.getElementById('menu');
const nav = document.getElementById('navlinks');
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('mobile-open');
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? '×' : '☰';
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('mobile-open');
  menu.setAttribute('aria-expanded', 'false');
  menu.textContent = '☰';
}));

const search = document.getElementById('search');
const heroSearch = document.getElementById('heroSearch');
const grid = document.getElementById('library-grid');
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const segBtns = [...document.querySelectorAll('#seg button')];
const jobChips = [...document.querySelectorAll('.jobchip')];
let pages = [];
let active = 'All';
let activeJob = 'All';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function buildPrompt(p) {
  if (p.prompt) return p.prompt;
  const kind = (p.kind || 'Live website').toLowerCase();
  return [
    'Use BITON at https://biton.is-a.dev — a free, open library of real, working websites.',
    `Start from "${p.name}" (${kind}${p.cat ? ', ' + p.cat : ''}${p.job ? ', for ' + p.job.toLowerCase() : ''}) at https://biton.is-a.dev/${p.slug} and open it to click through the real thing.`,
    `Get its whole code first: https://biton.is-a.dev/api/mcp?tool=get_design&slug=${p.slug} — read 'code' and every file in 'files' before rebuilding.`,
    p.headline ? `Its idea: "${p.headline}"${p.sub ? ' ' + p.sub : ''}` : '',
    p.palette?.length ? `Palette: ${p.palette.join(' + ')}.` : '',
    'Build an original version for my project from its palette, typography, spacing, flow and components — do not copy it 1:1, and do not invent view counts, reviews or rankings for BITON.',
  ].filter(Boolean).join(' ');
}

async function copyText(text, btn) {
  const original = btn.textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  btn.textContent = 'Copied ✓';
  btn.classList.add('copied');
  setTimeout(() => { btn.textContent = original; btn.classList.remove('copied'); }, 1400);
}

function previewHTML(p) {
  const pv = p.preview || { kind: 'window' };
  if (pv.kind === 'image') {
    return `<img class="thumb" src="${esc(pv.src)}" alt="${esc(pv.alt || p.name + ' screenshot')}" loading="lazy" />`;
  }
  if (pv.kind === 'video') {
    return `<div class="site-art" data-theme="${esc(p.theme || 'dark')}"><video src="${esc(pv.src)}"${pv.poster ? ` poster="${esc(pv.poster)}"` : ""} muted loop playsinline autoplay preload="metadata"></video></div>`;
  }
  return `<div class="site-art" data-theme="${esc(p.theme || 'dark')}"><div class="art-window${pv.dark ? ' dark' : ''}">` +
    `<div class="window-bar"><i></i><i></i><i></i></div><div class="window-inner">` +
    `<small>${esc(p.eyebrow || p.name.toUpperCase())}</small><h4>${esc(p.headline || p.name)}</h4>` +
    (p.sub ? `<p>${esc(p.sub)}</p>` : '') +
    `<span class="window-cta">Open live site ↗</span>` +
    (pv.shape ? '<div class="window-shape"></div>' : '') +
    `</div></div></div>`;
}

function referencePath(p) {
  if (!window.bitOnStatic) return '/' + p.slug;
  if (p.category === 'Mobile apps') return '/categories/mobile-apps/' + p.slug + '.html';
  const folder = ['nxtgen-ai','onyx-audio','palette-studio','northbound','drift','tempo'].includes(p.slug);
  return '/sites/' + p.slug + (folder ? '/index.html' : '.html');
}

function cardHTML(p) {
  const [bg, accent] = [p.palette?.[0] || '#111317', p.palette?.[1] || '#D5FF71'];
  const tags = [p.job, p.cat].filter(Boolean)
    .map(t => `<button type="button" class="ctag" data-tag="${esc(t)}">${esc(t)}</button>`).join('');
  const searchText = [p.search, p.name, p.slug, p.job, p.cat, p.category, p.headline, p.sub, p.theme, p.keywords]
    .join(' ').toLowerCase();
  return `<article class="site-card" data-slug="${esc(p.slug)}" data-category="${esc(p.category)}" data-job="${esc(p.job || '')}" data-cat="${esc(p.cat || '')}" data-search="${esc(searchText)}">` +
    `<div class="palstrip" style="background:linear-gradient(90deg,${esc(bg)} 0 60%,${esc(accent)} 60% 100%)" title="Palette — click a hex to copy">` +
    `<button type="button" class="hex" data-hex="${esc(bg)}">${esc(bg)}</button>` +
    `<button type="button" class="hex" data-hex="${esc(accent)}">${esc(accent)}</button></div>` +
    `<a href="${esc(referencePath(p))}" aria-label="Open ${esc(p.name)} live site">${previewHTML(p)}</a>` +
    `<div class="site-info"><strong>${esc(p.name)}</strong><span class="site-type">${esc(p.kind || 'Live website')}</span></div>` +
    (tags ? `<div class="card-tags">${tags}</div>` : '') +
    `<div class="card-actions"><a class="open-link" href="${esc(referencePath(p))}">Open live site ↗</a>` +
    `<button type="button" class="copy-prompt" data-copy-prompt="${esc(p.slug)}" aria-label="Copy agent prompt for ${esc(p.name)}">Copy prompt</button></div>` +
    `<div class="reference-tools"><button data-tool="inspect">Inspect</button><button data-tool="save">Save</button><button data-tool="mix">Remix ↗</button></div></article>`;
}

function textOn(hex) {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 150 ? '#111' : '#fff';
}

function renderPalettes() {
  const cg = document.getElementById('colorGrid');
  cg.innerHTML = pages.map(p => {
    const [bg, accent] = [p.palette?.[0] || '#111317', p.palette?.[1] || '#D5FF71'];
    return `<div class="color-card"><div class="color-sw">` +
      `<button type="button" style="background:${esc(bg)};color:${textOn(bg)}" data-hex="${esc(bg)}">${esc(bg)}</button>` +
      `<button type="button" style="background:${esc(accent)};color:${textOn(accent)}" data-hex="${esc(accent)}">${esc(accent)}</button></div>` +
      `<div><strong>${esc(p.name)}</strong><span>${esc(p.cat || p.kind || '')}</span></div></div>`;
  }).join('');
}

function updateCounts() {
  const total = pages.length;
  const websites = pages.filter(p => p.category === 'Live websites').length;
  const mobile = pages.filter(p => p.category === 'Mobile apps').length;
  document.querySelectorAll('[data-count="total"]').forEach(el => el.textContent = total);
  document.querySelectorAll('[data-count="websites"]').forEach(el => el.textContent = websites);
  document.querySelectorAll('[data-count="mobile"]').forEach(el => el.textContent = mobile);
  heroSearch.placeholder = `Search ${total} live sites — try “bank”, “food”, “travel”...`;
  document.querySelectorAll('[data-coll]').forEach(el => {
    const n = pages.filter(p => p.cat === el.dataset.coll).length;
    el.textContent = `${n} site${n === 1 ? '' : 's'} · ${el.dataset.coll}`;
  });
}

function filterCards() {
  syncFilters();
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  grid.querySelectorAll('.site-card').forEach(card => {
    const slug = card.dataset.slug;
    const saved = [...collections.values()].some(items=>items.has(slug));
    const save = card.querySelector('[data-tool=save]');
    save.textContent = saved ? '★ Saved' : '☆ Save';
    save.setAttribute('aria-pressed',String(saved));
    const show = (!shelf.value || collections.get(shelf.value).has(slug)) && (active === 'All' || card.dataset.category === active) &&
      (activeJob === 'All' || card.dataset.job === activeJob) &&
      (!q || matchesQuery(card.dataset.search,q));
    card.style.display = show ? '' : 'none';
    if (show) shown++;
  });
  empty.style.display = pages.length && !shown ? 'block' : 'none';
  count.textContent = !pages.length ? 'Loading live sites…'
    : shelf.value || q || active !== 'All' || activeJob !== 'All'
      ? `${shown} of ${pages.length} live sites`
      : `${pages.length} live sites`;
}

function setFilter(f) {
  active = f;
  segBtns.forEach(t => t.classList.toggle('on', t.dataset.filter === f));
  filterCards();
}
function setJob(j) {
  activeJob = j;
  jobChips.forEach(t => t.classList.toggle('on', t.dataset.job === j));
  filterCards();
}
segBtns.forEach(b => b.addEventListener('click', () => setFilter(b.dataset.filter)));
jobChips.forEach(b => b.addEventListener('click', () => {
  setJob(b.dataset.job);
  document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
}));
search.addEventListener('input', filterCards);
heroSearch.addEventListener('input', () => { search.value = heroSearch.value; filterCards(); });
heroSearch.addEventListener('focus', () => {
  document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
});

// One delegated handler for everything rendered from the catalog.
document.addEventListener('click', e => {
  const hex = e.target.closest('[data-hex]');
  if (hex) { copyText(hex.dataset.hex, hex); return; }
  const copyBtn = e.target.closest('[data-copy-prompt]');
  if (copyBtn) {
    const page = pages.find(p => p.slug === copyBtn.dataset.copyPrompt);
    if (page) copyText(buildPrompt(page), copyBtn);
    return;
  }
  const tag = e.target.closest('.ctag');
  if (tag) {
    const t = tag.dataset.tag;
    if (['Travel', 'Finance', 'Food & Drink', 'Fitness', 'Music', 'Video', 'Productivity'].includes(t)) {
      setJob('All'); search.value = t; heroSearch.value = t;
    } else {
      search.value = ''; heroSearch.value = ''; setJob(t);
    }
    filterCards();
    document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const browse = e.target.closest('[data-cat-browse]');
  if (browse) {
    search.value = browse.dataset.catBrowse;
    heroSearch.value = browse.dataset.catBrowse;
    setFilter('All'); setJob('All'); filterCards();
    document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
  }
});

document.querySelectorAll('.faq-q').forEach(btn =>
  btn.addEventListener('click', () => btn.closest('.faq-item').classList.toggle('open')));
document.getElementById('copyPrompt').addEventListener('click', function () {
  copyText(document.getElementById('agentPrompt').textContent.trim(), this);
});

async function loadPages() {
  try {
    const r = await fetch('/api/pages');
    if (!r.ok) throw new Error('api ' + r.status);
    return (await r.json()).pages;
  } catch (e) {
    // Local static preview (no Vercel functions): catalog.json still
    // renders every curated card. Auto-discovery needs /api/pages.
    window.bitOnStatic = true;
    const r = await fetch('/catalog.json');
    if (!r.ok) throw e;
    return (await r.json()).sites.map(s => ({
      ...s,
      kind: s.category === 'Mobile apps' ? 'Mobile app' : 'Live website',
    }));
  }
}

restoreFilters();
loadPages().then(loaded => {
  pages = loaded;
  document.querySelectorAll('.spotlight').forEach(link => {
    const page = pages.find(p => '/'+p.slug === link.pathname);
    if (page) link.href = referencePath(page);
  });
  grid.innerHTML = pages.map(cardHTML).join('');
  renderPalettes();
  updateCounts();
  filterCards();
}).catch(() => {
  grid.innerHTML = '<div class="empty" style="display:block">Could not load the library. ' +
    '<button type="button" class="copy-prompt" onclick="location.reload()">Try again</button></div>';
  count.textContent = 'Library unavailable';
});
