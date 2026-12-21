"""Capture local catalog pages. Run after starting a static server on port 8765."""
import json
import sys
from pathlib import Path
from shutil import which
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
sites = json.loads(Path("catalog.json").read_text())["sites"]
selected = set(sys.argv[2:])
failures = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"), args=["--enable-unsafe-swiftshader"])
    for site in sites:
        slug = site["slug"]
        if selected and slug not in selected:
            continue
        for width in (1440, 768, 390):
            page = browser.new_page(viewport={"width": width, "height": 850})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.route("**/*", lambda route: route.continue_() if urlsplit(route.request.url).hostname == "localhost" else route.abort())
            try:
                response = page.goto("http://localhost:8765" + site["path"])
                if not response or not response.ok:
                    errors.append("Failed navigation")
                page.wait_for_timeout(800)
                if page.evaluate("document.documentElement.scrollWidth > innerWidth"):
                    errors.append("Horizontal overflow")
                errors.extend(page.evaluate("""Array.from(document.images)
                    .filter(i=>i.currentSrc && i.complete && !i.naturalWidth).map(i=>i.currentSrc)"""))
                page.screenshot(path=out / f"{slug}-{width}.jpg", quality=85)
            except Exception as exc:
                errors.append(str(exc))
            finally:
                page.close()
            print(slug, width, errors, flush=True)
            if errors:
                failures.append((slug,width,errors))
    browser.close()
if failures:
    raise SystemExit(failures)
