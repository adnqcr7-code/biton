"""Run against python -m http.server 8765 from the repository root."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (1280, 375):
        page = browser.new_page(viewport={'width':width,'height':800})
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda error: errors.append(str(error)))
        page.goto('http://localhost:8765/')
        page.wait_for_selector('.site-card')
        assert page.locator('.site-card').count() >= 32
        links = [page.locator(f'[data-slug="{slug}"] .preview').evaluate('e=>e.href')
                 for slug in ('folia','orbitarium','syncopate')]
        for i,url in enumerate(links):
            page.goto(url)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if i == 0:
                page.click('#zoom')
                page.wait_for_selector('figure.zoom')
                pos = page.locator('#lens').evaluate('e=>e.style.transform')
                page.keyboard.press('ArrowRight')
                assert pos != page.locator('#lens').evaluate('e=>e.style.transform')
                page.keyboard.press('Escape')
                page.click('#notes')
                page.fill('textarea','Petal detail')
                page.click('#save')
                page.reload()
                page.click('#notes')
                assert page.input_value('textarea') == 'Petal detail'
                page.click('#close')
                page.click('#index')
                page.click('#entries button:nth-child(3)')
                assert page.inner_text('h1') == 'Magnolia'
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
            if i == 1:
                page.click('#motion')
                page.click('nav button:first-child')
                assert page.inner_text('h1') == 'Jupiter'
                page.click('#plus')
                page.click('#home')
            if i == 2:
                page.click('#play')
                page.wait_for_function("running && ctx.state==='running'")
                page.click('#play')
                pad=page.locator('.pad').first
                before=pad.get_attribute('aria-pressed')
                pad.click()
                assert pad.get_attribute('aria-pressed') != before
        assert not errors,errors
        print(width,'passed')
        page.close()
    browser.close()
