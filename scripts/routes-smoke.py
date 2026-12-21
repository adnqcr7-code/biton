"""Render clean URLs with the same HTML body as api/page.js using a static server."""
from pathlib import Path
from shutil import which
import json
from playwright.sync_api import sync_playwright

sites = {s["slug"]:s["path"] for s in json.loads(Path("catalog.json").read_text())["sites"]}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'),args=['--enable-unsafe-swiftshader'])
    for slug in ['northbound','atlas-go','nest-home','freewave','northern-sky-train']:
        page = browser.new_page(viewport={'width':768,'height':850},reduced_motion='reduce')
        page.set_default_timeout(90000)
        errors = []
        images = []
        page.on('response',lambda r:images.append(r.url) if r.ok and r.request.resource_type == 'image' else None)
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on('response',lambda r:errors.append(r.url) if r.status>=400 else None)
        url = 'http://localhost:8765/'+slug
        page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://localhost:8765/') else r.abort())
        page.route(url,lambda route:route.fulfill(path=sites[slug][1:],content_type='text/html'))
        page.goto(url)
        if slug == 'northern-sky-train':
            page.wait_for_function('window.__ready')
            page.click('#headCta')
            page.wait_for_function('scrollY>0 && !document.querySelector("#ch-end").inert')
        else:
            page.wait_for_load_state("networkidle")
            assert images, (slug,errors)
        assert not errors, errors
        print(slug,'passed',flush=True)
        page.close()
    browser.close()
