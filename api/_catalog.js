// Shared catalog for /api/pages and /api/mcp.
//
// The library is discovered from the real files: every .html page in
// sites/ (or sites/<slug>/index.html) and categories/*/*.html becomes a
// card automatically. catalog.json only *enriches* known pages with a
// curated job, category, palette and preview copy — a page with no
// catalog entry still appears, with its title, headline and colours
// extracted from its own HTML.
const fs = require("node:fs");
const path = require("node:path");

function decode(s) {
  return String(s || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ").trim();
}

function extract(html, slug) {
  const title = decode((html.match(/<title>([^<]+)<\/title>/i) || [])[1]);
  const desc = decode((html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i) || [])[1]);
  const h1 = decode((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || [])[1]);
  // Most-used hex colours in the page, darkest/most saturated pair first.
  const freq = new Map();
  for (const m of html.matchAll(/#([0-9a-f]{6})\b/gi)) {
    const hex = "#" + m[1].toUpperCase();
    freq.set(hex, (freq.get(hex) || 0) + 1);
  }
  const colours = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h);
  const lum = (h) => {
    const n = parseInt(h.slice(1), 16);
    return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  };
  const bg = colours.find((h) => lum(h) < 60) || colours.find((h) => lum(h) > 200) || "#111317";
  const accent = colours.find((h) => h !== bg && lum(h) > 60 && lum(h) < 235) || "#D5FF71";
  const name = title.split(/[—|·-]/)[0].trim() ||
    slug.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  return {
    name,
    headline: h1 || name,
    sub: desc.slice(0, 90),
    palette: [bg, accent],
    theme: lum(bg) < 90 ? "dark" : "slate",
  };
}

function discover(root) {
  const found = [];
  const sitesDir = path.join(root, "sites");
  if (fs.existsSync(sitesDir)) {
    for (const e of fs.readdirSync(sitesDir, { withFileTypes: true })) {
      if (e.isFile() && e.name.endsWith(".html")) {
        found.push({ slug: e.name.slice(0, -5), file: path.join(sitesDir, e.name), category: "Live websites" });
      } else if (e.isDirectory()) {
        const idx = path.join(sitesDir, e.name, "index.html");
        if (fs.existsSync(idx)) found.push({ slug: e.name, file: idx, category: "Live websites" });
      }
    }
  }
  const catsDir = path.join(root, "categories");
  if (fs.existsSync(catsDir)) {
    for (const c of fs.readdirSync(catsDir, { withFileTypes: true })) {
      if (!c.isDirectory()) continue;
      const dir = path.join(catsDir, c.name);
      for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
        if (f.isFile() && f.name.endsWith(".html")) {
          found.push({
            slug: f.name.slice(0, -5),
            file: path.join(dir, f.name),
            category: c.name === "mobile-apps" ? "Mobile apps" : "Live websites",
          });
        }
      }
    }
  }
  return found;
}

function loadCatalog(root) {
  try {
    const data = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));
    return { version: data.version || null, bySlug: new Map((data.sites || []).map((s) => [s.slug, s])), order: (data.sites || []).map((s) => s.slug) };
  } catch (e) {
    return { version: null, bySlug: new Map(), order: [] };
  }
}

// Every live page, enriched. Catalog order first (curated), then any
// newly discovered pages alphabetically — so adding a file adds a card.
// On Vercel the catalog is baked at build time into _generated.js
// (scripts/build-catalog.js); locally we scan the filesystem.
function generated() {
  try { return require("./_generated.js"); } catch (e) { return null; }
}

function listPages(root = process.cwd(), opts = {}) {
  if (!opts.forceScan) {
    const gen = generated();
    if (gen) return { version: gen.version, pages: gen.pages };
  }
  const catalog = loadCatalog(root);
  const pages = discover(root).map(({ slug, file, category }) => {
    let html = "";
    try { html = fs.readFileSync(file, "utf8"); } catch (e) {}
    const auto = extract(html, slug);
    const meta = catalog.bySlug.get(slug) || {};
    const page = {
      slug,
      url: "/" + slug,
      path: "/" + path.relative(root,file).split(path.sep).join("/"),
      keywords: meta.keywords || "",
      title: meta.name || auto.name,
      name: meta.name || auto.name,
      kind: category === "Mobile apps" ? "Mobile app" : "Live website",
      category: meta.category || category,
      job: meta.job || "",
      cat: meta.cat || "",
      search: meta.search || "",
      palette: meta.palette || auto.palette,
      theme: meta.theme || auto.theme,
      eyebrow: meta.eyebrow || ((meta.name || auto.name).toUpperCase() + (meta.cat ? " / " + meta.cat.toUpperCase() : "")),
      headline: meta.headline || auto.headline,
      sub: meta.sub || auto.sub,
      preview: meta.preview || { kind: "window", dark: auto.theme === "dark", shape: false },
      curated: Boolean(catalog.bySlug.has(slug)),
    };
    page.prompt = buildPrompt(page);
    return page;
  });
  const rank = (p) => {
    const i = catalog.order.indexOf(p.slug);
    return i === -1 ? catalog.order.length : i;
  };
  pages.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  return { version: catalog.version, pages };
}

function buildPrompt(p) {
  const bits = [
    `Use BITON at https://biton.is-a.dev — a free, open library of real, working websites.`,
    `Start from "${p.name}" (${p.kind.toLowerCase()}${p.cat ? ", " + p.cat : ""}${p.job ? ", for " + p.job.toLowerCase() : ""}) at https://biton.is-a.dev${p.url} and open it to click through the real thing.`,
    `Get its whole code first: https://biton.is-a.dev/api/mcp?tool=get_design&slug=${p.slug} — read 'code' and every file in 'files' before rebuilding.`,
    p.headline ? `Its idea: "${p.headline}"${p.sub ? " " + p.sub : ""}` : "",
    p.palette && p.palette.length ? `Palette: ${p.palette.join(" + ")}.` : "",
    `Build an original version for my project from its palette, typography, spacing, flow and components — do not copy it 1:1, and do not invent view counts, reviews or rankings for BITON.`,
  ];
  return bits.filter(Boolean).join(" ");
}

function findPageFile(root, slug) {
  const hit = discover(root).find((p) => p.slug === slug);
  return hit ? hit.file : null;
}

// Every file that makes up a page. Folder sites (sites/<slug>/index.html
// plus app.js/styles.css/…) return all their text files so an agent gets
// the whole working site, not just the HTML shell. Binary assets and
// vendored bundles over 300 KB are listed, not inlined.
const TEXT_EXT = new Set([".html", ".js", ".css", ".json", ".svg", ".md", ".txt"]);
function pageFiles(root, slug, opts = {}) {
  if (!opts.forceScan) {
    const gen = generated();
    if (gen && gen.bundles[slug]) return { main: slug, ...gen.bundles[slug] };
    if (gen) return null;
  }
  const main = findPageFile(root, slug);
  if (!main) return null;
  const files = {};
  const assets = [];
  const add = (abs, rel) => {
    const bytes = fs.statSync(abs).size;
    if (TEXT_EXT.has(path.extname(abs).toLowerCase()) && bytes <= 300 * 1024) {
      files[rel] = fs.readFileSync(abs, "utf8");
    } else {
      assets.push({ path: rel, url: "https://biton.is-a.dev/" + path.relative(root,abs).split(path.sep).map(encodeURIComponent).join("/"), bytes, note: bytes > 300 * 1024 ? "too large to inline — fetch it from the live site" : "binary asset — fetch it from the live site" });
    }
  };
  const dir = path.dirname(main);
  const isFolderSite = path.basename(main) === "index.html" && path.basename(dir) === slug;
  if (!isFolderSite) {
    add(main, path.basename(main));
    const meta = loadCatalog(root).bySlug.get(slug);
    const extra = new Set(meta?.assets || []);
    for (const match of files[path.basename(main)]?.matchAll(/\/(previews\/[\w-]+\.(?:jpg|png|webp))/g) || []) {
      extra.add(match[1]);
    }
    for (const rel of extra) {
      if (!/^(art|previews|sites|categories|fonts)\/[\w./-]+$/.test(rel) || rel.includes("..")) {
        throw Error("Invalid catalog asset: " + rel);
      }
      add(path.join(root,rel),rel);
    }
  } else {
    const walk = (d, rel) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (e.name.startsWith(".")) continue;
        const abs = path.join(d, e.name);
        const r = rel ? rel + "/" + e.name : e.name;
        if (e.isDirectory()) walk(abs, r);
        else if (e.isFile()) add(abs, r);
      }
    };
    walk(dir, "");
    // Include shared motion controls alongside the individual effect source.
    if (files["index.html"]?.includes('href="/sites/motion/base.css"')) {
      for (const file of ["base.css", "input.js"]) {
        add(path.join(root, "sites", "motion", file), "sites/motion/" + file);
      }
    }
  }
  return { main, files, assets };
}

module.exports = { listPages, buildPrompt, findPageFile, pageFiles, extract };
