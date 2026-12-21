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
const job = document.querySelector('#job');
const topic = document.querySelector('#topic');
const grid = document.getElementById('library-grid');
const empty = document.getElementById('empty');
const count = document.getElementById('count');
const segBtns = [...document.querySelectorAll('#seg button')];
const savedButton = document.querySelector('#saved');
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
    return `<div class="site-art" data-theme="${esc(p.theme || 'dark')}"><video src="${esc(pv.src)}"${pv.poster ? ` poster="${esc(pv.poster)}"` : ""} muted loop playsinline preload="metadata"></video></div>`;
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
  const folder = ['nxtgen-ai','onyx-audio','palette-studio','northbound','drift','tempo','folia'].includes(p.slug);
  return '/sites/' + p.slug + (folder ? '/index.html' : '.html');
}

function cardHTML(p) {
  const text = [p.search,p.name,p.slug,p.job,p.cat,p.category,p.headline,p.sub,p.theme,p.keywords].join(' ').toLowerCase();
  const category = /^games?$/i.test(p.cat) ? 'Games' : p.category;
  const href = esc(referencePath(p));
  return `<article class="site-card" data-slug="${esc(p.slug)}" data-category="${esc(category)}" data-job="${esc(p.job)}" data-cat="${esc(category==="Games" ? "Games" : p.cat)}" data-search="${esc(text)}">
    <a class="preview" href="${href}" aria-label="Open ${esc(p.name)}">${previewHTML(p)}</a>
    <div class="caption"><a href="${href}">${esc(p.name)}</a>
    <button data-tool="save" aria-label="Save ${esc(p.name)}" title="Save to collection"><svg><use href="#bookmark"/></svg></button></div>
    <div class="tools"><button class="tag">${esc(category==="Games" ? "Games" : p.cat || category)}</button>
    <button data-tool="inspect">Inspect</button><button data-copy-prompt="${esc(p.slug)}">Copy prompt</button><button data-tool="mix">Remix ↗</button></div>
  </article>`;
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

function filterCards() {
  syncFilters();
  const q = search.value.trim().toLowerCase();
  let shown = 0;
  const saved = new Set([...collections.values()].flatMap(group=>[...group]));
  savedButton.setAttribute('aria-pressed',String(Boolean(shelf.value)));
  document.querySelector('#collection').hidden = !saved.size && !shelf.value;
  for(const card of grid.children) {
    const {slug,category,cat,search:text} = card.dataset;
    const save = card.querySelector('[data-tool=save]');
    if (!save) continue;
    save.setAttribute('aria-pressed',String(saved.has(slug)));
    const inShelf = !shelf.value || (shelf.value==='*' ? saved.has(slug) : collections.get(shelf.value)?.has(slug));
    card.hidden = !(inShelf && (active==='All'||category===active) &&
      (!topic.value||cat===topic.value) && (activeJob==='All'||card.dataset.job===activeJob) &&
      (!q||matchesQuery(text,q)));
    if (!card.hidden) shown++;
  }
  syncVideo();
  empty.hidden = !pages.length || shown>0;
  empty.textContent = shelf.value && !saved.size ? 'Bookmark a design to see it here.' : 'No matches. Try another search or clear your filters.';
  document.querySelector('#status').hidden = !(shelf.value||q||active!=='All'||activeJob!=='All'||topic.value);
  count.textContent = shown + ' of ' + pages.length + ' designs';
  segBtns.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===active)));
}
function setFilter(value) {
  active=value;
  filterCards();
}
function setJob(value) {
  job.value=activeJob=value;
  filterCards();
}
segBtns.forEach(b=>b.onclick=()=>setFilter(b.dataset.filter));
job.onchange=()=>setJob(job.value);
topic.onchange=filterCards;
search.oninput=filterCards;
document.querySelector('#finder').onsubmit=e=>{
  e.preventDefault();
  grid.scrollIntoView();
};
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !document.querySelector('dialog[open]') && !e.target.matches('input,select,textarea')){
    e.preventDefault();
    search.focus();
  }
});
const filters=document.querySelector('#filters');
const options=document.querySelector('#options');
filters.onclick=()=>{
  options.hidden=!options.hidden;
  filters.setAttribute('aria-expanded',String(!options.hidden));
};
savedButton.onclick=()=>{
  const show=!shelf.value;
  document.querySelector('#resetLibrary').click();
  shelf.value=show?'*':'';
  filterCards();
  document.querySelector('#library').scrollIntoView();
};
document.querySelector('#clear').onclick=()=>document.querySelector('#resetLibrary').click();
document.querySelector('#sort').onchange=function(){
  const sorted=[...pages];
  if(this.selectedIndex) sorted.sort((a,b)=>(this.selectedIndex===1?1:-1)*a.name.localeCompare(b.name));
  grid.innerHTML=sorted.map(cardHTML).join('');
  filterCards();
};
const motion=document.querySelector('#motion');
const scene = document.querySelector('.scene');
for(let i=0;i<24;i++){
  const mote=document.createElement('i');
  mote.style.left=(48+Math.random()*47)+'%';
  mote.style.top=(25+Math.random()*70)+'%';
  mote.style.animationDelay=(-Math.random()*6)+'s';
  scene.append(mote);
}
function syncVideo(){
  for(const video of grid.querySelectorAll('video')){
    if(scene.closest('.paused') || video.closest('[hidden]')) video.pause();
    else video.play().catch(()=>{});
  }
}
function animateHero(paused){

  document.querySelector('.hero').classList.toggle('paused',paused);
  syncVideo();
  motion.title=paused?'Play animation':'Pause animation';
  motion.setAttribute('aria-label',motion.title);
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
animateHero(reduce.matches);
reduce.onchange=()=>animateHero(reduce.matches);
motion.onclick=()=>animateHero(!motion.closest('.paused'));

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
  const tag=e.target.closest('.tag');
  if(tag){
    topic.value=tag.closest('article').dataset.cat;
    if(options.hidden) filters.click();
    filterCards();
    document.querySelector('#library').scrollIntoView();
  }
});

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

loadPages().then(loaded => {
  const featured = ['wing-notes','pocket-beat','warp-loom','folia','orbitarium','syncopate'];
  pages = [...featured.map(slug=>loaded.find(p=>p.slug===slug)).filter(Boolean),
           ...loaded.filter(p=>!featured.includes(p.slug))];
  pages.forEach(p=>{if(p.cat==='Game') p.cat='Games'});
  for(const [select,key] of [[job,'job'],[topic,'cat']]){
    for(const value of [...new Set(pages.map(p=>p[key]).filter(Boolean))].sort()) select.add(new Option(value,value));
  }
  restoreFilters();
  if(activeJob!=='All'||topic.value) filters.click();
  const mixer=document.querySelector('#mixer');
  mixer.disabled=false;
  mixer.onclick=()=>window.openMixer(grid.querySelector('article:not([hidden])')?.dataset.slug);
  document.querySelector('[data-count]').textContent=pages.length;
  document.getElementById('signalTotal').textContent=pages.length;
  document.getElementById('signalTypes').textContent=[...new Set(pages.map(p=>p.category).filter(Boolean))].length;
  if(window.bitOnStatic) document.querySelector('#mcp a').href='/mcp.html';
  document.querySelectorAll('.flow-card a').forEach(link => {
    const page = pages.find(p => '/'+p.slug === link.pathname);
    if (page) link.href = referencePath(page);
  });
  grid.innerHTML = pages.map(cardHTML).join('');
  renderPalettes();

  filterCards();
}).catch(() => {
  grid.innerHTML = '<div class="empty" style="display:block">Could not load the library. ' +
    '<button type="button" class="copy-prompt" onclick="location.reload()">Try again</button></div>';
  count.textContent = 'Library unavailable';
});
