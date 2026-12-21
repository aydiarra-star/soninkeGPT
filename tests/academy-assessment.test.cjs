"use strict";
const assert = require("node:assert/strict");
const assessment = require("../academy-assessment.js");
const core = { gradeAnswer: (a, b) => assessment.normalize(a) === assessment.normalize(b) };

const source = [
  { form: "nke", french: "je" },
  { form: "i", french: "tu" },
  { form: "a", french: "il" },
  { form: "nke", french: "je" },
  { form: "", french: "vide" },
  { form: "ŋa", french: "nous" }
];
assert.deepEqual(assessment.buildQuestions("debutant", source), []);
const questions = assessment.buildQuestions("elementaire", source);
assert.equal(questions.filter(q => q.type === "translate").length, 4);
assert.equal(questions.filter(q => q.type === "write").length, 4);
assert.equal(questions.filter(q => q.type === "recognize").length, 4);
assert.ok(questions.every(q => q.expected && q.form));
assert.deepEqual([...new Set(assessment.buildQuestions("elementaire", source, 2, 1).map(q => q.form))], ["i", "a"],
  "Les tentatives successives doivent faire tourner l'échantillon du corpus.");
assert.ok(questions.filter(q => q.type === "recognize").every(q =>
  q.options.includes(q.expected) && new Set(q.options.map(assessment.normalize)).size === q.options.length));
assert.ok(questions.filter(q => q.type === "recognize").some(q => q.options[0] !== q.expected),
  "La bonne réponse ne doit pas toujours occuper la première position.");
assert.equal(assessment.grade(questions.find(q => q.type === "write"), "nke", core), true);
assert.equal(assessment.grade(questions.find(q => q.type === "write"), "wrong", core), false);
assert.equal(assessment.buildQuestions("avance", [{ form: "x", french: "sens" }]).length, 2);
assert.deepEqual(assessment.summarize(8, 10, 5), {
  correct: 8, total: 10, percent: 80, eligibleForms: 5, canValidate: true,
  minimumForms: 5, threshold: 80
});
assert.equal(assessment.summarize(10, 10, 4).canValidate, false,
  "Un score parfait ne valide pas un niveau si le corpus est trop limité.");
assert.equal(assessment.summarize(7, 10, 5).canValidate, false);
assert.equal(assessment.summarize(0, 0, 20).canValidate, false);

let progress = assessment.recordAttempt({}, "elementaire", { correct: 8, total: 10, eligibleForms: 5 }, "2026-12-21T00:00:00Z");
assert.equal(progress.elementaire.passed, true);
assert.equal(progress.elementaire.lastPassed, true);
progress = assessment.recordAttempt(progress, "elementaire", { correct: 4, total: 10, eligibleForms: 5 }, "2026-12-22T00:00:00Z");
assert.equal(progress.elementaire.attempts, 2);
assert.equal(progress.elementaire.bestScore, 80);
assert.equal(progress.elementaire.lastScore, 40);
assert.equal(progress.elementaire.passed, true);
assert.equal(assessment.recordAttempt(progress, "debutant", { correct: 1, total: 1, eligibleForms: 5 }), progress);

const storage = { value: null, getItem() { return this.value; }, setItem(_key, value) { this.value = value; } };
assert.deepEqual(assessment.readProgress(storage), {});
assert.equal(assessment.saveProgress(progress, storage), true);
assert.equal(assessment.readProgress(storage).elementaire.attempts, 2);
assert.equal(assessment.saveProgress(progress, null), false);
console.log("Academy upper-level assessment tests passed.");
