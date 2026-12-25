/* Académie practice (exercices / QCM) — English-mode guard.
 *
 * The practice module builds its prompts, labels and titles at runtime, so the
 * static text-node scan of the Academy modal never sees them. This test takes
 * the *real* strings produced by academy-practice.js, runs them through the i18n
 * engine in English mode, and fails when a French string has no translation.
 *
 * Run: node tests/academy-practice-i18n.test.cjs
 */
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");

const ROOT = path.join(__dirname, "..");
const catalogSource = fs.readFileSync(path.join(ROOT, "i18n-catalog.js"), "utf8");
const engineSource = fs.readFileSync(path.join(ROOT, "ui-language.js"), "utf8");
const practice = require(path.join(ROOT, "academy-practice.js"));

// ── Minimal DOM + i18n engine ────────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html lang=\"fr\"><body></body></html>", {
  url: "https://example.test/",
  pretendToBeVisual: true,
  runScripts: "outside-only",
});
const { window } = dom;
window.eval(catalogSource);
window.eval(engineSource);
const i18n = window.SoninkeI18n;
assert.ok(i18n && typeof i18n.tr === "function", "SoninkeI18n.tr doit être exposé");
i18n.setLanguage("en");

const FRENCH = /[àâçèéêëîïôûùüÿœ]|\b(le|la|les|des|une|un|est|sont|pour|avec|dans|pas|votre|vous|nous|quel|quelle|signifie|correspond|progression|seuil|résultat|séance|leçon|étape|forme|valeur|graphème)\b/i;

function looksFrench(text) {
  return typeof text === "string" && FRENCH.test(text);
}

function untranslated(strings) {
  const seen = new Set();
  const missing = [];
  for (const value of strings) {
    if (typeof value !== "string" || !value.trim() || seen.has(value)) continue;
    seen.add(value);
    if (!looksFrench(value)) continue;
    if (i18n.tr(value) === value) missing.push(value);
  }
  return missing;
}

// ── 1. Exercices de vocabulaire (corpus réel de forme) ───────────────────
// Gloses volontairement neutres : une glose du corpus n'est pas un libellé
// d'interface, c'est une donnée que le pivot traduit séparément.
const words = [
  { form: "ji", french: "eau" },
  { form: "daga", french: "aller" },
  { form: "saxa", french: "sel" },
  { form: "kutu", french: "table" },
];
const questions = practice.buildQuestions(words, 4);
assert.ok(questions.length >= 2, "les questions doivent être construites");
const questionStrings = questions.flatMap(question =>
  [question.prompt, question.label, question.title].filter(Boolean));

// ── 2. Évaluations progressives (alphabet, nombres, vocabulaire) ─────────
const stages = practice.buildProgressiveAssessments([
  { id: "alphabet", sounds: [["a", "a", "Alla", "Dieu"], ["ŋ", "ng", "fanŋe", "fleuve"]] },
  { id: "numbers", numbers: [
    { value: "1", forms: ["baane"], french: "un" },
    { value: "2", forms: ["fillo"], french: "deux" },
  ] },
], words);
const stageStrings = stages.flatMap(stage => [
  stage.title, stage.label,
  ...stage.questions.flatMap(question => [question.prompt, question.label, question.title]),
].filter(Boolean));

// ── 3. Messages de progression (gabarits interpolés) ─────────────────────
const feedback = [
  "Votre progression : 3 séance(s) · dernier résultat 80% · meilleur résultat 100%.",
  "Une leçon est comptée comme maîtrisée à partir de 80% au meilleur résultat. Les leçons sans contenu disponible ne sont pas comptées.",
  "Le seuil est de 80 %. Révisez puis recommencez cette étape. Progression enregistrée sur cet appareil.",
  "meilleur résultat 100 %",
];

const missing = untranslated([...questionStrings, ...stageStrings, ...feedback]);
assert.deepEqual(
  missing,
  [],
  `Chaînes des exercices sans traduction anglaise (${missing.length}):\n` +
    missing.map(value => `  - ${JSON.stringify(value)}`).join("\n"),
);

// Une traduction anglaise ne doit jamais rester identique au texte français
// pour une chaîne détectée comme française.
const translated = i18n.tr(feedback[0]);
assert.match(translated, /progress/i, `le message de progression doit être traduit: ${translated}`);
assert.doesNotMatch(translated, /progression/i);

console.log(
  `academy-practice-i18n OK — ${new Set([...questionStrings, ...stageStrings, ...feedback]).size} chaînes d'exercices vérifiées en anglais, 0 fuite.`,
);
