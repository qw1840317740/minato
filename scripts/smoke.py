"""End-to-end tests for both the server and the same app running offline.

Requires: cargo build, Python Playwright, Chromium. Set CHROMIUM if needed.
"""
import csv
import re
import os
from pathlib import Path
from zipfile import ZipFile
import subprocess
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright, expect
import atlas_checks
import edge_cases

ROOT = Path(__file__).resolve().parents[1]


def walkthrough(browser, url, offline, temp, snapshots):
    context = browser.new_context(viewport={"width": 1440, "height": 950})
    page = context.new_page()
    page.set_default_timeout(10000)
    page.set_default_navigation_timeout(30000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("dialog", lambda dialog: dialog.accept())
    if offline:
        # Serve the file locally from memory, without a filesystem origin or network.
        page.route("**/*", lambda route: route.fulfill(path=ROOT / "Minato.html"))
        page.goto("http://localhost/Minato.html")
    else:
        page.goto(url)
    click = lambda name: page.locator(f'[data-act="{name}"]:visible').first.click()
    def check_plate():
        assert page.locator(".plate").evaluate("""async el => {
            const img = new Image();
            img.src = getComputedStyle(el).backgroundImage.slice(5, -2);
            await img.decode();
            return img.naturalWidth > 0;
        }""")

    expect(page.locator(".pick")).to_have_count(3)
    if snapshots and not offline:
        page.wait_for_timeout(4100)
        page.screenshot(path=ROOT / "docs/home.png")
        page.locator(".quote").click()
        page.locator("#fx-cursor").hover()
        page.wait_for_timeout(1100)
        page.locator("#modal").screenshot(path=ROOT / "docs/exchange.png")
        click("close")
        page.set_viewport_size({"width": 390, "height": 850})
        page.mouse.move(0, 0)
        page.wait_for_timeout(250)
        page.screenshot(path=ROOT / "docs/atlas-mobile.png")
        page.set_viewport_size({"width": 1440, "height": 950})
    page.click(".launch .start")
    expect(page.locator(".lead")).to_have_count(14)
    check_plate()
    expect(page.locator("#detail h2")).to_have_text("Atlas Table Co.")
    assert page.evaluate("document.documentElement.scrollWidth") == 1440
    if snapshots and not offline:
        page.wait_for_timeout(750)
        page.screenshot(path=ROOT / "docs/workspace.png")
        click("board")
        page.wait_for_timeout(850)
        page.screenshot(path=ROOT / "docs/board.png")
        click("home")
        page.set_viewport_size({"width": 390, "height": 825})
        page.wait_for_timeout(650)
        page.screenshot(path=ROOT / "docs/mobile.png")
        page.fill("#search", "Halcyon")
        page.locator(".lead").first.click()
        expect(page.locator("#detail .risk")).to_be_visible()
        page.screenshot(path=ROOT / "docs/refusal.png")
        click("return")
        page.fill("#search", "")
        page.set_viewport_size({"width": 1440, "height": 950})
    if not offline:
        stale = context.request.get(url + "/api/workspace").json()["view"]["revision"]
        response = context.request.post(url + "/api/action",
             data={"action": "draft", "id": 1, "style": "catalog", "revision": stale},
             headers={"x-minato-model": "cloud"})
        assert response.status == 422
    click("breakdown")
    expect(page.locator(".factor")).to_have_count(5)
    click("close")
    click("product")
    click("yame")
    expect(page.locator("#hero h1")).to_contain_text("八女")
    expect(page.locator("#detail h2")).not_to_have_text("Atlas Table Co.")
    check_plate()
    if snapshots and not offline:
        page.wait_for_selector("#toast:not(.show)", state="attached")
        page.wait_for_timeout(250)
        page.mouse.move(0, 0)
        page.wait_for_timeout(200)
        page.screenshot(path=ROOT / "docs/yame.png")
    click("product")
    click("arita")
    expect(page.locator("#hero h1")).to_contain_text("有田焼")
    page.locator("#search").fill("Halcyon")
    expect(page.locator('[data-act="draft"]')).to_be_disabled()
    page.locator("#search").fill("")
    page.locator(".lead").first.click()
    click("note")
    page.fill("#notes", "レストラン向けのサイズ表を確認")
    page.fill("#due", "2027-01-15")
    click("record")
    expect(page.locator(".event")).to_have_count(1)
    click("analysis")
    click("draft")
    expect(page.locator("#body")).to_have_value(re.compile(".*porcelain", re.S))
    expect(page.locator("#approve")).to_be_disabled()
    if snapshots and not offline:
        page.wait_for_selector("#toast:not(.show)",state="attached")
        page.wait_for_timeout(250)
        page.set_viewport_size({"width": 1440, "height": 1400})
        page.locator("#detail").screenshot(path=ROOT / "docs/mail.png")
        page.set_viewport_size({"width": 1440, "height": 950})
    page.check("#review")
    click("approve")
    expect(page.locator("nav .num")).to_have_text("1")
    page.reload()
    expect(page.locator("nav .num")).to_have_text("1")
    if not offline:
        result = context.request.post(url+"/api/action", data={"action":"reset","revision":stale})
        assert result.status == 409
        other = browser.new_context()
        assert other.request.get(url+"/api/workspace").json()["view"]["revision"] == 0
        other.close()
    click("ready")
    expect(page.locator(".lead")).to_have_count(1)
    # Capture the exact DOM rendered during the OS print dialog.
    page.evaluate("() => {window.print = () => {window.sheetHTML = document.querySelector('#sheet').outerHTML}}")
    click("print")
    page.wait_for_function("Boolean(window.sheetHTML)")
    sheet = page.evaluate("window.sheetHTML")
    assert "2027-01-15" in sheet and "porcelain" in sheet
    if snapshots and not offline:
        printing = context.new_page()
        printing.goto(url)
        printing.evaluate("html => document.body.innerHTML=html", sheet)
        printing.pdf(path=ROOT / "docs/handoff.pdf",print_background=True,prefer_css_page_size=True)
        printing.close()
    with page.expect_download() as d:
        click("export")
    path = Path(temp) / "approved.csv"
    d.value.save_as(path)
    with path.open(encoding="utf-8-sig",newline="") as f:
        rows = list(csv.DictReader(f))
    assert len(rows)==1 and rows[0]["次回連絡日"]=="2027-01-15"
    if snapshots and not offline:
        (ROOT/"docs/approved.csv").write_text(path.read_text(encoding="utf-8"),encoding="utf-8")
    click("mail")
    page.fill("#body","We ship within three days")
    click("save")
    expect(page.locator("nav .num")).to_have_text("0")
    expect(page.locator("#detail .risk")).to_contain_text("承認前チェック")
    expect(page.locator("#approve")).to_have_count(0)
    click("board")
    expect(page.locator(".lane").nth(1).locator("button")).to_have_count(1)
    click("home")
    click("import")
    page.set_input_files("#file",ROOT/"data/example.csv")
    click("upload")
    expect(page.locator(".lead")).to_have_count(16)
    click("import")
    click("newLead")
    page.fill("#add-company","Test A")
    page.fill("#add-source","Notes")
    page.fill("#add-evidence","We import ceramics from Japan.")
    page.fill("#add-email","team@demo.example")
    click("register")
    expect(page.locator(".lead")).to_have_count(17)
    click("settings")
    click("reset")
    expect(page.locator(".lead")).to_have_count(14)
    for width in [320,360,390,560,561,768,940,1024,1280]:
        page.set_viewport_size({"width":width,"height":850})
        assert page.evaluate("document.documentElement.scrollWidth") == width
    atlas_checks.check(page, offline)
    assert not errors, errors
    print("PASS", "offline" if offline else "server")
    context.close()


if __name__ == "__main__":
    with ZipFile(ROOT / "docs/Minato-demo.zip") as demo:
        assert demo.read("Minato.html") == (ROOT / "Minato.html").read_bytes()
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        env = dict(os.environ, MINATO_DB=str(Path(temp)/"demo.sqlite"),
                   MINATO_ADDR="127.0.0.1:0",MINATO_OPENAI_KEY="")
        env.pop("MINATO_SECURE_COOKIE",None)
        server = subprocess.Popen([ROOT/"target/debug/minato"], env=env,
                                   stdout=subprocess.PIPE, text=True)
        try:
            url=server.stdout.readline().strip().split()[-1]
            browser = pw.chromium.launch(
                executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"),
                args=["--disable-gpu"],
            )
            for offline in (False,True):
                walkthrough(browser,url,offline,temp,os.getenv("SNAPSHOTS")=="1")
            edge_cases.run(browser, url)
            browser.close()
        finally:
            server.terminate()
            server.wait(timeout=5)
