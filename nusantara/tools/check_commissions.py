"""Drive the production UI with fixed animation ticks using Playwright and Chromium."""

import os
import re
from pathlib import Path

from playwright.sync_api import sync_playwright


def check():
    folder = os.getenv("TEST_SCREENS")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            args=["--enable-unsafe-swiftshader", "--no-proxy-server"],
        )
        p = browser.new_page(viewport={"width": 1000, "height": 580})
        p.set_default_timeout(100000)
        errors = []
        p.on("pageerror", lambda err: errors.append(str(err)))
        p.on("console", lambda msg: errors.append(msg.text[:300]) if msg.type == "error" else None)

        def controlled(route):
            r = route.fetch()
            code, count = re.subn(
                r"([a-zA-Z0-9_$]+)\.setAnimationLoop\(",
                r"window.gl=\1,window.frame=(",
                r.text(),
            )
            assert count == 1
            route.fulfill(response=r, body=code)

        p.route("**/assets/game-*.js", controlled)
        p.goto(os.getenv("GAME_URL", "http://127.0.0.1:3000/"))
        p.wait_for_function("window.gl && window.frame!==undefined")
        p.evaluate("""()=>{
          const draw=gl.render.bind(gl);let t=0;
          window.tick=(n,paint=false)=>{
            gl.render=()=>{};
            for(let i=0;i<n;i++)frame(t+=40);
            if(paint){gl.render=draw;frame(t+=40)}
          }
        }""")

        def ready():
            p.wait_for_function(
                "()=>{tick(1);return !document.getElementById('goal')."
                "textContent.includes('Memuat')}"
            )
            p.evaluate("tick(4)")
            assert not errors, errors
            print("ready", p.locator("#goal").text_content(), flush=True)

        def photo(name):
            if folder:
                p.screenshot(path=str(Path(folder) / (name + ".jpg")), quality=94)

        def walk(key, frames, action=None):
            p.keyboard.down(key)
            p.evaluate("n=>tick(n)", frames)
            p.keyboard.up(key)
            p.evaluate("tick(8)")
            print(
                p.locator("#objective").text_content(),
                p.locator("#buy").inner_text() if p.is_visible("#buy") else "-",
                flush=True,
            )
            if action:
                assert p.is_visible("#buy")
                assert action in p.locator("#buy").inner_text()
                p.keyboard.press("b")
                p.evaluate("tick(2)")

        ready()
        p.set_viewport_size({"width": 680, "height": 396})
        p.evaluate("tick(90)")
        p.locator("#speak").click(timeout=6000)
        p.evaluate("tick(2)")
        assert p.is_visible("#reply2")
        assert not p.is_visible("#seize")
        p.locator("#reply2").click(timeout=5000)
        assert p.is_hidden("#replies")
        p.set_viewport_size({"width": 1000, "height": 580})
        p.keyboard.press("j")
        p.locator("[data-job=errand]").click()
        ready()
        p.evaluate("tick(1,true)")
        photo("titipan")
        walk("w", 78, "KUPAT")
        walk("w", 88, "TEMPE")
        walk("w", 88, "WEDANG")
        walk("s", 234)
        assert p.is_visible("#gather")
        p.keyboard.press("e")
        p.evaluate("tick(2)")
        assert "65.000" in p.locator("#wallet").text_content()
        print("Market delivery OK", flush=True)
        p.keyboard.press("j")
        p.locator("[data-job=report]").click()
        ready()
        for i, name in enumerate(["Menara Air", "Liong Hok Bio", "Tugu Jogja"]):
            if i:
                p.keyboard.press("m")
                p.locator("[data-grup=ikon]").click()
                p.locator("#results button").filter(has_text=name).first.click()
                p.locator("#info button").first.click()
                ready()
            print(p.locator("#objective").text_content(), flush=True)
            assert name in p.locator("#objective").text_content()
            if i == 1:
                p.keyboard.press("p")
                assert "malam" in p.locator("#stampInfo").text_content()
                p.keyboard.press("p")
                p.locator("#sun").click()
            p.evaluate("tick(2,true)")
            p.keyboard.press("p")
            print(p.locator("#stampInfo").text_content(), flush=True)
            assert ("lanjut" if i < 2 else "selesai") in p.locator("#stampInfo").text_content()
            if i == 1:
                photo("liputan")
            p.keyboard.press("p")
        p.evaluate("tick(2)")
        assert "130.000" in p.locator("#wallet").text_content()
        assert not errors, errors
        print("Photo assignment OK", flush=True)
        browser.close()


if __name__ == "__main__":
    check()
