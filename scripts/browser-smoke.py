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
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.emulate_media(reduced_motion="reduce")
        page.wait_for_selector('#motion[aria-label="Play animation"]')
        assert page.evaluate("document.querySelector('.scene').getAnimations({subtree:true}).every(a=>a.playState==='paused')")
        page.click('#motion')
        page.wait_for_selector('#motion[aria-label="Pause animation"]')
        page.click('[data-filter="Games"]')
        assert page.locator('.site-card:visible').count()==2
        page.click('[data-filter="All"]')
        page.click('#filters')
        page.select_option('#topic', 'Travel')
        assert page.locator('.site-card:visible').count()>=2
        page.click('#clear')
        page.click('#filters')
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
    game = browser.new_page()
    game.goto('http://localhost:8765/sites/starfall.html')
    # Use the same fixed simulation steps as the renderer. Negative targets
    # indicate a jump. Wait for the moving thorn on the final stage.
    assert game.evaluate("""() => {
      restart();
      const tick = () => step(1/120);
      const path = [
        145,-310,350,-530,570,-717,-897,
        126,-302,362,-530,580,-839,-775,-573,-323,-64,
        120,-261,-469,510,-672,716,-884,-692,620,-442,-215,-53
      ];
      for (const target of path) {
        const x = Math.abs(target), stageNumber = level;
        keys.clear();
        if (target === -469) for (let i=0; i<180; i++) tick();
        if (target < 0) press('jump');
        for (let i=0; i<160; i++) {
          keys.clear();
          if (Math.abs(x-player.x)>1.2) press(x>player.x?'right':'left');
          tick();
          if (stageNumber!==level || mode!=='playing' ||
              (player.ground && Math.abs(x-player.x)<1.2)) break;
        }
      }
      return mode==='won' && lives===3;
    }""")
    print('Starfall complete')
    browser.close()
