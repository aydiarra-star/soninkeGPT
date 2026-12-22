const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const net = require("node:net");

async function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const port = probe.address().port;
      probe.close(error => error ? reject(error) : resolve(port));
    });
  });
}

(async () => {
  const withTimeout = (promise, ms, label) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    Promise.resolve(promise).then(
      value => { clearTimeout(timer); resolve(value); },
      error => { clearTimeout(timer); reject(error); },
    );
  });
  let browser;
  let server;
  let baseURL = process.env.BASE_URL || "";
  try {
    if (!baseURL) {
      const port = await getAvailablePort();
      baseURL = "http://127.0.0.1:" + port + "/";
      server = spawn("python3", ["-m", "http.server", String(port), "--bind", "127.0.0.1"], { stdio: "ignore" });
      let ready = false;
      for (let attempt = 0; attempt < 40; attempt += 1) {
        try {
          const response = await fetch(baseURL);
          if (response.ok) {
            const html = await response.text();
            if (/id="message-input"/.test(html) && /id="an-dutu-btn"/.test(html)) { ready = true; break; }
          }
        } catch {}
        await new Promise(resolve => setTimeout(resolve, 250));
      }
      assert.ok(ready, "The mobile smoke static server must serve the expected application.");
    }
    console.log("mobile-smoke: launching Chromium");
    browser = await withTimeout(chromium.launch({ headless: true, ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) }), 20000, "Chromium launch");
    console.log("mobile-smoke: Chromium launched");
    const page = await withTimeout(browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  }), 15000, "new page");
    console.log("mobile-smoke: page created");
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(15000);
  const pageErrors = [];
  const consoleErrors = [];
  const failedRequests = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  page.on("dialog", async dialog => { console.log("mobile-smoke dialog:", dialog.type(), dialog.message()); await dialog.accept(); });
  page.on("console", message => { if (message.type() === "error" || /SoninkeGPT startup|SONINKEGPT_TRACE/.test(message.text())) consoleErrors.push(message.text()); });
  page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));

    await page.emulateMedia({ media: "screen" });
    // This smoke covers navigation and local UI, not corpus throughput. Avoid
    // downloading and synchronously indexing the complete lexicon in Chromium.
    await page.addInitScript(() => {
      const nativeFetch = window.fetch.bind(window);
      window.__corpusFixtureCalls = [];
      window.fetch = (input, init) => {
        const requestUrl = typeof input === "string" ? input : input.url;
        const url = new URL(requestUrl, window.location.href);
        if (!/^\/(data|reports)\//.test(url.pathname)) return nativeFetch(input, init);
        window.__corpusFixtureCalls.push(url.pathname);
        let body = "";
        let contentType = "text/plain; charset=utf-8";
        if (url.pathname.endsWith("/lexique-soninke-fr-base.csv")) {
          body = "id;soninke;francais;categorie;source;statut;variantes;exemple_original;definition;definition_statut\nfixture-1;test;essai;test;fixture;valide_par_referent_linguistique;;;;";
          contentType = "text/csv; charset=utf-8";
        } else if (url.pathname.endsWith("/voice-memory.json")) {
          body = JSON.stringify({ model: "fixture", audio: [], references: [] });
          contentType = "application/json";
        } else if (url.pathname.endsWith("/non-soninke-forms.json")) {
          body = JSON.stringify({ excluded: [] });
          contentType = "application/json";
        }
        return Promise.resolve(new Response(body, { status: 200, headers: { "Content-Type": contentType } }));
      };
    });
    await withTimeout(page.goto(baseURL, { waitUntil: "commit", timeout: 15000 }), 18000, "page navigation");
    console.log("mobile-smoke: navigation committed");
    // Do not block on DOMContentLoaded: deferred app modules may still be
    // initializing. The actual shell markup is available before that event.
    try {
      await withTimeout(page.locator("#message-input").waitFor({ state: "attached", timeout: 10000 }), 12000, "message input markup");
      await withTimeout(page.locator("#an-dutu-btn").waitFor({ state: "attached", timeout: 10000 }), 12000, "An Dutu button markup");
      const appReady = await page.locator("html").getAttribute("data-app-ready");
      const initStage = await page.locator("html").getAttribute("data-app-init-stage");
      const initError = await page.locator("html").getAttribute("data-app-init-error");
      const corpusReady = await page.locator("html").getAttribute("data-corpus-ready");
      const startup = { appReady, initStage, initError, corpusReady };
      console.log("SoninkeGPT mobile startup:", JSON.stringify(startup));
      assert.equal(appReady, "true",
        "L'interface doit être interactive sans attendre l'indexation complète du corpus. " + JSON.stringify(startup));
    } catch (error) {
      let diagnostics = { url: page.url(), baseURL, pageErrors, consoleErrors, failedRequests };
      try {
        diagnostics = {
          ...diagnostics,
          ...(await withTimeout(page.evaluate(() => ({
            readyState: document.readyState,
            title: document.title,
            messageInputCount: document.querySelectorAll("#message-input").length,
            anDutuButtonCount: document.querySelectorAll("#an-dutu-btn").length,
            bodyText: (document.body?.innerText || "").slice(0, 1200),
            scripts: [...document.scripts].map(script => script.src)
          })), 3000, "mobile markup diagnostics"))
        };
      } catch (diagnosticError) {
        diagnostics.diagnosticError = diagnosticError.message;
      }
      // Lire le DOM via le protocole Chromium, même si le thread JavaScript est bloqué.
      try {
        const cdp = await page.context().newCDPSession(page);
        await cdp.send("DOM.enable");
        const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
        const input = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#message-input" });
        const anButton = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#an-dutu-btn" });
        diagnostics.cdpMarkup = { messageInputNodeId: input.nodeId, anDutuButtonNodeId: anButton.nodeId };
        await cdp.detach();
      } catch (cdpError) {
        diagnostics.cdpError = cdpError.message;
      }
      // Isoler le script qui monopolise éventuellement le thread principal.
      const scriptProbes = [
        ["app-only", "**/app.js*"],
        ["academy", "**/academy.js*"],
        ["academy-assessment", "**/academy-assessment.js*"],
        ["academy-practice", "**/academy-practice.js*"],
        ["an-dutu", "**/an-dutu.js*"],
        ["an-dutu-media", "**/an-dutu-media.js*"],
        ["all-scripts", "**/*.js*"]
      ];
      for (const [mode, blockedScript] of scriptProbes) {
        let probe;
        try {
          probe = await browser.newPage({ viewport: { width: 390, height: 844 } });
          await probe.route(blockedScript, route => route.abort());
          await probe.goto(baseURL, { waitUntil: "commit", timeout: 8000 });
          await probe.waitForLoadState("domcontentloaded", { timeout: 2500 }).catch(() => {});
          const cdpProbe = await probe.context().newCDPSession(probe);
          await cdpProbe.send("DOM.enable");
          const { root } = await cdpProbe.send("DOM.getDocument", { depth: -1 });
          const input = await cdpProbe.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#message-input" });
          const anButton = await cdpProbe.send("DOM.querySelector", { nodeId: root.nodeId, selector: "#an-dutu-btn" });
          diagnostics[mode] = { messageInputNodeId: input.nodeId, anDutuButtonNodeId: anButton.nodeId };
          await cdpProbe.detach();
        } catch (probeError) {
          diagnostics[mode] = { error: probeError.message };
        } finally {
          if (probe) await probe.close().catch(() => {});
        }
      }
      console.error("Mobile markup diagnostics:", JSON.stringify({ diagnostics, pageErrors, consoleErrors, failedRequests }, null, 2));
      throw error;
    }
    await withTimeout(page.locator("#an-dutu-modal").waitFor({ state: "attached", timeout: 10000 }), 12000, "An Dutu modal markup");
    const anDutuModuleReady = await page.evaluate(() => Boolean(window.SoninkeAnDutu));
    assert.equal(anDutuModuleReady, true, "Le module An Dutu doit être chargé.");
    if (pageErrors.length || consoleErrors.length || failedRequests.length) {
      console.error("Mobile startup diagnostics:", JSON.stringify({ pageErrors, consoleErrors, failedRequests }, null, 2));
    }
    console.log("mobile-smoke: application modules ready");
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
    if (browser) {
      let closed = false;
      await Promise.race([
        browser.close().then(() => { closed = true; }),
        new Promise(resolve => setTimeout(resolve, 5000)),
      ]);
      if (!closed) process.exit(process.exitCode || 1);
    }
    if (server) server.kill("SIGTERM");
  }
})().catch(error => {
  console.error(error);
  // Do not let a timed-out Chromium launch/page creation keep CI alive.
  process.exit(1);
});
