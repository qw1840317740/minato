"""Browser regression checks for concurrent edits, unsaved changes and mobile layout."""
from pathlib import Path
from playwright.sync_api import expect

ROOT = Path(__file__).resolve().parents[1]


def stale_tab(context, page):
    other = context.new_page()
    other.goto(page.url)
    expect(other.locator(".lead")).to_have_count(14)
    page.click('[data-act="draft"]')
    expect(page.locator("#body")).to_be_visible()
    other.click('[data-act="note"]')
    other.fill("#notes", "stale edit")
    other.click('[data-act="record"]')
    expect(other.locator("#toast")).to_contain_text("再読み込み", timeout=2000)
    other.reload()
    other.click('[data-act="mail"]')
    expect(other.locator("#body")).to_have_value(page.locator("#body").input_value())


def stale_print(context, page):
    page.click('[data-act="draft"]')
    page.check("#review")
    page.click('[data-act="approve"]')
    expect(page.locator("nav .num")).to_have_text("1")
    other = context.new_page()
    other.goto(page.url)
    other.click('[data-act="hold"]')
    expect(other.locator("nav .num")).to_have_text("0")
    page.evaluate("() => { window.printed = false; window.print = () => { window.printed = true } }")
    assert page.evaluate("window.printed") is False
    page.click('[data-act="print"]')
    expect(page.locator("#toast")).to_contain_text("再読み込み", timeout=2500)
    assert not page.evaluate("Boolean(window.printed)")


def unsaved_changes(context, page):
    dialogs = []
    def decline(dialog):
        dialogs.append(dialog.message)
        dialog.dismiss()
    page.on("dialog", decline)
    page.click('[data-act="note"]')
    page.fill("#due", "2027-01-18")
    page.fill("#search", "Kanso")
    assert page.locator("#search").input_value() == "", "Search erased an unsaved date"
    assert page.locator("#due").input_value() == "2027-01-18"
    page.fill("#due", "")
    page.fill("#notes", "案件メモ")
    page.locator(".lead").nth(1).click()
    assert dialogs == ["未保存の変更を破棄しますか？"]
    assert page.locator("#notes").input_value() == "案件メモ"
    page.click('[data-act="record"]')
    expect(page.locator(".event")).to_have_count(1)
    page.click('[data-act="analysis"]')
    assert len(dialogs) == 1


def primary_contrast(context, page):
    def luminance(color):
        values = [int(v) / 255 for v in color[4:-1].split(",")]
        linear = [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in values]
        return sum(w * v for w, v in zip((0.2126, 0.7152, 0.0722), linear))
    colors = page.locator("#detail .primary").evaluate(
        "el => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor]"
    )
    low, high = sorted(map(luminance, colors))
    ratio = (high + 0.05) / (low + 0.05)
    assert ratio >= 4.5, f"Contrast {ratio:.2f} for {colors}"


def mobile_country(context, page):
    for width in [320, 360, 390, 560, 561, 768, 1024, 1440]:
        page.set_viewport_size({"width": width, "height": 800})
        assert page.evaluate("document.documentElement.scrollWidth") == width, width
        first = page.locator(".lead").first
        assert "アメリカ" in first.inner_text(), f"Missing country at {width}px"
        assert first.locator("small").evaluate("el => el.scrollWidth <= el.clientWidth"), width


def run(browser, url):
    failures = []
    for mode, address in [("server", url), ("offline", "http://localhost/Minato.html")]:
        for check in (stale_tab, stale_print, unsaved_changes, mobile_country, primary_contrast):
            with browser.new_context() as context:
                if mode == "offline":
                    context.route("**/*", lambda route: route.fulfill(path=ROOT / "Minato.html"))
                page = context.new_page()
                page.set_default_timeout(3500)
                page.goto(address)
                expect(page.locator(".lead")).to_have_count(14)
                try:
                    check(context, page)
                    print("PASS", mode, check.__name__)
                except AssertionError as error:
                    print("FAIL", mode, check.__name__, str(error)[:180])
                    failures.append((mode, check.__name__))
    assert not failures, failures
