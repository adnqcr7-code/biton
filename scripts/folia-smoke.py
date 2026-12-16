"""Serve Biton on port 8765 and run with Python Playwright."""
from playwright.sync_api import sync_playwright
from shutil import which

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    for width in (1280,375):
        page=browser.new_page(viewport={'width':width,'height':800},reduced_motion='reduce',has_touch=width==375)
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://localhost:8765/sites/folia/index.html')
        press=page.tap if width==375 else page.click
        count=0
        for tab in page.locator('#tabs button').all():
            tab.click()
            page.wait_for_function("document.querySelector('#photo').naturalWidth>0")
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
            for n,pin in enumerate(page.locator('.pin').all()):
                count+=1
                title=pin.get_attribute('title')
                press(f'.pin[title="{title}"]')
                assert page.inner_text('#caption h2')==title
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                press('#zoom')
        assert count==22
        press('#tabs [aria-label=Rose]')
        press('#zoom')
        assert page.inner_text('#caption h2')=='Sepals'
        press('#parts button:nth-child(3)')
        assert page.inner_text('#caption h2')=='Petals'
        page.locator('#scale').press('End')
        assert page.inner_text('#power output')=='5.0×'
        page.keyboard.press('Escape')
        assert not page.is_visible('#detail')
        assert not errors,errors
        print(width,count,'details passed')
        page.close()
    browser.close()
