const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { findPageFile } = require("../api/_catalog");
const components = require("../api/_components");
const handler = require("../api/mcp");

function request(query, status = 200) {
  return handler({ query }, {
    setHeader() {},
    status(value) { assert.equal(value, status); return this; },
    send(body) { return JSON.parse(body); },
  });
}

test("curated routes and local preview images resolve", () => {
  for (const { slug, preview } of require("../catalog.json").sites) {
    assert.ok(findPageFile(process.cwd(), slug), slug);
    if (preview?.src && !/^https?:/.test(preview.src)) {
      assert.ok(fs.existsSync(preview.src.replace(/^\//, "").split("?")[0]), preview.src);
    }
  }
});

test("nested blocks keep their source order and ignore script text", () => {
  const source = '<script>"<nav></nav>"</script><!-- <form></form> --><section><section>nested</section></section>';
  const items = components(source);
  assert.deepEqual(items.map(c => source.slice(c.start, c.end)), [
    "<section><section>nested</section></section>", "<section>nested</section>",
  ]);
});

test("agents can list and fetch just the hero", () => {
  const slug = "pulse-fitness";
  const { components } = request({ tool: "list_components", slug });
  const { id } = components.find(c => c.label === "hero");
  const result = request({ tool: "get_component", slug, id });
  assert.match(result.code, /^<section class="hero"/);
  assert.doesNotMatch(result.code, /<footer/);
  request({ tool: "get_component", slug, id: "missing" }, 404);
  request({ tool: "list_components", slug: "../bad" }, 400);
});
