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
  const inputHint = attrs({ textContent: "Entrée pour envoyer" });
  const micHint = attrs({ textContent: "Micro pour parler" });
  const referenceHint = attrs({ textContent: "Voix de référence uniquement" });
  const newConversation = attrs({ textContent: "Nouvelle discussion" });
  const messageInput = attrs({ placeholder: "Écrivez en français ou en soninké…" });
  const academy = attrs({ "data-i18n": "academy.title", textContent: "Académie Soninké" });
  const corpusStatus = attrs({ id: "corpus-status", textContent: "Chargement…" });
  corpusStatus.closest = (selector) => selector.includes("#corpus-status") ? corpusStatus : null;
  const mutationCallbacks = [];
  const doc = {
    documentElement: { lang: "fr" },
    body: {},
    getElementById: (id) => id === "response-language" ? select : id === "message-input" ? messageInput : null,
    querySelectorAll(selector) {
      if (selector === "body *") return [inputHint, micHint, referenceHint, newConversation, corpusStatus];
      if (selector === "[data-i18n]") return [nav, welcome, settings, academy];
      if (selector === "[data-i18n-placeholder]") return [search];
      if (selector === "[data-i18n-aria-label]") return [cancel];
      return [];
    },
  };
  const listeners = {};
  const select = {
    value: saved,
    addEventListener(name, fn) { listeners[name] = fn; },
    setAttribute(name, value) { this[name] = value; },
    getAttribute(name) { return this[name] ?? null; },
  };
  class MutationObserver {
    constructor(callback) { mutationCallbacks.push(callback); }
    observe() {}
  }
  const window = { document: doc, MutationObserver, addEventListener(name, fn) { listeners["window:" + name] = fn; } };
  vm.runInNewContext(source, {
    window, document: doc,
    localStorage: { getItem: (key) => values.get(key) ?? null },
  });
  return { doc, nav, welcome, search, cancel, settings, academy, select, listeners, values, inputHint, micHint, referenceHint, newConversation, corpusStatus, messageInput, mutationCallbacks };
}
const english = boot("en");
assert.equal(english.doc.documentElement.lang, "en");
assert.equal(english.nav.textContent, "Voice assistant");
assert.equal(english.welcome.textContent, "Welcome to SoninkeGPT");
assert.equal(english.settings.textContent, "Settings");
assert.equal(english.academy.textContent, "Soninke Academy");
assert.equal(english.search.placeholder, "Search conversations…");
assert.equal(english.cancel["aria-label"], "Cancel");
assert.equal(english.inputHint.textContent, "Press Enter to send");
assert.equal(english.micHint.textContent, "Use the microphone to speak");
assert.equal(english.referenceHint.textContent, "Reference voice only");
assert.equal(english.newConversation.textContent, "New conversation");
assert.equal(english.messageInput.placeholder, "Write in French or Soninke…");
assert.equal(english.corpusStatus.textContent, "Chargement…");
assert.equal(english.select["aria-label"], "Response language");
assert.equal(english.mutationCallbacks.length, 1);
english.corpusStatus.textContent = "6697 entrées · 617 audios de référence";
english.mutationCallbacks[0]();
assert.equal(english.nav.textContent, "Voice assistant");
assert.equal(english.messageInput.placeholder, "Write in French or Soninke…");
assert.equal(english.corpusStatus.textContent, "6697 entrées · 617 audios de référence");
english.select.value = "fr";
english.listeners.change();
assert.equal(english.doc.documentElement.lang, "fr");
assert.equal(english.nav.textContent, "Assistant vocal");
assert.equal(english.welcome.textContent, "Bienvenue sur SoninkeGPT");
assert.equal(english.settings.textContent, "Paramètres");
assert.equal(english.academy.textContent, "Académie Soninké");
assert.equal(english.search.placeholder, "Rechercher…");
assert.equal(english.cancel["aria-label"], "Annuler");
assert.equal(english.inputHint.textContent, "Entrée pour envoyer");
assert.equal(english.micHint.textContent, "Micro pour parler");
assert.equal(english.referenceHint.textContent, "Voix de référence uniquement");
assert.equal(english.newConversation.textContent, "Nouvelle discussion");
assert.equal(english.messageInput.placeholder, "Écrivez en français ou en soninké…");
assert.equal(english.select["aria-label"], "Langue des réponses");
english.mutationCallbacks[0]();
assert.equal(english.nav.textContent, "Assistant vocal");
assert.equal(english.messageInput.placeholder, "Écrivez en français ou en soninké…");
const french = boot("fr");
assert.equal(french.nav.textContent, "Assistant vocal");
console.log("Core UI language tests passed.");
