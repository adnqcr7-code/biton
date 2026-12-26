# Changelog

## 0.39.0

- Added 2 new extra-premium 3D references modelled in Blender (73 total): Aurele, a luxury fragrance house with a glass bottle, scent rail and cart; and Meridian, a chronograph with real-time hands, exploded movement and configurator. Real working flows verified.

## 0.38.0

- Premium scrolling-storytelling redesigns of 13 more references: Pinwall, Stringkit, Foundry, Apex Fitness, Streak, Field Notes, Cinder Forms, Orbit Studio, Palette Studio, Nest, Atlas Go, NxtGen AI and Haven Home (flat room replaced with photographic room frames). Real working flows preserved and verified; no flat illustrations, no mobile overlap.

## 0.37.0

- Premium scrolling-storytelling redesigns of 12 references: Vault Bank, Crave, Ledgerly, Ember & Oak, Maison Arlo, June Park, Lingua Loop, Clearcast, Atlas Coast, Saffron Kitchen, Haven Home and Wanderlust Travel. Real working flows preserved; Maison Arlo products are now real photography; Atlas Coast mobile layout de-overlapped.

## 0.36.0

- Added 20 interactive references for a total of 71, including original Three.js models, local classification, synthesis and drawing tools.
- Repaired Cinder Forms, Echo Archive, Haven Home and Orbit Studio, mobile asset routes, Lingua Loop layout and Atlas Coast copy.
- Added catalog paths, multi-term search, inspector measurements, comparison, collection export, keyboard controls and Mixer options.
- Added file, summary and token HTTP tools, page dependencies, absolute asset URLs, optional MCP stdio and a BASEMITS adapter. Unknown routes return 404.
- Restored Northern Sky chapter controls and fixed clean URL assets for both rail designs.
- Added browser and API regressions, preview failure checks and updated documentation.

## 0.35.0

- Added Wing Notes, Pocket Beat and Warp Loom as featured interactive websites. The library now contains 45 websites and 6 mobile app references.

## 0.34.0

- Added Northern Sky Train, bringing the library to 48 references.

## 0.33.1

- MCP `list_pages`/`search_designs` now return a compact page list (slug, name, url, job, palette, screenshot) instead of full records with prompts — the old ~60KB response was truncated by agent tool outputs. `&full=1` restores full records; `&limit=&offset=` pages through.
- New MCP `get_screenshot?slug=` tool returns a page's real screenshot URL (or the image itself with `&format=image`), so agents without a browser can still see a design. `get_design` also carries the absolute `screenshot` URL.

## 0.33.0 — 2026-12-18

- Rebuilt six motion sites visual-first: Before / After Hero (building-only blueprint with architect annotations), Parallax Depth (Glasshouse magazine cover, real layered depth, minimal text), Particle Portrait (giant type behind the point-cloud face), Image Accordion (full-bleed Meridian strips), Spiral Gallery (bright orbit atlas, front plate tells its story), ASCII Animation (Apollo marble bust in an editorial frame). New real screenshot previews for all six. Library stays 47 sites.

## 0.32.0

- Split Formshift into ten individual sites. Updated the nine original motion pages, added /exploded-view, and routed previous gallery links to their corresponding sites.

## 0.31.0

- Added Formshift, a standalone gallery with ten touch-enabled motion studies including a scroll-driven exploded 50 mm lens. Existing motion demos retain their original URLs.

## 0.30.0 — 2026-12-18

- Added nine motion-effect reference sites, each its own live page an AI agent can fetch with `get_design` and rebuild from: Before / After Hero (draggable divider swapping hero layouts), Liquid Distortion (scroll-driven ripple/melt), Venom Button (cursor-chasing tendrils), Spiral Gallery (orbiting project cards), Particle Portrait (photo as a reactive point cloud), Image Accordion (hover-expandable panels), ASCII Animation (image rendered as animated characters), Parallax Depth (layered 3D tilt), and Dither Explosion (dot-matrix image bursting into streaks). Library is now 46 sites.
- Every motion site carries a Copy prompt button with an effect-specific prompt, an AI-readable header comment naming the technique and tweakable parameters, touch + keyboard support, and reduced-motion fallbacks. Real screenshot previews for all nine.

## 0.29.0 — 2026-12-16

- Added three mobile apps with real photography: FREEWAVE (music player with synced lyrics, queue and Islamic mode warning), Nest (Apple Home-style smart home with scenes, rooms and device tiles), Atlas Go (Airbnb-style stays with search, booking breakdown in CAD and trips).

## 0.28.0

- Added Folia, Orbitarium and Syncopate. Explore botanical details, rotate the outer planets or compose a drum loop.

## 0.27.0

- Added Starfall, a three-stage platform game, and Lumen, a 3D lighting configurator.
- Refreshed the homepage, Atlas Coast and Ember & Oak with new artwork, motion and real previews.

## 0.26.2 — 2026-12-15

- Orbit Defender page UI rebuilt Mobbin-style: BITON top bar with back-to-library, breadcrumb and Playable chip, big title with live dot, glass HUD pills over the game, feature-chip start screen, shield status card, enemy cards with icons and point values, pro tip. Game upgraded too: nebula + shooting stars, living planet (drifting continents/clouds, city lights, shield integrity arc), detailed ship with engine trail, cratered asteroids, glowing-eye drones, armoured ring tanks, combo multiplier up to x8, triple-shot powerup, explosion shockwaves, incoming warning arrows, synth sound with mute. Card preview recaptured.

## 0.26.1 — 2026-12-15

- ONYX Audio headphone redesigned: twin steel rails with suspended knit-mesh canopy, oval domed cups, metal fork yokes, knurled crown dial, brushed faceplate with logo, L/R cushion letters, studio environment reflections and soft contact shadow. Bone (white) is the default finish; Obsidian/Storm lightened to graphite/blue with contrast stitching. Card preview recaptured.

## 0.26.0 — 2026-12-15

- Cards are now truly automatic: the home page renders cards, palettes and counts from `/api/pages`, which discovers every page in `sites/` and `categories/`. No card or count is hardcoded in `index.html` anymore (75 KB → 59 KB).
- New `catalog.json` holds curated metadata per slug (job, category, keywords, palette, preview). Uncurated pages still get a card, with title, headline and palette extracted from their own HTML.
- Every card gets **Open live site** and **Copy prompt** buttons; the prompt names the site, its palette, and the `get_design` call for its whole code.
- MCP `list_pages`/`search_designs`/`get_design` now return the same enriched catalog (job, category, palette, prompt), and search matches job/category/keywords, not just title.
- Fixed stale counts (README said 20, hero sidebar said 11 websites), added favicon + social preview tags, loading skeletons, keyboard focus rings, and a poster frame for the Drift card.
- Added catalog tests (`node --test`).
- Five new working sites: Orbit Defender (playable arcade game), Maison Arlo (fashion store with real cart/checkout), Lingua Loop (French flashcards), Clearcast (weather dashboard, labelled sample data), June Park (photography portfolio with lightbox + booking form). Library is now 27 sites.
- Bug fix: MCP `get_design` now returns every text file of folder sites in `files` (JS/CSS included), with binary/large assets listed — agents no longer get an HTML shell missing its code.
- Every card now shows a real screenshot of the site's homepage (`previews/<slug>.jpg`, ~40 KB each, hover to zoom) instead of a drawn mock window. Drift keeps its live video. Regenerate with `scripts/make-previews.js`.
- Bug fix: added missing meta descriptions to 14 pages. Drift clips re-encoded 22 MB → 6.6 MB total at the same 720×1280 size.

## 0.25.0 — 2026-11-08

- Added four new real, working reference sites: Echo Archive, Orbit Studio, Cinder Forms, and Haven Home.
- Expanded the home library to 20 live sites and mobile app UIs.
- Added new job filters for listening, studio work, response collection, and furnishing a room.
- Added release metadata through `VERSION` and the pages API.
- Updated the palette index and homepage metrics for the expanded catalog.
