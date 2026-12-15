// GET /api/pages — every live page, discovered from sites/ + categories/
// and enriched from catalog.json. The home page renders its cards from
// this, so adding an .html file adds a card with no homepage edit.
const { listPages } = require("./_catalog.js");

module.exports = function handler(req, res) {
  const { version, pages } = listPages();
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=60, stale-while-revalidate=300");
  res.status(200).send(JSON.stringify({
    version,
    count: pages.length,
    websites: pages.filter((p) => p.category === "Live websites").length,
    mobileApps: pages.filter((p) => p.category === "Mobile apps").length,
    pages,
  }));
};
