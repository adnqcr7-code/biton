// GET /api/mcp?tool=list_pages | search_designs&q= | get_design&slug= | get_screenshot&slug= | get_stats
// list_pages/search_designs return a COMPACT page list by default: the full
// catalog (prompts, search text, headlines) was ~60KB and agent tool outputs
// truncated it mid-JSON. Add &full=1 for the old full records, or page
// through with &limit=&offset=.
// Agent access to the same auto-discovered catalog the home page uses.
const components = require("./_components.js");
const { listPages, pageFiles } = require("./_catalog.js");


const SITE = "https://biton.is-a.dev";

// Absolute screenshot URL for a page, or null when it has no image preview.
// Agents without a browser/screenshot tool can fetch this image directly.
function screenshotOf(page) {
  const src = page && page.preview && page.preview.kind === "image" ? page.preview.src : null;
  return src ? SITE + (src.startsWith("/") ? src : "/" + src) : null;
}

// The fields an agent needs to PICK a page. The prompt and other long copy
// only matter after picking, and get_design returns them for that one page.
function compact(page) {
  return {
    slug: page.slug,
    name: page.name,
    url: SITE + page.url,
    job: page.job,
    palette: page.palette,
    screenshot: screenshotOf(page),
  };
}

function pageList(req, pages) {
  if (String(req.query.full || "") === "1") return { pages, returned: pages.length };
  const offset = Math.max(0, parseInt(req.query.offset, 10) || 0);
  const rawLimit = parseInt(req.query.limit, 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, pages.length) : pages.length;
  const slice = pages.slice(offset, offset + limit).map(compact);
  const next = offset + slice.length < pages.length ? offset + slice.length : null;
  return { pages: slice, returned: slice.length, offset, next_offset: next };
}

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  const tool = req.query.tool || "list";
  const { version, pages } = listPages();
  if (tool === "list" || tool === "list_pages") {
    const list = pageList(req, pages);
    return res.status(200).send(JSON.stringify({
      tool: "list_pages", version, count: pages.length, ...list,
      hint: "Compact list. get_design=full code+prompt, get_screenshot=image. &full=1, &limit=&offset= available.",
    }));
  }
  if (tool === "search" || tool === "search_designs") {
    const q = String(req.query.q || "").trim().toLowerCase();
    const hits = q
      ? pages.filter((p) => [p.name, p.slug, p.kind, p.category, p.job, p.cat, p.search, p.headline]
          .join(" ").toLowerCase().includes(q))
      : pages;
    const list = pageList(req, hits);
    return res.status(200).send(JSON.stringify({ tool: "search_designs", query: q, count: hits.length, ...list }));
  }
  if (tool === "get_screenshot" || tool === "screenshot") {
    const slug = String(req.query.slug || "").trim();
    const page = pages.find((p) => p.slug === slug);
    if (!page) return res.status(404).send(JSON.stringify({ error: "No page found for slug: " + slug }));
    const screenshot = screenshotOf(page);
    if (!screenshot) return res.status(404).send(JSON.stringify({ error: "No screenshot for slug: " + slug, url: SITE + page.url }));
    // &format=image (or &redirect=1): hand back the image itself, for tools
    // that fetch a URL and show/attach whatever comes back.
    if (String(req.query.format || "") === "image" || String(req.query.redirect || "") === "1") {
      res.setHeader("Location", screenshot);
      return res.status(302).send("");
    }
    return res.status(200).send(JSON.stringify({
      tool: "get_screenshot", slug, name: page.name, url: SITE + page.url,
      screenshot, alt: (page.preview && page.preview.alt) || page.name,
      note: "Fetch the screenshot URL to see this page without a browser. Add &format=image to get the image directly from this endpoint.",
    }));
  }
  if (["get_design", "get_page", "list_components", "get_component"].includes(tool)) {
    const slug = String(req.query.slug || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return res.status(400).send(JSON.stringify({ error: "Invalid slug." }));
    const bundle = pageFiles(process.cwd(), slug);
    if (!bundle) return res.status(404).send(JSON.stringify({ error: "No page found for slug: " + slug }));
    const code = bundle.files["index.html"] || Object.values(bundle.files)[0] || "";
    if (tool === "list_components" || tool === "get_component") {
      const items = components(code);
      if (tool === "list_components") {
        const summary = items.map(({ id, tag, label }) => ({ id, tag, label }));
        return res.status(200).send(JSON.stringify({ tool, slug, components: summary }));
      }
      const item = items.find(c => c.id === req.query.id);
      if (!item) return res.status(404).send(JSON.stringify({ error: "Unknown component. See list_components for valid IDs." }));
      const { id, tag, label, start, end } = item;
      return res.status(200).send(JSON.stringify({
        tool, slug, id, tag, label, code: code.slice(start, end),
        design: "/api/mcp?tool=get_design&slug=" + slug,
      }));
    }
    const meta = pages.find((p) => p.slug === slug) || { slug, url: "/" + slug };
    return res.status(200).send(JSON.stringify({
      tool: "get_design", ...meta, screenshot: screenshotOf(meta), code, code_bytes: Buffer.byteLength(code, "utf8"),
      files: bundle.files, assets: bundle.assets,
      note: "Read every file in 'files' before rebuilding — folder sites split HTML, JS and CSS. 'assets' are binary/large files to fetch from https://biton.is-a.dev" + meta.url,
    }));
  }
  if (tool === "get_stats") {
    return res.status(200).send(JSON.stringify({
      tool: "get_stats", version, count: pages.length,
      websites: pages.filter((p) => p.category === "Live websites").length,
      mobileApps: pages.filter((p) => p.category === "Mobile apps").length,
    }));
  }
  return res.status(200).send(JSON.stringify({
    name: "BITON MCP",
    description: "BITON is a free, open library of real, working websites. Use these tools to find a page, then get its whole code.",
    tools: [
      { name: "list_pages", usage: "/api/mcp?tool=list_pages", returns: "Every live page, compact (slug, name, url, job, palette, screenshot) so the response is never truncated. &limit=&offset= pages through; &full=1 returns full records incl. prompts." },
      { name: "search_designs", usage: "/api/mcp?tool=search_designs&q=bank", returns: "Pages matching the query across name, job, category and keywords, in the same compact shape as list_pages." },
      { name: "get_screenshot", usage: "/api/mcp?tool=get_screenshot&slug=pulse-fitness", returns: "The page's real screenshot URL — see the design without a browser. Add &format=image to get the image itself." },
      { name: "get_design", usage: "/api/mcp?tool=get_design&slug=pulse-fitness", returns: "The page's metadata, prompt, its HTML in 'code', and every text file (HTML/JS/CSS) in 'files' — read them all before you rebuild from it." },
      { name: "list_components", usage: "/api/mcp?tool=list_components&slug=pulse-fitness", returns: "Static semantic blocks in source order." },
      { name: "get_component", usage: "/api/mcp?tool=get_component&slug=pulse-fitness&id=section-1", returns: "One HTML fragment. Use get_design for shared CSS and JS." },
      { name: "get_stats", usage: "/api/mcp?tool=get_stats", returns: "How many live pages there are, counted from the real files." },
    ],
    docs: "/mcp",
    site: "https://biton.is-a.dev",
  }));
};
