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

test("ranked search combines nonadjacent terms and preserves paging",()=>{
  const result=request({tool:"search_designs",q:"show me a red automotive showroom with scroll",limit:"1"});
  assert.equal(result.pages[0].slug,"veloce");
  assert.equal(request({tool:"search",q:"pulse fitness"}).pages[0].slug,"pulse-fitness");
  assert.equal(request({tool:"search",q:"blue satellite"}).pages[0].slug,"umbra");
  assert.equal(request({tool:"search",q:"zzzzquux"}).count,0);
});

test("file access is limited to an exact bundle member",()=>{
  const slug="folia";
  const summary=request({tool:"get_summary",slug});
  assert.ok(summary.dependencies.files.includes("index.html"));
  assert.ok(!("code" in summary));
  assert.match(request({tool:"get_file",slug,file:"index.html"}).code,/Folia/i);
  for(const file of ["../VERSION","constructor","__proto__","/etc/hosts"])request({tool:"get_file",slug,file},404);
  assert.ok(request({tool:"get_tokens",slug:"haven-home"}).variables["--olive"]);
});

test("catalog paths and local assets resolve from static and generated records",()=>{
  const {listPages}=require('../api/_catalog');
  const pages=listPages(process.cwd(),{forceScan:true}).pages;
  const catalog=require('../catalog.json');
  assert.equal(catalog.version,fs.readFileSync('VERSION','utf8').trim());
  for(const site of catalog.sites){
    const page=pages.find(p=>p.slug===site.slug);
    assert.equal(site.path,page.path);
    assert.ok(fs.existsSync('.'+site.path));
    const info=request({tool:'get_summary',slug:site.slug});
    assert.ok(fs.existsSync('.'+new URL(info.screenshot).pathname));
    for(const asset of info.dependencies.assets){
      assert.ok(fs.existsSync('.'+decodeURIComponent(new URL(asset.url).pathname)),asset.url);
    }
  }
});

test('missing pages return 404 and the catch-all rewrite is absent',()=>{
  const page=require('../api/page');
  page({query:{slug:'absent-design'}},{setHeader(){},status(n){assert.equal(n,404);return this},send(){}});
  assert.ok(!require('../vercel.json').rewrites.some(r=>r.destination==='/index.html'));
});

test("optional host adapter encodes descriptions and file names",async()=>{
  const {createBitonSource}=await import('../integrations/basemits.mjs');
  const source=createBitonSource('https://example.invalid',async url=>({
    ok:true,json:()=>request(Object.fromEntries(url.searchParams))
  }));
  assert.equal((await source.search('red swiss')).pages[0].slug,'offset');
  assert.match((await source.file('folia','index.html')).code,/Folia/i);
});

test("main_file always identifies the original entry in a full bundle",()=>{
  for(const slug of ["folia","cinder-forms","vault-bank","veloce"]){
    const result=request({tool:"get_design",slug});
    assert.ok(result.code.length);
    assert.equal(result.files[result.main_file],result.code);
    assert.equal(request({tool:"get_file",slug,file:result.main_file}).code,result.code);
  }
});
