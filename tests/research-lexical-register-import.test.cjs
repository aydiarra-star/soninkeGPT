const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csvPath = 'data/candidates/recherche-lexicale-vegetation-faune-hydrologie-peche-2026-12-27.csv';
const csv = fs.readFileSync(csvPath, 'utf8');
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
  window: { setTimeout },
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
  setTimeout,
  clearTimeout,
  AbortController,
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ";")');
  assert(rows.length >= 400, 'Le registre de recherche doit contenir au moins 400 formes et sens');
  assert(rows.every(row => row.candidate_id && row.soninke && row.francais && row.english && row.source),
    'Chaque candidat doit conserver forme, sens FR/EN et provenance');
  assert(rows.every(row => row.statut === 'a_verifier'),
    'Les formes documentaires non directement validées doivent rester en révision');

  await evaluate('loadAllData()');
  assert.equal(evaluate('state.researchLexicalRecords.length'), rows.length,
    'Toutes les lignes du registre doivent être chargées par SoninkeGPT');

  for (const form of [
    'yitte', 'diga', 'mandaxxe', 'jaaje', 'saxaade', 'daaba', 'jarinte',
    'firige', 'kaccinte', 'Moodillenme', 'Fanne', 'ŋaame',
    'Talaxe', 'wandoone', 'Jobi Jobaane', 'Doorase'
  ]) {
    assert(evaluate('lookupTerm(' + JSON.stringify(form) + ').exact').length > 0,
      'La forme documentaire doit être consultable : ' + form);
    assert(evaluate('state.researchLexicalRecords.some(row => row.soninke === ' + JSON.stringify(form) + ' && row.statut === "a_verifier")'),
      'La ligne documentaire doit conserver son statut de vérification : ' + form);
  }

  assert(evaluate('lookupTerm("xaso").exact').some(entry => entry.soninke === 'xaso'),
    'xaso doit rester présent');
  assert(evaluate('lookupTerm("qaso").exact').some(entry => entry.soninke === 'qaso'),
    'qaso doit rester séparé de xaso');
  assert(evaluate('lookupTerm("diabé").exact').length > 0,
    'La forme diabé doit rester consultable avec sa provenance régionale');
  console.log('Research lexical register passed: ' + rows.length + ' searchable review-only rows.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
