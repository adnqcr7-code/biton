# BITON 0.36.0 design audit

Baseline commit 9f69780. Chromium captured each original reference at 1440 × 850, 768 × 850 and 390 × 850. The capture used local assets with third-party requests disabled. Contact sheets show the opening viewport at a single instant. Font fallback, video decoding and animation timing can change the result. Observations describe the baseline. Interaction checks describe the updated working tree unless otherwise stated.

## Priorities

1. Cinder Forms presented static text as editable fields. Added native controls, draft persistence and text export.
2. Echo Archive displayed a fabricated time and links without playback. Added three original synthesizer studies and play/stop controls.
3. Haven Home linked every product to a story. Added generated product images, filtering and a saved bag.
4. Orbit Studio reused one anchor for all projects. Added original project illustrations and individual dialogs.
5. Lingua Loop lost its mobile rules to a missing CSS brace. Width fell from 424 to 390 CSS pixels at the 390 viewport. Orbit Studio also lost its 16-pixel tablet overflow.
6. NxtGen and Drift could appear empty early in playback. Kept hero text visible and supplied a video poster. Freewave had two empty player image slots. Mobile asset paths now work from clean URLs.

7. Northern Sky Train hid its entire journey interface behind a global CSS override. Restored chapter navigation, kept clean frames for the shot query, and fixed absolute paths for the train modules and Northbound photography.

The interaction column records individual checks, not exhaustive coverage of every route or button. A text or DOM change by itself does not establish end-to-end correctness. The nine motion examples share controls and a presentation frame. The mobile finance, exercise and ordering designs share compact list structures. The cream retail layouts also remain visually related.

## Original references

| Reference | Typography, composition and responsive observations | Interaction evidence |
| --- | --- | --- |
| Wing Notes | Fine serif and bird plate make identification easy. Narrow layout keeps the illustration legible. | Life list and species suite |
| Pocket Beat | Radial sequencer earns its space. Small pad labels need contrast at phone size. | Beat controls suite |
| Warp Loom | Bold textile repeat doubles as the instrument. Stacked controls read better than tablet split. | Weaving controls suite |
| Exploded View | Floating lens communicates depth. Sparse chrome leaves the scroll action easy to miss. | Scrub value changed |
| Alex Voss | Condensed masthead makes the portrait memorable. Phone crop sacrifices lettering. | Driver information opened |
| Pelagic | Excellent negative space around jellyfish. Check label contrast against blue on small screens. | Pelagic suite |
| Before / After Hero | Blueprint reveal explains itself at desktop width. Tight phone split obscures the phrase. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Liquid Distortion | Italic wordmark plays well against liquid chrome. Single effect with limited utility. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Venom Button | Tiny central action on red feels isolated. Treat as a button study. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Spiral Gallery | Print-like spiral is distinctive. Phone thumbnails crowd the central serif. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Particle Portrait | Strong monochrome portrait. Black display lettering loses contrast. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Image Accordion | Accordion creates depth. Cropped oversized title competes with the panels. | Prompt control changed text. Effect fidelity needs manual motion review. |
| ASCII Animation | Marble type and text raster form a coherent poster. Dense secondary copy. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Parallax Depth | Canopy parallax suits the compressed title. Narrow crop loses depth. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Dither Explosion | High contrast orange dither. Sparse supporting labels are tiny on phones. | Prompt control changed text. Effect fidelity needs manual motion review. |
| Folia | Botanical plate is precise. Zoom and index deserve the prominent controls. | Index, notes, zoom and detail suites |
| Orbitarium | Serif title and planetary scale work across widths. Dark captions recede. | Planet selection and zoom suite |
| Syncopate | Step grid is comprehensible on desktop. Small touch targets on phones. | Playback and pad suite |
| Starfall | Pixel lettering and star field support arcade play. Phone layout prioritizes launch. | Scripted game completion |
| Lumen | Well-balanced three-column lamp controls. Narrow view preserves product priority. | WebGL and fallback exports |
| NxtGen AI | Delayed hero initially disappears on desktop. Conventional dark analytics layout. | Billing period changed |
| ONYX One | Strong product lighting. Generic technology headline reads like the previous entry. | Bag control changed DOM |
| Atlas Coast | Coastal photograph carries the large italic title. Remove stale development copy. | Stay selection changed |
| Ember & Oak | Warm arch crop suits the serif. Similar split to Saffron. | Bag size changed |
| Ledgerly | Restrained dashboard structure. Small KPI text and low contrast separators. | Export action changed text |
| Neon Nights | Festival lighting carries a conventional signup panel. Crowded mobile copy. | Festival day changed |
| Northbound | Landscape has excellent scale. Booking bar competes with the mountain on phones. | Alpine filter changed |
| Pulse Fitness | Athlete crop reinforces condensed lettering. Repetitive split landing structure. | Workout suite |
| Saffron Kitchen | Food photography fits the warm type. Similar composition to coffee shop. | Item added |
| Tempo | Large timer remains clear over photography. Controls much smaller than the numbers. | Short break selected |
| Palette Studio | Swatches dominate a compact editor. Small metadata but good color hierarchy. | Random palette changed |
| Wanderlust Travel | Scenic destination search is clear. Similar to Northbound in title position. | Destination changed |
| Drift | Video dominates vertically. First frame black on desktop, needs poster fallback. | Following tab changed |
| Field Notes | Fern engraving gives blank notebook character. Sidebar retreats on phone. | Note suite |
| Streak | Calendar has strong yellow and green accents. Compact habit targets. | New habit form opened |
| Vault Bank | Green finance hierarchy works within device frame. Large desktop gutters. | Activity shown |
| Apex Fitness | Sparse checklist. Shares mobile frame and header structure with Vault. | Progress shown |
| Crave | Red restaurant list feels like a reskin of the fitness checklist. | Added item and opened cart |
| Echo Archive | Orange player is stranded in empty space. Missing audio and collapsed disc. | No player → audio context starts and stops |
| Orbit Studio | Blue heading dominates a collapsed orbit illustration. All projects share one link. | Shared anchor → case dialog opens |
| Cinder Forms | Convincing split form, entirely inert. Template link lands on marketing copy. | Text imitations → draft survives reload and export |
| Haven Home | Beautiful warm arch. Product tiles and bag lead to prose. | Inert product links → bag totals and removal |
| Orbit Defender | Sparse space shooter. Dense metadata at narrow widths. | Launch changed screen |
| Maison Arlo | Coat illustration anchors a familiar arched retail layout. | Bag changed DOM |
| Lingua Loop | Oversized card spills beyond phone during flip. Clear study hierarchy. | Card flipped |
| Clearcast | Weather photograph sets tone but interferes with forecast text. | Forecast suite |
| June Park | Quiet serif portfolio, similar cream split to Maison. Gallery breaks the pattern. | Gallery filter changed |
| FREEWAVE | Dense dark media grid. Two empty player images before track selection. | Songs filter changed |
| Nest | Neutral room controls and useful imagery. Desktop frame leaves large gutters. | Device state toggled |
| Atlas Go | Destination imagery helps scan the narrow booking surface. | Sort changed listing |
| Northern Sky Train | Low-poly rail scene has cinematic depth. Opening frame can be slow to settle on software rendering. | Charter control scrolled the page |

## Verification

The initial six Node tests passed. Six of seven initial Chromium suites passed. The motion suite used outdated card positions and tried to zoom Wing Notes. It now finds the intended three references by slug.

The updated suite has 12 passing Node tests and nine passing browser scripts. The clean-route suite exercises five references with HTML served at their public slug paths. The expansion suite checks the four primary repairs, all 20 additions, selection in the inspector and opening comparison. The optional SDK client checks MCP initialization, discovery and one file read. A local error fixture served the library shell with HTTP 200 in place of Offset. The preview command exited with status 1 and the previous JPEG remained byte-identical.

Run the scripts described in README.md. To capture responsive views run `python scripts/audit-views.py /tmp/biton-views` with the site on port 8765. Append slugs to capture only selected pages.

## Boundaries

Inspection measures script-disabled DOM. Script-generated canvas and WebGL content requires opening the interactive reference. Comparison runs scripts in opaque origins and may restrict storage and modules. Direct pages still run on the site origin. Community code needs review and a separate hosting boundary. API dependency lists cover page files and known assets, not a minimal dependency graph. Search uses terms and metadata. No hosted BASEMITS service, third-party URL availability, cross-browser matrix or production Vercel deployment was verified.
