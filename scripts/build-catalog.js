// Build step (Vercel buildCommand): scan sites/ + categories/ and bake
// the catalog into api/_generated.js. Serverless functions cannot rely
// on reading the repo filesystem at runtime, so the discovered pages,
// their metadata/prompts, and every text file get bundled here instead.
// Locally, api/_catalog.js falls back to scanning the filesystem when
// this file is absent.
const fs = require("node:fs");
const path = require("node:path");
const { listPages, pageFiles } = require("../api/_catalog.js");

const root = path.join(__dirname, "..");
const { version, pages } = listPages(root, { forceScan: true });
const bundles = {};
for (const page of pages) {
  const bundle = pageFiles(root, page.slug, { forceScan: true });
  bundles[page.slug] = { files: bundle.files, assets: bundle.assets };
}
const out = path.join(root, "api", "_generated.js");
fs.writeFileSync(out, "module.exports = " + JSON.stringify({ version, pages, bundles }) + ";\n");
console.log(`build-catalog: ${pages.length} pages -> api/_generated.js (${fs.statSync(out).size} bytes)`);
