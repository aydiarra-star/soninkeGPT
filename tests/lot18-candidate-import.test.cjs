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
  const norm = value => evaluate('normalizeWord(' + JSON.stringify(value) + ')');
  for (const row of rows) {
    const imported = entries.find(item => item.id === row.candidate_id);
    const exactExisting = entries.find(item =>
      evaluate('normalizeLexicalKey(' + JSON.stringify(item.soninke) + ')') ===
        evaluate('normalizeLexicalKey(' + JSON.stringify(row.soninke) + ')') &&
      norm(item.francais) === norm(row.francais)
    );
    const entry = imported || exactExisting;
    assert(entry, 'La forme doit être indexée, sans dupliquer un sens déjà présent : ' + row.soninke);
    if (imported) {
      assert(imported.isCandidate && imported.statut === 'a_verifier',
        'Une nouvelle forme non validée doit rester candidate : ' + row.soninke);
    }
    const result = evaluate('lookupTerm(' + JSON.stringify(row.soninke) + ').exact');
    assert(result.some(item =>
      evaluate('normalizeLexicalKey(' + JSON.stringify(item.soninke) + ')') ===
        evaluate('normalizeLexicalKey(' + JSON.stringify(row.soninke) + ')') &&
      norm(item.francais) === norm(row.francais)
    ), 'La recherche exacte doit retrouver le mot et son sens : ' + row.soninke);
  }

  assert.equal(evaluate("attestationOf('saxufo').level"), 'review',
    'Saxufo ne doit pas être fusionné automatiquement avec soxufo');
  assert(evaluate("lookupTerm('maharaba').exact").some(entry => entry.id === 'LOT18-SNK-068'),
    'La réponse masculine à une salutation doit être consultable comme candidate');
  const context = evaluate("buildLocalCorpusContext('Rapprochement phonétique fort avec soxufo')");
  assert(!JSON.stringify(context).includes('LOT18-SNK-002'),
    'Les notes d’arbitrage ne doivent pas devenir des traductions ou synonymes recherchables');

  // Guard exact existing statuses; only entries explicitly confirmed in the 800-row lot 27
  // receive the additional referent-validation marker. Proximity alone never promotes a candidate.
  const expectedCentralStatuses = {
    'SNK-LEX-1867': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-1868': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-3869': 'source_externe_a_verifier;valide_par_referent',
    'SNK-LEX-4517': 'source_externe_a_verifier',
    'SNK-LEX-1910': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-3349': 'source_externe_a_verifier;valide_par_referent',
    'SNK-LEX-3401': 'source_externe_a_verifier;valide_par_referent',
    'SNK-LEX-3936': 'source_externe_a_verifier;valide_par_referent',
    'SNK-LEX-4243': 'source_externe_a_verifier',
    'SNK-LEX-4560': 'source_externe_a_verifier',
    'SNK-LEX-5512': 'source_externe_a_verifier',
    'SNK-LEX-1884': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-2905': 'valide_par_referent_linguistique',
    'SNK-LEX-2906': 'valide_par_referent_linguistique',
    'SNK-LEX-0558': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-0561': 'candidat_dictionnaire_a_verifier',
    'SNK-LEX-3232': 'valide_par_referent_linguistique',
  };
  for (const [id, expectedStatus] of Object.entries(expectedCentralStatuses)) {
    const active = entries.find(item => item.id === id);
    assert(active, 'Le rapprochement central doit rester présent : ' + id);
    assert.equal(active.statut, expectedStatus,
      'Le statut de ' + id + ' ne doit pas être promu ou dégradé par proximité lexicale');
  }
  for (const form of ['faaba-tugunne', 'faaba-xoore', 'maharaba', 'mba',
    'sallifana', 'saxufo', 'suxufo', 'faajiri', 'sun-xaso', 'annabi',
    'aljanna', 'almaami', 'amiina', 'junuubu', 'debere']) {
    const candidate = rows.find(row => row.soninke === form);
    assert(candidate, 'Le candidat doit rester dans le lot de revue : ' + form);
    assert.equal(candidate.validation_status, 'a_verifier',
      'Le candidat ne doit pas hériter du statut d’un rapprochement : ' + form);
  }

  console.log('December 18 candidate import passed: 69 forms searchable, all review-only, no automatic phonetic merge.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
