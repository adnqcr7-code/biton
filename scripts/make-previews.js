// Capture the best-looking real screenshot of every catalog site into
// previews/<slug>.jpg — these are the card preview images. Sites are
// framed at card aspect (1024x600) and a few are put into their best
// state first (timer running, notes written, game in play, card flipped).
// Usage: BASE_URL=http://localhost:4173 node scripts/make-previews.js
// Needs playwright-core + a Chromium (CHROME_PATH to override the binary).
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");

const root = path.join(__dirname, "..");
const base = process.env.BASE_URL || "https://biton.is-a.dev";
const catalog = JSON.parse(fs.readFileSync(path.join(root, "catalog.json"), "utf8"));

// Per-site best shot: viewport, scroll, and/or actions before capture.
const BEST = {
  veloce: { w: 1440, h: 850 },
  umbra: { w: 1440, h: 850 },
  focal: { w: 1440, h: 850 },
  "wing-notes": { w: 1440, h: 900 },
  "pocket-beat": { w: 1440, h: 900 },
  "warp-loom": { w: 1440, h: 900 },
  "exploded-view": { w: 1280, h: 800, act: async (page) => {
    await page.locator("#scrub").evaluate((input) => {
      input.value = "500";
      input.dispatchEvent(new Event("input"));
    });
    await page.waitForTimeout(1800);
  } },
  "apex-driver": { w: 1280, h: 800, act: async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.mouse.move(651, 280);
  } },
  "pelagic": { w: 1280, h: 800, act: async (page) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
  } },
  "tempo": { w: 1280, h: 800 },
  "palette-studio": { w: 820, h: 560 },
  "field-notes": { w: 1280, h: 800, act: async (p) => {
    for (const [title,body] of [
      ["Packing list", "Notebook, camera, spare pencils."],
      ["Sketchbook ideas", "Study shadows at the edge of the trail."],
      ["Morning on the trail", "The ferns were still curled up when I reached the stream.\n\nA wren landed on the footbridge, shook the rain from its wings and disappeared into the reeds."]]) {
      await p.click("#new");
      await p.fill("#title",title);
      await p.fill("#folder","Journal");
      await p.fill("#editor",body);
    }
    await p.click("#pin");
  } },
  "pulse-fitness": { w: 1280, h: 800 },
  "clearcast": { w: 1280, h: 800 },
  "streak-habits": { w: 1280, h: 800 },
  "orbit-defender": { w: 1024, h: 600, act: async (p) => {
    await p.click('button:has-text("Launch defence")'); await p.waitForTimeout(3200);
    await p.keyboard.down("Space"); await p.waitForTimeout(900); await p.keyboard.up("Space"); } },
  "june-park": { w: 1024, h: 600, scroll: 430 },
  "ledgerly-dashboard": { w: 1024, h: 600, scroll: 60 },
  "lingua-loop": { w: 1024, h: 600, act: async (p) => { await p.keyboard.press("Space"); await p.waitForTimeout(700); } },
  "maison-arlo": { w: 1024, h: 640 },
};

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  fs.mkdirSync(path.join(root, "previews"), { recursive: true });
  for (const site of catalog.sites) {
    if (process.argv.length > 2 && !process.argv.slice(2).includes(site.slug)) continue;
    if (site.slug === "drift") continue; // card keeps its live video
    const mobile = site.category === "Mobile apps";
    const best = BEST[site.slug] || {};
    const page = await browser.newPage({
      viewport: mobile ? { width: 430, height: 860 } : { width: best.w || 1024, height: best.h || 600 },
      deviceScaleFactor: 1.25,
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const response = await page.goto(new URL(site.path, base).href, {waitUntil:'load', timeout:20000});
    if (!response?.ok()) throw Error(site.slug + ' HTTP ' + response?.status());
    await page.waitForTimeout(800);
    if (best.act) await best.act(page);
    const broken = await page.evaluate(() => !document.body.childElementCount ||
      !!document.querySelector('#library-grid') ||
      [...document.images].some(i=>i.currentSrc && i.complete && !i.naturalWidth));
    if (broken || errors.length) throw Error(site.slug+' invalid preview '+errors.join(', '));
    if (best.scroll) { await page.evaluate((y) => window.scrollTo(0, y), best.scroll); await page.waitForTimeout(500); }
    await page.screenshot({
      path: path.join(root, "previews", `${site.slug}.jpg`),
      type: "jpeg",
      quality: 85,
    });
    console.log("shot", site.slug);
    await page.close();
  }
  await browser.close();
})().catch(error=>{ console.error(error); process.exit(1); });
