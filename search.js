// Shared by static browsing and the HTTP catalog.
function designTerms(query) {
  return query
    .toLowerCase()
    .split(/[^\p{L}\p{N}#]+/u)
    .filter(
      (t) =>
        t &&
        !/^(a|an|the|for|with|of|and|in|show|me|find|using|that|has)$/.test(t),
    );
}
function designText(p) {
  return [
    p.name,
    p.slug,
    p.kind,
    p.job,
    p.category,
    p.cat,
    p.search,
    p.headline,
    p.sub,
    p.theme,
    p.keywords,
    ...(p.palette || []),
  ]
    .join(" ")
    .toLowerCase();
}
function rankedDesigns(pages, query) {
  const terms = designTerms(query);
  if (!terms.length) return pages;
  return pages
    .map((page) => {
      const text = designText(page);
      const title = page.name.toLowerCase();
      const score = terms.every((t) => text.includes(t))
        ? terms.reduce(
            (n, t) =>
              n +
              (title.includes(t) ? 8 : text.split(/\W+/).includes(t) ? 3 : 1),
            title === query ? 20 : 0,
          )
        : 0;
      return { page, score };
    })
    .filter((p) => p.score)
    .sort((a, b) => b.score - a.score)
    .map((p) => p.page);
}
if (typeof module !== "undefined") module.exports = { rankedDesigns };
