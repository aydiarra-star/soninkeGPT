const fs = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const source = fs.readFileSync("ui-language.js", "utf8");

function boot(saved = "fr") {
  const values = new Map([["soninkegpt_response_language", saved]]);
  const attrs = (initial = {}) => ({
    ...initial,
    getAttribute(name) { return this[name] ?? null; },
    setAttribute(name, value) { this[name] = value; },
    hasAttribute(name) { return Object.hasOwn(this, name); },
  });
  const nav = attrs({ "data-i18n": "nav.voice", textContent: "Assistant vocal" });
  const welcome = attrs({ "data-i18n": "welcome.title", textContent: "Bienvenue sur SoninkeGPT" });
  const search = attrs({ "data-i18n-placeholder": "search.placeholder", placeholder: "Rechercher…" });
  const cancel = attrs({ "data-i18n-aria-label": "action.cancel", "aria-label": "Annuler" });
  const settings = attrs({ "data-i18n": "settings.title", textContent: "Paramètres" });
  const academy = attrs({ "data-i18n": "academy.title", textContent: "Académie Soninké" });
  const doc = {
    documentElement: { lang: "fr" },
    getElementById: (id) => id === "response-language" ? select : null,
    querySelectorAll(selector) {
      if (selector === "[data-i18n]") return [nav, welcome, settings, academy];
      if (selector === "[data-i18n-placeholder]") return [search];
      if (selector === "[data-i18n-aria-label]") return [cancel];
      return [];
    },
  };
  const listeners = {};
  const select = { value: saved, addEventListener(name, fn) { listeners[name] = fn; } };
  const window = { document: doc, addEventListener(name, fn) { listeners["window:" + name] = fn; } };
  vm.runInNewContext(source, {
    window, document: doc,
    localStorage: { getItem: (key) => values.get(key) ?? null },
  });
  return { doc, nav, welcome, search, cancel, settings, academy, select, listeners, values };
}
const english = boot("en");
assert.equal(english.doc.documentElement.lang, "en");
assert.equal(english.nav.textContent, "Voice assistant");
assert.equal(english.welcome.textContent, "Welcome to SoninkeGPT");
assert.equal(english.settings.textContent, "Settings");
assert.equal(english.academy.textContent, "Soninke Academy");
assert.equal(english.search.placeholder, "Search conversations…");
assert.equal(english.cancel["aria-label"], "Cancel");
english.select.value = "fr";
english.listeners.change();
assert.equal(english.doc.documentElement.lang, "fr");
assert.equal(english.nav.textContent, "Assistant vocal");
assert.equal(english.welcome.textContent, "Bienvenue sur SoninkeGPT");
assert.equal(english.settings.textContent, "Paramètres");
assert.equal(english.academy.textContent, "Académie Soninké");
assert.equal(english.search.placeholder, "Rechercher…");
assert.equal(english.cancel["aria-label"], "Annuler");
const french = boot("fr");
assert.equal(french.nav.textContent, "Assistant vocal");
console.log("Core UI language tests passed.");
