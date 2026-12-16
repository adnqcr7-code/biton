(() => {
  const styles = document.createElement('style');
  styles.textContent = `
  body:has(.bi-view[open]){overflow:hidden}
  .bi-view{margin:auto;width:min(1500px,96vw);height:94dvh;max-width:none;max-height:none;padding:0;border:1px solid var(--line);border-radius:18px;background:var(--panel);color:var(--text);font-size:13px}
  .bi-view::backdrop{background:#020306da}
  .bi-view[open]{display:grid;grid-template-rows:auto minmax(0,1fr);grid-template-columns:minmax(0,1fr) 275px}
  .bi-bar{grid-column:1/-1;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--line)}
  .bi-bar strong{margin-right:auto;font-size:15px}
  .bi-view :is(select,button){font:inherit;color:inherit;background:var(--panel2);border:1px solid var(--line);border-radius:10px;padding:9px;cursor:pointer;max-width:100%}
  .bi-view :is(select,button):hover{border-color:var(--lime)}
  .bi-view .bi-mix{background:var(--lime);color:#101216;font-weight:700}
  .bi-stage{position:relative;overflow:hidden;background:radial-gradient(#303236 1px,transparent 1px) 0 0/16px 16px,var(--bg)}
  .bi-stage iframe{border:0;position:absolute;top:0;transform-origin:top left;background:white;color-scheme:light}
  .bi-view aside{padding:18px;overflow:auto;display:flex;flex-direction:column;gap:12px;border-left:1px solid var(--line)}
  .bi-view aside>*{flex:none}
  .bi-view aside label{display:grid;gap:6px;color:var(--muted)}
  .bi-view aside select{width:100%;color:var(--text);min-width:0}
  .bi-view dl{display:grid;gap:6px;margin:0;grid-template-columns:auto 1fr;font-size:12px}
  .bi-view dt{color:var(--muted)}
  .bi-view dd{margin:0;text-align:right;overflow-wrap:anywhere}
  .bi-colors{display:flex;gap:4px}
  .bi-colors span{height:25px;flex:1;border-radius:6px;border:1px solid var(--line)}
  @media(max-width:760px){
    .bi-view[open]{grid-template-columns:100%;grid-template-rows:auto minmax(0,1fr) min(37dvh,290px)}
    .bi-view aside{border-top:1px solid var(--line);padding:12px}
    .bi-bar{padding:8px;gap:6px}.bi-bar strong{font-size:13px}
  }`;
  document.head.append(styles);

  window.openInspector = slug => {
    const page = pages.find(p => p.slug === slug);
    if (!page || !/^[a-z0-9-]+$/.test(slug)) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'bi-view';
    dialog.setAttribute('aria-label', 'Design inspector');
    dialog.innerHTML = `
      <div class="bi-bar"><strong></strong>
        <select aria-label="Preview width">
          <option value="1280">Desktop · 1280</option><option value="768">Tablet · 768</option><option value="390">Mobile · 390</option>
        </select>
        <button aria-label="Close inspector">✕</button>
      </div>
      <div class="bi-stage"></div>
      <aside>
        <label>Component<select disabled><option>Loading preview…</option></select></label>
        <div class="bi-colors"></div>
        <dl></dl>
        <label>Export tokens<select class="bi-format"><option>JSON</option><option>CSS</option><option>Tailwind v4</option></select></label>
        <button class="bi-download" disabled>Download tokens ↓</button>
        <button class="bi-mix">Open Design Mixer ↗</button>
      </aside>`;
    const get = selector => dialog.querySelector(selector);
    get('strong').textContent = page.name;
    get('.bi-bar button').onclick = () => dialog.close();
    get('.bi-mix').onclick = () => { dialog.close(); window.openMixer(slug); };
    const size = get('select');
    const components = get('aside select');
    const stage = get('.bi-stage');
    const frame = document.createElement('iframe');
    frame.title = page.name + ' live preview';
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    const mobile = page.category === 'Mobile apps';
    if (mobile || innerWidth < 761) size.value = '390';
    let elements = [];
    const palette = page.palette || [];
    palette.forEach(color => {
      const chip = document.createElement('span');
      chip.style.backgroundColor = chip.title = color;
      get('.bi-colors').append(chip);
    });

    function inspect() {
      const element = elements[components.selectedIndex];
      if (!element) return;
      const style = frame.contentWindow.getComputedStyle(element);
      const tokens = Object.fromEntries(palette.map((c, i) => ['color-brand-' + (i+1), c]));
      get('dl').replaceChildren();
      for (const [name,key,property] of [
        ['Font','font-reference','fontFamily'], ['Size','text-reference','fontSize'],
        ['Weight','font-weight-reference','fontWeight'], ['Leading','leading-reference','lineHeight'],
        ['Text','color-ink','color'], ['Fill','color-surface','backgroundColor'],
        ['Padding','padding-reference','padding'], ['Radius','radius-reference','borderRadius'],
        ['Animation','animation-name','animationName'], ['Transition','transition-time','transitionDuration']
      ]) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = name;
        dd.textContent = tokens[key] = style[property];
        get('dl').append(dt, dd);
      }
      get('.bi-download').disabled = false;
      get('.bi-download').onclick = () => {
        const format = get('.bi-format').value;
        const json = format === 'JSON';
        const data = json ? JSON.stringify(tokens, null, 2) :
          (format === 'CSS' ? ':root' : '@theme static') + ' {\n' +
          Object.entries(tokens).map(([k,v]) => '  --' + k + ': ' + v + ';').join('\n') + '\n}';
        const link = document.createElement('a');
        link.download = slug + '-' + element.localName + (json ? '.json' : '.css');
        link.href = URL.createObjectURL(new Blob([data], {type:json ? 'application/json' : 'text/css'}));
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      };
    }

    function resize() {
      const width = Number(size.value);
      const scale = Math.min(1, stage.clientWidth / width);
      if (!scale) return;
      Object.assign(frame.style, {width: width+'px', height: Math.ceil(stage.clientHeight / scale)+'px',
        left: (stage.clientWidth - width * scale)/2+'px', transform:'scale('+scale+')'});
      requestAnimationFrame(inspect);
    }
    size.onchange = resize;
    const observer = new ResizeObserver(resize);
    dialog.onclose = () => { observer.disconnect(); elements = []; dialog.remove(); };
    document.body.append(dialog);
    dialog.showModal();
    observer.observe(stage);
    resize();
    components.onchange = () => {
      const element = elements[components.selectedIndex];
      element.scrollIntoView({block:'center'});
      element.animate([{outline:'4px solid #9bcb34'}, {outline:'4px solid transparent'}], 1200);
      inspect();
    };
    frame.onload = () => {
      const doc = frame.contentDocument;
      elements = [];
      components.disabled = get('.bi-download').disabled = true;
      components.replaceChildren(new Option('Preview unavailable'));
      get('dl').replaceChildren();
      if (!doc?.body || !doc.body.childElementCount) return;
      elements = [...doc.querySelectorAll('body,header,nav,main,section,article,footer,h1,h2,button,form,.hero,.pricing,[role="navigation"]')];
      components.replaceChildren(...elements.map((el, i) => {
        const title = el.getAttribute('aria-label') || el.id || el.textContent.trim().replace(/\s+/g,' ').slice(0,42);
        return new Option(i ? el.localName + ' · ' + title : 'Page defaults', i);
      }));
      components.disabled = false;
      inspect();
    };
    frame.src = '/' + slug;
    if (window.bitOnStatic) {
      const folder = ['nxtgen-ai','onyx-audio','palette-studio','northbound','drift','tempo'].includes(slug);
      frame.src = (mobile ? '/categories/mobile-apps/' : '/sites/') + slug + (folder ? '/index.html' : '.html');
    }
    stage.append(frame);
  };
})();
