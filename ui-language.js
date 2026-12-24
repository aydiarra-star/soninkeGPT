/* SoninkeGPT centralized interface language engine.
 *
 * Single source of truth for the UI language (fr / en):
 *   - window.SONINKEGPT_I18N_CATALOG (i18n-catalog.js) holds every interface
 *     string, organized by modules, with a French and an English value.
 *   - This engine exposes window.SoninkeI18n (t / getLanguage / setLanguage /
 *     subscribe) and applies the catalog to the live DOM: text nodes,
 *     attributes, data-i18n* hooks and templated labels (patterns).
 *
 * Rules:
 *   - Only catalogued strings are ever rewritten, so corpus data, Soninke
 *     words, user messages and validated records are never modified.
 *   - The language is persisted in localStorage (soninkegpt_response_language,
 *     shared with the response-language preference) and restored on startup.
 *   - Language changes are applied immediately, without page reload, and are
 *     broadcast to subscribers so dynamic components can re-render.
 */
(function initCoreUiLanguage(root) {
  "use strict";

  const KEY = "soninkegpt_response_language";
  const doc = root.document;
  const catalog = root.SONINKEGPT_I18N_CATALOG || { modules: {}, patterns: [] };

  // ── Catalog indexes ──────────────────────────────────────────────
  const byKey = new Map();   // "module.key" -> { fr, en }
  const frIndex = new Map(); // French interface string -> English string
  const enIndex = new Map(); // English interface string -> French string
  const patterns = [];       // { re, en } templated labels

  for (const moduleName of Object.keys(catalog.modules || {})) {
    const entries = catalog.modules[moduleName] || {};
    for (const key of Object.keys(entries)) {
      const entry = entries[key];
      const fullKey = moduleName + "." + key;
      if (!entry || typeof entry.fr !== "string" || typeof entry.en !== "string") {
        if (root.console) console.warn("[i18n] invalid catalog entry:", fullKey);
        continue;
      }
      byKey.set(fullKey, entry);
      const frNorm = entry.fr.replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
      const enNorm = entry.en.replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
      if (frNorm && !frIndex.has(frNorm)) frIndex.set(frNorm, enNorm);
      if (enNorm && !enIndex.has(enNorm)) enIndex.set(enNorm, frNorm);
    }
  }
  for (const pattern of catalog.patterns || []) {
    if (!pattern || typeof pattern.re !== "string" || typeof pattern.en !== "string") continue;
    try { patterns.push({ re: new RegExp(pattern.re, "u"), en: pattern.en }); } catch (error) {
      if (root.console) console.warn("[i18n] invalid pattern:", pattern.re, error);
    }
  }

  // ── State ────────────────────────────────────────────────────────
  let language = "fr";
  const listeners = new Set();

  function normalize(lang) {
    return lang === "en" || lang === "fr" ? lang : "fr";
  }

  function readStoredLanguage() {
    // Fallback cohérente : toute valeur absente ou invalide restaure le français.
    try {
      const stored = root.localStorage.getItem(KEY);
      if (stored === "en" || stored === "fr") return stored;
    } catch { /* storage indisponible : français par défaut */ }
    return "fr";
  }

  function t(key, vars) {
    const entry = byKey.get(key);
    if (!entry) {
      if (root.console) console.warn("[i18n] missing translation key:", key);
      return ""; // jamais une clé technique à l'écran
    }
    let text = language === "en" ? entry.en : entry.fr;
    if (vars) {
      for (const name of Object.keys(vars)) {
        text = text.split("{" + name + "}").join(String(vars[name]));
      }
    }
    return text;
  }

  function getLanguage() { return language; }

  function subscribe(listener) {
    if (typeof listener !== "function") return function noop() {};
    listeners.add(listener);
    return function unsubscribe() { listeners.delete(listener); };
  }

  // ── Translation lookup for raw DOM strings ───────────────────────
  function normalizeForLookup(value) {
    // Les espaces insécables (&nbsp;) du HTML ne doivent pas casser l'appariement.
    return value.replace(/\u00A0/g, " ").replace(/\u202F/g, " ").trim();
  }

  function translateRaw(value, english) {
    if (typeof value !== "string") return null;
    const trimmed = normalizeForLookup(value);
    if (!trimmed) return null;
    if (english) {
      const exact = frIndex.get(trimmed);
      if (typeof exact === "string") return exact;
      for (const pattern of patterns) {
        if (pattern.re.test(trimmed)) return trimmed.replace(pattern.re, pattern.en);
      }
      return null;
    }
    const back = enIndex.get(trimmed);
    if (typeof back === "string") return back;
    return null;
  }

  function applyWhitespace(source, translated) {
    const leading = source.match(/^\s*/)[0];
    const trailing = source.match(/\s*$/)[0];
    return leading + translated + trailing;
  }

  // ── DOM application ──────────────────────────────────────────────
  const textRecords = new WeakMap();   // Text node -> { source, rendered }
  const attrRecords = new WeakMap();   // Element  -> { attr -> { source, rendered } }
  const ATTRIBUTES = ["placeholder", "aria-label", "title", "alt", "data-prompt"];
  const SKIPPED_TAGS = { SCRIPT: true, STYLE: true, NOSCRIPT: true, TEMPLATE: true };
  // Contenu préservé : messages de conversation et zones explicitement marquées.
  // Les messages utilisateur restent tels quels ; les réponses assistantes sont
  // traduites via le catalogue (les formes soninkées y sont conservées telles quelles).
  const TEXT_EXCLUDE_SELECTORS = ".message-user .message-content, [data-preserve-language]";

  function excludedFromText(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    let el = parent;
    while (el && el.nodeType === 1) {
      if (SKIPPED_TAGS[el.tagName]) return true;
      if (el.hasAttribute && el.hasAttribute("data-i18n")) return true;
      el = el.parentElement;
    }
    if (typeof parent.closest === "function") {
      if (parent.closest(TEXT_EXCLUDE_SELECTORS)) return true;
    }
    return false;
  }

  function applyTextNodes(english) {
    if (!doc || typeof doc.createTreeWalker !== "function" || !doc.body) return;
    const walker = doc.createTreeWalker(doc.body, 4 /* NodeFilter.SHOW_TEXT */);
    const batch = [];
    let node = walker.nextNode();
    while (node) {
      const raw = node.data;
      if (raw && raw.trim() && !excludedFromText(node)) batch.push(node);
      node = walker.nextNode();
    }
    for (const textNode of batch) {
      let record = textRecords.get(textNode);
      const current = textNode.data;
      if (!record) {
        record = { source: current, rendered: null };
        textRecords.set(textNode, record);
      } else if (record.rendered !== null && current !== record.rendered) {
        // Le composant a réutilisé ce nœud pour un nouveau texte : remercier la source.
        record.source = current;
        record.rendered = null;
      }
      if (english) {
        const translated = translateRaw(record.source, true);
        if (translated !== null) {
          const next = applyWhitespace(record.source, translated);
          if (current !== next) textNode.data = next;
          record.rendered = next;
        } else {
          record.rendered = null;
        }
      } else {
        if (record.rendered !== null && current === record.rendered) {
          if (record.source !== current) textNode.data = record.source;
        } else if (current !== record.source) {
          // Soit un composant a rendu une valeur anglaise via t(), soit une
          // nouvelle source est arrivée : restaurer ou re-adopter.
          const back = translateRaw(current, false);
          if (back !== null) {
            const next = applyWhitespace(current, back);
            if (current !== next) textNode.data = next;
            record.source = next;
          } else {
            record.source = current;
          }
        }
        record.rendered = null;
      }
    }
  }

  function applyElementAttributes(english) {
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    let elements;
    try {
      elements = doc.querySelectorAll("[" + ATTRIBUTES.join("], [") + "]");
    } catch { return; }
    for (const element of elements) {
      let records = attrRecords.get(element);
      if (!records) { records = {}; attrRecords.set(element, records); }
      for (const attribute of ATTRIBUTES) {
        if (!element.hasAttribute(attribute)) continue;
        const current = element.getAttribute(attribute) || "";
        let record = records[attribute];
        if (!record) {
          record = { source: current, rendered: null };
          records[attribute] = record;
        } else if (record.rendered !== null && current !== record.rendered) {
          record.source = current;
          record.rendered = null;
        }
        if (english) {
          const translated = translateRaw(record.source, true);
          if (translated !== null && current !== translated) {
            element.setAttribute(attribute, translated);
            record.rendered = translated;
          } else if (translated !== null) {
            record.rendered = translated;
          } else {
            record.rendered = null;
          }
        } else {
          if (record.rendered !== null && current === record.rendered) {
            if (record.source !== current) element.setAttribute(attribute, record.source);
          } else if (current !== record.source) {
            const back = translateRaw(current, false);
            if (back !== null) {
              if (current !== back) element.setAttribute(attribute, back);
              record.source = back;
            } else {
              record.source = current;
            }
          }
          record.rendered = null;
        }
      }
    }
  }

  function applyKeyedHooks(english) {
    if (!doc || typeof doc.querySelectorAll !== "function") return;
    // Texte de élément piloté par une clé : la valeur du catalogue fait foi
    // dans les deux langues (aucune clé technique affichée).
    for (const element of doc.querySelectorAll("[data-i18n]")) {
      const key = element.getAttribute("data-i18n");
      const entry = key ? byKey.get(key) : null;
      let next = null;
      if (entry) next = english ? entry.en : entry.fr;
      else if (!english && element.hasAttribute("data-i18n-fr")) next = element.getAttribute("data-i18n-fr");
      if (next !== null && element.textContent !== next) element.textContent = next;
    }
    for (const element of doc.querySelectorAll("[data-i18n-placeholder]")) {
      const entry = byKey.get(element.getAttribute("data-i18n-placeholder"));
      if (!entry) continue;
      const next = english ? entry.en : entry.fr;
      if (element.getAttribute("placeholder") !== next) element.setAttribute("placeholder", next);
    }
    for (const element of doc.querySelectorAll("[data-i18n-aria-label]")) {
      const entry = byKey.get(element.getAttribute("data-i18n-aria-label"));
      if (!entry) continue;
      const next = english ? entry.en : entry.fr;
      if (element.getAttribute("aria-label") !== next) element.setAttribute("aria-label", next);
    }
    for (const element of doc.querySelectorAll("[data-i18n-title]")) {
      const entry = byKey.get(element.getAttribute("data-i18n-title"));
      if (!entry) continue;
      const next = english ? entry.en : entry.fr;
      if (element.getAttribute("title") !== next) element.setAttribute("title", next);
    }
  }

  let applyScheduled = false;
  function scheduleApply() {
    if (applyScheduled) return;
    applyScheduled = true;
    const run = function () {
      applyScheduled = false;
      apply(language === "en");
    };
    if (typeof root.requestAnimationFrame === "function") root.requestAnimationFrame(run);
    else if (typeof root.setTimeout === "function") root.setTimeout(run, 0);
    else run();
  }

  function apply(english) {
    if (!doc) return;
    english = english === true;
    if (doc.documentElement) doc.documentElement.lang = english ? "en" : "fr";
    if (typeof doc.querySelector === "function") {
      const metaDesc = doc.querySelector('meta[name="description"]');
      const descEntry = metaDesc
        ? (byKey.get("common.meta_description") ||
           byKey.get("common.soninkegpt_the_soninke_language_voice_assistant_translation"))
        : null;
      if (metaDesc && descEntry) metaDesc.setAttribute("content", english ? descEntry.en : descEntry.fr);
    }
    if (doc.title !== undefined) {
      const titleEntry = byKey.get("common.page_title");
      doc.title = english
        ? (titleEntry ? titleEntry.en : "SoninkeGPT — Soninke language voice assistant")
        : (titleEntry ? titleEntry.fr : "SoninkeGPT — L'assistant vocal de la langue soninké");
    }
    const select = typeof doc.getElementById === "function" ? doc.getElementById("response-language") : null;
    if (select) {
      select.value = english ? "en" : "fr";
      const label = byKey.get("common.response_language");
      if (label) select.setAttribute("aria-label", english ? label.en : label.fr);
    }
    applyKeyedHooks(english);
    applyTextNodes(english);
    applyElementAttributes(english);
  }

  function setLanguage(next, options) {
    const normalized = normalize(next);
    const changed = normalized !== language;
    language = normalized;
    try { root.localStorage.setItem(KEY, normalized); } catch { /* stockage indisponible */ }
    root.SONINKEGPT_RESPONSE_LANGUAGE = normalized;
    apply(normalized === "en");
    if (changed && !(options && options.silent)) {
      for (const listener of Array.from(listeners)) {
        try { listener(normalized); } catch (error) {
          if (root.console) console.error("[i18n] subscriber failed:", error);
        }
      }
    }
    return normalized;
  }

  // ── Public API ───────────────────────────────────────────────────
  // Traduit un texte brut FR -> EN (EN mode uniquement) pour les dialogues
  // natifs (confirm / prompt / alert) que le moteur DOM ne peut pas atteindre.
  function tr(text) {
    if (language !== "en" || typeof text !== "string" || !text) return text;
    const direct = frIndex.get(normalizeForLookup(text));
    if (direct) return direct;
    for (const pattern of patterns) {
      if (pattern.re.test(text)) return text.replace(pattern.re, pattern.en);
    }
    return text;
  }

  root.SoninkeI18n = Object.freeze({
    t,
    tr,
    getLanguage,
    setLanguage,
    subscribe,
    hasKey: (key) => byKey.has(key),
    keyCount: byKey.size,
    languages: ["fr", "en"],
    storageKey: KEY,
  });
  root.SONINKEGPT_RESPONSE_LANGUAGE = "fr";

  // ── Startup ──────────────────────────────────────────────────────
  language = readStoredLanguage();
  root.SONINKEGPT_RESPONSE_LANGUAGE = language;
  apply(language === "en");

  const select = doc && typeof doc.getElementById === "function" ? doc.getElementById("response-language") : null;
  if (select && typeof select.addEventListener === "function") {
    select.addEventListener("change", function () {
      setLanguage(select.value);
    });
  }

  // Rendus dynamiques : le moteur re-s'applique à chaque mutation du DOM,
  // y compris les attributs de libellés pilotés par les composants.
  if (doc && root.MutationObserver && doc.body) {
    const observer = new root.MutationObserver(function () { scheduleApply(); });
    observer.observe(doc.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ATTRIBUTES,
    });
  }

  // Onglets multiples : la préférence de l'autre onglet devient la source.
  root.addEventListener("storage", function (event) {
    if (!event || event.key !== KEY) return;
    setLanguage(event.newValue, { silent: false });
  });
})(window);
