// Compose a portable brief locally. No project details leave the browser.
(() => {
  const parts = ['Navigation', 'Hero', 'Color palette', 'Typography', 'Pricing', 'Footer', 'Form', 'Gallery', 'Sidebar', 'Data visualization', 'Motion', 'Product controls'];
  const dialog = document.createElement('dialog');
  dialog.id = 'design-mixer';
  dialog.setAttribute('aria-labelledby', 'mix-title');
  dialog.innerHTML = `
    <style>
      #design-mixer{background:var(--panel);color:var(--text);border:1px solid var(--line);width:min(580px,94vw);max-height:90dvh;border-radius:20px;padding:clamp(16px,4vw,28px);overscroll-behavior:contain}
      #design-mixer::backdrop{background:#030408cb;backdrop-filter:blur(6px)}
      #design-mixer h2{font-size:28px;line-height:1.3;margin:0;letter-spacing:-.04em}
      #design-mixer p{color:var(--muted);margin:6px 0 18px}
      #design-mixer .mix-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:12px;margin:14px 0}
      #design-mixer label{display:block;font-size:13px;color:#ccd0d6;min-width:0}
      #design-mixer :is(select,textarea,button){background:var(--bg);color:var(--text);border:1px solid var(--line);border-radius:10px;padding:10px;font:inherit}
      #design-mixer :is(select,textarea){display:block;width:100%;margin-top:5px;font-size:14px}
      #design-mixer textarea{resize:vertical}
      #design-mixer :focus-visible{outline:2px solid var(--lime)}
      #design-mixer summary{cursor:pointer;color:var(--muted)}
      #design-mixer .mix-copy{width:100%;background:var(--lime);color:#101216;font-weight:700;margin-top:16px}
      #design-mixer .mix-close{float:right;font-size:22px;line-height:20px;width:42px}
      #design-mixer output{display:block;text-align:center;color:var(--lime)}
    </style>
    <button class="mix-close" aria-label="Close mixer">×</button>
    <h2 id="mix-title">Design Mixer</h2>
    <p>Pick a reference for each part, then paste the prompt into Daemon or another agent.</p>
    <label>Project brief<textarea rows="2" placeholder="A booking site for a neighborhood pottery studio"></textarea></label>
    <div class="mix-row" id="mix-parts"></div>
    <div class="mix-row">
      <label>Framework<select id="mix-stack"><option>HTML, CSS and JavaScript</option><option>React</option><option>Next.js</option><option>Vue</option></select></label>
      <label>Fidelity<select id="mix-level"><option>Loose inspiration</option><option selected>Balanced</option><option>Close match</option></select></label>
    </div>
    <label>Output<select id="mix-output"><option>Plain prompt</option><option>Daemon CLI (Bash)</option></select></label>
    <details><summary>Preview output</summary><textarea aria-label="Generated prompt" readonly rows="7"></textarea></details>
    <button class="mix-copy">Copy prompt for Daemon</button>
    <output aria-live="polite"></output>`;
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const preview = find('[readonly]');
  const status = find('output');
  const sources = find('#mix-parts');

  function refresh() {
    const refs = new Map();
    sources.querySelectorAll('select').forEach((select, index) => {
      if (!select.value) return;
      const page = pages.find(p => p.slug === select.value);
      if (!refs.has(page)) refs.set(page, []);
      refs.get(page).push(parts[index]);
    });
    const fidelity = [
      'Borrow only the design principles and invent a fresh layout.',
      'Keep the visual hierarchy and adapt details to the project.',
      'Match proportions, spacing and visual rhythm closely while creating original content and assets.'
    ][find('#mix-level').selectedIndex];
    preview.value = [
      'Build an original responsive project using ' + find('#mix-stack').value + '.',
      find('textarea').value.trim(),
      fidelity,
      ...Array.from(refs, ([page, roles]) => [
        roles.join(', ') + ' — ' + page.name,
        roles.includes('Color palette') && page.palette?.join(' '),
        'https://biton.is-a.dev/' + encodeURIComponent(page.slug),
        'https://biton.is-a.dev/api/mcp?tool=get_design&slug=' + encodeURIComponent(page.slug)
      ].filter(Boolean).join('\n')),
      'Specify keyboard focus, loading, empty and error states. Verify at 390, 768 and 1440px. Respect reduced motion. Inspect each live reference and its design files for the assigned parts. Invent missing sections in the same style. Use one cohesive design system, accessible controls and working interactions. Do not clone a site or invent statistics.'
    ].filter(Boolean).join('\n\n');
    const cli = find('#mix-output').selectedIndex === 1;
    if (cli) {
      preview.value = "daemon run '" + preview.value.replaceAll("'", `'"'"'`) + "'";
    }
    find('.mix-copy').textContent = cli ? 'Copy Bash command' : 'Copy prompt for Daemon';
    status.value = '';
    find('.mix-copy').disabled = !refs.size;
    if (!refs.size) status.value = 'Choose at least one reference.';
  }

  dialog.oninput = refresh;
  find('.mix-close').onclick = () => dialog.close();
  find('.mix-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(preview.value);
      status.value = find('#mix-output').selectedIndex ? 'Copied. Review before running in your project folder.' : 'Copied. Paste into Daemon to start building.';
    } catch {
      find('details').open = true;
      preview.focus();
      preview.select();
      status.value = 'Copy the selected prompt manually.';
    }
  };

  window.openMixer = slug => {
    if (!pages.length) return;
    const start = pages.find(p => p.slug === slug) || pages[0];
    const options = pages.map(p => `<option value="${esc(p.slug)}">${esc(p.name)}</option>`).join('');
    sources.innerHTML = parts.map(part => `<label>${part}<select><option value="">Skip</option>${options}</select></label>`).join('');
    sources.querySelectorAll('select').forEach((select, i) => {
      select.value = i < 4 ? start.slug : '';
    });
    find('details').open = false;
    refresh();
    dialog.showModal();
    dialog.scrollTop = 0;
  };
})();
