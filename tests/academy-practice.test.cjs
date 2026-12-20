const assert = require("node:assert/strict");
const practice = require("../academy-practice.js");

assert.equal(practice.normalize("  ÉCOLE   "), "école");
assert.equal(practice.grade(" EAU ", "eau"), true);
assert.equal(practice.grade("eaux", "eau"), false);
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
