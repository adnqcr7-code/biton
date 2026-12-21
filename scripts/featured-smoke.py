"""Check the interactive trio with a local static server on port 8765."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base = getenv('BASE_URL', 'http://127.0.0.1:8765')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (1440, 390, 320):
        page = browser.new_page(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(5000)
        for slug in ('wing-notes', 'pocket-beat', 'warp-loom'):
            page.goto(base)
            card = page.locator(f'article[data-slug="{slug}"]')
            card.wait_for()
            page.fill('#search', slug.replace('-', ' '))
            assert card.is_visible(), slug
            card.scroll_into_view_if_needed()
            card.locator('img').evaluate('img => img.decode()')
            card.locator('a.preview').click()
            page.wait_for_url(f'**/{slug}*')
            page.evaluate('document.fonts.ready')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (slug, width)
            if slug == 'wing-notes':
                page.click('#next')
                assert '02' in page.inner_text('#number')
                page.click('#seen')
                assert page.inner_text('#total') == '1'
            elif slug == 'pocket-beat':
                pad = page.locator('#pad0-0')
                pad.click()
                assert pad.get_attribute('aria-pressed') == 'false'
                page.click('#flat')
                assert page.get_attribute('#flat', 'aria-pressed') == 'true'
                page.click('#tilt')
                assert page.get_attribute('#tilt', 'aria-pressed') == 'true'
                page.click('#play')
                assert page.get_attribute('#play', 'aria-pressed') == 'true'
                page.click('#play')
                assert page.get_attribute('#play', 'aria-pressed') == 'false'
            else:
                page.click('#shuffle')
                with page.expect_download() as png:
                    page.click('#download')
                assert png.value.path().read_bytes().startswith(b'\x89PNG')
            assert not errors, errors
        page.close()
    browser.close()
