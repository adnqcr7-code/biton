"""Run against a repository static server on port 8765, or set BASE_URL."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

base = getenv('BASE_URL', 'http://localhost:8765')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (1280, 390, 320):
        page = browser.new_page(viewport={'width':width, 'height':800}, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_default_timeout(3500)

        def visit(slug):
            page.goto(f'{base}/sites/{slug}/')
            page.evaluate('document.fonts.ready')
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')

        visit('clearcast')
        page.fill('#query','xyz')
        assert page.is_visible('#empty')
        page.fill('#query','reykjavik')
        page.press('#query','Enter')
        assert 'Iceland' in page.inner_text('#cityName')
        page.click('#unitF')
        assert '34' in page.inner_text('#nowTemp')
        for city in ['tokyo','marrakech','vancouver','london']:
            page.click('[data-city='+city+']')
            assert city in page.locator('#sky').get_attribute('style')
            assert page.locator('.day').count()==7

        visit('pulse-fitness')
        page.click('[data-plan="Start Moving"]')
        page.check('#steps label:first-child input')
        assert page.inner_text('#score')=='11%'
        page.click('#sessions button:nth-child(2)')
        assert not page.is_checked('#steps label:first-child input')
        page.reload()
        assert page.is_checked('#steps label:first-child input')
        page.click('[data-plan="Build Strength"]')
        assert page.inner_text('#score')=='0%'
        page.click('[data-tier=Basic]')
        assert page.inner_text('#score')=='11%'

        visit('field-notes')
        page.evaluate("""localStorage.setItem('field-notes', JSON.stringify([{text:'Old entry',pinned:true,created:1}]))""")
        page.reload()
        assert page.inner_text('#editor')=='Old entry'

        def browse():
            if width<781:
                page.click('#browse')

        browse()
        page.click('#new')
        page.fill('#title','Trail map')
        page.fill('#folder','Trips')
        page.fill('#editor','Blue lake')
        page.press('#editor','Control+a')
        page.click('[data-cmd=bold]')
        page.reload()
        assert page.inner_text('#editor b')=='Blue lake'
        browse()
        page.select_option('#folders','folder:Trips')
        assert page.locator('#list button').count()==1
        page.select_option('#folders','all')
        page.fill('#search','Old')
        page.click('#list button')
        assert page.inner_text('#editor')=='Old entry'
        page.evaluate("localStorage.setItem('field-notes','corrupt')")
        page.reload()
        page.fill('#editor','Do not overwrite')
        assert page.evaluate("localStorage.getItem('field-notes')")=='corrupt'
        assert not errors, errors
        print(width, 'passed')
        page.close()
