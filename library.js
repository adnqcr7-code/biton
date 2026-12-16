// Personal collections stay local. Only public catalog filters go into URLs.
const shelf = document.querySelector('#shelf');
const storageKey = 'biton.collections.v1';
const collections = new Map([['Favorites', new Set()]]);
try {
  for (const [name, items] of JSON.parse(localStorage.getItem(storageKey) || '[]')) {
    if (typeof name === 'string' && name && Array.isArray(items)) collections.set(name, new Set(items));
  }
} catch { /* Storage can be disabled. */ }

function refreshShelves() {
  const previous = shelf.value;
  shelf.replaceChildren(new Option('All references', ''));
  for (const [name, items] of collections) shelf.add(new Option(name+' ('+items.size+')', name));
  shelf.value = previous;
}
refreshShelves();
shelf.onchange = () => filterCards();

function editCollections(slug) {
  const dialog = document.querySelector('#saveDialog');
  const list = dialog.querySelector('fieldset');
  list.replaceChildren();
  for (const [name, items] of collections) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = items.has(slug);
    input.value = name;
    label.append(input, ' '+name);
    list.append(label);
  }
  const form = dialog.querySelector('form');
  form.elements.newName.value = '';
  form.onsubmit = event => {
    event.preventDefault();
    for (const box of list.querySelectorAll('input')) {
      const items = collections.get(box.value);
      if (box.checked) items.add(slug);
      else items.delete(slug);
    }
    const name = form.elements.newName.value.trim();
    if (name) {
      if (!collections.has(name)) collections.set(name, new Set());
      collections.get(name).add(slug);
    }
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(collections, ([key,set]) => [key,[...set]])));
    } catch { document.querySelector('#saveWarning').hidden = false; }
    refreshShelves();
    filterCards();
    dialog.close();
  };
  dialog.showModal();
}

// Accept one insertion, deletion, substitution or adjacent transposition.
function nearWord(a,b) {
  if (Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while (i<a.length && a[i]===b[i]) i++;
  if (a.length!==b.length) return a.length>b.length
    ? a.slice(i+1)===b.slice(i) : a.slice(i)===b.slice(i+1);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
function matchesQuery(text,query) {
  const words = text.split(/[^\p{L}\p{N}]+/u);
  return query.split(/\s+/).every(term => text.includes(term) ||
    (term.length>=4 && words.some(word=>nearWord(term,word))));
}

function restoreFilters() {
  const params = new URLSearchParams(location.search);
  search.value = params.get('q') || '';
  active = segBtns.find(b=>b.dataset.filter===params.get('type'))?.dataset.filter || 'All';
  activeJob = jobChips.find(b=>b.dataset.job===params.get('job'))?.dataset.job || 'All';
  segBtns.forEach(b=>b.classList.toggle('on',b.dataset.filter===active));
  jobChips.forEach(b=>b.classList.toggle('on',b.dataset.job===activeJob));
}
function syncFilters() {
  heroSearch.value = search.value;
  const url = new URL(location.href);
  for (const [key,value] of [['q',search.value.trim()],['type',active==='All'?'':active],['job',activeJob==='All'?'':activeJob]]) {
    if (value) url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  if (url.href!==location.href) history.replaceState(history.state,'',url);
}
document.querySelector('#resetLibrary').onclick = () => {
  shelf.value = '';
  search.value = '';
  setJob('All');
  setFilter('All');
};
document.querySelector('#library-grid').addEventListener('click',event=>{
  const action = event.target.closest('[data-tool]');
  if (!action) return;
  const slug = action.closest('article').dataset.slug;
  if (action.dataset.tool==='save') editCollections(slug);
  if (action.dataset.tool==='inspect') window.openInspector(slug);
  if (action.dataset.tool==='mix') window.openMixer(slug);
});
