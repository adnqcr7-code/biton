"""Set BASE_URL to a static server serving the repo root."""
from os import getenv
from shutil import which
from playwright.sync_api import sync_playwright

url = getenv('BASE_URL', 'http://localhost:8765') + '/sites/pelagic/'
with sync_playwright() as p:
    for gpu in (True, False):
        args = ['--enable-unsafe-swiftshader'] if gpu else ['--disable-webgl']
        browser = p.chromium.launch(executable_path=which('chromium'), args=args)
        page = browser.new_page(reduced_motion='reduce', viewport={'width': 1280, 'height': 800})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('response', lambda r: errors.append(r.url) if r.status>=400 else None)
        page.goto(url)
        page.wait_for_selector('#still' if gpu else '#jelly', state='hidden')
        assert page.get_attribute('#motion', 'aria-pressed') == 'false'
        if gpu:
            before = page.screenshot()
            page.mouse.move(850, 330)
            page.mouse.down()
            page.mouse.move(1000, 460, steps=4)
            page.mouse.up()
            page.wait_for_timeout(300)
            assert before != page.screenshot()
        else:
            assert page.evaluate('document.querySelector("#still").naturalWidth > 0')
        page.click('#next')
        page.wait_for_selector('#name:text("Sea nettle")')
        page.click('#explore')
        page.click('#nextPart')
        assert page.inner_text('#organ') == 'Oral arms'
        page.keyboard.press('Escape')
        assert not page.is_visible('#detail')
        page.click('#index')
        page.locator('#entries button').last.click()
        page.wait_for_selector('#name:text("Purple stripe")')
        page.click('#next')
        page.wait_for_selector('#name:text("Moon jelly")')
        for width,height in [(390,844),(320,568),(844,390)]:
            page.set_viewport_size({'width':width,'height':height})
            page.wait_for_timeout(250)
            for selector in ['#sound','#index','#explore','#motion','#prev','#next']:
                box=page.locator(selector).bounding_box()
                assert 0<=box['x']<=width-box['width']+1, (selector,box)
                assert 0<=box['y']<=height-box['height']+1, (selector,box)
        assert not errors, errors
        print('WebGL' if gpu else 'Illustrated fallback', 'passed')
        browser.close()
