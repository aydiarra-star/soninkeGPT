const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const csv = fs.readFileSync('data/candidates/lot-referent-2026-12-18.csv', 'utf8');
const source = fs.readFileSync('app.js', 'utf8');
const sandbox = {
  console,
  document: { querySelector: () => null, querySelectorAll: () => [] },
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} },
  fetch: async (url) => {
    try {
      const value = fs.readFileSync(url, 'utf8');
      return { ok: true, text: async () => value, json: async () => JSON.parse(value) };
    } catch {
      return { ok: false, text: async () => '' };
    }
  },
};
vm.createContext(sandbox);
vm.runInContext(source.replace(/init\(\);\s*$/, ''), sandbox);
const evaluate = expression => vm.runInContext(expression, sandbox);

(async () => {
  const rows = evaluate('parseCSV(' + JSON.stringify(csv) + ', ",")');
  assert.equal(rows.length, 69, 'Les 69 formes fournies le 18 décembre doivent être conservées');
  assert(rows.every(row => row.validation_status === 'a_verifier'),
    'Aucune des 69 formes ne doit être promue sans validation explicite');

  await evaluate('loadAllData()');
  const entries = evaluate('state.entries');
  for (const id of ['LOT18-SNK-001', 'LOT18-SNK-002', 'LOT18-SNK-066', 'LOT18-SNK-068', 'LOT18-SNK-069']) {
    const row = rows.find(item => item.candidate_id === id);
    assert(row, 'Ligne source absente : ' + id);
    const entry = entries.find(item => item.id === id);
    assert(entry && entry.isCandidate && entry.statut === 'a_verifier',
      'La forme doit être indexée comme candidate : ' + row.soninke);
    assert(evaluate('lookupTerm(' + JSON.stringify(row.soninke) + ').exact').some(item => item.id === id),
      'La recherche exacte doit retrouver la forme candidate : ' + row.soninke);
    assert.equal(evaluate('attestationOf(' + JSON.stringify(row.soninke) + ').level'), 'review',
      'La forme non validée doit rester à vérifier : ' + row.soninke);
  }

  assert.equal(evaluate("attestationOf('saxufo').level"), 'review',
    'Saxufo ne doit pas être fusionné automatiquement avec soxufo');
  assert(evaluate("lookupTerm('maharaba').exact").some(entry => entry.id === 'LOT18-SNK-068'),
    'La réponse masculine à une salutation doit être consultable comme candidate');
  const context = evaluate("buildLocalCorpusContext('Rapprochement phonétique fort avec soxufo')");
  assert(!JSON.stringify(context).includes('LOT18-SNK-002'),
    'Les notes d’arbitrage ne doivent pas devenir des traductions ou synonymes recherchables');

  console.log('December 18 candidate import passed: 69 forms searchable, all review-only, no automatic phonetic merge.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
