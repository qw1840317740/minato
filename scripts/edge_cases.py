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


def run(browser, url):
    failures = []
    for mode, address in [("server", url), ("offline", "http://localhost/Minato.html")]:
        for check in (stale_tab, unsaved_changes):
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
