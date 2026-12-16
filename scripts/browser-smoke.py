"""Run with python scripts/browser-smoke.py against a local static server on port 8765."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (1280, 375):
        page = browser.new_page(viewport={'width': width, 'height': 820})
        page.set_default_timeout(4500)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto('http://localhost:8765/#library', wait_until='domcontentloaded')
        page.wait_for_selector('.site-card')
        page.fill('#search', 'fitnes pulse')
        assert page.locator('.site-card:visible').count() == 1
        page.reload(wait_until='domcontentloaded')
        page.click('.site-card:visible [data-tool=save]')
        page.fill('[name=newName]', 'Training')
        page.click('#saveDialog [type=submit]')
        page.reload(wait_until='domcontentloaded')
        page.select_option('#shelf', 'Training')
        page.fill('#search', '')
        assert page.locator('.site-card:visible').count() == 1
        page.click('.site-card:visible [data-tool=inspect]')
        page.wait_for_selector('.bi-download:enabled')
        page.select_option('[aria-label="Preview width"]', '768')
        with page.expect_download() as download:
            page.click('.bi-download')
        assert download.value.path().stat().st_size
        page.click('.bi-mix')
        page.locator('#mix-parts select').first.select_option('nxtgen-ai')
        prompt = page.locator('#design-mixer textarea[readonly]').input_value()
        assert 'pulse-fitness' in prompt and 'nxtgen-ai' in prompt
        page.select_option("#mix-output", index=1)
        assert page.locator("#design-mixer textarea[readonly]").input_value().startswith("daemon run ")
        assert page.eval_on_selector('#design-mixer', 'e=>e.scrollWidth<=e.clientWidth')
        assert not errors, errors
        print(width, 'passed')
        page.close()
    browser.close()
