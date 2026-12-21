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

The current catalog release is **0.36.0**. It includes 71 live references (65 websites, 6 mobile app UIs) — counted from the real files, never typed by hand. See [CHANGELOG.md](./CHANGELOG.md).

## Run locally

Serve this folder with any static file server (for example `python3 -m http.server`) and open it — cards render from `catalog.json`. On Vercel, `scripts/build-catalog.js` runs as the build command and bakes the discovered catalog into the API functions, so auto-discovery works in production too. There is no build step or database. Run the catalog tests with `node --test`.

## Project files

- `index.html` contains the home page. It renders its cards, palettes and counts from `/api/pages` (falling back to `catalog.json` on a plain static server) — no card is hardcoded, so counts can never go stale. Every card has **Open live site** and **Copy prompt** buttons.
- `catalog.json` holds curated metadata per slug: name, job, category, keywords, palette, and preview copy. It enriches cards; it is not required for a page to appear.
- `api/_catalog.js` is the shared catalog: it discovers every page in `sites/` and `categories/`, merges `catalog.json`, and for uncurated pages extracts the title, headline and palette from the page's own HTML. It also builds each card's copyable agent prompt.
- `api/pages.js` returns that catalog as JSON; `api/mcp.js` exposes the same data to agents through the HTTP tools below. Full records include prompts.
- `api/page.js` serves a page at its clean address: `/<slug>` checks `sites/<slug>.html`, then `sites/<slug>/index.html`, then `categories/*/<slug>.html`.
- `sites/` holds complete, working websites. A page such as `sites/pulse-fitness/index.html` is served at `/pulse-fitness`.
- `categories/` holds complete HTML pages, organized by category. A page such as `categories/mobile-apps/vault-bank.html` is served at `/vault-bank` after it is merged to the main branch.
- `LICENSE` contains the MIT License for the source code. The BITON name and logo are brand assets and are not licensed by that code license.

## Add a webpage without installing anything

Choose a folder — `sites/` for a full website, or a category folder for a category page — create a complete `.html` file in that folder using GitHub's web editor, and open a pull request. No local tools are needed. After review, merge, and a Vercel redeploy, the page shows up as a card on the home page on its own — title, headline and palette read from your page — at a clean URL based on its filename or folder. For example, `sites/pulse-fitness/index.html` becomes `/pulse-fitness`. To curate its job, tags and preview, add one entry with the same slug to `catalog.json`, and capture its real homepage screenshot into `previews/<slug>.jpg` with `scripts/make-previews.js` (needs `playwright-core` and a Chromium; point `BASE_URL` at a running copy).

## Retrieve one component

1. Request [/api/mcp?tool=list_components&slug=pulse-fitness](https://biton.is-a.dev/api/mcp?tool=list_components&slug=pulse-fitness) to find semantic HTML blocks in source order.
2. Pass the chosen ID to [/api/mcp?tool=get_component&slug=pulse-fitness&id=section-1](https://biton.is-a.dev/api/mcp?tool=get_component&slug=pulse-fitness&id=section-1). The response includes the original HTML fragment in `code` and a `design` URL for shared styles and scripts.

IDs reflect tag order and can change after edits. The scanner recognizes balanced nav, header, section, footer, aside, form, article and main tags in static HTML. Pages rendered by JavaScript may return an empty list. Treat fragments as untrusted source when inspecting them.

Run `node --test` from the repository root to check curated routes, local preview image paths and API responses. These checks run offline and do not verify third-party URLs.

### Library tools

Use **Save** to organize references in this browser. Search, job and type filters are shareable in the URL. **Inspect** shows script-disabled HTML at three widths. Select an element to measure its border box, parent insets, margin, padding and gap, then download its computed tokens. Use the interactive page link for script-driven content. **Remix** combines sources into a brief or a Bash command for an installed Daemon CLI. Review the command before running it in your project directory.

For the browser smoke test, run `python3 -m http.server 8765` from this directory, then `python3 scripts/browser-smoke.py` in another terminal with Python Playwright and Chromium installed.

Press `/` to search, `j` and `k` to move through visible results and Escape to clear a focused search. Open Filters to compare two references. The comparison embeds run scripts in opaque origins. Designs requiring storage or same-origin module loads may need to be opened directly. Export saved collections as JSON from the collections menu.

### HTTP catalog and agent integrations

Use GET `/api/mcp` for the compact list and `?tool=help` for discovery. The existing HTTP endpoint uses query parameters. The optional local MCP server uses JSON-RPC over stdio.

| Tool | Parameters and result |
| --- | --- |
| list_pages, search_designs | Use q for ranked keyword search such as `red automotive scroll`. Each meaningful term must match. Add offset and limit for compact paging. full=1 returns all matching full records. |
| get_summary | slug returns metadata, the main file name and page dependencies. |
| get_file | slug and file return one exact text entry from dependencies.files. |
| get_tokens | slug returns the curated palette and last declared values of CSS variables. Use Inspect for the computed cascade. |
| list_components, get_component | Use slug, then slug and id for one HTML fragment with a conservative page-wide dependency list. |
| get_design | slug returns code, main_file and files including the same entry HTML for compatibility. Large files and binary assets include absolute URLs. |
| get_screenshot | slug returns a preview URL or a video poster. format=image redirects to the file. |
| get_stats | Counts and release version. |

Install only the optional adapter with `npm ci --prefix integrations/mcp`. Run `node integrations/mcp/check.mjs` to connect a local SDK client. Configure your client to start `node` with the absolute path to `integrations/mcp/server.mjs`. See the MCP 2025-11-25 [transport](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports), [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle) and [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) specifications.

For BASEMITS or another host, import `createBitonSource` from `integrations/basemits.mjs` and register its search, summary, tokens and file methods in the host. This is an opt-in fetch adapter. No account, credentials or external SDK are needed by the library. Host registration remains unverified.

### Publishing and verification

Each curated record includes a static path. Use `node scripts/build-catalog.js` after edits to rebuild the ignored serverless bundle. Run `node --test` and all Python smoke scripts against port 8765. With playwright-core installed, `BASE_URL=http://localhost:8765 CHROME_PATH=/usr/bin/chromium node scripts/make-previews.js offset` refreshes a single card. Omit the slug for a complete refresh.

Review every submission as executable code. The inspector permits same-origin DOM reads with scripts disabled. Opening a reference directly still runs its code on the library origin. Serve untrusted submissions on a separate origin before accepting them. See [the release audit](AUDIT.md).

The photographs under art/ are generated illustrations for these demos. Veloce, Umbra and Spool use original procedural geometry and the existing MIT-licensed Three.js build. Carrier and Echo Archive synthesize original audio locally. Pinwall sync is limited to tabs of the same origin and browser profile. Foundry is a browser-based desktop application reference. Margin runs k-nearest neighbors locally.
