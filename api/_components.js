// Read balanced semantic elements from static source without running page scripts.
// Keep offsets into the original string so nested markup is preserved verbatim.
module.exports = function components(html) {
  const tokens = /<!--[\s\S]*?-->|<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1\s*>|<(\/?)(nav|header|section|footer|aside|form|article|main)\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
  const stacks = new Map();
  const counts = new Map();
  const items = [];
  for (const token of html.matchAll(tokens)) {
    if (!token[3]) continue;
    const tag = token[3].toLowerCase();
    if (!stacks.has(tag)) stacks.set(tag, []);
    const stack = stacks.get(tag);
    if (token[2]) {
      const item = stack.pop();
      if (item) item.end = token.index + token[0].length;
      continue;
    }
    const n = (counts.get(tag) || 0) + 1;
    counts.set(tag, n);
    const label = token[0].match(/\s(?:id|aria-label|class)\s*=\s*(['"])(.*?)\1/i)?.[2];
    const item = { id: tag + "-" + n, tag, label: label || tag, start: token.index };
    items.push(item);
    stack.push(item);
  }
  return items.filter(item => item.end);
};
