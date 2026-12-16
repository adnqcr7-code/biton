"""Serve on port 8765 and check Lumen with Playwright and Chromium."""
from shutil import which
from playwright.sync_api import sync_playwright

url = 'http://localhost:8765/sites/lumen.html'
with sync_playwright() as pw:
    for fallback in [False, True]:
        args = ['--disable-webgl'] if fallback else []
        browser = pw.chromium.launch(executable_path=which('chromium'), args=args)
        page = browser.new_page(viewport={'width':1280,'height':800})
        page.set_default_timeout(7000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url)
        page.wait_for_function('!pending')
        assert page.locator('.mesh').count() == int(not fallback)
        page.click('#night')
        page.click('[aria-label="Cobalt"]')
        page.click('[aria-label="Taper"]')
        page.click('#right')
        page.wait_for_function('angle > .75 && !interactive')
        page.locator('#kelvin').press('End')
        assert page.inner_text('#temperature') == '6500 K'
        page.click('#power')
        assert page.inner_text('output[for=light]') == '0%'
        page.click('#power')
        with page.expect_download() as event:
            page.click('#save')
        assert event.value.suggested_filename == 'Lumen-Forma-03-Cobalt.png'
        image = event.value.path().read_bytes()
        assert int.from_bytes(image[16:20],'big') == 1600
        assert len(image) > 50000
        page.click('#reset')
        assert page.inner_text('#number') == '01'
        assert page.inner_text('#temperature') == '2700 K'
        for width in (1024, 768, 375, 320):
            page.set_viewport_size({'width':width,'height':812})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        print('Fallback' if fallback else 'WebGL', 'passed')
        browser.close()
