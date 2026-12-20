const assert = require("node:assert/strict");
const practice = require("../academy-practice.js");

assert.equal(practice.normalize("  ÉCOLE   "), "école");
assert.equal(practice.grade(" EAU ", "eau"), true);
assert.equal(practice.grade("eaux", "eau"), false);

const numberQuestions = practice.buildNumberQuestions([
  { value: "0", forms: ["xafu", "duuro"], french: "zéro", status: "à confirmer" },
  { value: "1", forms: ["baane"], french: "un" },
  { value: "2", forms: ["fillo"], variants: ["filli", "hillo"], french: "deux" },
  { value: "2", forms: ["fillo"], french: "deux" },
  { value: "10", forms: ["tanmu"], french: "dix" },
  { value: "100", forms: ["kame"], variants: ["keme"], french: "cent" }
]);
assert.deepEqual(numberQuestions.map(question => question.type), [
  "digit-to-soninke", "french-to-soninke",
  "digit-to-soninke", "french-to-soninke",
  "digit-to-soninke", "french-to-soninke",
  "digit-to-soninke", "french-to-soninke"
]);
assert.deepEqual(numberQuestions.map(question => question.expected),
  ["baane", "baane", "fillo", "fillo", "tanmu", "tanmu", "kame", "kame"]);
assert.equal(numberQuestions.some(question => question.prompt === "0"), false,
  "Le zéro non confirmé ne doit jamais être évalué");
assert.equal(numberQuestions.some(question => ["filli", "hillo", "keme"].includes(question.expected)), false,
  "Les variantes restent informatives et ne remplacent pas la forme principale dans le corrigé");
const numberReview = practice.buildNumberReviewQuestions([
  { value: "2", form: "fillo", french: "deux" },
  { value: "2", form: "fillo", french: "deux" },
  { value: "10", form: "tanmu", french: "dix" },
  { value: "0", form: "xafu", french: "zéro" },
  { value: "3", form: "", french: "trois" }
]);
assert.deepEqual(numberReview.map(question => question.type), [
  "digit-to-soninke", "french-to-soninke",
  "digit-to-soninke", "french-to-soninke"
]);
assert.deepEqual(numberReview.map(question => question.expected),
  ["fillo", "fillo", "tanmu", "tanmu"]);
assert.equal(numberReview.some(question => question.value === "0"), false,
  "Le zéro non confirmé reste exclu de la révision");
assert.equal(numberReview.filter(question => question.value === "2").length, 2,
  "Une erreur répétée sur le même nombre ne doit apparaître qu'une fois dans la révision");
assert.equal(practice.buildNumberQuestions([], 10).length, 0);

assert.equal(practice.grade("ŋ", "n"), false,
  "Les lettres soninkées distinctives ne doivent pas être normalisées entre elles");

const questions = practice.buildQuestions([
  { form: "ji", french: "eau" },
  { form: "daga", french: "aller" },
  { form: "ji", french: "eau" },
  { form: "", french: "entrée vide" },
  { form: "x", french: "" }
]);
assert.deepEqual(questions.map(question => question.type),
  ["to-french", "to-soninke", "to-french", "to-soninke"]);
assert.deepEqual(questions.slice(0, 2).map(question => question.expected), ["eau", "ji"]);
assert.equal(practice.buildQuestions([], 10).length, 0);
assert.equal(practice.buildQuestions([{ form: "mot", french: "mot" }], 1).length, 2);
console.log("academy-practice: tests passed");

const storageData = new Map();
const storage = {
  getItem(key) { return storageData.has(key) ? storageData.get(key) : null; },
  setItem(key, value) { storageData.set(key, value); }
};
assert.deepEqual(practice.readProgress(storage), {});
const first = practice.recordAssessment({}, "alphabet-vowels", {
  correct: 7, total: 10, mistakes: [{ form: "ɲa", french: "..." }]
});
assert.equal(first["alphabet-vowels"].attempts, 1);
assert.equal(first["alphabet-vowels"].lastScore, 70);
assert.equal(first["alphabet-vowels"].bestScore, 70);
assert.equal(first["alphabet-vowels"].mistakes[0].form, "ɲa");
const second = practice.recordAssessment(first, "alphabet-vowels", {
  correct: 9, total: 10, mistakes: []
});
assert.equal(second["alphabet-vowels"].attempts, 2);
assert.equal(second["alphabet-vowels"].lastScore, 90);
assert.equal(second["alphabet-vowels"].bestScore, 90);
const third = practice.recordAssessment(second, "alphabet-vowels", {
  correct: 6, total: 10, mistakes: []
});
assert.equal(third["alphabet-vowels"].bestScore, 90,
  "Le meilleur résultat ne doit pas diminuer");
assert.equal(practice.saveProgress(third, storage), true);
assert.equal(practice.readProgress(storage)["alphabet-vowels"].attempts, 3);
assert.deepEqual(practice.recordAssessment(third, "", {correct: 1,total: 1}), third);

const summary = practice.summarizeCurriculumProgress([
  { id: "alphabet", availableForms: 4 },
  { id: "names", availableForms: 2 },
  { id: "empty", availableForms: 0 },
  { id: "numbers", availableForms: 3 }
], {
  alphabet: { attempts: 2, bestScore: 90 },
  names: { attempts: 1, bestScore: 70 },
  empty: { attempts: 5, bestScore: 100 },
  numbers: { attempts: 1, bestScore: 80 }
});
assert.deepEqual(summary, {
  eligible: 3, assessed: 3, mastered: 2, threshold: 80, percent: 67
});
assert.deepEqual(practice.summarizeCurriculumProgress([
  { id: "empty", availableForms: 0 }
], {}), {
  eligible: 0, assessed: 0, mastered: 0, threshold: 80, percent: 0
});
