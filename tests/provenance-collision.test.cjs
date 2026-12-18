'use strict';

// Characterization tests for the unresolved I/i provenance collision.
// These tests intentionally capture the current unsafe first-match behavior;
// replace the order-dependence assertions when the runtime returns ambiguity
// instead of selecting a single entry/audio record.
const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async () => ({ ok: false, text: async () => '', json: async () => ({}) }),
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

assert.equal(evaluate("normalizeWord('I')"), evaluate("normalizeWord('i')"),
  'The broad search key currently collapses capital I and lowercase i');
assert.equal(evaluate("normalizeLexicalKey('I')"), evaluate("normalizeLexicalKey('i')"),
  'The lexical key also lowercases both source spellings');

// Two synthetic records only: this is a software fixture, not a linguistic
// claim about which interpretation is correct.
const fixture = [
  {
    id: 'fixture-pronoun-uppercase-I',
    soninke: 'I',
    francais: 'vous',
    categorie: 'pronom_personnel',
    statut: 'valide_par_referent_linguistique',
    source: 'synthetic fixture',
  },
  {
    id: 'fixture-pronoun-lowercase-i',
    soninke: 'i',
    francais: 'ils / elles',
    categorie: 'pronom_personnel',
    statut: 'a_verifier',
    source: 'synthetic fixture',
  },
];

evaluate('state.entries = []');
sandbox.fixture = fixture;
evaluate('state.entries = fixture');
const candidates = evaluate("lookupTerm('i').exact.map(entry => entry.id)");
assert.deepEqual(Array.from(candidates), [
  'fixture-pronoun-uppercase-I',
  'fixture-pronoun-lowercase-i',
], 'Lexical lookup should expose both conflicting records in the synthetic fixture');

// Current characterization: attestationOf uses Array.find, so reversing
// input order changes the selected status. This is the defect to remove.
const firstSelection = evaluate("attestationOf('i').entry.id");
assert.equal(firstSelection, 'fixture-pronoun-uppercase-I');
evaluate('state.entries.reverse()');
const reversedSelection = evaluate("attestationOf('i').entry.id");
assert.equal(reversedSelection, 'fixture-pronoun-lowercase-i');
assert.notEqual(firstSelection, reversedSelection,
  'Current attestation selection is order-dependent for colliding forms');

// The audio lookup has one slot per normalized key, so I and i resolve to
// exactly the same record even though the fixture keeps distinct spellings.
evaluate('state.audioByWord.clear()');
evaluate("state.audioByWord.set(normalizeWord('I'), { id: 'fixture-audio-I', text: 'I', url: 'audio/fixture-I.wav' })");
assert.equal(evaluate("findAudioInfo('I').id"), 'fixture-audio-I');
assert.equal(evaluate("findAudioInfo('i').id"), 'fixture-audio-I');
assert.equal(evaluate("normalizeWord('I') === normalizeWord('i')"), true);

console.log('Provenance collision characterization tests passed (I/i order and audio-key collision reproduced)');
