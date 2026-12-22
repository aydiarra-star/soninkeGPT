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
  const browser = await withTimeout(chromium.launch({ headless: true, ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) }), 20000, "Chromium launch");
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

    // Open the mobile navigation and verify each primary panel can be opened.
    await page.locator("#menu-btn").tap();
    assert.equal(await page.locator("#sidebar").evaluate(el => el.classList.contains("open")), true);

    await page.locator("#academy-btn").tap();
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), true);
    await page.locator("#academy-close").tap();
    assert.equal(await page.locator("#academy-modal").evaluate(el => el.classList.contains("visible")), false);

    // An Dutu must open, remain usable and close on a narrow touch viewport.
    await page.locator("#menu-btn").tap();
    await page.locator("#an-dutu-btn").tap();
    const anDutuModal = page.locator("#an-dutu-modal");
    await anDutuModal.waitFor({ state: "visible" });
    assert.equal(await anDutuModal.getAttribute("aria-hidden"), "false");
    await page.locator("#an-dutu-search").fill("Wagadu");
    assert.match(await page.locator("#an-dutu-articles").innerText(), /Wagadu/i);
    const anDutuBounds = await anDutuModal.boundingBox();
    assert(anDutuBounds && anDutuBounds.width <= 390, "An Dutu modal must fit the 390px mobile viewport");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true,
      "An Dutu must not introduce horizontal page overflow on mobile");
    await page.locator("#an-dutu-close").tap();
    assert.equal(await anDutuModal.evaluate(el => el.classList.contains("visible")), false);
    assert.equal(await page.locator("#an-dutu-btn").getAttribute("aria-expanded"), "false");

    // Exercise the real legacy-JSON restore handler in Chromium: cancel must
    // leave localStorage untouched; explicit confirmation may add only drafts.
    const backup = {
      format: "soninkegpt-an-dutu-local-v1",
      exportedAt: "2026-12-22T00:00:00.000Z",
      contributions: [{
        id: "browser-restore-record",
        category: "recette",
        title: "Restauration navigateur",
        story: "Souvenir familial détaillé utilisé pour vérifier la restauration locale dans un véritable navigateur Chromium.",
        place: "Gidimaxa",
        period: "Test navigateur",
        consent: true,
        publicationConsent: false,
        ingredients: "Mil, eau et sel",
        preparation: "Cuire doucement puis servir.",
        createdAt: "2026-12-22T00:00:00.000Z"
      }]
    };
    const restoreFile = {
      name: "an-dutu-browser-restore.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup))
    };
    const restoreInput = page.locator("#an-dutu-import-file");
    await restoreInput.waitFor({ state: "attached" });
    const cancelDialogPromise = page.waitForEvent("dialog");
    await restoreInput.setInputFiles(restoreFile);
    const cancelDialog = await cancelDialogPromise;
    assert.match(cancelDialog.message(), /Aperçu de la sauvegarde JSON/);
    assert.match(cancelDialog.message(), /1 nouvelle/);
    await cancelDialog.dismiss();
    await page.waitForFunction(() =>
      document.querySelector("#an-dutu-import-status")?.textContent.includes("Restauration annulée")
    );
    assert.equal(await page.evaluate(() => localStorage.getItem("soninkegpt.anDutu.contributions.v1")), null,
      "Annuler la restauration ne doit écrire aucune fiche.");

    const confirmDialogPromise = page.waitForEvent("dialog");
    await restoreInput.setInputFiles(restoreFile);
    const confirmDialog = await confirmDialogPromise;
    assert.match(confirmDialog.message(), /Aperçu de la sauvegarde JSON/);
    await confirmDialog.accept();
    await page.waitForFunction(() =>
      document.querySelector("#an-dutu-import-status")?.textContent.includes("1 brouillon(s) restauré(s)")
    );
    const restoredRecords = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("soninkegpt.anDutu.contributions.v1") || "[]")
    );
    assert.equal(restoredRecords.length, 1);
    assert.equal(restoredRecords[0].id, "browser-restore-record");
    assert.equal(restoredRecords[0].status, "brouillon-local");
    assert.equal(restoredRecords[0].editorialReview, "a-verifier");
    assert.equal(restoredRecords[0].publicationAuthorized, false);
    assert.equal(restoredRecords[0].publicationConsent, false);
    assert.match(await page.locator("#an-dutu-contribution-list").innerText(), /Restauration navigateur/);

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
    assert.deepEqual(failedRequests, [], "No required page requests should fail");
    console.log("Mobile browser smoke tests passed: input, menu, Academy, voice, dictionary, favorites and settings.");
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
