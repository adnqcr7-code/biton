// Run: node --test
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { listPages, extract } = require("../api/_catalog.js");

const root = path.join(__dirname, "..");

test("every page file becomes a card, with prompt + palette", () => {
  const { pages } = listPages(root, { forceScan: true });
  const files = [
    ...fs.readdirSync(path.join(root, "sites")).filter((f) => f.endsWith(".html")),
    ...fs.readdirSync(path.join(root, "sites"), { withFileTypes: true })
      .filter((e) => e.isDirectory() && fs.existsSync(path.join(root, "sites", e.name, "index.html"))),
    ...fs.readdirSync(path.join(root, "categories", "mobile-apps")).filter((f) => f.endsWith(".html")),
  ];
  assert.equal(pages.length, files.length);
  for (const p of pages) {
    assert.ok(p.name && p.url === "/" + p.slug, p.slug);
    assert.equal(p.palette.length, 2, p.slug);
    assert.ok(p.prompt.includes("slug=" + p.slug), p.slug);
    assert.ok(p.prompt.includes(p.palette[0]), p.slug);
  }
  assert.equal(new Set(pages.map((p) => p.slug)).size, pages.length, "slugs unique");
});

test("an uncurated page still gets a card from its own HTML", () => {
  const auto = extract(
    '<title>Zebra — Widgets</title><meta name="description" content="Widgets.">' +
    "<style>body{background:#101418;color:#FFAA00}</style><h1>Widgets, sorted.</h1>",
    "zebra"
  );
  assert.equal(auto.name, "Zebra");
  assert.equal(auto.headline, "Widgets, sorted.");
  assert.deepEqual(auto.palette, ["#101418", "#FFAA00"]);
});

test("motion references are individually addressable and include their controls", () => {
  const { pageFiles } = require("../api/_catalog.js");
  const { pages } = listPages(root, { forceScan: true });
  for (const slug of [
    "before-after-hero", "liquid-distortion", "venom-button", "spiral-gallery",
    "particle-portrait", "image-accordion", "ascii-animation", "parallax-depth",
    "dither-explosion", "exploded-view",
  ]) {
    assert.ok(pages.some(page => page.url === "/" + slug), slug);
    const { files } = pageFiles(root, slug, { forceScan: true });
    assert.ok(files["index.html"].includes("/sites/" + slug + "/app.js"), slug);
    for (const file of ["app.js", "sites/motion/input.js", "sites/motion/base.css"]) {
      assert.ok(files[file], slug + " missing " + file);
    }
  }
});
