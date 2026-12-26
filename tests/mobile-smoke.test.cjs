const { chromium } = require("playwright");
const assert = require("node:assert/strict");

(async () => {
  const withTimeout = (promise, ms, label) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    Promise.resolve(promise).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
  console.log("mobile-smoke: launching Chromium");
  const browser = await withTimeout(chromium.launch({ headless: true, ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) }), 60000, "Chromium launch");
  console.log("mobile-smoke: Chromium launched");
  const page = await withTimeout(browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  }), 15000, "new page");
  console.log("mobile-smoke: page created");
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(15000);
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error" || /SoninkeGPT startup/.test(message.text())) consoleErrors.push(message.text()); });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));

  try {
    await page.emulateMedia({ media: "screen" });
    await withTimeout(page.goto("http://127.0.0.1:4173/", { waitUntil: "commit", timeout: 15000 }), 18000, "page navigation");
    console.log("mobile-smoke: navigation committed");
    // The full reference corpus is fetched asynchronously. Wait for its status
    // to leave the loading state before measuring tap responsiveness.
    console.log("mobile-smoke: waiting for corpus status");
    try {
      await withTimeout(page.waitForFunction(() => {
        const status = document.querySelector("#corpus-status");
        return status && !/chargement/i.test(status.textContent || "");
      }, null, { timeout: 0 }), 45000, "corpus status");
      console.log("mobile-smoke: corpus ready");
    } catch (error) {
      const diagnostics = await Promise.race([
        page.evaluate(() => ({
          readyState: document.readyState,
          corpusStatus: document.querySelector("#corpus-status")?.textContent,
          appScript: [...document.scripts].map(script => script.src).filter(src => /app\.js|voice-config|academy/.test(src)),
          resources: performance.getEntriesByType("resource").map(entry => entry.name).filter(name => /app\.js|voice-config|academy|data\//.test(name)).slice(-40),
          appShell: (() => { const el=document.querySelector("#app"); const r=el?.getBoundingClientRect(); return {display:el&&getComputedStyle(el).display,rect:r&&{x:r.x,y:r.y,width:r.width,height:r.height}}; })(),
        })),
        new Promise(resolve => setTimeout(() => resolve({ diagnosticsTimedOut: true }), 5000)),
      ]);
      try {
        await Promise.race([
          page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }),
          new Promise(resolve => setTimeout(resolve, 5000)),
        ]);
      } catch {}
      console.error("Corpus startup diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }
    console.log("mobile-smoke: corpus status check complete");
    const input = page.locator("#message-input");
    try {
      await input.waitFor({ state: "visible", timeout: 10000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => {
        const el = document.querySelector("#message-input");
        const area = document.querySelector("#input-area");
        const describe = node => node && ({
          tag: node.tagName,
          id: node.id,
          className: node.className,
          display: getComputedStyle(node).display,
          visibility: getComputedStyle(node).visibility,
          opacity: getComputedStyle(node).opacity,
          rect: (() => { const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; })()
        });
        return { readyState: document.readyState, body: describe(document.body), app: describe(document.querySelector("#app")), inputArea: describe(area), input: describe(el), scripts: [...document.scripts].map(s => s.src) };
      });
      console.error("Mobile startup diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }

    // The message field must accept a real mobile-style tap and text entry.
    try {
      await page.locator("#message-input").tap({ timeout: 10000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => {
        const el = document.querySelector("#message-input");
        const area = document.querySelector("#input-area");
        const describe = node => node && ({
          tag: node.tagName, id: node.id, className: node.className,
          display: getComputedStyle(node).display,
          visibility: getComputedStyle(node).visibility,
          opacity: getComputedStyle(node).opacity,
          rect: (() => { const r = node.getBoundingClientRect(); return { x:r.x, y:r.y, width:r.width, height:r.height }; })()
        });
        const rect = el?.getBoundingClientRect();
        const hit = rect && document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
        return {
          body: describe(document.body), app: describe(document.querySelector("#app")),
          inputArea: describe(area), input: describe(el), hitTarget: describe(hit),
          activeElement: describe(document.activeElement),
          media: { screen: matchMedia("screen").matches, print: matchMedia("print").matches },
        };
      });
      try { await page.screenshot({ path: "mobile-smoke-failure.png", fullPage: true }); } catch {}
      console.error("Mobile tap diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }
    await page.locator("#message-input").fill("test tactile");
    assert.equal(await page.locator("#message-input").inputValue(), "test tactile");

    // Focused mobile controls must not trigger iOS Safari's automatic page zoom.
    const mobileFrame = await page.evaluate(() => ({
      viewportScale: window.visualViewport?.scale ?? 1,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      inputFontSize: Number.parseFloat(getComputedStyle(document.querySelector("#message-input")).fontSize),
      inputHeight: document.querySelector("#message-input").getBoundingClientRect().height,
    }));
    assert.equal(mobileFrame.viewportScale, 1, "The mobile page must retain its initial zoom level after focusing the composer");
    assert(mobileFrame.inputFontSize >= 16, "The mobile composer font must be at least 16px to prevent iOS focus zoom");
    assert(mobileFrame.documentWidth <= mobileFrame.viewportWidth + 1, "The mobile app frame must not overflow horizontally");
    assert(mobileFrame.inputHeight >= 40, "The message composer must remain comfortably tappable");

    // Open the mobile navigation and verify each primary panel can be opened.
    await page.locator("#menu-btn").tap();
    assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true);

    // The compact language selector must remain genuinely tappable on mobile.
    const languageControl = page.locator(".sidebar-language-row .response-language-control");
    const languageSelect = page.locator("#response-language");
    assert.equal(await languageControl.isVisible(), true, "Language selector must be visible inside the open sidebar");
    const languageTarget = await languageControl.boundingBox();
    assert(languageTarget && languageTarget.height >= 44, "Language selector touch target must be at least 44px high");
    assert(languageTarget.width >= 56, "Language selector touch target must be at least 56px wide");
    await languageSelect.focus();
    const focusStyle = await languageControl.evaluate(el => ({
      outlineStyle: getComputedStyle(el).outlineStyle,
      outlineWidth: getComputedStyle(el).outlineWidth,
    }));
    assert.notEqual(focusStyle.outlineStyle, "none", "Keyboard focus must be visible on the language selector");
    assert(Number.parseFloat(focusStyle.outlineWidth) >= 2, "Keyboard focus outline must be at least 2px");

    // Narrow portrait and landscape layouts must keep the selector and app in-frame.
    await page.setViewportSize({ width: 320, height: 740 });
    const narrowFrame = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
      selector: (() => { const r = document.querySelector(".response-language-control").getBoundingClientRect(); return { width: r.width, height: r.height }; })(),
    }));
    assert(narrowFrame.documentWidth <= narrowFrame.viewportWidth + 1, "320px mobile layout must not overflow horizontally");
    assert(narrowFrame.selector.width >= 56 && narrowFrame.selector.height >= 44, "Selector touch target must remain accessible at 320px");
    await page.setViewportSize({ width: 844, height: 390 });
    const landscapeFrame = await page.evaluate(() => ({
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: window.innerWidth,
    }));
    assert(landscapeFrame.documentWidth <= landscapeFrame.viewportWidth + 1, "Landscape layout must not overflow horizontally");
    await page.setViewportSize({ width: 390, height: 844 });

    await languageSelect.tap();
    await languageSelect.selectOption("en");
    await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 5000 });
    assert.equal(await languageSelect.inputValue(), "en", "Tapping the sidebar selector must switch the UI to English");
    await languageSelect.selectOption("fr");
    await page.waitForFunction(() => document.documentElement.lang === "fr", null, { timeout: 5000 });
    assert.equal(await languageSelect.inputValue(), "fr", "The sidebar selector must switch back to French");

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
      if (button === "#dictionary-btn") {
        assert.equal(
          await page.locator('.dict-filter[data-dir="recent"]').evaluate(el => el.classList.contains("active")),
          true,
          "The dictionary must open on the Nouveautés tab"
        );
        await page.locator("#dict-search").fill("wurundi");
        const recentResult = await page.locator("#dict-results").innerText();
        assert.match(recentResult, /N d'in sin wurundi/i, "The newly restored riddle must be visible in the dictionary");
        assert.match(recentResult, /Une sueur/i, "The riddle's source answer must be displayed");
        assert.match(recentResult, /À vérifier/i, "Documentary candidates must remain marked for review");
        await page.locator("#dict-search").fill("");
        await page.locator('.dict-filter[data-dir="review"]').tap();
        await page.locator("#dict-search").fill("Lella");
        const collisionResult = await page.locator("#dict-results").innerText();
        assert.match(collisionResult, /Bonjour \(l'après-midi\)/i,
          "The document's conflicting gloss must be visible in the review-only tab");
        assert.match(collisionResult, /bonsoir.*salutation de l'après-midi/i,
          "The current lexicon gloss must be shown alongside the document gloss");
        assert.match(collisionResult, /À arbitrer/i,
          "Collision records must be explicitly marked as requiring arbitration");
        await page.locator("#dict-search").fill("");
      }
      await page.locator(close).tap();
      assert.equal(
        await page.locator(modal).evaluate(el => el.classList.contains("visible")),
        false,
        `Expected ${modal} to close`
      );
    }

    // ── i18n on mobile viewport (Test E) ─────────────────────────────
    // Switch the UI language to English without reloading, then back to
    // French, and verify navigation labels and document language follow.
    console.log("mobile-smoke: checking language hot switch");
    await page.evaluate(() => {
      const select = document.getElementById("response-language");
      select.value = "en";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForFunction(() => document.documentElement.lang === "en", null, { timeout: 5000 });
    const academyLabel = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(academyLabel, /academy/i, `Academy navigation must read in English on mobile, got: ${academyLabel}`);
    const settingsHeading = await page.evaluate(() => {
      const modal = document.getElementById("settings-modal");
      const heading = modal && modal.querySelector("h2, h3, .modal-title");
      return heading ? heading.textContent.trim() : "";
    });
    if (settingsHeading) assert.doesNotMatch(settingsHeading, /^Paramètres$/, "Settings heading must be translated on mobile");
    await page.evaluate(() => {
      const select = document.getElementById("response-language");
      select.value = "fr";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.waitForFunction(() => document.documentElement.lang === "fr", null, { timeout: 5000 });
    const academyLabelFr = (await page.locator("#academy-btn").innerText()).trim();
    assert.match(academyLabelFr, /académie/i, `Academy navigation must restore French on mobile, got: ${academyLabelFr}`);
    console.log("mobile-smoke: language hot switch OK");

    assert.deepEqual(pageErrors, [], "No uncaught JavaScript errors should occur during mobile navigation");
    assert.deepEqual(failedRequests, [], "No required page requests should fail");
    console.log("Mobile browser smoke tests passed: input, menu, Academy, voice, dictionary, favorites, settings and language hot switch.");
  } finally {
    // A renderer stuck in a long synchronous task can also make browser.close()
    // wait forever. Bound cleanup so CI reports the original startup failure.
    let closed = false;
    await Promise.race([
      browser.close().then(() => { closed = true; }),
      new Promise(resolve => setTimeout(resolve, 5000)),
    ]);
    if (!closed) process.exit(process.exitCode || 1);
  }
})().catch(error => {
  console.error(error);
  // Do not let a timed-out Chromium launch/page creation keep CI alive.
  process.exit(1);
});
