"""Market entry points, conversion, and failure recovery with a stub provider."""

from playwright.sync_api import expect


def check(page, offline):
    page.emulate_media(reduced_motion="reduce")
    calls = []
    payload = page.evaluate("snapshot")

    def quote(route):
        calls.append(route.request.url)
        if len(calls) == 1:
            return route.fulfill(
                status=503, headers={"Access-Control-Allow-Origin": "*"}
            )
        if len(calls) == 2:
            return route.fulfill(
                json=[{"rate": -1}], headers={"Access-Control-Allow-Origin": "*"}
            )
        return route.fulfill(json=payload, headers={"Access-Control-Allow-Origin": "*"})

    page.route("https://api.frankfurter.dev/**", quote)
    page.set_viewport_size({"width": 390, "height": 844})
    page.click("nav [data-act=atlas]")
    expect(page.locator(".pick")).to_have_count(3)
    expect(page.locator(".motion")).to_have_attribute(
        "aria-label", "航路のアニメーションを再生"
    )
    expect(page.locator(".flight")).to_be_visible()
    page.click(".replay")
    expect(page.locator(".porcelain")).to_be_visible()
    for width in [320, 375, 560, 740, 768, 940, 1024, 1280, 1440]:
        page.set_viewport_size({"width": width, "height": 844})
        page.evaluate(
            "new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(1))))"
        )
        assert page.evaluate("document.documentElement.scrollWidth") == width
    page.click(".motion")
    expect(page.locator(".motion")).to_have_attribute(
        "aria-label", "航路のアニメーションを停止"
    )
    page.click(".motion")
    page.click(".west")
    page.click(".recenter")
    page.click(".port[data-region=US]")
    expect(page.locator("#fx-market")).to_have_value("US")
    page.fill("#fx-amount", "-1")
    expect(page.locator("#fx-total")).to_have_text("—")
    page.fill("#fx-amount", "100000")
    expected = page.evaluate("snapshot.filter(t=>t.quote==='USD').at(-1).rate*100000")
    expect(page.locator("#fx-total")).to_have_text(f"{expected:,.2f} USD")
    cursor = page.locator("#fx-cursor")
    cursor.press("Home")
    expect(page.locator("#fx-tip")).to_contain_text(page.evaluate("rates[0].day"))
    cursor.press("ArrowRight")
    expect(page.locator("#fx-tip")).to_contain_text(page.evaluate("rates[1].day"))
    expect(page.locator("#fx-total")).to_have_text(f"{expected:,.2f} USD")
    assert not calls
    for _ in range(2):
        page.click("#refresh-fx")
        expect(page.locator("#fx-notice")).to_contain_text("更新できません")
        expect(page.locator("#fx-total")).to_have_text(f"{expected:,.2f} USD")
    page.click("#refresh-fx")
    expect(page.locator("#fx-notice")).to_contain_text("最新の公表分")
    assert len(calls) == 3 and all(
        "100000" not in url and "Atlas" not in url for url in calls
    )
    page.select_option("#fx-market", "SG")
    expect(page.locator("#fx-total")).to_contain_text("SGD")
    page.click("#fx-link button")
    expect(page.locator(".lead")).to_have_count(2)
    expect(page.locator(".lead").first).to_contain_text("シンガポール")
    page.click("nav [data-act=atlas]")
    page.click(".launch .change")
    page.click("[data-act=yame]")
    expect(page.locator("#atlas h1")).to_contain_text("八女抹茶")
    expect(page.locator(".pick").first).not_to_contain_text("Atlas Table")
    page.click(".launch .change")
    page.click("[data-act=arita]")
    expect(page.locator("#atlas h1")).to_contain_text("有田焼")
    page.set_viewport_size({"width": 375, "height": 700})
    page.locator(".pick").first.click()
    expect(page.locator("#detail h2")).to_have_text("Atlas Table Co.")
    expect(page.locator("#detail")).to_be_visible()
    page.click("[data-act=return]")
    page.click("nav [data-act=atlas]")
    page.keyboard.press("/")
    expect(page.locator("#search")).to_be_focused()
    print("PASS", "offline" if offline else "server", "atlas")
