const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));

  try {
    await page.goto("http://127.0.0.1:4173/", { waitUntil: "domcontentloaded" });
    await page.locator("#message-input").waitFor({ state: "visible" });

    // The message field must accept a real mobile-style tap and text entry.
    await page.locator("#message-input").tap();
    await page.locator("#message-input").fill("test tactile");
    assert.equal(await page.locator("#message-input").inputValue(), "test tactile");

    // Open the mobile navigation and verify each primary panel can be opened.
    await page.locator("#menu-btn").tap();
    assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true);

    await page.locator("#academy-btn").tap();
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), true);
    await page.locator("#academy-close").tap();
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), false);

    for (const [button, modal, close] of [
      ["#sidebar-voice-btn", "#voice-modal", "#voice-modal-close"],
      ["#dictionary-btn", "#dictionary-modal", "#dictionary-close"],
      ["#favorites-btn", "#favorites-modal", "#favorites-close"],
      ["#settings-btn", "#settings-modal", "#settings-close"],
    ]) {
      await page.locator("#menu-btn").tap();
      await page.locator(button).tap();
      assert.equal(
        await page.locator(modal).evaluate(el => el.classList.contains("visible")),
        true,
        `Expected ${modal} to open after tapping ${button}`
      );
      await page.locator(close).tap();
      assert.equal(
        await page.locator(modal).evaluate(el => el.classList.contains("visible")),
        false,
        `Expected ${modal} to close`
      );
    }

    assert.deepEqual(pageErrors, [], "No uncaught JavaScript errors should occur during mobile navigation");
    console.log("Mobile browser smoke tests passed: input, menu, Academy, voice, dictionary, favorites and settings.");
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
