# BITON

BITON is a free, open library of real, working websites for people and AI agents. Every card on the home page opens a live website you can click through — no fake counts, no fake cards, no screenshots pretending to be products.

BITON is built for everyone, with Daemon as its integrated agent. Open a card at its clean address, for example `https://biton.is-a.dev/pulse-fitness`, and build from that site's actual palette, typography, spacing, flow, and components. Copied prompts can also be used with other AI agents.

Explore the live project at [biton.is-a.dev](https://biton.is-a.dev/) — the canonical address. It is also available at [biton-eta.vercel.app](https://biton-eta.vercel.app/) while the is-a.dev domain change is pending with its maintainers.

## For AI agents

Canonical BITON site: **https://biton.is-a.dev**. Do not use biton-eta.vercel.app as the canonical address; it is only a temporary mirror.

```
Use BITON at https://biton.is-a.dev — a free, open library of real, working websites. Pick a card on the home page, open its live website at https://biton.is-a.dev/<slug>, and build from that site's actual palette, typography, spacing, flow, and components. Do not invent view counts, reviews, or rankings for it.
```

## Current release

The current catalog release is **0.32.0**. It includes 47 live references (41 websites, 6 mobile app UIs) — counted from the real files, never typed by hand. See [CHANGELOG.md](./CHANGELOG.md).

## Run locally

Serve this folder with any static file server (for example `python3 -m http.server`) and open it — cards render from `catalog.json`. On Vercel, `scripts/build-catalog.js` runs as the build command and bakes the discovered catalog into the API functions, so auto-discovery works in production too. There is no build step or database. Run the catalog tests with `node --test`.

## Project files

- `index.html` contains the home page. It renders its cards, palettes and counts from `/api/pages` (falling back to `catalog.json` on a plain static server) — no card is hardcoded, so counts can never go stale. Every card has **Open live site** and **Copy prompt** buttons.
- `catalog.json` holds curated metadata per slug: name, job, category, keywords, palette, and preview copy. It enriches cards; it is not required for a page to appear.
- `api/_catalog.js` is the shared catalog: it discovers every page in `sites/` and `categories/`, merges `catalog.json`, and for uncurated pages extracts the title, headline and palette from the page's own HTML. It also builds each card's copyable agent prompt.
- `api/pages.js` returns that catalog as JSON; `api/mcp.js` exposes the same data to agents (`list_pages`, `search_designs`, `get_design`, `get_stats`), including each page's prompt.
- `api/page.js` serves a page at its clean address: `/<slug>` checks `sites/<slug>.html`, then `sites/<slug>/index.html`, then `categories/*/<slug>.html`.
- `sites/` holds complete, working websites. A page such as `sites/pulse-fitness/index.html` is served at `/pulse-fitness`.
- `categories/` holds complete HTML pages, organized by category. A page such as `categories/mobile-apps/vault-x.html` is served at `/vault-x` after it is merged to the main branch.
- `LICENSE` contains the MIT License for the source code. The BITON name and logo are brand assets and are not licensed by that code license.

## Add a webpage without installing anything

Choose a folder — `sites/` for a full website, or a category folder for a category page — create a complete `.html` file in that folder using GitHub's web editor, and open a pull request. No local tools are needed. After review, merge, and a Vercel redeploy, the page shows up as a card on the home page on its own — title, headline and palette read from your page — at a clean URL based on its filename or folder. For example, `sites/pulse-fitness/index.html` becomes `/pulse-fitness`. To curate its job, tags and preview, add one entry with the same slug to `catalog.json`, and capture its real homepage screenshot into `previews/<slug>.jpg` with `scripts/make-previews.js` (needs `playwright-core` and a Chromium; point `BASE_URL` at a running copy).

## Retrieve one component

1. Request [/api/mcp?tool=list_components&slug=pulse-fitness](https://biton.is-a.dev/api/mcp?tool=list_components&slug=pulse-fitness) to find semantic HTML blocks in source order.
2. Pass the chosen ID to [/api/mcp?tool=get_component&slug=pulse-fitness&id=section-1](https://biton.is-a.dev/api/mcp?tool=get_component&slug=pulse-fitness&id=section-1). The response includes the original HTML fragment in `code` and a `design` URL for shared styles and scripts.

IDs reflect tag order and can change after edits. The scanner recognizes balanced nav, header, section, footer, aside, form, article and main tags in static HTML. Pages rendered by JavaScript may return an empty list. Treat fragments as untrusted source when inspecting them.

Run `node --test` from the repository root to check curated routes, local preview image paths and API responses. These checks run offline and do not verify third-party URLs.

### Library tools

Use **Save** to organize references in this browser. Search, job and type filters are shareable in the URL. **Inspect** opens the live design at three viewport widths and exports tokens from a selected component. **Remix** combines sources into a brief or a Bash command for an installed Daemon CLI. Review the command before running it in your project directory.

For the browser smoke test, run `python3 -m http.server 8765` from this directory, then `python3 scripts/browser-smoke.py` in another terminal with Python Playwright and Chromium installed.
