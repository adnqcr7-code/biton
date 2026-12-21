"""Serve repository root on port 8765 before running."""
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"),args=["--enable-unsafe-swiftshader"])
    page = browser.new_context(viewport={"width":1280,"height":820}).new_page()
    page.set_default_timeout(10000)
    errors=[]
    page.on("pageerror",lambda error: errors.append(str(error)))

    def visit(slug):
        assert not errors, errors
        print(slug,flush=True)
        assert page.goto("http://localhost:8765/sites/"+slug+".html").ok
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")

    def button(text):
        page.get_by_role("button",name=text,exact=True).click()

    def drag(selector):
        b=page.locator(selector).bounding_box()
        page.mouse.move(b["x"]+b["width"]*.5,b["y"]+b["height"]*.5)
        page.mouse.down()
        page.mouse.move(b["x"]+b["width"]*.6,b["y"]+b["height"]*.6,steps=4)
        page.mouse.up()

    visit("cinder-forms")
    page.locator("input").first.fill("Garden")
    page.click("#save")
    page.reload()
    assert page.locator("input").first.input_value()=="Garden"
    visit("haven-home")
    page.locator(".product").first.click()
    assert "$420" in page.inner_text("#bag")
    button("Remove one")
    assert "$0" in page.inner_text("#bag")
    visit("orbit-studio")
    page.locator(".card").first.click()
    assert "Contour" in page.inner_text("dialog")
    visit("echo-archive")
    page.locator(".card").first.click()
    assert page.evaluate("ctx.state")=="running"
    page.click(".record")
    assert page.evaluate("ctx===null")
    visit("offset")
    button("Next essay →")
    assert "pauses" in page.inner_text("h2")
    visit("ruckus")
    page.get_by_text("02 / Skate weekend").click()
    assert page.get_by_text("SL/IP").is_visible()
    visit("glyph-press")
    page.locator("input").first.press("End")
    assert page.evaluate("document.querySelector('h1').style.fontSize")=="32vw"
    visit("phase-space")
    page.locator("input").first.press("End")
    assert page.locator("output").first.inner_text()=="20"
    visit("veloce")
    page.wait_for_selector("canvas")
    page.keyboard.press("End")
    page.get_by_text("03. Split-spoke wheels").wait_for()
    button("Verde")
    assert page.locator('#paint span').inner_text() == "Verde"
    drag("#studio")
    visit("umbra")
    button("Exploded view")
    button("Assemble")
    page.locator("input").press("Home")
    assert page.locator("#span").inner_text()=="2.48 m"
    button("Optics")
    assert page.locator("h2").inner_text()=="Optical payload"
    button("Reset orientation and panels")
    assert page.locator("input").input_value()=="100"
    visit("spool")
    page.locator("input").last.press("End")
    assert "60 flutes" in page.inner_text("p")
    visit("strata")
    button("Next project →")
    assert "Pine" in page.inner_text("h1")
    visit("stillwater")
    page.keyboard.press("ArrowRight")
    assert "Westerly" in page.inner_text("h1")
    visit("kigi")
    button("Add to basket ＋")
    assert "18,000" in page.inner_text("aside")
    visit("focal")
    button("02")
    assert "Shutter" in page.inner_text("#details")
    button("Viewfinder")
    page.select_option("#scene","rocks")
    page.wait_for_selector("#shutter:enabled")
    page.locator("#zoom").press("End")
    assert page.text_content("#length")=="100 mm"
    before=page.evaluate("document.querySelector('#meter canvas').toDataURL()")
    button("Amber")
    assert before!=page.evaluate("document.querySelector('#meter canvas').toDataURL()")
    with page.expect_download() as capture:
        button("Capture photo")
    assert capture.value.suggested_filename=="Focal-D1-rocks.jpg"
    assert capture.value.path().read_bytes().startswith(bytes([255,216]))
    visit("relief")
    before=page.evaluate("c.toDataURL()")
    drag("canvas")
    assert before!=page.evaluate("c.toDataURL()")
    visit("margin")
    page.click("canvas")
    assert "26" in page.inner_text("output")
    visit("stringkit")
    button("initials")
    assert page.inner_text("output")=="TOW"
    visit("tempo-os")
    button("15")
    assert page.inner_text("h1")=="15:00"
    visit("foundry")
    page.set_input_files("input",{"name":"x.txt","mimeType":"text/plain","buffer":b"hello"})
    assert page.inner_text("h1")=="5 B"
    visit("portolan")
    page.locator("button").first.click()
    assert "furnace" in page.inner_text("aside")
    visit("pinwall")
    peer=page.context.new_page()
    peer.goto(page.url)
    drag("canvas")
    peer.wait_for_function("strokes.length===1",timeout=4000)
    peer.close()
    visit("pea-school")
    button("5")
    assert "Yes" in page.inner_text("p")
    visit("carrier")
    button("▶ Play loop")
    assert page.evaluate("ctx.state")=="running"
    button("■ Stop")
    page.goto("http://localhost:8765/#library")
    page.wait_for_selector(".site-card")
    page.keyboard.press("/")
    page.keyboard.type("red swiss")
    assert page.locator(".site-card:visible").count()==1
    page.click(".site-card:visible [data-tool=inspect]")
    page.frame_locator(".bi-stage iframe").locator("h1").click()
    assert "h1" in page.locator("aside select option:checked").first.inner_text()
    page.keyboard.press("Escape")
    if page.is_hidden("#compare"):
        page.click("#filters")
    page.click("#compare")
    assert page.locator("#comparison iframe").count()==2
    assert not errors, errors
    browser.close()
    print("Expansion checks passed")
