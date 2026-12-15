// GET /api/mcp?tool=list_pages | search_designs&q= | get_design&slug= | get_stats
// Agent access to the same auto-discovered catalog the home page uses.
const fs = require("node:fs");
const { listPages, pageFiles } = require("./_catalog.js");

module.exports = function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  const tool = req.query.tool || "list";
  const { version, pages } = listPages();
  if (tool === "list" || tool === "list_pages") {
    return res.status(200).send(JSON.stringify({ tool: "list_pages", version, count: pages.length, pages }));
  }
  if (tool === "search" || tool === "search_designs") {
    const q = String(req.query.q || "").trim().toLowerCase();
    const hits = q
      ? pages.filter((p) => [p.name, p.slug, p.kind, p.category, p.job, p.cat, p.search, p.headline]
          .join(" ").toLowerCase().includes(q))
      : pages;
    return res.status(200).send(JSON.stringify({ tool: "search_designs", query: q, count: hits.length, pages: hits }));
  }
  if (tool === "get_design" || tool === "get_page") {
    const slug = String(req.query.slug || "").trim();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return res.status(400).send(JSON.stringify({ error: "Invalid slug." }));
    const bundle = pageFiles(process.cwd(), slug);
    if (!bundle) return res.status(404).send(JSON.stringify({ error: "No page found for slug: " + slug }));
    const code = bundle.files["index.html"] || Object.values(bundle.files)[0] || "";
    const meta = pages.find((p) => p.slug === slug) || { slug, url: "/" + slug };
    return res.status(200).send(JSON.stringify({
      tool: "get_design", ...meta, code, code_bytes: Buffer.byteLength(code, "utf8"),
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
      { name: "list_pages", usage: "/api/mcp?tool=list_pages", returns: "Every live page with slug, name, url, kind, job, category, palette and a ready-to-paste prompt." },
      { name: "search_designs", usage: "/api/mcp?tool=search_designs&q=bank", returns: "Pages matching the query across name, job, category and keywords." },
      { name: "get_design", usage: "/api/mcp?tool=get_design&slug=pulse-fitness", returns: "The page's metadata, prompt, its HTML in 'code', and every text file (HTML/JS/CSS) in 'files' — read them all before you rebuild from it." },
      { name: "get_stats", usage: "/api/mcp?tool=get_stats", returns: "How many live pages there are, counted from the real files." },
    ],
    docs: "/mcp",
    site: "https://biton.is-a.dev",
  }));
};
