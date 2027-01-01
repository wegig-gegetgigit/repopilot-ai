"""Run against a built game with Playwright and Chromium, after npm run preview."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


def check():
    base = os.environ.get("GAME_URL", "http://127.0.0.1:3000/")
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
            args=["--enable-unsafe-swiftshader", "--no-proxy-server"],
        )
        page = browser.new_page(viewport={"width": 1040, "height": 600})
        page.set_default_timeout(120000)
        errors = []
        page.on("pageerror", lambda err: errors.append(str(err)))
        page.goto(base + "?lokasi=Tugu%20Jogja")
        ready = "document.querySelector('#goal').textContent.includes('Tugu Jogja')"
        page.wait_for_function(ready)
        page.keyboard.press("p")
        page.locator("#postcard").wait_for()
        assert "Cap baru" in page.locator("#stampTitle").inner_text()
        assert page.locator("#stampCount").inner_text() == "1 / 13 cap"
        print("first stamp OK", flush=True)
        with page.expect_download() as info:
            page.locator("#saveImage").click()
        image = Path(temp) / "postcard.jpg"
        info.value.save_as(image)
        content = image.read_bytes()
        assert len(content) > 10000 and content.startswith(b"\xff\xd8")
        if folder := os.getenv("TEST_SCREENS"):
            page.screenshot(path=Path(folder) / "paspor.jpg", quality=92)
            (Path(folder) / "hasil-foto.jpg").write_bytes(content)
        page.locator("#albumMap").click()
        page.locator("#results .stamped").first.wait_for()
        assert "13 hasil" in page.locator("#count").inner_text()
        assert "Tugu Jogja" in page.locator("#results .stamped").first.inner_text()
        print("map and JPEG OK", flush=True)
        page.set_viewport_size({"width": 680, "height": 396})
        page.reload()
        page.wait_for_function(ready)
        page.locator("#camera").click()
        page.locator("#postcard").wait_for()
        assert "Sudah dicap" in page.locator("#stampTitle").inner_text()
        assert page.locator("#stampCount").inner_text() == "1 / 13 cap"
        page.locator("#backToGame").click()
        page.locator("#postcard").wait_for(state="hidden")
        assert not errors, errors
        print("persistence and duplicate prevention OK")


if __name__ == "__main__":
    check()
